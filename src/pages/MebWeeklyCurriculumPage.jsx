import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Clock,
  Layers,
  Search,
  Sparkles,
  CalendarPlus,
  Table2,
  LayoutGrid,
  Users,
  GraduationCap,
  Coffee
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useQuestionBank } from '../context/QuestionBankContext';
import { useTrackedBooks, getDeletedBookIds } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { useCoaching } from '../context/CoachingContext';
import { toUUID } from '../services/supabaseService';
import {
  buildAndScheduleStudyPlanTasks,
  buildActivePracticePool,
  detectStudentGradeLevel,
  resolveTestsInPool,
  isExactSubtopicMatch,
  isSubmissionInPracticePool,
  canonicalSubjectKey,
  normalizeTr,
  cleanTestId,
  filterActiveStudentSubmissions,
  buildSolvedSubmissionMap,
  resolveSubmissionSourceFromPool,
  summarizeSubmissionsList,
  getSuccessMeta
} from '../utils/dersligPoolHelpers';
import { DERSLIG_5_OVERVIEW_URL, DERSLIG_5_SUBJECTS } from '../data/derslig5Curriculum';
import {
  DERSLIG_6_OVERVIEW_URL,
  MEB_6_WEEKLY_HOURS,
  buildGrade6SubjectsFromDb
} from '../data/derslig6Curriculum';
import {
  MEB_5_WEEKLY_HOURS,
  MEB_2026_2027_CALENDAR_META,
  getMebWeeklyScheduleForSubjects,
  findActiveMebWeek
} from '../data/meb5WeeklyPlan';
import { PageShell, PageHeader, StatCard, EmptyState } from '../components/v2';
import { showToast } from '../components/ui/Toast';
import AddToStudyPlanModal from '../components/derslig/AddToStudyPlanModal';

function computeNextMilestone(todayYMD) {
  const milestones = [
    { start: MEB_2026_2027_CALENDAR_META.term1BreakStart, label: '1. Ara Tatil', dateText: '16–20 Kas 2026' },
    { start: MEB_2026_2027_CALENDAR_META.semesterBreakStart, label: 'Yarıyıl Tatili', dateText: '25 Oca – 5 Şub 2027' },
    { start: MEB_2026_2027_CALENDAR_META.term2BreakStart, label: '2. Ara Tatil', dateText: '8–12 Mar 2027' },
    { start: MEB_2026_2027_CALENDAR_META.academicEnd, label: 'Dönem Kapanışı', dateText: '25 Haz 2027' }
  ];
  return milestones.find((m) => todayYMD <= m.start) || milestones[milestones.length - 1];
}

function getTargetDateFromSelectedWeek(weekRow) {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const todayYMD = `${y}-${m}-${day}`;
  if (weekRow && !weekRow.isBreak && todayYMD >= weekRow.startYMD && todayYMD <= weekRow.endYMD) {
    return todayYMD;
  }
  return weekRow?.startYMD || todayYMD;
}

