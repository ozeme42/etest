import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  PlayCircle,
  Search,
  Target,
  Sparkles,
  FileQuestion,
  Check,
  Headphones,
  PlusCircle,
  Eye,
  Compass,
  Table2,
  LayoutGrid,
  CalendarPlus,
  FileSpreadsheet,
  Printer,
  Download,
  AlertTriangle,
  Users,
  Settings
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useQuestionBank } from '../context/QuestionBankContext';
import { useTrackedBooks, getDeletedBookIds } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { useHomework } from '../context/HomeworkContext';
import { useCoaching } from '../context/CoachingContext';
import { useRoadmaps } from '../context/RoadmapContext';
import { useSummaries } from '../context/SummaryContext';
import {
  toUUID,
  dbGetGlobalCurriculumResources,
  dbSaveGlobalCurriculumResources
} from '../services/supabaseService';
import { PageShell, PageHeader, StatCard, EmptyState } from '../components/v2';
import { useIsEmbeddedHub } from '../components/v2/PageShell';
import { useWorkspace } from '../context/WorkspaceContext';
import Modal from '../components/ui/Modal';
import { showToast } from '../components/ui/Toast';
import { computeRoadmapStats, makeRoadmapTopicKey } from '../services/studyRoadmapService';
import AddToStudyPlanModal from '../components/derslig/AddToStudyPlanModal';
import DersligExcelPrintModal from '../components/derslig/DersligExcelPrintModal';
import TopicStudyResourceModal from '../components/derslig/TopicStudyResourceModal';
import RemedialLoopTab from '../components/derslig/RemedialLoopTab';
import QuestSubjectStageMap from '../components/derslig/QuestSubjectStageMap';
import DersligSubjectTable from '../components/derslig/DersligSubjectTable';
import { computeQuestSummary } from '../utils/questProgressionHelpers';
import {
  buildActivePracticePool,
  buildAndScheduleStudyPlanTasks,
  canonicalSubjectKey,
  computeTopicCompletionInfo,
  detectStudentGradeLevel,
  filterActiveStudentSubmissions,
  isExactSubtopicMatch,
  isSubmissionInPracticePool,
  normalizeTr,
  resolveSubmissionSourceFromPool,
  resolveTestsInPool
} from '../utils/dersligPoolHelpers';
import {
  buildRemedialCandidates,
  loadGlobalStudyResources,
  loadStudentStudyMetaMap,
  resolveStudyResourcesForNode,
  saveGlobalStudyResources,
  saveStudentStudyMetaMap
} from '../utils/curriculumCenterHelpers';
import {
  buildSubjectExcelStats,
  downloadDersligExcelWorkbook
} from '../utils/dersligReportExporter';

function topicStorageKey(studentId) {
  return `etest_derslig5_progress_${studentId || 'guest'}`;
}

function extractSubStats(sub) {
  if (!sub) return null;
  let correct = sub.correctCount ?? sub.correct;
  let wrong = sub.wrongCount ?? sub.wrong;
  let blank = sub.blankCount ?? sub.emptyCount ?? sub.blank ?? sub.empty;

  if ((correct === undefined || wrong === undefined) && Array.isArray(sub.answers) && sub.answers.length > 0) {
    let c = 0;
    let w = 0;
    let b = 0;
    sub.answers.forEach((a) => {
      if (!a) return;
      if (a.isCorrect === true || a.status === 'correct') c += 1;
      else if (a.isWrong === true || a.status === 'wrong') w += 1;
      else b += 1;
    });
    if (correct === undefined) correct = c;
    if (wrong === undefined) wrong = w;
    if (blank === undefined) blank = b;
  }

  const cNum = Number(correct || 0);
  const wNum = Number(wrong || 0);
  const bNum = Number(blank || 0);
  const sumParts = cNum + wNum + bNum;
  const totalQ = Number(sub.totalQuestions || sub.questionCount || 0) || sumParts;

  let pct = null;
  if (Number.isFinite(Number(sub.scorePercentage)) && sub.scorePercentage !== null && sub.scorePercentage !== '') {
    pct = Math.round(Number(sub.scorePercentage));
  } else if (totalQ > 0) {
    pct = Math.round((cNum / totalQ) * 100);
  } else if (Number.isFinite(Number(sub.score)) && Number(sub.score) >= 0 && Number(sub.score) <= 100) {
    pct = Math.round(Number(sub.score));
  }

  return {
    correct: cNum,
    wrong: wNum,
    blank: bNum,
    totalQuestions: totalQ,
    pct
  };
}

function cleanTestId(id) {
  return String(id || '').replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
}

function makeSourceId(name) {
  const norm = normalizeTr(name);
  return `src_${norm || 'dijital_soru_bankasi'}`;
}

function summarizeSubmissionsList(subs = [], resolveSource = null) {
  if (!subs.length) {
    return { solvedCount: 0, totalQuestions: 0, correct: 0, wrong: 0, blank: 0, successPct: null, submissions: [], bySource: [] };
  }
  const uniqueSubs = [];
  const seenSubIds = new Set();
  subs.forEach((sub, idx) => {
    const uid = String(sub?.id || sub?.supabaseId || `${sub?.testId || sub?.bookTestId || 'sub'}_${idx}`);
    if (seenSubIds.has(uid)) return;
    seenSubIds.add(uid);
    uniqueSubs.push(sub);
  });

  let totalQuestions = 0;
  let correct = 0;
  let wrong = 0;
  let blank = 0;
  let pctSum = 0;
  let pctCount = 0;
  const sourceMap = new Map();

  uniqueSubs.forEach((sub) => {
    const st = extractSubStats(sub);
    if (!st) return;
    totalQuestions += st.totalQuestions;
    correct += st.correct;
    wrong += st.wrong;
    blank += st.blank;
    if (st.pct !== null) {
      pctSum += st.pct;
      pctCount += 1;
    }

    if (resolveSource) {
      const src = resolveSource(sub);
      if (src) {
        const prev = sourceMap.get(src.sourceId) || {
          sourceId: src.sourceId,
          sourceName: src.sourceName,
          publisher: src.publisher || '',
          solvedCount: 0,
          totalQuestions: 0,
          correct: 0,
          wrong: 0,
          blank: 0
        };
        prev.solvedCount += 1;
        prev.totalQuestions += st.totalQuestions;
        prev.correct += st.correct;
        prev.wrong += st.wrong;
        prev.blank += st.blank;
        sourceMap.set(src.sourceId, prev);
      }
    }
  });

  const successPct =
    totalQuestions > 0
      ? Math.round((correct / totalQuestions) * 100)
      : pctCount > 0
      ? Math.round(pctSum / pctCount)
      : null;

  const bySource = Array.from(sourceMap.values())
    .map((entry) => ({
      ...entry,
      successPct: entry.totalQuestions > 0 ? Math.round((entry.correct / entry.totalQuestions) * 100) : null
    }))
    .sort((a, b) => b.totalQuestions - a.totalQuestions || b.solvedCount - a.solvedCount);

  return {
    solvedCount: uniqueSubs.length,
    totalQuestions,
    correct,
    wrong,
    blank,
    successPct,
    submissions: uniqueSubs,
    bySource
  };
}

function getSuccessMeta(pct) {
  if (pct === null || pct === undefined) {
    return {
      label: 'Çözülmedi',
      badgeClass: 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]',
      barClass: 'bg-slate-400/40'
    };
  }
  if (pct >= 85) {
    return {
      label: 'Mükemmel',
      badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
      barClass: 'bg-emerald-500'
    };
  }
  if (pct >= 70) {
    return {
      label: 'İyi',
      badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
      barClass: 'bg-sky-500'
    };
  }
  if (pct >= 50) {
    return {
      label: 'Geliştirilmeli',
      badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
      barClass: 'bg-amber-500'
    };
  }
  return {
    label: 'Tekrar Gerekli',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
    barClass: 'bg-rose-500'
  };
}

function Ring({ pct = 0, size = 84, stroke = 8, light = false, children }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct || 0));
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          style={{ stroke: light ? 'rgba(255,255,255,.3)' : 'var(--color-border)' }}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p / 100)}
          className={light ? 'stroke-white' : p >= 100 ? 'stroke-emerald-500' : 'stroke-indigo-500'}
          style={{ transition: 'stroke-dashoffset .5s ease' }}
        />
      </svg>
      {children != null && (
        <span className="absolute inset-0 flex items-center justify-center text-lg font-bold tabular-nums text-[var(--color-text)]">
          {children}
        </span>
      )}
    </span>
  );
}

// Mobilde 44px dokunma alanı, geniş ekranda kompakt
const BTN =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold transition sm:min-h-9 sm:px-3.5';

