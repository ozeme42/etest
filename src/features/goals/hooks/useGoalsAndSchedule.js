import { useState, useMemo, useEffect, useCallback } from 'react';
import { useGoal } from '../../../context/GoalContext';
import { useUser } from '../../../context/UserContext';
import { useAuth } from '../../../context/AuthContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useStudentWeeklySchedule } from '../../dashboard/hooks/useStudentWeeklySchedule';
import { computeStudentGamificationData } from '../../../services/gamificationService';
import { buildPlanAdherence } from '../../student-progress/domain/planAdherence';
import {
  checkGoalPeriodExpired,
  createPeriodKey,
  getCurrentMonthKey,
  getCurrentWeekKey
} from '../../coaching-file/domain/coachingSelectors';
import { getTurkeyToday } from '../../../utils/dateHelpers';
import {
  DEFAULT_MONTHLY_GOALS,
  DEFAULT_WEEKLY_HABITS,
  parseCheckableGoalList,
  parseDailyHabitList,
  parseWeeklyHabitList,
  computeSolvedQuestionsStats,
  computeStudentGoals,
  filterVisualGoals,
  computeGoalTotals
} from '../domain/goalsSelectors';

function hydrateCounterGoals(list) {
  if (!Array.isArray(list)) return [];
  const today = getTurkeyToday();
  const weekKey = getCurrentWeekKey();
  const monthKey = getCurrentMonthKey();
  return list.map((cg) => {
    if (checkGoalPeriodExpired(cg, today, weekKey, monthKey)) {
      return {
        ...cg,
        current: 0,
        periodKey: createPeriodKey(cg.type),
        updatedAt: today
      };
    }
    return cg;
  });
}

