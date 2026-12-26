import { toUUID } from '../../../services/supabaseService';
import { getTurkeyToday, getTurkeyYMD, getTurkeyWeekRange, getTurkeyMonthRange } from '../../../utils/dateHelpers';
import {
  isHomeworkForStudent,
  isStandardOrMixedBook,
  isExamBook,
  isSubmissionMatchingBookTest,
  createCompositeTestKey,
  getSubmissionCompositeKey,
  sortBookTestsInOrder
} from '../../../utils/testResolver';

/**
 * Returns a time-of-day greeting in Turkish.
 */
export function getTurkishGreeting(hour = new Date().getHours()) {
  if (hour >= 5 && hour < 12) return 'Günaydın';
  if (hour >= 12 && hour < 18) return 'İyi günler';
  return 'İyi akşamlar';
}

/**
 * Builds a comprehensive Set of all ID aliases (raw ID, UUID, email/name matches) for a student.
 */
export function buildStudentIdSet(student, users = []) {
  const ids = new Set();
  if (!student) return ids;

  const addId = (val) => {
    if (!val) return;
    const str = String(val).trim();
    if (!str) return;
    ids.add(str);
    const uuid = toUUID(str);
    if (uuid) ids.add(uuid);
  };

  addId(student.id);
  addId(student.student_id);
  addId(student.studentId);
  addId(student.uuid);

  const sName = String(student.name || '').trim().toLowerCase();
  const sEmail = String(student.email || '').trim().toLowerCase();

  (users || []).forEach((u) => {
    if (!u) return;
    const uName = String(u.name || '').trim().toLowerCase();
    const uEmail = String(u.email || '').trim().toLowerCase();
    const isNameMatch = sName && uName && sName === uName;
    const isEmailMatch = sEmail && uEmail && (sEmail === uEmail || sEmail.split('@')[0] === uEmail.split('@')[0]);
    if (isNameMatch || isEmailMatch) {
      addId(u.id);
      addId(u.student_id);
      addId(u.studentId);
      addId(u.uuid);
    }
  });

  return ids;
}

/**
 * Collects and deduplicates all completed submissions belonging to a student.
 */
export function filterStudentSubmissions(submissions = [], homeworks = [], student, users = []) {
  if (!student) return [];
  const idSet = buildStudentIdSet(student, users);
  const isMatch = (sub) => {
    if (!sub) return false;
    const sid = String(sub.studentId || sub.student_id || sub.user_id || sub.userId || '');
    if (!sid) return false;
    return idSet.has(sid) || (toUUID(sid) && idSet.has(toUUID(sid)));
  };

  const list = (submissions || []).filter(isMatch);
  const seenIds = new Set(list.map((x) => x.id).filter(Boolean));
  const seenTestIds = new Set(list.map((x) => x.testId || x.test_id || x.bookTestId).filter(Boolean));
  const seenHwIds = new Set(list.map((x) => x.hwId || x.hw_id || (x.type === 'physicalExam' ? x.testId : null)).filter(Boolean));

  (homeworks || []).forEach((hw) => {
    const hwSubs = hw?.submissions || hw?.raw_data?.submissions || [];
    const hasHw =
      seenHwIds.has(hw.id) ||
      (toUUID(hw.id) && seenHwIds.has(String(toUUID(hw.id)))) ||
      seenTestIds.has(hw.id) ||
      (toUUID(hw.id) && seenTestIds.has(String(toUUID(hw.id))));

    (hwSubs || []).forEach((sub) => {
      if (!isMatch(sub)) return;
      const subId = sub.id || sub.submissionId || sub.supabaseId;
      const subTestId = sub.testId || sub.test_id || sub.bookTestId;
      if (hasHw && !subTestId) return;
      if (subId && seenIds.has(subId)) return;
      if (subTestId && seenTestIds.has(subTestId)) return;

      const completeSub = {
        ...sub,
        id: subId || `hw_sub_${hw.id}_${student.id}`,
        hwId: hw.id,
        testId: subTestId || hw.id,
        title: sub.title || sub.testTitle || hw.title,
        testTitle: sub.testTitle || sub.title || hw.title,
        type: sub.type || hw.type || 'homework'
      };
      list.push(completeSub);
      if (completeSub.id) seenIds.add(completeSub.id);
      if (completeSub.testId) seenTestIds.add(completeSub.testId);
      seenHwIds.add(hw.id);
    });
  });

  return list;
}

