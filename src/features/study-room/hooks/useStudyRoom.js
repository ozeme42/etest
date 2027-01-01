import { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { useAuth } from '../../../context/AuthContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useStudyPlan } from '../../../context/StudyPlanContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useGoal } from '../../../context/GoalContext';
import { useTheme } from '../../../context/ThemeContext';
import { useStudySession } from '../../../context/StudySessionContext';
import { toUUID } from '../../../services/supabaseService';
import { buildSolvedIndex } from '../../../components/ProgramCenter';
import { createCompositeTestKey } from '../../../utils/testResolver';
import { compareOpenEndedAnswers } from '../../../utils/answerEvaluation';
import { AmbientEngine } from '../services/ambientAudioEngine';
import {
  TREE_SPECIES,
  getThemeList,
  STUDY_SUBJECTS,
  STUDY_ENVIRONMENTS,
  matchSubjectFromTask,
  extractQuestionCountFromTask,
} from '../constants/studyRoomConstants';
import {
  buildWeekDayDateMap,
  buildAssignedStudyTasks,
  buildWeeklyProgramGrouped,
  findMatchedBookTest,
  resolveTestAnswerKey,
  detectIsOpenEndedTest,
  buildTrackedSubjectsList,
  isReadingStudyTask,
} from '../domain/studyRoomSelectors';
import {
  buildSuggestedDailyGoal,
  calculateDailyGoalProgress,
  computeGoalStreak,
  getDateKey,
  normalizeDailyGoal,
} from '../domain/dailyGoal';

export const ambientAudio = new AmbientEngine();
const EMPTY_GOALS = [];

