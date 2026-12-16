import { toUUID } from '../../../services/supabaseService';
import {
  getTurkeyYMD,
  getTurkeyToday,
  getTurkeyWeekRange,
  getTurkeyMonthRange
} from '../../../utils/dateHelpers';
import { buildStudentIdSet } from '../../student-home/domain/studentHomeSelectors';
import {
  Target,
  BookOpen,
  Brain,
  Timer,
  TrendingUp,
  Trophy,
  Flame,
  CalendarClock,
  GraduationCap
} from 'lucide-react';

export const WEEK_DAYS = ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'];
export const MONTH_WEEKS = ['Hafta 1', 'Hafta 2', 'Hafta 3', 'Hafta 4'];

export const DEFAULT_MONTHLY_GOALS = [
  { id: 'm1', text: 'Matematik Çarpanlar ve EKOK problemleri tamamlanacak', done: false },
  { id: 'm2', text: 'Türkçe Paragraf taktikleri ve 400 soru çözümü', done: true }
];

export const DEFAULT_WEEKLY_HABITS = [
  {
    id: 'w1',
    text: 'Haftada 400 soru + 2 deneme çözümü',
    weeks: { 'Hafta 1': true, 'Hafta 2': true, 'Hafta 3': false, 'Hafta 4': false }
  },
  {
    id: 'w2',
    text: 'Matematik yeni nesil problem kartları tekrarı',
    weeks: { 'Hafta 1': true, 'Hafta 2': false, 'Hafta 3': true, 'Hafta 4': false }
  }
];

export const DEFAULT_DAILY_HABITS = [
  {
    id: 'd1',
    text: 'Günlük 20 Paragraf sorusu (zaman tutularak)',
    days: { Pzt: true, Sal: true, Çrş: true, Prş: false, Cum: true, Cts: false, Paz: false }
  },
  {
    id: 'd2',
    text: 'Günlük 20 Matematik yeni nesil problem',
    days: { Pzt: true, Sal: true, Çrş: false, Prş: true, Cum: true, Cts: true, Paz: false }
  }
];

export const GOAL_TYPE_CONFIG = {
  Soru: {
    color: '#e11d48',
    bgClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25',
    icon: Target,
    unit: 'soru',
    quickStep: 10
  },
  Sayfa: {
    color: '#0284c7',
    bgClass: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25',
    icon: BookOpen,
    unit: 'sayfa',
    quickStep: 5
  },
  Konu: {
    color: '#7c3aed',
    bgClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25',
    icon: Brain,
    unit: 'konu',
    quickStep: 1
  },
  Dakika: {
    color: '#059669',
    bgClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25',
    icon: Timer,
    unit: 'dk',
    quickStep: 15
  },
  Net: {
    color: '#0891b2',
    bgClass: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/25',
    icon: TrendingUp,
    unit: 'net',
    quickStep: 1
  },
  Puan: {
    color: '#d97706',
    bgClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25',
    icon: Trophy,
    unit: 'puan',
    quickStep: 5
  }
};

export const PERIOD_CONFIG = {
  Günlük: {
    icon: Flame,
    badgeClass: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25'
  },
  Haftalık: {
    icon: CalendarClock,
    badgeClass: 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25'
  },
  Aylık: {
    icon: Trophy,
    badgeClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25'
  },
  'Uzun Vadeli': {
    icon: GraduationCap,
    badgeClass: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25'
  }
};

export const getGradeTargetLabel = (val) => {
  if (val === 'Teşekkür') return '🧡 Teşekkür Belgesi (70–84 Puan)';
  if (val === 'Takdir') return '🏅 Takdir Belgesi (85+ Puan)';
  if (val === 'Onur') return '⭐ Onur Belgesi (Tüm dersler yüksek)';
  return '🟢 Takçek (Temel Seviye)';
};