/**
 * Counts questions solved across today, this week, this month, and total.
 */
export function computeSolvedQuestionsStats({ studentSubmissions = [], mockExams = [], coachingProfile = null }) {
  const todayYMD = getTurkeyToday();
  const { startYMD: weekStartYMD, endYMD: weekEndYMD } = getTurkeyWeekRange();
  const { startYMD: monthStartYMD, endYMD: monthEndYMD } = getTurkeyMonthRange();
  const countedIds = new Set();

  let today = 0;
  let thisWeek = 0;
  let thisMonth = 0;
  let total = 0;

  studentSubmissions.forEach((s) => {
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

    let qCount = 0;
    if (Number(s.totalQuestions) > 0) qCount = Number(s.totalQuestions);
    else if (Array.isArray(s.answers) && s.answers.length > 0) qCount = s.answers.length;
    else if (Array.isArray(s.studentAnswers) && s.studentAnswers.length > 0) qCount = s.studentAnswers.length;
    else {
      qCount =
        Number(s.correctCount || s.correct_count || 0) +
        Number(s.wrongCount || s.wrong_count || 0) +
        Number(s.blankCount || s.emptyCount || s.empty_count || s.blank_count || 0);
    }
    if (qCount <= 0) qCount = 12;

    total += qCount;
    const subYMD = getTurkeyYMD(s.submittedAt || s.completedAt || s.createdAt || s.date);
    if (subYMD) {
      if (subYMD === todayYMD) today += qCount;
      if (subYMD >= weekStartYMD && subYMD <= weekEndYMD) thisWeek += qCount;
      if (subYMD >= monthStartYMD && subYMD <= monthEndYMD) thisMonth += qCount;
    }
  });

  (mockExams || []).forEach((m) => {
    if (!m) return;
    const mKey = m.id || `mock_${m.title}_${m.date}`;
    if (countedIds.has(mKey)) return;
    countedIds.add(mKey);

    let qCount = 0;
    if (m.totalCorrect !== undefined || m.totalWrong !== undefined) {
      qCount = Number(m.totalCorrect || 0) + Number(m.totalWrong || 0) + Number(m.totalEmpty || 0);
    } else if (m.scores && typeof m.scores === 'object') {
      Object.values(m.scores).forEach((sc) => {
        qCount += Number(sc?.d || 0) + Number(sc?.y || 0) + Number(sc?.b || 0);
      });
    }
    if (qCount <= 0) qCount = Number(m.totalQuestions || m.questionCount || 90);

    total += qCount;
    const subYMD = getTurkeyYMD(m.date || m.createdAt || m.submittedAt);
    if (subYMD) {
      if (subYMD === todayYMD) today += qCount;
      if (subYMD >= weekStartYMD && subYMD <= weekEndYMD) thisWeek += qCount;
      if (subYMD >= monthStartYMD && subYMD <= monthEndYMD) thisMonth += qCount;
    }
  });

  if (Array.isArray(coachingProfile?.dailyLogs)) {
    coachingProfile.dailyLogs.forEach((log) => {
      if (!log?.date) return;
      const logQ = Number(log.questionCount || log.questionsCount || 0);
      if (logQ > 0 && getTurkeyYMD(log.date) === todayYMD) {
        today = Math.max(today, logQ);
      }
    });
  }

  return { today, thisWeek, thisMonth, total };
}

/**
 * Counts total questions solved today across submissions, mock exams, and daily logs.
 */
export function computeSolvedTodayCount(params) {
  return computeSolvedQuestionsStats(params).today;
}

/**
 * Computes overall student accuracy percentage synced with submissions and mock exams.
 */