export function useStudyRoom() {
  const location = useLocation();
  const { currentUser } = useAuth();
  const { isDark } = useTheme();
  const goalCtx = useGoal();
  const goals = goalCtx?.goals || EMPTY_GOALS;
  const todayKey = useMemo(() => getDateKey(), []);
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { studyAssignments = [] } = useStudyPlan() || {};
  const { homeworks = [], submitHomework } = useHomework() || {};
  const { submissions = [], addSubmission } = useEvaluation() || {};
  const { coachingProfiles = {}, getCoachingProfileForStudent, saveCoachingProfile } =
    useCoaching() || {};
  const { addStudySession } = useStudySession() || {};

  const coachingProfile = useMemo(() => {
    if (!currentUser?.id) return {};
    if (getCoachingProfileForStudent) {
      const prof = getCoachingProfileForStudent(currentUser.id);
      if (prof && (prof.weeklyProgram || prof.schedule)) return prof;
    }
    const direct = coachingProfiles[currentUser.id] || coachingProfiles[toUUID(currentUser.id)];
    return direct || {};
  }, [currentUser?.id, getCoachingProfileForStudent, coachingProfiles]);

  const themes = useMemo(() => getThemeList(isDark), [isDark]);
  const [activeTheme, setActiveTheme] = useState(() => localStorage.getItem('study_theme') || 'system');
  const themeObj = useMemo(
    () =>
      (Array.isArray(themes) && themes.find((t) => t.id === activeTheme)) ||
      themes?.[0] || {
        id: 'cyberpunk',
        name: 'E-Test Dark',
        bg: '#090d16',
        cardBg: '#0f172a',
        innerBg: '#1e293b',
        border: 'rgba(255, 255, 255, 0.08)',
        text: '#f8fafc',
        subText: '#94a3b8',
        accent: '#6366f1',
        accentGradient: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
        buttonBg: '#1e293b',
        isDark: true,
      },
    [themes, activeTheme]
  );

  const [activeStudyMode, setActiveStudyMode] = useState(
    () => localStorage.getItem('study_master_mode') || 'question'
  );
  const [selectedTask, setSelectedTask] = useState(null);
  const [showHomeworkPickerModal, setShowHomeworkPickerModal] = useState(false);
  const [hwSearchQuery, setHwSearchQuery] = useState('');
  const [hwFilterSubject, setHwFilterSubject] = useState('all');
  const [hwSourceTab, setHwSourceTab] = useState('program');
  const [hideCompletedTasks, setHideCompletedTasks] = useState(false);

  const todayDayMap = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];
  const currentTodayKey = todayDayMap[new Date().getDay()] || 'Pzt';
  const [selectedProgramDay, setSelectedProgramDay] = useState(currentTodayKey);

  const studentIdStr = String(currentUser?.id || '');
  const studentUuidStr = String(toUUID(currentUser?.id) || '');
  const weekDayDateMap = useMemo(() => buildWeekDayDateMap(), []);

  const precomputedSolvedIndex = useMemo(() => {
    if (!currentUser) return null;
    return buildSolvedIndex(currentUser.id, submissions, homeworks);
  }, [currentUser, submissions, homeworks]);

  const allAssignedTasks = useMemo(() => {
    if (!currentUser || !showHomeworkPickerModal) return [];
    return buildAssignedStudyTasks({
      currentUser,
      studentIdStr,
      studentUuidStr,
      homeworks,
      books,
      bookTests,
      submissions,
      studyAssignments,
      coachingProfile,
      precomputedSolvedIndex,
      weekDayDateMap,
    });
  }, [
    showHomeworkPickerModal,
    currentUser,
    studentIdStr,
    studentUuidStr,
    homeworks,
    books,
    bookTests,
    submissions,
    studyAssignments,
    coachingProfile,
    precomputedSolvedIndex,
    weekDayDateMap,
  ]);

  const weeklyProgramGrouped = useMemo(() => {
    if (!showHomeworkPickerModal) return [];
    return buildWeeklyProgramGrouped({
      currentUser,
      studentIdStr,
      studentUuidStr,
      coachingProfile,
      homeworks,
      books,
      bookTests,
      submissions,
      studyAssignments,
      precomputedSolvedIndex,
      weekDayDateMap,
    });
  }, [
    showHomeworkPickerModal,
    currentUser,
    studentIdStr,
    studentUuidStr,
    coachingProfile,
    homeworks,
    books,
    bookTests,
    submissions,
    studyAssignments,
    precomputedSolvedIndex,
    weekDayDateMap,
  ]);

  const [selectedSubject, setSelectedSubject] = useState(
    () => localStorage.getItem('study_selected_subject') || 'Matematik'
  );
  const [subjectStats, setSubjectStats] = useState(() => {
    try {
      const saved = localStorage.getItem('study_subject_stats');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [minutesPerQuestion, setMinutesPerQuestion] = useState(() => {
    const saved = localStorage.getItem('study_min_per_q');
    return saved ? Number(saved) : 2.0;
  });
  const [targetGoalCount, setTargetGoalCount] = useState(() => {
    const saved = localStorage.getItem('study_target_goal');
    return saved ? Number(saved) : 12;
  });
  const [currentProgressCount, setCurrentProgressCount] = useState(() => {
    const saved = localStorage.getItem(`study_progress_${todayKey}`);
    return saved ? Number(saved) : 0;
  });

  const [opticalAnswers, setOpticalAnswers] = useState(() => {
    try {
      const saved = localStorage.getItem('study_optical_answers');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [completedQuizResult, setCompletedQuizResult] = useState(null);
  const [isSubmittingOptical, setIsSubmittingOptical] = useState(false);

  const matchedTestObj = useMemo(
    () => findMatchedBookTest(selectedTask, bookTests),
    [selectedTask, bookTests]
  );

  const matchedBookObj = useMemo(() => {
    const targetBookId = selectedTask?.bookId || matchedTestObj?.bookId || matchedTestObj?.book_id;
    const targetBookTitle = selectedTask?.bookTitle || matchedTestObj?.bookTitle;
    if (!targetBookId && !targetBookTitle) return null;
    const bStr = targetBookId ? String(targetBookId) : '';
    const bUuid = bStr ? String(toUUID(bStr) || '') : '';
    return (
      (books || []).find((b) => {
        if (!b) return false;
        const id = String(b.id || '');
        if (bStr && (id === bStr || (bUuid && (id === bUuid || String(toUUID(id) || '') === bUuid)))) {
          return true;
        }
        if (targetBookTitle && String(b.title || '').trim().toLowerCase() === String(targetBookTitle).trim().toLowerCase()) {
          return true;
        }
        return false;
      }) || null
    );
  }, [selectedTask, matchedTestObj, books]);

  const activePdfUrl = useMemo(() => {
    const raw =
      selectedTask?.pdfUrl ||
      selectedTask?.pdf_url ||
      matchedTestObj?.pdfUrl ||
      matchedTestObj?.pdf_url ||
      matchedBookObj?.pdfUrl ||
      matchedBookObj?.pdf_url ||
      matchedBookObj?.raw_data?.pdfUrl ||
      '';
    return typeof raw === 'string' ? raw.trim() : '';
  }, [selectedTask, matchedTestObj, matchedBookObj]);

  const activeMaxPage = useMemo(
    () =>
      selectedTask?.maxPage ??
      matchedBookObj?.maxPage ??
      matchedBookObj?.raw_data?.maxPage ??
      null,
    [selectedTask, matchedBookObj]
  );

  const activeHideAnswerKey = useMemo(
    () =>
      selectedTask?.hideAnswerKey !== undefined
        ? selectedTask.hideAnswerKey !== false
        : matchedBookObj?.hideAnswerKey !== false,
    [selectedTask, matchedBookObj]
  );

  const rawAnswerKey = useMemo(() => {
    const src = matchedTestObj || selectedTask;
    if (!src) return null;
    return (
      src.answer_key ||
      src.answerKey ||
      src.correctAnswers ||
      src.raw_data?.answer_key ||
      src.raw_data?.answerKey ||
      selectedTask?.answer_key ||
      selectedTask?.answerKey ||
      selectedTask?.raw_data?.answer_key ||
      null
    );
  }, [matchedTestObj, selectedTask]);

  const resolvedAnswerKey = useMemo(
    () => resolveTestAnswerKey(rawAnswerKey, targetGoalCount),
    [rawAnswerKey, targetGoalCount]
  );

  const isSelectedTaskOpenEnded = useMemo(
    () => detectIsOpenEndedTest(selectedTask, matchedTestObj, rawAnswerKey),
    [selectedTask, matchedTestObj, rawAnswerKey]
  );

  // ─── SÜRE AYARLARI (kalıcı) ───────────────────────────────────────────────
  // Odak süresi: pomodoro odak dilimi (5-120 dk, 5'er adım)
  // Mola süresi: mola dilimi (1-30 dk)
  const [focusMinutes, setFocusMinutes] = useState(() => {
    const saved = Number(localStorage.getItem('study_focus_minutes'));
    return Number.isFinite(saved) && saved >= 5 && saved <= 120 ? Math.round(saved) : 25;
  });
  const [breakMinutes, setBreakMinutes] = useState(() => {
    const saved = Number(localStorage.getItem('study_break_minutes'));
    return Number.isFinite(saved) && saved >= 1 && saved <= 30 ? Math.round(saved) : 5;
  });

  const updateFocusMinutes = useCallback((value) => {
    const num = Number(value);
    const safe = Number.isFinite(num) ? Math.min(120, Math.max(5, Math.round(num / 5) * 5)) : 25;
    setFocusMinutes(safe);
    localStorage.setItem('study_focus_minutes', String(safe));
  }, []);

  const updateBreakMinutes = useCallback((value) => {
    const num = Number(value);
    const safe = Number.isFinite(num) ? Math.min(30, Math.max(1, Math.round(num))) : 5;
    setBreakMinutes(safe);
    localStorage.setItem('study_break_minutes', String(safe));
  }, []);

  const handleChangeTargetGoal = useCallback((value) => {
    const num = Number(value);
    const safe = Number.isFinite(num) ? Math.min(100, Math.max(1, Math.round(num))) : 12;
    setTargetGoalCount(safe);
    localStorage.setItem('study_target_goal', String(safe));
  }, []);

  const handleChangeMinutesPerQuestion = useCallback((value) => {
    const num = Number(value);
    const safe = Number.isFinite(num) ? Math.min(10, Math.max(0.25, Math.round(num * 4) / 4)) : 2;
    setMinutesPerQuestion(safe);
    localStorage.setItem('study_min_per_q', String(safe));
  }, []);

  const handleResetDurations = useCallback(() => {
    updateFocusMinutes(25);
    updateBreakMinutes(5);
    // Okuma görevinde hedef soru sayısı 0'dır; sıfırlamada bunu bozma
    if (!isReadingStudyTask(selectedTask)) {
      handleChangeTargetGoal(12);
      handleChangeMinutesPerQuestion(2);
    }
  }, [
    selectedTask,
    updateFocusMinutes,
    updateBreakMinutes,
    handleChangeTargetGoal,
    handleChangeMinutesPerQuestion,
  ]);

  const [completedCycles, setCompletedCycles] = useState(0);

  // Odak diliminin toplam süresi (moda göre)
  const focusBudgetMinutes = useMemo(() => {
    if (activeStudyMode === 'pomodoro') return focusMinutes;
    if (activeStudyMode === 'stopwatch') return Math.max(1, focusMinutes);
    return Math.max(1, Math.round((targetGoalCount || 10) * (minutesPerQuestion || 1.5)));
  }, [activeStudyMode, focusMinutes, targetGoalCount, minutesPerQuestion]);
  // Geriye dönük uyumluluk için aynı değer
  const calculatedBudgetMinutes = focusBudgetMinutes;

  const [timeLeft, setTimeLeft] = useState(() => focusBudgetMinutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [stopwatchSeconds, setStopwatchSeconds] = useState(0);
  const [sessionElapsedSeconds, setSessionElapsedSeconds] = useState(0);
  const timerRef = useRef(null);
  const stopwatchRef = useRef(null);
  const runIdRef = useRef(0);
  const runBaseElapsedRef = useRef(0);
  const lastLoggedRunRef = useRef(null);
  const sessionElapsedRef = useRef(0);
  sessionElapsedRef.current = sessionElapsedSeconds;

  const [soundVolumes, setSoundVolumes] = useState({
    rain: 0,
    fire: 0,
    whitenoise: 0,
    waves: 0,
    forest: 0,
    cafe: 0,
  });
  const [showSettingsDrawer, setShowSettingsDrawer] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [questionChimeEnabled, setQuestionChimeEnabled] = useState(
    () => localStorage.getItem('study_question_chime_enabled') === 'true'
  );
  const [pauseLimitMode, setPauseLimitMode] = useState(
    () => localStorage.getItem('study_pause_limit_mode') || 'none'
  );
  const [pauseCount, setPauseCount] = useState(0);
  const [pauseBlocked, setPauseBlocked] = useState(false);

  const [plantedForest, setPlantedForest] = useState(() => {
    try {
      const saved = localStorage.getItem(`study_forest_${todayKey}`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [dailyStats, setDailyStats] = useState(() => {
    try {
      const saved = localStorage.getItem(`study_daily_${todayKey}`);
      const parsed = saved ? JSON.parse(saved) : null;
      return {
        totalMinutes: 0,
        questionsDone: 0,
        testsDone: 0,
        sessionsCount: 0,
        ...(parsed && typeof parsed === 'object' ? parsed : {}),
      };
    } catch {
      return { totalMinutes: 0, questionsDone: 0, testsDone: 0, sessionsCount: 0 };
    }
  });
  const dailyStatsRef = useRef(dailyStats);
  dailyStatsRef.current = dailyStats;

  const applyDailyStats = useCallback(
    (patchOrUpdater) => {
      const prev = dailyStatsRef.current || {
        totalMinutes: 0,
        questionsDone: 0,
        testsDone: 0,
        sessionsCount: 0,
      };
      const next =
        typeof patchOrUpdater === 'function'
          ? patchOrUpdater(prev)
          : { ...prev, ...patchOrUpdater };
      dailyStatsRef.current = next;
      setDailyStats(next);
      try {
        localStorage.setItem(`study_daily_${todayKey}`, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    },
    [todayKey]
  );

  const [savedDailyGoal, setSavedDailyGoal] = useState(() => {
    try {
      const saved = localStorage.getItem(`study_daily_goal_${todayKey}`);
      if (saved) return normalizeDailyGoal(JSON.parse(saved));
      const last = localStorage.getItem('study_last_daily_goal');
      if (last) return normalizeDailyGoal(JSON.parse(last));
    } catch {
      // Ignore
    }
    return null;
  });

  const suggestedDailyGoal = useMemo(
    () => buildSuggestedDailyGoal(goals, currentUser?.id),
    [goals, currentUser?.id]
  );
  const dailyGoal = useMemo(
    () => savedDailyGoal || suggestedDailyGoal,
    [savedDailyGoal, suggestedDailyGoal]
  );

  const handleSaveDailyGoal = useCallback(
    (nextGoal) => {
      const normalized = normalizeDailyGoal(nextGoal);
      setSavedDailyGoal(normalized);
      try {
        localStorage.setItem(`study_daily_goal_${todayKey}`, JSON.stringify(normalized));
        localStorage.setItem('study_last_daily_goal', JSON.stringify(normalized));
      } catch {
        // Ignore
      }
    },
    [todayKey]
  );

  const [goalHistory, setGoalHistory] = useState(() => {
    try {
      const raw = localStorage.getItem('study_goal_history');
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });

  const [sessionSummary, setSessionSummary] = useState(null);
  const [showTimeUpPrompt, setShowTimeUpPrompt] = useState(false);

  const dailyGoalProgress = useMemo(
    () => calculateDailyGoalProgress(dailyGoal, dailyStats),
    [dailyGoal, dailyStats]
  );
  const isDailyGoalComplete = dailyGoalProgress.isComplete;
  const goalStreak = useMemo(
    () => computeGoalStreak(goalHistory, todayKey),
    [goalHistory, todayKey]
  );

  useEffect(() => {
    if (!isDailyGoalComplete) return;
    const alreadyRecorded = Boolean(goalHistory?.[todayKey]?.completed);
    if (alreadyRecorded) return;

    setGoalHistory((prev) => {
      const next = {
        ...prev,
        [todayKey]: { completed: true, completedAt: new Date().toISOString() },
      };
      try {
        localStorage.setItem('study_goal_history', JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });

    const goalTreeId = `goal-${todayKey}`;
    setPlantedForest((prev) => {
      if (Array.isArray(prev) && prev.some((tree) => tree.id === goalTreeId)) return prev;
      const updated = [
        ...(Array.isArray(prev) ? prev : []),
        {
          id: goalTreeId,
          icon: '🌳',
          name: 'Hedef Ağacı',
          task: 'Günlük hedef tamamlandı',
          time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          duration: dailyGoal.minutes,
        },
      ];
      try {
        localStorage.setItem(`study_forest_${todayKey}`, JSON.stringify(updated));
      } catch {
        // Ignore
      }
      return updated;
    });

    ambientAudio.playChime?.();
    try {
      confetti({ particleCount: 110, spread: 85, origin: { y: 0.55 } });
    } catch {
      // Ignore
    }
  }, [isDailyGoalComplete, goalHistory, todayKey, dailyGoal.minutes]);

  const [todoList, setTodoList] = useState(() => {
    try {
      const saved = localStorage.getItem('study_todo_list');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [newTodoText, setNewTodoText] = useState('');
  const [scratchNotes, setScratchNotes] = useState(
    () => localStorage.getItem('study_scratch_notes') || ''
  );

  const [activeEnvId, setActiveEnvId] = useState(
    () => localStorage.getItem('study_env_id') || 'lofi_bedroom'
  );
  const activeEnv = useMemo(
    () => STUDY_ENVIRONMENTS.find((e) => e.id === activeEnvId) || STUDY_ENVIRONMENTS[0],
    [activeEnvId]
  );

  const [activeSoundId, setActiveSoundId] = useState(
    () => localStorage.getItem('study_sound_id') || 'brownnoise'
  );
  const [soundVolume, setSoundVolume] = useState(() => {
    const v = localStorage.getItem('study_sound_volume');
    return v !== null ? Number(v) : 50;
  });
  const [isSoundMuted, setIsSoundMuted] = useState(false);
  const [isSoundPlaying, setIsSoundPlaying] = useState(false);
  const [showSoundPicker, setShowSoundPicker] = useState(false);
  const [activeDrawerView, setActiveDrawerView] = useState(null);
  const [focusSegment, setFocusSegment] = useState('focus');

  // Aktif dilimin toplam süresi: mola diliminde mola süresi, odakta odak bütçesi
  const activeBudgetMinutes = focusSegment === 'break' ? breakMinutes : focusBudgetMinutes;

  const currentTree = TREE_SPECIES[completedCycles % TREE_SPECIES.length];

  const recordSubjectStudy = useCallback((subject, questionsCount, elapsedSec) => {
    if (!subject || questionsCount <= 0 || elapsedSec < 10) return;
    setSubjectStats((prev) => {
      const existing = prev[subject] || { totalQuestions: 0, totalSeconds: 0, sessionCount: 0 };
      const updated = {
        ...prev,
        [subject]: {
          totalQuestions: (existing.totalQuestions || 0) + questionsCount,
          totalSeconds: (existing.totalSeconds || 0) + elapsedSec,
          sessionCount: (existing.sessionCount || 0) + 1,
          lastSessionSecPerQ: Math.round(elapsedSec / questionsCount),
          lastUpdated: new Date().toISOString(),
        },
      };
      localStorage.setItem('study_subject_stats', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const logCompletedStudySegment = useCallback(
    ({ source, elapsedSeconds, questionsSolved = 0 }) => {
      if (typeof addStudySession !== 'function') return;
      if (focusSegment === 'break') return;
      const runId = runIdRef.current;
      if (lastLoggedRunRef.current === runId) return;
      const secs = Math.max(0, Math.round(Number(elapsedSeconds) || 0));
      if (secs < 10) return;
      lastLoggedRunRef.current = runId;

      const title =
        selectedTask?.testName ||
        selectedTask?.title ||
        selectedTask?.name ||
        `${selectedSubject || 'Genel'} Çalışması`;
      const topic = selectedTask?.unit || selectedTask?.topic || selectedTask?.unitName || '';

      Promise.resolve(
        addStudySession({
          studentId: currentUser?.id || 'guest',
          date: new Date().toISOString(),
          durationSeconds: secs,
          durationMinutes: Math.max(1, Math.round(secs / 60)),
          subject: selectedSubject || 'Genel',
          topic: typeof topic === 'string' ? topic : '',
          title: typeof title === 'string' ? title : '',
          source,
          questionsSolved: Math.max(0, Math.round(Number(questionsSolved) || 0)),
          taskId:
            selectedTask?.id ||
            selectedTask?.testId ||
            selectedTask?.bookTestId ||
            selectedTask?.hwId ||
            null,
          completed: true
        })
      ).catch((err) => {
        console.warn('[useStudyRoom] study session save failed:', err?.message || err);
      });
    },
    [addStudySession, focusSegment, selectedSubject, selectedTask, currentUser?.id]
  );

  const handleCompleteSession = useCallback(() => {
    const isBreakSegment = focusSegment === 'break';
    if (isBreakSegment) {
      ambientAudio.playChime();
      setIsRunning(false);
      return;
    }

    ambientAudio.playChime();
    try {
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
    } catch {
      // Ignore
    }
    const rawElapsedSec =
      sessionElapsedSeconds > 0 ? sessionElapsedSeconds : Math.max(0, activeBudgetMinutes * 60 - timeLeft);
    const elapsedSec = Math.max(0, rawElapsedSec - runBaseElapsedRef.current);

    if (activeStudyMode === 'question' && currentProgressCount > 0) {
      recordSubjectStudy(selectedSubject, currentProgressCount, elapsedSec);
    }
    logCompletedStudySegment({
      source: activeStudyMode === 'question' ? 'question' : activeStudyMode || 'pomodoro',
      elapsedSeconds: elapsedSec,
      questionsSolved: activeStudyMode === 'question' ? currentProgressCount : 0,
    });

    const newTree = {
      id: String(Date.now()),
      icon: currentTree?.icon || '🌲',
      name: currentTree?.name || 'Ağaç',
      task: selectedTask?.title || `${selectedSubject || 'Ders'} Çalışması`,
      time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
      duration: Math.max(1, Math.round(elapsedSec / 60)),
    };
    setPlantedForest((prev) => {
      const updatedForest = [...prev, newTree];
      try {
        localStorage.setItem(`study_forest_${todayKey}`, JSON.stringify(updatedForest));
      } catch {
        // Ignore
      }
      return updatedForest;
    });
    setCompletedCycles((c) => c + 1);
    setIsRunning(false);
    setPauseCount(0);
    setPauseBlocked(false);
    setShowTimeUpPrompt(false);
    applyDailyStats((d) => ({
      ...d,
      sessionsCount: (d.sessionsCount || 0) + 1,
    }));

    const progress = calculateDailyGoalProgress(dailyGoal, dailyStatsRef.current);
    setSessionSummary({
      kind: 'focus',
      elapsedSeconds: elapsedSec,
      questionsSolved: activeStudyMode === 'question' ? currentProgressCount : 0,
      tree: newTree,
      testResult: null,
      goal: dailyGoal,
      progress,
      goalMet: progress.isComplete,
      taskTitle:
        selectedTask?.title ||
        selectedTask?.name ||
        selectedTask?.testName ||
        `${selectedSubject || 'Ders'} Çalışması`,
    });
  }, [
    sessionElapsedSeconds,
    activeBudgetMinutes,
    timeLeft,
    activeStudyMode,
    currentProgressCount,
    selectedSubject,
    recordSubjectStudy,
    currentTree,
    selectedTask,
    focusSegment,
    logCompletedStudySegment,
    todayKey,
    applyDailyStats,
    dailyGoal,
  ]);

  const handleIncrementProgress = useCallback(() => {
    setCurrentProgressCount((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(`study_progress_${todayKey}`, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
    applyDailyStats((d) => ({ ...d, questionsDone: (d.questionsDone || 0) + 1 }));
  }, [todayKey, applyDailyStats]);

  const handleStartNewSession = useCallback(() => {
    setSessionSummary(null);
    setShowTimeUpPrompt(false);
    runIdRef.current += 1;
    runBaseElapsedRef.current = 0;
    setIsRunning(false);
    setFocusSegment('focus');
    setSessionElapsedSeconds(0);
    setStopwatchSeconds(0);
    setPauseCount(0);
    setPauseBlocked(false);
    setTimeLeft(Math.max(1, focusBudgetMinutes) * 60);
  }, [focusBudgetMinutes]);

  const handleSelectTask = useCallback(
    (task) => {
      if (!task) return;
      runIdRef.current += 1;
      runBaseElapsedRef.current = 0;
      setSelectedTask(task);
      setShowHomeworkPickerModal(false);

      if (isReadingStudyTask(task)) {
        if (activeStudyMode === 'question') {
          setActiveStudyMode('pomodoro');
          localStorage.setItem('study_master_mode', 'pomodoro');
        }
        setTargetGoalCount(0);
        localStorage.setItem('study_target_goal', '0');
        setSelectedSubject('Türkçe');
        setOpticalAnswers({});
        return;
      }

      setActiveDrawerView('optical');
      const matchedSubj = matchSubjectFromTask(task);
      if (matchedSubj) {
        setSelectedSubject(matchedSubj);
        localStorage.setItem('study_selected_subject', matchedSubj);
      }

      const qCount = extractQuestionCountFromTask(task);
      setTargetGoalCount(qCount);
      localStorage.setItem('study_target_goal', String(qCount));

      const taskId = task.id || task.testId || task.bookTestId || task.hwId;
      try {
        const saved = taskId ? localStorage.getItem(`study_optical_answers_${taskId}`) : null;
        if (saved) setOpticalAnswers(JSON.parse(saved));
        else setOpticalAnswers({});
      } catch {
        setOpticalAnswers({});
      }
    },
    [activeStudyMode]
  );

  useEffect(() => {
    if (!isRunning && sessionElapsedSeconds === 0 && activeStudyMode !== 'stopwatch') {
      setTimeLeft(activeBudgetMinutes * 60);
    }
  }, [activeBudgetMinutes, isRunning, sessionElapsedSeconds, activeStudyMode]);

  useEffect(() => {
    const incomingTask =
      location.state?.autoStartTask ||
      (() => {
        try {
          const raw = localStorage.getItem('study_active_selected_task');
          if (raw) {
            localStorage.removeItem('study_active_selected_task');
            return JSON.parse(raw);
          }
        } catch {
          // Ignore
        }
        return null;
      })();

    if (incomingTask) {
      handleSelectTask(incomingTask);
      setActiveDrawerView('optical');
    }
  }, [location.state, handleSelectTask]);

  useEffect(() => {
    let wakeLock = null;
    const requestWakeLock = async () => {
      if ('wakeLock' in navigator && isRunning) {
        try {
          wakeLock = await navigator.wakeLock.request('screen');
          setWakeLockActive(true);
        } catch {
          setWakeLockActive(false);
        }
      }
    };
    if (isRunning) requestWakeLock();
    else setWakeLockActive(false);
    return () => {
      if (wakeLock) wakeLock.release().catch(() => {});
    };
  }, [isRunning]);

  useEffect(() => {
    if (activeStudyMode === 'stopwatch' && focusSegment !== 'break') {
      if (isRunning) {
        stopwatchRef.current = setInterval(() => {
          setStopwatchSeconds((prev) => prev + 1);
          setSessionElapsedSeconds((e) => {
            const nextElapsed = e + 1;
            if (nextElapsed % 60 === 0) {
              applyDailyStats((d) => ({ ...d, totalMinutes: (d.totalMinutes || 0) + 1 }));
            }
            return nextElapsed;
          });
        }, 1000);
      } else {
        clearInterval(stopwatchRef.current);
      }
      return () => clearInterval(stopwatchRef.current);
    }

    if (isRunning) {
      timerRef.current = setInterval(() => {
        setSessionElapsedSeconds((e) => {
          const nextElapsed = e + 1;
          if (
            focusSegment !== 'break' &&
            activeStudyMode === 'question' &&
            questionChimeEnabled &&
            minutesPerQuestion > 0
          ) {
            const intervalSec = Math.round(minutesPerQuestion * 60);
            if (intervalSec > 0 && nextElapsed % intervalSec === 0) {
              ambientAudio.playSoftDing();
            }
          }
          if (nextElapsed % 60 === 0 && focusSegment !== 'break') {
            applyDailyStats((d) => ({ ...d, totalMinutes: (d.totalMinutes || 0) + 1 }));
          }
          return nextElapsed;
        });

        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setIsRunning(false);
            const isTestMode =
              focusSegment !== 'break' &&
              activeStudyMode === 'question' &&
              Boolean(selectedTask) &&
              !isReadingStudyTask(selectedTask);
            if (isTestMode) {
              setShowTimeUpPrompt(true);
            } else {
              handleCompleteSession();
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [
    isRunning,
    activeStudyMode,
    questionChimeEnabled,
    minutesPerQuestion,
    handleCompleteSession,
    applyDailyStats,
    focusSegment,
    selectedTask,
  ]);

  useEffect(() => {
    if (!isSoundPlaying || isSoundMuted || soundVolume <= 0) {
      ambientAudio.stopAll();
    } else {
      Object.keys(ambientAudio.nodes || {}).forEach((k) => {
        if (k !== activeSoundId) ambientAudio.stopSound(k);
      });
      ambientAudio.setSoundVolume(activeSoundId, soundVolume / 100);
    }
  }, [activeSoundId, isSoundPlaying, isSoundMuted, soundVolume]);

  useEffect(() => () => ambientAudio.stopAll(), []);

  useEffect(() => {
    const answeredCount = Object.keys(opticalAnswers).length;
    setCurrentProgressCount(answeredCount);
    const timer = setTimeout(() => {
      try {
        localStorage.setItem('study_optical_answers', JSON.stringify(opticalAnswers));
        const taskId =
          selectedTask?.id || selectedTask?.testId || selectedTask?.bookTestId || selectedTask?.hwId;
        if (taskId) {
          localStorage.setItem(`study_optical_answers_${taskId}`, JSON.stringify(opticalAnswers));
        }
      } catch {
        // Ignore
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [opticalAnswers, selectedTask]);

  const handleSelectSubject = useCallback(
    (subjId) => {
      setSelectedSubject(subjId);
      localStorage.setItem('study_selected_subject', subjId);
      const subjObj = STUDY_SUBJECTS.find((s) => s.id === subjId);
      const stat = subjectStats[subjId];
      let recommendedMin = subjObj ? subjObj.defaultMinPerQ : 1.5;
      if (stat && stat.totalQuestions >= 3 && stat.totalSeconds > 0) {
        recommendedMin = +(stat.totalSeconds / stat.totalQuestions / 60).toFixed(1);
      }
      setMinutesPerQuestion(recommendedMin);
      localStorage.setItem('study_min_per_q', String(recommendedMin));
    },
    [subjectStats]
  );

  const handleClearTask = useCallback(() => {
    setSelectedTask(null);
    setOpticalAnswers({});
    localStorage.removeItem('study_optical_answers');
  }, []);

  const handleSelectOpticalOption = useCallback(
    (qNo, optLetter) => {
      setOpticalAnswers((prev) => {
        const next = { ...prev };
        if (next[qNo] === optLetter) delete next[qNo];
        else next[qNo] = optLetter;
        return next;
      });
      if (!isRunning && sessionElapsedSeconds === 0) setIsRunning(true);
    },
    [isRunning, sessionElapsedSeconds]
  );

  const handleSetOpticalTextAnswer = useCallback(
    (qNo, textVal) => {
      setOpticalAnswers((prev) => {
        const next = { ...prev };
        if (!textVal) delete next[qNo];
        else next[qNo] = textVal;
        return next;
      });
      if (!isRunning && sessionElapsedSeconds === 0) setIsRunning(true);
    },
    [isRunning, sessionElapsedSeconds]
  );

  const handleClearOpticalAnswers = useCallback(() => {
    setOpticalAnswers({});
    localStorage.removeItem('study_optical_answers');
    const taskId =
      selectedTask?.id || selectedTask?.testId || selectedTask?.bookTestId || selectedTask?.hwId;
    if (taskId) localStorage.removeItem(`study_optical_answers_${taskId}`);
    setCurrentProgressCount(0);
  }, [selectedTask]);

  const handleFinishOpticalQuiz = useCallback(async () => {
    if (isSubmittingOptical) return;
    setIsSubmittingOptical(true);

    try {
      const totalQ = Math.max(1, targetGoalCount || 10);
      const answersList = [];
      let correctCount = 0;
      let wrongCount = 0;
      let blankCount = 0;

      for (let i = 1; i <= totalQ; i++) {
        const userRaw = opticalAnswers[i] ?? opticalAnswers[String(i)] ?? null;
        const userAns = userRaw ? String(userRaw).trim() : '';
        const correctRaw = resolvedAnswerKey ? resolvedAnswerKey[i - 1] || null : null;
        const correctAns = correctRaw ? String(correctRaw).trim() : '';
        let isCorrect = null;

        if (!userAns) {
          blankCount++;
        } else if (correctAns) {
          if (isSelectedTaskOpenEnded) {
            isCorrect = compareOpenEndedAnswers(userAns, correctAns) === true;
          } else {
            const cleanCompare = (s) =>
              String(s || '').trim().toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ');
            isCorrect = cleanCompare(userAns) === cleanCompare(correctAns);
          }
          if (isCorrect) correctCount++;
          else wrongCount++;
        } else {
          isCorrect = true;
          correctCount++;
        }

        answersList.push({
          questionNo: i,
          userAnswer: userAns || null,
          userAnswerLetter: isSelectedTaskOpenEnded ? null : (userAns || null),
          userAnswerText: isSelectedTaskOpenEnded ? (userAns || null) : null,
          correctAnswer: correctAns || null,
          correctAnswerLetter: isSelectedTaskOpenEnded ? null : (correctAns || null),
          isOpenEnded: Boolean(isSelectedTaskOpenEnded),
          isCorrect,
        });
      }

      const netScore = Math.max(0, correctCount - wrongCount * 0.25);
      const scorePct = Math.round((correctCount / totalQ) * 100);
      const submissionId = `sub_study_${Date.now()}`;
      const targetTestId = String(
        matchedTestObj?.id ||
          selectedTask?.realTestId ||
          selectedTask?.bookTestId ||
          selectedTask?.testId ||
          selectedTask?.id ||
          submissionId
      );
      const targetBookId = selectedTask?.bookId || matchedTestObj?.book_id || matchedTestObj?.bookId || null;
      const targetTestUuid = toUUID(targetTestId);
      const targetBookUuid = targetBookId ? toUUID(targetBookId) : null;
      const targetHwId =
        selectedTask?.hwId ||
        selectedTask?.homeworkId ||
        homeworks?.find((h) =>
          String(h.id) === String(selectedTask?.id) ||
          (Array.isArray(h.tests) && h.tests.some(t => String(t) === targetTestId || (targetTestUuid && toUUID(t) === targetTestUuid))) ||
          (targetBookId && (String(h.bookId) === String(targetBookId) || (targetBookUuid && toUUID(h.bookId) === targetBookUuid)))
        )?.id ||
        null;
      const targetBook = (books || []).find((b) => String(b.id) === String(targetBookId));
      const targetBookTitle = targetBook?.title || selectedTask?.bookTitle || matchedTestObj?.bookTitle || 'Kitap';
      const targetUnit =
        selectedTask?.unit ||
        selectedTask?.topic ||
        matchedTestObj?.unit ||
        matchedTestObj?.unitName ||
        matchedTestObj?.topic ||
        '';
      const targetTitle =
        selectedTask?.testName ||
        selectedTask?.title ||
        matchedTestObj?.name ||
        matchedTestObj?.title ||
        `${selectedSubject} Testi`;
      const finalCompKey = createCompositeTestKey(targetBookTitle, selectedSubject, targetUnit, targetTitle);

      const subPayload = {
        id: submissionId,
        studentId: currentUser?.id || 'guest',
        student_id: currentUser?.id || 'guest',
        userId: currentUser?.id || 'guest',
        user_id: currentUser?.id || 'guest',
        studentName: currentUser?.name || 'Öğrenci',
        testId: targetTestId,
        test_id: targetTestId,
        realTestId: targetTestId,
        bookTestId: matchedTestObj?.id || selectedTask?.bookTestId || targetTestId,
        bookId: targetBookId,
        book_id: targetBookId,
        bookTitle: targetBookTitle,
        title: targetTitle,
        testTitle: targetTitle,
        testName: targetTitle,
        subject: selectedSubject,
        subjectName: selectedSubject,
        unitTopic: targetUnit,
        unit: targetUnit,
        topic: targetUnit,
        compositeKey: finalCompKey,
        hwId: targetHwId,
        homeworkId: targetHwId,
        isOpenEnded: Boolean(isSelectedTaskOpenEnded),
        answers: answersList,
        correctCount,
        wrongCount,
        blankCount,
        emptyCount: blankCount,
        totalQuestions: totalQ,
        netScore: Number.isInteger(netScore) ? netScore : Number(netScore.toFixed(2)),
        totalNet: Number.isInteger(netScore) ? netScore : Number(netScore.toFixed(2)),
        score: scorePct,
        scorePercentage: scorePct,
        durationSeconds: sessionElapsedSeconds,
        status: 'completed',
        approvalStatus: 'approved',
        isApproved: true,
        isAutoEvaluated: true,
        sourceType: 'study_room',
        submittedAt: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        metadata: {
          realTestId: targetTestId,
          bookTestId: matchedTestObj?.id || selectedTask?.bookTestId || targetTestId,
          hwId: targetHwId,
          bookTitle: targetBookTitle,
          unitTopic: targetUnit,
          compositeKey: finalCompKey,
        },
      };

      if (typeof addSubmission === 'function') {
        try {
          await addSubmission(subPayload);
        } catch (e) {
          console.warn('Submission save error:', e);
        }
      }

      if (targetHwId && typeof submitHomework === 'function') {
        try {
          await submitHomework(targetHwId, currentUser?.id, scorePct, totalQ, {
            testId: targetTestId,
            bookTestId: matchedTestObj?.id || selectedTask?.bookTestId || targetTestId,
            correctCount,
            wrongCount,
            emptyCount: blankCount,
            netScore,
            score: scorePct,
          });
        } catch (hwErr) {
          console.warn('Homework submit sync error:', hwErr);
        }
      }

      if (
        selectedTask?.programItem &&
        coachingProfile?.weeklyProgram &&
        typeof saveCoachingProfile === 'function'
      ) {
        try {
          const pItem = selectedTask.programItem;
          const updatedWeekly = coachingProfile.weeklyProgram.map((d) => ({
            ...d,
            items: (d.items || []).map((it) =>
              it.id === pItem.id || (it.text && it.text === pItem.text && it.day === pItem.day)
                ? { ...it, done: true }
                : it
            ),
          }));
          await saveCoachingProfile({ ...coachingProfile, weeklyProgram: updatedWeekly });
        } catch (cpErr) {
          console.warn('Coaching profile program update error:', cpErr);
        }
      }

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('submissions-updated', {
            detail: { testId: targetTestId, studentId: currentUser?.id },
          })
        );
        window.dispatchEvent(
          new CustomEvent('etest-submissions-updated', { detail: { newSubId: submissionId } })
        );
      }

      const answeredCount = Object.keys(opticalAnswers).length;
      const opticalElapsedSec = Math.max(
        0,
        sessionElapsedSeconds - runBaseElapsedRef.current
      );
      logCompletedStudySegment({
        source: 'optical_quiz',
        elapsedSeconds: opticalElapsedSec,
        questionsSolved: answeredCount,
      });
      recordSubjectStudy(selectedSubject, answeredCount, opticalElapsedSec);
      handleClearOpticalAnswers();
      setIsRunning(false);
      try {
        confetti({ particleCount: 70, spread: 80, origin: { y: 0.5 } });
      } catch {
        // Ignore
      }

      const testTree = {
        id: String(Date.now()),
        icon: currentTree?.icon || '🌲',
        name: currentTree?.name || 'Ağaç',
        task: targetTitle || `${selectedSubject || 'Ders'} Testi`,
        time: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
        duration: Math.max(1, Math.round(opticalElapsedSec / 60)),
      };
      setPlantedForest((prev) => {
        const updated = [...(Array.isArray(prev) ? prev : []), testTree];
        try {
          localStorage.setItem(`study_forest_${todayKey}`, JSON.stringify(updated));
        } catch {
          // Ignore
        }
        return updated;
      });
      setCompletedCycles((c) => c + 1);

      const nextStats = applyDailyStats((d) => ({
        ...d,
        testsDone: (d.testsDone || 0) + 1,
        questionsDone: (d.questionsDone || 0) + answeredCount,
        sessionsCount: (d.sessionsCount || 0) + 1,
      }));
      const summaryProgress = calculateDailyGoalProgress(dailyGoal, nextStats);
      setPauseCount(0);
      setPauseBlocked(false);
      setShowTimeUpPrompt(false);
      setSessionSummary({
        kind: 'test',
        elapsedSeconds: opticalElapsedSec,
        questionsSolved: answeredCount,
        tree: testTree,
        testResult: {
          correctCount,
          wrongCount,
          netScore,
          scorePct,
          totalQuestions: totalQ,
          blankCount,
        },
        goal: dailyGoal,
        progress: summaryProgress,
        goalMet: summaryProgress.isComplete,
        taskTitle: targetTitle,
      });

      setCompletedQuizResult({ ...subPayload, hasAnswerKey: Boolean(resolvedAnswerKey) });
    } finally {
      setIsSubmittingOptical(false);
    }
  }, [
    isSubmittingOptical,
    targetGoalCount,
    opticalAnswers,
    resolvedAnswerKey,
    isSelectedTaskOpenEnded,
    matchedTestObj,
    selectedTask,
    homeworks,
    books,
    selectedSubject,
    currentUser,
    sessionElapsedSeconds,
    addSubmission,
    submitHomework,
    coachingProfile,
    saveCoachingProfile,
    recordSubjectStudy,
    logCompletedStudySegment,
    handleClearOpticalAnswers,
    currentTree,
    todayKey,
    applyDailyStats,
    dailyGoal,
  ]);

  const handleAddExtraTime = useCallback(() => {
    setShowTimeUpPrompt(false);
    setTimeLeft(5 * 60);
    setIsRunning(true);
  }, []);

  const handleFinishTestEarly = useCallback(() => {
    setShowTimeUpPrompt(false);
    const hasAnswers = Object.keys(opticalAnswers || {}).length > 0;
    if (hasAnswers) {
      handleFinishOpticalQuiz();
    } else {
      handleCompleteSession();
    }
  }, [opticalAnswers, handleFinishOpticalQuiz, handleCompleteSession]);

  const trackedSubjectsList = useMemo(
    () => buildTrackedSubjectsList(subjectStats),
    [subjectStats]
  );
  const activeTrackedCount = trackedSubjectsList.filter((s) => s.hasData).length;
  const overallAvgSecPerQ = useMemo(() => {
    let totQ = 0;
    let totSec = 0;
    Object.values(subjectStats).forEach((s) => {
      totQ += s.totalQuestions || 0;
      totSec += s.totalSeconds || 0;
    });
    return totQ > 0 ? Math.round(totSec / totQ) : 0;
  }, [subjectStats]);

  const fastestSubject = useMemo(() => {
    const valid = trackedSubjectsList.filter((s) => s.hasData && s.totalQuestions >= 2);
    return valid.length ? [...valid].sort((a, b) => a.avgSec - b.avgSec)[0] : null;
  }, [trackedSubjectsList]);

  const slowestSubject = useMemo(() => {
    const valid = trackedSubjectsList.filter((s) => s.hasData && s.totalQuestions >= 2);
    return valid.length ? [...valid].sort((a, b) => b.avgSec - a.avgSec)[0] : null;
  }, [trackedSubjectsList]);

  const displayTimerText = useMemo(() => {
    const isStopwatchView = activeStudyMode === 'stopwatch' && focusSegment !== 'break';
    const secs = isStopwatchView ? stopwatchSeconds : Math.max(0, timeLeft);
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [activeStudyMode, focusSegment, stopwatchSeconds, timeLeft]);

  const progressPercentage = useMemo(() => {
    if (activeStudyMode === 'stopwatch' && focusSegment !== 'break') return 100;
    const total = Math.max(1, activeBudgetMinutes) * 60;
    if (!total || total <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round(((total - timeLeft) / total) * 100)));
  }, [activeStudyMode, focusSegment, activeBudgetMinutes, timeLeft]);

  const selectedTaskIsReading = useMemo(
    () => isReadingStudyTask(selectedTask),
    [selectedTask]
  );

  const handleSelectEnv = useCallback(
    (env) => {
      setActiveEnvId(env.id);
      localStorage.setItem('study_env_id', env.id);
      if (env.defaultSound && env.defaultSound !== activeSoundId) {
        setActiveSoundId(env.defaultSound);
        localStorage.setItem('study_sound_id', env.defaultSound);
      }
    },
    [activeSoundId]
  );

  const toggleSoundPower = useCallback(() => {
    setIsSoundPlaying((p) => {
      const next = !p;
      if (next && soundVolume <= 0) {
        setSoundVolume(50);
        localStorage.setItem('study_sound_volume', '50');
      }
      return next;
    });
  }, [soundVolume]);

  const handleVolumeChange = useCallback(
    (e) => {
      const v = Number(e.target.value);
      setSoundVolume(v);
      localStorage.setItem('study_sound_volume', String(v));
      if (v > 0 && !isSoundPlaying) setIsSoundPlaying(true);
      if (v === 0) setIsSoundPlaying(false);
    },
    [isSoundPlaying]
  );

  const pauseLimitMax =
    pauseLimitMode === 'none' ? null : Math.max(1, Number(pauseLimitMode) || 1);
  const pauseRemaining =
    pauseLimitMax === null ? null : Math.max(0, pauseLimitMax - pauseCount);

  const handleSelectFocusSegment = useCallback(
    (seg) => {
      runIdRef.current += 1;
      runBaseElapsedRef.current = 0;
      setFocusSegment(seg);
      if (seg === 'break') setActiveDrawerView(null);
      setIsRunning(false);
      setSessionElapsedSeconds(0);
      setStopwatchSeconds(0);
      setPauseCount(0);
      setPauseBlocked(false);
      setShowTimeUpPrompt(false);
      setTimeLeft(Math.max(1, seg === 'break' ? breakMinutes : focusBudgetMinutes) * 60);
    },
    [breakMinutes, focusBudgetMinutes]
  );

  const handleChangeStudyMode = useCallback(
    (mode) => {
      if (!mode) return;
      runIdRef.current += 1;
      runBaseElapsedRef.current = 0;
      setActiveStudyMode(mode);
      localStorage.setItem('study_master_mode', mode);
      setIsRunning(false);
      setSessionElapsedSeconds(0);
      setStopwatchSeconds(0);
      setPauseCount(0);
      setPauseBlocked(false);
      setShowTimeUpPrompt(false);
      const nextFocusBudget =
        mode === 'pomodoro' || mode === 'stopwatch'
          ? focusMinutes
          : Math.max(1, Math.round((targetGoalCount || 10) * (minutesPerQuestion || 1.5)));
      const nextBudget = focusSegment === 'break' ? breakMinutes : nextFocusBudget;
      setTimeLeft(Math.max(1, nextBudget) * 60);
    },
    [focusMinutes, breakMinutes, focusSegment, targetGoalCount, minutesPerQuestion]
  );

  const handleToggleTimer = useCallback(() => {
    if (!isRunning) {
      if (lastLoggedRunRef.current === runIdRef.current) {
        runIdRef.current += 1;
        runBaseElapsedRef.current = sessionElapsedRef.current;
      }
      setPauseBlocked(false);
      setIsRunning(true);
      return;
    }
    if (focusSegment === 'focus' && pauseLimitMax !== null && pauseCount >= pauseLimitMax) {
      setPauseBlocked(true);
      return;
    }
    if (focusSegment === 'focus') {
      setPauseCount((p) => p + 1);
    }
    setPauseBlocked(false);
    setIsRunning(false);
  }, [isRunning, focusSegment, pauseLimitMax, pauseCount]);

  const handleResetTimer = useCallback(() => {
    runIdRef.current += 1;
    runBaseElapsedRef.current = 0;
    setIsRunning(false);
    setSessionElapsedSeconds(0);
    setStopwatchSeconds(0);
    setPauseCount(0);
    setPauseBlocked(false);
    setShowTimeUpPrompt(false);
    setTimeLeft(Math.max(1, activeBudgetMinutes) * 60);
  }, [activeBudgetMinutes]);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement
        .requestFullscreen?.()
        .then(() => setIsFullscreen(true))
        .catch(() => {});
    } else {
      document
        .exitFullscreen?.()
        .then(() => setIsFullscreen(false))
        .catch(() => {});
    }
  }, []);

  const currentXP =
    Number(currentUser?.xp) || completedCycles * 40 + currentProgressCount * 10 || 50;
  const currentLevel = Math.max(1, Math.floor(currentXP / 100) + 1);
  const levelProgressPct = Math.min(100, Math.max(10, currentXP % 100));

  return {
    currentUser,
    books,
    bookTests,
    submissions,
    homeworks,
    studyAssignments,
    themes,
    activeTheme,
    setActiveTheme,
    themeObj,
    activeStudyMode,
    setActiveStudyMode,
    selectedTask,
    selectedTaskIsReading,
    showHomeworkPickerModal,
    setShowHomeworkPickerModal,
    hwSearchQuery,
    setHwSearchQuery,
    hwFilterSubject,
    setHwFilterSubject,
    hwSourceTab,
    setHwSourceTab,
    hideCompletedTasks,
    setHideCompletedTasks,
    selectedProgramDay,
    setSelectedProgramDay,
    weeklyProgramGrouped,
    allAssignedTasks,
    selectedSubject,
    handleSelectSubject,
    setSubjectStats,
    targetGoalCount,
    currentProgressCount,
    opticalAnswers,
    answeredOpticalCount: Object.keys(opticalAnswers || {}).length,
    completedQuizResult,
    setCompletedQuizResult,
    isSubmittingOptical,
    rawAnswerKey,
    resolvedAnswerKey,
    isSelectedTaskOpenEnded,
    matchedBookObj,
    activePdfUrl,
    activeMaxPage,
    activeHideAnswerKey,
    calculatedBudgetMinutes,
    focusBudgetMinutes,
    activeBudgetMinutes,
    focusMinutes,
    breakMinutes,
    updateFocusMinutes,
    updateBreakMinutes,
    minutesPerQuestion,
    handleChangeTargetGoal,
    handleChangeMinutesPerQuestion,
    handleResetDurations,
    isRunning,
    setIsRunning,
    sessionElapsedSeconds,
    displayTimerText,
    progressPercentage,
    timeLeft,
    setTimeLeft,
    setStopwatchSeconds,
    setSessionElapsedSeconds,
    soundVolumes,
    setSoundVolumes,
    showSettingsDrawer,
    setShowSettingsDrawer,
    isFullscreen,
    toggleFullscreen,
    wakeLockActive,
    questionChimeEnabled,
    setQuestionChimeEnabled,
    pauseLimitMode,
    setPauseLimitMode,
    pauseLimitMax,
    pauseRemaining,
    pauseBlocked,
    plantedForest,
    dailyStats,
    dailyGoal,
    dailyGoalProgress,
    suggestedDailyGoal,
    goalStreak,
    isDailyGoalComplete,
    handleSaveDailyGoal,
    sessionSummary,
    setSessionSummary,
    handleStartNewSession,
    showTimeUpPrompt,
    setShowTimeUpPrompt,
    handleAddExtraTime,
    handleFinishTestEarly,
    todoList,
    setTodoList,
    newTodoText,
    setNewTodoText,
    scratchNotes,
    setScratchNotes,
    activeEnvId,
    activeEnv,
    activeSoundId,
    setActiveSoundId,
    soundVolume,
    isSoundMuted,
    setIsSoundMuted,
    isSoundPlaying,
    setIsSoundPlaying,
    showSoundPicker,
    setShowSoundPicker,
    activeDrawerView,
    setActiveDrawerView,
    focusSegment,
    trackedSubjectsList,
    activeTrackedCount,
    overallAvgSecPerQ,
    fastestSubject,
    slowestSubject,
    currentXP,
    currentLevel,
    levelProgressPct,
    handleSelectTask,
    handleClearTask,
    handleSelectOpticalOption,
    handleSetOpticalTextAnswer,
    handleClearOpticalAnswers,
    handleFinishOpticalQuiz,
    handleIncrementProgress,
    handleCompleteSession,
    handleSelectEnv,
    toggleSoundPower,
    handleVolumeChange,
    handleSelectFocusSegment,
    handleChangeStudyMode,
    handleToggleTimer,
    handleResetTimer,
  };
}
