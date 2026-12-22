import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useUser } from '../../../context/UserContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useTheme } from '../../../context/ThemeContext';
import { useGoal } from '../../../context/GoalContext';
import { toUUID } from '../../../services/supabaseService';
import { computeStudentAnalyticsData } from '../../../utils/testResolver';
import { getTurkeyToday } from '../../../utils/dateHelpers';
import { formatParentWhatsAppReport, shareViaWhatsApp } from '../../../services/parentReportService';
import { MOTIVATION_QUOTES } from '../../../components/coaching/CoachingQuoteCard';
import {
  SCHOOL_LEVEL_TEMPLATES,
  checkGoalPeriodExpired,
  computeHabitStreak,
  createPeriodKey,
  formatDateTR,
  getCurrentMonthKey,
  getCurrentWeekDates,
  getCurrentWeekKey,
  normalizeHabitDays,
  normalizeWeeklyProgram,
  processWeeklyProgramWeekChange,
} from '../domain/coachingSelectors';
import {
  WEEK_DAYS,
  parseCheckableGoalList,
  parseDailyHabitList,
  parseWeeklyHabitList,
} from '../../goals/domain/goalsSelectors';

const DEFAULT_PERSONAL_INFO = {
  fullName: '',
  grade: '',
  schoolName: '',
  targetExam: 'LGS',
  targetHighSchool: '',
  parentName: '',
  parentPhone: '',
  studentPhone: '',
  studyStyle: '',
  strongSubjects: '',
  weakSubjects: '',
  dailyStudyCapacity: '',
  sleepSchedule: '',
  studyChallenges: [],
  coachNotes: '',
};

const DEFAULT_GOALS = {
  examGoalType: 'LGS 2026',
  targetSchool: '',
  targetScore: '',
  targetNet: '',
  gradeClass: '8. Sınıf',
  gradeTerm: '2025-2026',
  gradeTarget: '',
  daily: [],
  weekly: [],
  monthly: [],
  custom: [],
  counterGoals: [],
};

const DEFAULT_MOTIVATION = {
  weekQuote: '',
  achievements: '',
  selfNote: '',
  rewardSystem: '',
};