export function computeOverallSuccessRate({ studentSubmissions = [], otherHomeworkSubmissions = [], generalTrialExams = [] }) {
  let totalCorrect = 0;
  let totalQuestions = 0;

  const primarySubs =
    studentSubmissions.length > 0
      ? studentSubmissions
      : [...otherHomeworkSubmissions, ...generalTrialExams];

  primarySubs.forEach((s) => {
    if (
      !s ||
      s.isPendingEvaluation ||
      s.isPendingApproval ||
      s.isPendingEval ||
      (s.isOpenEnded && !s.isEvaluated && !s.isEvaluatedByTeacher) ||
      s.status === 'in_progress' ||
      s.status === 'draft'
    ) {
      return;
    }

    const c = Number(s.correctCount ?? s.correct_count) || 0;
    const w = Number(s.wrongCount ?? s.wrong_count) || 0;
    const e = Number(s.emptyCount ?? s.empty_count ?? s.blankCount) || 0;
    const explicitTotal = Number(s.totalQuestions ?? s.questionCount) || 0;
    const q = c + w + e > 0 ? c + w + e : explicitTotal;

    if (q > 0) {
      totalCorrect += c;
      totalQuestions += q;
    }
  });

  return totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
}

/**
 * Normalizes monthly, weekly, daily coaching goals and visual student goals.
 */
export function buildGoalTrackingData({ studentId, coachingProfile = {}, goals = [], solvedQuestionsStats = {}, xpStats = {} }) {
  if (!studentId) {
    return { hasAnyGoals: false, visualGoals: [], monthly: [], weekly: [], daily: [], totalItemsCount: 0 };
  }

  const parseGoalList = (rawVal, prefix, withDone = false) => {
    if (Array.isArray(rawVal)) {
      return rawVal.map((item, idx) =>
        typeof item === 'string' ? (withDone ? { id: `${prefix}_${idx}`, text: item, done: false } : { id: `${prefix}_${idx}`, text: item }) : item
      );
    }
    if (typeof rawVal === 'string' && rawVal.trim()) {
      return rawVal
        .split('\n')
        .filter(Boolean)
        .map((line, idx) => ({
          id: `${prefix}_${idx}`,
          text: line.replace(/^[•\-*\d.\s]+/, '').trim(),
          ...(withDone ? { done: false } : {})
        }));
    }
    return [];
  };

  const g = coachingProfile?.goals || {};
  const monthly = parseGoalList(coachingProfile?.monthlyGoals || g.monthlyGoals, 'm', true);
  const weekly = parseGoalList(coachingProfile?.weeklyGoals || g.weeklyGoals, 'w', false);
  const daily = parseGoalList(coachingProfile?.dailyGoals || g.dailyGoals, 'd', false);

  const visualGoals = (goals || [])
    .filter((item) => String(item.studentId) === String(studentId))
    .map((goalItem) => {
      if (goalItem.type === 'Soru') {
        const autoSystemValue =
          goalItem.period === 'Günlük'
            ? solvedQuestionsStats.today || 0
            : goalItem.period === 'Haftalık'
              ? solvedQuestionsStats.thisWeek || 0
              : goalItem.period === 'Aylık'
                ? solvedQuestionsStats.thisMonth || 0
                : solvedQuestionsStats.total || 0;
        return {
          ...goalItem,
          autoSystemValue,
          effectiveCurrent: Math.max(goalItem.current || 0, autoSystemValue),
          isAutoTracked: true
        };
      }
      if (goalItem.type === 'Puan') {
        const autoSystemValue =
          goalItem.period === 'Günlük'
            ? xpStats.todayXp || 0
            : goalItem.period === 'Haftalık'
              ? xpStats.weekXp || 0
              : xpStats.totalXp || 0;
        return {
          ...goalItem,
          autoSystemValue,
          effectiveCurrent: Math.max(goalItem.current || 0, autoSystemValue),
          isAutoTracked: true
        };
      }
      return {
        ...goalItem,
        effectiveCurrent: goalItem.current || 0,
        isAutoTracked: false
      };
    });

  const totalItemsCount = visualGoals.length + monthly.length + weekly.length + daily.length;
  return {
    hasAnyGoals: totalItemsCount > 0,
    monthly,
    weekly,
    daily,
    visualGoals,
    totalItemsCount
  };
}

/**
 * Computes assigned study-plan roadmaps and personal topic-pool roadmap progress.
 */
