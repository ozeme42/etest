import { getTurkeyYMD } from '../../../utils/dateHelpers';

/**
 * Hata nedenleri, tekrar eden hatalar ve aralıklı tekrar (Leitner)
 * doğrulama özeti. Gelişim Merkezi Özet sekmesini besler.
 */

export const MISTAKE_REASON_DEFS = [
  {
    key: 'knowledge',
    label: 'Bilgi eksikliği',
    hint: 'Formül / konu eksiği',
    tone: 'indigo',
    patterns: [/bilgi/i, /formül/i, /formul/i, /konu eksi/i, /unut/i]
  },
  {
    key: 'attention',
    label: 'Dikkatsizlik',
    hint: 'Dikkat / yanlış okuma',
    tone: 'rose',
    patterns: [/dikkat/i, /yanlış okuma/i, /yanlis okuma/i]
  },
  {
    key: 'time',
    label: 'Süre yetmedi',
    hint: 'Zaman yönetimi',
    tone: 'amber',
    patterns: [/zaman/i, /süre/i, /sure/i]
  },
  {
    key: 'comprehension',
    label: 'Soruyu anlamadım',
    hint: 'Soru kökü / tarzı',
    tone: 'violet',
    patterns: [/anlamad/i, /soru (kökü|koku|tarzı|tarzi)/i, /kökü/i, /koku/i]
  },
  {
    key: 'calculation',
    label: 'İşlem hatası',
    hint: 'Hesap / işlem',
    tone: 'sky',
    patterns: [/işlem/i, /islem/i, /hesap/i]
  }
];

const OTHER_REASON = {
  key: 'other',
  label: 'Diğer',
  hint: 'Diğer nedenler',
  tone: 'slate'
};

export const REPEAT_WINDOW_DAYS = 10;
export const REPEAT_THRESHOLD = 3;

function addDaysYMD(ymd, days) {
  const [y, m, d] = String(ymd).split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12);
  dt.setDate(dt.getDate() + days);
  return getTurkeyYMD(dt);
}

function diffDaysYMD(fromYMD, toYMD) {
  const [fy, fm, fd] = String(fromYMD || '').split('-').map(Number);
  const [ty, tm, td] = String(toYMD || '').split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return null;
  const a = new Date(fy, fm - 1, fd, 12);
  const b = new Date(ty, tm - 1, td, 12);
  return Math.round((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000));
}

export function normalizeMistakeReason(rawReason) {
  const raw = String(rawReason || '').trim();
  if (!raw) return null;
  const matched = MISTAKE_REASON_DEFS.find((def) =>
    def.patterns.some((pattern) => pattern.test(raw))
  );
  return matched || OTHER_REASON;
}

function getSubmissionDateYMD(sub) {
  const raw = sub.submittedAt || sub.completedAt || sub.date || sub.createdAt;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : getTurkeyYMD(d);
}

function getSubmissionWrongCount(sub) {
  const explicit = Number(sub.wrongCount ?? sub.wrong_count ?? NaN);
  if (Number.isFinite(explicit) && explicit >= 0) return explicit;
  if (Array.isArray(sub.answers)) {
    return sub.answers.filter(
      (a) =>
        a &&
        a.isCorrect === false &&
        a.userAnswer !== null &&
        a.userAnswer !== undefined &&
        a.userAnswer !== ''
    ).length;
  }
  return 0;
}

export const MISTAKE_REASON_MIN_SAMPLE = 5;

export function computeMistakeReasonStats({ submissions = [], errors = [] } = {}) {
  const counts = new Map();
  const bump = (rawReason) => {
    const def = normalizeMistakeReason(rawReason);
    if (!def) return;
    counts.set(def.key, (counts.get(def.key) || 0) + 1);
  };

  const counted = new Set();
  (submissions || []).forEach((sub) => {
    if (!sub || !sub.mistakeReasons || typeof sub.mistakeReasons !== 'object') return;
    Object.entries(sub.mistakeReasons).forEach(([qKey, rawReason]) => {
      if (!rawReason || typeof rawReason !== 'string') return;
      const dedupe = `sub_${sub.id || sub.testId}_${qKey}`;
      if (counted.has(dedupe)) return;
      counted.add(dedupe);
      bump(rawReason);
    });
  });

  (errors || []).forEach((err) => {
    if (!err) return;
    const dedupe = `err_${err.id || `${err.testTitle}_${err.questionNo}_${err.createdAt}`}`;
    if (counted.has(dedupe)) return;
    counted.add(dedupe);
    bump(err.reason);
  });

  const total = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
  const hasEnoughData = total >= MISTAKE_REASON_MIN_SAMPLE;
  const defsByKey = new Map([...MISTAKE_REASON_DEFS, OTHER_REASON].map((d) => [d.key, d]));
  const reasons = Array.from(counts.entries())
    .map(([key, count]) => {
      const def = defsByKey.get(key) || OTHER_REASON;
      return {
        ...def,
        count,
        pct: hasEnoughData ? Math.round((count / Math.max(1, total)) * 100) : null
      };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'tr'));

  return {
    reasons,
    total,
    hasEnoughData,
    minSample: MISTAKE_REASON_MIN_SAMPLE,
    remainingForPct: Math.max(0, MISTAKE_REASON_MIN_SAMPLE - total),
    topReason: reasons[0] || null
  };
}

