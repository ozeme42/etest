import { getTurkeyYMD } from '../../../utils/dateHelpers';
import {
  addDaysYMD,
  getStudySessionYMD,
  getStudySessionDurationMinutes
} from '../../../utils/studySessionStats';

/**
 * Düzenlilik takvimi (ısı haritası) hesaplamaları.
 * Son N haftanın günlük çalışma yoğunluğunu submissions / mockExams /
 * studySessions / readingLogs / leitnerEvents kaynaklarından türetir.
 * Ayrı bir snapshot tablosu gerektirmez.
 */

const DAY_KEYS = ['Pzt', 'Sal', 'Çar', 'Prş', 'Cum', 'Cmt', 'Paz'];
const MONTHS_SHORT_TR = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara'
];

const DEFAULT_WEEKS = 16;
const MIN_WEEKS = 6;
const MAX_WEEKS = 26;

// Günlük yoğunluk eşikleri (soru + süre/2 + sayfa*1.5 + deneme*10 + tekrar*2)
const LEVEL_THRESHOLDS = [20, 50, 100];

function parseYMD(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 12);
}

function getWeekdayIndex(ymd) {
  return (parseYMD(ymd).getDay() + 6) % 7; // Pazartesi = 0
}

function extractSubmissionQuestionCount(s) {
  const explicit = Number(s.totalQuestions ?? s.questionCount ?? 0);
  if (explicit > 0) return explicit;
  if (Array.isArray(s.answers) && s.answers.length > 0) return s.answers.length;
  if (Array.isArray(s.studentAnswers) && s.studentAnswers.length > 0) return s.studentAnswers.length;
  const c = Number(s.correctCount ?? s.correct_count ?? 0);
  const w = Number(s.wrongCount ?? s.wrong_count ?? 0);
  const e = Number(
    s.blankCount ?? s.emptyCount ?? s.empty_count ?? s.blank_count ?? s.emptyAnswerCount ?? 0
  );
  return c + w + e;
}

function getMockExamQuestionCount(m) {
  let c = Number(m.totalCorrect ?? m.correctCount ?? 0);
  let w = Number(m.totalWrong ?? m.wrongCount ?? 0);
  let e = Number(m.totalEmpty ?? m.emptyCount ?? m.blankCount ?? 0);
  if (m.scores && typeof m.scores === 'object' && Object.keys(m.scores).length > 0) {
    let sc = 0;
    let sw = 0;
    let se = 0;
    Object.values(m.scores).forEach((val) => {
      sc += Number(val?.d ?? val?.c ?? val?.correct ?? 0);
      sw += Number(val?.y ?? val?.w ?? val?.wrong ?? 0);
      se += Number(val?.b ?? val?.e ?? val?.empty ?? 0);
    });
    if (sc + sw + se > 0) {
      c = sc;
      w = sw;
      e = se;
    }
  }
  const explicit = Number(m.totalQuestions ?? m.questionCount ?? 0);
  const total = c + w + e;
  return total > 0 ? total : explicit > 0 ? explicit : 0;
}

function createDayBucket() {
  return {
    questions: 0,
    studyMinutes: 0,
    readingPages: 0,
    examCount: 0,
    mistakesFixed: 0,
    mistakesRepeated: 0
  };
}

function getDayScore(bucket) {
  if (!bucket) return 0;
  return (
    bucket.questions +
    bucket.studyMinutes / 2 +
    bucket.readingPages * 1.5 +
    bucket.examCount * 10 +
    (bucket.mistakesFixed + bucket.mistakesRepeated) * 2
  );
}

function getLevel(score) {
  if (score <= 0) return 0;
  if (score < LEVEL_THRESHOLDS[0]) return 1;
  if (score < LEVEL_THRESHOLDS[1]) return 2;
  if (score < LEVEL_THRESHOLDS[2]) return 3;
  return 4;
}

function formatRangeLabel(startYMD, endYMD) {
  const s = parseYMD(startYMD);
  const e = parseYMD(endYMD);
  return `${s.getDate()} ${MONTHS_SHORT_TR[s.getMonth()]} – ${e.getDate()} ${
    MONTHS_SHORT_TR[e.getMonth()]
  } ${e.getFullYear()}`;
}