export function buildRoadmapSummary({ studyAssignments = [], studyPlans = [], coachingProfile = null, studentId }) {
  const myRoadmaps = (studyAssignments || [])
    .filter((a) => String(a.studentId) === String(studentId))
    .map((assignment) => {
      const targetPlanId = assignment.planId || assignment.studyPlanId;
      const plan = (studyPlans || []).find((p) => String(p.id) === String(targetPlanId));
      if (!plan) return null;

      let compTopics = [];
      if (Array.isArray(assignment.completedTopics)) compTopics = assignment.completedTopics;
      else if (typeof assignment.completedTopics === 'string') {
        try {
          compTopics = JSON.parse(assignment.completedTopics);
        } catch {}
      }

      const totalTopics = plan.subjects?.reduce((sum, s) => sum + (s.topics?.length || (s.dueDate ? 1 : 0)), 0) || 0;
      const doneTopics = compTopics.length;
      const pct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;
      return { assignment, plan, totalTopics, doneTopics, pct };
    })
    .filter(Boolean);

  let personalRoadmap = null;
  const rawPool = coachingProfile?.topicPool;
  if (Array.isArray(rawPool) && rawPool.length > 0) {
    let totalTopics = 0;
    let doneTopics = 0;
    let inProgressTopics = 0;
    let totalUnits = 0;

    rawPool.forEach((sub) => {
      if (Array.isArray(sub.units) && sub.units.length > 0) {
        totalUnits += sub.units.length;
        sub.units.forEach((u) => {
          (u.topics || []).forEach((t) => {
            totalTopics += 1;
            const status = typeof t === 'object' ? t?.status : 'Başlanmadı';
            if (status === 'Tamamlandı') doneTopics += 1;
            else if (status === 'Başlandı' || status === 'Öğrenildi' || status === 'Tekrar Yapıldı') inProgressTopics += 1;
          });
        });
      } else if (Array.isArray(sub.topics) && sub.topics.length > 0) {
        totalUnits += 1;
        sub.topics.forEach((t) => {
          totalTopics += 1;
          const status = typeof t === 'object' ? t?.status : 'Başlanmadı';
          if (status === 'Tamamlandı') doneTopics += 1;
          else if (status === 'Başlandı' || status === 'Öğrenildi' || status === 'Tekrar Yapıldı') inProgressTopics += 1;
        });
      }
    });

    if (totalTopics > 0) {
      personalRoadmap = {
        hasRoadmap: true,
        subjectCount: rawPool.length,
        unitCount: totalUnits,
        totalTopics,
        doneTopics,
        inProgressTopics,
        pct: Math.round((doneTopics / totalTopics) * 100)
      };
    }
  }

  return { myRoadmaps, personalRoadmap };
}

/**
 * Computes real daily solved question counts over the last 7 days (Turkey time).
 */
export function buildLast7DaysChart({ studentSubmissions = [], mockExams = [] }) {
  const DAYS_SHORT = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];
  const dayBuckets = new Map();
  const orderedKeys = [];

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const ymd = getTurkeyYMD(d);
    const label = offset === 0 ? 'Bugün' : DAYS_SHORT[d.getDay()];
    orderedKeys.push(ymd);
    dayBuckets.set(ymd, { ymd, label, questions: 0, correct: 0, isToday: offset === 0 });
  }

  const counted = new Set();

  studentSubmissions.forEach((s) => {
    if (!s || s.status === 'in_progress' || s.status === 'draft') return;
    const key = s.id || s.supabaseId || `${s.testId}_${s.submittedAt}`;
    if (counted.has(key)) return;
    counted.add(key);

    const ymd = getTurkeyYMD(s.submittedAt || s.completedAt || s.createdAt || s.date);
    const bucket = dayBuckets.get(ymd);
    if (!bucket) return;

    const c = Number(s.correctCount ?? s.correct_count ?? 0);
    const w = Number(s.wrongCount ?? s.wrong_count ?? 0);
    const e = Number(s.blankCount ?? s.emptyCount ?? s.empty_count ?? s.blank_count ?? 0);
    const explicit = Number(s.totalQuestions ?? s.questionCount ?? 0);
    const q = c + w + e > 0 ? c + w + e : explicit > 0 ? explicit : 12;

    bucket.questions += q;
    bucket.correct += c;
  });

  (mockExams || []).forEach((m) => {
    if (!m) return;
    const key = m.id || `mock_${m.title}_${m.date}`;
    if (counted.has(key)) return;
    counted.add(key);

    const ymd = getTurkeyYMD(m.date || m.createdAt || m.submittedAt);
    const bucket = dayBuckets.get(ymd);
    if (!bucket) return;

    const c = Number(m.totalCorrect || 0);
    const w = Number(m.totalWrong || 0);
    const e = Number(m.totalEmpty || 0);
    const q = c + w + e > 0 ? c + w + e : Number(m.totalQuestions || m.questionCount || 90);
    bucket.questions += q;
    bucket.correct += c;
  });

  return orderedKeys.map((k) => dayBuckets.get(k));
}

