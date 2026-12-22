import { getTurkeyYMD } from '../../../utils/dateHelpers';

/**
 * Konu bazlı ustalık haritası.
 * Az soru çözülen konularda yüzde göstermez; öğrenciye kaç soru daha
 * çözmesi gerektiğini söyler. Böylece "0 soru = %0 başarı" yanılsaması oluşmaz.
 */

export const TOPIC_MIN_EVAL_SAMPLE = 20;

export const TOPIC_MASTERY_LEVELS = {
  starting: { key: 'starting', label: 'Başlangıç', tone: 'sky' },
  weak: { key: 'weak', label: 'Zayıf', tone: 'rose' },
  developing: { key: 'developing', label: 'Gelişiyor', tone: 'amber' },
  mastered: { key: 'mastered', label: 'Ustalık', tone: 'emerald' }
};

const REVIEW_INTERVAL_DAYS = {
  starting: 10,
  weak: 7,
  developing: 14,
  mastered: 30
};

const LEVEL_PRIORITY = {
  weak: 0,
  developing: 1,
  starting: 2,
  mastered: 3
};

function parseYMD(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 12);
}

function diffDaysYMD(fromYMD, toYMD) {
  const a = parseYMD(fromYMD);
  const b = parseYMD(toYMD);
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000));
}

function formatDaysSinceLabel(days) {
  if (days == null) return 'Kayıt yok';
  if (days <= 0) return 'Bugün';
  if (days === 1) return 'Dün';
  return `${days} gün önce`;
}

function getSubmissionDate(sub) {
  const raw = sub.submittedAt || sub.completedAt || sub.date || sub.createdAt;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getSubmissionCounts(sub) {
  const correct = Math.max(0, Number(sub.correctCount ?? sub.correct_count ?? 0) || 0);
  const wrong = Math.max(0, Number(sub.wrongCount ?? sub.wrong_count ?? 0) || 0);
  const blank = Math.max(
    0,
    Number(
      sub.blankCount ??
        sub.emptyCount ??
        sub.empty_count ??
        sub.blank_count ??
        sub.blankAnswerCount ??
        0
    ) || 0
  );
  let total = Number(sub.totalQuestions ?? sub.questionCount ?? 0) || 0;
  if (total <= 0) total = correct + wrong + blank;
  return { total, correct, wrong, blank };
}

export function buildTopicMastery({
  submissions = [],
  studentId = null,
  today = new Date(),
  maxTopics = 80
} = {}) {
  const todayYMD = getTurkeyYMD(today);
  const groups = new Map();
  const countedIds = new Set();
  const targetStudentId = studentId != null ? String(studentId) : null;

  (submissions || []).forEach((sub) => {
    if (!sub) return;
    if (sub.status === 'in_progress' || sub.status === 'draft') return;
    const key = String(
      sub.id || sub.submissionId || sub.supabaseId || `${sub.testId}_${sub.submittedAt}`
    );
    if (countedIds.has(key)) return;
    countedIds.add(key);

    if (targetStudentId) {
      const sid = String(
        sub.studentId ?? sub.userId ?? sub.student_id ?? ''
      ).trim();
      if (sid && sid !== targetStudentId) return;
    }

    const { total, correct, wrong, blank } = getSubmissionCounts(sub);
    if (total <= 0) return;

    const date = getSubmissionDate(sub);
    const ymd = date ? getTurkeyYMD(date) : todayYMD;

    const subject = String(sub.subjectName || sub.subject || sub.ders || 'Genel').trim() || 'Genel';
    const topic =
      String(sub.topicName || sub.unitTopic || sub.topic || sub.unit || '').trim() || 'Genel Konular';
    const groupKey = `${subject}||${topic}`;

    let entry = groups.get(groupKey);
    if (!entry) {
      entry = {
        key: groupKey,
        subject,
        topic,
        solved: 0,
        correct: 0,
        wrong: 0,
        blank: 0,
        lastStudiedYMD: ymd,
        lastWrongYMD: null
      };
      groups.set(groupKey, entry);
    }

    entry.solved += total;
    entry.correct += correct;
    entry.wrong += wrong;
    entry.blank += blank;
    if (ymd > entry.lastStudiedYMD) entry.lastStudiedYMD = ymd;
    if (wrong > 0 && (!entry.lastWrongYMD || ymd > entry.lastWrongYMD)) {
      entry.lastWrongYMD = ymd;
    }
  });

  const topics = Array.from(groups.values()).map((entry) => {
    const answered = entry.correct + entry.wrong;
    const canEvaluate = answered >= TOPIC_MIN_EVAL_SAMPLE;
    const accuracyPct = canEvaluate
      ? Math.round((entry.correct / Math.max(1, answered)) * 100)
      : null;

    let levelKey = 'starting';
    if (canEvaluate) {
      if (accuracyPct >= 80) levelKey = 'mastered';
      else if (accuracyPct >= 60) levelKey = 'developing';
      else levelKey = 'weak';
    }
    const level = TOPIC_MASTERY_LEVELS[levelKey];
    const daysSince = entry.lastStudiedYMD ? diffDaysYMD(entry.lastStudiedYMD, todayYMD) : null;
    const interval = REVIEW_INTERVAL_DAYS[levelKey] || 7;
    const needsReview = daysSince != null && daysSince >= interval;

    return {
      ...entry,
      answered,
      accuracyPct,
      hasEnoughData: canEvaluate,
      minSample: TOPIC_MIN_EVAL_SAMPLE,
      levelKey,
      levelLabel: level.label,
      tone: level.tone,
      remainingForEval: Math.max(0, TOPIC_MIN_EVAL_SAMPLE - answered),
      daysSince,
      lastStudiedLabel: formatDaysSinceLabel(daysSince),
      needsReview
    };
  });

  topics.sort((a, b) => {
    const p = (LEVEL_PRIORITY[a.levelKey] ?? 9) - (LEVEL_PRIORITY[b.levelKey] ?? 9);
    if (p !== 0) return p;
    if (a.accuracyPct != null && b.accuracyPct != null && a.accuracyPct !== b.accuracyPct) {
      return a.accuracyPct - b.accuracyPct;
    }
    if (b.wrong !== a.wrong) return b.wrong - a.wrong;
    return b.solved - a.solved;
  });

  const summary = {
    total: topics.length,
    mastered: topics.filter((t) => t.levelKey === 'mastered').length,
    developing: topics.filter((t) => t.levelKey === 'developing').length,
    weak: topics.filter((t) => t.levelKey === 'weak').length,
    starting: topics.filter((t) => t.levelKey === 'starting').length,
    needsReview: topics.filter((t) => t.needsReview).length,
    insufficientData: topics.filter((t) => !t.hasEnoughData).length,
    totalSolved: topics.reduce((sum, t) => sum + t.solved, 0),
    subjectCount: new Set(topics.map((t) => t.subject)).size
  };

  return {
    topics: topics.slice(0, maxTopics),
    summary,
    minSample: TOPIC_MIN_EVAL_SAMPLE,
    todayYMD
  };
}