export default function StudentDersligPage({ defaultTab = 'curriculum' } = {}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const { data: curData } = useCurriculum();
  const { questions: allQuestions = [] } = useQuestionBank();
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { homeworks = [] } = useHomework() || {};
  const { submissions = [] } = useEvaluation();
  const { summaries = [] } = useSummaries() || {};
  const {
    coachingProfile,
    coachingProfiles = [],
    getCoachingProfileForStudent,
    saveCoachingProfile,
    refreshCoaching
  } = useCoaching();

  const urlTab = searchParams.get('tab');
  const resolvedInitialTab =
    urlTab && ['curriculum', 'remedial', 'report'].includes(urlTab) ? urlTab : defaultTab;
  const [hubTab, setHubTab] = useState(resolvedInitialTab);

  useEffect(() => {
    const next = urlTab && ['curriculum', 'remedial', 'report'].includes(urlTab) ? urlTab : defaultTab;
    setHubTab(next);
  }, [urlTab, defaultTab]);

  const handleChangeHubTab = useCallback(
    (nextTab) => {
      setHubTab(nextTab);
      if (nextTab === 'report') {
        setViewMode('table');
        setTableScope('all');
      }
      const nextParams = new URLSearchParams(searchParams);
      if (nextTab === defaultTab) nextParams.delete('tab');
      else nextParams.set('tab', nextTab);
      setSearchParams(nextParams, { replace: true });
    },
    [defaultTab, searchParams, setSearchParams]
  );

  const isTeacherPreview = currentUser?.role === 'teacher' || currentUser?.role === 'admin';
  const studentMembers = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);
  const isEmbedded = useIsEmbeddedHub();
  const workspace = useWorkspace();
  const urlStudentId = searchParams.get('studentId');

  const [selectedStudentId, setSelectedStudentId] = useState(() => {
    if (currentUser?.role === 'student') return currentUser.id;
    if (urlStudentId) return urlStudentId;
    try {
      return localStorage.getItem('etest_selected_student_id') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    if (!isTeacherPreview) return;
    const nextId = urlStudentId || workspace.selectedStudentId;
    if (nextId && String(nextId) !== String(selectedStudentId)) {
      setSelectedStudentId(nextId);
      try {
        localStorage.setItem('etest_selected_student_id', nextId);
      } catch {}
    }
  }, [isTeacherPreview, urlStudentId, workspace.selectedStudentId]);

  const activeStudent = useMemo(() => {
    if (currentUser?.role === 'student') return currentUser;
    if (selectedStudentId) {
      const found = studentMembers.find((s) => String(s.id) === String(selectedStudentId));
      if (found) return found;
    }
    return studentMembers[0] || currentUser;
  }, [currentUser, selectedStudentId, studentMembers]);

  const studentId = activeStudent?.id || currentUser?.id;
  const autoGrade = useMemo(
    () => detectStudentGradeLevel(activeStudent, curData?.grades),
    [activeStudent, curData?.grades]
  );
  const {
    roadmaps = [],
    getRoadmapsForStudent,
    toggleStudentRoadmapAssignment
  } = useRoadmaps();

  const assignedRoadmaps = useMemo(
    () => getRoadmapsForStudent(activeStudent),
    [getRoadmapsForStudent, activeStudent]
  );

  const [selectedRoadmapId, setSelectedRoadmapId] = useState('');
  const [teacherPreviewTemplateMode, setTeacherPreviewTemplateMode] = useState(false);
  const [quickAssignModalOpen, setQuickAssignModalOpen] = useState(false);

  useEffect(() => {
    setTeacherPreviewTemplateMode(false);
  }, [studentId]);

  const activeRoadmap = useMemo(() => {
    if (!isTeacherPreview) {
      return assignedRoadmaps.find((r) => String(r.id) === String(selectedRoadmapId)) || assignedRoadmaps[0] || null;
    }
    if (assignedRoadmaps.length > 0 && !teacherPreviewTemplateMode) {
      return assignedRoadmaps.find((r) => String(r.id) === String(selectedRoadmapId)) || assignedRoadmaps[0] || null;
    }
    if (teacherPreviewTemplateMode) {
      return roadmaps.find((r) => String(r.id) === String(selectedRoadmapId)) || roadmaps[0] || null;
    }
    return null;
  }, [isTeacherPreview, assignedRoadmaps, roadmaps, selectedRoadmapId, teacherPreviewTemplateMode]);

  useEffect(() => {
    if (activeRoadmap && String(selectedRoadmapId) !== String(activeRoadmap.id)) {
      setSelectedRoadmapId(activeRoadmap.id);
    }
  }, [activeRoadmap, selectedRoadmapId]);

  const activeGrade = activeRoadmap?.gradeNum || autoGrade;

  const gradeSubjectsCatalog = useMemo(
    () => (activeRoadmap?.subjects ? activeRoadmap.subjects : []),
    [activeRoadmap]
  );

  const [topicStatusMap, setTopicStatusMap] = useState(() => {
    try {
      const saved = localStorage.getItem(topicStorageKey(studentId));
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });
  const [topicStudyMetaMap, setTopicStudyMetaMap] = useState(() => loadStudentStudyMetaMap(studentId));
  const [customStudyResources, setCustomStudyResources] = useState(() => loadGlobalStudyResources(activeGrade));
  const [studyModalTarget, setStudyModalTarget] = useState(null);

  // Reload progress & study metadata when switching student (merging local + remote coachingProfile)
  useEffect(() => {
    let localMap = {};
    try {
      const saved = localStorage.getItem(topicStorageKey(studentId));
      localMap = saved ? JSON.parse(saved) : {};
    } catch {}
    const sidStr = String(studentId || '');
    const sidUuid = String(toUUID(sidStr) || '');
    const prof = (coachingProfiles || []).find((p) => {
      const pSid = String(p?.studentId || p?.userId || p?.id || '');
      return pSid === sidStr || (sidUuid && (pSid === sidUuid || toUUID(pSid) === sidUuid));
    });
    const remoteMap = prof?.dersligTopicStatusMap && typeof prof.dersligTopicStatusMap === 'object' ? prof.dersligTopicStatusMap : {};
    setTopicStatusMap({ ...remoteMap, ...localMap });

    const localMeta = loadStudentStudyMetaMap(studentId);
    const remoteMeta = prof?.dersligStudyMetaMap && typeof prof.dersligStudyMetaMap === 'object' ? prof.dersligStudyMetaMap : {};
    setTopicStudyMetaMap({ ...remoteMeta, ...localMeta });
  }, [studentId, coachingProfiles]);

  useEffect(() => {
    const localList = loadGlobalStudyResources(activeGrade);
    setCustomStudyResources(localList);
    let cancelled = false;
    dbGetGlobalCurriculumResources(activeGrade).then((remoteList) => {
      if (cancelled || !Array.isArray(remoteList) || remoteList.length === 0) return;
      const mergedMap = new Map();
      remoteList.forEach((item) => {
        if (item?.id) mergedMap.set(item.id, item);
      });
      localList.forEach((item) => {
        if (item?.id && !mergedMap.has(item.id)) mergedMap.set(item.id, item);
      });
      const merged = Array.from(mergedMap.values());
      saveGlobalStudyResources(activeGrade, merged);
      setCustomStudyResources(merged);
    });
    return () => {
      cancelled = true;
    };
  }, [activeGrade]);

  // Active student's coaching profile (for assigned plan tests/books & progress sync)
  const activeStudentCoachingProfile = useMemo(() => {
    if (!studentId) return null;
    const sidStr = String(studentId);
    const sidUuid = String(toUUID(sidStr) || '');
    if (
      coachingProfile &&
      (String(coachingProfile.studentId || coachingProfile.userId || '') === sidStr ||
        (sidUuid && toUUID(coachingProfile.studentId || coachingProfile.userId) === sidUuid))
    ) {
      return coachingProfile;
    }
    return (
      (coachingProfiles || []).find((p) => {
        if (!p) return false;
        const pSid = String(p.studentId || p.userId || p.id || '');
        return pSid === sidStr || (sidUuid && (pSid === sidUuid || toUUID(pSid) === sidUuid));
      }) ||
      getCoachingProfileForStudent?.(studentId) ||
      null
    );
  }, [studentId, coachingProfile, coachingProfiles, getCoachingProfileForStudent]);

  const updateTopicStatus = useCallback(
    (topicKey, nextStatus, sourceMeta = null) => {
      setTopicStatusMap((prev) => {
        const next = { ...prev };
        if (!nextStatus) delete next[topicKey];
        else next[topicKey] = nextStatus;
        try {
          localStorage.setItem(topicStorageKey(studentId), JSON.stringify(next));
        } catch {}
        return next;
      });
      setTopicStudyMetaMap((prev) => {
        const next = { ...prev };
        if (!nextStatus) {
          delete next[topicKey];
        } else {
          next[topicKey] = {
            ...(prev[topicKey] || {}),
            status: nextStatus,
            ...(sourceMeta
              ? {
                  sourceType: sourceMeta.type || prev[topicKey]?.sourceType || 'platform',
                  sourceLabel: sourceMeta.title || prev[topicKey]?.sourceLabel || ''
                }
              : {}),
            studiedAt: nextStatus === 'studied' ? new Date().toISOString() : prev[topicKey]?.studiedAt
          };
        }
        saveStudentStudyMetaMap(studentId, next);
        if (saveCoachingProfile && studentId) {
          const baseProf = activeStudentCoachingProfile || { studentId };
          try {
            saveCoachingProfile({
              ...baseProf,
              studentId,
              dersligTopicStatusMap: (() => {
                try {
                  const cur = localStorage.getItem(topicStorageKey(studentId));
                  return cur ? JSON.parse(cur) : {};
                } catch {
                  return {};
                }
              })(),
              dersligStudyMetaMap: next
            });
          } catch {}
        }
        return next;
      });
    },
    [studentId, saveCoachingProfile, activeStudentCoachingProfile]
  );

  const handleAddCustomStudyResource = useCallback(
    (newRes) => {
      setCustomStudyResources((prev) => {
        const next = [newRes, ...prev];
        saveGlobalStudyResources(activeGrade, next);
        dbSaveGlobalCurriculumResources(activeGrade, next);
        return next;
      });
      showToast('Konu anlatım kaynağı eklendi ve senkronize edildi!', 'success');
    },
    [activeGrade]
  );

  const handleAddBulkCustomStudyResources = useCallback(
    (newList = []) => {
      if (!Array.isArray(newList) || newList.length === 0) return;
      setCustomStudyResources((prev) => {
        const next = [...newList, ...prev];
        saveGlobalStudyResources(activeGrade, next);
        dbSaveGlobalCurriculumResources(activeGrade, next);
        return next;
      });
      showToast(`${newList.length} kaynak toplu olarak eklendi ve senkronize edildi!`, 'success');
    },
    [activeGrade]
  );

  const handleUpdateCustomStudyResource = useCallback(
    (resId, updates) => {
      setCustomStudyResources((prev) => {
        const next = prev.map((r) => (r.id === resId ? { ...r, ...updates, updatedAt: new Date().toISOString() } : r));
        saveGlobalStudyResources(activeGrade, next);
        dbSaveGlobalCurriculumResources(activeGrade, next);
        return next;
      });
      showToast('Kaynak güncellendi!', 'success');
    },
    [activeGrade]
  );

  const handleDeleteCustomStudyResource = useCallback(
    (resId) => {
      setCustomStudyResources((prev) => {
        const next = prev.filter((r) => r.id !== resId);
        saveGlobalStudyResources(activeGrade, next);
        dbSaveGlobalCurriculumResources(activeGrade, next);
        return next;
      });
      showToast('Kaynak kaldırıldı.', 'info');
    },
    [activeGrade]
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState('turkce');
  const [selectedSourceId, setSelectedSourceId] = useState('all'); // 'all' or specific Soru Bankası / Book sourceId
  useEffect(() => {
    setSelectedSourceId('all');
  }, [studentId, activeGrade]);
  const [modalSourceId, setModalSourceId] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'studied' | 'with_tests' | 'solved'
  const [viewMode, setViewMode] = useState(resolvedInitialTab === 'report' ? 'table' : 'cards'); // 'cards' | 'table'
  const [tableScope, setTableScope] = useState('all'); // 'all' (6 ayrı tablo) | 'selected' (tek ders tablosu)
  const [expandedUnits, setExpandedUnits] = useState({}); // default all collapsed
  const [collapsedTables, setCollapsedTables] = useState({});
  const [practiceModalTarget, setPracticeModalTarget] = useState(null);
  const [planModalTarget, setPlanModalTarget] = useState(null);
  const [isExcelModalOpen, setIsExcelModalOpen] = useState(false);

  // Build curriculum lookup maps once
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


  // Prepare searchable pool of active target-grade QuestionBank + ONLY student-assigned Tracked Books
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
        studentId,
        activeStudent,
        users,
        homeworks,
        grades: curData?.grades || [],
        coachingProfile: activeStudentCoachingProfile,
        deletedBookIds: getDeletedBookIds ? getDeletedBookIds() : new Set(),
        targetGrade: activeGrade
      }),
    [
      allQuestions,
      curMaps,
      books,
      bookTests,
      studentId,
      activeStudent,
      users,
      homeworks,
      curData?.grades,
      activeStudentCoachingProfile,
      activeGrade
    ]
  );

  // Active student's completed submissions (strictly excluding deleted books & non-target-grade items)
  const studentSubmissions = useMemo(
    () =>
      filterActiveStudentSubmissions({
        submissions,
        studentId,
        practicePoolById,
        booksById,
        activeBookSourceIds,
        deletedBookKeys,
        targetGrade: activeGrade
      }),
    [submissions, studentId, practicePoolById, booksById, activeBookSourceIds, deletedBookKeys, activeGrade]
  );

  // Index latest completed submission per test ID (including bookTestIds)
  const solvedMap = useMemo(() => {
    const map = new Map();
    studentSubmissions.forEach((sub) => {
      const idList = [
        sub.testId,
        sub.realTestId,
        sub.bookTestId,
        sub.id,
        ...(Array.isArray(sub.bookTestIds) ? sub.bookTestIds : [])
      ];
      idList.forEach((id) => {
        if (!id) return;
        const raw = String(id);
        const clean = raw.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        if (!map.has(raw)) map.set(raw, sub);
        if (!map.has(clean)) map.set(clean, sub);
        const u = toUUID(clean || raw);
        if (u && !map.has(u)) map.set(u, sub);
      });
    });
    return map;
  }, [studentSubmissions]);

  const getSolvedForTest = useCallback(
    (testId) => {
      if (!testId) return null;
      const raw = String(testId);
      const clean = raw.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      return solvedMap.get(raw) || solvedMap.get(clean) || solvedMap.get(toUUID(clean || raw)) || null;
    },
    [solvedMap]
  );

  // All non-exam student submissions indexed by canonical subject key (for true subject totals & unmapped book groups)
  const allSubsBySubject = useMemo(() => {
    const grouped = new Map();
    studentSubmissions.forEach((sub) => {
      if (sub.isExam || sub.isPhysicalExam) return;
      const src = resolveSubmissionSourceFromPool(sub, practicePoolById, booksById);
      const subjRaw = sub.subjectName || sub.subject || src?.sourceName || '';
      const sk = canonicalSubjectKey(subjRaw || sub.testTitle || sub.fullTitle || sub.title || '');
      if (!sk) return;
      if (!grouped.has(sk)) grouped.set(sk, []);
      grouped.get(sk).push(sub);
    });
    return grouped;
  }, [studentSubmissions, practicePoolById, booksById]);

  // Direct student submissions not bound to an active practicePool entry (manual or untagged tests only)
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

  const resolveSubmissionSource = useCallback(
    (sub) => {
      if (!sub) return null;
      const candidateIds = [
        sub.bookTestId,
        sub.realTestId,
        sub.testId,
        ...(Array.isArray(sub.bookTestIds) ? sub.bookTestIds : [])
      ];
      for (const id of candidateIds) {
        if (!id) continue;
        const raw = String(id);
        const clean = cleanTestId(raw);
        const hit = practicePoolById.get(raw) || practicePoolById.get(clean) || practicePoolById.get(toUUID(clean || raw));
        if (hit) {
          return {
            sourceId: hit.sourceId,
            sourceName: hit.sourceName,
            publisher: hit.publisher || ''
          };
        }
      }

      if (sub.bookId) {
        const b = booksById.get(String(sub.bookId)) || booksById.get(toUUID(String(sub.bookId)));
        if (b) {
          return {
            sourceId: makeSourceId(b.title),
            sourceName: String(b.title || '').trim(),
            publisher: b.publisher || ''
          };
        }
      }

      const explicitTitle = String(sub.bookTitle || '').trim();
      if (explicitTitle && explicitTitle !== 'Kitap') {
        return {
          sourceId: makeSourceId(explicitTitle),
          sourceName: explicitTitle,
          publisher: sub.publisher || ''
        };
      }

      const full = String(sub.fullTitle || sub.testTitle || '').trim();
      if (full.includes(' — ')) {
        const prefix = full.split(' — ')[0].trim();
        if (prefix && prefix !== 'Kitap') {
          return {
            sourceId: makeSourceId(prefix),
            sourceName: prefix,
            publisher: ''
          };
        }
      }

      return {
        sourceId: makeSourceId('Dijital Soru Bankası'),
        sourceName: 'Dijital Soru Bankası',
        publisher: ''
      };
    },
    [practicePoolById, booksById]
  );

  const availableSources = useMemo(() => {
    const map = new Map();
    const seenSubPerSource = new Set();
    const upsert = (sourceId, sourceName, publisher, subjectKey, kind, sub = null) => {
      if (!sourceId || !sourceName) return;
      const existing = map.get(sourceId) || {
        sourceId,
        sourceName,
        publisher: publisher || '',
        testCount: 0,
        solvedCount: 0,
        totalQuestions: 0,
        correct: 0,
        wrong: 0,
        subjectKeys: new Set()
      };
      if (!existing.publisher && publisher) existing.publisher = publisher;
      if (subjectKey) existing.subjectKeys.add(subjectKey);
      if (kind === 'test') existing.testCount += 1;
      if (kind === 'sub' && sub) {
        const subUid = `${sourceId}__${sub.id || sub.supabaseId || existing.solvedCount}`;
        if (!seenSubPerSource.has(subUid)) {
          seenSubPerSource.add(subUid);
          existing.solvedCount += 1;
          const st = extractSubStats(sub);
          if (st) {
            existing.totalQuestions += st.totalQuestions;
            existing.correct += st.correct;
            existing.wrong += st.wrong;
          }
        }
      }
      map.set(sourceId, existing);
    };

    allPracticePool.forEach((it) => upsert(it.sourceId, it.sourceName, it.publisher, it.subjectKey, 'test'));
    studentSubmissions.forEach((sub) => {
      if (sub.isExam || sub.isPhysicalExam) return;
      const src = resolveSubmissionSource(sub);
      const sk = canonicalSubjectKey(sub.subjectName || sub.subject || src?.sourceName || '');
      if (src) upsert(src.sourceId, src.sourceName, src.publisher, sk, 'sub', sub);
    });

    return Array.from(map.values())
      .map((entry) => ({
        ...entry,
        successPct: entry.totalQuestions > 0 ? Math.round((entry.correct / entry.totalQuestions) * 100) : null
      }))
      .sort(
        (a, b) => b.solvedCount - a.solvedCount || b.testCount - a.testCount || a.sourceName.localeCompare(b.sourceName, 'tr')
      );
  }, [allPracticePool, studentSubmissions, resolveSubmissionSource]);

  React.useEffect(() => {
    if (selectedSourceId !== 'all' && !availableSources.some((s) => s.sourceId === selectedSourceId)) {
      setSelectedSourceId('all');
    }
  }, [availableSources, selectedSourceId]);

  const practicePool = useMemo(() => {
    if (selectedSourceId === 'all') return allPracticePool;
    return allPracticePool.filter((it) => it.sourceId === selectedSourceId);
  }, [allPracticePool, selectedSourceId]);

  const resolveTestsForNode = useCallback(
    (subjectId, unitName, topicName = '') =>
      resolveTestsInPool(practicePool, subjectId, unitName, topicName),
    [practicePool]
  );

  // Resolve solved question metrics (toplam soru, doğru, yanlış, boş, başarı %, kaynak dağılımı) for an alt başlık & bölüm
  const resolveSolvedForTopic = useCallback(
    (subjectId, unitName, topicName, matches) => {
      const exactSubs = [];
      (matches?.exactTests || []).forEach((t) => {
        const sub = getSolvedForTest(t.id);
        if (sub) exactSubs.push(sub);
      });

      const subjSubs = directSubsBySubject.get(subjectId) || [];
      if (topicName && subjSubs.length > 0) {
        subjSubs.forEach((sub) => {
          if (selectedSourceId !== 'all') {
            const src = resolveSubmissionSource(sub);
            if (!src || src.sourceId !== selectedSourceId) return;
          }
          const candText = sub.topicName || sub.topic || sub.testName || sub.title || '';
          if (isExactSubtopicMatch(topicName, unitName, candText)) {
            exactSubs.push(sub);
          }
        });
      }

      const unitSubs = [];
      (matches?.unitTests || []).forEach((t) => {
        const sub = getSolvedForTest(t.id);
        if (sub) unitSubs.push(sub);
      });

      const availableSourceNames = Array.from(
        new Set((matches?.exactTests || []).map((t) => t.sourceName).filter(Boolean))
      );

      return {
        topicMetrics: summarizeSubmissionsList(exactSubs, resolveSubmissionSource),
        unitMetrics: summarizeSubmissionsList(unitSubs, resolveSubmissionSource),
        availableSourceNames
      };
    },
    [getSolvedForTest, directSubsBySubject, selectedSourceId, resolveSubmissionSource]
  );

  // Build rich subject dataset once (themes -> units -> enrichedTopics with solved stats + subject-level non-duplicated totals)
  const searchNorm = normalizeTr(searchQuery);

  const enrichedSubjects = useMemo(() => {
    const getSubUniqueKey = (s) =>
      String(s?.id || s?.submissionId || `${s?.testId || s?.bookTestId || ''}__${s?.submittedAt || s?.createdAt || ''}`);

    return gradeSubjectsCatalog.map((subj) => {
      let totalTopics = 0;
      let totalUnits = 0;
      let studiedCount = 0;
      let topicsWithSolvedCount = 0;
      const subjectLevelSubs = [];
      const claimedPoolTestIds = new Set();
      const claimedSubKeys = new Set();

      const subjAllSubs = (allSubsBySubject.get(subj.id) || []).filter((sub) => {
        if (selectedSourceId === 'all') return true;
        const src = resolveSubmissionSource(sub);
        return src && src.sourceId === selectedSourceId;
      });

      const themes = subj.themes.map((theme) => {
        const units = theme.units.map((unit) => {
          totalUnits += 1;
          const unitMatches = resolveTestsForNode(subj.id, unit.name, '');
          const uniqueUnitMap = new Map();
          [...unitMatches.exactTests, ...unitMatches.unitTests].forEach((t) => {
            const tid = String(t.id);
            claimedPoolTestIds.add(tid);
            if (!uniqueUnitMap.has(tid)) uniqueUnitMap.set(tid, t);
          });
          const uniqueUnitPool = Array.from(uniqueUnitMap.values());
          const unitTestPoolCount = uniqueUnitPool.length;
          const unitSolvedSubs = [];
          let unitSolvedPoolCount = 0;
          const unitRemainingMap = new Map();

          uniqueUnitPool.forEach((t) => {
            const s = getSolvedForTest(t.id);
            if (s) {
              unitSolvedPoolCount += 1;
              unitSolvedSubs.push(s);
              subjectLevelSubs.push(s);
              claimedSubKeys.add(getSubUniqueKey(s));
            } else {
              const prev = unitRemainingMap.get(t.sourceId) || { sourceId: t.sourceId, sourceName: t.sourceName, count: 0 };
              prev.count += 1;
              unitRemainingMap.set(t.sourceId, prev);
            }
          });

          const enrichedTopics = unit.topics.map((topicName, idx) => {
            totalTopics += 1;
            const topicKey = makeRoadmapTopicKey(activeRoadmap?.id, unit.id, idx);
            const status = topicStatusMap[topicKey] || topicStatusMap[`${unit.id}__${idx}`] || 'pending';
            if (status === 'studied') studiedCount += 1;

            const matches = resolveTestsForNode(subj.id, unit.name, topicName);
            matches.exactTests.forEach((t) => claimedPoolTestIds.add(String(t.id)));
            matches.unitTests.forEach((t) => claimedPoolTestIds.add(String(t.id)));

            const readyCount = matches.exactTests.length + matches.unitTests.length;
            const { topicMetrics, unitMetrics, availableSourceNames } = resolveSolvedForTopic(
              subj.id,
              unit.name,
              topicName,
              matches
            );
            const completionInfo = computeTopicCompletionInfo(
              matches,
              topicMetrics,
              unitMetrics,
              getSolvedForTest
            );

            if (topicMetrics.solvedCount > 0) {
              topicsWithSolvedCount += 1;
              topicMetrics.submissions.forEach((s) => {
                subjectLevelSubs.push(s);
                claimedSubKeys.add(getSubUniqueKey(s));
              });
            }

            return {
              index: idx + 1,
              topicName,
              topicKey,
              status,
              matches,
              readyCount,
              topicMetrics,
              unitMetrics,
              completionInfo,
              availableSourceNames
            };
          });

          const unitStudiedCount = enrichedTopics.filter((t) => t.status === 'studied').length;
          const unitSummary = summarizeSubmissionsList(unitSolvedSubs, resolveSubmissionSource);
          const unitCompletion = {
            total: unitTestPoolCount,
            solved: unitSolvedPoolCount,
            remaining: Math.max(0, unitTestPoolCount - unitSolvedPoolCount),
            remainingSources: Array.from(unitRemainingMap.values())
          };

          return {
            ...unit,
            unitTestPoolCount,
            unitStudiedCount,
            unitSummary,
            unitCompletion,
            enrichedTopics
          };
        });

        return { ...theme, units };
      });

      // Group any active pool tests in this subject that were NOT claimed by any MEB Bölüm/Alt Başlık
      // (e.g. Fasikül-structured books like 5. Sınıf Türkçe CİLT-3 MAX)
      const unclaimedGroupMap = new Map();
      practicePool
        .filter((it) => it.subjectKey === subj.id && !claimedPoolTestIds.has(String(it.id)))
        .forEach((it) => {
          const unitLabel = String(it.topicName || it.unitName || 'Konu Başlığı Dışı Kitap Testleri').trim();
          const gKey = `${it.sourceId}__${normalizeTr(unitLabel)}`;
          const group = unclaimedGroupMap.get(gKey) || {
            id: gKey,
            sourceId: it.sourceId,
            sourceName: it.sourceName,
            publisher: it.publisher || '',
            unitLabel,
            tests: [],
            subs: []
          };
          group.tests.push(it);
          const solvedSub = getSolvedForTest(it.id);
          if (solvedSub) {
            group.subs.push(solvedSub);
            claimedSubKeys.add(getSubUniqueKey(solvedSub));
          }
          unclaimedGroupMap.set(gKey, group);
        });

      // Also include any solved subject submissions not matched to pool or subtopics (so totals match 100%)
      subjAllSubs.forEach((sub) => {
        subjectLevelSubs.push(sub);
        const key = getSubUniqueKey(sub);
        if (claimedSubKeys.has(key)) return;
        const src = resolveSubmissionSource(sub);
        const unitLabel = String(sub.unitTopic || sub.topicName || sub.topic || 'Diğer Çözülen Testler').trim();
        const sourceId = src?.sourceId || 'diger';
        const sourceName = src?.sourceName || 'Soru Bankası';
        const gKey = `${sourceId}__${normalizeTr(unitLabel)}`;
        const group = unclaimedGroupMap.get(gKey) || {
          id: gKey,
          sourceId,
          sourceName,
          publisher: src?.publisher || '',
          unitLabel,
          tests: [],
          subs: []
        };
        group.subs.push(sub);
        claimedSubKeys.add(key);
        unclaimedGroupMap.set(gKey, group);
      });

      const extraBookGroups = Array.from(unclaimedGroupMap.values())
        .map((g) => {
          const metrics = summarizeSubmissionsList(g.subs, resolveSubmissionSource);
          const solvedCount = g.tests.length > 0 ? g.tests.filter((t) => Boolean(getSolvedForTest(t.id))).length : metrics.solvedCount;
          const totalTests = g.tests.length > 0 ? g.tests.length : metrics.solvedCount;
          return {
            id: g.id,
            sourceId: g.sourceId,
            sourceName: g.sourceName,
            publisher: g.publisher,
            unitLabel: g.unitLabel,
            tests: g.tests,
            totalTests,
            solvedTests: solvedCount,
            remainingTests: Math.max(0, totalTests - solvedCount),
            metrics
          };
        })
        .sort((a, b) => b.solvedTests - a.solvedTests || b.totalTests - a.totalTests || a.unitLabel.localeCompare(b.unitLabel, 'tr'));

      const subjectQuizSummary = summarizeSubmissionsList(subjectLevelSubs, resolveSubmissionSource);

      return {
        ...subj,
        totalTopics,
        totalUnits,
        studiedCount,
        topicsWithSolvedCount,
        subjectQuizSummary,
        extraBookGroups,
        themes
      };
    });
  }, [
    topicStatusMap,
    resolveTestsForNode,
    resolveSolvedForTopic,
    getSolvedForTest,
    allSubsBySubject,
    gradeSubjectsCatalog,
    practicePool,
    selectedSourceId,
    resolveSubmissionSource
  ]);

  // Aggregate counts across all 6 subjects
  const subjectStats = useMemo(() => {
    let totalTopics = 0;
    let totalUnits = 0;
    let totalStudied = 0;
    const totalSolvedSubs = [];
    const perSubject = {};

    enrichedSubjects.forEach((subj) => {
      totalTopics += subj.totalTopics;
      totalUnits += subj.totalUnits;
      totalStudied += subj.studiedCount;
      perSubject[subj.id] = {
        totalTopics: subj.totalTopics,
        totalUnits: subj.totalUnits,
        studiedCount: subj.studiedCount,
        topicsWithSolvedCount: subj.topicsWithSolvedCount,
        quizSummary: subj.subjectQuizSummary
      };
      subj.subjectQuizSummary.submissions.forEach((s) => totalSolvedSubs.push(s));
    });

    const overallQuizSummary = summarizeSubmissionsList(totalSolvedSubs, resolveSubmissionSource);
    return { totalTopics, totalUnits, totalStudied, perSubject, overallQuizSummary };
  }, [enrichedSubjects, resolveSubmissionSource]);

  const currentSubject = useMemo(
    () => enrichedSubjects.find((s) => s.id === selectedSubjectId) || enrichedSubjects[0] || null,
    [enrichedSubjects, selectedSubjectId]
  );

  const filterBarSources = useMemo(() => {
    if (!currentSubject) return availableSources;
    const scopeAll = viewMode === 'table' && tableScope === 'all';
    return availableSources.filter(
      (s) => s.sourceId === selectedSourceId || scopeAll || s.subjectKeys.has(currentSubject.id)
    );
  }, [availableSources, viewMode, tableScope, currentSubject, selectedSourceId]);

  const activeSourceLabel = useMemo(() => {
    if (selectedSourceId === 'all') return 'Tüm Soru Bankaları';
    return availableSources.find((s) => s.sourceId === selectedSourceId)?.sourceName || 'Seçili Kaynak';
  }, [selectedSourceId, availableSources]);

  // Next unstudied topic spotlight for active subject
  const nextRecommendedTopic = useMemo(() => {
    if (!currentSubject) return null;
    for (const theme of currentSubject.themes) {
      for (const unit of theme.units) {
        for (let idx = 0; idx < unit.topics.length; idx++) {
          const topicKey = makeRoadmapTopicKey(activeRoadmap?.id, unit.id, idx);
          if (topicStatusMap[topicKey] !== 'studied') {
            return {
              subject: currentSubject,
              theme,
              unit,
              topic: unit.topics[idx],
              topicKey,
              matches: resolveTestsForNode(currentSubject.id, unit.name, unit.topics[idx])
            };
          }
        }
      }
    }
    return null;
  }, [currentSubject, topicStatusMap, resolveTestsForNode]);

  const handleOpenExternalResource = (url, topicKey = null, label = '') => {
    if (topicKey && topicStatusMap[topicKey] !== 'studied') {
      updateTopicStatus(topicKey, 'studying');
    }
    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
    showToast(
      `${label ? `"${label}" için ` : ''}konu çalışma kaynağı açıldı. Çalışınca "Çalıştım" işaretleyip soru çözebilirsiniz!`,
      'info'
    );
  };

  const handleOpenPracticeModal = (subject, theme, unit, topicName = '', topicKey = null) => {
    const matches = resolveTestsForNode(subject.id, unit.name, topicName);
    const primaryPool = matches.exactTests.length > 0 ? matches.exactTests : matches.unitTests;
    if (primaryPool.length === 1 && !isTeacherPreview) {
      navigate(primaryPool[0].route, { state: { from: '/student/konu-takibi' } });
      return;
    }
    setModalSourceId('all');
    setPracticeModalTarget({
      subject,
      theme,
      unit,
      topicName,
      topicKey,
      matches
    });
  };

  const handleOpenStudyModal = useCallback(
    (subject, theme, unit, topicName = '', topicKey = null, currentStatus = null) => {
      setStudyModalTarget({
        subject,
        theme,
        unit,
        topicName,
        topicKey,
        status: currentStatus || (topicKey ? topicStatusMap[topicKey] || 'pending' : 'pending'),
        studyMeta: topicKey ? topicStudyMetaMap[topicKey] || null : null
      });
    },
    [topicStatusMap, topicStudyMetaMap]
  );

  const handleOpenAddToPlanModal = (subject, theme, unit, topicName = '', topicKey = null, remedialMode = false) => {
    const allMatches = resolveTestsInPool(allPracticePool, subject.id, unit.name, topicName);
    setPlanModalTarget({
      subject,
      theme,
      unit,
      topicName,
      topicKey,
      allMatches,
      remedialMode
    });
  };

  const handleConfirmAddToStudyPlan = async ({
    target,
    startYMD,
    endYMD,
    selectedYMD,
    selectedTopics = [],
    includeStudyTask,
    preferredStudySource = null,
    remedialMode = false,
    selectedTests = [],
    manualSources = [],
    manualGoalQuestions = 20
  }) => {
    if (!saveCoachingProfile || !studentId) {
      showToast('Öğrenci çalışma profili bulunamadı.', 'error');
      return;
    }

    const sidStr = String(studentId);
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
      getCoachingProfileForStudent?.(studentId) || { studentId, weeklyProgram: [], topicPool: [] };

    const effectiveStart = startYMD || selectedYMD;
    const effectiveEnd = endYMD || effectiveStart;
    const { updatedWeekly, createdCount } = buildAndScheduleStudyPlanTasks({
      target,
      startYMD: effectiveStart,
      endYMD: effectiveEnd,
      selectedTopics,
      includeStudyTask,
      preferredStudySource,
      remedialMode,
      selectedTests,
      manualSources,
      manualGoalQuestions,
      existingWeeklyProgram: existingProfile?.weeklyProgram,
      idPrefix: remedialMode ? 'rem' : 'dl',
      sourceTag: `${activeGrade}. Sınıf Müfredat Merkezi`
    });

    await saveCoachingProfile({
      ...existingProfile,
      studentId,
      weeklyProgram: updatedWeekly
    });
    refreshCoaching?.(true);

    const rangeDesc = effectiveEnd && effectiveEnd !== effectiveStart
      ? `${effectiveStart} → ${effectiveEnd}`
      : effectiveStart;
    showToast(
      `${activeStudent?.name ? `${activeStudent.name} için ` : ''}${createdCount} görev (${rangeDesc}) Çalışma Planına eklendi!`,
      'success'
    );
  };

  const filterSubjectThemes = useCallback(
    (subj) => {
      if (!subj) return [];
      return subj.themes
        .map((theme) => {
          const units = theme.units
            .map((unit) => {
              const unitMatch = !searchNorm || normalizeTr(`${theme.name} ${unit.name}`).includes(searchNorm);
              const filteredTopics = unit.enrichedTopics.filter((t) => {
                if (searchNorm && !unitMatch && !normalizeTr(t.topicName).includes(searchNorm)) return false;
                if (statusFilter === 'pending' && t.status === 'studied') return false;
                if (statusFilter === 'studied' && t.status !== 'studied') return false;
                if (statusFilter === 'with_tests' && t.readyCount === 0) return false;
                if (statusFilter === 'solved' && t.topicMetrics.solvedCount === 0 && t.unitMetrics.solvedCount === 0) return false;
                if (
                  statusFilter === 'low_score' &&
                  !(t.topicMetrics.solvedCount > 0 && (t.topicMetrics.successPct ?? 100) < 70)
                ) {
                  return false;
                }
                return true;
              });

              if (filteredTopics.length === 0) return null;
              return {
                ...unit,
                enrichedTopics: filteredTopics
              };
            })
            .filter(Boolean);

          if (units.length === 0) return null;
          return { ...theme, units };
        })
        .filter(Boolean);
    },
    [searchNorm, statusFilter]
  );

  const visibleThemes = useMemo(() => filterSubjectThemes(currentSubject), [filterSubjectThemes, currentSubject]);

  const filterExtraBookGroups = useCallback(
    (subj) => {
      const groups = subj?.extraBookGroups || [];
      return groups.filter((g) => {
        if (searchNorm && !normalizeTr(`${g.unitLabel} ${g.sourceName}`).includes(searchNorm)) return false;
        if (statusFilter === 'studied') return false;
        if (statusFilter === 'solved' && g.metrics.solvedCount === 0) return false;
        if (statusFilter === 'with_tests' && g.totalTests === 0) return false;
        if (statusFilter === 'pending' && g.remainingTests === 0 && g.metrics.solvedCount > 0) return false;
        return true;
      });
    },
    [searchNorm, statusFilter]
  );

  const tableSubjects = useMemo(() => {
    const list = tableScope === 'all' ? enrichedSubjects : (currentSubject ? [currentSubject] : []);
    return list
      .map((subj) => {
        const themes = filterSubjectThemes(subj);
        const rows = [];
        themes.forEach((th) => {
          th.units.forEach((u) => {
            u.enrichedTopics.forEach((item) => {
              rows.push({
                theme: th,
                unit: u,
                item
              });
            });
          });
        });
        const extraBookGroups = filterExtraBookGroups(subj);
        return { subject: subj, themes, rows, extraBookGroups };
      })
      .filter(
        (entry) =>
          tableScope === 'selected' ||
          (!searchNorm && statusFilter === 'all') ||
          entry.rows.length > 0 ||
          entry.extraBookGroups.length > 0
      );
  }, [tableScope, enrichedSubjects, currentSubject, filterSubjectThemes, filterExtraBookGroups, searchNorm, statusFilter]);

  const toggleTableCollapse = (subjId) => {
    setCollapsedTables((prev) => ({ ...prev, [subjId]: !prev[subjId] }));
  };

  const jumpUnits = useMemo(() => {
    const arr = [];
    visibleThemes.forEach((th) => {
      th.units.forEach((u) => arr.push({ id: u.id, name: u.name, done: u.unitStudiedCount, total: u.topics.length }));
    });
    return arr;
  }, [visibleThemes]);

  const toggleUnit = (unitId) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  const toggleAllVisibleUnits = () => {
    const anyCollapsed = jumpUnits.some((ju) => !expandedUnits[ju.id]);
    if (anyCollapsed) {
      const allOpen = {};
      jumpUnits.forEach((ju) => {
        allOpen[ju.id] = true;
      });
      setExpandedUnits((prev) => ({ ...prev, ...allOpen }));
    } else {
      const allClosed = {};
      jumpUnits.forEach((ju) => {
        allClosed[ju.id] = false;
      });
      setExpandedUnits((prev) => ({ ...prev, ...allClosed }));
    }
  };

  const progressPct = subjectStats.totalTopics > 0
    ? Math.round((subjectStats.totalStudied / subjectStats.totalTopics) * 100)
    : 0;

  const remedialGapSummary = useMemo(
    () =>
      buildRemedialCandidates({
        enrichedSubjects,
        topicStudyMetaMap,
        thresholdPct: 70
      }),
    [enrichedSubjects, topicStudyMetaMap]
  );

  const questSummary = useMemo(
    () => computeQuestSummary(enrichedSubjects),
    [enrichedSubjects]
  );

  const studyModalResources = useMemo(() => {
    if (!studyModalTarget) return [];
    return resolveStudyResourcesForNode({
      subject: studyModalTarget.subject,
      unit: studyModalTarget.unit,
      topicName: studyModalTarget.topicName,
      topicKey: studyModalTarget.topicKey,
      customResources: customStudyResources,
      summaries,
      curData
    });
  }, [studyModalTarget, customStudyResources, summaries, curData]);

  const studyModalUnitTopics = useMemo(() => {
    const unit = studyModalTarget?.unit;
    if (!unit || !Array.isArray(unit.topics)) return [];
    return unit.topics.map((tName, idx) => ({
      topicName: tName,
      topicKey: makeRoadmapTopicKey(activeRoadmap?.id, unit.id, idx)
    }));
  }, [studyModalTarget?.unit, activeRoadmap?.id]);

  const planModalStudyResources = useMemo(() => {
    if (!planModalTarget) return [];
    return resolveStudyResourcesForNode({
      subject: planModalTarget.subject,
      unit: planModalTarget.unit,
      topicName: planModalTarget.topicName,
      topicKey: planModalTarget.topicKey,
      customResources: customStudyResources,
      summaries,
      curData
    });
  }, [planModalTarget, customStudyResources, summaries, curData]);

  const subjectPoolCount = useMemo(
    () => (currentSubject ? practicePool.filter((it) => it.subjectKey === currentSubject.id).length : 0),
    [practicePool, currentSubject]
  );

  return (
    <PageShell maxWidth="max-w-7xl">
      <div className="flex min-w-0 flex-col gap-5 pb-16">
        {/* Öğretmen / yönetici önizleme çubuğu */}
        {isTeacherPreview && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 sm:flex-row sm:items-center sm:justify-between">
            {!isEmbedded && studentMembers.length > 0 && (
              <label className="flex min-w-0 flex-1 items-center gap-2.5 sm:max-w-md">
                <Eye size={16} className="shrink-0 text-indigo-500" />
                <span className="sr-only">Öğrenci</span>
                <select
                  value={activeStudent?.id || ''}
                  onChange={(e) => {
                    setSelectedStudentId(e.target.value);
                    workspace.selectStudent(e.target.value);
                  }}
                  className="min-h-11 w-full min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-sm font-medium text-[var(--color-text)] outline-none focus:border-indigo-500 sm:min-h-9"
                >
                  {studentMembers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({detectStudentGradeLevel(s, curData?.grades)}. sınıf{s.className ? ` · ${s.className}` : ''})
                    </option>
                  ))}
                </select>
              </label>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setQuickAssignModalOpen(true)}
                className={`${BTN} border border-indigo-500/35 bg-indigo-500/10 text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300`}
              >
                <Users size={15} /> Yol haritası ata
              </button>
              {currentUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => navigate('/admin?tab=curriculum&subtab=roadmaps')}
                  className={`${BTN} border border-[var(--color-border)] text-[var(--color-text)] hover:border-emerald-500`}
                >
                  <Settings size={15} /> Şablonlar
                </button>
              )}
              {!isEmbedded && (
                <button
                  type="button"
                  onClick={() => navigate(currentUser?.role === 'admin' ? '/admin' : '/teacher')}
                  className={`${BTN} border border-[var(--color-border)] text-[var(--color-text)] hover:border-indigo-400`}
                >
                  Yönetim paneli
                </button>
              )}
            </div>
          </div>
        )}

        <PageHeader
          title={activeRoadmap ? activeRoadmap.title : 'Yol haritam'}
          subtitle={
            activeRoadmap
              ? `${activeRoadmap.grade} · konunu seç, kaynaktan çalış, testini çöz`
              : 'Sana atanan ders ve konu yol haritaları burada listelenir.'
          }
          icon="🎓"
          iconGradient="from-indigo-500 via-violet-500 to-cyan-500"
          backTo={isTeacherPreview ? (currentUser?.role === 'admin' ? '/admin' : '/teacher') : '/student-v2'}
          backLabel={isTeacherPreview ? 'Yönetim paneli' : 'Ana sayfa'}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(isTeacherPreview ? '/summaries' : '/student/summaries')}
                className={`${BTN} border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400`}
              >
                <BookOpen size={15} className="text-indigo-500" /> Ders özetleri
              </button>
              <button
                type="button"
                onClick={() => navigate(isTeacherPreview && studentId ? `/my-program?studentId=${studentId}` : '/my-program')}
                className={`${BTN} bg-emerald-600 text-white shadow-sm hover:brightness-110`}
              >
                <CalendarPlus size={15} /> Çalışma planım
              </button>
            </div>
          }
        />

        {/* Yol haritası seçici */}
        {(assignedRoadmaps.length > 1 || (isTeacherPreview && teacherPreviewTemplateMode && roadmaps.length > 0)) && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-sm font-semibold text-[var(--color-text)]">
                {teacherPreviewTemplateMode && assignedRoadmaps.length === 0
                  ? 'Önizleme şablonları (öğrenciye atanmamış)'
                  : `Yol haritaların (${assignedRoadmaps.length})`}
              </span>
              {isTeacherPreview && teacherPreviewTemplateMode && (
                <button
                  type="button"
                  onClick={() => setTeacherPreviewTemplateMode(false)}
                  className="cursor-pointer rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300"
                >
                  Önizlemeyi kapat
                </button>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
              {(teacherPreviewTemplateMode && assignedRoadmaps.length === 0 ? roadmaps : assignedRoadmaps).map((rm) => {
                const st = computeRoadmapStats(rm, topicStatusMap);
                const isSel = activeRoadmap && String(activeRoadmap.id) === String(rm.id);
                return (
                  <button
                    key={rm.id}
                    type="button"
                    aria-pressed={Boolean(isSel)}
                    onClick={() => {
                      setSelectedRoadmapId(rm.id);
                      if (rm.subjects?.[0]?.id) setSelectedSubjectId(rm.subjects[0].id);
                    }}
                    className={`flex min-h-14 w-[230px] shrink-0 cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2 text-left transition ${
                      isSel
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-md'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400'
                    }`}
                  >
                    <Ring pct={st.pct} size={34} stroke={4} light={isSel} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{rm.title}</span>
                      <span className={`block text-xs tabular-nums ${isSel ? 'text-white/80' : 'text-[var(--color-text-muted)]'}`}>
                        {rm.grade} · {st.studiedCount}/{st.totalTopics} konu
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {!activeRoadmap || !currentSubject ? (
          <div className="rounded-3xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] px-5 py-12 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
              <Compass size={28} />
            </div>
            <h3 className="m-0 text-lg font-bold text-[var(--color-text)]">
              {isTeacherPreview
                ? `${activeStudent?.name || 'Bu öğrenci'} için henüz yol haritası atanmamış`
                : 'Sana atanmış bir yol haritası yok'}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[var(--color-text-muted)]">
              {isTeacherPreview
                ? 'Öğrenci tarafında bu ekran boş görünür. Yol haritası şablonu atadığında konu takibi açılır.'
                : 'Öğretmenin bir yol haritası atadığında dersler, üniteler ve konu takibin burada açılır.'}
            </p>
            {isTeacherPreview && (
              <div className="mt-6 flex flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={() => setQuickAssignModalOpen(true)}
                  className={`${BTN} bg-indigo-600 text-white shadow-sm hover:brightness-110`}
                >
                  <Users size={15} /> Bu öğrenciye yol haritası ata
                </button>
                {roadmaps.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTeacherPreviewTemplateMode(true)}
                    className={`${BTN} border border-[var(--color-border)] text-[var(--color-text)] hover:border-indigo-400`}
                  >
                    <Eye size={15} /> Şablonu önizle
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            {/* Sekmeler */}
            <nav className="flex border-b border-[var(--color-border)]" role="tablist" aria-label="Çalışma merkezi">
              {[
                ['curriculum', 'Konu çalış', BookOpen],
                ['remedial', 'Telafi', AlertTriangle],
                ['report', 'Rapor', FileSpreadsheet]
              ].map(([id, label, Icon]) => {
                const on = hubTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => handleChangeHubTab(id)}
                    className={`-mb-px flex min-h-12 flex-1 cursor-pointer items-center justify-center gap-2 border-b-2 px-3 text-sm font-semibold transition sm:flex-none sm:px-6 ${
                      on
                        ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-300'
                        : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    <Icon size={16} /> {label}
                    {id === 'remedial' && remedialGapSummary.counts.total > 0 && (
                      <span className="rounded-full bg-rose-500 px-1.5 text-[11px] font-bold leading-5 text-white">
                        {remedialGapSummary.counts.total}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {hubTab === 'remedial' ? (
          <RemedialLoopTab
            enrichedSubjects={enrichedSubjects}
            topicStudyMetaMap={topicStudyMetaMap}
            isTeacherPreview={isTeacherPreview}
            onOpenStudyModal={handleOpenStudyModal}
            onOpenPracticeModal={handleOpenPracticeModal}
            onOpenRemedialPlanModal={(item) =>
              handleOpenAddToPlanModal(
                item.subject,
                item.theme,
                item.unit,
                item.topicName,
                item.topicKey,
                true
              )
            }
            onGoToTeacherRemedials={isTeacherPreview ? () => navigate('/remedials') : undefined}
          />
            ) : (
              <>
                {hubTab === 'report' ? (
                  <section className="flex flex-col gap-4 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm sm:p-5">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                      <div className="min-w-0">
                        <h2 className="m-0 text-base font-bold text-[var(--color-text)]">
                          {activeStudent?.name || 'Öğrenci'} · {activeGrade}. sınıf başarı ve kaynak raporu
                        </h2>
                        <p className="m-0 mt-1 text-sm text-[var(--color-text-muted)]">
                          Konu durumu, çalışılan kaynaklar ve çözülen soruların başarısını yazdır veya Excel olarak indir.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 lg:flex lg:shrink-0">
                        <button
                          type="button"
                          onClick={() => setIsExcelModalOpen(true)}
                          className={`${BTN} border border-[var(--color-border)] text-[var(--color-text)] hover:border-emerald-500`}
                        >
                          <Printer size={15} /> A4 yazdır
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const exportSubjects = enrichedSubjects.map((subj) => {
                              const rows = [];
                              subj.themes.forEach((th) => {
                                th.units.forEach((u) => {
                                  u.enrichedTopics.forEach((item) => rows.push({ theme: th, unit: u, item }));
                                });
                              });
                              return { subject: subj, rows, extraBookGroups: subj.extraBookGroups || [] };
                            });
                            downloadDersligExcelWorkbook({
                              studentName: activeStudent?.name || 'Öğrenci',
                              className: activeStudent?.className || '',
                              gradeLevel: activeGrade,
                              sourceFilterLabel: activeSourceLabel,
                              statusFilterLabel: 'Tüm Alt Başlıklar',
                              scopeLabel: `${enrichedSubjects.length} Ders Tüm Müfredat`,
                              tableSubjects: exportSubjects
                            });
                            showToast(`${activeStudent?.name || 'Öğrenci'} için Excel (.xls) raporu indirildi.`, 'success');
                          }}
                          className={`${BTN} bg-emerald-600 text-white shadow-sm hover:bg-emerald-700`}
                        >
                          <Download size={15} /> Excel indir
                        </button>
                      </div>
                    </div>

                    <dl className="m-0 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-border)] lg:grid-cols-4">
                      {[
                        [`${activeGrade}. sınıf müfredatı`, `${gradeSubjectsCatalog.length} ders`, `${subjectStats.totalUnits} bölüm · ${subjectStats.totalTopics} alt başlık`],
                        ['Çalışılan alt başlık', `${subjectStats.totalStudied}/${subjectStats.totalTopics}`, `genel ilerleme %${progressPct}`],
                        [`${currentSubject.name} hazır test`, `${subjectPoolCount}`, 'soru bankası ve kitaplar'],
                        [
                          'Çözülen soru',
                          `${subjectStats.overallQuizSummary.totalQuestions}`,
                          subjectStats.overallQuizSummary.totalQuestions > 0
                            ? `${subjectStats.overallQuizSummary.correct}D · ${subjectStats.overallQuizSummary.wrong}Y · %${subjectStats.overallQuizSummary.successPct ?? 0} başarı`
                            : 'önce konuyu çalış, sonra test çöz'
                        ]
                      ].map(([label, value, sub]) => (
                        <div key={label} className="flex flex-col gap-1 bg-[var(--color-surface)] p-3.5">
                          <dt className="text-xs text-[var(--color-text-muted)]">{label}</dt>
                          <dd className="m-0 text-xl font-bold tabular-nums text-[var(--color-text)]">{value}</dd>
                          <dd className="m-0 text-xs text-[var(--color-text-muted)]">{sub}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                ) : (
                  <section
                    className={`overflow-hidden rounded-3xl bg-gradient-to-br ${currentSubject.gradient} p-4 text-white shadow-md sm:p-6`}
                  >
                    {nextRecommendedTopic ? (
                      <div className="flex flex-col gap-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="text-sm text-white/85">
                              {currentSubject.emoji} {currentSubject.name} · {nextRecommendedTopic.unit.name}
                            </div>
                            <div className="mt-3 text-xs font-semibold text-white/75">Sıradaki konun</div>
                            <h3 className="m-0 mt-1 break-words text-xl font-bold leading-snug sm:text-2xl">{nextRecommendedTopic.topic}</h3>
                            <p className="m-0 mt-2 text-sm text-white/85 tabular-nums">
                              {questSummary.completedTopics}/{questSummary.totalTopics} konu tamam
                              {subjectStats.overallQuizSummary.totalQuestions > 0
                                ? ` · soru başarın %${subjectStats.overallQuizSummary.successPct ?? 0}`
                                : ''}
                            </p>
                          </div>
                          <Ring pct={progressPct} size={76} stroke={7} light>
                            <span className="text-base text-white">{progressPct}%</span>
                          </Ring>
                        </div>

                        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenPracticeModal(
                                nextRecommendedTopic.subject,
                                nextRecommendedTopic.theme,
                                nextRecommendedTopic.unit,
                                nextRecommendedTopic.topic,
                                nextRecommendedTopic.topicKey
                              )
                            }
                            className={`${BTN} col-span-2 bg-white text-slate-900 shadow-sm hover:bg-white/90 sm:col-span-1`}
                          >
                            <PlayCircle size={16} /> Test çöz
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleOpenStudyModal(
                                nextRecommendedTopic.subject,
                                nextRecommendedTopic.theme,
                                nextRecommendedTopic.unit,
                                nextRecommendedTopic.topic,
                                nextRecommendedTopic.topicKey
                              )
                            }
                            className={`${BTN} bg-white/20 text-white hover:bg-white/30`}
                          >
                            <BookOpen size={16} /> Kaynağı aç
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              updateTopicStatus(nextRecommendedTopic.topicKey, 'studied');
                              showToast(`"${nextRecommendedTopic.topic}" tamamlandı olarak işaretlendi.`, 'success');
                            }}
                            className={`${BTN} bg-white/20 text-white hover:bg-white/30`}
                          >
                            <Check size={16} /> Tamamladım
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-4">
                        <Ring pct={100} size={64} stroke={7} light>
                          <Check size={24} className="text-white" />
                        </Ring>
                        <div>
                          <div className="text-lg font-bold">{currentSubject.name} dersinde tüm konular tamam</div>
                          <div className="text-sm text-white/85 tabular-nums">
                            {questSummary.completedTopics}/{questSummary.totalTopics} konu · {subjectPoolCount} hazır test
                          </div>
                        </div>
                      </div>
                    )}
                  </section>
                )}

                {/* Ders seçici */}
                <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]" role="tablist" aria-label="Dersler">
                  {gradeSubjectsCatalog.map((subj) => {
                    const isSel = subj.id === currentSubject.id;
                    const st = subjectStats.perSubject[subj.id] || { totalTopics: 0, studiedCount: 0 };
                    const pct = st.totalTopics > 0 ? Math.round((st.studiedCount / st.totalTopics) * 100) : 0;
                    return (
                      <button
                        key={subj.id}
                        type="button"
                        role="tab"
                        aria-selected={isSel}
                        title={`${st.studiedCount}/${st.totalTopics} konu`}
                        onClick={() => {
                          setSelectedSubjectId(subj.id);
                          if (viewMode === 'table' && tableScope === 'all') {
                            const el = document.getElementById(`derslig-table-${subj.id}`);
                            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }
                        }}
                        className={`inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border pl-3.5 pr-2.5 text-sm font-semibold transition ${
                          isSel
                            ? `border-transparent bg-gradient-to-r ${subj.gradient} text-white shadow-md`
                            : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400'
                        }`}
                      >
                        <span>{subj.emoji}</span>
                        <span>{subj.name}</span>
                        <Ring pct={pct} size={26} stroke={3} light={isSel} />
                      </button>
                    );
                  })}
                </div>

                {/* Arama, filtre ve görünüm */}
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <div className="relative min-w-0 flex-1">
                      <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                      <input
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={viewMode === 'table' && tableScope === 'all' ? 'Tüm derslerde konu ara' : `${currentSubject.name} içinde konu ara`}
                        className="min-h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] pl-10 pr-3 text-base font-medium text-[var(--color-text)] outline-none focus:border-indigo-500 sm:min-h-10 sm:text-sm"
                      />
                    </div>
                    <div className="flex gap-2">
                      {filterBarSources.length > 0 && (
                        <select
                          value={selectedSourceId}
                          onChange={(e) => setSelectedSourceId(e.target.value)}
                          aria-label="Soru bankası filtresi"
                          className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-medium text-[var(--color-text)] outline-none focus:border-indigo-500 sm:min-h-10 sm:max-w-[220px]"
                        >
                          <option value="all">Tüm kaynaklar ({filterBarSources.length})</option>
                          {filterBarSources.map((src, sIdx) => (
                            <option key={`${src.id || src.name || "src"}_${sIdx}`} value={src.id}>
                              {src.name} ({src.solvedCount}/{src.totalTests} test)
                            </option>
                          ))}
                        </select>
                      )}
                      <div className="flex shrink-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-0.5">
                        {[
                          ['cards', 'Harita', LayoutGrid],
                          ['table', 'Tablo', Table2]
                        ].map(([id, label, Icon]) => (
                          <button
                            key={id}
                            type="button"
                            aria-pressed={viewMode === id}
                            onClick={() => setViewMode(id)}
                            className={`inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-semibold transition sm:min-h-9 ${
                              viewMode === id ? 'bg-indigo-600 text-white shadow-sm' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                            }`}
                          >
                            <Icon size={15} /> <span className="hidden min-[400px]:inline">{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                      {[
                        ['all', 'Tümü'],
                        ['pending', 'Bekleyen'],
                        ['studied', 'Çalıştım'],
                        ['solved', 'Soru çözülen'],
                        ['low_score', 'Telafi gereken']
                      ].map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          aria-pressed={statusFilter === id}
                          onClick={() => setStatusFilter(id)}
                          className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition ${
                            statusFilter === id
                              ? 'border-indigo-600 bg-indigo-600 text-white'
                              : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-[var(--color-text)]'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                    {viewMode === 'cards' && jumpUnits.length >= 2 && (
                      <button
                        type="button"
                        onClick={toggleAllVisibleUnits}
                        className="min-h-10 shrink-0 cursor-pointer rounded-xl px-3 text-sm font-semibold text-indigo-600 hover:bg-indigo-500/10 dark:text-indigo-300"
                      >
                        {jumpUnits.some((ju) => !expandedUnits[ju.id]) ? 'Tümünü aç' : 'Tümünü kapat'}
                      </button>
                    )}
                  </div>

                  {viewMode === 'table' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-0.5">
                        {[
                          ['all', 'Tüm dersler'],
                          ['selected', currentSubject.name]
                        ].map(([id, label]) => (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setTableScope(id)}
                            className={`min-h-9 cursor-pointer rounded-lg px-3 text-sm font-semibold transition ${
                              tableScope === id ? 'bg-violet-600 text-white' : 'text-[var(--color-text-muted)]'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsExcelModalOpen(true)}
                        className={`${BTN} border border-[var(--color-border)] text-[var(--color-text)] hover:border-emerald-500`}
                      >
                        <Printer size={14} /> Yazdır
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          downloadDersligExcelWorkbook({
                            studentName: activeStudent?.name || 'Öğrenci',
                            className: activeStudent?.className || '',
                            gradeLevel: activeGrade,
                            sourceFilterLabel: activeSourceLabel,
                            statusFilterLabel: statusFilter === 'all' ? 'Tümü' : statusFilter,
                            scopeLabel: tableScope === 'all' ? '6 Ders Ayrı Tablo' : `Sadece ${currentSubject.name}`,
                            tableSubjects
                          });
                          showToast('Görüntülenen tablo Excel (.xls) olarak indirildi.', 'success');
                        }}
                        className={`${BTN} bg-emerald-600 text-white hover:bg-emerald-700`}
                      >
                        <Download size={14} /> Excel
                      </button>
                    </div>
                  )}
                </div>
        {/* Table View (Separate Table Per Subject) OR Card View */}
        {viewMode === 'table' ? (
          tableSubjects.length === 0 ? (
            <EmptyState
              icon="📊"
              title="Tabloda Eşleşen Kayıt Bulunamadı"
              description="Arama metnini veya durum filtresini temizleyerek tüm ders tablolarını görebilirsiniz."
              actionLabel="Filtreleri Temizle"
              onAction={() => {
                setSearchQuery('');
                setStatusFilter('all');
              }}
            />
          ) : (
            <div className="flex flex-col gap-5">
              {tableSubjects.map(({ subject: tblSubj, rows, extraBookGroups = [] }) => {
                const isTableCollapsed = collapsedTables[tblSubj.id] === true;
                const tblStats = buildSubjectExcelStats(tblSubj, rows);
                const subjSummary = tblSubj.subjectQuizSummary;
                const subjSuccess = getSuccessMeta(subjSummary.successPct);

                return (
                  <DersligSubjectTable
                    key={tblSubj.id}
                    tblSubj={tblSubj}
                    rows={rows}
                    extraBookGroups={extraBookGroups}
                    tblStats={tblStats}
                    subjSummary={subjSummary}
                    subjSuccess={subjSuccess}
                    selectedSourceId={selectedSourceId}
                    onSelectSourceId={setSelectedSourceId}
                    isTableCollapsed={isTableCollapsed}
                    onToggleCollapse={toggleTableCollapse}
                    autoExpandAll={Boolean(searchNorm) || statusFilter !== 'all'}
                    topicStudyMetaMap={topicStudyMetaMap}
                    onToggleTopicStudied={updateTopicStatus}
                    onOpenStudyModal={handleOpenStudyModal}
                    onOpenPracticeModal={handleOpenPracticeModal}
                    onOpenAddToPlanModal={handleOpenAddToPlanModal}
                    onOpenExtraGroupModal={(subj, eg) => {
                      setModalSourceId('all');
                      setPracticeModalTarget({
                        subject: subj,
                        theme: { name: eg.sourceName },
                        unit: { id: eg.id, name: eg.unitLabel, url: subj.url },
                        topicName: eg.unitLabel,
                        topicKey: null,
                        matches: { exactTests: eg.tests, unitTests: [], subjectTests: [] }
                      });
                    }}
                  />
                );
              })}
            </div>
          )
        ) : visibleThemes.length === 0 ? (
          <EmptyState
            icon="🔍"
            title="Eşleşen Alt Başlık Bulunamadı"
            description="Arama metnini veya durum filtresini sıfırlayarak tüm bölüm ve alt başlıkları görebilirsiniz."
            actionLabel="Filtreleri Temizle"
            onAction={() => {
              setSearchQuery('');
              setStatusFilter('all');
            }}
          />
        ) : (
          <QuestSubjectStageMap
            visibleThemes={visibleThemes}
            currentSubject={currentSubject}
            expandedUnits={expandedUnits}
            searchNorm={searchNorm}
            topicStudyMetaMap={topicStudyMetaMap}
            onToggleUnit={toggleUnit}
            onToggleTopicStudied={(tk, nextStatus, topicTitle) => {
              updateTopicStatus(tk, nextStatus);
              if (nextStatus === 'studied') {
                showToast(`"${topicTitle}" tamamlandı! +20 XP kazandın.`, 'success');
              }
            }}
            onOpenStudyModal={handleOpenStudyModal}
            onOpenPracticeModal={handleOpenPracticeModal}
            onOpenAddToPlanModal={handleOpenAddToPlanModal}
          />
        )}
              </>
            )}
          </>
        )}
      </div>

      {/* Teacher/Admin Quick Assign Roadmap Modal */}
      {isTeacherPreview && (
        <Modal
          isOpen={quickAssignModalOpen}
          onClose={() => setQuickAssignModalOpen(false)}
          title={`Yol Haritası Ata — ${activeStudent?.name || 'Öğrenci'}`}
          subtitle="Seçili yol haritaları bu öğrenciye açılır; işareti kaldırılanları öğrenci göremez."
          icon={Users}
          iconGradient="from-indigo-500 to-violet-600"
          maxWidth="max-w-lg"
          footer={
            <button
              type="button"
              onClick={() => setQuickAssignModalOpen(false)}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-xs font-black text-white"
            >
              Tamam
            </button>
          }
        >
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {roadmaps.length === 0 ? (
              <p className="text-xs font-bold text-[var(--color-text-muted)]">
                Henüz Admin panelinde yol haritası şablonu oluşturulmamış.
              </p>
            ) : (
              roadmaps.map((rm) => {
                const isAssgn = assignedRoadmaps.some((a) => String(a.id) === String(rm.id));
                const st = computeRoadmapStats(rm, topicStatusMap);
                return (
                  <button
                    key={rm.id}
                    type="button"
                    onClick={async () => {
                      await toggleStudentRoadmapAssignment(rm.id, activeStudent?.id, !isAssgn);
                      showToast(
                        !isAssgn ? `"${rm.title}" öğrenciye atandı` : `"${rm.title}" ataması kaldırıldı`,
                        'info'
                      );
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                      isAssgn
                        ? 'border-indigo-500 bg-indigo-500/10'
                        : 'border-[var(--color-border)] bg-[var(--color-bg)] hover:border-indigo-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-black text-[var(--color-text)]">{rm.title}</div>
                      <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                        {rm.grade} · {rm.publisher} · {st.totalSubjects} Ders · {st.totalTopics} Konu
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-xl px-3 py-1 text-[11px] font-black ${
                        isAssgn
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {isAssgn ? '✓ Atandı' : '+ Ata'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </Modal>
      )}

      {/* Practice Launcher Modal */}
      <Modal
        isOpen={Boolean(practiceModalTarget)}
        onClose={() => setPracticeModalTarget(null)}
        title={practiceModalTarget?.topicName || practiceModalTarget?.unit?.name || 'Soru Çöz'}
        subtitle={
          practiceModalTarget
            ? `${practiceModalTarget.subject.name} • ${practiceModalTarget.unit.name}`
            : ''
        }
        icon={FileQuestion}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-2xl"
        footer={
          practiceModalTarget && (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <button
                type="button"
                onClick={() => {
                  const targetCopy = practiceModalTarget;
                  setPracticeModalTarget(null);
                  handleOpenStudyModal(
                    targetCopy.subject,
                    targetCopy.theme,
                    targetCopy.unit,
                    targetCopy.topicName,
                    targetCopy.topicKey
                  );
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-extrabold text-sky-600 dark:text-sky-300"
              >
                <BookOpen size={13} /> Konu Kaynaklarını Aç
              </button>
              <div className="flex items-center gap-2">
                {isTeacherPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeModalTarget(null);
                      navigate('/questions');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-300"
                  >
                    <PlusCircle size={13} /> Soru Bankasına Git
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPracticeModalTarget(null)}
                  className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-bold text-[var(--color-text)]"
                >
                  Kapat
                </button>
              </div>
            </div>
          )
        }
      >
        {practiceModalTarget && (() => {
          const { exactTests = [], unitTests = [], subjectTests = [] } = practiceModalTarget.matches || {};
          const modalSourcesMap = new Map();
          [...exactTests, ...unitTests, ...subjectTests].forEach((it) => {
            if (!it?.sourceId) return;
            modalSourcesMap.set(it.sourceId, { sourceId: it.sourceId, sourceName: it.sourceName });
          });
          const modalSources = Array.from(modalSourcesMap.values());
          const filterModalList = (arr) =>
            modalSourceId === 'all' ? arr : arr.filter((it) => it.sourceId === modalSourceId);

          const filteredExact = filterModalList(exactTests);
          const filteredUnit = filterModalList(unitTests);
          const filteredSubject = filterModalList(subjectTests);

          const renderTestGroup = (groupTitle, items) => {
            if (!items.length) return null;
            return (
              <div className="flex flex-col gap-2">
                <h4 className="m-0 text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                  {groupTitle}
                </h4>
                {items.map((item, itemIdx) => {
                  const solvedSub = getSolvedForTest(item.id);
                  const subStats = extractSubStats(solvedSub);
                  const scorePct = subStats?.pct ?? null;

                  return (
                    <div
                      key={`${item.kind}_${item.id}_${itemIdx}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-black ${
                              item.kind === 'question_bank'
                                ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            }`}
                          >
                            {item.kind === 'question_bank' ? 'Soru Bankası' : 'Kitap Testi'}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md border border-violet-500/25 bg-violet-500/10 px-2 py-0.5 text-[10px] font-extrabold text-violet-700 dark:text-violet-200 truncate max-w-[260px]">
                            📚 {item.sourceName}
                            {item.publisher ? ` · ${item.publisher}` : ''}
                          </span>
                        </div>
                        <div className="mt-1 text-xs sm:text-sm font-extrabold text-[var(--color-text)] truncate">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                          📝 {item.questionCount} Soru
                          {item.topicName ? ` · ${item.topicName}` : ''}
                          {subStats ? ` · ${subStats.correct}D ${subStats.wrong}Y` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {solvedSub && scorePct !== null && (
                          <span className={`rounded-lg px-2.5 py-1 text-xs font-black ${getSuccessMeta(scorePct).badgeClass}`}>
                            %{scorePct}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const url = item.route;
                            setPracticeModalTarget(null);
                            navigate(url, { state: { from: '/student/konu-takibi' } });
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
                        >
                          <PlayCircle size={14} /> {solvedSub ? 'İncele / Çöz' : 'Testi Başlat'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          };

          const hasAnyMatch = filteredExact.length > 0 || filteredUnit.length > 0 || filteredSubject.length > 0;

          return (
            <div className="flex flex-col gap-4">
              {selectedSourceId !== 'all' && (
                <div className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-xs font-bold text-violet-700 dark:text-violet-200 flex items-center justify-between gap-2">
                  <span>📚 Aktif Soru Bankası Filtresi: <strong>{activeSourceLabel}</strong></span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextMatches = allPracticePool.length > 0 ? practiceModalTarget : null;
                      setSelectedSourceId('all');
                      if (nextMatches) setPracticeModalTarget(null);
                    }}
                    className="cursor-pointer underline font-extrabold"
                  >
                    Filtreyi Kaldır
                  </button>
                </div>
              )}

              {modalSources.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-black text-[var(--color-text-muted)] mr-1">Kaynak Seç:</span>
                  <button
                    type="button"
                    onClick={() => setModalSourceId('all')}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold border ${
                      modalSourceId === 'all'
                        ? 'bg-violet-600 text-white border-violet-600'
                        : 'bg-[var(--color-surface-hover)] text-[var(--color-text)] border-[var(--color-border)]'
                    }`}
                  >
                    Tümü ({exactTests.length + unitTests.length + subjectTests.length})
                  </button>
                  {modalSources.map((ms) => (
                    <button
                      key={ms.sourceId}
                      type="button"
                      onClick={() => setModalSourceId(ms.sourceId)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold border max-w-[200px] truncate ${
                        modalSourceId === ms.sourceId
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-[var(--color-surface-hover)] text-[var(--color-text)] border-[var(--color-border)]'
                      }`}
                    >
                      {ms.sourceName}
                    </button>
                  ))}
                </div>
              )}

              {filteredExact.length === 0 && filteredUnit.length === 0 && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                  Bu alt başlık için henüz doğrudan etiketlenmiş bir Soru Bankası testi bulunamadı.
                  {filteredSubject.length > 0
                    ? ' Aşağıda aynı dersteki hazır testleri çözebilir veya Çalışma Odasında kendi soru hedefinizi başlatabilirsiniz.'
                    : ' Soru Bankasından bu konu adıyla test eklediğinizde burada otomatik olarak listelenir.'}
                </div>
              )}

              {renderTestGroup('🎯 Konuyla Tam Eşleşen Testler', filteredExact)}
              {renderTestGroup('📚 Aynı Bölüm / Ünite Testleri', filteredUnit)}
              {renderTestGroup(`📖 ${practiceModalTarget.subject.name} Havuzundaki Diğer Testler`, filteredSubject)}

              {!hasAnyMatch && (
                <div className="flex flex-wrap items-center justify-center gap-2 py-4">
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeModalTarget(null);
                      navigate('/study-room');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-white"
                  >
                    <Headphones size={14} /> Çalışma Odasında Çöz
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeModalTarget(null);
                      navigate('/student/books');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
                  >
                    <BookOpen size={14} /> Kitaplarıma Git
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>

      {/* Add Both Konu Study + Multi-Book Practice to Student Study Plan */}
      <AddToStudyPlanModal
        isOpen={Boolean(planModalTarget)}
        onClose={() => setPlanModalTarget(null)}
        target={planModalTarget}
        subjectSources={
          planModalTarget
            ? availableSources.filter((s) => s.subjectKeys.has(planModalTarget.subject.id))
            : []
        }
        studyResources={planModalStudyResources}
        initialSelectedSourceId={selectedSourceId}
        studentName={activeStudent?.name || ''}
        getSolvedForTest={getSolvedForTest}
        onConfirmAdd={handleConfirmAddToStudyPlan}
        onGoToProgram={() =>
          navigate(isTeacherPreview && studentId ? `/my-program?studentId=${studentId}` : '/my-program')
        }
      />

      {/* Multi-Source Konu Çalışma & Kaynak Yönetimi Modal */}
      <TopicStudyResourceModal
        isOpen={Boolean(studyModalTarget)}
        onClose={() => setStudyModalTarget(null)}
        target={studyModalTarget}
        unitTopics={studyModalUnitTopics}
        resources={studyModalResources}
        onOpenExternalSource={(res, t) => {
          handleOpenExternalResource(res.url, t.topicKey, t.topicName || res.title);
          if (t.topicKey) {
            setTopicStudyMetaMap((prev) => {
              const next = {
                ...prev,
                [t.topicKey]: {
                  ...(prev[t.topicKey] || {}),
                  status: prev[t.topicKey]?.status === 'studied' ? 'studied' : 'studying',
                  sourceType: res.type,
                  sourceLabel: res.title
                }
              };
              saveStudentStudyMetaMap(studentId, next);
              return next;
            });
          }
        }}
        onNavigateInternalSummary={(res) => {
          setStudyModalTarget(null);
          navigate(res.route || '/student/summaries');
        }}
        onMarkStudiedWithSource={(t, res) => {
          if (!t?.topicKey) return;
          updateTopicStatus(t.topicKey, 'studied', res);
          setStudyModalTarget((prev) =>
            prev ? { ...prev, status: 'studied', studyMeta: { status: 'studied', sourceType: res.type, sourceLabel: res.title } } : prev
          );
          showToast(`"${t.topicName}" çalışıldı olarak işaretlendi (${res.title}).`, 'success');
        }}
        onUnmarkStudied={(tk) => {
          if (!tk) return;
          updateTopicStatus(tk, null);
          setStudyModalTarget((prev) => (prev ? { ...prev, status: 'pending', studyMeta: null } : prev));
        }}
        onAddCustomResource={handleAddCustomStudyResource}
        onAddBulkCustomResources={handleAddBulkCustomStudyResources}
        onUpdateCustomResource={handleUpdateCustomStudyResource}
        onDeleteCustomResource={handleDeleteCustomStudyResource}
        onProceedToPractice={() => {
          if (!studyModalTarget) return;
          handleOpenPracticeModal(
            studyModalTarget.subject,
            studyModalTarget.theme,
            studyModalTarget.unit,
            studyModalTarget.topicName,
            studyModalTarget.topicKey
          );
        }}
      />

      {/* Printable Excel Grid Preview & Export Modal */}
      <DersligExcelPrintModal
        isOpen={isExcelModalOpen}
        onClose={() => setIsExcelModalOpen(false)}
        studentName={activeStudent?.name || 'Öğrenci'}
        className={activeStudent?.className || ''}
        gradeLevel={activeGrade}
        enrichedSubjects={enrichedSubjects}
        currentSubject={currentSubject}
        sourceFilterLabel={activeSourceLabel}
      />
    </PageShell>
  );
}