export default function MebWeeklyCurriculumPage({
  embedded = false,
  externalGrade = null,
  externalStudentId = null,
  externalTopicStatusMap = null,
  onExternalToggleTopicStatus = null,
  onOpenTopicStudy = null,
  onOpenTopicPractice = null
} = {}) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const { data: curData } = useCurriculum();
  const { questions: allQuestions = [] } = useQuestionBank();
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation();
  const {
    coachingProfile,
    coachingProfiles = [],
    getCoachingProfileForStudent,
    saveCoachingProfile,
    refreshCoaching
  } = useCoaching();

  const [viewMode, setViewMode] = useState('weekly'); // 'weekly' | 'annual'
  const [termFilter, setTermFilter] = useState('all'); // 'all' | '1' | '2'
  const [progressFilter, setProgressFilter] = useState('all'); // 'all' | 'pending' | 'done'
  const [subjectFilter, setSubjectFilter] = useState('all'); // 'all' | subjectId
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedUnitsMap, setExpandedUnitsMap] = useState({});
  const [planModalTarget, setPlanModalTarget] = useState(null);

  const isStudentRole = currentUser?.role === 'student';
  const studentMembers = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);
  const [selectedStudentId, setSelectedStudentId] = useState(() => {
    try {
      return localStorage.getItem('etest_selected_student_id') || '';
    } catch {
      return '';
    }
  });

  const activeStudent = useMemo(() => {
    if (isStudentRole && currentUser) return currentUser;
    const effectiveId = externalStudentId || selectedStudentId;
    if (effectiveId) {
      const found = studentMembers.find((s) => String(s.id) === String(effectiveId));
      if (found) return found;
    }
    const grade5Student = studentMembers.find((s) => String(s.grade || s.className || '').includes('5'));
    return grade5Student || studentMembers[0] || null;
  }, [isStudentRole, currentUser, studentMembers, externalStudentId, selectedStudentId]);

  const targetStudentId = externalStudentId || activeStudent?.id || '';
  const autoGrade = useMemo(
    () => detectStudentGradeLevel(activeStudent, curData?.grades),
    [activeStudent, curData?.grades]
  );
  const [manualGrade, setManualGrade] = useState(null);
  React.useEffect(() => {
    setManualGrade(null);
  }, [targetStudentId]);
  const activeGrade = isStudentRole ? autoGrade : externalGrade || manualGrade || autoGrade;

  const gradeSubjects = useMemo(
    () => (activeGrade === 6 ? buildGrade6SubjectsFromDb(curData) : DERSLIG_5_SUBJECTS),
    [activeGrade, curData]
  );
  const activeWeeklyHours = activeGrade === 6 ? MEB_6_WEEKLY_HOURS : MEB_5_WEEKLY_HOURS;
  const activeOverviewUrl = activeGrade === 6 ? DERSLIG_6_OVERVIEW_URL : DERSLIG_5_OVERVIEW_URL;

  const schedule = useMemo(
    () => getMebWeeklyScheduleForSubjects(gradeSubjects, activeWeeklyHours),
    [gradeSubjects, activeWeeklyHours]
  );
  const activeWeekRow = useMemo(() => findActiveMebWeek(schedule.rows, new Date()), [schedule]);
  const [selectedWeekId, setSelectedWeekId] = useState(() => activeWeekRow?.id || schedule.rows[0]?.id);

  const curriculumCounts = useMemo(() => {
    let unitCnt = 0;
    let topicCnt = 0;
    gradeSubjects.forEach((s) => {
      (s.themes || []).forEach((th) => {
        (th.units || []).forEach((u) => {
          unitCnt += 1;
          topicCnt += (u.topics || []).length;
        });
      });
    });
    return { unitCnt, topicCnt };
  }, [gradeSubjects]);

  // Load & allow toggling target student's Derslig topic study progress (shared localStorage key)
  const [internalTopicStatusMap, setInternalTopicStatusMap] = useState(() => {
    if (!targetStudentId) return {};
    try {
      const saved = localStorage.getItem(`etest_derslig5_progress_${targetStudentId}`);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  React.useEffect(() => {
    if (externalTopicStatusMap) return;
    if (!targetStudentId) {
      setInternalTopicStatusMap({});
      return;
    }
    try {
      const saved = localStorage.getItem(`etest_derslig5_progress_${targetStudentId}`);
      setInternalTopicStatusMap(saved ? JSON.parse(saved) : {});
    } catch {
      setInternalTopicStatusMap({});
    }
  }, [targetStudentId, externalTopicStatusMap]);

  const topicStatusMap = externalTopicStatusMap || internalTopicStatusMap;

  const toggleTopicStudied = useCallback(
    (topicKey) => {
      if (!topicKey || !targetStudentId) return;
      if (onExternalToggleTopicStatus) {
        onExternalToggleTopicStatus(topicKey);
        return;
      }
      setInternalTopicStatusMap((prev) => {
        const next = { ...prev };
        if (next[topicKey] === 'studied') delete next[topicKey];
        else next[topicKey] = 'studied';
        try {
          localStorage.setItem(`etest_derslig5_progress_${targetStudentId}`, JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [targetStudentId, onExternalToggleTopicStatus]
  );

  const curMaps = useMemo(() => {
    const grades = new Map();
    const subjects = new Map();
    const units = new Map();
    const topics = new Map();
    (curData?.grades || []).forEach((g) => grades.set(String(g.id), g));
    (curData?.subjects || []).forEach((s) => subjects.set(String(s.id), s));
    (curData?.units || []).forEach((u) => units.set(String(u.id), u));
    (curData?.topics || []).forEach((t) => topics.set(String(t.id), t));
    return { grades, subjects, units, topics };
  }, [curData]);

  const {
    allPracticePool,
    practicePoolById,
    booksById,
    activeBookSourceIds,
    deletedBookKeys
  } = useMemo(
    () =>
      buildActivePracticePool({
        allQuestions,
        curMaps,
        books,
        bookTests,
        studentId: targetStudentId,
        deletedBookIds: getDeletedBookIds ? getDeletedBookIds() : new Set(),
        targetGrade: activeGrade
      }),
    [allQuestions, curMaps, books, bookTests, targetStudentId, activeGrade]
  );

  const studentSubmissions = useMemo(
    () =>
      filterActiveStudentSubmissions({
        submissions,
        studentId: targetStudentId,
        practicePoolById,
        booksById,
        activeBookSourceIds,
        deletedBookKeys,
        targetGrade: activeGrade
      }),
    [submissions, targetStudentId, practicePoolById, booksById, activeBookSourceIds, deletedBookKeys, activeGrade]
  );

  const solvedMap = useMemo(() => buildSolvedSubmissionMap(studentSubmissions), [studentSubmissions]);

  const getSolvedForTest = useCallback(
    (testId) => {
      if (!testId) return null;
      const raw = String(testId);
      const clean = cleanTestId(raw);
      return solvedMap.get(raw) || solvedMap.get(clean) || solvedMap.get(toUUID(clean || raw)) || null;
    },
    [solvedMap]
  );

  const resolveSubmissionSource = useCallback(
    (sub) => resolveSubmissionSourceFromPool(sub, practicePoolById, booksById),
    [practicePoolById, booksById]
  );

  const directSubsBySubject = useMemo(() => {
    const grouped = new Map();
    studentSubmissions.forEach((sub) => {
      if (sub.isExam || sub.isPhysicalExam) return;
      if (isSubmissionInPracticePool(sub, practicePoolById)) return;
      const subjRaw = sub.subjectName || sub.subject || '';
      const sk = canonicalSubjectKey(subjRaw || sub.testTitle || sub.fullTitle || sub.title || '');
      if (!sk) return;
      if (!grouped.has(sk)) grouped.set(sk, []);
      grouped.get(sk).push(sub);
    });
    return grouped;
  }, [studentSubmissions, practicePoolById]);

  const resolveTopicAndUnitProgress = useCallback(
    (subjId, unitName, topicName, topicKey) => {
      const studyStatus = topicKey ? topicStatusMap[topicKey] || 'pending' : 'pending';
      const matches = resolveTestsInPool(allPracticePool, subjId, unitName, topicName);

      const exactSubs = [];
      (matches.exactTests || []).forEach((t) => {
        const sub = getSolvedForTest(t.id);
        if (sub) exactSubs.push(sub);
      });

      const subjSubs = directSubsBySubject.get(subjId) || [];
      if (topicName && subjSubs.length > 0) {
        subjSubs.forEach((sub) => {
          const candText = sub.topicName || sub.topic || sub.testName || sub.title || '';
          if (isExactSubtopicMatch(topicName, unitName, candText)) {
            exactSubs.push(sub);
          }
        });
      }

      const unitSubs = [];
      (matches.unitTests || []).forEach((t) => {
        const sub = getSolvedForTest(t.id);
        if (sub) unitSubs.push(sub);
      });

      return {
        studyStatus,
        readyCount: matches.exactTests.length + matches.unitTests.length,
        topicMetrics: summarizeSubmissionsList(exactSubs, resolveSubmissionSource),
        unitMetrics: summarizeSubmissionsList(unitSubs, resolveSubmissionSource)
      };
    },
    [topicStatusMap, allPracticePool, getSolvedForTest, directSubsBySubject, resolveSubmissionSource]
  );

  const availableSourcesBySubject = useMemo(() => {
    const map = new Map();
    allPracticePool.forEach((it) => {
      if (!it.subjectKey || !it.sourceId) return;
      if (!map.has(it.subjectKey)) map.set(it.subjectKey, new Map());
      const subMap = map.get(it.subjectKey);
      const prev = subMap.get(it.sourceId) || {
        sourceId: it.sourceId,
        sourceName: it.sourceName,
        publisher: it.publisher || '',
        testCount: 0,
        subjectKeys: new Set([it.subjectKey])
      };
      prev.testCount += 1;
      subMap.set(it.sourceId, prev);
    });
    return map;
  }, [allPracticePool]);

  const selectedWeekIdx = useMemo(() => {
    const idx = schedule.rows.findIndex((r) => r.id === selectedWeekId);
    return idx >= 0 ? idx : 0;
  }, [schedule.rows, selectedWeekId]);

  const selectedWeek = schedule.rows[selectedWeekIdx] || schedule.rows[0];

  const todayYMD = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }, []);

  const nextMilestone = useMemo(() => computeNextMilestone(todayYMD), [todayYMD]);

  const toggleUnitExpand = (key) => {
    setExpandedUnitsMap((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleOpenPlanModalForTopic = (subj, weekAssign, topicName, enrichedEntries = null) => {
    if (!targetStudentId) {
      showToast('Plan eklemek için önce öğrenci listesinde en az 1 öğrenci olmalı.', 'error');
      return;
    }
    const isWholeWeekUnit = !topicName && Array.isArray(enrichedEntries) && enrichedEntries.length > 0;
    const unitObj = {
      id: weekAssign.unitId,
      name: weekAssign.unitName,
      url: weekAssign.unitUrl,
      hours: weekAssign.unitHours,
      topics: weekAssign.allUnitTopics,
      ...(isWholeWeekUnit
        ? {
            enrichedTopics: enrichedEntries.map((e, i) => ({
              topicKey: e.key || `${weekAssign.unitId}__w_${i}`,
              topicName: e.name,
              status: e.prog?.studyStatus || 'pending'
            }))
          }
        : {})
    };
    const themeObj = { id: weekAssign.themeId, name: weekAssign.themeName };
    const allMatches = resolveTestsInPool(allPracticePool, subj.id, unitObj.name, topicName || '');

    setPlanModalTarget({
      subject: subj,
      theme: themeObj,
      unit: unitObj,
      topicName: topicName || '',
      topicKey: topicName ? `${weekAssign.unitId}__${topicName}` : null,
      allMatches,
      suggestedYMD: isWholeWeekUnit && !selectedWeek?.isBreak
        ? selectedWeek?.startYMD || getTargetDateFromSelectedWeek(selectedWeek)
        : getTargetDateFromSelectedWeek(selectedWeek),
      ...(isWholeWeekUnit && !selectedWeek?.isBreak && selectedWeek?.endYMD
        ? { suggestedEndYMD: selectedWeek.endYMD }
        : {})
    });
  };

  const handleConfirmAddToStudyPlan = async ({
    target,
    startYMD,
    endYMD,
    selectedYMD,
    selectedTopics = [],
    includeStudyTask,
    selectedTests = [],
    manualSources = [],
    manualGoalQuestions = 20
  }) => {
    if (!saveCoachingProfile || !targetStudentId) {
      showToast('Öğrenci çalışma profili bulunamadı.', 'error');
      return;
    }

    const sidStr = String(targetStudentId);
    const sidUuid = String(toUUID(sidStr) || '');
    const existingProfile =
      (coachingProfile &&
        (String(coachingProfile.studentId || coachingProfile.userId || '') === sidStr ||
          (sidUuid && toUUID(coachingProfile.studentId || coachingProfile.userId) === sidUuid))
        ? coachingProfile
        : null) ||
      (coachingProfiles || []).find((p) => {
        if (!p) return false;
        const pSid = String(p.studentId || p.userId || p.id || '');
        return pSid === sidStr || (sidUuid && (pSid === sidUuid || toUUID(pSid) === sidUuid));
      }) ||
      getCoachingProfileForStudent?.(targetStudentId) || { studentId: targetStudentId, weeklyProgram: [], topicPool: [] };

    const effectiveStart = startYMD || selectedYMD;
    const effectiveEnd = endYMD || effectiveStart;
    const { updatedWeekly, createdCount } = buildAndScheduleStudyPlanTasks({
      target,
      startYMD: effectiveStart,
      endYMD: effectiveEnd,
      selectedTopics,
      includeStudyTask,
      selectedTests,
      manualSources,
      manualGoalQuestions,
      existingWeeklyProgram: existingProfile?.weeklyProgram,
      idPrefix: 'meb',
      sourceTag: `MEB ${activeGrade}. Sınıf Haftalık Plan`
    });

    await saveCoachingProfile({
      ...existingProfile,
      studentId: targetStudentId,
      weeklyProgram: updatedWeekly
    });
    refreshCoaching?.(true);

    const rangeDesc = effectiveEnd && effectiveEnd !== effectiveStart
      ? `${effectiveStart} → ${effectiveEnd}`
      : effectiveStart;
    showToast(
      `${activeStudent?.name ? `${activeStudent.name} için ` : ''}${createdCount} MEB görevi (${rangeDesc}) Çalışma Planına eklendi!`,
      'success'
    );
  };

  const searchNorm = normalizeTr(searchQuery);

  const visibleTableSubjects = useMemo(
    () =>
      subjectFilter === 'all'
        ? gradeSubjects
        : gradeSubjects.filter((s) => s.id === subjectFilter),
    [subjectFilter, gradeSubjects]
  );

  const filteredAnnualRows = useMemo(() => {
    return schedule.rows.filter((row) => {
      if (termFilter !== 'all' && String(row.term) !== String(termFilter)) return false;

      if (progressFilter !== 'all') {
        if (row.isBreak) return false;
        const hasAnyDone = visibleTableSubjects.some((subj) => {
          const assign = row.subjects[subj.id];
          if (!assign) return false;
          const entries = assign.topicEntriesThisWeek || assign.topicsThisWeek.map((name) => ({ name, key: null }));
          return entries.some((e) => {
            const p = resolveTopicAndUnitProgress(subj.id, assign.unitName, e.name, e.key);
            return p.studyStatus === 'studied' || p.topicMetrics.solvedCount > 0;
          });
        });
        if (progressFilter === 'done' && !hasAnyDone) return false;
        if (progressFilter === 'pending' && hasAnyDone) return false;
      }

      if (!searchNorm) return true;
      if (row.isBreak) {
        return normalizeTr(`${row.breakTitle} ${row.dateRangeLabel}`).includes(searchNorm);
      }
      return visibleTableSubjects.some((subj) => {
        const assign = row.subjects[subj.id];
        if (!assign) return false;
        const blob = normalizeTr(
          `${row.weekNo} hafta ${row.dateRangeLabel} ${subj.name} ${assign.themeName} ${assign.unitName} ${assign.topicsThisWeek.join(' ')}`
        );
        return blob.includes(searchNorm);
      });
    });
  }, [schedule.rows, termFilter, progressFilter, searchNorm, visibleTableSubjects, resolveTopicAndUnitProgress]);

  const backTarget = isStudentRole ? '/student-v2' : currentUser?.role === 'admin' ? '/admin' : '/teacher';
  const backLabel = isStudentRole ? 'Ana Sayfa' : currentUser?.role === 'admin' ? 'Admin Paneli' : 'Öğretmen Paneli';

  const innerContent = (
    <>
      <div className={embedded ? 'flex flex-col gap-5' : 'flex flex-col gap-5 pb-12'}>
        {!embedded && (
          <>
            <PageHeader
              title={`MEB 2026–2027 · ${activeGrade}. Sınıf Haftalık Müfredat Rehberi`}
              subtitle={
                activeGrade === 6
                  ? 'Veritabanı 6. Sınıf Müfredatı • 37 Eğitim Haftası, resmi ders saatleri ve ünite/konu dağılımı'
                  : 'Türkiye Yüzyılı Maarif Modeli • 37 Eğitim Haftası, resmi ders saatleri ve Derslig alt başlık dağılımı'
              }
              icon={CalendarDays}
              iconGradient="from-indigo-500 via-violet-500 to-emerald-500"
              backTo={backTarget}
              backLabel={backLabel}
              actions={
                <div className="flex flex-wrap items-center gap-2">
                  {isStudentRole && (
                    <button
                      type="button"
                      onClick={() => navigate('/my-program')}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3.5 py-2 text-xs font-extrabold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <CalendarPlus size={14} /> Çalışma Planım
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => navigate('/student/derslig')}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
                  >
                    <GraduationCap size={14} /> Derslig {activeGrade}. Sınıf Stüdyosu
                  </button>
                  <a
                    href={activeOverviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2 text-xs font-extrabold text-[var(--color-text)] hover:border-indigo-400"
                  >
                    <ExternalLink size={14} /> Derslig.com ↗
                  </a>
                </div>
              }
            />

            {/* Grade Level Switcher + Teacher Student Selector Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 px-4 py-2.5 shadow-xs">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-[var(--color-text-muted)] shrink-0">Sınıf Düzeyi:</span>
                {isStudentRole ? (
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1 text-xs font-black text-white shadow-xs">
                    🎓 {activeGrade}. Sınıf Müfredatı
                  </span>
                ) : (
                  <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-0.5 rounded-xl">
                    {[5, 6].map((gNum) => (
                      <button
                        key={gNum}
                        type="button"
                        onClick={() => setManualGrade(gNum)}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                          activeGrade === gNum
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                      >
                        {gNum}. Sınıf
                      </button>
                    ))}
                  </div>
                )}
                {activeGrade === 6 && (
                  <span className="hidden sm:inline-block rounded-md bg-emerald-500/12 px-2 py-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-300">
                    Veritabanı Müfredatı Aktif
                  </span>
                )}
              </div>

              {!isStudentRole && studentMembers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1 justify-end">
                  <Users size={15} className="text-indigo-500 shrink-0" />
                  <span className="text-xs font-extrabold text-[var(--color-text-muted)] shrink-0">
                    Hedef Öğrenci:
                  </span>
                  <select
                    value={targetStudentId}
                    onChange={(e) => {
                      setSelectedStudentId(e.target.value);
                      try {
                        localStorage.setItem('etest_selected_student_id', e.target.value);
                      } catch {}
                    }}
                    className="min-w-[160px] max-w-xs flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                  >
                    {studentMembers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {s.className ? `(${s.className})` : ''}
                      </option>
                    ))}
                  </select>
                  {targetStudentId && (
                    <button
                      type="button"
                      onClick={() => navigate(`/my-program?studentId=${targetStudentId}`)}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 py-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20"
                    >
                      <CalendarPlus size={13} /> Öğrenci Çalışma Planını Gör
                    </button>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* 4 KPI StatCards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatCard
            label="Bugünkü MEB Haftası"
            value={
              activeWeekRow?.isBreak
                ? activeWeekRow.breakTitle
                : `${activeWeekRow?.weekNo || 1}. Hafta`
            }
            subtext={`${activeWeekRow?.dateRangeLabel || ''} · ${activeWeekRow?.term || 1}. Dönem`}
            icon={<Calendar size={18} />}
            tone="indigo"
          />
          <StatCard
            label={`${activeGrade}. Sınıf Temel Dersler`}
            value={`${gradeSubjects.length} Ders`}
            subtext={`Haftada toplam ${schedule.weeklyHoursTotal} ders saati`}
            icon={<Clock size={18} />}
            tone="sky"
          />
          <StatCard
            label="Yıllık Maarif Planı"
            value={`${schedule.totalInstructionalWeeks} Hafta`}
            subtext={`${curriculumCounts.unitCnt} Bölüm • ${curriculumCounts.topicCnt} Alt Başlık`}
            icon={<Layers size={18} />}
            tone="emerald"
          />
          <StatCard
            label={`Yaklaşan: ${nextMilestone.label}`}
            value={nextMilestone.dateText}
            subtext="MEB 2026–2027 Çalışma Takvimi"
            icon={<Sparkles size={18} />}
            tone="rose"
          />
        </div>

        {/* Main Toolbar: View Switcher + Week / Filter Controls */}
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4 flex flex-col gap-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* View Mode Toggle */}
            <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('weekly')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  viewMode === 'weekly' ? 'bg-indigo-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                }`}
              >
                <LayoutGrid size={14} /> Seçili Hafta (6 Ders)
              </button>
              <button
                type="button"
                onClick={() => setViewMode('annual')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  viewMode === 'annual' ? 'bg-indigo-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                }`}
              >
                <Table2 size={14} /> Tüm Yıllık Plan ({schedule.totalInstructionalWeeks} Hafta)
              </button>
            </div>

            {viewMode === 'weekly' ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={selectedWeekIdx <= 0}
                  onClick={() => setSelectedWeekId(schedule.rows[Math.max(0, selectedWeekIdx - 1)].id)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--color-text)] disabled:opacity-40"
                >
                  <ChevronLeft size={14} /> Önceki
                </button>

                <select
                  value={selectedWeek?.id || ''}
                  onChange={(e) => setSelectedWeekId(e.target.value)}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)] outline-none focus:border-indigo-500"
                >
                  {schedule.rows.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.isBreak
                        ? `🌴 ${r.breakTitle} (${r.dateRangeLabel})`
                        : `${r.weekNo}. Hafta (${r.dateRangeLabel}) · ${r.term}. Dönem`}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  disabled={selectedWeekIdx >= schedule.rows.length - 1}
                  onClick={() =>
                    setSelectedWeekId(schedule.rows[Math.min(schedule.rows.length - 1, selectedWeekIdx + 1)].id)
                  }
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--color-text)] disabled:opacity-40"
                >
                  Sonraki <ChevronRight size={14} />
                </button>

                {activeWeekRow && (
                  <button
                    type="button"
                    onClick={() => setSelectedWeekId(activeWeekRow.id)}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                      selectedWeek?.id === activeWeekRow.id
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-indigo-600 text-white shadow-xs hover:brightness-110'
                    }`}
                  >
                    📍 Bugünkü Hafta
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
                <div className="relative min-w-[210px] flex-1 max-w-sm">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Konu, ünite veya hafta ara (ör. Kesirler)..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
                  {[
                    { id: 'all', label: 'Tümü' },
                    { id: '1', label: '1. Dönem' },
                    { id: '2', label: '2. Dönem' }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTermFilter(t.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                        termFilter === t.id ? 'bg-indigo-600 text-white' : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
                  {[
                    { id: 'all', label: 'Tüm Durumlar' },
                    { id: 'pending', label: 'Eksik / Bekleyen' },
                    { id: 'done', label: 'Çalışılan / Çözülen' }
                  ].map((pf) => (
                    <button
                      key={pf.id}
                      type="button"
                      onClick={() => setProgressFilter(pf.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                        progressFilter === pf.id ? 'bg-emerald-600 text-white' : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      {pf.label}
                    </button>
                  ))}
                </div>
                <select
                  value={subjectFilter}
                  onChange={(e) => setSubjectFilter(e.target.value)}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--color-text)]"
                >
                  <option value="all">Tüm 6 Ders</option>
                  {gradeSubjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.emoji} {s.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Quick Milestones Strip in Weekly Mode */}
          {viewMode === 'weekly' && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--color-border)]">
              <span className="text-[11px] font-black text-[var(--color-text-muted)] mr-1">Hızlı Geçiş:</span>
              {[
                { label: '1. Dönem Başı (Hafta 1)', targetId: 'week_1' },
                { label: '1. Ara Tatil (16 Kas)', targetId: 'break_2026-11-16' },
                { label: 'Yarıyıl Tatili (25 Oca)', targetId: 'break_2027-01-25' },
                { label: '2. Dönem Başı', targetId: 'week_19' },
                { label: '2. Ara Tatil (8 Mar)', targetId: 'break_2027-03-08' }
              ].map((m) => {
                const exists = schedule.rows.some((r) => r.id === m.targetId);
                if (!exists) return null;
                const isActive = selectedWeek?.id === m.targetId;
                return (
                  <button
                    key={m.targetId}
                    type="button"
                    onClick={() => setSelectedWeekId(m.targetId)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition ${
                      isActive
                        ? 'border-violet-600 bg-violet-600 text-white'
                        : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-violet-400'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* WEEKLY 6-SUBJECT VIEW */}
        {viewMode === 'weekly' ? (
          selectedWeek?.isBreak ? (
            <div className="rounded-3xl border border-amber-500/35 bg-gradient-to-br from-amber-500/12 via-orange-500/8 to-transparent p-8 text-center flex flex-col items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md">
                <Coffee size={28} />
              </div>
              <h2 className="m-0 text-lg sm:text-xl font-black text-[var(--color-text)]">
                {selectedWeek.breakTitle}
              </h2>
              <p className="m-0 text-xs sm:text-sm font-bold text-[var(--color-text-muted)]">
                {selectedWeek.dateRangeLabel} tarihleri MEB {MEB_2026_2027_CALENDAR_META.academicYear} takvimine göre tatil haftasıdır.
              </p>
              <button
                type="button"
                onClick={() => {
                  const nextInst = schedule.rows.slice(selectedWeekIdx + 1).find((r) => !r.isBreak);
                  if (nextInst) setSelectedWeekId(nextInst.id);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:brightness-110"
              >
                Sonraki Eğitim Haftasına Geç <ChevronRight size={14} />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-black text-white">
                    {selectedWeek.weekNo}. Hafta
                  </span>
                  <h2 className="m-0 text-sm sm:text-base font-black text-[var(--color-text)]">
                    {selectedWeek.dateRangeLabel} · {selectedWeek.term}. Dönem Konuları
                  </h2>
                  {activeWeekRow?.id === selectedWeek.id && (
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-black text-emerald-600 dark:text-emerald-300">
                      📍 Bu Hafta
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                  Her alt başlığı doğrudan seçili öğrencinin planına ekleyebilirsiniz
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {gradeSubjects.map((subj) => {
                  const assign = selectedWeek.subjects?.[subj.id];
                  const weeklyHrs = activeWeeklyHours[subj.id] || 2;
                  const unitKey = `${selectedWeek.id}_${subj.id}`;
                  const isExpanded = Boolean(expandedUnitsMap[unitKey]);
                  const topicEntries = assign
                    ? assign.topicEntriesThisWeek || assign.topicsThisWeek.map((name) => ({ name, key: null }))
                    : [];
                  const enrichedEntries = topicEntries.map((entry) => ({
                    ...entry,
                    prog: resolveTopicAndUnitProgress(subj.id, assign.unitName, entry.name, entry.key)
                  }));
                  const studiedInWeekCount = enrichedEntries.filter((e) => e.prog.studyStatus === 'studied').length;
                  const solvedInWeekCount = enrichedEntries.filter((e) => e.prog.topicMetrics.solvedCount > 0).length;

                  return (
                    <article
                      key={subj.id}
                      className="flex flex-col justify-between rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-xs"
                    >
                      <div>
                        {/* Card Gradient Header */}
                        <div className={`bg-gradient-to-r ${subj.gradient} px-4 py-3 text-white flex items-center justify-between gap-2`}>
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xl leading-none shrink-0">{subj.emoji}</span>
                            <div className="min-w-0">
                              <h3 className="m-0 truncate text-sm font-black text-white">{subj.name}</h3>
                              <div className="text-[10px] font-bold text-white/85">
                                MEB Haftalık {weeklyHrs} Ders Saati
                              </div>
                            </div>
                          </div>
                          {assign?.unitUrl && (
                            <a
                              href={assign.unitUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/20 px-2.5 py-1 text-[11px] font-extrabold text-white hover:bg-white/30"
                            >
                              <ExternalLink size={11} /> Derslig
                            </a>
                          )}
                        </div>

                        {assign ? (
                          <div className="p-4 flex flex-col gap-3">
                            {/* Active Theme & Unit */}
                            <div>
                              <div className="text-[10px] font-black uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
                                {assign.themeName}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center justify-between gap-1.5">
                                <span className="text-xs sm:text-sm font-black text-[var(--color-text)]">
                                  {assign.unitName}
                                </span>
                                <span className="rounded-md bg-[var(--color-surface-hover)] border border-[var(--color-border)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--color-text-muted)]">
                                  Ünite {assign.weekInUnit}/{assign.unitSpanWeeks}. Haftası
                                </span>
                              </div>
                              {/* Student Weekly Progress Strip */}
                              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-extrabold">
                                <span
                                  className={`rounded-md px-2 py-0.5 ${
                                    studiedInWeekCount === enrichedEntries.length && enrichedEntries.length > 0
                                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                      : studiedInWeekCount > 0
                                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                      : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                                  }`}
                                >
                                  {studiedInWeekCount > 0 ? `✓ ${studiedInWeekCount}/${enrichedEntries.length} Konu Çalışıldı` : `○ 0/${enrichedEntries.length} Çalışıldı`}
                                </span>
                                <span
                                  className={`rounded-md px-2 py-0.5 ${
                                    solvedInWeekCount > 0
                                      ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                      : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                                  }`}
                                >
                                  {solvedInWeekCount > 0 ? `🎯 ${solvedInWeekCount}/${enrichedEntries.length} Konu Çözüldü` : '○ Konu Testi Çözülmedi'}
                                </span>
                                {(enrichedEntries[0]?.prog?.unitMetrics?.solvedCount || 0) > 0 && (
                                  <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-sky-600 dark:text-sky-300">
                                    📚 Bölüm Havuzu: %{enrichedEntries[0].prog.unitMetrics.successPct ?? 0}
                                  </span>
                                )}
                              </div>
                            </div>

                            {/* Topics Paced This Week */}
                            <div className="flex flex-col gap-1.5">
                              <div className="text-[11px] font-black text-[var(--color-text-muted)]">
                                Bu Haftanın Alt Başlıkları ({enrichedEntries.length}):
                              </div>
                              {enrichedEntries.map((entry, tIdx) => {
                                const { studyStatus, topicMetrics } = entry.prog;
                                const isStudied = studyStatus === 'studied';
                                const isStudying = studyStatus === 'studying';
                                const hasTopicSolved = topicMetrics.solvedCount > 0;
                                const successMeta = getSuccessMeta(topicMetrics.successPct);

                                return (
                                  <div
                                    key={`${entry.name}_${tIdx}`}
                                    className={`flex flex-col gap-1.5 rounded-xl border px-2.5 py-2 ${
                                      isStudied
                                        ? 'border-emerald-500/35 bg-emerald-500/5'
                                        : 'border-[var(--color-border)] bg-[var(--color-bg)]/60'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-extrabold text-[var(--color-text)] leading-snug">
                                        {entry.name}
                                      </span>
                                      <div className="flex items-center gap-1 shrink-0">
                                        {onOpenTopicStudy && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onOpenTopicStudy(
                                                subj,
                                                { id: assign.themeId, name: assign.themeName },
                                                { id: assign.unitId, name: assign.unitName, url: assign.unitUrl, hours: assign.unitHours },
                                                entry.name,
                                                entry.key,
                                                studyStatus
                                              )
                                            }
                                            title="Derslig / YouTube / EBA / Konu Kitabı kaynaklarını aç"
                                            className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-1.5 py-1 text-[10px] font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                                          >
                                            Kaynak
                                          </button>
                                        )}
                                        {onOpenTopicPractice && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onOpenTopicPractice(
                                                subj,
                                                { id: assign.themeId, name: assign.themeName },
                                                { id: assign.unitId, name: assign.unitName, url: assign.unitUrl, hours: assign.unitHours },
                                                entry.name,
                                                entry.key
                                              )
                                            }
                                            title="Soru bankasından bu konunun testlerini çöz"
                                            className="inline-flex cursor-pointer items-center gap-0.5 rounded-lg bg-indigo-600 px-1.5 py-1 text-[10px] font-extrabold text-white hover:bg-indigo-700"
                                          >
                                            Çöz
                                          </button>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => handleOpenPlanModalForTopic(subj, assign, entry.name)}
                                          title="Bu konuyu + soru bankalarını öğrenci planına ekle"
                                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/10 px-2 py-1 text-[10px] font-extrabold text-violet-600 dark:text-violet-300 hover:bg-violet-500/20"
                                        >
                                          <CalendarPlus size={11} /> Plan
                                        </button>
                                      </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                                      <button
                                        type="button"
                                        onClick={() => entry.key && toggleTopicStudied(entry.key)}
                                        title="Konu çalışma durumunu değiştir"
                                        className={`inline-flex cursor-pointer items-center gap-1 rounded-md border px-1.5 py-0.5 transition ${
                                          isStudied
                                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                            : isStudying
                                            ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                            : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-emerald-500/40'
                                        }`}
                                      >
                                        {isStudied ? '✓ Çalışıldı' : isStudying ? '⏳ Çalışıyor' : '○ Çalışılmadı'}
                                      </button>

                                      {hasTopicSolved ? (
                                        <span className={`rounded-md px-1.5 py-0.5 font-black ${successMeta.badgeClass}`}>
                                          ✓ {topicMetrics.totalQuestions}S · {topicMetrics.correct}D/{topicMetrics.wrong}Y (%{topicMetrics.successPct ?? 0})
                                        </span>
                                      ) : (
                                        <span className="rounded-md bg-[var(--color-surface-hover)] px-1.5 py-0.5 text-[var(--color-text-muted)]">
                                          ○ Konu Testi Çözülmedi
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>

                            {/* Expandable All Unit Topics */}
                            {assign.allUnitTopics.length > assign.topicsThisWeek.length && (
                              <div>
                                <button
                                  type="button"
                                  onClick={() => toggleUnitExpand(unitKey)}
                                  className="cursor-pointer text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300 hover:underline"
                                >
                                  {isExpanded
                                    ? 'Bölümün diğer alt başlıklarını gizle ▲'
                                    : `Bölümün tüm alt başlıklarını gör (${assign.allUnitTopics.length}) ▼`}
                                </button>
                                {isExpanded && (
                                  <ul className="mt-2 pl-4 flex flex-col gap-1 text-[11px] font-semibold text-[var(--color-text-muted)] list-disc">
                                    {assign.allUnitTopics.map((uTp, uIdx) => (
                                      <li key={`${uTp}_${uIdx}`}>{uTp}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-4 text-xs font-bold text-[var(--color-text-muted)]">
                            Bu hafta için plan kaydı bulunamadı.
                          </div>
                        )}
                      </div>

                      {assign && (
                        <div className="border-t border-[var(--color-border)] bg-[var(--color-surface-hover)]/50 px-4 py-2.5 flex items-center justify-between text-[11px] font-bold text-[var(--color-text-muted)]">
                          <span>Ünite toplamı: {assign.unitHours} saat</span>
                          <button
                            type="button"
                            onClick={() => handleOpenPlanModalForTopic(subj, assign, '', enrichedEntries)}
                            className="inline-flex cursor-pointer items-center gap-1 text-violet-600 dark:text-violet-300 font-extrabold hover:underline"
                          >
                            <CalendarPlus size={12} /> Haftayı Plana Ekle
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </div>
          )
        ) : (
          /* ANNUAL 37-WEEK TABLE VIEW */
          filteredAnnualRows.length === 0 ? (
            <EmptyState
              icon="📅"
              title="Aramaya Uygun Hafta Bulunamadı"
              description="Arama kelimesini veya dönem/ders filtresini sıfırlayarak tüm haftalık planı görebilirsiniz."
              actionLabel="Filtreleri Temizle"
              onAction={() => {
                setSearchQuery('');
                setTermFilter('all');
                setProgressFilter('all');
                setSubjectFilter('all');
              }}
            />
          ) : (
            <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                      <th className="py-3 px-3 min-w-[140px]">Hafta / Tarih</th>
                      {visibleTableSubjects.map((s) => (
                        <th key={s.id} className="py-3 px-3 min-w-[185px]">
                          <span className="inline-flex items-center gap-1">
                            <span>{s.emoji}</span>
                            <span>{s.name}</span>
                            <span className="text-[10px] font-bold opacity-75">({activeWeeklyHours[s.id] || 2}sa)</span>
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-border)]">
                    {filteredAnnualRows.map((row) => {
                      const isCurrent = activeWeekRow?.id === row.id;

                      if (row.isBreak) {
                        return (
                          <tr
                            key={row.id}
                            className="bg-amber-500/10 text-amber-800 dark:text-amber-200 font-black"
                          >
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <div>🌴 Tatil</div>
                              <div className="text-[10px] font-bold opacity-80">{row.dateRangeLabel}</div>
                            </td>
                            <td colSpan={visibleTableSubjects.length} className="py-2.5 px-3">
                              {row.breakTitle} — MEB {MEB_2026_2027_CALENDAR_META.academicYear} Çalışma Takvimi
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr
                          key={row.id}
                          onClick={() => {
                            setSelectedWeekId(row.id);
                            setViewMode('weekly');
                          }}
                          className={`cursor-pointer transition-colors hover:bg-[var(--color-surface-hover)]/65 ${
                            isCurrent ? 'bg-indigo-500/10 ring-1 ring-inset ring-indigo-500/35' : ''
                          }`}
                        >
                          <td className="py-3 px-3 align-top whitespace-nowrap">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`rounded-md px-2 py-0.5 text-[11px] font-black ${
                                  isCurrent
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-[var(--color-surface-hover)] text-[var(--color-text)]'
                                }`}
                              >
                                {row.weekNo}. Hafta
                              </span>
                              {isCurrent && (
                                <span className="text-[10px] font-black text-emerald-600 dark:text-emerald-300">
                                  📍 Aktif
                                </span>
                              )}
                            </div>
                            <div className="mt-1 text-[11px] font-bold text-[var(--color-text-muted)]">
                              {row.dateRangeLabel}
                            </div>
                            <div className="text-[10px] font-semibold text-[var(--color-text-muted)]">
                              {row.term}. Dönem
                            </div>
                          </td>

                          {visibleTableSubjects.map((s) => {
                            const assign = row.subjects?.[s.id];
                            if (!assign) {
                              return (
                                <td key={s.id} className="py-3 px-3 text-[var(--color-text-muted)]">
                                  —
                                </td>
                              );
                            }
                            const entries =
                              assign.topicEntriesThisWeek ||
                              assign.topicsThisWeek.map((name) => ({ name, key: null }));
                            const enrichedEntries = entries.map((e) => ({
                              ...e,
                              prog: resolveTopicAndUnitProgress(s.id, assign.unitName, e.name, e.key)
                            }));
                            const studiedCnt = enrichedEntries.filter((e) => e.prog.studyStatus === 'studied').length;
                            const topicSolvedCnt = enrichedEntries.filter(
                              (e) => e.prog.topicMetrics.solvedCount > 0
                            ).length;
                            const anyUnitSolved = enrichedEntries.some(
                              (e) => e.prog.unitMetrics.solvedCount > 0
                            );
                            const unitPct = enrichedEntries[0]?.prog?.unitMetrics?.successPct;

                            return (
                              <td key={s.id} className="py-3 px-3 align-top">
                                <div className="text-[10px] font-black text-indigo-600 dark:text-indigo-300 truncate max-w-[215px]">
                                  {assign.unitName}
                                </div>
                                <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] font-extrabold">
                                  <span
                                    className={`rounded px-1.5 py-0.2 ${
                                      studiedCnt === enrichedEntries.length && enrichedEntries.length > 0
                                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                        : studiedCnt > 0
                                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                        : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                                    }`}
                                  >
                                    {studiedCnt > 0 ? `✓ Konu ${studiedCnt}/${enrichedEntries.length}` : `○ Konu 0/${enrichedEntries.length}`}
                                  </span>
                                  {topicSolvedCnt > 0 ? (
                                    <span className="rounded bg-indigo-500/15 px-1.5 py-0.2 text-indigo-600 dark:text-indigo-300">
                                      🎯 {topicSolvedCnt} Çözüldü
                                    </span>
                                  ) : anyUnitSolved ? (
                                    <span className="rounded bg-sky-500/15 px-1.5 py-0.2 text-sky-600 dark:text-sky-300">
                                      📚 Bölüm %{unitPct ?? 0}
                                    </span>
                                  ) : (
                                    <span className="rounded bg-[var(--color-surface-hover)] px-1.5 py-0.2 text-[var(--color-text-muted)]">
                                      ○ Soru Yok
                                    </span>
                                  )}
                                </div>
                                <ul className="m-0 mt-1.5 pl-0 list-none flex flex-col gap-1">
                                  {enrichedEntries.slice(0, 3).map((entry, i) => {
                                    const isSt = entry.prog.studyStatus === 'studied';
                                    const tm = entry.prog.topicMetrics;
                                    const hasTm = tm.solvedCount > 0;
                                    return (
                                      <li
                                        key={`${entry.name}_${i}`}
                                        className="flex flex-wrap items-center gap-1 text-[11px] font-bold leading-snug"
                                      >
                                        <span className={isSt ? 'text-emerald-500 font-black' : 'text-[var(--color-text-muted)]'}>
                                          {isSt ? '✓' : '○'}
                                        </span>
                                        <span className="text-[var(--color-text)]">{entry.name}</span>
                                        {hasTm && (
                                          <span className={`rounded px-1 py-0.2 text-[9px] font-black ${getSuccessMeta(tm.successPct).badgeClass}`}>
                                            {tm.correct}D/{tm.wrong}Y · %{tm.successPct ?? 0}
                                          </span>
                                        )}
                                      </li>
                                    );
                                  })}
                                  {enrichedEntries.length > 3 && (
                                    <li className="text-[10px] font-bold text-[var(--color-text-muted)]">
                                      +{enrichedEntries.length - 3} konu daha
                                    </li>
                                  )}
                                </ul>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </div>

      {/* Add MEB Week Topic + Selected Soru Bankası to Student Study Plan */}
      <AddToStudyPlanModal
        isOpen={Boolean(planModalTarget)}
        onClose={() => setPlanModalTarget(null)}
        target={planModalTarget}
        subjectSources={
          planModalTarget
            ? Array.from((availableSourcesBySubject.get(planModalTarget.subject.id) || new Map()).values())
            : []
        }
        initialSelectedSourceId="all"
        studentName={activeStudent?.name || ''}
        getSolvedForTest={getSolvedForTest}
        onConfirmAdd={handleConfirmAddToStudyPlan}
        onGoToProgram={
          isStudentRole
            ? () => navigate('/my-program')
            : targetStudentId
            ? () => navigate(`/my-program?studentId=${targetStudentId}`)
            : undefined
        }
      />
    </>
  );

  if (embedded) return innerContent;
  return <PageShell maxWidth="max-w-7xl">{innerContent}</PageShell>;
}
