import { getTurkeyToday, getTurkeyYMD, getTurkeyWeekRange } from '../../../utils/dateHelpers';

const SHORT_DAYS_TR = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];
const SHORT_MONTHS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

function parseYMD(ymd) {
  const [y, m, d] = String(ymd || '').split('-').map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 12, 0, 0);
}

function formatYMD(dt) {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysYMD(ymd, delta) {
  const dt = parseYMD(ymd) || new Date();
  dt.setDate(dt.getDate() + delta);
  return formatYMD(dt);
}

function formatShortDate(ymd) {
  const dt = parseYMD(ymd);
  if (!dt) return ymd || '';
  return `${dt.getDate()} ${SHORT_MONTHS_TR[dt.getMonth()]}`;
}

function formatFullDateTr(ymd) {
  const dt = parseYMD(ymd);
  if (!dt) return ymd || '';
  return `${dt.getDate()} ${SHORT_MONTHS_TR[dt.getMonth()]} ${dt.getFullYear()} ${SHORT_DAYS_TR[dt.getDay()]}`;
}

function getSubCounts(s) {
  const correct = Number(s?.correctCount ?? s?.correct_count ?? s?.correct ?? 0) || 0;
  const wrong = Number(s?.wrongCount ?? s?.wrong_count ?? s?.wrong ?? 0) || 0;
  const blank = Number(s?.blankCount ?? s?.emptyCount ?? s?.empty_count ?? s?.blank_count ?? s?.blank ?? 0) || 0;
  let total = 0;
  if (Number(s?.totalQuestions) > 0) total = Number(s.totalQuestions);
  else if (Array.isArray(s?.answers) && s.answers.length > 0) total = s.answers.length;
  else if (Array.isArray(s?.studentAnswers) && s.studentAnswers.length > 0) total = s.studentAnswers.length;
  else total = correct + wrong + blank;
  if (total <= 0) total = 12;
  return { correct, wrong, blank, total };
}

function getMockCounts(m) {
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  if (m?.totalCorrect !== undefined || m?.totalWrong !== undefined) {
    correct = Number(m.totalCorrect || 0) || 0;
    wrong = Number(m.totalWrong || 0) || 0;
    blank = Number(m.totalEmpty || 0) || 0;
  } else if (m?.scores && typeof m.scores === 'object') {
    Object.values(m.scores).forEach((sc) => {
      correct += Number(sc?.d || 0) || 0;
      wrong += Number(sc?.y || 0) || 0;
      blank += Number(sc?.b || 0) || 0;
    });
  }
  const sum = correct + wrong + blank;
  const total = sum > 0 ? sum : Number(m?.totalQuestions || m?.questionCount || 90);
  return { correct, wrong, blank, total };
}

export function buildQuestionActivitySeries({
  studentSubmissions = [],
  mockExams = [],
  coachingProfile = null,
  range = 'week'
}) {
  const todayYMD = getTurkeyToday();
  const { startYMD: weekStartYMD } = getTurkeyWeekRange();
  const dailyMap = new Map();
  const countedIds = new Set();

  const ensureDay = (ymd) => {
    if (!dailyMap.has(ymd)) {
      dailyMap.set(ymd, {
        date: ymd,
        questions: 0,
        correct: 0,
        wrong: 0,
        blank: 0,
        testsCount: 0
      });
    }
    return dailyMap.get(ymd);
  };

  (studentSubmissions || []).forEach((s) => {
    if (!s || s.status === 'in_progress' || s.status === 'draft') return;
    const isManual =
      s.isManual === true ||
      s.sourceType === 'manual_test' ||
      String(s.id || '').startsWith('sub_manual') ||
      String(s.testId || '').startsWith('sub_manual');
    if (isManual && s.approvalStatus !== 'approved' && s.isApproved !== true && s.status !== 'completed') {
      return;
    }
    const subKey = s.id || s.supabaseId || `${s.testId}_${s.submittedAt}`;
    if (countedIds.has(subKey)) return;
    countedIds.add(subKey);

    const ymd = getTurkeyYMD(s.submittedAt || s.completedAt || s.createdAt || s.date);
    if (!ymd) return;
    const c = getSubCounts(s);
    const bucket = ensureDay(ymd);
    bucket.questions += c.total;
    bucket.correct += c.correct;
    bucket.wrong += c.wrong;
    bucket.blank += c.blank;
    bucket.testsCount += 1;
  });

  (mockExams || []).forEach((m) => {
    if (!m) return;
    const mKey = m.id || `mock_${m.title}_${m.date}`;
    if (countedIds.has(mKey)) return;
    countedIds.add(mKey);

    const ymd = getTurkeyYMD(m.date || m.createdAt || m.submittedAt);
    if (!ymd) return;
    const c = getMockCounts(m);
    const bucket = ensureDay(ymd);
    bucket.questions += c.total;
    bucket.correct += c.correct;
    bucket.wrong += c.wrong;
    bucket.blank += c.blank;
    bucket.testsCount += 1;
  });

  if (Array.isArray(coachingProfile?.dailyLogs)) {
    coachingProfile.dailyLogs.forEach((log) => {
      if (!log?.date) return;
      const ymd = getTurkeyYMD(log.date);
      const logQ = Number(log.questionCount || log.questionsCount || 0) || 0;
      if (ymd && logQ > 0) {
        const bucket = ensureDay(ymd);
        bucket.questions = Math.max(bucket.questions, logQ);
      }
    });
  }

  let points = [];
  let dailyRows = [];
  let periodDayCount = 7;

  if (range === 'week') {
    periodDayCount = 7;
    for (let i = 0; i < 7; i += 1) {
      const ymd = addDaysYMD(weekStartYMD, i);
      const dt = parseYMD(ymd);
      const row = dailyMap.get(ymd) || { date: ymd, questions: 0, correct: 0, wrong: 0, blank: 0, testsCount: 0 };
      const graded = row.correct + row.wrong;
      const pt = {
        key: ymd,
        label: dt ? SHORT_DAYS_TR[dt.getDay()] : ymd,
        fullLabel: formatFullDateTr(ymd),
        isToday: ymd === todayYMD,
        ...row,
        accuracyPct: graded > 0 ? Math.round((row.correct / graded) * 100) : null
      };
      points.push(pt);
      if (row.questions > 0) dailyRows.push(pt);
    }
  } else if (range === 'month') {
    periodDayCount = 30;
    for (let i = 29; i >= 0; i -= 1) {
      const ymd = addDaysYMD(todayYMD, -i);
      const dt = parseYMD(ymd);
      const row = dailyMap.get(ymd) || { date: ymd, questions: 0, correct: 0, wrong: 0, blank: 0, testsCount: 0 };
      const graded = row.correct + row.wrong;
      const pt = {
        key: ymd,
        label: dt ? `${dt.getDate()} ${SHORT_MONTHS_TR[dt.getMonth()].slice(0, 3)}` : ymd,
        shortLabel: dt ? String(dt.getDate()) : ymd,
        fullLabel: formatFullDateTr(ymd),
        isToday: ymd === todayYMD,
        ...row,
        accuracyPct: graded > 0 ? Math.round((row.correct / graded) * 100) : null
      };
      points.push(pt);
      if (row.questions > 0) dailyRows.push(pt);
    }
  } else {
    // 'all': collect all recorded dates; group by month if spanning > 45 days
    const allDates = Array.from(dailyMap.keys()).sort();
    if (allDates.length === 0) {
      periodDayCount = 1;
      points = [];
    } else {
      const firstDt = parseYMD(allDates[0]);
      const lastDt = parseYMD(todayYMD) || new Date();
      const spanDays = Math.max(1, Math.round((lastDt - (firstDt || lastDt)) / 86400000) + 1);
      periodDayCount = spanDays;

      allDates.forEach((ymd) => {
        const row = dailyMap.get(ymd);
        if (!row || row.questions <= 0) return;
        const graded = row.correct + row.wrong;
        dailyRows.push({
          key: ymd,
          label: formatShortDate(ymd),
          fullLabel: formatFullDateTr(ymd),
          isToday: ymd === todayYMD,
          ...row,
          accuracyPct: graded > 0 ? Math.round((row.correct / graded) * 100) : null
        });
      });

      if (spanDays <= 45) {
        const count = Math.min(45, spanDays);
        for (let i = count - 1; i >= 0; i -= 1) {
          const ymd = addDaysYMD(todayYMD, -i);
          const row = dailyMap.get(ymd) || { date: ymd, questions: 0, correct: 0, wrong: 0, blank: 0, testsCount: 0 };
          const graded = row.correct + row.wrong;
          points.push({
            key: ymd,
            label: formatShortDate(ymd),
            fullLabel: formatFullDateTr(ymd),
            isToday: ymd === todayYMD,
            ...row,
            accuracyPct: graded > 0 ? Math.round((row.correct / graded) * 100) : null
          });
        }
      } else {
        const monthMap = new Map();
        const cursor = new Date(firstDt.getFullYear(), firstDt.getMonth(), 1, 12, 0, 0);
        const endCursor = new Date(lastDt.getFullYear(), lastDt.getMonth(), 1, 12, 0, 0);
        let guard = 0;
        while (cursor <= endCursor && guard < 48) {
          const ym = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
          monthMap.set(ym, {
            key: ym,
            label: `${SHORT_MONTHS_TR[cursor.getMonth()]} ${String(cursor.getFullYear()).slice(2)}`,
            fullLabel: `${SHORT_MONTHS_TR[cursor.getMonth()]} ${cursor.getFullYear()}`,
            isToday: ym === todayYMD.slice(0, 7),
            questions: 0,
            correct: 0,
            wrong: 0,
            blank: 0,
            testsCount: 0
          });
          cursor.setMonth(cursor.getMonth() + 1);
          guard += 1;
        }
        allDates.forEach((ymd) => {
          const ym = ymd.slice(0, 7);
          const row = dailyMap.get(ymd);
          if (!monthMap.has(ym) || !row) return;
          const b = monthMap.get(ym);
          b.questions += row.questions;
          b.correct += row.correct;
          b.wrong += row.wrong;
          b.blank += row.blank;
          b.testsCount += row.testsCount;
        });
        points = Array.from(monthMap.values()).map((b) => {
          const graded = b.correct + b.wrong;
          return {
            ...b,
            accuracyPct: graded > 0 ? Math.round((b.correct / graded) * 100) : null
          };
        });
      }
    }
  }

  const totalQuestions = dailyRows.reduce((a, r) => a + r.questions, 0);
  const totalCorrect = dailyRows.reduce((a, r) => a + r.correct, 0);
  const totalWrong = dailyRows.reduce((a, r) => a + r.wrong, 0);
  const totalBlank = dailyRows.reduce((a, r) => a + r.blank, 0);
  const totalTests = dailyRows.reduce((a, r) => a + r.testsCount, 0);
  const gradedTotal = totalCorrect + totalWrong;
  const accuracyPct = gradedTotal > 0 ? Math.round((totalCorrect / gradedTotal) * 100) : null;
  const activeDaysCount = dailyRows.length;
  const avgPerPeriodDay = periodDayCount > 0 ? Math.round(totalQuestions / periodDayCount) : 0;
  const avgPerActiveDay = activeDaysCount > 0 ? Math.round(totalQuestions / activeDaysCount) : 0;
  const avgPerBucket = points.length > 0 ? Math.round(points.reduce((a, p) => a + p.questions, 0) / points.length) : 0;
  const bestDay =
    dailyRows.length > 0
      ? [...dailyRows].sort((a, b) => b.questions - a.questions)[0]
      : null;

  return {
    range,
    points,
    dailyRows: [...dailyRows].sort((a, b) => b.date.localeCompare(a.date)),
    stats: {
      totalQuestions,
      totalCorrect,
      totalWrong,
      totalBlank,
      totalTests,
      accuracyPct,
      activeDaysCount,
      periodDayCount,
      avgPerPeriodDay,
      avgPerActiveDay,
      avgPerBucket,
      bestDay
    }
  };
}