/**
 * Aggregates accuracy and question counts across canonical school subjects.
 */
export function buildSubjectPerformance({ otherHomeworkSubmissions = [], generalTrialExams = [] }) {
  const CANONICAL = [
    { key: 'Türkçe', aliases: ['türkçe', 'turkce', 'paragraf'] },
    { key: 'Matematik', aliases: ['matematik', 'geometri'] },
    { key: 'Fen Bilimleri', aliases: ['fen', 'fizik', 'kimya', 'biyoloji'] },
    { key: 'Sosyal Bilgiler', aliases: ['sosyal', 'inkılap', 'inkilap', 'tarih', 'coğrafya'] },
    { key: 'İngilizce', aliases: ['ingilizce', 'yabancı dil'] },
    { key: 'Din Kültürü', aliases: ['din', 'ahlak'] }
  ];

  const statsMap = new Map(
    CANONICAL.map((c) => [c.key, { subject: c.key, correct: 0, wrong: 0, empty: 0, total: 0 }])
  );

  const resolveKey = (rawName) => {
    const s = String(rawName || '').toLowerCase();
    const found = CANONICAL.find((c) => c.aliases.some((a) => s.includes(a)));
    return found ? found.key : null;
  };

  [...otherHomeworkSubmissions, ...generalTrialExams].forEach((item) => {
    if (!item) return;
    if (item.scores && typeof item.scores === 'object' && Object.keys(item.scores).length > 0) {
      Object.entries(item.scores).forEach(([subjName, sc]) => {
        const key = resolveKey(subjName);
        if (!key) return;
        const entry = statsMap.get(key);
        const c = Number(sc.d ?? sc.correct ?? 0);
        const w = Number(sc.y ?? sc.wrong ?? 0);
        const e = Number(sc.b ?? sc.empty ?? 0);
        entry.correct += c;
        entry.wrong += w;
        entry.empty += e;
        entry.total += c + w + e;
      });
    } else {
      const key = resolveKey(item.subjectName || item.subject);
      if (!key) return;
      const entry = statsMap.get(key);
      const c = Number(item.correctCount ?? item.totalCorrect ?? 0);
      const w = Number(item.wrongCount ?? item.totalWrong ?? 0);
      const e = Number(item.emptyCount ?? item.totalEmpty ?? 0);
      entry.correct += c;
      entry.wrong += w;
      entry.empty += e;
      entry.total += c + w + e;
    }
  });

  return Array.from(statsMap.values()).map((entry) => ({
    ...entry,
    accuracyPct: entry.total > 0 ? Math.round((entry.correct / entry.total) * 100) : 0
  }));
}

/**
 * Computes active tracked books and next unsolved test per book for quick continuation.
 */
