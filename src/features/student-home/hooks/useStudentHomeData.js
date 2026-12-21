import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useUser } from '../../../context/UserContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useReading } from '../../../context/ReadingContext';
import { useGoal } from '../../../context/GoalContext';
import { useSchedule } from '../../../context/ScheduleContext';
import { useStudyPlan } from '../../../context/StudyPlanContext';
import { useStudySession } from '../../../context/StudySessionContext';
import { useRoadmaps } from '../../../context/RoadmapContext';
import { useTheme } from '../../../context/ThemeContext';
import { useWorkspace } from '../../../context/WorkspaceContext';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { toUUID } from '../../../services/supabaseService';
import { computeStudentGamificationData } from '../../../services/gamificationService';
import { getLeitnerData } from '../../../services/spacedRepetitionService';
import { computeStudyTimeStats } from '../../../utils/studySessionStats';
import { buildWeeklyDevelopmentReport } from '../../student-progress/domain/developmentReport';
import { buildTopicMastery } from '../../student-progress/domain/topicMastery';
import { buildMistakeInsights, extractLeitnerEvents } from '../../student-progress/domain/mistakeInsights';
import { getAllUnifiedStudentSubmissions } from '../../../services/unifiedResultAdapter';
import { computeStudentAnalyticsData, isExamBook } from '../../../utils/testResolver';
import { detectStudentGradeLevel } from '../../../utils/dersligPoolHelpers';
import { useStudentWeeklySchedule } from '../../dashboard/hooks/useStudentWeeklySchedule';
import {
  getTurkishGreeting,
  filterStudentSubmissions,
  computeSolvedQuestionsStats,
  computeOverallSuccessRate,
  buildGoalTrackingData,
  buildRoadmapSummary,
  buildAssignedBooksSummary,
  buildPendingHomeworksQueue,
  selectPrimaryAction,
  buildWeeklyMiniBars,
  buildLast7DaysChart,
  buildSubjectPerformance
} from '../domain/studentHomeSelectors';

/**
 * Orchestration hook for StudentHomePage (v2).
 * Combines domain selectors, weekly schedule state, and lazy tab data into one clean UI contract.
 */