/**
 * Son `weeks` haftayı (bu hafta dahil) kapsayan günlük düzenlilik takvimi üretir.
 */
export function buildConsistencyCalendar({
  studentId = null,
  submissions = [],
  mockExams = [],
  studySessions = [],
  readingLogs = [],
  leitnerEvents = [],
  weeks = DEFAULT_WEEKS,
  today = new Date()
} = {}) {
  const safeWeeks = Math.min(MAX_WEEKS, Math.max(MIN_WEEKS, Math.floor(Number(weeks) || DEFAULT_WEEKS)));
  const todayYMD = getTurkeyYMD(today);
  const todayWeekday = getWeekdayIndex(todayYMD);
  const endYMD = addDaysYMD(todayYMD, 6 - todayWeekday); // bu haftanın pazarı
  const startYMD = addDaysYMD(endYMD, -(safeWeeks * 7 - 1));
  const totalDays = safeWeeks * 7;

  const dayMap = new Map();
  const touch = (ymd) => {
    if (!ymd || ymd < startYMD || ymd > endYMD) return null;
    let bucket = dayMap.get(ymd);
    if (!bucket) {
      bucket = createDayBucket();
      dayMap.set(ymd, bucket);
    }
    return bucket;
  };

  const countedSubmissionIds = new Set();
  (submissions || []).forEach((s) => {
    if (!s || s.status === 'in_progress' || s.status === 'draft') return;
    const key = String(s.id || s.submissionId || s.supabaseId || `${s.testId}_${s.submittedAt}`);
    if (countedSubmissionIds.has(key)) return;
    countedSubmissionIds.add(key);

    if (studentId) {
      const sid = String(s.studentId ?? s.userId ?? s.student_id ?? '');
      if (sid && sid !== String(studentId)) return;
    }

    const ymd = getTurkeyYMD(s.submittedAt || s.completedAt || s.createdAt || s.date);
    const bucket = touch(ymd);
    if (!bucket) return;
    bucket.questions += Math.max(1, extractSubmissionQuestionCount(s));
  });

  const countedMockIds = new Set();
  (mockExams || []).forEach((m) => {
    if (!m) return;
    const key = String(m.id || `mock_${m.title || ''}_${m.date || m.createdAt || ''}`);
    if (countedMockIds.has(key)) return;
    countedMockIds.add(key);

    const ymd = getTurkeyYMD(m.date || m.createdAt || m.submittedAt || m.completedAt);
    const bucket = touch(ymd);
    if (!bucket) return;
    bucket.questions += Math.max(1, getMockExamQuestionCount(m));
    bucket.examCount += 1;
  });

  (studySessions || []).forEach((session) => {
    if (!session || session.completed === false) return;
    if (studentId) {
      const sid = String(session.studentId ?? session.student_id ?? session.userId ?? '');
      if (sid && sid !== String(studentId)) return;
    }
    const ymd = getStudySessionYMD(session);
    const bucket = touch(ymd);
    if (!bucket) return;

    const mins = getStudySessionDurationMinutes(session);
    if (mins > 0) bucket.studyMinutes += mins;

    // Optik test oturumları aynı zamanda submission olarak kaydedilir;
    // soru sayısını iki kez saymamak için yalnızca manuel soru modu eklenir.
    const source = String(session.source || '');
    const sessionQuestions = Number(session.questionsSolved ?? session.questions_solved ?? 0) || 0;
    if (source !== 'optical_quiz' && sessionQuestions > 0) {
      bucket.questions += sessionQuestions;
    }
  });

  (readingLogs || []).forEach((log) => {
    if (!log) return;
    const ymd = getTurkeyYMD(log.date || log.timestamp || log.createdAt);
    const bucket = touch(ymd);
    if (!bucket) return;
    const pages = Number(log.pagesRead ?? log.pages ?? 0) || 0;
    if (pages > 0) bucket.readingPages += pages;
  });

  (leitnerEvents || []).forEach((ev) => {
    if (!ev) return;
    const ymd = ev.ymd || (ev.date ? getTurkeyYMD(ev.date) : null);
    const bucket = touch(ymd);
    if (!bucket) return;
    if (ev.isCorrect) bucket.mistakesFixed += 1;
    else bucket.mistakesRepeated += 1;
  });

  const days = [];
  const todayIndex = safeWeeks * 7 - 1 - (6 - todayWeekday);
  let activeDays = 0;
  let totalQuestions = 0;
  let totalStudyMinutes = 0;
  let totalReadingPages = 0;
  let bestDay = null;

  for (let i = 0; i < totalDays; i += 1) {
    const ymd = addDaysYMD(startYMD, i);
    const bucket = dayMap.get(ymd) || createDayBucket();
    const score = getDayScore(bucket);
    const hasActivity = score > 0;
    const date = parseYMD(ymd);
    const isToday = ymd === todayYMD;
    const isFuture = ymd > todayYMD;

    if (hasActivity && !isFuture) {
      activeDays += 1;
      totalQuestions += bucket.questions;
      totalStudyMinutes += bucket.studyMinutes;
      totalReadingPages += bucket.readingPages;
      if (!bestDay || score > bestDay.score) {
        bestDay = {
          ymd,
          dateLabel: `${date.getDate()}.${date.getMonth() + 1}`,
          dayName: DAY_KEYS[(date.getDay() + 6) % 7],
          questions: bucket.questions,
          studyMinutes: bucket.studyMinutes,
          score
        };
      }
    }

    days.push({
      ymd,
      weekday: (date.getDay() + 6) % 7,
      weekIndex: Math.floor(i / 7),
      dayName: DAY_KEYS[(date.getDay() + 6) % 7],
      dateLabel: `${date.getDate()}.${date.getMonth() + 1}`,
      score,
      level: isFuture ? 0 : getLevel(score),
      questions: bucket.questions,
      studyMinutes: bucket.studyMinutes,
      readingPages: bucket.readingPages,
      examCount: bucket.examCount,
      mistakesFixed: bucket.mistakesFixed,
      mistakesRepeated: bucket.mistakesRepeated,
      hasActivity,
      isToday,
      isFuture
    });
  }

  const trackedDays = todayIndex + 1;

  // Güncel seri: bugün aktifse bugünden, değilse dünden geriye doğru.
  let currentStreak = 0;
  let cursor = days[todayIndex]?.hasActivity ? todayIndex : todayIndex - 1;
  while (cursor >= 0 && days[cursor]?.hasActivity) {
    currentStreak += 1;
    cursor -= 1;
  }

  // En uzun seri: bugüne kadarki günlerde.
  let longestStreak = 0;
  let run = 0;
  for (let i = 0; i <= todayIndex; i += 1) {
    if (days[i]?.hasActivity) {
      run += 1;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 0;
    }
  }

  const weekColumns = [];
  for (let w = 0; w < safeWeeks; w += 1) {
    const start = addDaysYMD(startYMD, w * 7);
    const end = addDaysYMD(start, 6);
    const weekDays = days.filter((d) => d.weekIndex === w);
    const firstDate = parseYMD(start);
    const prevStart = w > 0 ? parseYMD(addDaysYMD(startYMD, (w - 1) * 7)) : null;
    const isMonthStart = !prevStart || prevStart.getMonth() !== firstDate.getMonth();
    weekColumns.push({
      index: w,
      startYMD: start,
      endYMD: end,
      activeDays: weekDays.filter((d) => d.hasActivity && !d.isFuture).length,
      questions: weekDays.reduce((sum, d) => sum + d.questions, 0),
      studyMinutes: weekDays.reduce((sum, d) => sum + d.studyMinutes, 0),
      monthLabel: isMonthStart ? MONTHS_SHORT_TR[firstDate.getMonth()] : ''
    });
  }

  return {
    weeks: safeWeeks,
    startYMD,
    endYMD,
    todayYMD,
    rangeLabel: formatRangeLabel(startYMD, endYMD),
    days,
    weekColumns,
    summary: {
      activeDays,
      trackedDays,
      activePct: trackedDays > 0 ? Math.round((activeDays / trackedDays) * 100) : 0,
      currentStreak,
      longestStreak,
      totalQuestions,
      totalStudyMinutes,
      totalReadingPages,
      bestDay,
      hasData: activeDays > 0
    }
  };
}