export function buildAssignedBooksSummary({
  books = [],
  bookTests = [],
  homeworks = [],
  studentSubmissions = [],
  student,
  users = [],
  grades = []
}) {
  if (!student || !books.length) return [];
  const studentIds = buildStudentIdSet(student, users);
  const bookMap = new Map();

  const getNormKey = (b) =>
    `${String(b.title || '').trim().toLowerCase().replace(/\s+/g, ' ')}___${String(b.publisher || '').trim().toLowerCase().replace(/\s+/g, ' ')}`;

  // 1. Books referenced in student's homeworks
  (homeworks || []).forEach((hw) => {
    if (!hw || isExamBook(hw)) return;
    const isBookHw =
      hw.isBookAssignment ||
      hw.bookId ||
      hw.title?.includes('(Tüm Kitap Görevi)') ||
      hw.title?.includes('(Tüm Kitap)') ||
      hw.sourceType === 'trackedBook';
    if (!isBookHw || !isHomeworkForStudent(hw, student, grades)) return;

    let book = books.find(
      (b) => (String(b.id) === String(hw.bookId) || toUUID(b.id) === toUUID(hw.bookId)) && isStandardOrMixedBook(b)
    );
    if (!book && hw.title) {
      const cleanTitle = hw.title.replace(/\s*\(Tüm Kitap Görevi\)/gi, '').trim();
      book = books.find((b) => isStandardOrMixedBook(b) && (hw.title.includes(b.title) || b.title.includes(cleanTitle)));
    }
    if (!book) return;

    const k = getNormKey(book);
    if (!bookMap.has(k)) bookMap.set(k, book);
  });

  // 2. Books directly owned by or assigned to the student
  books.filter(isStandardOrMixedBook).forEach((b) => {
    const isOwner =
      (b.studentId && studentIds.has(String(b.studentId))) ||
      (b.userId && studentIds.has(String(b.userId))) ||
      (b.createdBy && studentIds.has(String(b.createdBy)));
    const isDirect =
      (Array.isArray(b.assignedStudents) && b.assignedStudents.some((sid) => studentIds.has(String(sid)))) ||
      (Array.isArray(b.targetIds) && b.targetIds.some((tid) => studentIds.has(String(tid))));
    if (isOwner || isDirect) {
      const k = getNormKey(b);
      if (!bookMap.has(k)) bookMap.set(k, b);
    }
  });

  // Pre-index completed submissions & book tests once in O(S + T) instead of O(Books * Tests * Subs)
  const solvedByComposite = new Map();
  const solvedById = new Map();
  const addIdMatch = (rawId, s) => {
    if (!rawId) return;
    const str = String(rawId);
    const clean = str.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
    if (!solvedById.has(str)) solvedById.set(str, s);
    if (clean && !solvedById.has(clean)) solvedById.set(clean, s);
    const u = toUUID(clean || str);
    if (u && !solvedById.has(u)) solvedById.set(u, s);
  };

  studentSubmissions.forEach((s) => {
    if (!s || s.status === 'in_progress' || s.status === 'draft') return;
    const compKey = getSubmissionCompositeKey(s);
    if (compKey && !solvedByComposite.has(compKey)) {
      solvedByComposite.set(compKey, s);
    }
    [s.testId, s.test_id, s.bookTestId, s.realTestId, s.metadata?.testId, s.metadata?.bookTestId, s.metadata?.realTestId].forEach((id) => addIdMatch(id, s));
    if (Array.isArray(s.bookTestIds)) {
      s.bookTestIds.forEach((id) => addIdMatch(id, s));
    }
  });

  const testsByBookId = new Map();
  const globalTestIdToBookId = new Map();
  (bookTests || []).forEach((bt) => {
    if (!bt) return;
    const btBId = String(bt.bookId || bt.book_id || '');
    if (!btBId) return;
    const btBUuid = toUUID(btBId);
    if (!testsByBookId.has(btBId)) testsByBookId.set(btBId, []);
    testsByBookId.get(btBId).push(bt);
    if (btBUuid && btBUuid !== btBId) {
      if (!testsByBookId.has(btBUuid)) testsByBookId.set(btBUuid, []);
      testsByBookId.get(btBUuid).push(bt);
    }
    const tid = String(bt.id || '');
    if (tid) {
      const clean = tid.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      globalTestIdToBookId.set(tid, btBId);
      if (clean) globalTestIdToBookId.set(clean, btBId);
      const u = toUUID(tid);
      if (u) globalTestIdToBookId.set(u, btBId);
    }
  });

  return Array.from(bookMap.values())
    .map((book) => {
      const bId = String(book.id);
      const bUuid = toUUID(bId);
      const testsInBook = sortBookTestsInOrder(testsByBookId.get(bId) || (bUuid ? testsByBookId.get(bUuid) : null) || [], book);

      const bookTestIdsSet = new Set();
      testsInBook.forEach((t) => {
        const tid = String(t.id || '');
        if (!tid) return;
        bookTestIdsSet.add(tid);
        bookTestIdsSet.add(tid.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, ''));
        const u = toUUID(tid);
        if (u) bookTestIdsSet.add(u);
      });

      const unmatchedBookSubs = studentSubmissions.filter((s) => {
        if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
        const sBId = String(s.bookId || s.metadata?.bookId || '');
        if (sBId) return sBId === bId || (bUuid && toUUID(sBId) === bUuid);
        const sTid = String(s.testId || s.test_id || s.bookTestId || s.realTestId || '');
        const sClean = sTid.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        if (sTid && (bookTestIdsSet.has(sTid) || bookTestIdsSet.has(sClean))) return false; // already handled via O(1) solvedById
        const ownerBook = (sTid && globalTestIdToBookId.get(sTid)) || (sClean && globalTestIdToBookId.get(sClean));
        if (ownerBook && ownerBook !== bId && (!bUuid || toUUID(ownerBook) !== bUuid)) return false;
        const sTitle = String(s.bookTitle || s.metadata?.bookTitle || '').trim().toLowerCase();
        return !sTitle || String(book.title || '').toLowerCase().includes(sTitle);
      });

      let solvedTests = 0;
      let nextTest = null;

      testsInBook.forEach((t) => {
        const tIdStr = String(t.id || '');
        const tClean = tIdStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        const tUuid = toUUID(tIdStr);
        const directSub = solvedById.get(tIdStr) || (tClean && solvedById.get(tClean)) || (tUuid && solvedById.get(tUuid));
        const compKey = createCompositeTestKey(book.title, t.subject || t.subjectName || '', t.unit || t.unitName || '', t.name || t.title);
        let matched = Boolean(directSub || (compKey && solvedByComposite.has(compKey)));

        if (!matched && unmatchedBookSubs.length > 0) {
          const ctxTest = { ...t, bookId: book.id, bookTitle: book.title, _resolvedEnriched: true };
          matched = unmatchedBookSubs.some((sub) => isSubmissionMatchingBookTest(sub, ctxTest, testsInBook, books));
        }

        if (matched) {
          solvedTests++;
        } else if (!nextTest) {
          nextTest = t;
        }
      });

      const totalTests = testsInBook.length > 0 ? testsInBook.length : (book.totalTests || 0);
      const progressPct = totalTests > 0 ? Math.min(100, Math.round((solvedTests / totalTests) * 100)) : 0;

      return {
        id: book.id,
        title: book.title || 'Kitap',
        publisher: book.publisher || '',
        subject: book.subject || book.subjects?.[0]?.name || 'Genel',
        totalTests,
        solvedTests,
        progressPct,
        nextTest: nextTest || testsInBook[0] || null
      };
    })
    .sort((a, b) => {
      // Prioritize in-progress books (1%-99%), then unstarted, then completed
      const score = (item) => (item.progressPct > 0 && item.progressPct < 100 ? 0 : item.progressPct === 0 ? 1 : 2);
      return score(a) - score(b);
    });
}