export function useMyCoaching(studentId) {
  const { currentUser } = useAuth();
  const {
    getCoachingProfileForStudent,
    saveCoachingProfile,
    isStudentCoached,
    getMockExamsForStudent,
    addMockExam,
    deleteMockExam,
  } = useCoaching();
  const { submissions } = useEvaluation();
  const { homeworks } = useHomework();
  const { data: curriculumData } = useCurriculum();
  const { users } = useUser();
  const { books, bookTests } = useTrackedBooks();
  const { isDark } = useTheme();
  const { goals: goalCenterGoals = [] } = useGoal();

  const effectiveStudentId = studentId || currentUser?.id;
  const isTeacherViewing = Boolean(studentId && String(studentId) !== String(currentUser?.id));

  const targetStudent = useMemo(() => {
    if (!isTeacherViewing) return currentUser;
    return (
      users.find(
        (u) =>
          String(u.id) === String(effectiveStudentId) ||
          String(toUUID(u.id)) === String(toUUID(effectiveStudentId))
      ) || { id: effectiveStudentId, name: 'Öğrenci', grade: '8. Sınıf' }
    );
  }, [isTeacherViewing, currentUser, users, effectiveStudentId]);

  const studentName = targetStudent?.name || 'Öğrenci';
  const isCoached = useMemo(
    () => (isStudentCoached ? isStudentCoached(effectiveStudentId) : true),
    [isStudentCoached, effectiveStudentId]
  );

  // Core navigation & UI state
  const [activeTab, setActiveTab] = useState('ozet');
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showMockModal, setShowMockModal] = useState(false);
  const [selectedMonthlyHabit, setSelectedMonthlyHabit] = useState(null);
  const [isEditingLongTermGoal, setIsEditingLongTermGoal] = useState(false);

  // Persisted coaching profile domains
  const [personalInfo, setPersonalInfo] = useState(DEFAULT_PERSONAL_INFO);
  const [goals, setGoals] = useState(DEFAULT_GOALS);
  const [weeklyProgram, setWeeklyProgram] = useState(() => normalizeWeeklyProgram({}));
  const [dailyLogs, setDailyLogs] = useState([]);
  const [topicList, setTopicList] = useState([]);
  const [questionTrack, setQuestionTrack] = useState([]);
  const [errors, setErrors] = useState([]);
  const [motivation, setMotivation] = useState(DEFAULT_MOTIVATION);
  const [habits, setHabits] = useState([]);
  const [topicPool, setTopicPool] = useState([]);
  const [schoolLevel, setSchoolLevel] = useState('ortaokul');
  const [schoolGrades, setSchoolGrades] = useState({});
  const [customSubjects, setCustomSubjects] = useState([]);

  // Tab-specific interactive state
  const [newGoalText, setNewGoalText] = useState('');
  const [newGoalType, setNewGoalType] = useState('Günlük');
  const [addKind, setAddKind] = useState('gorev');
  const [newCounterTitle, setNewCounterTitle] = useState('');
  const [newCounterTarget, setNewCounterTarget] = useState('100');
  const [newCounterUnit, setNewCounterUnit] = useState('Soru');
  const [newCounterSubject, setNewCounterSubject] = useState('Genel');
  const [groupDeltaInputs, setGroupDeltaInputs] = useState({});

  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitEmoji, setNewHabitEmoji] = useState('📚');

  const [newLog, setNewLog] = useState(() => ({
    date: getTurkeyToday(),
    subject: 'Matematik',
    activity: 'Soru Çözme',
    durationHours: '1.5',
    questions: '40',
    revisionDone: false,
    sleepHours: '8',
    sportDone: false,
  }));

  const [newCustomSubjectName, setNewCustomSubjectName] = useState('');
  const [selectedQuoteCategory, setSelectedQuoteCategory] = useState('Tümü');
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [dailyQuestDone, setDailyQuestDone] = useState(() => {
    try {
      const todayKey = `coaching_daily_quest_${effectiveStudentId || 'anon'}_${getTurkeyToday()}`;
      return localStorage.getItem(todayKey) === 'true';
    } catch {
      return false;
    }
  });

  // Denemeler & Testler filter state
  const [chartMetric, setChartMetric] = useState('totalNet');
  const [expandedExamId, setExpandedExamId] = useState(null);
  const [manualMock, setManualMock] = useState(() => ({
    title: '',
    examType: 'LGS Denemesi',
    examDate: getTurkeyToday(),
    subjects: {},
  }));
  const [hwGroupByMode, setHwGroupByMode] = useState('subject');
  const [hwSearchQuery, setHwSearchQuery] = useState('');
  const [hwSubjectFilter, setHwSubjectFilter] = useState('Tümü');
  const [hwDateFilter, setHwDateFilter] = useState('all');
  const [expandedHwGroup, setExpandedHwGroup] = useState(null);

  const showToastMessage = useCallback((msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  // Hydrate coaching profile from CoachingContext
  const existingProfile = useMemo(
    () => (effectiveStudentId ? getCoachingProfileForStudent(effectiveStudentId) : null),
    [effectiveStudentId, getCoachingProfileForStudent]
  );

  // Kısa hedef özeti — tek kaynak: Hedef Merkezi (/goals)
  const goalOverview = useMemo(() => {
    const sid = String(effectiveStudentId || '');
    const sidUuid = String(toUUID(sid) || '');
    const visualGoals = (goalCenterGoals || []).filter((g) => {
      const gid = String(g?.studentId || '');
      if (!sid) return false;
      if (gid === sid) return true;
      if (sidUuid && gid === sidUuid) return true;
      return Boolean(sidUuid && gid && String(toUUID(gid) || '') === sidUuid);
    });

    const pctOf = (g) => {
      const current = Number(g?.effectiveCurrent ?? g?.current ?? 0);
      const target = Math.max(1, Number(g?.target) || 1);
      return Math.min(100, Math.max(0, (current / target) * 100));
    };
    const visualTotal = visualGoals.length;
    const visualDone = visualGoals.filter((g) => pctOf(g) >= 100).length;
    const visualAvg =
      visualTotal > 0
        ? Math.round(visualGoals.reduce((sum, g) => sum + pctOf(g), 0) / visualTotal)
        : 0;

    const profile = existingProfile || {};
    const dailyItems = parseDailyHabitList(
      profile.dailyGoals || profile.goals?.dailyGoals,
      []
    );
    const weeklyItems = parseWeeklyHabitList(profile.weeklyGoals, []);
    const monthlyItems = parseCheckableGoalList(profile.monthlyGoals, []);
    const counters = Array.isArray(profile.goals?.counterGoals) ? profile.goals.counterGoals : [];
    const counterDone = counters.filter(
      (c) => Number(c?.current || 0) >= Math.max(1, Number(c?.target) || 1)
    ).length;

    const todayKey = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'][new Date().getDay()] || 'Pzt';
    let dailyTodayTotal = 0;
    let dailyTodayDone = 0;
    dailyItems.forEach((item) => {
      const activeDays =
        Array.isArray(item.targetDays) && item.targetDays.length > 0
          ? item.targetDays
          : WEEK_DAYS;
      if (!activeDays.includes(todayKey)) return;
      dailyTodayTotal += 1;
      if (item.days?.[todayKey]) dailyTodayDone += 1;
    });

    return {
      visualTotal,
      visualDone,
      visualAvg,
      dailyCount: dailyItems.length,
      dailyTodayDone,
      dailyTodayTotal,
      weeklyCount: weeklyItems.length,
      monthlyCount: monthlyItems.length,
      monthlyDone: monthlyItems.filter((i) => i?.done).length,
      monthlyTotal: monthlyItems.length,
      routineTotal: dailyItems.length + weeklyItems.length + monthlyItems.length,
      counterCount: counters.length,
      counterDone,
      longTerm: {
        examGoalType: profile.examGoalType || profile.goals?.examGoalType || 'LGS 2026',
        targetSchool: profile.targetSchool || profile.goals?.targetSchool || '',
        targetScore: profile.targetScore || profile.goals?.targetScore || '',
        targetNet:
          profile.targetNet !== undefined && profile.targetNet !== null && profile.targetNet !== ''
            ? String(profile.targetNet)
            : profile.goals?.targetNet ?? '',
        gradeClass: profile.gradeClass || profile.goals?.gradeClass || '',
        gradeTerm: profile.gradeTerm || profile.goals?.gradeTerm || '',
      },
    };
  }, [goalCenterGoals, effectiveStudentId, existingProfile]);

  useEffect(() => {
    if (!existingProfile) {
      setPersonalInfo((prev) => ({
        ...DEFAULT_PERSONAL_INFO,
        ...prev,
        fullName: targetStudent?.name || prev.fullName || '',
        grade: targetStudent?.grade || prev.grade || '8. Sınıf',
      }));
      return;
    }

    const pi = existingProfile.personalInfo || {};
    setPersonalInfo({
      ...DEFAULT_PERSONAL_INFO,
      ...pi,
      fullName: pi.fullName || targetStudent?.name || '',
      grade: pi.grade || targetStudent?.grade || '8. Sınıf',
      studyChallenges: Array.isArray(pi.studyChallenges) ? pi.studyChallenges : [],
    });

    const today = getTurkeyToday();
    const currWeekKey = getCurrentWeekKey();
    const currMonthKey = getCurrentMonthKey();

    const rawGoals = existingProfile.goals || {};
    const resetChecklist = (list, type) =>
      (Array.isArray(list) ? list : []).map((item) => {
        const fakeGoal = { type, periodKey: item.periodKey, updatedAt: item.updatedAt };
        if (checkGoalPeriodExpired(fakeGoal, today, currWeekKey, currMonthKey)) {
          return { ...item, done: false, periodKey: createPeriodKey(type) };
        }
        return item;
      });

    const rawCounters = Array.isArray(rawGoals.counterGoals) ? rawGoals.counterGoals : [];
    const hydratedCounters = rawCounters.map((cg) => {
      if (checkGoalPeriodExpired(cg, today, currWeekKey, currMonthKey)) {
        return {
          ...cg,
          current: 0,
          periodKey: createPeriodKey(cg.type),
          updatedAt: today,
        };
      }
      return cg;
    });

    setGoals({
      ...DEFAULT_GOALS,
      ...rawGoals,
      daily: resetChecklist(rawGoals.daily, 'Günlük'),
      weekly: resetChecklist(rawGoals.weekly, 'Haftalık'),
      monthly: resetChecklist(rawGoals.monthly, 'Aylık'),
      custom: Array.isArray(rawGoals.custom) ? rawGoals.custom : [],
      counterGoals: hydratedCounters,
    });

    const { program } = processWeeklyProgramWeekChange(
      existingProfile.weeklyProgram,
      existingProfile.goals?.programWeekKey
    );
    setWeeklyProgram(program);
    setDailyLogs(Array.isArray(existingProfile.dailyLogs) ? existingProfile.dailyLogs : []);
    setTopicList(Array.isArray(existingProfile.topicList) ? existingProfile.topicList : []);
    setQuestionTrack(Array.isArray(existingProfile.questionTrack) ? existingProfile.questionTrack : []);
    setErrors(Array.isArray(existingProfile.errors) ? existingProfile.errors : []);
    setMotivation({
      ...DEFAULT_MOTIVATION,
      ...(existingProfile.motivation || {}),
    });
    setHabits(
      Array.isArray(existingProfile.habits)
        ? existingProfile.habits.map((h) => ({ ...h, days: normalizeHabitDays(h?.days) }))
        : []
    );
    setTopicPool(Array.isArray(existingProfile.topicPool) ? existingProfile.topicPool : []);
    if (existingProfile.schoolGrades && typeof existingProfile.schoolGrades === 'object') {
      setSchoolGrades(existingProfile.schoolGrades);
    }
    if (Array.isArray(existingProfile.customSubjects)) {
      setCustomSubjects(existingProfile.customSubjects);
    }
    if (existingProfile.personalInfo?.schoolLevel) {
      setSchoolLevel(existingProfile.personalInfo.schoolLevel);
    }
  }, [existingProfile, targetStudent]);

  // Analytics & mock exam aggregation
  const mockExams = useMemo(
    () => (effectiveStudentId ? getMockExamsForStudent(effectiveStudentId) : []),
    [effectiveStudentId, getMockExamsForStudent]
  );

  const analytics = useMemo(
    () =>
      computeStudentAnalyticsData({
        student: targetStudent,
        submissions,
        homeworks,
        mockExams,
        curriculumData,
        trackedBooks: books,
        bookTests,
      }),
    [targetStudent, submissions, homeworks, mockExams, curriculumData, books, bookTests]
  );

  const studentTests = useMemo(() => {
    const sidStr = String(effectiveStudentId || '');
    const sidUuid = String(toUUID(sidStr) || '');
    return (submissions || [])
      .filter((s) => {
        if (!s || s.isDeleted) return false;
        const subSid = String(s.studentId || s.userId || '');
        const subUuid = String(toUUID(subSid) || '');
        return (
          subSid === sidStr ||
          (sidUuid && subSid === sidUuid) ||
          (subUuid && (subUuid === sidStr || subUuid === sidUuid))
        );
      })
      .map((s) => {
        const c = Number(s.correctCount || 0);
        const w = Number(s.wrongCount || 0);
        const e = Number(s.emptyCount || 0);
        const total = c + w + e;
        const rate = total > 0 ? Math.round((c / total) * 100) : Number(s.score || 0);
        const net = Number((c - w / 3).toFixed(2));
        return {
          ...s,
          subject: s.subject || s.topic || 'Genel',
          correct: c,
          wrong: w,
          empty: e,
          total,
          rate,
          net,
          dateStr: formatDateTR(s.submittedAt || s.createdAt),
          isoDay: String(s.submittedAt || s.createdAt || '').slice(0, 10),
        };
      })
      .sort((a, b) => new Date(b.submittedAt || b.createdAt || 0) - new Date(a.submittedAt || a.createdAt || 0));
  }, [submissions, effectiveStudentId]);

  const totalSolvedQuestions = useMemo(() => {
    const hwQ = studentTests.reduce((sum, t) => sum + t.total, 0);
    const examQ = (mockExams || []).reduce(
      (sum, m) => sum + Number(m.totalCorrect || 0) + Number(m.totalWrong || 0) + Number(m.totalEmpty || 0),
      0
    );
    const logQ = dailyLogs.reduce((sum, l) => sum + Number(l.questions || 0), 0);
    return Math.max(analytics?.totalQuestions || 0, hwQ + examQ, logQ);
  }, [studentTests, mockExams, dailyLogs, analytics]);

  const successRate = useMemo(() => {
    if (analytics?.overallSuccess !== undefined) return Math.round(analytics.overallSuccess);
    const totalD = studentTests.reduce((s, t) => s + t.correct, 0);
    const totalQ = studentTests.reduce((s, t) => s + t.total, 0);
    return totalQ > 0 ? Math.round((totalD / totalQ) * 100) : 0;
  }, [analytics, studentTests]);

  const totalStudyHours = useMemo(
    () => Number(dailyLogs.reduce((sum, l) => sum + Number(l.durationHours || 0), 0).toFixed(1)),
    [dailyLogs]
  );

  const topicsCompleted = useMemo(
    () =>
      (topicPool || []).filter(
        (t) => t.status === 'Tamamlandı' || t.status === 'Öğrenildi'
      ).length,
    [topicPool]
  );

  const xpData = useMemo(() => {
    const score =
      totalSolvedQuestions * 2 +
      studentTests.length * 25 +
      (mockExams?.length || 0) * 60 +
      Math.round(totalStudyHours * 20) +
      topicsCompleted * 30;
    const level = Math.max(1, Math.floor(score / 250) + 1);
    const levelTitles = [
      'Çırak Kaşif',
      'Azimli Öğrenci',
      'Disiplinli Avcı',
      'Strateji Ustası',
      'Bilgi Şampiyonu',
      'Zirve Lideri',
      'Efsane Koçluk Yıldızı',
    ];
    const title = levelTitles[Math.min(levelTitles.length - 1, level - 1)];
    const xpInLevel = score % 250;
    const nextLevelPct = Math.round((xpInLevel / 250) * 100);
    return { score, level, title, xpInLevel, nextLevelPct };
  }, [totalSolvedQuestions, studentTests.length, mockExams, totalStudyHours, topicsCompleted]);

  // Persist coaching profile
  const persistProfile = useCallback(
    async (overrides = {}) => {
      if (!effectiveStudentId) return null;
      const payload = {
        studentId: effectiveStudentId,
        personalInfo: { ...(overrides.personalInfo || personalInfo), schoolLevel },
        goals: overrides.goals || goals,
        weeklyProgram: overrides.weeklyProgram || weeklyProgram,
        dailyLogs: overrides.dailyLogs || dailyLogs,
        topicList,
        questionTrack,
        errors,
        motivation: overrides.motivation || motivation,
        habits: overrides.habits || habits,
        topicPool: overrides.topicPool || topicPool,
        schoolGrades: overrides.schoolGrades || schoolGrades,
        customSubjects: overrides.customSubjects || customSubjects,
      };
      return saveCoachingProfile(payload);
    },
    [
      effectiveStudentId,
      personalInfo,
      schoolLevel,
      goals,
      weeklyProgram,
      dailyLogs,
      topicList,
      questionTrack,
      errors,
      motivation,
      habits,
      topicPool,
      schoolGrades,
      customSubjects,
      saveCoachingProfile,
    ]
  );

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      await persistProfile();
      setSaved(true);
      showToastMessage('Koçluk dosyan başarıyla kaydedildi! ✨');
      setTimeout(() => setSaved(false), 2400);
    } catch {
      showToastMessage('Kaydetme sırasında bir hata oluştu.', 'error');
    } finally {
      setIsSaving(false);
    }
  }, [persistProfile, showToastMessage]);

  const handleQuickWhatsAppParentShare = useCallback(() => {
    const reportText = formatParentWhatsAppReport({
      student: {
        name: personalInfo.fullName || studentName,
        grade: personalInfo.grade || goals.gradeClass,
      },
      stats: analytics || { subjects: [], strongTopics: [], weakTopics: [] },
      teacherNote: personalInfo.coachNotes || motivation.selfNote || '',
    });
    const res = shareViaWhatsApp(reportText, personalInfo.parentPhone || '');
    if (res?.copied) {
      showToastMessage('Veli raporu WhatsApp ve panoya hazırlandı!');
    } else {
      showToastMessage('WhatsApp veli paylaşım ekranı açıldı.');
    }
  }, [personalInfo, studentName, goals.gradeClass, analytics, motivation.selfNote, showToastMessage]);

  // Personal info handlers
  const updatePersonalInfo = useCallback((field, value) => {
    setPersonalInfo((prev) => ({ ...prev, [field]: value }));
  }, []);

  const toggleStudyChallenge = useCallback((challenge) => {
    setPersonalInfo((prev) => {
      const curr = Array.isArray(prev.studyChallenges) ? prev.studyChallenges : [];
      const next = curr.includes(challenge)
        ? curr.filter((c) => c !== challenge)
        : [...curr, challenge];
      return { ...prev, studyChallenges: next };
    });
  }, []);

  // Checklist & Counter goals handlers
  const handleAddGoalItem = useCallback(() => {
    const trimmed = newGoalText.trim();
    if (!trimmed) return;
    const key =
      newGoalType === 'Günlük'
        ? 'daily'
        : newGoalType === 'Haftalık'
        ? 'weekly'
        : newGoalType === 'Aylık'
        ? 'monthly'
        : 'custom';
    const nextItem = {
      id: `g_${Date.now()}`,
      text: trimmed,
      done: false,
      periodKey: createPeriodKey(newGoalType),
      updatedAt: getTurkeyToday(),
    };
    setGoals((prev) => ({
      ...prev,
      [key]: [nextItem, ...(prev[key] || [])],
    }));
    setNewGoalText('');
  }, [newGoalText, newGoalType]);

  const handleToggleGoalItem = useCallback((key, id) => {
    setGoals((prev) => ({
      ...prev,
      [key]: (prev[key] || []).map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    }));
  }, []);

  const handleDeleteGoalItem = useCallback((key, id) => {
    setGoals((prev) => ({
      ...prev,
      [key]: (prev[key] || []).filter((item) => item.id !== id),
    }));
  }, []);

  const handleAddCounterGoal = useCallback(() => {
    const targetNum = Math.max(1, Number(newCounterTarget) || 100);
    const title =
      newCounterTitle.trim() ||
      `${newCounterTypeLabel(newGoalType)} ${newCounterSubject} ${targetNum} ${newCounterUnit}`;
    const cg = {
      id: `cg_${Date.now()}`,
      title,
      type: newGoalType,
      subject: newCounterSubject,
      unit: newCounterUnit,
      target: targetNum,
      current: 0,
      periodKey: createPeriodKey(newGoalType),
      updatedAt: getTurkeyToday(),
    };
    setGoals((prev) => ({
      ...prev,
      counterGoals: [cg, ...(prev.counterGoals || [])],
    }));
    setNewCounterTitle('');
    showToastMessage('Yeni sayısal hedef panoya eklendi! 🎯');
  }, [newCounterTarget, newCounterTitle, newGoalType, newCounterSubject, newCounterUnit, showToastMessage]);

  const handleGroupProgressSubmit = useCallback(
    (unit, deltaAmount, targetPeriod = null, targetSubject = null) => {
      const delta = Number(deltaAmount || 0);
      if (delta <= 0) return;
      const today = getTurkeyToday();

      setGoals((prev) => {
        const list = prev.counterGoals || [];
        const cascadeOrder =
          targetPeriod === 'Günlük'
            ? ['Günlük', 'Haftalık', 'Aylık']
            : targetPeriod === 'Haftalık'
            ? ['Haftalık', 'Aylık']
            : targetPeriod
            ? [targetPeriod]
            : ['Günlük', 'Haftalık', 'Aylık', 'Özel'];

        const updated = list.map((cg) => {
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
            updatedAt: today,
          };
        });
        return { ...prev, counterGoals: updated };
      });
    },
    []
  );

  const handleResetSingleCounterGoal = useCallback((id) => {
    setGoals((prev) => ({
      ...prev,
      counterGoals: (prev.counterGoals || []).map((cg) =>
        cg.id === id ? { ...cg, current: 0, updatedAt: getTurkeyToday() } : cg
      ),
    }));
  }, []);

  const handleDeleteCounterGoal = useCallback((id) => {
    setGoals((prev) => ({
      ...prev,
      counterGoals: (prev.counterGoals || []).filter((cg) => cg.id !== id),
    }));
  }, []);

  // Habits handlers
  const handleAddHabit = useCallback(() => {
    const name = newHabitName.trim();
    if (!name) return;
    const habit = {
      id: `hb_${Date.now()}`,
      name,
      emoji: newHabitEmoji || '📚',
      days: [false, false, false, false, false, false, false],
      history: {},
    };
    setHabits((prev) => [habit, ...prev]);
    setNewHabitName('');
  }, [newHabitName, newHabitEmoji]);

  const handleToggleHabitDay = useCallback((habitId, dayIdx) => {
    const weekDates = getCurrentWeekDates();
    const dateKey = weekDates[dayIdx];
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const nextDays = [...normalizeHabitDays(h?.days)];
        const nextVal = !nextDays[dayIdx];
        nextDays[dayIdx] = nextVal;
        const nextHistory = { ...(h.history || {}) };
        if (dateKey) nextHistory[dateKey] = nextVal;
        const updatedHabit = { ...h, days: nextDays, history: nextHistory };
        if (selectedMonthlyHabit?.id === habitId) {
          setSelectedMonthlyHabit(updatedHabit);
        }
        return updatedHabit;
      })
    );
  }, [selectedMonthlyHabit]);

  const handleToggleHabitHistoryDate = useCallback((habitId, dateStr) => {
    const weekDates = getCurrentWeekDates();
    const weekIdx = weekDates.indexOf(dateStr);
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const nextHistory = { ...(h.history || {}) };
        const nextVal = !nextHistory[dateStr];
        nextHistory[dateStr] = nextVal;
        const nextDays = [...normalizeHabitDays(h?.days)];
        if (weekIdx >= 0) nextDays[weekIdx] = nextVal;
        const updatedHabit = { ...h, days: nextDays, history: nextHistory };
        setSelectedMonthlyHabit(updatedHabit);
        return updatedHabit;
      })
    );
  }, []);

  const handleDeleteHabit = useCallback((habitId) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    if (selectedMonthlyHabit?.id === habitId) {
      setSelectedMonthlyHabit(null);
    }
  }, [selectedMonthlyHabit]);

  // Daily study logs handlers
  const handleAddDailyLog = useCallback(
    (e) => {
      if (e?.preventDefault) e.preventDefault();
      const hours = Number(newLog.durationHours || 0);
      const qCount = Number(newLog.questions || 0);
      const entry = {
        id: `dl_${Date.now()}`,
        ...newLog,
        durationHours: hours,
        questions: qCount,
      };
      setDailyLogs((prev) => [entry, ...prev]);
      if (qCount > 0) {
        handleGroupProgressSubmit('Soru', qCount, 'Günlük', newLog.subject);
      }
      if (hours > 0) {
        handleGroupProgressSubmit('Saat', hours, 'Günlük', newLog.subject);
      }
      showToastMessage('Çalışma kaydın ve sayaçların güncellendi! ⏱️');
    },
    [newLog, handleGroupProgressSubmit, showToastMessage]
  );

  const handleDeleteDailyLog = useCallback((id) => {
    setDailyLogs((prev) => prev.filter((l) => l.id !== id));
  }, []);

  // School grades handlers
  const schoolSubjectsList = useMemo(() => {
    const base = SCHOOL_LEVEL_TEMPLATES[schoolLevel] || SCHOOL_LEVEL_TEMPLATES.ortaokul;
    return [...base, ...customSubjects.filter((c) => !base.includes(c))];
  }, [schoolLevel, customSubjects]);

  const handleSwitchSchoolLevel = useCallback((lvl) => {
    setSchoolLevel(lvl);
  }, []);

  const handleGradeChange = useCallback((subject, termKey, rawVal) => {
    const clean = rawVal === '' ? '' : Math.max(0, Math.min(100, Number(rawVal)));
    setSchoolGrades((prev) => ({
      ...prev,
      [subject]: {
        ...(prev[subject] || {}),
        [termKey]: Number.isNaN(clean) ? '' : clean,
      },
    }));
  }, []);

  const handleAddCustomSubject = useCallback(() => {
    const name = newCustomSubjectName.trim();
    if (!name) return;
    if (!schoolSubjectsList.includes(name)) {
      setCustomSubjects((prev) => [...prev, name]);
    }
    setNewCustomSubjectName('');
  }, [newCustomSubjectName, schoolSubjectsList]);

  const handleDeleteCustomSubject = useCallback((subj) => {
    setCustomSubjects((prev) => prev.filter((s) => s !== subj));
  }, []);

  // Manual Mock Exam handlers
  const updateManualMockSubject = useCallback((subjName, field, val) => {
    const numVal = val === '' ? '' : Math.max(0, Number(val) || 0);
    setManualMock((prev) => ({
      ...prev,
      subjects: {
        ...(prev.subjects || {}),
        [subjName]: {
          ...(prev.subjects?.[subjName] || { d: '', y: '', b: '' }),
          [field]: numVal,
        },
      },
    }));
  }, []);

  const handleSaveManualMock = useCallback(
    async (e) => {
      if (e?.preventDefault) e.preventDefault();
      if (!manualMock.title.trim()) {
        showToastMessage('Lütfen deneme sınavı adını yazınız.', 'error');
        return;
      }
      const subjectStats = [];
      let totalCorrect = 0;
      let totalWrong = 0;
      let totalEmpty = 0;

      Object.entries(manualMock.subjects || {}).forEach(([subject, counts]) => {
        const d = Number(counts?.d || 0);
        const y = Number(counts?.y || 0);
        const b = Number(counts?.b || 0);
        if (d + y + b > 0) {
          const net = Number((d - y / 3).toFixed(2));
          totalCorrect += d;
          totalWrong += y;
          totalEmpty += b;
          subjectStats.push({ subject, correct: d, wrong: y, empty: b, net });
        }
      });

      const totalNet = Number((totalCorrect - totalWrong / 3).toFixed(2));
      await addMockExam({
        studentId: effectiveStudentId,
        studentName,
        title: manualMock.title.trim(),
        examType: manualMock.examType || 'LGS Denemesi',
        examDate: manualMock.examDate || getTurkeyToday(),
        subjectStats,
        totalCorrect,
        totalWrong,
        totalEmpty,
        totalNet,
        source: 'manual',
        createdBy: isTeacherViewing ? 'teacher' : 'student',
      });

      setShowMockModal(false);
      setManualMock({
        title: '',
        examType: 'LGS Denemesi',
        examDate: getTurkeyToday(),
        subjects: {},
      });
      showToastMessage('Deneme sonucu başarıyla eklendi! 📊');
    },
    [manualMock, effectiveStudentId, studentName, isTeacherViewing, addMockExam, showToastMessage]
  );

  const handleDeleteMock = useCallback(
    async (examId) => {
      await deleteMockExam(examId);
      showToastMessage('Deneme kaydı silindi.');
    },
    [deleteMockExam, showToastMessage]
  );

  // Quotes & Daily Quest
  const filteredQuotes = useMemo(() => {
    if (selectedQuoteCategory === 'Tümü') return MOTIVATION_QUOTES;
    return MOTIVATION_QUOTES.filter((q) => q.category === selectedQuoteCategory);
  }, [selectedQuoteCategory]);

  const toggleDailyQuest = useCallback(() => {
    setDailyQuestDone((prev) => {
      const next = !prev;
      try {
        const todayKey = `coaching_daily_quest_${effectiveStudentId || 'anon'}_${getTurkeyToday()}`;
        localStorage.setItem(todayKey, String(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  }, [effectiveStudentId]);

  // Habits summary stats
  const habitSummary = useMemo(() => {
    let longestStreak = 0;
    let totalChecks = 0;
    let fullWeekCount = 0;
    habits.forEach((h) => {
      const daysArr = normalizeHabitDays(h?.days);
      const s = computeHabitStreak({ ...h, days: daysArr });
      if (s > longestStreak) longestStreak = s;
      const daysDone = daysArr.filter(Boolean).length;
      totalChecks += daysDone;
      if (daysDone === 7) fullWeekCount += 1;
    });
    return { longestStreak, totalChecks, fullWeekCount };
  }, [habits]);

  return {
    isDark,
    effectiveStudentId,
    targetStudent,
    studentName,
    isTeacherViewing,
    isCoached,
    activeTab,
    setActiveTab,
    saved,
    isSaving,
    toast,
    showReportModal,
    setShowReportModal,
    showMockModal,
    setShowMockModal,
    selectedMonthlyHabit,
    setSelectedMonthlyHabit,
    isEditingLongTermGoal,
    setIsEditingLongTermGoal,
    personalInfo,
    updatePersonalInfo,
    toggleStudyChallenge,
    goalOverview,
    goals,
    setGoals,
    weeklyProgram,
    setWeeklyProgram,
    dailyLogs,
    motivation,
    setMotivation,
    habits,
    habitSummary,
    topicPool,
    setTopicPool,
    schoolLevel,
    handleSwitchSchoolLevel,
    schoolGrades,
    handleGradeChange,
    customSubjects,
    schoolSubjectsList,
    newCustomSubjectName,
    setNewCustomSubjectName,
    handleAddCustomSubject,
    handleDeleteCustomSubject,
    newGoalText,
    setNewGoalText,
    newGoalType,
    setNewGoalType,
    addKind,
    setAddKind,
    newCounterTitle,
    setNewCounterTitle,
    newCounterTarget,
    setNewCounterTarget,
    newCounterUnit,
    setNewCounterUnit,
    newCounterSubject,
    setNewCounterSubject,
    groupDeltaInputs,
    setGroupDeltaInputs,
    handleAddGoalItem,
    handleToggleGoalItem,
    handleDeleteGoalItem,
    handleAddCounterGoal,
    handleGroupProgressSubmit,
    handleResetSingleCounterGoal,
    handleDeleteCounterGoal,
    newHabitName,
    setNewHabitName,
    newHabitEmoji,
    setNewHabitEmoji,
    handleAddHabit,
    handleToggleHabitDay,
    handleToggleHabitHistoryDate,
    handleDeleteHabit,
    newLog,
    setNewLog,
    handleAddDailyLog,
    handleDeleteDailyLog,
    mockExams,
    analytics,
    studentTests,
    totalSolvedQuestions,
    successRate,
    totalStudyHours,
    topicsCompleted,
    xpData,
    chartMetric,
    setChartMetric,
    expandedExamId,
    setExpandedExamId,
    manualMock,
    setManualMock,
    updateManualMockSubject,
    handleSaveManualMock,
    handleDeleteMock,
    hwGroupByMode,
    setHwGroupByMode,
    hwSearchQuery,
    setHwSearchQuery,
    hwSubjectFilter,
    setHwSubjectFilter,
    hwDateFilter,
    setHwDateFilter,
    expandedHwGroup,
    setExpandedHwGroup,
    selectedQuoteCategory,
    setSelectedQuoteCategory,
    quoteIdx,
    setQuoteIdx,
    filteredQuotes,
    dailyQuestDone,
    toggleDailyQuest,
    handleSave,
    handleQuickWhatsAppParentShare,
  };
}

function newCounterTypeLabel(type) {
  return type === 'Günlük' ? 'Günlük' : type === 'Haftalık' ? 'Haftalık' : type === 'Aylık' ? 'Aylık' : 'Özel';
}