export function useStudentHomeData(options = {}) {
  const { includeUnifiedSubmissions = false } = options || {};
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { getRoadmapsForStudent } = useRoadmaps();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const { currentUser } = useAuth();
  const workspace = useWorkspace();
  const { users = [] } = useUser();
  const { data: curData } = useCurriculum();
  const { homeworks = [], refreshHomeworks, updateHomework, deleteHomework } = useHomework();
  const { submissions = [], syncFromSupabase } = useEvaluation();
  const {
    isStudentCoached,
    getCoachingNoteForStudent,
    getMeetingsForStudent,
    getMockExamsForStudent,
    saveCoachingProfile,
    refreshCoaching
  } = useCoaching();
  const { books = [], bookTests = [], refreshTrackedBooks } = useTrackedBooks() || {};
  const {
    books: readingBooks = [],
    activeBook: activeReadingBook = null,
    stats: readingStats = {},
    logs: readingLogs = [],
    logReading
  } = useReading() || {};
  const { goals = [], addGoal, updateGoal, deleteGoal, updateGoalProgress } = useGoal() || {};
  const { deleteSchedule, refreshSchedules } = useSchedule() || {};
  const { studyAssignments = [], studyPlans = [] } = useStudyPlan() || {};
  const { sessions: allStudySessions = [], refreshStudySessions } = useStudySession() || {};

  const [activeTab, setActiveTabState] = useState(() => {
    try {
      const saved = sessionStorage.getItem('student_v2_active_tab');
      if (saved && ['tasks', 'books', 'remedial', 'analytics'].includes(saved)) return saved;
    } catch {}
    return 'tasks';
  });

  const setActiveTab = useCallback((tab) => {
    setActiveTabState(tab);
    try {
      sessionStorage.setItem('student_v2_active_tab', tab);
    } catch {}
  }, []);

  const studentMembers = useMemo(
    () => (users || []).filter((u) => u.role === 'student'),
    [users]
  );

  const [selectedStudent, setSelectedStudent] = useState(() => {
    if (currentUser?.role === 'student') return currentUser;
    try {
      const savedId = localStorage.getItem('etest_selected_student_id');
      if (savedId && studentMembers.length > 0) {
        const match = studentMembers.find((s) => String(s.id) === String(savedId));
        if (match) return match;
      }
    } catch {}
    return studentMembers[0] || currentUser || null;
  });

  useEffect(() => {
    if (currentUser?.role === 'student') {
      setSelectedStudent(currentUser);
      return;
    }
    if (workspace.selectedStudentId && studentMembers.length > 0) {
      const wsMatch = studentMembers.find((s) => String(s.id) === String(workspace.selectedStudentId));
      if (wsMatch && String(wsMatch.id) !== String(selectedStudent?.id)) {
        setSelectedStudent(wsMatch);
        return;
      }
    }
    if (!selectedStudent && studentMembers.length > 0) {
      setSelectedStudent(studentMembers[0]);
    }
  }, [currentUser, studentMembers, selectedStudent, workspace.selectedStudentId]);

  const syncFnsRef = useRef({
    refreshHomeworks,
    refreshTrackedBooks,
    syncFromSupabase,
    refreshCoaching,
    refreshSchedules,
    refreshStudySessions
  });
  syncFnsRef.current = {
    refreshHomeworks,
    refreshTrackedBooks,
    syncFromSupabase,
    refreshCoaching,
    refreshSchedules,
    refreshStudySessions
  };

  // Deferred background sync once on mount for instant initial render
  useEffect(() => {
    const timer = setTimeout(() => {
      const fns = syncFnsRef.current;
      fns.refreshHomeworks?.(false);
      fns.refreshTrackedBooks?.(false);
      fns.syncFromSupabase?.(false, false);
      fns.refreshCoaching?.(false);
      fns.refreshSchedules?.(false);
      fns.refreshStudySessions?.(false);
    }, 1800);
    return () => clearTimeout(timer);
  }, []);

  const handleRefresh = useCallback(async () => {
    await Promise.allSettled([
      refreshHomeworks?.(true),
      refreshTrackedBooks?.(true),
      syncFromSupabase?.(true, true),
      refreshCoaching?.(true),
      refreshSchedules?.(true),
      refreshStudySessions?.(true)
    ]);
  }, [refreshHomeworks, refreshTrackedBooks, syncFromSupabase, refreshCoaching, refreshSchedules, refreshStudySessions]);

  const studentId = selectedStudent?.id;
  const isCoachedStudent = Boolean(studentId && isStudentCoached?.(studentId));
  const weeklySchedule = useStudentWeeklySchedule(studentId, selectedStudent);

  const studentSubmissions = useMemo(
    () => filterStudentSubmissions(submissions, homeworks, selectedStudent, users),
    [submissions, homeworks, selectedStudent, users]
  );

  const studentMockExams = useMemo(
    () => (studentId ? getMockExamsForStudent?.(studentId) || [] : []),
    [studentId, getMockExamsForStudent]
  );

  const studentStudySessions = useMemo(() => {
    if (!studentId) return [];
    const targetId = String(studentId);
    const targetUuid = toUUID(targetId);
    return (allStudySessions || [])
      .filter((session) => {
        if (!session) return false;
        const sid = String(session.studentId || session.student_id || session.userId || '');
        if (!sid) return false;
        return sid === targetId || sid === targetUuid || toUUID(sid) === targetUuid;
      })
      .map((session) =>
        String(session.studentId || '') === targetId ? session : { ...session, studentId: targetId }
      );
  }, [allStudySessions, studentId]);

  const studentReadingLogs = useMemo(() => {
    const list = readingLogs || [];
    if (!studentId) return list;
    const targetId = String(studentId);
    const targetUuid = toUUID(targetId);
    return list.filter((log) => {
      if (!log) return false;
      const sid = String(log.studentId || log.student_id || '');
      if (!sid) return true;
      return sid === targetId || sid === targetUuid || toUUID(sid) === targetUuid;
    });
  }, [readingLogs, studentId]);

  const studyTimeStats = useMemo(
    () => computeStudyTimeStats(studentStudySessions),
    [studentStudySessions]
  );

  const planStats = useMemo(() => {
    const map = weeklySchedule.fullProcessedWeekMap || {};
    let total = 0;
    let completed = 0;
    Object.values(map).forEach((day) => {
      total += Number(day?.totalCount) || 0;
      completed += Number(day?.completedCount) || 0;
    });
    return total > 0 ? { total, completed } : null;
  }, [weeklySchedule.fullProcessedWeekMap]);

  const resolvedAnalytics = useMemo(() => {
    if (!selectedStudent) return { generalTrialExams: [], otherHomeworkSubmissions: [] };
    return computeStudentAnalyticsData({
      studentId: selectedStudent.id,
      targetStudent: selectedStudent,
      submissions: studentSubmissions,
      homeworks,
      books,
      bookTests,
      studentMockExams
    });
  }, [selectedStudent, homeworks, studentSubmissions, books, bookTests, studentMockExams]);

  const studentGamification = useMemo(() => {
    if (!selectedStudent) return null;
    return computeStudentGamificationData({
      studentId: selectedStudent.id,
      submissions: studentSubmissions,
      homeworks,
      books,
      bookTests,
      mockExams: studentMockExams,
      studySessions: studentStudySessions,
      coachingProfile: weeklySchedule.coachingProfile,
      resolvedAnalytics
    });
  }, [selectedStudent, studentSubmissions, homeworks, books, bookTests, studentMockExams, studentStudySessions, weeklySchedule.coachingProfile, resolvedAnalytics]);

  const todaySchedule = useMemo(
    () => weeklySchedule.fullProcessedWeekMap?.[weeklySchedule.todayDayKey] || { totalCount: 0, completedCount: 0, items: [] },
    [weeklySchedule.fullProcessedWeekMap, weeklySchedule.todayDayKey]
  );

  const solvedQuestionsStats = useMemo(
    () =>
      computeSolvedQuestionsStats({
        studentSubmissions,
        mockExams: studentMockExams,
        coachingProfile: weeklySchedule.coachingProfile
      }),
    [studentSubmissions, studentMockExams, weeklySchedule.coachingProfile]
  );

  const pendingHomeworks = useMemo(
    () =>
      isCoachedStudent
        ? buildPendingHomeworksQueue({
            homeworks,
            student: selectedStudent,
            grades: curData?.grades || [],
            studentSubmissions
          })
        : [],
    [isCoachedStudent, homeworks, selectedStudent, curData?.grades, studentSubmissions]
  );

  const booksSummary = useMemo(
    () =>
      buildAssignedBooksSummary({
        books,
        bookTests,
        homeworks,
        studentSubmissions,
        student: selectedStudent,
        users,
        grades: curData?.grades || []
      }),
    [books, bookTests, homeworks, studentSubmissions, selectedStudent, users, curData?.grades]
  );

  const weeklyBars = useMemo(
    () =>
      buildWeeklyMiniBars({
        fullProcessedWeekMap: weeklySchedule.fullProcessedWeekMap,
        daysOfWeek: weeklySchedule.daysOfWeek,
        todayDayKey: weeklySchedule.todayDayKey
      }),
    [weeklySchedule.fullProcessedWeekMap, weeklySchedule.daysOfWeek, weeklySchedule.todayDayKey]
  );

  const nextAction = useMemo(
    () =>
      selectPrimaryAction({
        todayItems: todaySchedule.items || [],
        catchUpTasks: weeklySchedule.catchUpTasks || [],
        pendingHomeworks,
        booksSummary
      }),
    [todaySchedule.items, weeklySchedule.catchUpTasks, pendingHomeworks, booksSummary]
  );

  const coachingNote = useMemo(
    () => (studentId ? getCoachingNoteForStudent?.(studentId) : null),
    [studentId, getCoachingNoteForStudent]
  );

  const studentMeetings = useMemo(
    () => (studentId ? getMeetingsForStudent?.(studentId) || [] : []),
    [studentId, getMeetingsForStudent]
  );

  // Lazy tab computations (only computed when their respective tab is open)
  const roadmapSummary = useMemo(() => {
    if (activeTab !== 'books') return { myRoadmaps: [], personalRoadmap: null };
    return buildRoadmapSummary({
      studyAssignments,
      studyPlans,
      coachingProfile: weeklySchedule.coachingProfile,
      studentId
    });
  }, [activeTab, studyAssignments, studyPlans, weeklySchedule.coachingProfile, studentId]);

  const overallSuccessRate = useMemo(() => {
    return computeOverallSuccessRate({
      studentSubmissions,
      otherHomeworkSubmissions: resolvedAnalytics.otherHomeworkSubmissions,
      generalTrialExams: resolvedAnalytics.generalTrialExams
    });
  }, [studentSubmissions, resolvedAnalytics]);

  const goalTrackingData = useMemo(() => {
    return buildGoalTrackingData({
      studentId,
      coachingProfile: weeklySchedule.coachingProfile,
      goals,
      solvedQuestionsStats,
      xpStats: {
        todayXp: studentGamification?.todayXp || 0,
        weekXp: studentGamification?.weekXp || 0,
        totalXp: studentGamification?.xp || 0
      }
    });
  }, [studentId, weeklySchedule.coachingProfile, goals, solvedQuestionsStats, studentGamification]);

  const studentLeitnerData = useMemo(
    () => (studentId ? getLeitnerData(studentId) : {}),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [studentId, submissions]
  );

  const leitnerEvents = useMemo(
    () => extractLeitnerEvents(studentLeitnerData),
    [studentLeitnerData]
  );

  const unifiedStudentSubmissions = useMemo(() => {
    if (!selectedStudent?.id) return [];
    if (!includeUnifiedSubmissions && activeTab !== 'analytics') return [];
    return getAllUnifiedStudentSubmissions({
      studentId: selectedStudent.id,
      targetStudent: selectedStudent,
      submissions,
      homeworks,
      books,
      bookTests,
      mockExams: studentMockExams
    });
  }, [
    includeUnifiedSubmissions,
    activeTab,
    selectedStudent,
    submissions,
    homeworks,
    books,
    bookTests,
    studentMockExams
  ]);

  const topicMastery = useMemo(() => {
    if (!selectedStudent?.id) return null;
    return buildTopicMastery({
      submissions: unifiedStudentSubmissions,
      studentId: selectedStudent.id
    });
  }, [selectedStudent, unifiedStudentSubmissions]);

  const mistakeInsights = useMemo(() => {
    if (!selectedStudent?.id) return null;
    return buildMistakeInsights({
      submissions: unifiedStudentSubmissions,
      errors: weeklySchedule.coachingProfile?.errors || [],
      leitnerData: studentLeitnerData
    });
  }, [
    selectedStudent,
    unifiedStudentSubmissions,
    weeklySchedule.coachingProfile,
    studentLeitnerData
  ]);

  const developmentReport = useMemo(() => {
    if (!selectedStudent) return null;
    return buildWeeklyDevelopmentReport({
      studentId: selectedStudent.id,
      submissions: studentSubmissions,
      mockExams: studentMockExams,
      studySessions: studentStudySessions,
      readingLogs: studentReadingLogs,
      goalTrackingData,
      planStats,
      leitnerEvents,
      weekOffset: 0
    });
  }, [
    selectedStudent,
    studentSubmissions,
    studentMockExams,
    studentStudySessions,
    studentReadingLogs,
    goalTrackingData,
    planStats,
    leitnerEvents
  ]);

  const buildDevelopmentReportForWeek = useCallback(
    (weekOffset = 0) => {
      if (!selectedStudent) return null;
      return buildWeeklyDevelopmentReport({
        studentId: selectedStudent.id,
        submissions: studentSubmissions,
        mockExams: studentMockExams,
        studySessions: studentStudySessions,
        readingLogs: studentReadingLogs,
        goalTrackingData,
        planStats,
        leitnerEvents,
        weekOffset
      });
    },
    [
      selectedStudent,
      studentSubmissions,
      studentMockExams,
      studentStudySessions,
      studentReadingLogs,
      goalTrackingData,
      planStats,
      leitnerEvents
    ]
  );

  const last7DaysChart = useMemo(() => {
    if (activeTab !== 'analytics') return [];
    return buildLast7DaysChart({
      studentSubmissions,
      mockExams: studentMockExams
    });
  }, [activeTab, studentSubmissions, studentMockExams]);

  const subjectPerformance = useMemo(() => {
    if (activeTab !== 'analytics') return [];
    return buildSubjectPerformance({
      otherHomeworkSubmissions: resolvedAnalytics.otherHomeworkSubmissions,
      generalTrialExams: resolvedAnalytics.generalTrialExams
    });
  }, [activeTab, resolvedAnalytics]);

  const recentSolvedTests = useMemo(() => {
    if (!selectedStudent?.id) return [];
    return unifiedStudentSubmissions;
  }, [selectedStudent, unifiedStudentSubmissions]);

  const handleQuickLogReading = useCallback(
    (book, pagesToAdd) => {
      if (!book?.id || !logReading) return;
      const nextPage = Math.min(book.totalPages || 9999, (Number(book.currentPage) || 0) + Number(pagesToAdd));
      logReading(book.id, pagesToAdd, nextPage);
    },
    [logReading]
  );

  const handlePrimaryAction = useCallback(() => {
    if (!nextAction) return;
    if (nextAction.task) {
      weeklySchedule.handleTaskAction(nextAction.task, navigate);
      return;
    }
    if (nextAction.homework) {
      navigate(nextAction.homework.isBookHw && nextAction.homework.bookId ? `/student/books/${nextAction.homework.bookId}` : '/student/homeworks');
      return;
    }
    if (nextAction.book) {
      const testId = nextAction.book.nextTest?.id;
      if (testId) {
        navigate(`/book-quiz/${testId}?studentId=${studentId}`, { state: { from: '/student-v2' } });
      } else {
        navigate(`/student/books/${nextAction.book.id}`);
      }
    }
  }, [nextAction, weeklySchedule, navigate, studentId]);

  const handleDeleteCatchUpTask = useCallback(
    async (task) => {
      if (!task || !selectedStudent?.id) return;
      if (!window.confirm(`"${task.title || task.topic || 'Bu görev'}" telafi listesinden kaldırılsın mı?`)) return;
      try {
        if (task.hwId && !task.testId && !task.bookTestId && deleteHomework) {
          await deleteHomework(task.hwId);
          return;
        }
        const activeTestId = task.testId || task.bookTestId || task.realTestId;
        if (activeTestId && Array.isArray(homeworks) && updateHomework) {
          const cleanTId = String(activeTestId).replace(/^bt_/, '').replace(/^q_/, '');
          const uuidTId = toUUID(cleanTId);
          const matchingHws = homeworks.filter((h) => {
            const d = h.testDueDates || h.scheduleDates || h.test_due_dates || {};
            return d[activeTestId] || d[cleanTId] || d[`bt_${cleanTId}`] || (uuidTId && d[uuidTId]);
          });
          for (const mHw of matchingHws) {
            const newTestDueDates = { ...(mHw.testDueDates || mHw.test_due_dates || {}) };
            const newScheduleDates = { ...(mHw.scheduleDates || {}) };
            [activeTestId, cleanTId, `bt_${cleanTId}`, uuidTId].filter(Boolean).forEach((k) => {
              delete newTestDueDates[k];
              delete newScheduleDates[k];
            });
            await updateHomework(mHw.id, {
              ...mHw,
              testDueDates: newTestDueDates,
              test_due_dates: newTestDueDates,
              scheduleDates: newScheduleDates
            });
          }
        }
        if (task.isScheduleContextItem && deleteSchedule) {
          await deleteSchedule(task.id);
        }
        const profile = weeklySchedule.coachingProfile;
        if (profile && Array.isArray(profile.weeklyProgram) && saveCoachingProfile) {
          let modified = false;
          const updated = profile.weeklyProgram.map((dayRow) => {
            const filtered = (dayRow.items || []).filter(
              (item) => item.id !== task.id && item.id !== task.hwId && item.hwId !== task.hwId && item.testId !== task.testId
            );
            if (filtered.length !== (dayRow.items || []).length) modified = true;
            return { ...dayRow, items: filtered };
          });
          if (modified) {
            await saveCoachingProfile({ ...profile, studentId: selectedStudent.id, weeklyProgram: updated });
          }
        }
      } catch (err) {
        console.error('Error deleting catch-up task:', err);
      }
    },
    [selectedStudent?.id, deleteHomework, homeworks, updateHomework, deleteSchedule, weeklySchedule.coachingProfile, saveCoachingProfile]
  );

  const handleReviewRecentTest = useCallback(
    (test) => {
      const targetId = test.testId || test.submissionId || test.id;
      const matchingBook = books?.find((b) => String(b.id) === String(test.bookId));
      const isHtmlOrDigital = Boolean(
        test.isHtml ||
          test.contentType === 'html' ||
          test.formatType === 'html' ||
          test.htmlPayload ||
          test.raw_data?.contentType === 'html' ||
          test.raw_data?.htmlPayload ||
          test.sourceType === 'questionBank'
      );
      const isPhysical =
        !isHtmlOrDigital &&
        (test.type === 'physicalExam' || test.isPhysical || test.contentType === 'physicalExam' || isExamBook(test) || isExamBook(matchingBook));

      if (isPhysical) {
        navigate(`/physical-exam/${test.hwId || test.bookId || targetId}?studentId=${selectedStudent?.id || ''}&submissionId=${test.submissionId || test.id || ''}`, {
          state: { from: '/student-v2', submission: test }
        });
        return;
      }
      navigate(`/quiz-review/${targetId}?studentId=${selectedStudent?.id || ''}&submissionId=${test.submissionId || test.id || ''}`, {
        state: { from: '/student-v2' }
      });
    },
    [books, navigate, selectedStudent?.id]
  );

  const handleSelectPreviewStudent = useCallback(
    (newStudentId) => {
      const found = studentMembers.find((s) => String(s.id) === String(newStudentId));
      if (!found) return;
      setSelectedStudent(found);
      try {
        localStorage.setItem('etest_selected_student_id', found.id);
        window.dispatchEvent(new CustomEvent('etest_selected_student_changed', { detail: { studentId: found.id } }));
      } catch {}
    },
    [studentMembers]
  );

  const assignedRoadmapsForHome = useMemo(
    () => (selectedStudent && getRoadmapsForStudent ? getRoadmapsForStudent(selectedStudent) : []),
    [selectedStudent, getRoadmapsForStudent]
  );

  const gradeLevel = useMemo(
    () => detectStudentGradeLevel(selectedStudent, curData?.grades || []),
    [selectedStudent, curData?.grades]
  );

  const gradeLabel = useMemo(
    () => curData?.grades?.find((g) => g.id === selectedStudent?.gradeId)?.name || (gradeLevel ? `${gradeLevel}. Sınıf` : ''),
    [curData?.grades, selectedStudent?.gradeId, gradeLevel]
  );

  const levelInfo = studentGamification?.levelInfo || {
    level: 1,
    title: 'Acemi',
    icon: '🥉',
    totalXp: 0,
    progressPercent: 0
  };

  const streakDays = studentGamification?.stats?.dailyStreak || studentGamification?.streakTierInfo?.streak || 0;
  const studentGoalsCount = useMemo(
    () => (goals || []).filter((g) => !g.studentId || String(g.studentId) === String(studentId)).length,
    [goals, studentId]
  );

  const handleSaveGoal = (goalPayload, editingGoalId = null) => {
    const cleanTitle = (goalPayload?.title || '').trim();
    const cleanTarget = Number(goalPayload?.target) || 0;
    if (!cleanTitle || cleanTarget <= 0) return false;

    const cleanGoal = {
      title: cleanTitle,
      type: goalPayload.type || 'Soru',
      period: goalPayload.period || 'Günlük',
      target: cleanTarget
    };

    if (editingGoalId && updateGoal) {
      updateGoal(editingGoalId, cleanGoal);
      return true;
    }

    if (addGoal) {
      addGoal({
        ...cleanGoal,
        studentId
      });
      return true;
    }

    return false;
  };

  const handleDeleteGoal = (goalId) => {
    if (goalId && deleteGoal) {
      deleteGoal(goalId);
    }
  };

  return {
    isDark,
    isMobile,
    activeTab,
    setActiveTab,
    isTeacherPreview: currentUser?.role !== 'student' && studentMembers.length > 0,
    isCoachedStudent,
    studentMembers,
    selectedStudent,
    handleSelectPreviewStudent,
    greeting: getTurkishGreeting(),
    todayLabel: new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }),
    gradeLevel,
    assignedRoadmapsCount: assignedRoadmapsForHome.length,
    assignedRoadmapTitle: assignedRoadmapsForHome[0]?.title || '',
    gradeLabel,
    status: {
      streakDays,
      streakMultiplier: studentGamification?.streakTierInfo?.multiplier || 1,
      completedToday: todaySchedule.completedCount || 0,
      totalToday: todaySchedule.totalCount || 0,
      todaySolvedQuestions: solvedQuestionsStats.today,
      weeklySolvedQuestions: solvedQuestionsStats.thisWeek || 0,
      totalQuestionsSolved: studentGamification?.stats?.totalQuestionsSolved || solvedQuestionsStats.total || 0,
      pendingHomeworksCount: pendingHomeworks.length,
      level: levelInfo.level,
      levelTitle: levelInfo.title,
      levelIcon: levelInfo.icon,
      totalXp: levelInfo.totalXp || 0,
      levelProgress: levelInfo.progressPercent || 0,
      nextTierTitle: levelInfo.nextTierTitle || '',
      inTierXp: levelInfo.inTierXp || 0,
      tierSpan: levelInfo.tierSpan || 150,
      overallSuccessRate
    },
    tabCounts: {
      pendingCount: pendingHomeworks.length + Math.max(0, (todaySchedule.totalCount || 0) - (todaySchedule.completedCount || 0)),
      booksCount: booksSummary.length,
      catchUpCount: (weeklySchedule.catchUpTasks || []).length
    },
    nextAction,
    handlePrimaryAction,
    weeklySchedule,
    todaySchedule,
    weeklyBars,
    pendingHomeworks,
    booksSummary,
    readingBooksCount: (readingBooks || []).length,
    activeReadingBook,
    readingStats,
    studyTimeStats,
    developmentReport,
    buildDevelopmentReportForWeek,
    topicMastery,
    mistakeInsights,
    leitnerEvents,
    studentStudySessions,
    onQuickLogReading: handleQuickLogReading,
    studentGoalsCount,
    goalTrackingData,
    handleSaveGoal,
    handleDeleteGoal,
    handleUpdateGoalProgress: updateGoalProgress,
    coachSummary: {
      hasNote: Boolean(coachingNote),
      noteText: typeof coachingNote === 'string' ? coachingNote : coachingNote?.note || '',
      meetingCount: studentMeetings.length
    },
    booksTabProps: {
      studentId,
      booksSummary,
      activeReadingBook,
      readingStats,
      onQuickLogReading: handleQuickLogReading,
      personalRoadmap: roadmapSummary.personalRoadmap,
      myRoadmaps: roadmapSummary.myRoadmaps
    },
    remedialTabProps: {
      catchUpTasks: weeklySchedule.catchUpTasks || [],
      onToggleTask: weeklySchedule.handleToggleTask,
      onTaskClick: (task) => weeklySchedule.handleTaskAction(task, navigate),
      onDeleteTask: handleDeleteCatchUpTask,
      onGoToTasks: () => setActiveTab('tasks'),
      onGoToBooks: () => setActiveTab('books')
    },
    analyticsTabProps: {
      overallSuccessRate,
      solvedQuestionsStats,
      streakDays,
      streakMultiplier: studentGamification?.streakTierInfo?.multiplier || 1,
      levelInfo,
      totalQuestionsSolved: studentGamification?.stats?.totalQuestionsSolved || solvedQuestionsStats.total || 0,
      totalCorrect: studentGamification?.stats?.totalCorrect || 0,
      totalWrong: studentGamification?.stats?.totalWrong || 0,
      unlockedBadges: studentGamification?.unlockedBadges || [],
      last7DaysChart,
      subjectPerformance,
      goalTrackingData,
      recentSolvedTests,
      studyTimeStats,
      weeklyReport: developmentReport,
      onReviewRecentTest: handleReviewRecentTest,
      onUpdateGoalProgress: updateGoalProgress,
      onDeleteGoal: handleDeleteGoal
    },
    gamificationModalProps: {
      student: selectedStudent,
      submissions: studentSubmissions,
      homeworks,
      books,
      bookTests,
      mockExams: studentMockExams,
      studySessions: studentStudySessions,
      coachingProfile: weeklySchedule.coachingProfile,
      users
    },
    handleRefresh
  };
}