export const getExamTypeLabel = (type, customName) => {
  if (type === 'LGS 2026') return '🎓 LGS (Liselere Geçiş Sınavı)';
  if (type === 'YKS (TYT/AYT) 2026') return '🏛️ YKS (TYT & AYT Sınavı)';
  if (type === 'KPSS') return '💼 KPSS (Kamu Personeli Seçme Sınavı)';
  if (type === 'Ara Sınıf Takip & Takdir Hedefi') return '📊 Ara Sınıf Takip & Takdir Hedefi';
  return `✏️ ${customName || 'Özel Sınav'}`;
};

export const parseCheckableGoalList = (val, defaultItems = []) => {
  if (Array.isArray(val) && val.length > 0) return val;
  if (typeof val === 'string' && val.trim()) {
    return val
      .split('\n')
      .filter(Boolean)
      .map((line, i) => ({
        id: `chk_${i}_${Date.now()}`,
        text: line.replace(/^[•\-*\d.\s]+/, '').trim(),
        done: false
      }));
  }
  return defaultItems;
};

export const parseDailyHabitList = (val, defaultItems = []) => {
  const normalizeItem = (item, fallbackId) => ({
    id: item.id || fallbackId || `d_${Math.random()}`,
    text: typeof item === 'string' ? item : item.text || '',
    category: typeof item === 'object' && item.category ? item.category : 'Genel',
    startDate: typeof item === 'object' && item.startDate ? item.startDate : '',
    endDate: typeof item === 'object' && item.endDate ? item.endDate : '',
    reminderTime: typeof item === 'object' && item.reminderTime ? item.reminderTime : '',
    targetDays:
      typeof item === 'object' && Array.isArray(item.targetDays) && item.targetDays.length > 0
        ? item.targetDays
        : [...WEEK_DAYS],
    days: (typeof item === 'object' && item.days) || {
      Pzt: false,
      Sal: false,
      Çrş: false,
      Prş: false,
      Cum: false,
      Cts: false,
      Paz: false
    }
  });

  if (Array.isArray(val) && val.length > 0) {
    return val.map((item, idx) => normalizeItem(item, `d_${idx}_${Date.now()}`));
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split('\n')
      .filter(Boolean)
      .map((line, i) =>
        normalizeItem(
          {
            id: `dh_${i}_${Date.now()}`,
            text: line.replace(/^[•\-*\d.\s]+/, '').trim(),
            days: {
              Pzt: i % 2 === 0,
              Sal: true,
              Çrş: false,
              Prş: false,
              Cum: true,
              Cts: false,
              Paz: false
            }
          },
          `dh_${i}`
        )
      );
  }
  return (defaultItems || []).map((item, idx) => normalizeItem(item, `d_def_${idx}`));
};

export const parseWeeklyHabitList = (val, defaultItems = []) => {
  if (Array.isArray(val) && val.length > 0) {
    return val.map((item) => ({
      id: item.id || `w_${Math.random()}`,
      text: typeof item === 'string' ? item : item.text || '',
      weeks: item.weeks || { 'Hafta 1': false, 'Hafta 2': false, 'Hafta 3': false, 'Hafta 4': false }
    }));
  }
  if (typeof val === 'string' && val.trim()) {
    return val
      .split('\n')
      .filter(Boolean)
      .map((line) => ({
        id: `wh_${Math.random()}`,
        text: line.replace(/^[•\-*\d.\s]+/, '').trim(),
        weeks: { 'Hafta 1': true, 'Hafta 2': false, 'Hafta 3': false, 'Hafta 4': false }
      }));
  }
  return defaultItems;
};

/**
 * Computes real-time solved question statistics across submissions, homeworks, and mock exams.
 */