/**
 * Extracts pending/overdue homeworks not yet solved by the student.
 */
export function buildPendingHomeworksQueue({ homeworks = [], student, grades = [], studentSubmissions = [] }) {
  if (!student || !homeworks.length) return [];

  const solvedSet = new Set();
  studentSubmissions.forEach((s) => {
    if (!s || s.status === 'in_progress' || s.status === 'draft') return;
    [s.testId, s.realTestId, s.bookTestId, s.homeworkId, s.hwId, s.id, s.supabaseId].forEach((id) => {
      if (id) {
        const str = String(id);
        solvedSet.add(str);
        solvedSet.add(str.replace(/^bt_/, '').replace(/^q_/, '').replace(/^hw_/, ''));
      }
    });
  });

  const todayYMD = getTurkeyToday();

  return homeworks
    .filter((hw) => hw && isHomeworkForStudent(hw, student, grades))
    .filter((hw) => {
      const idStr = String(hw.id || '');
      const cleanId = idStr.replace(/^hw_/, '');
      if (solvedSet.has(idStr) || solvedSet.has(cleanId)) return false;
      if (Array.isArray(hw.tests) && hw.tests.length > 0) {
        return hw.tests.some((t) => {
          const tid = String(t.testId || t.id || '');
          return tid && !solvedSet.has(tid) && !solvedSet.has(tid.replace(/^bt_/, '').replace(/^q_/, ''));
        });
      }
      return true;
    })
    .map((hw) => {
      const dueYMD = hw.dueDate ? getTurkeyYMD(hw.dueDate) : null;
      return {
        id: hw.id,
        title: hw.title || 'Ödev',
        subject: hw.subject || 'Genel',
        dueYMD,
        isOverdue: Boolean(dueYMD && dueYMD < todayYMD),
        isBookHw: Boolean(hw.bookId || hw.isBookAssignment),
        bookId: hw.bookId || null,
        rawHomework: hw
      };
    })
    .sort((a, b) => Number(b.isOverdue) - Number(a.isOverdue));
}