export function useGoalsAndSchedule() {
  const { goals, addGoal, updateGoal, deleteGoal, updateGoalProgress } = useGoal();
  const { users } = useUser();
  const { currentUser } = useAuth();
  const {
    getCoachingProfileForStudent,
    saveCoachingProfile,
    mockExams = [],
    getMockExamsForStudent
  } = useCoaching();
  const { submissions } = useEvaluation();
  const { homeworks } = useHomework();
  const { books = [], bookTests = [] } = useTrackedBooks();

  const [activeTab, setActiveTab] = useState('visual');

  const students = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);
  const defaultStudentId =
    currentUser?.role === 'student' ? currentUser?.id : students[0]?.id || 'u1';
  const [selectedStudentId, setSelectedStudentId] = useState(defaultStudentId);

  const selectedStudent = useMemo(
    () =>
      students.find((s) => s.id === selectedStudentId) ||
      (currentUser?.role === 'student' ? currentUser : students[0]),
    [students, selectedStudentId, currentUser]
  );

  const coachingProfile = useMemo(
    () => getCoachingProfileForStudent(selectedStudent?.id) || {},
    [selectedStudent?.id, getCoachingProfileForStudent]
  );

  const weeklySchedule = useStudentWeeklySchedule(selectedStudent?.id || null, selectedStudent || null);
  const planAdherence = useMemo(
    () => buildPlanAdherence(weeklySchedule.fullProcessedWeekMap),
    [weeklySchedule.fullProcessedWeekMap]
  );

  const solvedQuestionsStats = useMemo(
    () =>
      computeSolvedQuestionsStats({
        selectedStudent,
        users,
        submissions,
        homeworks,
        bookTests,
        books,
        mockExams,
        getMockExamsForStudent
      }),
    [selectedStudent, users, submissions, homeworks, bookTests, books, mockExams, getMockExamsForStudent]
  );

  // Academic Targets
  const [examGoalType, setExamGoalType] = useState(
    coachingProfile.examGoalType || coachingProfile.goals?.examGoalType || 'LGS 2026'
  );
  const [customExamName, setCustomExamName] = useState(
    coachingProfile.customExamName || coachingProfile.goals?.customExamName || ''
  );
  const [targetSchool, setTargetSchool] = useState(
    coachingProfile.targetSchool || coachingProfile.goals?.targetSchool || ''
  );
  const [targetScore, setTargetScore] = useState(
    coachingProfile.targetScore || coachingProfile.goals?.targetScore || '485'
  );
  const [targetNet, setTargetNet] = useState(
    coachingProfile.targetNet !== undefined
      ? String(coachingProfile.targetNet)
      : coachingProfile.goals?.targetNet || '90'
  );
  const [gradeClass, setGradeClass] = useState(
    coachingProfile.gradeClass || coachingProfile.goals?.gradeClass || ''
  );
  const [gradeTerm, setGradeTerm] = useState(
    coachingProfile.gradeTerm || coachingProfile.goals?.gradeTerm || '1'
  );
  const [gradeTarget, setGradeTarget] = useState(
    coachingProfile.gradeTarget || coachingProfile.goals?.gradeTarget || 'Takçek'
  );
  const [isEditingAcademic, setIsEditingAcademic] = useState(false);

  // Habit & Checklist Lists
  const [monthlyItems, setMonthlyItems] = useState(() =>
    parseCheckableGoalList(coachingProfile.monthlyGoals, DEFAULT_MONTHLY_GOALS)
  );
  const [weeklyHabitItems, setWeeklyHabitItems] = useState(() =>
    parseWeeklyHabitList(coachingProfile.weeklyGoals, DEFAULT_WEEKLY_HABITS)
  );
  const [dailyHabitItems, setDailyHabitItems] = useState(() =>
    parseDailyHabitList(coachingProfile.dailyGoals || coachingProfile.goals?.dailyGoals, [])
  );
  const [counterGoals, setCounterGoals] = useState(() =>
    hydrateCounterGoals(coachingProfile.goals?.counterGoals)
  );

  const [isSavedNotice, setIsSavedNotice] = useState(false);

  // Visual Goals Filters & Modal
  const [periodFilter, setPeriodFilter] = useState('Tümü');
  const [typeFilter, setTypeFilter] = useState('Tümü');
  const [showGoalModal, setShowGoalModal] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [newGoal, setNewGoal] = useState({
    title: '',
    type: 'Soru',
    period: 'Günlük',
    target: 50
  });

  useEffect(() => {
    if (!coachingProfile) return;
    const g = coachingProfile.goals || {};
    const eType = coachingProfile.examGoalType || g.examGoalType || 'LGS 2026';
    setExamGoalType(
      eType === 'Ara Sınıf Başarı' ? 'Ara Sınıf Takip & Takdir Hedefi' : eType
    );
    setCustomExamName(coachingProfile.customExamName || g.customExamName || '');
    setTargetSchool(coachingProfile.targetSchool || g.targetSchool || '');
    setTargetScore(coachingProfile.targetScore || g.targetScore || '');
    setTargetNet(
      coachingProfile.targetNet !== undefined ? String(coachingProfile.targetNet) : g.targetNet || ''
    );
    setGradeClass(coachingProfile.gradeClass || g.gradeClass || '');
    setGradeTerm(coachingProfile.gradeTerm || g.gradeTerm || '1');
    setGradeTarget(coachingProfile.gradeTarget || g.gradeTarget || 'Takçek');

    if (coachingProfile.monthlyGoals) {
      setMonthlyItems(parseCheckableGoalList(coachingProfile.monthlyGoals, []));
    }
    if (coachingProfile.weeklyGoals) {
      setWeeklyHabitItems(parseWeeklyHabitList(coachingProfile.weeklyGoals, []));
    }
    const profileDailyGoals = coachingProfile.dailyGoals || coachingProfile.goals?.dailyGoals;
    if (profileDailyGoals) {
      setDailyHabitItems(parseDailyHabitList(profileDailyGoals, []));
    }
    setCounterGoals(hydrateCounterGoals(g.counterGoals));
  }, [coachingProfile]);

  const studentXpStats = useMemo(() => {
    if (!selectedStudent?.id) return { todayXp: 0, weekXp: 0, totalXp: 0 };
    const g = computeStudentGamificationData({
      studentId: selectedStudent.id,
      submissions,
      homeworks,
      books,
      bookTests,
      mockExams,
      coachingProfile
    });
    return { todayXp: g.todayXp || 0, weekXp: g.weekXp || 0, totalXp: g.xp || 0 };
  }, [selectedStudent?.id, submissions, homeworks, books, bookTests, mockExams, coachingProfile]);

  const studentGoals = useMemo(
    () =>
      computeStudentGoals({
        goals,
        selectedStudent,
        users,
        solvedQuestionsStats,
        xpStats: studentXpStats
      }),
    [goals, selectedStudent, users, solvedQuestionsStats, studentXpStats]
  );

  const filteredVisualGoals = useMemo(
    () => filterVisualGoals(studentGoals, periodFilter, typeFilter),
    [studentGoals, periodFilter, typeFilter]
  );

  const totals = useMemo(() => computeGoalTotals(studentGoals), [studentGoals]);

  const saveCounterGoals = useCallback(
    async (nextList) => {
      setCounterGoals(nextList);
      if (!selectedStudent?.id) return;
      await saveCoachingProfile({
        ...coachingProfile,
        studentId: selectedStudent.id,
        goals: { ...(coachingProfile.goals || {}), counterGoals: nextList }
      });
    },
    [coachingProfile, selectedStudent?.id, saveCoachingProfile]
  );

  const handleAddCounterGoal = useCallback(
    (payload = {}) => {
      const target = Math.max(1, Number(payload.target) || 1);
      const period = payload.period || 'Günlük';
      const subject = payload.subject || 'Genel';
      const unit = payload.unit || 'Soru';
      const title =
        String(payload.title || '').trim() ||
        `${period === 'Özel' ? 'Özel' : period} ${subject} ${target} ${unit}`;
      const item = {
        id: `cg_${Date.now()}`,
        title,
        type: period,
        subject,
        unit,
        target,
        current: 0,
        periodKey: createPeriodKey(period),
        updatedAt: getTurkeyToday()
      };
      saveCounterGoals([item, ...counterGoals]);
    },
    [counterGoals, saveCounterGoals]
  );

  const handleCounterGoalProgress = useCallback(
    (unit, amount, targetPeriod = null, targetSubject = null) => {
      const delta = Number(amount || 0);
      if (delta <= 0) return;
      const today = getTurkeyToday();
      const cascadeOrder =
        targetPeriod === 'Günlük'
          ? ['Günlük', 'Haftalık', 'Aylık']
          : targetPeriod === 'Haftalık'
            ? ['Haftalık', 'Aylık']
            : targetPeriod
              ? [targetPeriod]
              : ['Günlük', 'Haftalık', 'Aylık', 'Özel'];
      const next = hydrateCounterGoals(counterGoals).map((cg) => {
        if (cg.unit !== unit) return cg;
        const periodMatches = !targetPeriod || cascadeOrder.includes(cg.type);
        const subjectMatches =
          !targetSubject ||
          targetSubject === 'Genel' ||
          cg.subject === 'Genel' ||
          cg.subject === targetSubject;
        if (!periodMatches || !subjectMatches) return cg;
        return {
          ...cg,
          current: Number((Number(cg.current || 0) + delta).toFixed(1)),
          periodKey: cg.periodKey || createPeriodKey(cg.type),
          updatedAt: today
        };
      });
      saveCounterGoals(next);
    },
    [counterGoals, saveCounterGoals]
  );

  const handleResetCounterGoal = useCallback(
    (id) => {
      const next = counterGoals.map((cg) =>
        cg.id === id ? { ...cg, current: 0, updatedAt: getTurkeyToday() } : cg
      );
      saveCounterGoals(next);
    },
    [counterGoals, saveCounterGoals]
  );

  const handleDeleteCounterGoal = useCallback(
    (id) => {
      saveCounterGoals(counterGoals.filter((cg) => cg.id !== id));
    },
    [counterGoals, saveCounterGoals]
  );

  const saveAllProfilesWithLists = useCallback(
    async (mList, wList, dList, overrides = {}) => {
      const nextExam = overrides.examGoalType !== undefined ? overrides.examGoalType : examGoalType;
      const nextCustomExam =
        overrides.customExamName !== undefined ? overrides.customExamName : customExamName;
      const nextSchool =
        overrides.targetSchool !== undefined ? overrides.targetSchool : targetSchool;
      const nextScore =
        overrides.targetScore !== undefined ? overrides.targetScore : targetScore;
      const nextNet = overrides.targetNet !== undefined ? overrides.targetNet : targetNet;
      const nextClass = overrides.gradeClass !== undefined ? overrides.gradeClass : gradeClass;
      const nextTerm = overrides.gradeTerm !== undefined ? overrides.gradeTerm : gradeTerm;
      const nextTarget =
        overrides.gradeTarget !== undefined ? overrides.gradeTarget : gradeTarget;

      const m = mList !== undefined ? mList : monthlyItems;
      const w = wList !== undefined ? wList : weeklyHabitItems;
      const d = dList !== undefined ? dList : dailyHabitItems;

      const updatedGoals = {
        ...(coachingProfile.goals || {}),
        examGoalType: nextExam,
        customExamName: nextCustomExam,
        targetSchool: nextSchool,
        targetScore: nextScore,
        targetNet: nextExam === 'Ara Sınıf Takip & Takdir Hedefi' ? 0 : Number(nextNet) || 0,
        gradeClass: nextClass,
        gradeTerm: nextTerm,
        gradeTarget: nextTarget,
        monthlyGoals: m,
        weeklyGoals: w,
        dailyGoals: d,
        counterGoals
      };

      await saveCoachingProfile({
        ...coachingProfile,
        studentId: selectedStudent?.id,
        examGoalType: nextExam,
        customExamName: nextCustomExam,
        targetSchool: nextSchool,
        targetScore: nextScore,
        targetNet: nextExam === 'Ara Sınıf Takip & Takdir Hedefi' ? 0 : Number(nextNet) || 0,
        gradeClass: nextClass,
        gradeTerm: nextTerm,
        gradeTarget: nextTarget,
        monthlyGoals: m,
        weeklyGoals: w,
        dailyGoals: d,
        goals: updatedGoals
      });

      setIsSavedNotice(true);
      setTimeout(() => setIsSavedNotice(false), 2000);
    },
    [
      coachingProfile,
      selectedStudent?.id,
      examGoalType,
      customExamName,
      targetSchool,
      targetScore,
      targetNet,
      gradeClass,
      gradeTerm,
      gradeTarget,
      monthlyItems,
      weeklyHabitItems,
      dailyHabitItems,
      counterGoals,
      saveCoachingProfile
    ]
  );

  // Monthly Checklist Handlers
  const handleToggleMonthlyItem = (id) => {
    const next = monthlyItems.map((i) => (i.id === id ? { ...i, done: !i.done } : i));
    setMonthlyItems(next);
    saveAllProfilesWithLists(next, weeklyHabitItems, dailyHabitItems);
  };
  const handleAddMonthlyItem = (text) => {
    const next = [...monthlyItems, { id: `m_${Date.now()}`, text, done: false }];
    setMonthlyItems(next);
    saveAllProfilesWithLists(next, weeklyHabitItems, dailyHabitItems);
  };
  const handleDeleteMonthlyItem = (id) => {
    const next = monthlyItems.filter((i) => i.id !== id);
    setMonthlyItems(next);
    saveAllProfilesWithLists(next, weeklyHabitItems, dailyHabitItems);
  };

  // Weekly Habit Handlers
  const handleToggleWeeklyMatrixDay = (id, weekKey) => {
    const next = weeklyHabitItems.map((item) =>
      item.id === id
        ? { ...item, weeks: { ...item.weeks, [weekKey]: !item.weeks?.[weekKey] } }
        : item
    );
    setWeeklyHabitItems(next);
    saveAllProfilesWithLists(monthlyItems, next, dailyHabitItems);
  };
  const handleAddWeeklyHabitItem = (text) => {
    const next = [
      ...weeklyHabitItems,
      {
        id: `w_${Date.now()}`,
        text,
        weeks: { 'Hafta 1': false, 'Hafta 2': false, 'Hafta 3': false, 'Hafta 4': false }
      }
    ];
    setWeeklyHabitItems(next);
    saveAllProfilesWithLists(monthlyItems, next, dailyHabitItems);
  };
  const handleDeleteWeeklyHabitItem = (id) => {
    const next = weeklyHabitItems.filter((i) => i.id !== id);
    setWeeklyHabitItems(next);
    saveAllProfilesWithLists(monthlyItems, next, dailyHabitItems);
  };

  // Daily Habit Handlers
  const handleToggleDailyMatrixDay = (id, dayKey) => {
    const next = dailyHabitItems.map((item) =>
      item.id === id
        ? { ...item, days: { ...item.days, [dayKey]: !item.days?.[dayKey] } }
        : item
    );
    setDailyHabitItems(next);
    saveAllProfilesWithLists(monthlyItems, weeklyHabitItems, next);
  };
  const handleAddDailyHabitItem = (input) => {
    const payload = typeof input === 'string' ? { text: input } : input || {};
    const cleanText = String(payload.text || '').trim();
    if (!cleanText) return;
    const next = [
      ...dailyHabitItems,
      {
        id: `d_${Date.now()}`,
        text: cleanText,
        category: payload.category || 'Genel',
        startDate: payload.startDate || '',
        endDate: payload.endDate || '',
        reminderTime: payload.reminderTime || '',
        targetDays:
          Array.isArray(payload.targetDays) && payload.targetDays.length > 0
            ? payload.targetDays
            : ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'],
        days: { Pzt: false, Sal: false, Çrş: false, Prş: false, Cum: false, Cts: false, Paz: false }
      }
    ];
    setDailyHabitItems(next);
    saveAllProfilesWithLists(monthlyItems, weeklyHabitItems, next);
  };
  const handleUpdateDailyHabitItem = (id, patch = {}) => {
    const next = dailyHabitItems.map((item) => {
      if (item.id !== id) return item;
      const cleanText = patch.text !== undefined ? String(patch.text).trim() : item.text;
      if (!cleanText) return item;
      return {
        ...item,
        ...patch,
        text: cleanText,
        targetDays:
          Array.isArray(patch.targetDays) && patch.targetDays.length > 0
            ? patch.targetDays
            : item.targetDays
      };
    });
    setDailyHabitItems(next);
    saveAllProfilesWithLists(monthlyItems, weeklyHabitItems, next);
  };
  const handleDeleteDailyHabitItem = (id) => {
    const next = dailyHabitItems.filter((i) => i.id !== id);
    setDailyHabitItems(next);
    saveAllProfilesWithLists(monthlyItems, weeklyHabitItems, next);
  };

  const openNewGoalModal = (preset) => {
    const p = preset && typeof preset === 'object' && !preset.nativeEvent ? preset : null;
    setEditingGoalId(null);
    setNewGoal({
      title: p?.title ? String(p.title) : '',
      type: p?.type || 'Soru',
      period: p?.period || 'Günlük',
      target: Number(p?.target) > 0 ? Number(p.target) : 50
    });
    setShowGoalModal(true);
  };

  const openEditGoalModal = (goal) => {
    if (!goal) return;
    setEditingGoalId(goal.id);
    setNewGoal({
      title: goal.title || '',
      type: goal.type || 'Soru',
      period: goal.period || 'Günlük',
      target: Number(goal.target) || 1
    });
    setShowGoalModal(true);
  };

  const closeGoalModal = () => {
    setShowGoalModal(false);
    setEditingGoalId(null);
  };

  const handleSaveGoal = (e) => {
    e.preventDefault();
    if (newGoal.title && Number(newGoal.target) > 0) {
      if (editingGoalId && updateGoal) {
        updateGoal(editingGoalId, {
          title: newGoal.title.trim(),
          type: newGoal.type,
          period: newGoal.period,
          target: Number(newGoal.target)
        });
      } else {
        addGoal({ ...newGoal, target: Number(newGoal.target), studentId: selectedStudent?.id });
      }
      closeGoalModal();
      setNewGoal({ title: '', type: 'Soru', period: 'Günlük', target: 50 });
    }
  };

  const saveAcademicTargets = async () => {
    await saveAllProfilesWithLists(monthlyItems, weeklyHabitItems, dailyHabitItems);
    setIsEditingAcademic(false);
  };

  return {
    currentUser,
    students,
    selectedStudent,
    setSelectedStudentId,
    activeTab,
    setActiveTab,
    solvedQuestionsStats,
    totals,
    studentGoals,
    filteredVisualGoals,
    planAdherence,
    // Daily / Weekly / Monthly habits
    dailyHabitItems,
    weeklyHabitItems,
    monthlyItems,
    handleToggleDailyMatrixDay,
    handleAddDailyHabitItem,
    handleUpdateDailyHabitItem,
    handleDeleteDailyHabitItem,
    handleToggleWeeklyMatrixDay,
    handleAddWeeklyHabitItem,
    handleDeleteWeeklyHabitItem,
    handleToggleMonthlyItem,
    handleAddMonthlyItem,
    handleDeleteMonthlyItem,
    // Live counters
    counterGoals,
    handleAddCounterGoal,
    handleCounterGoalProgress,
    handleResetCounterGoal,
    handleDeleteCounterGoal,
    // Visual Goals
    periodFilter,
    setPeriodFilter,
    typeFilter,
    setTypeFilter,
    deleteGoal,
    updateGoalProgress,
    // Modal
    showGoalModal,
    setShowGoalModal,
    editingGoalId,
    openNewGoalModal,
    openEditGoalModal,
    closeGoalModal,
    newGoal,
    setNewGoal,
    handleSaveGoal,
    // Academic
    academic: {
      examGoalType,
      setExamGoalType,
      customExamName,
      setCustomExamName,
      targetSchool,
      setTargetSchool,
      targetScore,
      setTargetScore,
      targetNet,
      setTargetNet,
      gradeClass,
      setGradeClass,
      gradeTerm,
      setGradeTerm,
      gradeTarget,
      setGradeTarget,
      isEditingAcademic,
      setIsEditingAcademic,
      isSavedNotice,
      saveAcademicTargets
    }
  };
}