export function computeRepeatWarnings({ submissions = [], today = new Date() } = {}) {
  const todayYMD = getTurkeyYMD(today);
  const startYMD = addDaysYMD(todayYMD, -(REPEAT_WINDOW_DAYS - 1));
  const groups = new Map();
  const seen = new Set();

  (submissions || []).forEach((sub) => {
    if (!sub) return;
    if (sub.status === 'in_progress' || sub.status === 'draft') return;
    const dedupe = String(sub.id || sub.submissionId || `${sub.testId}_${sub.submittedAt}`);
    if (seen.has(dedupe)) return;
    seen.add(dedupe);

    const wrong = getSubmissionWrongCount(sub);
    if (wrong <= 0) return;
    const ymd = getSubmissionDateYMD(sub);
    if (!ymd || ymd < startYMD || ymd > todayYMD) return;

    const subject = String(sub.subjectName || sub.subject || 'Genel').trim() || 'Genel';
    const topic = String(sub.topicName || sub.unitTopic || sub.topic || '').trim();
    const testTitle = String(sub.testTitle || sub.title || sub.testName || 'Test').trim();
    const key = topic ? `${subject}||${topic}` : `${subject}||test||${testTitle}`;

    let entry = groups.get(key);
    if (!entry) {
      entry = {
        key,
        subject,
        topic,
        title: topic ? `${subject} · ${topic}` : `${subject} · ${testTitle}`,
        wrongCount: 0,
        testTitles: new Set(),
        lastYMD: ymd
      };
      groups.set(key, entry);
    }
    entry.wrongCount += wrong;
    entry.testTitles.add(testTitle);
    if (ymd > entry.lastYMD) entry.lastYMD = ymd;
  });

  return Array.from(groups.values())
    .filter((entry) => entry.wrongCount >= REPEAT_THRESHOLD)
    .map((entry) => ({
      key: entry.key,
      subject: entry.subject,
      topic: entry.topic,
      title: entry.title,
      wrongCount: entry.wrongCount,
      testCount: entry.testTitles.size,
      lastYMD: entry.lastYMD,
      daysAgo: diffDaysYMD(entry.lastYMD, todayYMD)
    }))
    .sort((a, b) => b.wrongCount - a.wrongCount || b.lastYMD.localeCompare(a.lastYMD))
    .slice(0, 5);
}

export function extractLeitnerEvents(leitnerData = {}) {
  const events = [];
  if (!leitnerData || typeof leitnerData !== 'object') return events;
  Object.entries(leitnerData).forEach(([questionId, entry]) => {
    if (!entry || !Array.isArray(entry.history)) return;
    entry.history.forEach((item) => {
      if (!item || !item.date) return;
      const d = new Date(item.date);
      if (Number.isNaN(d.getTime())) return;
      events.push({
        questionId,
        date: item.date,
        ymd: getTurkeyYMD(d),
        isCorrect: Boolean(item.isCorrect),
        boxLevel: Number(item.boxLevel) || 0
      });
    });
  });
  return events;
}

export function summarizeLeitnerData(leitnerData = {}, now = new Date()) {
  const entries = Object.values(leitnerData || {}).filter(Boolean);
  const nowTime = now.getTime();
  let mastered = 0;
  let verified = 0;
  let dueCount = 0;

  entries.forEach((entry) => {
    const boxLevel = Number(entry.boxLevel) || 1;
    if (boxLevel >= 5) mastered += 1;
    const history = Array.isArray(entry.history) ? entry.history : [];
    if (history.some((h) => h && h.isCorrect)) verified += 1;
    if (boxLevel < 5) {
      const nextTime = entry.nextReviewDate ? new Date(entry.nextReviewDate).getTime() : NaN;
      if (Number.isNaN(nextTime) || nextTime <= nowTime) dueCount += 1;
    }
  });

  return {
    tracked: entries.length,
    mastered,
    verified,
    dueCount
  };
}

export function buildMistakeInsights({
  submissions = [],
  errors = [],
  leitnerData = {},
  today = new Date()
} = {}) {
  const { reasons, total, hasEnoughData, minSample, remainingForPct, topReason } =
    computeMistakeReasonStats({ submissions, errors });
  const repeatWarnings = computeRepeatWarnings({ submissions, today });
  const leitner = summarizeLeitnerData(leitnerData, today);
  const notebookList = Array.isArray(errors) ? errors : [];
  const resolved = notebookList.filter((err) => Boolean(err?.isResolved || err?.status === 'resolved'));

  return {
    reasons,
    totalTagged: total,
    topReason,
    reasonPctSufficient: hasEnoughData,
    reasonMinSample: minSample,
    reasonRemainingForPct: remainingForPct,
    repeatWarnings,
    repeatWindowDays: REPEAT_WINDOW_DAYS,
    repeatThreshold: REPEAT_THRESHOLD,
    leitner,
    notebook: {
      total: notebookList.length,
      resolved: resolved.length,
      open: Math.max(0, notebookList.length - resolved.length)
    }
  };
}
