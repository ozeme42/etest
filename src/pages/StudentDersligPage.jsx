import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ExternalLink,
  BookOpen,
  CheckCircle2,
  Clock,
  PlayCircle,
  Search,
  ChevronDown,
  ChevronRight,
  Layers,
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
  Library,
  CalendarPlus,
  FileSpreadsheet,
  Printer,
  Download,
  AlertTriangle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useQuestionBank } from '../context/QuestionBankContext';
import { useTrackedBooks, getDeletedBookIds } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { useHomework } from '../context/HomeworkContext';
import { useCoaching } from '../context/CoachingContext';
import { useSummaries } from '../context/SummaryContext';
import {
  toUUID,
  dbGetGlobalCurriculumResources,
  dbSaveGlobalCurriculumResources
} from '../services/supabaseService';
import { PageShell, PageHeader, StatCard, EmptyState } from '../components/v2';
import Modal from '../components/ui/Modal';
import { showToast } from '../components/ui/Toast';
import { DERSLIG_5_SUBJECTS } from '../data/derslig5Curriculum';
import { buildGrade6SubjectsFromDb } from '../data/derslig6Curriculum';
import BookshelfCarousel from '../components/derslig/BookshelfCarousel';
import AddToStudyPlanModal from '../components/derslig/AddToStudyPlanModal';
import DersligExcelPrintModal from '../components/derslig/DersligExcelPrintModal';
import TopicStudyResourceModal from '../components/derslig/TopicStudyResourceModal';
import RemedialLoopTab from '../components/derslig/RemedialLoopTab';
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
  getStudySourceTypeMeta,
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
    if (isTeacherPreview && urlStudentId) {
      setSelectedStudentId(urlStudentId);
      try {
        localStorage.setItem('etest_selected_student_id', urlStudentId);
      } catch {}
    }
  }, [isTeacherPreview, urlStudentId]);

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
  const [manualGrade, setManualGrade] = useState(null);
  React.useEffect(() => {
    setManualGrade(null);
  }, [studentId]);
  const activeGrade = isTeacherPreview ? manualGrade || autoGrade : autoGrade;

  const gradeSubjectsCatalog = useMemo(
    () => (activeGrade === 6 ? buildGrade6SubjectsFromDb(curData) : DERSLIG_5_SUBJECTS),
    [activeGrade, curData]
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

  // Reload progress & study metadata when switching student or grade
  useEffect(() => {
    try {
      const saved = localStorage.getItem(topicStorageKey(studentId));
      setTopicStatusMap(saved ? JSON.parse(saved) : {});
    } catch {
      setTopicStatusMap({});
    }
    setTopicStudyMetaMap(loadStudentStudyMetaMap(studentId));
  }, [studentId]);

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
        return next;
      });
    },
    [studentId]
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

  const [selectedSubjectId, setSelectedSubjectId] = useState(DERSLIG_5_SUBJECTS[0].id);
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
            const topicKey = `${unit.id}__${idx}`;
            const status = topicStatusMap[topicKey] || 'pending';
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
    () => enrichedSubjects.find((s) => s.id === selectedSubjectId) || enrichedSubjects[0],
    [enrichedSubjects, selectedSubjectId]
  );

  const filterBarSources = useMemo(() => {
    const scopeAll = viewMode === 'table' && tableScope === 'all';
    return availableSources.filter(
      (s) => s.sourceId === selectedSourceId || scopeAll || s.subjectKeys.has(currentSubject.id)
    );
  }, [availableSources, viewMode, tableScope, currentSubject.id, selectedSourceId]);

  const activeSourceLabel = useMemo(() => {
    if (selectedSourceId === 'all') return 'Tüm Soru Bankaları';
    return availableSources.find((s) => s.sourceId === selectedSourceId)?.sourceName || 'Seçili Kaynak';
  }, [selectedSourceId, availableSources]);

  // Next unstudied topic spotlight for active subject
  const nextRecommendedTopic = useMemo(() => {
    for (const theme of currentSubject.themes) {
      for (const unit of theme.units) {
        for (let idx = 0; idx < unit.topics.length; idx++) {
          const topicKey = `${unit.id}__${idx}`;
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
    const list = tableScope === 'all' ? enrichedSubjects : [currentSubject];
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

  const scrollToUnit = (unitId) => {
    setExpandedUnits((prev) => ({ ...prev, [unitId]: true }));
    setTimeout(() => {
      const el = document.getElementById(`derslig-unit-${unitId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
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
    () => practicePool.filter((it) => it.subjectKey === currentSubject.id).length,
    [practicePool, currentSubject.id]
  );

  return (
    <PageShell maxWidth="max-w-7xl">
      <div className="flex flex-col gap-5 pb-12">
        {/* Top Control Strip: Locked Grade for Students • Grade Switcher + Student Selector for Teachers/Admins */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-3.5 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-[var(--color-text-muted)] shrink-0">Sınıf Düzeyi:</span>
            {isTeacherPreview ? (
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
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1 text-xs font-black text-white shadow-xs">
                🎓 {activeGrade}. Sınıf Müfredatı
              </span>
            )}
            {activeGrade === 6 && (
              <span className="hidden sm:inline-block rounded-md bg-emerald-500/12 px-2 py-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-300">
                Veritabanı Müfredatı Aktif
              </span>
            )}
            {!isTeacherPreview && (
              <span className="hidden sm:inline-block text-[11px] font-bold text-[var(--color-text-muted)]">
                · Kayıtlı sınıfına göre otomatik gösterilir
              </span>
            )}
          </div>

          {isTeacherPreview && studentMembers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1 justify-end">
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-indigo-500">
                <Eye size={14} />
                Öğrenci Yönetimi:
              </span>
              <select
                value={activeStudent?.id || ''}
                onChange={(e) => {
                  setSelectedStudentId(e.target.value);
                  try {
                    localStorage.setItem('etest_selected_student_id', e.target.value);
                  } catch {}
                }}
                className="min-w-[160px] max-w-xs flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
              >
                {studentMembers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({detectStudentGradeLevel(s, curData?.grades)}. Sınıf{s.className ? ` · ${s.className}` : ''})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => navigate(currentUser?.role === 'admin' ? '/admin' : '/teacher')}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--color-text)] hover:border-indigo-400"
                title="Öğretmen panelinde öğrenci listesine dön veya sınıf değiştir"
              >
                Öğretmen Paneli
              </button>
            </div>
          )}
        </div>

        <PageHeader
          title={`Konu, Kaynak & Başarı Takibi · ${activeGrade}. Sınıf`}
          subtitle={
            activeGrade === 6
              ? 'Veritabanı Müfredatı · Seçili kaynaktan konuyu çalış • Kendi Soru Bankandan çöz • Kaynak & Başarı durumunu takip et'
              : 'Sınıf Müfredatı · Seçili kaynaktan konuyu çalış • Kendi Soru Bankandan çöz • Kaynak & Başarı durumunu takip et'
          }
          icon="🎓"
          iconGradient="from-indigo-500 via-violet-500 to-cyan-500"
          backTo={isTeacherPreview ? (currentUser?.role === 'admin' ? '/admin' : '/teacher') : '/student-v2'}
          backLabel={isTeacherPreview ? 'Yönetim Paneli' : 'Ana Sayfa'}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(isTeacherPreview ? '/summaries' : '/student/summaries')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-300 transition hover:bg-indigo-500/20"
              >
                <BookOpen size={14} /> Ders Özetleri
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate(isTeacherPreview && studentId ? `/my-program?studentId=${studentId}` : '/my-program')
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 py-2 text-xs font-extrabold text-emerald-600 dark:text-emerald-300 transition hover:bg-emerald-500/20"
              >
                <CalendarPlus size={14} /> Çalışma Planım
              </button>
              <button
                type="button"
                onClick={() => navigate('/study-room')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
              >
                <Headphones size={14} /> Çalışma Odası
              </button>
            </div>
          }
        />

        {/* 3-Tab Derslig Study Center Navigation */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => handleChangeHubTab('curriculum')}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-black transition ${
              hubTab === 'curriculum'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
            }`}
          >
            <BookOpen size={15} /> Konu Çalış &amp; Soru Çöz
          </button>

          <button
            type="button"
            onClick={() => handleChangeHubTab('remedial')}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-black transition ${
              hubTab === 'remedial'
                ? 'bg-gradient-to-r from-rose-600 to-amber-600 text-white shadow-sm'
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
            }`}
          >
            <AlertTriangle size={15} /> Eksikler &amp; Telafi
            {remedialGapSummary.counts.total > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.2 text-[10px] font-black ${
                  hubTab === 'remedial'
                    ? 'bg-white/25 text-white'
                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                }`}
              >
                {remedialGapSummary.counts.total}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleChangeHubTab('report')}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-black transition ${
              hubTab === 'report'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
            }`}
          >
            <FileSpreadsheet size={15} /> Excel &amp; Başarı Raporu
          </button>
        </div>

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
            {hubTab === 'report' && (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/8 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs sm:text-sm font-black text-[var(--color-text)]">
                    📊 {activeStudent?.name || 'Öğrenci'} · {activeGrade}. Sınıf Ders Bazlı Başarı &amp; Kaynak Raporu
                  </div>
                  <div className="text-[11px] font-bold text-[var(--color-text-muted)]">
                    Konu çalışma durumu, çalışılan kaynak, çözülen soru bankaları ve başarı yüzdelerini tek tıkla yazdırın veya Excel indirin.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsExcelModalOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-[var(--color-surface)] px-3.5 py-2 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15"
                  >
                    <Printer size={14} /> A4 Önizle &amp; Yazdır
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
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700"
                  >
                    <FileSpreadsheet size={14} /> Excel (.xls) İndir
                  </button>
                </div>
              </div>
            )}

        {/* 4 KPI StatCards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatCard
            label={`${activeGrade}. Sınıf Müfredatı`}
            value={`${gradeSubjectsCatalog.length} Ders`}
            subtext={`${subjectStats.totalUnits} Bölüm • ${subjectStats.totalTopics} Alt Başlık`}
            icon={<BookOpen size={18} />}
            tone="indigo"
          />
          <StatCard
            label="Çalışılan Alt Başlık"
            value={`${subjectStats.totalStudied} / ${subjectStats.totalTopics}`}
            subtext={`Genel ilerleme %${progressPct}`}
            icon={<CheckCircle2 size={18} />}
            tone="emerald"
            progressPct={progressPct}
          />
          <StatCard
            label={`${currentSubject.name} Hazır Test`}
            value={`${subjectPoolCount} Test`}
            subtext={`Soru Bankası + ${activeGrade}. Sınıf Kitapları`}
            icon={<FileQuestion size={18} />}
            tone="sky"
          />
          <StatCard
            label="Çözülen Soru & Başarı"
            value={
              subjectStats.overallQuizSummary.totalQuestions > 0
                ? `${subjectStats.overallQuizSummary.totalQuestions} Soru`
                : '0 Soru'
            }
            subtext={
              subjectStats.overallQuizSummary.totalQuestions > 0
                ? `${subjectStats.overallQuizSummary.correct}D · ${subjectStats.overallQuizSummary.wrong}Y · %${subjectStats.overallQuizSummary.successPct ?? 0} Başarı`
                : '1. Konu Kaynağı → 2. Soru Bankasından Çöz'
            }
            icon={<Sparkles size={18} />}
            tone="rose"
            progressPct={subjectStats.overallQuizSummary.successPct ?? undefined}
          />
        </div>

        {/* 3-Step Guided Workflow Legend (Only on main curriculum tab) */}
        {hubTab === 'curriculum' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div className="rounded-2xl border border-sky-500/25 bg-sky-500/[0.06] px-3.5 py-2.5 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-xs font-black text-white">
                1
              </span>
              <div className="min-w-0">
                <div className="text-xs font-black text-[var(--color-text)]">Kaynaktan Konu Çalış</div>
                <div className="text-[10px] font-bold text-[var(--color-text-muted)] truncate">
                  YouTube · EBA · Konu Kitabı · Ders Özeti ekle &amp; işaretle
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.06] px-3.5 py-2.5 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-xs font-black text-white">
                2
              </span>
              <div className="min-w-0">
                <div className="text-xs font-black text-[var(--color-text)]">Atanan Soru Bankandan Çöz</div>
                <div className="text-[10px] font-bold text-[var(--color-text-muted)] truncate">
                  Sadece sana atanan kitaplardan konu testlerini çöz
                </div>
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] px-3.5 py-2.5 flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-xs font-black text-white">
                3
              </span>
              <div className="min-w-0">
                <div className="text-xs font-black text-[var(--color-text)]">Başarı &amp; Eksik Telafisi</div>
                <div className="text-[10px] font-bold text-[var(--color-text-muted)] truncate">
                  Netlerini gör, düşük puanları tek tıkla telafi planına ekle
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Subject Tabs with Live Progress Bars */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {gradeSubjectsCatalog.map((subj) => {
            const isSel = subj.id === currentSubject.id;
            const st = subjectStats.perSubject[subj.id] || { totalTopics: 0, studiedCount: 0, totalUnits: 0 };
            const subjPct = st.totalTopics > 0 ? Math.round((st.studiedCount / st.totalTopics) * 100) : 0;
            const subjTestCnt = practicePool.filter((it) => it.subjectKey === subj.id).length;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => {
                  setSelectedSubjectId(subj.id);
                  if (viewMode === 'table' && tableScope === 'all') {
                    const el = document.getElementById(`derslig-table-${subj.id}`);
                    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className={`group flex flex-col gap-2 cursor-pointer rounded-2xl border p-3 text-left transition-all ${
                  isSel
                    ? `border-transparent bg-gradient-to-br ${subj.gradient} text-white shadow-md -translate-y-0.5`
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/60 hover:-translate-y-0.5 hover:shadow-sm'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-xl leading-none shrink-0">{subj.emoji}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                      isSel
                        ? 'bg-white/20 text-white'
                        : subjTestCnt > 0
                        ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300'
                        : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    {subjTestCnt > 0 ? `${subjTestCnt} Test` : `${st.totalUnits} Böl.`}
                  </span>
                </div>
                <div className="min-w-0 w-full">
                  <div className={`truncate text-xs sm:text-sm font-black ${isSel ? 'text-white' : 'text-[var(--color-text)]'}`}>
                    {subj.name}
                  </div>
                  <div className={`mt-0.5 flex items-center justify-between text-[10px] font-bold ${isSel ? 'text-white/90' : 'text-[var(--color-text-muted)]'}`}>
                    <span>{st.studiedCount}/{st.totalTopics} Konu</span>
                    <span>%{subjPct}</span>
                  </div>
                  <div className={`mt-1.5 h-1.5 w-full rounded-full overflow-hidden ${isSel ? 'bg-white/25' : 'bg-[var(--color-surface-hover)]'}`}>
                    <div
                      className={`h-full rounded-full transition-all ${isSel ? 'bg-white' : 'bg-gradient-to-r from-emerald-500 to-teal-400'}`}
                      style={{ width: `${subjPct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quick Continue Recommended Subtopic Spotlight */}
        {nextRecommendedTopic && (
          <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-600/12 via-violet-600/10 to-cyan-600/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 shadow-sm">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Target size={20} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-600 text-white">
                    Sıradaki Alt Başlık
                  </span>
                  <span className="text-[11px] font-bold text-[var(--color-text-muted)] truncate">
                    {nextRecommendedTopic.theme.name} › {nextRecommendedTopic.unit.name}
                  </span>
                </div>
                <h3 className="m-0 mt-1 text-sm sm:text-base font-black text-[var(--color-text)] truncate">
                  {nextRecommendedTopic.topic}
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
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
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
              >
                <BookOpen size={13} /> 1. Konu Çalış (Kaynaklar)
              </button>
              <button
                type="button"
                onClick={() => {
                  updateTopicStatus(nextRecommendedTopic.topicKey, 'studied');
                  showToast(`"${nextRecommendedTopic.topic}" çalışıldı olarak işaretlendi!`, 'success');
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 py-2 text-xs font-extrabold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20"
              >
                <Check size={13} /> Çalıştım
              </button>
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
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
              >
                <PlayCircle size={14} /> 2. Soru Bankasından Çöz
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOpenAddToPlanModal(
                    nextRecommendedTopic.subject,
                    nextRecommendedTopic.theme,
                    nextRecommendedTopic.unit,
                    nextRecommendedTopic.topic,
                    nextRecommendedTopic.topicKey
                  )
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-violet-500/35 bg-violet-500/12 px-3 py-2 text-xs font-extrabold text-violet-600 dark:text-violet-300 hover:bg-violet-500/20"
              >
                <CalendarPlus size={14} /> Plana Ekle
              </button>
            </div>
          </div>
        )}

        {/* Horizontal Bookshelf Showcase for Soru Bankaları / Kitaplar */}
        <BookshelfCarousel
          sources={filterBarSources}
          selectedSourceId={selectedSourceId}
          onSelectSource={setSelectedSourceId}
          overallSummary={subjectStats.overallQuizSummary}
        />

        {/* Filter, Search & Section Quick-Jump Bar */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[240px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  viewMode === 'table' && tableScope === 'all'
                    ? 'Tüm derslerde bölüm veya alt başlık ara...'
                    : `${currentSubject.name} içinde bölüm veya alt başlık ara...`
                }
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* View Mode Switcher: Kart vs Tablo */}
              <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                    viewMode === 'cards' ? 'bg-indigo-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  <LayoutGrid size={13} /> Kartlar
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                    viewMode === 'table' ? 'bg-indigo-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  <Table2 size={13} /> Tablo Görünümü
                </button>
              </div>

              {viewMode === 'table' && (
                <>
                  <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setTableScope('all')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                        tableScope === 'all' ? 'bg-violet-600 text-white' : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      6 Ders Ayrı Tablo
                    </button>
                    <button
                      type="button"
                      onClick={() => setTableScope('selected')}
                      className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                        tableScope === 'selected' ? 'bg-violet-600 text-white' : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      Sadece {currentSubject.name}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsExcelModalOpen(true)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <Printer size={13} /> Yazdır / Önizle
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
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                  >
                    <Download size={13} /> Excel (.xls)
                  </button>
                </>
              )}

              <div className="flex flex-wrap bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
                {[
                  { id: 'all', label: 'Tümü' },
                  { id: 'pending', label: 'Bekleyen' },
                  { id: 'studied', label: 'Çalıştım' },
                  { id: 'solved', label: 'Soru Çözülen' },
                  { id: 'low_score', label: '⚠️ Telafi Gereken' },
                  { id: 'with_tests', label: 'Hazır Testli' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                      statusFilter === f.id ? 'bg-indigo-600 text-white' : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  handleOpenStudyModal(currentSubject, null, { id: currentSubject.id, name: currentSubject.name }, '', null, 'pending')
                }
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)] hover:border-indigo-400"
              >
                <BookOpen size={13} /> {currentSubject.name} Kaynakları
              </button>
            </div>
          </div>

          {selectedSourceId !== 'all' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)] text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-violet-600 dark:text-violet-300">
                <Library size={13} /> Aktif Kitap Filtresi: <strong>{activeSourceLabel}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedSourceId('all')}
                className="cursor-pointer rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1 text-[11px] font-extrabold text-violet-600 dark:text-violet-300 hover:bg-violet-500/20"
              >
                Tüm Kitapları Göster ✕
              </button>
            </div>
          )}

          {viewMode === 'cards' && jumpUnits.length >= 1 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-[var(--color-border)]">
              <span className="inline-flex items-center gap-1 text-[11px] font-black text-[var(--color-text-muted)] shrink-0 pr-1">
                <Compass size={12} className="text-indigo-500" /> Bölümler:
              </span>
              {jumpUnits.length >= 2 && (
                <button
                  type="button"
                  onClick={toggleAllVisibleUnits}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
                >
                  {jumpUnits.some((ju) => !expandedUnits[ju.id]) ? 'Tümünü Aç' : 'Tümünü Kapat'}
                </button>
              )}
              {jumpUnits.map((ju) => {
                const isUnitOpen = Boolean(expandedUnits[ju.id]);
                return (
                  <button
                    key={ju.id}
                    type="button"
                    onClick={() => scrollToUnit(ju.id)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-extrabold whitespace-nowrap transition ${
                      isUnitOpen
                        ? 'border-indigo-500 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200'
                        : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-indigo-400'
                    }`}
                  >
                    <span className="max-w-[190px] truncate">{ju.name}</span>
                    <span className="rounded-md bg-[var(--color-surface-hover)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-muted)]">
                      {ju.done}/{ju.total}
                    </span>
                  </button>
                );
              })}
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
                const studiedInRows = tblStats.studiedCount;
                const solvedTopicInRows = tblStats.solvedTopicCount;
                let lastUnitId = null;

                return (
                  <section
                    key={tblSubj.id}
                    id={`derslig-table-${tblSubj.id}`}
                    className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-sm scroll-mt-4"
                  >
                    {/* Subject Table Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-[var(--color-border)] bg-[var(--color-surface-hover)]/75">
                      <button
                        type="button"
                        onClick={() => toggleTableCollapse(tblSubj.id)}
                        className="flex items-center gap-3 cursor-pointer text-left min-w-0 flex-1"
                      >
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${tblSubj.gradient} text-lg text-white shadow-xs`}>
                          {tblSubj.emoji}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="m-0 text-sm sm:text-base font-black text-[var(--color-text)]">
                              {tblSubj.name} Müfredat &amp; Başarı Tablosu
                            </h2>
                            <span className="rounded-md bg-[var(--color-bg)] border border-[var(--color-border)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--color-text-muted)]">
                              {rows.length} Alt Başlık
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[var(--color-text-muted)]">
                            <span className="text-emerald-600 dark:text-emerald-300">
                              ✓ {tblSubj.studiedCount}/{tblSubj.totalTopics} Konu Çalışıldı
                            </span>
                            <span>·</span>
                            <span>
                              📝 {subjSummary.solvedCount} Test ({subjSummary.totalQuestions} Soru)
                            </span>
                            {subjSummary.totalQuestions > 0 && (
                              <>
                                <span>·</span>
                                <span className="text-emerald-600 dark:text-emerald-300">{subjSummary.correct} Doğru</span>
                                <span className="text-rose-500">{subjSummary.wrong} Yanlış</span>
                                <span className={`rounded-md px-1.5 py-0.5 font-black ${subjSuccess.badgeClass}`}>
                                  %{subjSummary.successPct} {subjSuccess.label}
                                </span>
                              </>
                            )}
                          </div>
                          {subjSummary.bySource.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {subjSummary.bySource.map((src) => {
                                const isActiveSrc = selectedSourceId === src.sourceId;
                                return (
                                  <span
                                    key={src.sourceId}
                                    role="button"
                                    tabIndex={0}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedSourceId(isActiveSrc ? 'all' : src.sourceId);
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        e.stopPropagation();
                                        setSelectedSourceId(isActiveSrc ? 'all' : src.sourceId);
                                      }
                                    }}
                                    title={`${src.sourceName} filtresi uygula`}
                                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-extrabold transition ${
                                      isActiveSrc
                                        ? 'border-violet-600 bg-violet-600 text-white'
                                        : 'border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200 hover:border-indigo-400'
                                    }`}
                                  >
                                    📚 <span className="max-w-[160px] truncate">{src.sourceName}</span>
                                    <span className="opacity-85">
                                      ({src.solvedCount}T · {src.totalQuestions}S · %{src.successPct ?? 0})
                                    </span>
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => toggleTableCollapse(tblSubj.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--color-text)]"
                        >
                          {isTableCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                          {isTableCollapsed ? 'Aç' : 'Gizle'}
                        </button>
                      </div>
                    </div>

                    {!isTableCollapsed && (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg)]/60 text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                              <th className="py-2.5 px-2 text-center w-9">#</th>
                              <th className="py-2.5 px-2.5 min-w-[170px]">Bölüm &amp; Alt Başlık</th>
                              <th className="py-2.5 px-2 whitespace-nowrap">Çalışıldı mı?</th>
                              <th className="py-2.5 px-2 whitespace-nowrap">Çözüldü mü?</th>
                              <th className="py-2.5 px-2 whitespace-nowrap">Tüm Sorular</th>
                              <th className="py-2.5 px-2 text-center whitespace-nowrap">Soru</th>
                              <th className="py-2.5 px-2 text-center whitespace-nowrap">Doğru</th>
                              <th className="py-2.5 px-2 text-center whitespace-nowrap">Yanlış</th>
                              <th className="py-2.5 px-2 min-w-[105px]">Başarı</th>
                              <th className="py-2.5 px-2.5 text-right whitespace-nowrap">İşlem</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--color-border)]">
                            {rows.length === 0 && extraBookGroups.length === 0 ? (
                              <tr>
                                <td colSpan={10} className="py-8 text-center text-xs font-bold text-[var(--color-text-muted)]">
                                  Bu filtreye uyan alt başlık veya kitap testi bulunamadı.
                                </td>
                              </tr>
                            ) : (
                              <>
                                {rows.map(({ theme, unit, item }, rowIdx) => {
                                  const showUnitBanner =
                                    unit.id !== lastUnitId &&
                                    (unit.unitTestPoolCount > 0 || (unit.unitSummary?.solvedCount || 0) > 0);
                                  lastUnitId = unit.id;

                                  const isStudied = item.status === 'studied';
                                  const isStudying = item.status === 'studying';
                                  const tm = item.topicMetrics;
                                  const comp = item.completionInfo || {
                                    state: 'no_tests',
                                    shortLabel: '— Test Yok',
                                    isAllSolved: false,
                                    isPartialSolved: false,
                                    remainingSources: []
                                  };
                                  const hasTopicSolved = tm.solvedCount > 0;
                                  const successMeta = getSuccessMeta(tm.successPct);
                                  const unitSummary = unit.unitSummary || {
                                    solvedCount: 0,
                                    totalQuestions: 0,
                                    correct: 0,
                                    wrong: 0,
                                    blank: 0,
                                    successPct: null,
                                    bySource: []
                                  };
                                  const unitComp = unit.unitCompletion || { total: 0, solved: 0, remaining: 0 };
                                  const unitSuccessMeta = getSuccessMeta(unitSummary.successPct);

                                  return (
                                    <React.Fragment key={item.topicKey}>
                                      {showUnitBanner && (
                                        <tr className="bg-sky-500/[0.06] border-t-2 border-sky-500/20">
                                          <td className="py-2 px-2 text-center font-black text-sky-600 dark:text-sky-300">
                                            📂
                                          </td>
                                          <td className="py-2 px-2.5">
                                            <div className="font-black text-sky-800 dark:text-sky-200 text-xs">
                                              {unit.name} · Bölüm / Tema Havuzu Özeti
                                            </div>
                                            <div className="mt-0.5 flex flex-wrap items-center gap-1">
                                              <span className="text-[10px] font-bold text-[var(--color-text-muted)]">
                                                Alt başlığa özel olmayan genel ünite/bölüm testleri burada özetlenir
                                              </span>
                                              {unitSummary.bySource?.map((src) => (
                                                <span
                                                  key={src.sourceId}
                                                  className="inline-flex items-center gap-1 rounded-md border border-sky-500/25 bg-sky-500/10 px-1.5 py-0.5 text-[10px] font-extrabold text-sky-700 dark:text-sky-200"
                                                >
                                                  📘 {src.sourceName} ({src.solvedCount}T · {src.correct}D/{src.wrong}Y · %{src.successPct ?? 0})
                                                </span>
                                              ))}
                                            </div>
                                          </td>
                                          <td className="py-2 px-2 whitespace-nowrap text-[11px] font-extrabold text-emerald-600 dark:text-emerald-300">
                                            {unit.unitStudiedCount}/{unit.topics.length} Konu
                                          </td>
                                          <td className="py-2 px-2 whitespace-nowrap">
                                            {unitSummary.solvedCount > 0 ? (
                                              <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/15 px-2 py-0.5 text-[11px] font-extrabold text-sky-700 dark:text-sky-200">
                                                📚 {unitSummary.solvedCount} Bölüm Testi
                                              </span>
                                            ) : (
                                              <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                                                ○ Çözülmedi
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2 px-2 whitespace-nowrap">
                                            <span
                                              className={`inline-flex items-center rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                                                unitComp.total > 0 && unitComp.remaining === 0
                                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                                  : unitComp.solved > 0
                                                  ? 'bg-sky-500/15 text-sky-700 dark:text-sky-200'
                                                  : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                                              }`}
                                            >
                                              {unitComp.total > 0
                                                ? unitComp.remaining === 0
                                                  ? `✓ Tümü (${unitComp.solved}/${unitComp.total})`
                                                  : `${unitComp.solved}/${unitComp.total} Test (${unitComp.remaining} Kalan)`
                                                : '—'}
                                            </span>
                                          </td>
                                          <td className="py-2 px-2 text-center font-black text-sky-800 dark:text-sky-200 whitespace-nowrap">
                                            {unitSummary.totalQuestions > 0 ? unitSummary.totalQuestions : '—'}
                                          </td>
                                          <td className="py-2 px-2 text-center font-black text-emerald-600 dark:text-emerald-300 whitespace-nowrap">
                                            {unitSummary.totalQuestions > 0 ? unitSummary.correct : '—'}
                                          </td>
                                          <td className="py-2 px-2 text-center font-black text-rose-500 whitespace-nowrap">
                                            {unitSummary.totalQuestions > 0
                                              ? `${unitSummary.wrong}${unitSummary.blank > 0 ? `+${unitSummary.blank}B` : ''}`
                                              : '—'}
                                          </td>
                                          <td className="py-2 px-2 whitespace-nowrap">
                                            {unitSummary.successPct !== null ? (
                                              <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${unitSuccessMeta.badgeClass}`}>
                                                Bölüm %{unitSummary.successPct} ({unitSuccessMeta.label})
                                              </span>
                                            ) : (
                                              <span className="text-[11px] text-[var(--color-text-muted)]">—</span>
                                            )}
                                          </td>
                                          <td className="py-2 px-2.5 text-right whitespace-nowrap">
                                            <button
                                              type="button"
                                              onClick={() => handleOpenPracticeModal(tblSubj, theme, unit, '', null)}
                                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-500/35 bg-sky-500/12 px-2 py-1 text-[11px] font-extrabold text-sky-700 dark:text-sky-200 hover:bg-sky-500/20"
                                            >
                                              <PlayCircle size={11} /> Bölüm Testleri
                                            </button>
                                          </td>
                                        </tr>
                                      )}

                                      <tr
                                        className={`transition-colors hover:bg-[var(--color-surface-hover)]/60 ${
                                          isStudied ? 'bg-emerald-500/[0.03]' : ''
                                        }`}
                                      >
                                        <td className="py-2.5 px-2 text-center font-black text-[var(--color-text-muted)]">
                                          {rowIdx + 1}
                                        </td>
                                        <td className="py-2.5 px-2.5">
                                          <div className="font-extrabold text-[var(--color-text)] text-xs sm:text-[13px] leading-snug">
                                            {item.topicName}
                                          </div>
                                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
                                            <span>{unit.name}</span>
                                            {item.matches.exactTests.length > 0 && (
                                              <span className="rounded bg-indigo-500/12 px-1.5 py-0.2 text-[10px] font-bold text-indigo-600 dark:text-indigo-300">
                                                🎯 {item.matches.exactTests.length} Doğrudan Test
                                              </span>
                                            )}
                                          </div>
                                          {tm.bySource.length > 0 ? (
                                            <div className="mt-1 flex flex-wrap items-center gap-1">
                                              {tm.bySource.map((src) => (
                                                <span
                                                  key={src.sourceId}
                                                  title={`${src.sourceName} — ${src.solvedCount} Test · ${src.totalQuestions} Soru · ${src.correct}D ${src.wrong}Y`}
                                                  className="inline-flex items-center gap-1 rounded-md border border-indigo-500/25 bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:text-indigo-200"
                                                >
                                                  📘 <span className="max-w-[155px] truncate">{src.sourceName}</span>
                                                  <span className="opacity-80">
                                                    ({src.correct}D/{src.wrong}Y)
                                                  </span>
                                                </span>
                                              ))}
                                            </div>
                                          ) : item.availableSourceNames?.length > 0 ? (
                                            <div className="mt-1 flex flex-wrap items-center gap-1">
                                              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--color-surface-hover)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)]">
                                                📚 {item.availableSourceNames.slice(0, 2).join(', ')}
                                                {item.availableSourceNames.length > 2 ? ` +${item.availableSourceNames.length - 2}` : ''}
                                              </span>
                                            </div>
                                          ) : null}
                                        </td>
                                        <td className="py-2.5 px-2 whitespace-nowrap">
                                          <div className="flex flex-col gap-0.5">
                                            <button
                                              type="button"
                                              onClick={() => updateTopicStatus(item.topicKey, isStudied ? null : 'studied')}
                                              className={`inline-flex w-fit cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-extrabold transition ${
                                                isStudied
                                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
                                                  : isStudying
                                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30'
                                                  : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] border border-[var(--color-border)] hover:border-emerald-500/50'
                                              }`}
                                              title="Konu çalışma durumunu değiştir"
                                            >
                                              {isStudied ? '✓ Çalışıldı' : isStudying ? '⏳ Sürüyor' : '○ Çalışılmadı'}
                                            </button>
                                            {topicStudyMetaMap[item.topicKey]?.sourceType && (
                                              <span className="text-[10px] font-bold text-[var(--color-text-muted)] max-w-[140px] truncate">
                                                {getStudySourceTypeMeta(topicStudyMetaMap[item.topicKey].sourceType).emoji}{' '}
                                                {topicStudyMetaMap[item.topicKey].sourceLabel ||
                                                  getStudySourceTypeMeta(topicStudyMetaMap[item.topicKey].sourceType).label}
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-2 whitespace-nowrap">
                                          {hasTopicSolved ? (
                                            <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2 py-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300">
                                              ✓ Çözüldü ({tm.solvedCount})
                                            </span>
                                          ) : item.matches.exactTests.length > 0 ? (
                                            <span className="inline-flex items-center rounded-lg bg-[var(--color-surface-hover)] px-2 py-1 text-[11px] font-bold text-[var(--color-text-muted)]">
                                              ○ Çözülmedi
                                            </span>
                                          ) : (
                                            <span className="inline-flex items-center rounded-lg bg-[var(--color-surface-hover)] px-2 py-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
                                              — Konu Testi Yok
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-2.5 px-2 whitespace-nowrap">
                                          <div className="flex flex-col gap-0.5">
                                            <span
                                              className={`inline-flex w-fit items-center rounded-lg px-2 py-1 text-[11px] font-extrabold ${
                                                comp.isAllSolved
                                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                                  : comp.isPartialSolved || comp.state === 'direct_extra'
                                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                                  : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                                              }`}
                                              title={comp.excelLabel}
                                            >
                                              {comp.shortLabel}
                                            </span>
                                            {comp.remainingSources?.length > 0 && comp.solvedPoolTests > 0 && (
                                              <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-300 max-w-[165px] truncate">
                                                Kalan: {comp.remainingSources.map((s) => `${s.sourceName} (${s.count})`).join(', ')}
                                              </span>
                                            )}
                                          </div>
                                        </td>
                                        <td className="py-2.5 px-2 text-center font-black text-[var(--color-text)] whitespace-nowrap">
                                          {hasTopicSolved ? tm.totalQuestions : '—'}
                                        </td>
                                        <td className="py-2.5 px-2 text-center whitespace-nowrap">
                                          {hasTopicSolved ? (
                                            <span className="inline-flex min-w-[26px] justify-center rounded-md bg-emerald-500/15 px-1.5 py-0.5 font-black text-emerald-600 dark:text-emerald-300">
                                              {tm.correct}
                                            </span>
                                          ) : (
                                            <span className="text-[var(--color-text-muted)]">—</span>
                                          )}
                                        </td>
                                        <td className="py-2.5 px-2 text-center whitespace-nowrap">
                                          {hasTopicSolved ? (
                                            <span className="inline-flex min-w-[26px] justify-center rounded-md bg-rose-500/15 px-1.5 py-0.5 font-black text-rose-600 dark:text-rose-300">
                                              {tm.wrong}
                                              {tm.blank > 0 ? <span className="ml-0.5 text-[10px] opacity-75">+{tm.blank}B</span> : null}
                                            </span>
                                          ) : (
                                            <span className="text-[var(--color-text-muted)]">—</span>
                                          )}
                                        </td>
                                        <td className="py-2.5 px-2">
                                          {hasTopicSolved && tm.successPct !== null ? (
                                            <div className="flex flex-col gap-1">
                                              <div className="flex items-center justify-between gap-1">
                                                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black whitespace-nowrap ${successMeta.badgeClass}`}>
                                                  %{tm.successPct} {successMeta.label}
                                                </span>
                                              </div>
                                              <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-hover)] overflow-hidden">
                                                <div
                                                  className={`h-full rounded-full ${successMeta.barClass}`}
                                                  style={{ width: `${Math.min(100, Math.max(4, tm.successPct))}%` }}
                                                />
                                              </div>
                                            </div>
                                          ) : (
                                            <span className="text-[11px] font-semibold text-[var(--color-text-muted)] whitespace-nowrap">
                                              —
                                            </span>
                                          )}
                                        </td>
                                        <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                                          <div className="inline-flex items-center gap-1">
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleOpenStudyModal(tblSubj, theme, unit, item.topicName, item.topicKey, item.status)
                                              }
                                              title="YouTube / EBA / Konu Kitabı / Web kaynaklarını aç"
                                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2 py-1 text-[11px] font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                                            >
                                              <BookOpen size={11} /> Kaynak
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleOpenAddToPlanModal(tblSubj, theme, unit, item.topicName, item.topicKey)
                                              }
                                              title="Konuyu ve seçilen soru bankalarını Çalışma Planına ekle"
                                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-violet-500/35 bg-violet-500/10 px-2 py-1 text-[11px] font-extrabold text-violet-600 dark:text-violet-300 hover:bg-violet-500/20"
                                            >
                                              <CalendarPlus size={11} /> Plan
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleOpenPracticeModal(tblSubj, theme, unit, item.topicName, item.topicKey)
                                              }
                                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-2 py-1 text-[11px] font-extrabold text-white hover:brightness-110"
                                            >
                                              <PlayCircle size={11} />
                                              {hasTopicSolved ? 'İncele' : 'Çöz'}
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    </React.Fragment>
                                  );
                                })}

                                {extraBookGroups.length > 0 && (
                                  <>
                                    <tr className="bg-violet-500/[0.08] border-t-2 border-violet-500/25">
                                      <td colSpan={10} className="py-2 px-3 text-[11px] font-black text-violet-700 dark:text-violet-300">
                                        📘 Konu / Tema Başlıkları Dışındaki Fasikül &amp; Kitap Testleri ({extraBookGroups.length} Grup)
                                      </td>
                                    </tr>
                                    {extraBookGroups.map((eg, egIdx) => {
                                      const egMeta = getSuccessMeta(eg.metrics.successPct);
                                      const isAllEgSolved = eg.totalTests > 0 && eg.remainingTests === 0;
                                      return (
                                        <tr key={eg.id} className="bg-violet-500/[0.02] hover:bg-[var(--color-surface-hover)]/60">
                                          <td className="py-2.5 px-2 text-center font-black text-violet-500">
                                            F{egIdx + 1}
                                          </td>
                                          <td className="py-2.5 px-2.5">
                                            <div className="font-extrabold text-[var(--color-text)] text-xs leading-snug">
                                              {eg.unitLabel}
                                            </div>
                                            <div className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] font-bold text-violet-700 dark:text-violet-300">
                                              <span>📘 {eg.sourceName}</span>
                                              {eg.metrics.solvedCount > 0 && (
                                                <span className="opacity-80">
                                                  ({eg.metrics.correct}D/{eg.metrics.wrong}Y)
                                                </span>
                                              )}
                                            </div>
                                          </td>
                                          <td className="py-2.5 px-2 whitespace-nowrap text-[11px] font-semibold text-[var(--color-text-muted)]">
                                            — Fasikül / Kitap
                                          </td>
                                          <td className="py-2.5 px-2 whitespace-nowrap">
                                            {eg.solvedTests > 0 ? (
                                              <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2 py-1 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300">
                                                ✓ Çözüldü ({eg.solvedTests})
                                              </span>
                                            ) : (
                                              <span className="inline-flex items-center rounded-lg bg-[var(--color-surface-hover)] px-2 py-1 text-[11px] font-bold text-[var(--color-text-muted)]">
                                                ○ Çözülmedi
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2.5 px-2 whitespace-nowrap">
                                            <span
                                              className={`inline-flex items-center rounded-lg px-2 py-1 text-[11px] font-extrabold ${
                                                isAllEgSolved
                                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                                  : eg.solvedTests > 0
                                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                                  : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                                              }`}
                                            >
                                              {isAllEgSolved
                                                ? `✓ Tümü (${eg.solvedTests}/${eg.totalTests})`
                                                : eg.solvedTests > 0
                                                ? `◐ ${eg.solvedTests}/${eg.totalTests} (${eg.remainingTests} Kalan)`
                                                : `○ 0/${eg.totalTests} Test`}
                                            </span>
                                          </td>
                                          <td className="py-2.5 px-2 text-center font-black text-[var(--color-text)] whitespace-nowrap">
                                            {eg.metrics.totalQuestions > 0 ? eg.metrics.totalQuestions : '—'}
                                          </td>
                                          <td className="py-2.5 px-2 text-center font-black text-emerald-600 dark:text-emerald-300 whitespace-nowrap">
                                            {eg.metrics.totalQuestions > 0 ? eg.metrics.correct : '—'}
                                          </td>
                                          <td className="py-2.5 px-2 text-center font-black text-rose-500 whitespace-nowrap">
                                            {eg.metrics.totalQuestions > 0
                                              ? `${eg.metrics.wrong}${eg.metrics.blank > 0 ? `+${eg.metrics.blank}B` : ''}`
                                              : '—'}
                                          </td>
                                          <td className="py-2.5 px-2 whitespace-nowrap">
                                            {eg.metrics.successPct !== null ? (
                                              <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${egMeta.badgeClass}`}>
                                                %{eg.metrics.successPct} {egMeta.label}
                                              </span>
                                            ) : (
                                              <span className="text-[11px] text-[var(--color-text-muted)]">—</span>
                                            )}
                                          </td>
                                          <td className="py-2.5 px-2.5 text-right whitespace-nowrap">
                                            {eg.tests.length > 0 && (
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setModalSourceId('all');
                                                  setPracticeModalTarget({
                                                    subject: tblSubj,
                                                    theme: { name: eg.sourceName },
                                                    unit: { id: eg.id, name: eg.unitLabel, url: tblSubj.url },
                                                    topicName: eg.unitLabel,
                                                    topicKey: null,
                                                    matches: { exactTests: eg.tests, unitTests: [], subjectTests: [] }
                                                  });
                                                }}
                                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-2 py-1 text-[11px] font-extrabold text-white hover:brightness-110"
                                              >
                                                <PlayCircle size={11} />
                                                {eg.solvedTests > 0 ? 'İncele / Çöz' : 'Çöz'}
                                              </button>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </>
                                )}
                              </>
                            )}
                          </tbody>
                          {(rows.length > 0 || extraBookGroups.length > 0) && (
                            <tfoot>
                              <tr className="border-t-2 border-[var(--color-border)] bg-[var(--color-surface-hover)]/80 font-black text-xs">
                                <td className="py-2.5 px-2 text-center">—</td>
                                <td className="py-2.5 px-2.5 text-[var(--color-text)]">
                                  {tblSubj.name} Toplam
                                </td>
                                <td className="py-2.5 px-2 text-emerald-600 dark:text-emerald-300 whitespace-nowrap">
                                  {studiedInRows}/{rows.length}
                                </td>
                                <td className="py-2.5 px-2 text-indigo-600 dark:text-indigo-300 whitespace-nowrap">
                                  {subjSummary.solvedCount} Test ({solvedTopicInRows} Konu)
                                </td>
                                <td className="py-2.5 px-2 text-emerald-600 dark:text-emerald-300 whitespace-nowrap">
                                  {tblStats.allSolvedTopicCount}/{tblStats.topicsWithPoolTests} Tümü
                                </td>
                                <td className="py-2.5 px-2 text-center text-[var(--color-text)]">
                                  {subjSummary.totalQuestions}
                                </td>
                                <td className="py-2.5 px-2 text-center text-emerald-600 dark:text-emerald-300">
                                  {subjSummary.correct}
                                </td>
                                <td className="py-2.5 px-2 text-center text-rose-500">
                                  {subjSummary.wrong}
                                  {subjSummary.blank > 0 ? `+${subjSummary.blank}B` : ''}
                                </td>
                                <td className="py-2.5 px-2 whitespace-nowrap">
                                  <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-black ${subjSuccess.badgeClass}`}>
                                    {subjSummary.successPct !== null ? `%${subjSummary.successPct} ${subjSuccess.label}` : '—'}
                                  </span>
                                </td>
                                <td className="py-2.5 px-2.5" />
                              </tr>
                            </tfoot>
                          )}
                        </table>
                      </div>
                    )}
                  </section>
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
          <div className="flex flex-col gap-5">
            {visibleThemes.map((theme) => (
              <section key={theme.id} className="flex flex-col gap-3">
                <div className="flex items-center gap-2 px-1">
                  <Layers size={16} className="text-indigo-500 shrink-0" />
                  <h2 className="m-0 text-sm sm:text-base font-black text-[var(--color-text)]">
                    {theme.name}
                  </h2>
                </div>

                {theme.units.map((unit) => {
                  const isOpen = Boolean(searchNorm) || expandedUnits[unit.id] === true;
                  const unitMatches = resolveTestsForNode(currentSubject.id, unit.name, '');
                  const unitTestCount = unitMatches.unitTests.length + unitMatches.exactTests.length;
                  const unitTopicsSolvedCount = unit.enrichedTopics.filter(
                    (t) => (t.topicMetrics?.solvedCount || 0) > 0
                  ).length;
                  const unitStudiedPct =
                    unit.topics.length > 0 ? Math.round((unit.unitStudiedCount / unit.topics.length) * 100) : 0;
                  const unitSummary = unit.unitSummary || { totalQuestions: 0, correct: 0, wrong: 0, successPct: null };
                  const unitComp = unit.unitCompletion || { total: 0, solved: 0, remaining: 0 };

                  return (
                    <div
                      key={unit.id}
                      id={`derslig-unit-${unit.id}`}
                      className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-xs scroll-mt-4"
                    >
                      {/* Bölüm Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--color-surface-hover)]/75 px-4 sm:px-5 py-3.5 border-b border-[var(--color-border)]">
                        <button
                          type="button"
                          onClick={() => toggleUnit(unit.id)}
                          className="flex flex-1 cursor-pointer items-center gap-2.5 text-left min-w-0"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-500">
                            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="m-0 truncate text-sm sm:text-base font-black text-[var(--color-text)]">
                                {unit.name}
                              </h3>
                              <span className="rounded-md bg-[var(--color-bg)] border border-[var(--color-border)] px-1.5 py-0.5 text-[10px] font-extrabold text-[var(--color-text-muted)]">
                                {isOpen ? 'Gizle' : 'Alt Konuları Aç'}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[var(--color-text-muted)]">
                              <span>⏱️ {unit.hours} Saat</span>
                              <span>· {unit.topics.length} Alt Başlık</span>
                              <span className={unit.unitStudiedCount > 0 ? 'text-emerald-600 dark:text-emerald-300' : ''}>
                                · ✓ {unit.unitStudiedCount}/{unit.topics.length} Çalışıldı (%{unitStudiedPct})
                              </span>
                              {unitTopicsSolvedCount > 0 && (
                                <span className="text-indigo-600 dark:text-indigo-300">
                                  · 🎯 {unitTopicsSolvedCount}/{unit.topics.length} Konuda Test
                                </span>
                              )}
                              {unitSummary.totalQuestions > 0 && (
                                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${getSuccessMeta(unitSummary.successPct).badgeClass}`}>
                                  📝 {unitComp.solved}/{unitComp.total || unitSummary.solvedCount} Test · {unitSummary.totalQuestions}S · {unitSummary.correct}D/{unitSummary.wrong}Y · %{unitSummary.successPct ?? 0}
                                </span>
                              )}
                            </div>
                            <div className="mt-1.5 h-1.5 w-full max-w-md rounded-full bg-[var(--color-border)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all"
                                style={{ width: `${unitStudiedPct}%` }}
                              />
                            </div>
                          </div>
                        </button>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOpenAddToPlanModal(currentSubject, theme, unit, '', null)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-500/12 px-3 py-1.5 text-xs font-extrabold text-violet-700 dark:text-violet-300 hover:bg-violet-500/20"
                            title="Bu bölümü başlangıç ve bitiş tarihleriyle Çalışma Planına ekle"
                          >
                            <CalendarPlus size={13} /> Plana Ekle
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenStudyModal(currentSubject, theme, unit, '', null, 'pending')}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/12 px-3 py-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                            title="Bu bölüm için YouTube / EBA / Konu Kitabı kaynaklarını görüntüle veya ekle"
                          >
                            <BookOpen size={13} /> Konu Kaynakları
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenPracticeModal(currentSubject, theme, unit, '', null)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20"
                          >
                            <PlayCircle size={13} />
                            Bölüm Testleri {unitTestCount > 0 ? `(${unitTestCount})` : ''}
                          </button>
                        </div>
                      </div>

                      {/* Alt Konular Durum Şeridi (Bölüm kapalıyken de tek bakışta görünür) */}
                      <div
                        className={`px-4 sm:px-5 py-2.5 bg-[var(--color-bg)]/40 flex flex-wrap items-center gap-1.5 ${
                          isOpen ? 'border-b border-[var(--color-border)]' : ''
                        }`}
                      >
                        {unit.enrichedTopics.map((item, idx) => {
                          const isStudied = item.status === 'studied';
                          const isStudying = item.status === 'studying';
                          const tm = item.topicMetrics || { solvedCount: 0, successPct: null };
                          const hasSolved = tm.solvedCount > 0;
                          const hasPool = (item.matches?.exactTests?.length || 0) > 0;
                          const comp = item.completionInfo;

                          let chipClass =
                            'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400';
                          if (hasSolved && isStudied) {
                            chipClass =
                              'border-emerald-500/45 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300';
                          } else if (hasSolved) {
                            chipClass =
                              tm.successPct !== null && tm.successPct < 50
                                ? 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                                : 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200';
                          } else if (isStudied) {
                            chipClass =
                              'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300';
                          } else if (isStudying) {
                            chipClass =
                              'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300';
                          } else if (hasPool) {
                            chipClass =
                              'border-indigo-500/25 bg-indigo-500/[0.04] text-[var(--color-text)] hover:border-indigo-400';
                          }

                          const statusIcon = isStudied
                            ? '✓'
                            : isStudying
                            ? '⏳'
                            : hasSolved
                            ? '📝'
                            : hasPool
                            ? '🎯'
                            : '○';

                          return (
                            <button
                              key={item.topicKey}
                              type="button"
                              onClick={() => {
                                setExpandedUnits((prev) => ({ ...prev, [unit.id]: true }));
                                setTimeout(() => {
                                  const el = document.getElementById(`topic-row-${item.topicKey}`);
                                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                }, 60);
                              }}
                              title={`${item.topicName} — ${isStudied ? 'Çalışıldı' : isStudying ? 'Çalışılıyor' : 'Çalışılmadı'}${
                                hasSolved
                                  ? ` · ${tm.solvedCount} Test (%${tm.successPct ?? 0})`
                                  : comp?.totalPoolTests > 0
                                  ? ` · 0/${comp.totalPoolTests} Test`
                                  : ''
                              }`}
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold transition ${chipClass}`}
                            >
                              <span>{statusIcon}</span>
                              <span className="max-w-[205px] truncate">
                                {idx + 1}. {item.topicName}
                              </span>
                              {hasSolved && tm.successPct !== null ? (
                                <span className="rounded bg-white/70 dark:bg-black/25 px-1 text-[10px] font-black">
                                  %{tm.successPct}
                                </span>
                              ) : hasPool && comp?.totalPoolTests > 0 ? (
                                <span className="text-[10px] opacity-75">
                                  ({comp.solvedPoolTests}/{comp.totalPoolTests})
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>

                      {/* Alt Başlıklar List */}
                      {isOpen && (
                        <div className="p-3.5 sm:p-4 flex flex-col gap-2">
                          {unit.enrichedTopics.map((item, idx) => {
                            const isStudied = item.status === 'studied';
                            const isStudying = item.status === 'studying';

                            return (
                              <div
                                key={item.topicKey}
                                id={`topic-row-${item.topicKey}`}
                                className={`flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 rounded-2xl border p-3 transition ${
                                  isStudied
                                    ? 'border-emerald-500/35 bg-emerald-500/5'
                                    : isStudying
                                    ? 'border-amber-500/35 bg-amber-500/5'
                                    : 'border-[var(--color-border)] bg-[var(--color-bg)]/50 hover:border-indigo-400/50'
                                }`}
                              >
                                <div className="flex items-start sm:items-center gap-3 min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => updateTopicStatus(item.topicKey, isStudied ? null : 'studied')}
                                    title={isStudied ? 'Çalışıldı işaretini kaldır' : 'Çalışıldı olarak işaretle'}
                                    className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-xs font-black transition ${
                                      isStudied
                                        ? 'bg-emerald-500 text-white'
                                        : isStudying
                                        ? 'bg-amber-500 text-white'
                                        : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-emerald-500'
                                    }`}
                                  >
                                    {isStudied ? <Check size={14} /> : isStudying ? <Clock size={13} /> : idx + 1}
                                  </button>

                                  <div className="min-w-0">
                                    <div className="text-xs sm:text-sm font-extrabold text-[var(--color-text)]">
                                      {item.topicName}
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                                      {isStudied ? (
                                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-emerald-600 dark:text-emerald-300">
                                          ✓ Konu Çalışıldı
                                          {topicStudyMetaMap[item.topicKey]?.sourceType
                                            ? ` (${getStudySourceTypeMeta(topicStudyMetaMap[item.topicKey].sourceType).emoji} ${
                                                topicStudyMetaMap[item.topicKey].sourceLabel ||
                                                getStudySourceTypeMeta(topicStudyMetaMap[item.topicKey].sourceType).label
                                              })`
                                            : ''}
                                        </span>
                                      ) : isStudying ? (
                                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-amber-600 dark:text-amber-300">
                                          ⏳ Çalışılıyor
                                          {topicStudyMetaMap[item.topicKey]?.sourceLabel
                                            ? ` (${topicStudyMetaMap[item.topicKey].sourceLabel})`
                                            : ''}
                                        </span>
                                      ) : (
                                        <span className="text-[var(--color-text-muted)]">Henüz çalışılmadı</span>
                                      )}

                                      {item.matches.exactTests.length > 0 ? (
                                        <>
                                          <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 text-indigo-600 dark:text-indigo-300">
                                            🎯 {item.matches.exactTests.length} Doğrudan Test
                                          </span>
                                          {item.completionInfo?.totalPoolTests > 0 && (
                                            <span
                                              className={`rounded-md px-2 py-0.5 font-extrabold ${
                                                item.completionInfo.isAllSolved
                                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                                  : item.completionInfo.isPartialSolved
                                                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                                  : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                                              }`}
                                            >
                                              {item.completionInfo.shortLabel}
                                            </span>
                                          )}
                                        </>
                                      ) : item.matches.unitTests.length > 0 ? (
                                        <span className="rounded-md bg-sky-500/12 px-2 py-0.5 text-sky-600 dark:text-sky-300">
                                          📚 {item.matches.unitTests.length} Bölüm Testi
                                        </span>
                                      ) : null}

                                      {item.topicMetrics.solvedCount > 0 && (
                                        <span className={`rounded-md px-2 py-0.5 font-black ${getSuccessMeta(item.topicMetrics.successPct).badgeClass}`}>
                                          📝 {item.topicMetrics.totalQuestions} Soru · {item.topicMetrics.correct}D {item.topicMetrics.wrong}Y · %{item.topicMetrics.successPct ?? 0}
                                        </span>
                                      )}
                                      {item.topicMetrics.bySource?.map((src) => (
                                        <span
                                          key={src.sourceId}
                                          className="rounded-md border border-indigo-500/25 bg-indigo-500/10 px-2 py-0.5 text-indigo-700 dark:text-indigo-200"
                                        >
                                          📘 {src.sourceName} ({src.correct}D/{src.wrong}Y)
                                        </span>
                                      ))}
                                      {item.topicMetrics.solvedCount === 0 && item.availableSourceNames?.length > 0 && (
                                        <span className="rounded-md bg-[var(--color-surface-hover)] px-2 py-0.5 text-[var(--color-text-muted)]">
                                          📚 {item.availableSourceNames.join(', ')}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 justify-end shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenStudyModal(
                                        currentSubject,
                                        theme,
                                        unit,
                                        item.topicName,
                                        item.topicKey,
                                        item.status
                                      )
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                                  >
                                    <BookOpen size={12} /> 1. Konu Çalış
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateTopicStatus(item.topicKey, isStudied ? null : 'studied');
                                      if (!isStudied) {
                                        showToast(`"${item.topicName}" tamamlandı! Şimdi soru bankasından çözebilirsiniz.`, 'success');
                                      }
                                    }}
                                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${
                                      isStudied
                                        ? 'border-emerald-500 bg-emerald-500 text-white'
                                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-emerald-500 hover:text-emerald-500'
                                    }`}
                                  >
                                    <Check size={12} /> {isStudied ? 'Çalışıldı' : 'Çalıştım'}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenPracticeModal(
                                        currentSubject,
                                        theme,
                                        unit,
                                        item.topicName,
                                        item.topicKey
                                      )
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
                                  >
                                    <PlayCircle size={13} /> 2. Soru Çöz
                                    {item.readyCount > 0 ? ` (${item.readyCount})` : ''}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenAddToPlanModal(
                                        currentSubject,
                                        theme,
                                        unit,
                                        item.topicName,
                                        item.topicKey,
                                        item.topicMetrics.solvedCount > 0 && (item.topicMetrics.successPct ?? 100) < 70
                                      )
                                    }
                                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold ${
                                      item.topicMetrics.solvedCount > 0 && (item.topicMetrics.successPct ?? 100) < 70
                                        ? 'border-rose-500/40 bg-rose-500/12 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20'
                                        : 'border-violet-500/35 bg-violet-500/10 text-violet-600 dark:text-violet-300 hover:bg-violet-500/20'
                                    }`}
                                  >
                                    <CalendarPlus size={13} />{' '}
                                    {item.topicMetrics.solvedCount > 0 && (item.topicMetrics.successPct ?? 100) < 70
                                      ? 'Telafi Planı'
                                      : 'Plana Ekle'}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
        )}
          </>
        )}
      </div>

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