export function computeSolvedQuestionsStats({
  selectedStudent,
  users = [],
  submissions = [],
  homeworks = [],
  bookTests = [],
  books = [],
  mockExams = [],
  getMockExamsForStudent
}) {
  if (!selectedStudent) return { today: 0, thisWeek: 0, thisMonth: 0, total: 0 };

  const studentIds = buildStudentIdSet(selectedStudent, users);
  const studentIdStr = String(selectedStudent.id);

  const todayYMD = getTurkeyToday();
  const { startYMD: weekStartYMD, endYMD: weekEndYMD } = getTurkeyWeekRange();
  const { startYMD: monthStartYMD, endYMD: monthEndYMD } = getTurkeyMonthRange();

  let todayCount = 0;
  let weekCount = 0;
  let monthCount = 0;
  let totalCount = 0;
  const countedSubIds = new Set();

  const tally = (qCount, dateStr) => {
    totalCount += qCount;
    const subYMD = getTurkeyYMD(dateStr);
    if (!subYMD) return;
    if (subYMD === todayYMD) todayCount += qCount;
    if (subYMD >= weekStartYMD && subYMD <= weekEndYMD) weekCount += qCount;
    if (subYMD >= monthStartYMD && subYMD <= monthEndYMD) monthCount += qCount;
  };

  // 1. Evaluation Submissions
  (submissions || []).forEach((s) => {
    const sStudentId = s.studentId || s.student_id || s.user_id;
    if (!studentIds.has(String(sStudentId))) return;

    const isManualTest =
      s.isManual === true ||
      s.sourceType === 'manual_test' ||
      String(s.id || '').startsWith('sub_manual') ||
      String(s.testId || '').startsWith('sub_manual');

    if (isManualTest) {
      const isApproved =
        s.approvalStatus === 'approved' || s.isApproved === true || s.status === 'completed';
      if (!isApproved) return;
    } else {
      const testObj = (bookTests || []).find(
        (bt) =>
          String(bt.id) === String(s.bookTestId || s.testId) ||
          (toUUID(bt.id) && String(toUUID(bt.id)) === String(s.bookTestId || s.testId))
      );
      const bookObj = (books || []).find(
        (b) =>
          String(b.id) === String(s.bookId || testObj?.bookId) ||
          (toUUID(b.id) && String(toUUID(b.id)) === String(s.bookId || testObj?.bookId))
      );
      const parentHw = (homeworks || []).find(
        (h) =>
          String(h.id) === String(s.testId) ||
          String(h.id) === String(s.hwId) ||
          String(h.id) === String(s.homeworkId) ||
          (toUUID(h.id) &&
            (String(toUUID(h.id)) === String(s.testId) ||
              String(toUUID(h.id)) === String(s.hwId)))
      );

      if ((s.bookId || s.bookTestId || s.isExamBook) && !bookObj && !testObj) return;
      if ((s.hwId || s.homeworkId) && !parentHw && !testObj) return;
      if (!bookObj && !testObj && !parentHw) return;
    }

    const subId = s.id || s.supabaseId || `${s.testId}_${s.submittedAt}`;
    if (countedSubIds.has(subId)) return;
    countedSubIds.add(subId);

    let qCount = 0;
    if (s.totalQuestions && Number(s.totalQuestions) > 0) {
      qCount = Number(s.totalQuestions);
    } else if (Array.isArray(s.answers) && s.answers.length > 0) {
      qCount = s.answers.length;
    } else if (Array.isArray(s.studentAnswers) && s.studentAnswers.length > 0) {
      qCount = s.studentAnswers.length;
    } else if (s.correctCount !== undefined && s.wrongCount !== undefined) {
      qCount =
        Number(s.correctCount || 0) +
        Number(s.wrongCount || 0) +
        Number(s.emptyCount || s.blankCount || 0);
    }
    if (qCount <= 0) qCount = 20;

    tally(qCount, s.submittedAt || s.completedAt || s.createdAt || s.date);
  });

  // 2. Homework Submissions
  (homeworks || []).forEach((hw) => {
    (hw.submissions || []).forEach((sub) => {
      const subStudentId = sub.studentId || sub.student_id || sub.user_id;
      if (!studentIds.has(String(subStudentId))) return;
      if (sub.status === 'in_progress' || sub.status === 'draft') return;

      const subId = sub.id || `hw_${hw.id}_${studentIdStr}`;
      if (countedSubIds.has(subId)) return;
      countedSubIds.add(subId);

      const qCount = Number(
        hw.totalQuestions ||
          sub.totalQuestions ||
          (Array.isArray(sub.answers) ? sub.answers.length : 0) ||
          1
      );
      tally(qCount, sub.completedAt || sub.submittedAt || sub.createdAt || hw.createdAt);
    });
  });

  // 3. Mock Exams
  const studentMocks =
    typeof getMockExamsForStudent === 'function'
      ? getMockExamsForStudent(selectedStudent.id)
      : (mockExams || []).filter((m) => studentIds.has(String(m.studentId)));

  (studentMocks || []).forEach((m) => {
    if (!m) return;
    const mId = m.id || `mock_${m.title}_${m.date}`;
    if (countedSubIds.has(mId)) return;
    countedSubIds.add(mId);

    let qCount = 0;
    if (m.totalCorrect !== undefined || m.totalWrong !== undefined) {
      qCount =
        Number(m.totalCorrect || 0) + Number(m.totalWrong || 0) + Number(m.totalEmpty || 0);
    }
    if (qCount <= 0 && m.scores && typeof m.scores === 'object') {
      Object.values(m.scores).forEach((sc) => {
        qCount += Number(sc?.d || 0) + Number(sc?.y || 0) + Number(sc?.b || 0);
      });
    }
    if (qCount <= 0) qCount = Number(m.totalQuestions || m.questionCount || 90);

    tally(qCount, m.date || m.createdAt || m.submittedAt);
  });

  return { today: todayCount, thisWeek: weekCount, thisMonth: monthCount, total: totalCount };
}

