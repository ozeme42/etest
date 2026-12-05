import { useState, useMemo, useEffect, useCallback } from 'react';
import { useGoal } from '../../../context/GoalContext';
import { useUser } from '../../../context/UserContext';
import { useAuth } from '../../../context/AuthContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import {
  DEFAULT_MONTHLY_GOALS,
  DEFAULT_WEEKLY_HABITS,
  DEFAULT_DAILY_HABITS,
  parseCheckableGoalList,
  parseDailyHabitList,
  parseWeeklyHabitList,
  computeSolvedQuestionsStats,
  computeStudentGoals,
  filterVisualGoals,
  computeGoalTotals
} from '../domain/goalsSelectors';

export function useGoalsAndSchedule() {
  const { goals, addGoal, deleteGoal, updateGoalProgress } = useGoal();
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

  const [activeTab, setActiveTab] = useState('habits');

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
    parseDailyHabitList(coachingProfile.dailyGoals, DEFAULT_DAILY_HABITS)
  );

  const [isSavedNotice, setIsSavedNotice] = useState(false);

  // Visual Goals Filters & Modal
  const [periodFilter, setPeriodFilter] = useState('Tümü');
  const [typeFilter, setTypeFilter] = useState('Tümü');
  const [showGoalModal, setShowGoalModal] = useState(false);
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
    if (coachingProfile.dailyGoals) {
      setDailyHabitItems(parseDailyHabitList(coachingProfile.dailyGoals, []));
    }
  }, [coachingProfile]);

  const studentGoals = useMemo(
    () =>
      computeStudentGoals({
        goals,
        selectedStudent,
        users,
        solvedQuestionsStats
      }),
    [goals, selectedStudent, users, solvedQuestionsStats]
  );

  const filteredVisualGoals = useMemo(
    () => filterVisualGoals(studentGoals, periodFilter, typeFilter),
    [studentGoals, periodFilter, typeFilter]
  );

  const totals = useMemo(() => computeGoalTotals(studentGoals), [studentGoals]);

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
        dailyGoals: d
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
  const handleAddDailyHabitItem = (text) => {
    const next = [
      ...dailyHabitItems,
      {
        id: `d_${Date.now()}`,
        text,
        days: { Pzt: false, Sal: false, Çrş: false, Prş: false, Cum: false, Cts: false, Paz: false }
      }
    ];
    setDailyHabitItems(next);
    saveAllProfilesWithLists(monthlyItems, weeklyHabitItems, next);
  };
  const handleDeleteDailyHabitItem = (id) => {
    const next = dailyHabitItems.filter((i) => i.id !== id);
    setDailyHabitItems(next);
    saveAllProfilesWithLists(monthlyItems, weeklyHabitItems, next);
  };

  const handleSaveGoal = (e) => {
    e.preventDefault();
    if (newGoal.title && newGoal.target > 0) {
      addGoal({ ...newGoal, studentId: selectedStudent?.id });
      setShowGoalModal(false);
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
    // Daily / Weekly / Monthly habits
    dailyHabitItems,
    weeklyHabitItems,
    monthlyItems,
    handleToggleDailyMatrixDay,
    handleAddDailyHabitItem,
    handleDeleteDailyHabitItem,
    handleToggleWeeklyMatrixDay,
    handleAddWeeklyHabitItem,
    handleDeleteWeeklyHabitItem,
    handleToggleMonthlyItem,
    handleAddMonthlyItem,
    handleDeleteMonthlyItem,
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