/**
 * Picks the single clearest "Next Action" so the student immediately knows what to do first.
 */
export function selectPrimaryAction({ todayItems = [], catchUpTasks = [], pendingHomeworks = [], booksSummary = [] }) {
  const nextTodayTask = todayItems.find((item) => !item.done);
  if (nextTodayTask) {
    return {
      source: 'today',
      badge: 'Bugünkü Sıradaki Görev',
      title: nextTodayTask.title || nextTodayTask.topic || nextTodayTask.subject || 'Günlük Çalışma',
      subtitle: nextTodayTask.subject || 'Çalışma Programı',
      meta: nextTodayTask.duration ? `${nextTodayTask.duration} dk` : (nextTodayTask.questionCount ? `${nextTodayTask.questionCount} soru` : null),
      ctaLabel: 'Görevi Başlat',
      task: nextTodayTask
    };
  }

  const overdueHw = pendingHomeworks.find((hw) => hw.isOverdue) || pendingHomeworks[0];
  if (overdueHw) {
    return {
      source: 'homework',
      badge: overdueHw.isOverdue ? 'Geciken Ödev' : 'Bekleyen Ödev',
      title: overdueHw.title,
      subtitle: overdueHw.subject,
      meta: overdueHw.dueYMD || null,
      ctaLabel: 'Ödeve Git',
      homework: overdueHw
    };
  }

  if (catchUpTasks.length > 0) {
    const task = catchUpTasks[0];
    return {
      source: 'catchup',
      badge: `Eksik (${task.pastDayName || 'Bu Hafta'})`,
      title: task.title || task.topic || task.subject || 'Eksik Görev',
      subtitle: task.subject || 'Haftalık Program',
      meta: null,
      ctaLabel: 'Görevi Tamamla',
      task
    };
  }

  const activeBook = booksSummary.find((b) => b.progressPct < 100 && b.nextTest);
  if (activeBook) {
    return {
      source: 'book',
      badge: 'Kitaptan Devam Et',
      title: activeBook.nextTest.name || activeBook.nextTest.title || activeBook.title,
      subtitle: `${activeBook.title} · %${activeBook.progressPct} tamamlandı`,
      meta: null,
      ctaLabel: 'Testi Çöz',
      book: activeBook
    };
  }

  return null;
}

/**
 * Formats 7-day weekly progress bars cleanly for the mini overview widget.
 */
export function buildWeeklyMiniBars({ fullProcessedWeekMap = {}, daysOfWeek = [], todayDayKey }) {
  return daysOfWeek.map((day) => {
    const info = fullProcessedWeekMap[day.key];
    const totalCount = info?.totalCount || 0;
    const completedCount = info?.completedCount || 0;
    const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    return {
      key: day.key,
      short: day.short,
      name: day.name,
      totalCount,
      completedCount,
      pct,
      isToday: day.key === todayDayKey
    };
  });
}