export function computeStudentGoals({ goals = [], selectedStudent, users = [], solvedQuestionsStats, xpStats = {} }) {
  if (!selectedStudent) return [];
  const studentIds = buildStudentIdSet(selectedStudent, users);
  const raw = goals.filter((g) => studentIds.has(String(g.studentId)));
  return raw.map((g) => {
    if (g.type === 'Soru') {
      const autoVal =
        g.period === 'Günlük'
          ? solvedQuestionsStats.today
          : g.period === 'Haftalık'
          ? solvedQuestionsStats.thisWeek
          : g.period === 'Aylık'
          ? solvedQuestionsStats.thisMonth
          : solvedQuestionsStats.total;
      const effectiveCurrent = Math.max(g.current || 0, autoVal);
      return { ...g, current: effectiveCurrent, autoSystemValue: autoVal, isAutoTracked: true };
    }
    if (g.type === 'Puan') {
      const autoVal =
        g.period === 'Günlük'
          ? xpStats.todayXp || 0
          : g.period === 'Haftalık'
          ? xpStats.weekXp || 0
          : xpStats.totalXp || 0;
      const effectiveCurrent = Math.max(g.current || 0, autoVal);
      return { ...g, current: effectiveCurrent, autoSystemValue: autoVal, isAutoTracked: true };
    }
    return g;
  });
}

export function filterVisualGoals(studentGoals = [], periodFilter = 'Tümü', typeFilter = 'Tümü') {
  return studentGoals.filter((g) => {
    const matchPeriod = periodFilter === 'Tümü' || g.period === periodFilter;
    const matchType = typeFilter === 'Tümü' || g.type === typeFilter;
    return matchPeriod && matchType;
  });
}

export function computeGoalTotals(studentGoals = []) {
  const sumByType = (type) =>
    studentGoals.filter((g) => g.type === type).reduce((acc, g) => acc + (g.current || 0), 0);
  return {
    totalQuestionSolved: sumByType('Soru'),
    totalPagesRead: sumByType('Sayfa'),
    totalTopicsCompleted: sumByType('Konu'),
    totalMinutesStudied: sumByType('Dakika'),
    totalPointsEarned: sumByType('Puan')
  };
}
