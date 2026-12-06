import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { useHomework } from '../context/HomeworkContext';
import { useUser } from '../context/UserContext';
import { useCurriculum } from '../context/CurriculumContext';
import { supabase } from '../lib/supabase';
import { 
  ArrowLeft, BookMarked, Layers, FileText, CheckCircle, CheckCircle2,
  ChevronDown, ChevronRight, ChevronUp, Plus, Edit, Trash2, 
  ListX, Send, XCircle, X, FileOutput, Filter, AlertTriangle, FileJson, CheckSquare, Zap,
  Users, GraduationCap, Clock, Calendar, Award, BarChart2, Check, BookOpen, Settings, RotateCcw, RefreshCw,
  Search, Eye, Copy, AlertCircle, Compass
} from 'lucide-react';
import './BookManager.css';
import ManualTestModal from '../components/ManualTestModal';
import { safeSetItem } from '../utils/storageUtils';

import { parseAnswerKeyString, sortTestsNaturally, toUUID } from '../features/book-management/constants/bookHelpers';
import { isSubmissionMatchingBookTest } from '../utils/testResolver';
import { EmptyState, PageHeader, PageShell, StatCard } from '../components/v2';
import Modal from '../components/ui/Modal';
import { showToast as notifyToast } from '../components/ui/Toast';
import { QuizLoadingState } from '../features/quiz-session/components/QuizStateScreens';

export function formatSafeInputYMD(val) {
  if (!val) return '';
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (trimmed.length === 10 && /^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    if (trimmed.includes('T')) return trimmed.split('T')[0];
    if (trimmed.includes('.')) {
      const parts = trimmed.split('.');
      if (parts.length === 3) {
        return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
      }
    }
  }
  try {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
  } catch {}
  return '';
}

export default function BookContentManager() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { books, bookTests, refreshTrackedBooks, updateTrackedBook, deleteTrackedBookTest, batchDeleteTrackedBookTests, addTrackedBookTest, batchSaveTrackedBookTests, updateTrackedBookTest } = useTrackedBooks();
  const { submissions, refreshSubmissions, isSyncing: isEvaluationSyncing, deleteSubmission, deleteSubmissionsByTestId, deleteStudentSubmissionsForBookOrHw, deleteBookSubmissionsForEveryone } = useEvaluation();
  const { homeworks: allHomeworks, addHomework, updateHomework, deleteHomework, clearHomeworkSubmissionsForStudent } = useHomework();
  const [editDateHw, setEditDateHw] = useState(null);
  const [editDateValue, setEditDateValue] = useState('');
  const [scheduleModalHw, setScheduleModalHw] = useState(null);
  const [scheduleDates, setScheduleDates] = useState({});
  const [autoStartDate, setAutoStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [autoIntervalDays, setAutoIntervalDays] = useState(2);
  const [scheduleSelectedTestIds, setScheduleSelectedTestIds] = useState([]);
  const [bulkApplyDate, setBulkApplyDate] = useState('');
  const [scheduleCollapsedSubj, setScheduleCollapsedSubj] = useState({});
  const [scheduleCollapsedTopic, setScheduleCollapsedTopic] = useState({});
  const { users } = useUser();
  const { data: curData } = useCurriculum() || {};
  
  const [manualModalData, setManualModalData] = useState({ isOpen: false, data: null });
  const [localLiveBook, setLocalLiveBook] = useState(null);
  const [localLiveTests, setLocalLiveTests] = useState(null);
  const [isLiveLoading, setIsLiveLoading] = useState(false);

  const handleOpenManualTestForStudent = (student, testItem, hw) => {
    const testDef = testItem.testDef || (bookTests || []).find(bt => String(bt.id) === String(testItem.id)) || {};
    const parentSubject = book?.subjects?.find(s => s.id === testDef.subjectId || s.topics?.some(tp => tp.id === testDef.topicId));
    const parentTopic = parentSubject?.topics?.find(tp => tp.id === testDef.topicId);

    setManualModalData({
      isOpen: true,
      data: {
        studentId: student?.id,
        bookId: book?.id,
        bookTitle: book?.title,
        testId: testItem.id,
        testName: testDef.name || testItem.id,
        subject: parentSubject?.name || testItem.subjName || 'Genel',
        unitTopic: parentTopic?.name || testItem.topicName || '',
        totalQuestions: testDef.questionCount || testItem.questionCount || 12,
        correctCount: testItem.testSub?.correctCount || 0,
        wrongCount: testItem.testSub?.wrongCount || 0,
        emptyCount: testItem.testSub?.emptyCount ?? Math.max(0, (testDef.questionCount || 12) - ((testItem.testSub?.correctCount || 0) + (testItem.testSub?.wrongCount || 0))),
        hwId: hw?.id,
        submissionId: testItem.testSub?.id,
        answerKey: testDef.answerKey || testDef.answer_key || testDef.raw_data?.answerKey,
        isOpenEnded: Boolean(testDef.isOpenEnded || testDef.is_open_ended || testDef.questionType === 'acik_uclu' || (book?.bookType === 'open_ended')),
        studentAnswers: testItem.testSub?.studentAnswers || testItem.testSub?.studentAnswersMap || testItem.testSub?.answers
      }
    });
  };

  const fetchLiveDirect = async () => {
    if (!id) return;
    setIsLiveLoading(true);
    try {
      const safeBookId = toUUID(id);
      const candidateBookIds = Array.from(new Set([safeBookId, String(id)].filter(Boolean)));

      const [bRes, tRes] = await Promise.all([
        supabase.from('tracked_books').select('id, title, publisher, book_type, option_count, pdf_url, subjects, raw_data').in('id', candidateBookIds).limit(1),
        supabase.from('tracked_book_tests').select('id, book_id, subject_id, topic_id, name, question_count, answer_key, is_open_ended, question_type, option_count, pdf_url, created_at').in('book_id', candidateBookIds).order('created_at', { ascending: true })
      ]);

      const b = bRes?.data?.[0] || null;
      const tRows = tRes?.data || [];

      if (b) {
        const rawSubjects = (Array.isArray(b.subjects) && b.subjects.length > 0)
          ? b.subjects
          : (Array.isArray(b.raw_data?.subjects) ? b.raw_data.subjects : []);
        const metaObj = rawSubjects.find(s => s && (s.__meta === true || s.id === '__book_meta__'));
        
        const optCount = (metaObj?.optionCount !== undefined && metaObj.optionCount !== null)
          ? Number(metaObj.optionCount)
          : ((b.raw_data?.optionCount !== undefined && b.raw_data.optionCount !== null)
            ? Number(b.raw_data.optionCount)
            : ((b.option_count !== undefined && b.option_count !== null)
              ? Number(b.option_count)
              : ((b.optionCount !== undefined && b.optionCount !== null)
                ? Number(b.optionCount)
                : 5)));

        const bType = metaObj?.bookType || b.book_type || b.bookType || b.raw_data?.bookType || (b.isExam || b.isExamBook || b.isPhysicalExam ? 'exam' : 'standard');
        const pub = metaObj?.publisher || b.publisher || b.raw_data?.publisher || '';
        const pdf = metaObj?.pdfUrl || b.pdf_url || b.pdfUrl || b.raw_data?.pdfUrl || '';
        const maxP = metaObj?.maxPage ?? b.max_page ?? b.maxPage ?? b.raw_data?.maxPage ?? '';
        const hideAns = metaObj?.hideAnswerKey ?? b.hide_answer_key ?? b.hideAnswerKey ?? b.raw_data?.hideAnswerKey ?? true;

        let cleanSubjects = rawSubjects.filter(s => !(s && (s.__meta === true || s.id === '__book_meta__')));

        // Defensive self-healing: Check if any tests in tRows belong to subjects missing from cleanSubjects
        const knownSubjIds = new Set(cleanSubjects.map(s => String(s.id)));
        const knownSubjUuids = new Set(cleanSubjects.map(s => toUUID(s.id)).filter(Boolean));
        let subjectsHealed = false;

        const orphanGroup = {};
        (tRows || []).forEach(t => {
          const sId = String(t.subject_id || '');
          if (!sId || sId === 'null' || sId === 'undefined') return;
          const sUuid = toUUID(sId);
          if (!knownSubjIds.has(sId) && (!sUuid || !knownSubjUuids.has(sUuid))) {
            if (!orphanGroup[sId]) orphanGroup[sId] = [];
            orphanGroup[sId].push(t);
          }
        });

        Object.entries(orphanGroup).forEach(([sId, oTests]) => {
          let recName = 'Ders';
          if (sId === 'sub_0') recName = 'Türkçe';
          else if (sId === 'sub_1') recName = 'Matematik';
          else if (sId === 'sub_2') recName = 'Fen Bilimleri';
          else if (sId === 'sub_3') recName = 'Sosyal Bilgiler';
          else {
            const hasMat = oTests.some(t => /matematik|geometri|sayı|problem|kavratan|açı|üçgen/i.test(t.name || ''));
            const hasTurk = oTests.some(t => /türkçe|turkce|paragraf|metin|okuma|dil bilgisi/i.test(t.name || ''));
            const hasFen = oTests.some(t => /fen|fizik|kimya|biyoloji/i.test(t.name || ''));
            const hasSos = oTests.some(t => /sosyal|tarih|coğrafya/i.test(t.name || ''));
            if (hasMat) recName = 'Matematik';
            else if (hasTurk) recName = 'Türkçe';
            else if (hasFen) recName = 'Fen Bilimleri';
            else if (hasSos) recName = 'Sosyal Bilgiler';
          }
          cleanSubjects.push({
            id: sId,
            name: recName,
            topics: [],
            tests: []
          });
          knownSubjIds.add(sId);
          subjectsHealed = true;
        });

        if (subjectsHealed) {
          supabase.from('tracked_books').update({ subjects: cleanSubjects }).eq('id', b.id).then(() => {});
        }

        setLocalLiveBook({
          id: String(id),
          dbId: String(b.id),
          title: b.title || metaObj?.title || b.raw_data?.title || '',
          publisher: pub,
          bookType: bType,
          optionCount: Number(optCount) || 5,
          pdfUrl: pdf,
          maxPage: maxP !== '' && maxP !== null ? Number(maxP) : '',
          hideAnswerKey: hideAns !== false,
          subjects: cleanSubjects,
          raw_data: b.raw_data || {}
        });
      }

      // 1. Process rows from tracked_book_tests table
      const dbTestsMapped = (tRows || []).map(t => {
        const ansKey = t.answer_key || {};
        const ansMeta = ansKey.__meta || {};
        const isExplicitOE = Boolean(
          t.is_open_ended === true ||
          t.isOpenEnded === true ||
          ansMeta.isOpenEnded === true ||
          t.question_type === 'acik_uclu' ||
          t.questionType === 'acik_uclu' ||
          ansMeta.questionType === 'acik_uclu'
        );
        const isExplicitMC = !isExplicitOE && Boolean(
          t.is_open_ended === false ||
          t.isOpenEnded === false ||
          ansMeta.isOpenEnded === false ||
          t.question_type === 'coktan_secmeli' ||
          t.questionType === 'coktan_secmeli' ||
          ansMeta.questionType === 'coktan_secmeli'
        );
        const hasOptionLetters = Object.entries(ansKey).some(([k, v]) => k !== '__meta' && k !== 'meta' && typeof v === 'string' && /^[A-Ea-e]$/.test(v.trim()));

        const isOe = isExplicitOE || (!isExplicitMC && !hasOptionLetters && Boolean(
          (b?.bookType === 'open_ended') ||
          (t.name && /açık\s*uçlu|acik\s*uclu|klasik\s*soru|yazılı\s*klasik/i.test(t.name))
        ));
        const qType = isOe ? 'acik_uclu' : (t.question_type || t.questionType || ansMeta.questionType || 'coktan_secmeli');
        const sId = t.subject_id || ansMeta.subjectId || null;
        const topId = t.topic_id || ansMeta.topicId || null;
        return {
          id: String(t.id),
          bookId: String(t.book_id || ''),
          subjectId: sId ? String(sId) : null,
          topicId: topId ? String(topId) : null,
          name: t.name,
          questionCount: t.question_count || 20,
          answerKey: ansKey,
          isOpenEnded: isOe,
          questionType: qType,
          optionCount: Number(t.option_count || t.optionCount || ansMeta.optionCount) || undefined,
          pdfUrl: t.pdf_url || ansMeta.pdfUrl || '',
          createdAt: t.created_at
        };
      });

      // 2. Harvest any tests embedded directly inside subject or topic objects
      const embeddedTests = [];
      const subjectsSource = (b && Array.isArray(b.subjects) && b.subjects.length > 0)
        ? b.subjects
        : (b && Array.isArray(b.raw_data?.subjects) ? b.raw_data.subjects : []);

      subjectsSource.forEach(s => {
        if (!s || s.__meta === true || s.id === '__book_meta__') return;
        const sId = String(s.id || '');
        (s.tests || []).forEach(t => {
          if (t && (t.name || t.testAdi)) {
            embeddedTests.push({
              id: String(t.id || `tbt_emb_${Math.random().toString(36).substring(2, 7)}`),
              bookId: String(id),
              subjectId: sId,
              topicId: null,
              name: t.name || t.testAdi,
              questionCount: Number(t.questionCount || t.question_count || t.soruSayisi) || 20,
              answerKey: t.answerKey || t.answer_key || t.cevapAnahtari || {},
              isOpenEnded: Boolean(t.isOpenEnded || t.is_open_ended || t.questionType === 'acik_uclu'),
              questionType: t.questionType || t.question_type || (t.isOpenEnded ? 'acik_uclu' : 'coktan_secmeli'),
              optionCount: t.optionCount || t.option_count,
              pdfUrl: t.pdfUrl || t.pdf_url || ''
            });
          }
        });
        (s.topics || []).forEach(tp => {
          const tpId = String(tp.id || '');
          (tp.tests || []).forEach(t => {
            if (t && (t.name || t.testAdi)) {
              embeddedTests.push({
                id: String(t.id || `tbt_emb_${Math.random().toString(36).substring(2, 7)}`),
                bookId: String(id),
                subjectId: sId,
                topicId: tpId,
                name: t.name || t.testAdi,
                questionCount: Number(t.questionCount || t.question_count || t.soruSayisi) || 20,
                answerKey: t.answerKey || t.answer_key || t.cevapAnahtari || {},
                isOpenEnded: Boolean(t.isOpenEnded || t.is_open_ended || t.questionType === 'acik_uclu'),
                questionType: t.questionType || t.question_type || (t.isOpenEnded ? 'acik_uclu' : 'coktan_secmeli'),
                optionCount: t.optionCount || t.option_count,
                pdfUrl: t.pdfUrl || t.pdf_url || ''
              });
            }
          });
        });
      });

      // Combine both sources: DB tests take precedence by id
      const combinedMap = new Map();
      embeddedTests.forEach(t => combinedMap.set(String(t.id), t));
      dbTestsMapped.forEach(t => combinedMap.set(String(t.id), t));

      setLocalLiveTests(Array.from(combinedMap.values()));
    } catch (err) {
      console.warn('[DirectLiveFetch] Error:', err);
    } finally {
      setIsLiveLoading(false);
    }
  };

  React.useEffect(() => {
    fetchLiveDirect();
  }, [id]);

  const book = useMemo(() => {
    if (localLiveBook) return localLiveBook;
    const found = (books || []).find(b => String(b.id) === String(id) || toUUID(b.id) === toUUID(id));
    if (!found) return null;
    const subjects = (Array.isArray(found.subjects) && found.subjects.length > 0)
      ? found.subjects
      : (Array.isArray(found.raw_data?.subjects) ? found.raw_data.subjects : []);
    return {
      ...found,
      subjects: subjects.filter(s => !(s && (s.__meta === true || s.id === '__book_meta__')))
    };
  }, [books, id, localLiveBook]);

  const isTestInSubject = (t, subj, bookSubjects = []) => {
    if (!t || !subj) return false;
    const sId = String(subj.id || '');
    const sIdUuid = toUUID(sId);
    const sName = String(subj.name || '').toLowerCase().trim();
    const tSubId = String(t.subjectId || t.subject_id || '');
    const tSubUuid = toUUID(tSubId);

    // 1. Direct ID / UUID match
    if (tSubId && (tSubId === sId || (sIdUuid && tSubId === sIdUuid) || (sIdUuid && tSubUuid === sIdUuid) || (tSubUuid && tSubUuid === sId))) {
      return true;
    }

    // 2. Subject name match
    const tSubName = String(t.subjectName || t.subject || '').toLowerCase().trim();
    if (tSubName && (tSubName === sName || (sName && (tSubName.includes(sName) || sName.includes(tSubName))))) {
      return true;
    }

    // 3. Name keyword heuristic (Paragraf/Türkçe vs Problem/Matematik etc.)
    const tName = String(t.name || '').toLowerCase().trim();
    if (sName.includes('türkçe') || sName.includes('turkce') || sName.includes('paragraf')) {
      if (tName.includes('paragraf') || tName.includes('türkçe') || tName.includes('turkce') || tName.includes('okuma') || tName.includes('metin') || tName.includes('dil bilgisi')) {
        return true;
      }
    }
    if (sName.includes('matematik') || sName.includes('problem')) {
      if (tName.includes('problem') || tName.includes('matematik') || tName.includes('sayı') || tName.includes('geometri')) {
        return true;
      }
    }
    if (sName.includes('fen')) {
      if (tName.includes('fen')) return true;
    }
    if (sName.includes('sosyal')) {
      if (tName.includes('sosyal')) return true;
    }

    // 4. Single subject fallback: If book has only 1 subject, all tests belong to it
    const activeSubjects = Array.isArray(bookSubjects) && bookSubjects.length > 0 ? bookSubjects : (book?.subjects || []);
    if (activeSubjects.length === 1 && String(activeSubjects[0]?.id) === sId) {
      return true;
    }

    return false;
  };

  const tests = useMemo(() => {
    const candidateList = [];
    const seenIds = new Set();

    const addCandidate = (t) => {
      if (!t || !t.id) return;
      const idStr = String(t.id);
      if (!seenIds.has(idStr)) {
        seenIds.add(idStr);
        candidateList.push(t);
      }
    };

    (localLiveTests || []).forEach(addCandidate);
    (bookTests || []).forEach(addCandidate);
    (book?.subjects || []).forEach(s => {
      if (!s || s.__meta === true || s.id === '__book_meta__') return;
      (s.tests || []).forEach(addCandidate);
      (s.topics || []).forEach(tp => {
        (tp.tests || []).forEach(addCandidate);
      });
    });

    const idStr = String(id || '');
    const idUuid = toUUID(idStr);

    const filtered = candidateList.filter(t => {
      const tBookId = String(t.bookId || t.book_id || '');
      if (!tBookId) return true; // Test embedded inside current book
      const isIdMatch = tBookId === idStr || 
        (idUuid && tBookId === idUuid) ||
        (toUUID(tBookId) && toUUID(tBookId) === idUuid) ||
        (toUUID(tBookId) && toUUID(tBookId) === idStr);
      if (isIdMatch) return true;
      if (book?.title && t.bookTitle && String(t.bookTitle).toLowerCase().trim() === String(book.title).toLowerCase().trim()) return true;
      return false;
    });

    // Deduplicate duplicate tests in same book
    const deduplicatedMap = new Map();
    filtered.forEach(t => {
      const nameKey = String(t.name || '').trim().toLowerCase();
      if (!nameKey) return;

      // Find normalized subject for this test
      let matchedSubjId = '';
      if (book?.subjects) {
        const matchedSubj = book.subjects.find(s => isTestInSubject(t, s, book.subjects));
        if (matchedSubj) matchedSubjId = String(matchedSubj.id);
      }
      const topKey = String(t.topicId || t.topic_id || 'direct').trim().toLowerCase();
      const key = `${matchedSubjId || t.subjectId || t.subject_id || 'direct'}___${topKey}___${nameKey}`;

      if (!deduplicatedMap.has(key)) {
        deduplicatedMap.set(key, t);
      } else {
        const existing = deduplicatedMap.get(key);
        // Prefer localLiveTests (freshly edited by teacher) over anything else
        const isExistingLocal = localLiveTests?.some(lt => String(lt.id) === String(existing.id));
        const isNewLocal = localLiveTests?.some(lt => String(lt.id) === String(t.id));
        if (isExistingLocal && !isNewLocal) {
          // Keep existing local test
        } else if (isNewLocal && !isExistingLocal) {
          deduplicatedMap.set(key, t);
        } else {
          // Compare timestamps between existing and new
          const existingTime = new Date(existing.updatedAt || existing.updated_at || existing.createdAt || existing.created_at || 0).getTime();
          const newTime = new Date(t.updatedAt || t.updated_at || t.createdAt || t.created_at || 0).getTime();
          if (newTime > existingTime) {
            deduplicatedMap.set(key, { ...existing, ...t });
          } else {
            deduplicatedMap.set(key, { ...t, ...existing });
          }
        }
      }
    });

    return Array.from(deduplicatedMap.values()).map(t => {
      let subjectName = '';
      let unit = '';
      if (book?.subjects) {
        const matchedSubj = book.subjects.find(s => isTestInSubject(t, s, book.subjects));
        if (matchedSubj) {
          subjectName = matchedSubj.name;
          const parentTopic = (matchedSubj.topics || []).find(tp => String(tp.id) === String(t.topicId || t.topic_id));
          if (parentTopic) {
            unit = parentTopic.name;
          }
        }
      }
      return {
        ...t,
        subjectName,
        subject: subjectName,
        parentSubjectName: subjectName,
        unit,
        unitName: unit,
        bookId: book?.id
      };
    });
  }, [bookTests, id, book, localLiveTests]);
  const students = useMemo(() => (users || []).filter(u => u.role === 'student'), [users]);

  React.useEffect(() => {
    if (refreshTrackedBooks) refreshTrackedBooks(true);
  }, []);

  // Auto-reload tests if schedule modal opens while tests not yet fetched
  React.useEffect(() => {
    if (scheduleModalHw && tests.length === 0) {
      fetchLiveDirect();
    }
  }, [scheduleModalHw]);

  // Book Settings Dialog State
  const [isBookSettingsDialogOpen, setIsBookSettingsDialogOpen] = useState(false);
  const [bookSettingsForm, setBookSettingsForm] = useState({
    title: '',
    publisher: '',
    bookType: 'standard',
    optionCount: 5,
    pdfUrl: '',
    maxPage: '',
    hideAnswerKey: true
  });

  // Extract classes from curriculum & students
  const availableClasses = useMemo(() => {
    const list = [];
    if (curData?.grades && Array.isArray(curData.grades)) {
      curData.grades.forEach(g => list.push({ id: g.id || g.name, name: g.name }));
    }
    students.forEach(s => {
      const clsName = s.grade || s.gradeId || s.className;
      if (clsName && !list.some(c => c.name === clsName || c.id === clsName)) {
        list.push({ id: clsName, name: clsName });
      }
    });
    if (list.length === 0) {
      list.push({ id: '8. Sınıf', name: '8. Sınıf' }, { id: '7. Sınıf', name: '7. Sınıf' }, { id: '6. Sınıf', name: '6. Sınıf' });
    }
    return list;
  }, [curData, students]);

  const [activeTab, setActiveTab] = useState("contents"); // "contents" | "homeworks" | "mistakes"
  
  // Accordion States (Expanded by default)
  const [collapsedSubjects, setCollapsedSubjects] = useState({});
  const [collapsedTopics, setCollapsedTopics] = useState({});
  const [selectedTests, setSelectedTests] = useState([]);
  const [expandedHomeworkDetails, setExpandedHomeworkDetails] = useState({});
  const [expandedStudentTests, setExpandedStudentTests] = useState({});
  const [studentTestSearch, setStudentTestSearch] = useState({});
  const [studentTestFilter, setStudentTestFilter] = useState({});
  const [contentSearch, setContentSearch] = useState('');
  const [contentTypeFilter, setContentTypeFilter] = useState('all'); // 'all' | 'mc' | 'oe'
  const [quickTestDrafts, setQuickTestDrafts] = useState({});
  const [isQuickAddingKey, setIsQuickAddingKey] = useState(null);
  const [hwStatusFilter, setHwStatusFilter] = useState('all'); // 'all' | 'active' | 'expired'

  // Modal States
  const [isSubjectDialogOpen, setIsSubjectDialogOpen] = useState(false);
  const [isTopicDialogOpen, setIsTopicDialogOpen] = useState(false);
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [isBulkWizardOpen, setIsBulkWizardOpen] = useState(false);
  const [bulkWizardTab, setBulkWizardTab] = useState("text"); // "text" | "series" | "json"
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);

  // Form States
  const [currentSubject, setCurrentSubject] = useState(null);
  const [currentTopic, setCurrentTopic] = useState(null);
  const [currentTest, setCurrentTest] = useState(null);
  
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newTopicName, setNewTopicName] = useState("");
  
  const [testFormData, setTestFormData] = useState({
    name: "",
    pdfUrl: "",
    questionCount: 20,
    startQuestionNumber: 1,
    answerKey: {},
    isOpenEnded: false,
    questionType: 'coktan_secmeli'
  });
  
  // Bulk Wizard Form States
  const [bulkTextInput, setBulkTextInput] = useState("");
  const [jsonInput, setJsonInput] = useState("");
  const [sampleFormatTab, setSampleFormatTab] = useState("standard"); // "standard" | "direct" | "open_ended" | "mixed"
  const [copiedFormat, setCopiedFormat] = useState(null);
  const [bulkSeriesData, setBulkSeriesData] = useState({
    subjectName: "",
    topicName: "",
    isDirectSubject: false,
    prefix: "Test",
    testCount: 10,
    questionCount: 20,
    rawAnswerKey: "",
    testType: "coktan_secmeli" // "coktan_secmeli" | "acik_uclu"
  });

  const sampleJsonFormats = {
    standard: `{
  "subjects": [
    {
      "name": "Matematik",
      "topics": [
        {
          "name": "Üslü Sayılar",
          "tests": [
            {
              "name": "Test 1",
              "questionType": "coktan_secmeli",
              "questionCount": 12,
              "answerKey": ["A", "B", "C", "D", "E", "A", "B", "C", "D", "A", "B", "C"]
            }
          ]
        }
      ]
    }
  ]
}`,
    direct: `{
  "subjects": [
    {
      "name": "Türkçe",
      "tests": [
        {
          "name": "Kazanım Testi 1",
          "questionType": "coktan_secmeli",
          "questionCount": 20,
          "answerKey": ["A", "B", "C", "D", "A", "B", "C", "D", "A", "B", "C", "D", "A", "B", "C", "D", "A", "B", "C", "D"]
        },
        {
          "name": "Kazanım Testi 2",
          "questionType": "coktan_secmeli",
          "questionCount": 20,
          "answerKey": ["B", "C", "D", "A", "B", "C", "D", "A", "B", "C", "D", "A", "B", "C", "D", "A", "B", "C", "D", "A"]
        }
      ]
    }
  ]
}`,
    open_ended: `{
  "subjects": [
    {
      "name": "Matematik",
      "topics": [
        {
          "name": "Problemler",
          "tests": [
            {
              "name": "7-8. Sayfa",
              "questionType": "acik_uclu",
              "questionCount": 8,
              "answerKey": {
                "1": "103959",
                "2": "2",
                "3": "503976",
                "4": "22",
                "5": "715392",
                "6": "34253",
                "7": "186149",
                "8": "153092"
              }
            },
            {
              "name": "11-12. Sayfa",
              "questionType": "acik_uclu",
              "questionCount": 5,
              "answerKey": {
                "1": "732705",
                "2": "0",
                "3": "700",
                "4": "77777",
                "5": "3"
              }
            }
          ]
        }
      ]
    }
  ]
}`,
    mixed: `{
  "subjects": [
    {
      "name": "Matematik",
      "tests": [
        {
          "name": "7-8. Sayfa (Açık Uçlu)",
          "questionType": "acik_uclu",
          "questionCount": 16,
          "answerKey": {
            "1": "103959",
            "2": "2",
            "3": "503976",
            "4": "22",
            "5": "715392",
            "6": "34253",
            "7": "186149",
            "8": "153092",
            "9": "910910",
            "10": "201030",
            "11": "69930",
            "12": "987615",
            "13": "176740",
            "14": "66",
            "15": "619250",
            "16": "148"
          }
        },
        {
          "name": "79-80. Sayfa (Çoktan Seçmeli)",
          "questionType": "coktan_secmeli",
          "questionCount": 16,
          "answerKey": {
            "1": "B",
            "2": "A",
            "3": "A",
            "4": "A",
            "5": "D",
            "6": "A",
            "7": "C",
            "8": "D",
            "9": "A",
            "10": "C",
            "11": "B",
            "12": "A",
            "13": "A",
            "14": "C",
            "15": "B",
            "16": "B"
          }
        },
        {
          "name": "83-84. Sayfa (Cevap Anahtarsız)",
          "questionType": "acik_uclu",
          "questionCount": 10
        }
      ]
    }
  ]
}`
  };

  const copyToClipboard = (key, text) => {
    navigator.clipboard.writeText(text);
    setCopiedFormat(key);
    setTimeout(() => setCopiedFormat(null), 2000);
  };

  // Assign Homework Modal Form States
  const [assignTargetMode, setAssignTargetMode] = useState("student"); // "student" | "class"
  const [assignSelectedTargetIds, setAssignSelectedTargetIds] = useState([]);
  const [assignCustomTitle, setAssignCustomTitle] = useState("");
  const [assignDueDate, setAssignDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [assignAsBook, setAssignAsBook] = useState(false);
  const [assignDueDateDays, setAssignDueDateDays] = useState(7);
  const [assignExactDueDate, setAssignExactDueDate] = useState("");

  // Mistake Filter States
  const [mistakeFilterSubject, setMistakeFilterSubject] = useState("all");
  const [mistakeFilterTopic, setMistakeFilterTopic] = useState("all");
  const [mistakeFilterStudent, setMistakeFilterStudent] = useState("all");

  const showToast = (msg, type = 'success') => {
    notifyToast(msg, type);
  };

  const askConfirm = ({ title, message, confirmLabel = 'Onayla', tone = 'danger', onConfirm }) => {
    setConfirmDialog({ title, message, confirmLabel, tone, onConfirm });
  };

  const handleConfirmAction = async () => {
    if (!confirmDialog?.onConfirm || isConfirmBusy) return;
    setIsConfirmBusy(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } finally {
      setIsConfirmBusy(false);
    }
  };

  // --- BOOK ASSIGNED HOMEWORKS ---
  const bookHomeworks = useMemo(() => {
    const idStr = String(id || '');
    const idUuid = toUUID(idStr);
    const bookTitleClean = (book?.title || '').replace(/\s*\(Tüm Kitap Görevi\)/gi, '').replace(/\s*\(Tüm Kitap\)/gi, '').replace(/\s*\(Kendi Eklediğim\)/gi, '').trim().toLowerCase();

    const matched = allHomeworks.filter(hw => {
      const hwBId = String(hw.bookId || hw.book_id || hw.raw_data?.bookId || '');
      if (hwBId && (hwBId === idStr || (idUuid && hwBId === idUuid) || (idUuid && toUUID(hwBId) === idUuid) || toUUID(hwBId) === idStr)) return true;

      const hwTitleClean = (hw.title || '').replace(/\s*\(Tüm Kitap Görevi\)/gi, '').replace(/\s*\(Tüm Kitap\)/gi, '').replace(/\s*\(Kendi Eklediğim\)/gi, '').trim().toLowerCase();
      if (bookTitleClean && hwTitleClean && (hwTitleClean.includes(bookTitleClean) || bookTitleClean.includes(hwTitleClean))) return true;

      if (hw.tests && hw.tests.length > 0) {
        return tests.some(t => hw.tests.includes(t.id) || (toUUID(t.id) && hw.tests.includes(toUUID(t.id))) || hw.tests.includes(String(t.id)));
      }
      return false;
    });

    const seenHwIds = new Set();
    return matched.filter(hw => {
      const key = String(hw.id || hw.title || '');
      if (!key) return true;
      if (seenHwIds.has(key)) return false;
      seenHwIds.add(key);
      return true;
    });
  }, [allHomeworks, id, tests, book]);

  // Combined submissions from context + embedded in homeworks
  const allCombinedSubmissions = useMemo(() => {
    const list = [...(submissions || [])];
    const seen = new Set();
    list.forEach(s => {
      if (s.id) seen.add(String(s.id));
      if (s.supabaseId) seen.add(String(s.supabaseId));
      if (s.studentId && s.testId) seen.add(`${s.studentId}_${s.testId}`);
      if (s.studentId && s.bookTestId) seen.add(`${s.studentId}_${s.bookTestId}`);
      if (s.studentId && s.realTestId) seen.add(`${s.studentId}_${s.realTestId}`);
    });

    (bookHomeworks || []).forEach(hw => {
      const embedded = hw.submissions || hw.raw_data?.submissions || hw.results || hw.raw_data?.results || [];
      if (Array.isArray(embedded)) {
        embedded.forEach(item => {
          if (!item) return;
          const tId = item.testId || item.test_id;
          const stId = item.studentId || item.student_id;
          if (!tId || !stId) return;
          const key1 = `${stId}_${tId}`;
          if (seen.has(key1)) return;
          seen.add(key1);

          list.push({
            id: item.id || `sub_emb_${hw.id}_${tId}_${stId}`,
            studentId: stId,
            testId: tId,
            realTestId: tId,
            bookTestId: tId,
            hwId: hw.id,
            homeworkId: hw.id,
            status: item.status || 'completed',
            score: item.score,
            correctCount: item.correctCount,
            wrongCount: item.wrongCount,
            emptyCount: item.emptyCount || item.blankCount || 0,
            blankCount: item.blankCount || item.emptyCount || 0,
            title: item.title || item.testTitle || hw.title,
            answers: item.studentAnswers ? Object.entries(item.studentAnswers).map(([k, v]) => ({ questionNo: Number(k), userAnswer: v, isCorrect: true })) : [],
            createdAt: item.completedAt || item.submittedAt || new Date().toISOString()
          });
        });
      }
    });
    return list;
  }, [submissions, bookHomeworks]);

  // Helper functions for matching submissions to book tests
  const getCandidateSubmissionFields = (s) => {
    if (!s) return [];
    const meta = (s.answers && Array.isArray(s.answers)) ? s.answers.find(a => a && a.type === 'metadata') : (s.metadata || s.extra_data || {});
    return [
      s.testId,
      s.test_id,
      s.bookTestId,
      s.realTestId,
      meta?.realTestId,
      meta?.bookTestId,
      meta?.realId,
      s.extra_data?.realTestId,
      s.extra_data?.bookTestId,
      ...(Array.isArray(s.bookTestIds) ? s.bookTestIds : [])
    ].filter(Boolean).map(String);
  };

  const isCandidateMatch = (fields, targetId) => {
    const tIdStr = String(targetId || '');
    const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '');
    const tUuidStr = String(toUUID(targetId) || '');
    return fields.some(cid => (
      cid === tIdStr ||
      cid === tCleanId ||
      cid.replace(/^bt_/, '').replace(/^q_/, '') === tCleanId ||
      (tUuidStr && cid === tUuidStr) ||
      toUUID(cid) === tIdStr ||
      (tUuidStr && toUUID(cid) === tUuidStr)
    ));
  };

  // 1. Pre-index tests for O(1) instant lookup
  const testLookup = useMemo(() => {
    const byId = new Map();
    const byCleanId = new Map();
    const byName = new Map();
    const bySubject = new Map(); // subjectId -> test[]
    const byTopic = new Map(); // topicId -> test[]
    const directBySubject = new Map(); // subjectId -> direct test[]

    const bookSubjects = book?.subjects || [];

    (tests || []).forEach(t => {
      const idStr = String(t.id || '');
      const cleanId = idStr.replace(/^bt_/, '').replace(/^q_/, '');
      const uuidStr = toUUID(idStr);
      
      byId.set(idStr, t);
      if (uuidStr) byId.set(uuidStr, t);
      if (cleanId) byCleanId.set(cleanId, t);

      const nameKey = String(t.name || '').toLowerCase().trim();
      if (nameKey) {
        if (!byName.has(nameKey)) byName.set(nameKey, []);
        byName.get(nameKey).push(t);
      }

      const sId = String(t.subjectId || t.subject_id || '');
      const sUuid = sId ? toUUID(sId) : '';
      if (sId) {
        if (!bySubject.has(sId)) bySubject.set(sId, []);
        bySubject.get(sId).push(t);
        if (sUuid && sUuid !== sId) {
          if (!bySubject.has(sUuid)) bySubject.set(sUuid, []);
          bySubject.get(sUuid).push(t);
        }
      }

      const topId = String(t.topicId || t.topic_id || '');
      const topUuid = topId ? toUUID(topId) : '';
      if (topId && topId !== 'direct' && topId !== sId && topId !== 'null' && topId !== 'undefined') {
        if (!byTopic.has(topId)) byTopic.set(topId, []);
        byTopic.get(topId).push(t);
        if (topUuid && topUuid !== topId) {
          if (!byTopic.has(topUuid)) byTopic.set(topUuid, []);
          byTopic.get(topUuid).push(t);
        }
      } else if (sId) {
        if (!directBySubject.has(sId)) directBySubject.set(sId, []);
        directBySubject.get(sId).push(t);
        // Also index by UUID alias so tests stored with UUID subject_id are found
        if (sUuid && sUuid !== sId) {
          if (!directBySubject.has(sUuid)) directBySubject.set(sUuid, []);
          directBySubject.get(sUuid).push(t);
        }
      }
    });

    // Also populate by bookSubjects using isTestInSubject for guaranteed mapping
    bookSubjects.forEach(subj => {
      const subjId = String(subj.id || '');
      const subjUuid = toUUID(subjId);
      const matchedTests = (tests || []).filter(t => isTestInSubject(t, subj, bookSubjects));
      
      if (!bySubject.has(subjId)) bySubject.set(subjId, []);
      const existing = bySubject.get(subjId);
      matchedTests.forEach(t => {
        if (!existing.some(et => String(et.id) === String(t.id))) {
          existing.push(t);
        }
      });
      if (subjUuid && subjUuid !== subjId) {
        bySubject.set(subjUuid, existing);
      }

      const topicsList = subj.topics || [];
      topicsList.forEach(tp => {
        const tpId = String(tp.id || '');
        const tpUuid = toUUID(tpId);
        const tpNameNorm = String(tp.name || '').trim().toLowerCase();
        (tests || []).forEach(t => {
          const tTopId = String(t.topicId || t.topic_id || '');
          const tTopName = String(t.topicName || t.unitTopic || '').trim().toLowerCase();
          const matches = (tTopId && (
            tTopId === tpId ||
            (tpUuid && (tTopId === tpUuid || toUUID(tTopId) === tpUuid))
          )) || (tpNameNorm && tTopName === tpNameNorm);
          if (matches) {
            if (!byTopic.has(tpId)) byTopic.set(tpId, []);
            const arr = byTopic.get(tpId);
            if (!arr.some(et => String(et.id) === String(t.id))) arr.push(t);
            if (tpUuid && tpUuid !== tpId) {
              if (!byTopic.has(tpUuid)) byTopic.set(tpUuid, []);
              const arrU = byTopic.get(tpUuid);
              if (!arrU.some(et => String(et.id) === String(t.id))) arrU.push(t);
            }
          }
        });
      });

      if (topicsList.length === 0) {
        if (!directBySubject.has(subjId)) directBySubject.set(subjId, []);
        const directExisting = directBySubject.get(subjId);
        matchedTests.forEach(t => {
          if (!directExisting.some(et => String(et.id) === String(t.id))) {
            directExisting.push(t);
          }
        });
        if (subjUuid && subjUuid !== subjId) {
          directBySubject.set(subjUuid, directExisting);
        }
      }
    });

    return { byId, byCleanId, byName, bySubject, byTopic, directBySubject };
  }, [tests, book?.subjects]);

  // Helpers to resolve tests preserving the EXACT canonical order of the book/JSON
  const resolveSubjectDirectTests = (subj) => {
    if (!subj) return [];
    const sId = String(subj.id || '');
    const sIdUuid = toUUID(sId);
    const topicsList = subj.topics || [];

    // If subject.tests is present and has items, that is the canonical sequence!
    if (Array.isArray(subj.tests) && subj.tests.length > 0) {
      const seen = new Set();
      const resolved = [];
      subj.tests.forEach((st, idx) => {
        if (!st) return;
        const stId = String(st.id || '');
        const stUuid = toUUID(stId);
        const stName = String(st.name || '').trim().toLowerCase();

        const latest = (stId && testLookup.byId.get(stId)) ||
          (stUuid && testLookup.byId.get(stUuid)) ||
          (stId && testLookup.byCleanId.get(stId.replace(/^bt_/, '').replace(/^q_/, ''))) ||
          (stName && testLookup.byName.get(stName)?.[0]) ||
          st;

        const key = String(latest.id || stId);
        if (!seen.has(key)) {
          seen.add(key);
          const resolvedOrder = typeof latest.orderIndex === 'number' ? latest.orderIndex : (typeof st.orderIndex === 'number' ? st.orderIndex : idx);
          resolved.push({ ...latest, orderIndex: resolvedOrder, order: resolvedOrder });
        }
      });

      // Append any extra direct tests from DB not in subject.tests
      const extra = (testLookup.directBySubject.get(sId) || (sIdUuid ? testLookup.directBySubject.get(sIdUuid) : []) || [])
        .filter(t => !seen.has(String(t.id)) && (!toUUID(t.id) || !seen.has(toUUID(t.id))));

      return [...resolved, ...extra];
    }

    // Fallback if no subject.tests defined
    const fallbackList = testLookup.directBySubject.get(sId) ||
      (sIdUuid ? testLookup.directBySubject.get(sIdUuid) : null) ||
      (topicsList.length === 0 ? (
        testLookup.bySubject.get(sId) ||
        (sIdUuid ? testLookup.bySubject.get(sIdUuid) : null) ||
        tests.filter(t => isTestInSubject(t, subj, book?.subjects))
      ) : []);

    return sortTestsNaturally(fallbackList || []);
  };

  const resolveTopicTests = (topic) => {
    if (!topic) return [];
    const topId = String(topic.id || '');
    const topIdUuid = toUUID(topId);

    // If topic.tests is present and has items, that is the canonical sequence!
    if (Array.isArray(topic.tests) && topic.tests.length > 0) {
      const seen = new Set();
      const resolved = [];
      topic.tests.forEach((tt, idx) => {
        if (!tt) return;
        const ttId = String(tt.id || '');
        const ttUuid = toUUID(ttId);
        const ttName = String(tt.name || '').trim().toLowerCase();

        const latest = (ttId && testLookup.byId.get(ttId)) ||
          (ttUuid && testLookup.byId.get(ttUuid)) ||
          (ttId && testLookup.byCleanId.get(ttId.replace(/^bt_/, '').replace(/^q_/, ''))) ||
          (ttName && testLookup.byName.get(ttName)?.[0]) ||
          tt;

        const key = String(latest.id || ttId);
        if (!seen.has(key)) {
          seen.add(key);
          const resolvedOrder = typeof latest.orderIndex === 'number' ? latest.orderIndex : (typeof tt.orderIndex === 'number' ? tt.orderIndex : idx);
          resolved.push({ ...latest, orderIndex: resolvedOrder, order: resolvedOrder });
        }
      });

      // Append any extra topic tests from DB not in topic.tests
      const extra = (testLookup.byTopic.get(topId) || (topIdUuid ? testLookup.byTopic.get(topIdUuid) : []) || [])
        .filter(t => !seen.has(String(t.id)) && (!toUUID(t.id) || !seen.has(toUUID(t.id))));

      return [...resolved, ...extra];
    }

    // Fallback if no topic.tests defined
    const fallbackList = testLookup.byTopic.get(topId) ||
      (topIdUuid ? testLookup.byTopic.get(topIdUuid) : null) ||
      tests.filter(t => {
        const tTopId = String(t.topicId || t.topic_id || '');
        const tTopName = String(t.topicName || t.unitTopic || '').trim().toLowerCase();
        const tpName = String(topic.name || '').trim().toLowerCase();
        return (tTopId && (
          tTopId === topId ||
          (topIdUuid && (tTopId === topIdUuid || toUUID(tTopId) === topIdUuid))
        )) || (tpName && tTopName === tpName);
      });

    return sortTestsNaturally(fallbackList || []);
  };

  // 2. Pre-index student submissions for O(1) matching
  const studentSolvedIndex = useMemo(() => {
    const solvedMap = new Map(); // studentId -> Set(testId)
    const submissionMap = new Map(); // `${studentId}_${testId}` -> submission

    (allCombinedSubmissions || []).forEach(s => {
      if (!s || s.status === 'in_progress' || s.status === 'draft') return;
      const stId = String(s.studentId || s.student_id || '');
      if (!stId) return;

      if (!solvedMap.has(stId)) solvedMap.set(stId, new Set());
      const stSet = solvedMap.get(stId);

      const stUuid = toUUID(stId);
      if (stUuid && !solvedMap.has(stUuid)) solvedMap.set(stUuid, stSet);

      let matchedTest = null;
      const fields = getCandidateSubmissionFields(s);
      for (const f of fields) {
        matchedTest = testLookup.byId.get(f) || testLookup.byCleanId.get(f.replace(/^bt_/, '').replace(/^q_/, ''));
        if (matchedTest) break;
      }

      if (!matchedTest) {
        // Find using robust central resolver to ensure consistency with Student Dashboard
        matchedTest = (tests || []).find(t => isSubmissionMatchingBookTest(s, t, tests, [book]));
      }

      // Collect all key aliases for this test to guarantee 100% matching
      const testKeys = new Set();
      if (matchedTest) {
        testKeys.add(String(matchedTest.id));
        const mUuid = toUUID(matchedTest.id);
        if (mUuid) testKeys.add(mUuid);
        testKeys.add(String(matchedTest.id).replace(/^bt_/, '').replace(/^q_/, ''));
      }
      fields.forEach(f => {
        if (f) {
          testKeys.add(f);
          const fUuid = toUUID(f);
          if (fUuid) testKeys.add(fUuid);
          testKeys.add(f.replace(/^bt_/, '').replace(/^q_/, ''));
        }
      });
      if (s.testId) testKeys.add(String(s.testId));
      if (s.test_id) testKeys.add(String(s.test_id)); // raw UUID from Supabase submissions table
      if (s.id) testKeys.add(String(s.id));
      // Also index submission UUID so homework tests array (UUID format) can match
      const rawTestIdUuid = s.test_id || s.testId;
      if (rawTestIdUuid) {
        const uv = toUUID(String(rawTestIdUuid));
        if (uv) testKeys.add(uv);
      }

      testKeys.forEach(k => {
        stSet.add(k);
        submissionMap.set(`${stId}_${k}`, s);
        if (stUuid) submissionMap.set(`${stUuid}_${k}`, s);
      });
    });

    return { solvedMap, submissionMap };
  }, [allCombinedSubmissions, testLookup]);

  const isSubmissionMatchForTest = (s, targetTestOrId) => {
    if (!s) return false;
    const targetId = typeof targetTestOrId === 'object' ? targetTestOrId?.id : targetTestOrId;
    if (!targetId) return false;
    const targetIdStr = String(targetId);

    const fields = getCandidateSubmissionFields(s);
    const targetClean = targetIdStr.replace(/^bt_/, '').replace(/^q_/, '');
    const targetUuid = toUUID(targetIdStr);

    for (const f of fields) {
      if (f === targetIdStr || f.replace(/^bt_/, '').replace(/^q_/, '') === targetClean || (targetUuid && (f === targetUuid || toUUID(f) === targetUuid))) {
        return true;
      }
    }

    const testObj = typeof targetTestOrId === 'object' && targetTestOrId !== null
      ? targetTestOrId
      : (testLookup.byId.get(targetIdStr) || testLookup.byCleanId.get(targetClean));

    if (testObj) {
      const testName = String(testObj.name || '').toLowerCase().trim();
      const sTestName = String(s.testTitle || s.testName || s.title || '').toLowerCase().trim();
      const cleanSTitle = sTestName.replace(/^.*?—\s*/, '').trim();
      if (testName && (sTestName === testName || cleanSTitle === testName || sTestName.includes(testName) || testName.includes(cleanSTitle) || cleanSTitle.includes(testName))) {
        return true;
      }
    }
    return false;
  };

  // Homework Analytics
  const homeworkAnalytics = useMemo(() => {
    let totalAssigned = bookHomeworks.length;
    let totalTargetStudents = 0;
    let totalAssignedTestSlots = 0;
    let totalSolvedTestSlots = 0;
    let completedCount = 0;

    bookHomeworks.forEach(hw => {
      let hwStudents = [];
      if (hw.targetType === 'grade' || hw.targetType === 'class') {
        hwStudents = students.filter(s => (hw.targetIds || []).some(tid => String(s.gradeId) === String(tid) || String(s.grade) === String(tid) || String(s.className) === String(tid)));
      } else {
        hwStudents = (hw.targetIds || []).map(tid => students.find(s => String(s.id) === String(tid) || toUUID(s.id) === toUUID(tid)) || { id: tid, name: 'Öğrenci' });
      }
      if (hwStudents.length === 0 && students.length > 0 && (hw.targetType === 'all' || !hw.targetType)) {
        hwStudents = students;
      }
      totalTargetStudents += hwStudents.length;

      let hwTests = (hw.tests && hw.tests.length > 0)
        ? hw.tests
        : (hw.testDueDates && Object.keys(hw.testDueDates).length > 0)
          ? Object.keys(hw.testDueDates)
          : tests.map(t => t.id);

      hwStudents.forEach(st => {
        totalAssignedTestSlots += hwTests.length;
        const stId = String(st.id);
        const stSet = studentSolvedIndex.solvedMap.get(stId) || new Set();

        let solvedInHw = 0;
        hwTests.forEach(tid => {
          if (stSet.has(String(tid))) solvedInHw++;
        });

        totalSolvedTestSlots += solvedInHw;
        if (solvedInHw >= hwTests.length && hwTests.length > 0) {
          completedCount++;
        }
      });
    });

    const completionRate = totalAssignedTestSlots > 0
      ? Math.round((totalSolvedTestSlots / totalAssignedTestSlots) * 100)
      : (totalTargetStudents > 0 ? Math.round((completedCount / totalTargetStudents) * 100) : 0);

    return { totalAssigned, totalTargetStudents, completedCount, completionRate, totalSolvedTestSlots, totalAssignedTestSlots };
  }, [bookHomeworks, students, studentSolvedIndex, tests]);

  // --- PARSE TEXT LINES FOR BULK WIZARD ---
  const parsedBulkStructure = useMemo(() => {
    if (!bulkTextInput.trim()) return { subjectsMap: {}, totalTests: 0, totalTopics: 0, totalSubjects: 0 };

    const lines = bulkTextInput.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    const subjectsMap = {};
    let totalTestsCount = 0;

    lines.forEach(line => {
      let lineText = line;
      let rawAns = "";

      if (lineText.includes(':')) {
        const parts = lineText.split(':');
        lineText = parts[0].trim();
        rawAns = parts[1].trim();
      } else if (lineText.includes('[')) {
        const match = lineText.match(/^(.+?)\s*\[([A-Ea-e]+)\]$/);
        if (match) {
          lineText = match[1].trim();
          rawAns = match[2].trim();
        }
      }

      if (lineText.includes('>')) {
        const parts = lineText.split('>').map(p => p.trim()).filter(Boolean);
        if (parts.length >= 3) {
          const sName = parts[0];
          const tName = parts[1];
          const testName = parts.slice(2).join(' - ');

          if (!subjectsMap[sName]) subjectsMap[sName] = { topics: {}, directTests: [] };
          if (!subjectsMap[sName].topics[tName]) subjectsMap[sName].topics[tName] = [];
          subjectsMap[sName].topics[tName].push({ name: testName, rawAns });
          totalTestsCount++;
        } else if (parts.length === 2) {
          const sName = parts[0];
          const testName = parts[1];

          if (!subjectsMap[sName]) subjectsMap[sName] = { topics: {}, directTests: [] };
          subjectsMap[sName].directTests.push({ name: testName, rawAns });
          totalTestsCount++;
        }
      } else {
        const countMatch = lineText.match(/^(.+?)\s*\((\d+)\s*(?:test|Test)?\)$/i);
        if (countMatch) {
          const title = countMatch[1].trim();
          const count = parseInt(countMatch[2], 10) || 1;
          const defaultSubj = "Genel";
          if (!subjectsMap[defaultSubj]) subjectsMap[defaultSubj] = { topics: {}, directTests: [] };
          if (!subjectsMap[defaultSubj].topics[title]) subjectsMap[defaultSubj].topics[title] = [];
          for (let i = 1; i <= count; i++) {
            subjectsMap[defaultSubj].topics[title].push({ name: `Test ${i}`, rawAns });
            totalTestsCount++;
          }
        } else {
          const defaultSubj = "Genel";
          if (!subjectsMap[defaultSubj]) subjectsMap[defaultSubj] = { topics: {}, directTests: [] };
          subjectsMap[defaultSubj].directTests.push({ name: lineText, rawAns });
          totalTestsCount++;
        }
      }
    });

    const totalSubjects = Object.keys(subjectsMap).length;
    let totalTopics = 0;
    Object.values(subjectsMap).forEach(s => {
      totalTopics += Object.keys(s.topics).length;
    });

    return { subjectsMap, totalTests: totalTestsCount, totalTopics, totalSubjects };
  }, [bulkTextInput]);

  // --- MISTAKE ANALYSIS LOGIC ---
  const mistakeList = useMemo(() => {
    const mistakesBySubject = {};
    const solvedSubmissions = (allCombinedSubmissions || []).filter(s => s && s.status !== 'in_progress' && s.status !== 'draft');

    for (const sub of solvedSubmissions) {
      const candidateFields = getCandidateSubmissionFields(sub);
      let testDef = null;
      for (const f of candidateFields) {
        testDef = testLookup.byId.get(f) || testLookup.byCleanId.get(f.replace(/^bt_/, '').replace(/^q_/, ''));
        if (testDef) break;
      }
      if (!testDef) {
        const sTestName = String(sub.testTitle || sub.testName || sub.title || '').toLowerCase().trim();
        if (sTestName && testLookup.byName.has(sTestName)) {
          testDef = testLookup.byName.get(sTestName)[0];
        }
      }
      if (!testDef) continue;
      
      const subject = book?.subjects?.find(s => String(s.id) === String(testDef.subjectId));
      const topic = subject?.topics?.find(t => String(t.id) === String(testDef.topicId));

      const subjName = subject?.name || 'Genel';
      const topName = topic?.name || 'Direkt Testler';
      const stName = students.find(st => String(st.id) === String(sub.studentId) || toUUID(st.id) === toUUID(sub.studentId))?.name || sub.studentName || 'Öğrenci';

      const answersArr = Array.isArray(sub.answers) ? sub.answers : [];
      answersArr.forEach((ans, ansIdx) => {
        if (!ans.isCorrect) {
          const isBlank = ans.isBlank || ans.userAnswer === null || ans.userAnswer === undefined || ans.userAnswer === '';
          if (!mistakesBySubject[subjName]) mistakesBySubject[subjName] = {};
          if (!mistakesBySubject[subjName][topName]) mistakesBySubject[subjName][topName] = [];
          
          const rawNum = ans.questionNo || ans.qNo || ans.questionNumber || (ans.questionIndex !== undefined ? ans.questionIndex + 1 : null) || (ans.questionId ? parseInt(String(ans.questionId).replace(/\D/g, '')) : null) || (ansIdx + 1);
          const qNum = Number(rawNum) || (ansIdx + 1);

          mistakesBySubject[subjName][topName].push({ 
            submission: { ...sub, studentName: stName }, 
            studentId: String(sub.studentId),
            studentName: stName,
            testDef, 
            questionNumber: qNum,
            isBlank
          });
        }
      });
    }
    return mistakesBySubject;
  }, [allCombinedSubmissions, tests, book, students]);

  const { filteredMistakes, subjectOptions, topicOptions, studentOptions } = useMemo(() => {
    const flatList = [];
    Object.entries(mistakeList).forEach(([subjectName, topics]) => {
        Object.entries(topics).forEach(([topicName, mistakes]) => {
            mistakes.forEach(mistake => {
                flatList.push({ subjectName, topicName, ...mistake });
            });
        });
    });

    const filtered = flatList.filter(m => {
        if (mistakeFilterSubject !== 'all' && m.subjectName !== mistakeFilterSubject) return false;
        if (mistakeFilterTopic !== 'all' && m.topicName !== mistakeFilterTopic) return false;
        if (mistakeFilterStudent !== 'all' && String(m.studentId) !== String(mistakeFilterStudent)) return false;
        return true;
    });

    const grouped = [];
    const map = new Map();
    filtered.forEach(m => {
        const key = `${m.studentId}_${m.testDef.id}`;
        const qNum = Number(m.questionNumber) || 1;
        if (!map.has(key)) {
            map.set(key, {
                subjectName: m.subjectName,
                topicName: m.topicName,
                testDef: m.testDef,
                studentId: m.studentId,
                studentName: m.studentName,
                submission: m.submission,
                questionData: [{ num: qNum, isBlank: m.isBlank }]
            });
            grouped.push(map.get(key));
        } else {
            if (!map.get(key).questionData.find(q => q.num === qNum)) {
                map.get(key).questionData.push({ num: qNum, isBlank: m.isBlank });
            }
        }
    });

    grouped.forEach(g => {
        g.questionData.sort((a, b) => a.num - b.num);
    });

    const subjects = Array.from(new Set(flatList.map(m => m.subjectName))).sort();
    const topics = Array.from(new Set(
        flatList.filter(m => mistakeFilterSubject === 'all' || m.subjectName === mistakeFilterSubject).map(m => m.topicName)
    )).sort();

    const uniqueStudentIds = Array.from(new Set(flatList.map(m => m.studentId)));
    const studentOpts = uniqueStudentIds.map(stId => {
      const found = students.find(s => String(s.id) === String(stId));
      return { id: stId, name: found?.name || 'Öğrenci' };
    }).sort((a, b) => a.name.localeCompare(b.name, 'tr'));

    return { filteredMistakes: grouped, subjectOptions: subjects, topicOptions: topics, studentOptions: studentOpts };
  }, [mistakeList, mistakeFilterSubject, mistakeFilterTopic, mistakeFilterStudent, students]);

  // --- HANDLERS ---
  const toggleSubject = (subjId) => setCollapsedSubjects(p => ({ ...p, [subjId]: p[subjId] === true ? false : true }));
  const toggleTopic = (topicId) => setCollapsedTopics(p => ({ ...p, [topicId]: p[topicId] === true ? false : true }));
  const toggleTestSelection = (testId) => setSelectedTests(p => p.includes(testId) ? p.filter(id => id !== testId) : [...p, testId]);
  const toggleGroupSelection = (groupIds = []) => {
    const validIds = groupIds.filter(Boolean);
    if (validIds.length === 0) return;
    setSelectedTests(prev => {
      const allSelected = validIds.every(tid => prev.includes(tid));
      if (allSelected) {
        return prev.filter(tid => !validIds.includes(tid));
      }
      const nextSet = new Set(prev);
      validIds.forEach(tid => nextSet.add(tid));
      return Array.from(nextSet);
    });
  };
  const toggleHwDetails = (hwId) => setExpandedHomeworkDetails(p => ({ ...p, [hwId]: !p[hwId] }));

  const getNextAutoTestName = (existingTests = []) => {
    const count = existingTests.length;
    if (count > 0) {
      const lastName = String(existingTests[count - 1]?.name || '').trim();
      const match = lastName.match(/^(.*?)(\d+)\s*$/);
      if (match) {
        return `${match[1]}${Number(match[2]) + 1}`;
      }
    }
    return `Test ${count + 1}`;
  };

  const handleJumpToManageTopic = (subjId, topicId) => {
    setCollapsedSubjects(prev => ({ ...prev, [subjId]: false }));
    if (topicId) {
      setCollapsedTopics(prev => ({ ...prev, [topicId]: false }));
    }
    setTimeout(() => {
      const el = document.getElementById(topicId ? `manage-topic-${topicId}` : `manage-subj-${subjId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleQuickInlineAddTest = async (subject, topic, customName, customQCount) => {
    if (!book || !subject) return;
    const draftKey = topic ? `topic_${topic.id}` : `direct_${subject.id}`;
    const existingList = topic ? resolveTopicTests(topic) : resolveSubjectDirectTests(subject);
    const finalName = String(customName || '').trim() || getNextAutoTestName(existingList);
    const finalQCount = Math.max(1, Math.min(200, Number(customQCount) || 20));
    const isOe = book.bookType === 'open_ended';
    const qType = isOe ? 'acik_uclu' : 'coktan_secmeli';
    const nowIso = new Date().toISOString();

    const testPayload = {
      bookId: String(book.id),
      subjectId: String(subject.id),
      topicId: topic ? String(topic.id) : null,
      name: finalName,
      questionCount: finalQCount,
      startQuestionNumber: 1,
      start_question_number: 1,
      pdfUrl: '',
      isOpenEnded: isOe,
      is_open_ended: isOe,
      questionType: qType,
      question_type: qType,
      answerKey: { __meta: { isOpenEnded: isOe, questionType: qType, startQuestionNumber: 1 } },
      answer_key: { __meta: { isOpenEnded: isOe, questionType: qType, startQuestionNumber: 1 } },
      updatedAt: nowIso
    };

    setIsQuickAddingKey(draftKey);
    try {
      const addedTest = await addTrackedBookTest(book.id, testPayload);
      const createdObj = addedTest || { ...testPayload, id: `test_${Date.now()}` };
      setLocalLiveTests(prev => [...(prev || []), createdObj]);

      const updatedSubjects = (book.subjects || []).map(s => {
        if (String(s.id) !== String(subject.id)) return s;
        if (!topic) {
          return { ...s, tests: [...(s.tests || []), createdObj] };
        }
        return {
          ...s,
          topics: (s.topics || []).map(tp =>
            String(tp.id) === String(topic.id)
              ? { ...tp, tests: [...(tp.tests || []), createdObj] }
              : tp
          )
        };
      });
      setLocalLiveBook(prev => (prev ? { ...prev, subjects: updatedSubjects } : prev));
      await updateTrackedBook(book.id, { subjects: updatedSubjects });

      setQuickTestDrafts(prev => ({ ...prev, [draftKey]: { name: '', qCount: finalQCount } }));
      showToast(`"${finalName}" (${finalQCount} soru) hızlı eklendi.`, 'success');
    } catch (err) {
      console.error('[handleQuickInlineAddTest Error]', err);
      showToast('Hızlı test eklenirken hata oluştu.', 'error');
    } finally {
      setIsQuickAddingKey(null);
    }
  };

  const handleSubjectSave = async () => {
    if (!book || !newSubjectName.trim()) return;
    const subjects = book.subjects || [];
    if (currentSubject) {
      const updatedSubjects = subjects.map(s => String(s.id) === String(currentSubject.id) ? { ...s, name: newSubjectName } : s);
      updateTrackedBook(book.id, { subjects: updatedSubjects });
    } else {
      const newSubject = { id: `subj_${Date.now()}`, name: newSubjectName, topics: [] };
      updateTrackedBook(book.id, { subjects: [...subjects, newSubject] });
    }
    setIsSubjectDialogOpen(false);
    setNewSubjectName("");
    setCurrentSubject(null);
  };

  const handleDeleteTest = (test) => {
    if (!test?.id) return;
    const runDeleteTest = async () => {

    const testId = test.id;
    const testIdStr = String(testId);
    const testIdUuid = toUUID(testIdStr);

    // 1. Optimistic UI update
    setLocalLiveTests(prev => (prev || []).filter(t => !(String(t.id) === testIdStr || (testIdUuid && String(t.id) === testIdUuid) || (toUUID(t.id) && String(toUUID(t.id)) === testIdUuid))));
    setSelectedTests(prev => prev.filter(tid => tid !== testId && String(tid) !== testIdStr && (!testIdUuid || String(tid) !== testIdUuid)));

    // 2. Strip test from embedded book.subjects
    const currentSubjects = localLiveBook?.subjects || book?.subjects || [];
    const updatedSubjects = currentSubjects.map(s => {
      const newTests = (s.tests || []).filter(t => !(String(t.id) === testIdStr || (testIdUuid && String(t.id) === testIdUuid) || (toUUID(t.id) && String(toUUID(t.id)) === testIdUuid) || (t.name && test.name && String(t.name).trim().toLowerCase() === String(test.name).trim().toLowerCase())));
      const newTopics = (s.topics || []).map(tp => {
        const newTpTests = (tp.tests || []).filter(t => !(String(t.id) === testIdStr || (testIdUuid && String(t.id) === testIdUuid) || (toUUID(t.id) && String(toUUID(t.id)) === testIdUuid) || (t.name && test.name && String(t.name).trim().toLowerCase() === String(test.name).trim().toLowerCase())));
        return { ...tp, tests: newTpTests };
      });
      return { ...s, tests: newTests, topics: newTopics };
    });

    setLocalLiveBook(prev => prev ? ({ ...prev, subjects: updatedSubjects }) : prev);

    try {
      // 3. Delete from Supabase tracked_book_tests and context
      await deleteTrackedBookTest(testId, book?.id);

      // 4. Update embedded subjects in Supabase tracked_books
      if (book?.id) {
        await updateTrackedBook(book.id, { subjects: updatedSubjects });
      }

      // 5. Delete student submissions associated with this test
      if (typeof deleteSubmissionsByTestId === 'function') {
        try {
          await deleteSubmissionsByTestId(testId);
          if (testIdUuid) await deleteSubmissionsByTestId(testIdUuid);
        } catch {}
      }

      showToast(`"${test.name || 'Test'}" veritabanından kalıcı olarak silindi.`, 'success');
    } catch (err) {
      console.error('[handleDeleteTest Error]', err);
      showToast(`Test silinirken hata oluştu: ${err.message || 'Bilinmeyen hata'}`, 'error');
    }
    };
    askConfirm({
      title: 'Testi Kalıcı Sil',
      message: `"${test.name || 'Test'}" testini ve öğrencilerin bu teste ait tüm çözümlerini kalıcı olarak silmek istediğinize emin misiniz?`,
      confirmLabel: 'Evet, Testi Sil',
      tone: 'danger',
      onConfirm: runDeleteTest
    });
  };

  const handleDeleteSubject = (subjId) => {
    const targetSubject = (book?.subjects || []).find(s => String(s.id) === String(subjId));
    const subjName = targetSubject?.name || 'Bu dersi';
    const runDeleteSubject = async () => {

    try {
      // 1. Collect all test IDs belonging to this subject
      const topicIds = new Set((targetSubject?.topics || []).map(tp => String(tp.id)));
      const testIdsToDelete = [];

      (tests || []).forEach(t => {
        const sMatch = String(t.subjectId || t.subject_id || '') === String(subjId) ||
          (targetSubject?.name && String(t.subjectName || t.subject || '').trim().toLowerCase() === String(targetSubject.name).trim().toLowerCase());
        const topMatch = t.topicId && topicIds.has(String(t.topicId));
        if (sMatch || topMatch) {
          testIdsToDelete.push(t.id);
        }
      });

      (targetSubject?.tests || []).forEach(t => {
        if (t?.id) testIdsToDelete.push(t.id);
      });

      (targetSubject?.topics || []).forEach(tp => {
        (tp.tests || []).forEach(t => {
          if (t?.id) testIdsToDelete.push(t.id);
        });
      });

      const uniqueTestIds = Array.from(new Set(testIdsToDelete.map(String)));

      // 2. Optimistic UI update
      const updatedSubjects = (book?.subjects || []).filter(s => String(s.id) !== String(subjId));
      setLocalLiveBook(prev => prev ? ({ ...prev, subjects: updatedSubjects }) : prev);
      if (uniqueTestIds.length > 0) {
        const delSet = new Set(uniqueTestIds);
        setLocalLiveTests(prev => (prev || []).filter(t => !delSet.has(String(t.id)) && (!toUUID(t.id) || !delSet.has(toUUID(t.id)))));
        setSelectedTests(prev => prev.filter(tid => !delSet.has(String(tid))));
      }

      // 3. Persist updated subjects to tracked_books table
      if (book?.id) {
        await updateTrackedBook(book.id, { subjects: updatedSubjects });
      }

      // 4. Batch delete tests and submissions from Supabase and context
      if (uniqueTestIds.length > 0) {
        await batchDeleteTrackedBookTests(uniqueTestIds, book?.id);
        for (const tid of uniqueTestIds) {
          if (typeof deleteSubmissionsByTestId === 'function') {
            try { await deleteSubmissionsByTestId(tid); } catch {}
          }
        }
      }

      showToast(`"${subjName}" dersi ve ilişkili ${uniqueTestIds.length} test başarıyla silindi.`, 'success');
    } catch (err) {
      console.error('[handleDeleteSubject Error]', err);
      showToast(`Ders silinirken hata oluştu: ${err.message || 'Bilinmeyen hata'}`, 'error');
    }
    };
    askConfirm({
      title: 'Dersi ve Testleri Sil',
      message: `"${subjName}" dersini, içindeki tüm konu/testleri ve öğrenci çözümlerini kalıcı olarak silmek istediğinize emin misiniz?`,
      confirmLabel: 'Evet, Dersi Sil',
      tone: 'danger',
      onConfirm: runDeleteSubject
    });
  };

  const handleTopicSave = async () => {
    if (!book || !currentSubject || !newTopicName.trim()) return;
    const subjects = (book.subjects || []).map(subject => {
        if(String(subject.id) === String(currentSubject.id)) {
            const topics = subject.topics || [];
            if (currentTopic) {
                return {...subject, topics: topics.map(t => String(t.id) === String(currentTopic.id) ? { ...t, name: newTopicName } : t)};
            } else {
                 const newTopic = { id: `topic_${Date.now()}`, name: newTopicName };
                 return {...subject, topics: [...topics, newTopic]};
            }
        }
        return subject;
    });
    updateTrackedBook(book.id, { subjects });
    setIsTopicDialogOpen(false);
    setNewTopicName("");
    setCurrentTopic(null);
  };

  const handleDeleteTopic = (subjId, topicId) => {
    const parentSubject = (book?.subjects || []).find(s => String(s.id) === String(subjId));
    const targetTopic = (parentSubject?.topics || []).find(t => String(t.id) === String(topicId));
    const topicName = targetTopic?.name || 'Bu konuyu';

    const runDeleteTopic = async () => {

    try {
      // 1. Collect all test IDs under this topic
      const testIdsToDelete = [];

      (tests || []).forEach(t => {
        const topMatch = String(t.topicId || t.topic_id || '') === String(topicId) ||
          (targetTopic?.name && String(t.topicName || t.unitTopic || '').trim().toLowerCase() === String(targetTopic.name).trim().toLowerCase() && String(t.subjectId || t.subject_id || '') === String(subjId));
        if (topMatch) {
          testIdsToDelete.push(t.id);
        }
      });

      (targetTopic?.tests || []).forEach(t => {
        if (t?.id) testIdsToDelete.push(t.id);
      });

      const uniqueTestIds = Array.from(new Set(testIdsToDelete.map(String)));

      // 2. Optimistic UI update
      const updatedSubjects = (book?.subjects || []).map(subject => {
        if (String(subject.id) === String(subjId)) {
          return { ...subject, topics: (subject.topics || []).filter(t => String(t.id) !== String(topicId)) };
        }
        return subject;
      });

      setLocalLiveBook(prev => prev ? ({ ...prev, subjects: updatedSubjects }) : prev);
      if (uniqueTestIds.length > 0) {
        const delSet = new Set(uniqueTestIds);
        setLocalLiveTests(prev => (prev || []).filter(t => !delSet.has(String(t.id)) && (!toUUID(t.id) || !delSet.has(toUUID(t.id)))));
        setSelectedTests(prev => prev.filter(tid => !delSet.has(String(tid))));
      }

      // 3. Persist updated subjects to tracked_books table
      if (book?.id) {
        await updateTrackedBook(book.id, { subjects: updatedSubjects });
      }

      // 4. Batch delete tests and submissions from Supabase and context
      if (uniqueTestIds.length > 0) {
        await batchDeleteTrackedBookTests(uniqueTestIds, book?.id);
        for (const tid of uniqueTestIds) {
          if (typeof deleteSubmissionsByTestId === 'function') {
            try { await deleteSubmissionsByTestId(tid); } catch {}
          }
        }
      }

      showToast(`"${topicName}" konusu ve ilişkili ${uniqueTestIds.length} test başarıyla silindi.`, 'success');
    } catch (err) {
      console.error('[handleDeleteTopic Error]', err);
      showToast(`Konu silinirken hata oluştu: ${err.message || 'Bilinmeyen hata'}`, 'error');
    }
    };
    askConfirm({
      title: 'Konuyu Kalıcı Sil',
      message: `"${topicName}" konusunu, içindeki tüm testleri ve öğrenci çözümlerini veritabanından kalıcı olarak silmek istediğinize emin misiniz?`,
      confirmLabel: 'Evet, Konuyu Sil',
      tone: 'danger',
      onConfirm: runDeleteTopic
    });
  };

  const handleCleanDuplicateTests = async () => {
    await handleCleanDuplicatesFromDb();
  };

  const handleOpenEditTest = (subject, topic, test) => {
    setCurrentSubject(subject || null);
    setCurrentTopic(topic || null);
    setCurrentTest(test);
    const rawAns = test.answerKey || test.answer_key || {};
    const validAnsKeysCount = Object.keys(rawAns).filter(k => k !== '__meta' && k !== 'meta').length;
    const qCount = Number(test.questionCount || test.question_count) || validAnsKeysCount || 20;

    // Test bazında tip tespiti (karma kitaplar için)
    const ansMeta = rawAns.__meta || {};
    const isExplicitOE = Boolean(
      test.isOpenEnded === true ||
      test.is_open_ended === true ||
      test.questionType === 'acik_uclu' ||
      test.question_type === 'acik_uclu' ||
      ansMeta.isOpenEnded === true ||
      ansMeta.questionType === 'acik_uclu' ||
      (book?.bookType === 'open_ended')
    );

    const isExplicitMC = !isExplicitOE && Boolean(
      test.isOpenEnded === false ||
      test.is_open_ended === false ||
      test.questionType === 'coktan_secmeli' ||
      test.question_type === 'coktan_secmeli' ||
      ansMeta.isOpenEnded === false ||
      ansMeta.questionType === 'coktan_secmeli'
    );

    const hasOptionLetters = Object.entries(rawAns).some(([k, v]) => 
      k !== '__meta' && k !== 'meta' && typeof v === 'string' && /^[A-Ea-e]$/.test(v.trim())
    );

    const testIsOpenEnded = isExplicitOE || (!isExplicitMC && !hasOptionLetters && Boolean(
      (test.name && /açık\s*uçlu|acik\s*uclu|klasik\s*soru|yazılı\s*klasik/i.test(test.name))
    ));

    const testQuestionType = testIsOpenEnded ? 'acik_uclu' : 'coktan_secmeli';

    let detectedStartQNo = Number(
      test.startQuestionNumber || 
      test.start_question_number || 
      test.ilkSoruNo || 
      ansMeta.startQuestionNumber
    ) || 1;

    if (detectedStartQNo === 1 && rawAns && typeof rawAns === 'object') {
      const numericKeys = Object.keys(rawAns)
        .filter(k => k !== '__meta' && k !== 'meta' && !isNaN(Number(k)))
        .map(Number)
        .sort((a, b) => a - b);
      if (numericKeys.length > 0 && numericKeys[0] > 1) {
        detectedStartQNo = numericKeys[0];
      }
    }

    setTestFormData({
      name: test.name || '',
      questionCount: qCount,
      startQuestionNumber: detectedStartQNo,
      answerKey: { ...rawAns },
      pdfUrl: test.pdfUrl || test.pdf_url || '',
      isOpenEnded: testIsOpenEnded,
      questionType: testQuestionType
    });
    setIsTestDialogOpen(true);
  };

  const handleTestSave = async () => {
    if (!book || !testFormData.name?.trim()) {
      showToast('Lütfen test adını giriniz.', 'error');
      return;
    }
    
    const targetSubjectId = currentSubject?.id || currentTest?.subjectId || null;
    const targetTopicId = currentTopic ? String(currentTopic.id) : (currentTest?.topicId || null);

    const isOe = testFormData.isOpenEnded === true || testFormData.questionType === 'acik_uclu';
    const qType = isOe ? 'acik_uclu' : 'coktan_secmeli';

    const startQNo = Number(testFormData.startQuestionNumber) || 1;
    const qCount = Number(testFormData.questionCount) || 20;
    const endQNo = startQNo + qCount - 1;
    const rawAnsKey = testFormData.answerKey || {};
    
    // Prune answers outside of valid question number range [startQNo, endQNo]
    const cleanAnswerKey = {};
    Object.entries(rawAnsKey).forEach(([k, v]) => {
      if (k === '__meta' || k === 'meta') return;
      const num = Number(k);
      if (!isNaN(num)) {
        if (num >= startQNo && num <= endQNo) {
          cleanAnswerKey[num] = v;
          cleanAnswerKey[String(num)] = v;
        }
      }
    });

    const ansMeta = rawAnsKey.__meta || {};
    const enrichedAnswerKey = {
      ...cleanAnswerKey,
      __meta: {
        ...ansMeta,
        isOpenEnded: isOe,
        questionType: qType,
        startQuestionNumber: startQNo
      }
    };

    const nowIso = new Date().toISOString();
    const testPayload = {
      bookId: String(book.id),
      subjectId: targetSubjectId ? String(targetSubjectId) : null,
      topicId: targetTopicId,
      name: testFormData.name.trim(),
      questionCount: qCount,
      startQuestionNumber: startQNo,
      start_question_number: startQNo,
      pdfUrl: testFormData.pdfUrl || '',
      isOpenEnded: isOe,
      is_open_ended: isOe,
      questionType: qType,
      question_type: qType,
      answerKey: enrichedAnswerKey,
      answer_key: enrichedAnswerKey,
      updatedAt: nowIso
    };

    try {
      let addedTest = null;
      if (currentTest) {
        setLocalLiveTests(prev => (prev || []).map(t => String(t.id) === String(currentTest.id) ? { ...t, ...testPayload } : t));
        await updateTrackedBookTest(currentTest.id, testPayload);
      } else {
        addedTest = await addTrackedBookTest(book.id, testPayload);
        if (addedTest) {
          setLocalLiveTests(prev => [...(prev || []), addedTest]);
        }
      }

      // Also persist to embedded subjects inside the book object
      const updatedSubjects = (book.subjects || []).map(s => {
        const isTargetSubj = String(s.id) === String(targetSubjectId);
        let newTests = [...(s.tests || [])];
        if (currentTest) {
          newTests = newTests.map(t => {
            if (String(t.id) === String(currentTest.id) || String(t.name).trim().toLowerCase() === String(currentTest.name).trim().toLowerCase()) {
              return { ...t, ...testPayload, id: t.id || currentTest.id };
            }
            return t;
          });
        } else if (isTargetSubj && !targetTopicId) {
          newTests.push({ ...testPayload, id: addedTest?.id || testPayload.id });
        }

        const newTopics = (s.topics || []).map(tp => {
          const isTargetTopic = String(tp.id) === String(targetTopicId);
          let newTpTests = [...(tp.tests || [])];
          if (currentTest) {
            newTpTests = newTpTests.map(t => {
              if (String(t.id) === String(currentTest.id) || String(t.name).trim().toLowerCase() === String(currentTest.name).trim().toLowerCase()) {
                return { ...t, ...testPayload, id: t.id || currentTest.id };
              }
              return t;
            });
          } else if (isTargetTopic) {
            newTpTests.push({ ...testPayload, id: addedTest?.id || testPayload.id });
          }
          return { ...tp, tests: newTpTests };
        });

        return { ...s, tests: newTests, topics: newTopics };
      });

      const newBookType = isOe && book.bookType === 'standard' ? 'mixed' : (book.bookType || 'mixed');
      setLocalLiveBook(prev => prev ? ({ ...prev, subjects: updatedSubjects, bookType: newBookType }) : prev);
      await updateTrackedBook(book.id, { subjects: updatedSubjects, bookType: newBookType });

      showToast(currentTest ? 'Test başarıyla güncellendi ve kaydedildi.' : 'Yeni test başarıyla eklendi.', 'success');
      setIsTestDialogOpen(false);
    } catch (err) {
      console.error(err);
      showToast('Test kaydedilirken bir hata oluştu.', 'error');
    }
  };

  const handleBulkChangeSubjectTestType = async (subject, targetType) => {
    const isOe = targetType === 'acik_uclu';
    const typeLabel = isOe ? 'Açık Uçlu / Sayısal' : 'Çoktan Seçmeli';
    const topicIdSet = new Set((subject.topics || []).map(tp => String(tp.id)));
    const subjTests = tests.filter(t => {
      const sIdMatch = String(t.subjectId || t.subject_id || '') === String(subject.id) ||
        String(t.subjectId || t.subject_id || t.subject || '').toLowerCase().trim() === String(subject.name || '').toLowerCase().trim();
      const topMatch = t.topicId && topicIdSet.has(String(t.topicId));
      return sIdMatch || topMatch;
    });

    if (subjTests.length === 0) {
      showToast(`"${subject.name}" dersinde test bulunmuyor.`, 'error');
      return;
    }

    const runBulkTypeChange = async () => {

    const updatedSubjTests = subjTests.map(t => {
      const rawAnsKey = t.answerKey || t.answer_key || {};
      const ansMeta = rawAnsKey.__meta || {};
      const enrichedAnsKey = {
        ...rawAnsKey,
        __meta: {
          ...ansMeta,
          isOpenEnded: isOe,
          questionType: targetType
        }
      };
      return {
        ...t,
        isOpenEnded: isOe,
        is_open_ended: isOe,
        questionType: targetType,
        question_type: targetType,
        answerKey: enrichedAnsKey,
        answer_key: enrichedAnsKey
      };
    });

    const subjTestIdSet = new Set(subjTests.map(t => String(t.id)));
    setLocalLiveTests(prev => (prev || []).map(t => {
      if (subjTestIdSet.has(String(t.id))) {
        const rawAnsKey = t.answerKey || t.answer_key || {};
        const ansMeta = rawAnsKey.__meta || {};
        const enrichedAnsKey = {
          ...rawAnsKey,
          __meta: {
            ...ansMeta,
            isOpenEnded: isOe,
            questionType: targetType
          }
        };
        return {
          ...t,
          isOpenEnded: isOe,
          is_open_ended: isOe,
          questionType: targetType,
          question_type: targetType,
          answerKey: enrichedAnsKey,
          answer_key: enrichedAnsKey
        };
      }
      return t;
    }));

    await batchSaveTrackedBookTests(updatedSubjTests);

    // Also update embedded subjects in book if present
    const updatedSubjects = (book.subjects || []).map(s => {
      if (String(s.id) === String(subject.id) || String(s.name).trim().toLowerCase() === String(subject.name).trim().toLowerCase()) {
        const newTests = (s.tests || []).map(t => ({ ...t, isOpenEnded: isOe, is_open_ended: isOe, questionType: targetType, question_type: targetType }));
        const newTopics = (s.topics || []).map(tp => ({
          ...tp,
          tests: (tp.tests || []).map(t => ({ ...t, isOpenEnded: isOe, is_open_ended: isOe, questionType: targetType, question_type: targetType }))
        }));
        return { ...s, tests: newTests, topics: newTopics };
      }
      return s;
    });

    const newBookType = isOe && book.bookType === 'standard' ? 'mixed' : (book.bookType || 'mixed');
    setLocalLiveBook(prev => prev ? ({ ...prev, subjects: updatedSubjects, bookType: newBookType }) : prev);
    await updateTrackedBook(book.id, { subjects: updatedSubjects, bookType: newBookType });

    showToast(`"${subject.name}" dersindeki ${subjTests.length} test başarıyla "${typeLabel}" olarak güncellendi ve kalıcı kaydedildi! 🎉`);
    };
    askConfirm({
      title: 'Toplu Test Tipi Dönüştürme',
      message: `"${subject.name}" dersindeki toplam ${subjTests.length} testin tipini "${typeLabel}" olarak güncellemek istediğinize emin misiniz?`,
      confirmLabel: 'Dönüştür',
      tone: 'indigo',
      onConfirm: runBulkTypeChange
    });
  };

  // --- BULK WIZARD EXECUTION ---
  const handleExecuteBulkText = async () => {
    const { subjectsMap, totalTests } = parsedBulkStructure;
    if (totalTests === 0) {
      showToast("Lütfen geçerli içerik satırları giriniz.", "error");
      return;
    }

    const updatedSubjects = JSON.parse(JSON.stringify(book.subjects || []));
    const testsToBatch = [];
    const genId = (prefix) => prefix + "_" + Date.now().toString() + Math.random().toString(36).substring(2, 7);

    Object.entries(subjectsMap).forEach(([sName, sData]) => {
      let subject = updatedSubjects.find(s => s.name?.toLocaleLowerCase('tr-TR') === sName.toLocaleLowerCase('tr-TR'));
      if (!subject) {
        subject = { id: `subj_${Math.random().toString(36).substr(2, 5)}_${Date.now()}`, name: sName, topics: [] };
        updatedSubjects.push(subject);
      }
      if (!subject.topics) subject.topics = [];

      sData.directTests.forEach((tObj) => {
        const testName = typeof tObj === 'string' ? tObj : tObj.name;
        const rawAns = typeof tObj === 'object' ? tObj.rawAns : "";
        const isOe = (book?.bookType === 'open_ended') ||
          testName.toLowerCase().includes('açık uçlu') ||
          testName.toLowerCase().includes('acik uclu') ||
          testName.toLowerCase().includes('klasik');

        let ansObj = {};
        if (rawAns) {
          if (isOe && (rawAns.includes(',') || !/^[A-Ea-e]+$/.test(rawAns))) {
            rawAns.split(/[,;\s]+/).filter(Boolean).forEach((p, idx) => {
              ansObj[String(idx + 1)] = p.trim();
            });
          } else {
            ansObj = parseAnswerKeyString(rawAns, 20);
          }
        }

        testsToBatch.push({
          id: genId("tbt"),
          bookId: String(book.id),
          subjectId: String(subject.id),
          topicId: null,
          name: testName,
          questionCount: 20,
          answerKey: ansObj,
          isOpenEnded: isOe,
          questionType: isOe ? 'acik_uclu' : 'coktan_secmeli'
        });
      });

      Object.entries(sData.topics).forEach(([tName, testObjs]) => {
        let topic = subject.topics.find(t => t.name?.toLocaleLowerCase('tr-TR') === tName.toLocaleLowerCase('tr-TR'));
        if (!topic) {
          topic = { id: `topic_${Math.random().toString(36).substr(2, 5)}_${Date.now()}`, name: tName };
          subject.topics.push(topic);
        }

        testObjs.forEach((tObj) => {
          const testName = typeof tObj === 'string' ? tObj : tObj.name;
          const rawAns = typeof tObj === 'object' ? tObj.rawAns : "";
          const isOe = (book?.bookType === 'open_ended') ||
            testName.toLowerCase().includes('açık uçlu') ||
            testName.toLowerCase().includes('acik uclu') ||
            testName.toLowerCase().includes('klasik');

          let ansObj = {};
          if (rawAns) {
            if (isOe && (rawAns.includes(',') || !/^[A-Ea-e]+$/.test(rawAns))) {
              rawAns.split(/[,;\s]+/).filter(Boolean).forEach((p, idx) => {
                ansObj[String(idx + 1)] = p.trim();
              });
            } else {
              ansObj = parseAnswerKeyString(rawAns, 20);
            }
          }

          testsToBatch.push({
            id: genId("tbt"),
            bookId: String(book.id),
            subjectId: String(subject.id),
            topicId: String(topic.id),
            name: testName,
            questionCount: 20,
            answerKey: ansObj,
            isOpenEnded: isOe,
            questionType: isOe ? 'acik_uclu' : 'coktan_secmeli'
          });
        });
      });
    });

    setLocalLiveBook(prev => prev ? ({ ...prev, subjects: updatedSubjects }) : prev);
    await updateTrackedBook(book.id, { subjects: updatedSubjects });

    if (testsToBatch.length > 0) {
      setLocalLiveTests(prev => [...(prev || []), ...testsToBatch]);
      await batchSaveTrackedBookTests(testsToBatch);
    }

    showToast(`${totalTests} test ve içerik yapısı başarıyla eklendi! 🎉`);
    setIsBulkWizardOpen(false);
    setBulkTextInput("");
  };

  const handleExecuteBulkSeries = async () => {
    const { subjectName, topicName, isDirectSubject, prefix, testCount, questionCount, rawAnswerKey, testType } = bulkSeriesData;
    if (!subjectName.trim() || testCount <= 0) {
      showToast("Lütfen ders adı ve geçerli test sayısı giriniz.", "error");
      return;
    }

    const isOe = testType === 'acik_uclu' || book?.bookType === 'open_ended';
    let answerKeyObj = {};

    if (rawAnswerKey && rawAnswerKey.trim()) {
      if (isOe && (rawAnswerKey.includes(',') || !/^[A-Ea-e]+$/.test(rawAnswerKey.trim()))) {
        const parts = rawAnswerKey.split(/[,;\s]+/).filter(Boolean);
        parts.forEach((p, idx) => {
          if (idx < (questionCount || 20)) answerKeyObj[String(idx + 1)] = p.trim();
        });
      } else {
        answerKeyObj = parseAnswerKeyString(rawAnswerKey, questionCount || 20);
      }
    }

    const updatedSubjects = JSON.parse(JSON.stringify(book.subjects || []));
    let subject = updatedSubjects.find(s => s.name?.toLocaleLowerCase('tr-TR') === subjectName.trim().toLocaleLowerCase('tr-TR'));

    if (!subject) {
      subject = { id: `subj_${Math.random().toString(36).substr(2, 5)}_${Date.now()}`, name: subjectName.trim(), topics: [] };
      updatedSubjects.push(subject);
    }
    if (!subject.topics) subject.topics = [];

    let topicId = null;
    if (!isDirectSubject && topicName.trim()) {
      let topic = subject.topics.find(t => t.name?.toLocaleLowerCase('tr-TR') === topicName.trim().toLocaleLowerCase('tr-TR'));
      if (!topic) {
        topic = { id: `topic_${Math.random().toString(36).substr(2, 5)}_${Date.now()}`, name: topicName.trim() };
        subject.topics.push(topic);
      }
      topicId = String(topic.id);
    }

    const testsToBatch = [];
    const genId = (prefixStr) => prefixStr + "_" + Date.now().toString() + Math.random().toString(36).substring(2, 7);

    for (let i = 1; i <= testCount; i++) {
      testsToBatch.push({
        id: genId("tbt"),
        bookId: String(book.id),
        subjectId: String(subject.id),
        topicId: topicId,
        name: `${prefix || 'Test'} ${i}`,
        questionCount: questionCount || 20,
        answerKey: answerKeyObj,
        isOpenEnded: isOe,
        questionType: isOe ? 'acik_uclu' : 'coktan_secmeli'
      });
    }

    setLocalLiveBook(prev => prev ? ({ ...prev, subjects: updatedSubjects }) : prev);
    await updateTrackedBook(book.id, { subjects: updatedSubjects });

    if (testsToBatch.length > 0) {
      setLocalLiveTests(prev => [...(prev || []), ...testsToBatch]);
      await batchSaveTrackedBookTests(testsToBatch);
    }

    showToast(`${testCount} adet test başarıyla eklendi! 🎉`);
    setIsBulkWizardOpen(false);
  };

  const handleExecuteJsonImport = async () => {
    if (!jsonInput.trim() || !book) return;
    try {
      const parsedData = JSON.parse(jsonInput);
      
      let rawList = null;
      if (Array.isArray(parsedData.subjects)) rawList = parsedData.subjects;
      else if (Array.isArray(parsedData.dersler)) rawList = parsedData.dersler;
      else if (Array.isArray(parsedData.data)) rawList = parsedData.data;
      else if (Array.isArray(parsedData)) {
        if (parsedData.length === 0) throw new Error("JSON dizisi boş.");
        const first = parsedData[0];
        const isSubjectArray = first && (first.tests || first.testler || first.topics || first.konular || first.uniteler || (!first.questionCount && !first.soruSayisi && !first.answerKey && !first.cevapAnahtari));
        rawList = isSubjectArray ? parsedData : [{ name: book?.title || 'Genel', tests: parsedData }];
      } else if (typeof parsedData === 'object' && parsedData !== null) {
        if (parsedData.tests || parsedData.testler || parsedData.topics || parsedData.konular || parsedData.name || parsedData.ders || parsedData.dersAdi) {
          rawList = [parsedData];
        } else if (parsedData.questionCount || parsedData.soruSayisi || parsedData.answerKey || parsedData.cevapAnahtari) {
          rawList = [{ name: book?.title || 'Genel', tests: [parsedData] }];
        }
      }

      if (!rawList || !Array.isArray(rawList) || rawList.length === 0) {
        throw new Error("Geçersiz format: JSON verisi bir 'subjects' veya 'dersler' dizisi içermelidir.");
      }

      const existingSubjects = localLiveBook?.subjects || book?.subjects || [];
      const existingTestsList = [...(tests || [])];
      const usedExistingTestIds = new Set();
      const allTestsToSave = [];

      const genId = (prefix) => prefix + "_" + Math.random().toString(36).substring(2, 9) + "_" + Date.now().toString(36) + "_" + Math.random().toString(36).substring(2, 7);

      // Deep clone existing subjects so existing subjects, topics and tests are NEVER lost!
      const updatedSubjects = JSON.parse(JSON.stringify(existingSubjects || [])).filter(s => s && s.id !== '__book_meta__');

      // Helper to upsert a test into a subject/topic tests array without losing or duplicating items
      const upsertTestIntoArray = (targetArr, formattedTest) => {
        const testIdStr = String(formattedTest.id);
        const testIdUuid = toUUID(testIdStr);
        const testNameNorm = String(formattedTest.name || '').trim().toLowerCase();

        const existingIdx = targetArr.findIndex(et => {
          if (!et) return false;
          const etId = String(et.id || '');
          if (etId === testIdStr || (testIdUuid && (etId === testIdUuid || toUUID(etId) === testIdUuid))) return true;
          return Boolean(testNameNorm && String(et.name || '').trim().toLowerCase() === testNameNorm);
        });

        if (existingIdx !== -1) {
          targetArr[existingIdx] = { 
            ...targetArr[existingIdx], 
            ...formattedTest, 
            id: targetArr[existingIdx].id || formattedTest.id,
            orderIndex: formattedTest.orderIndex,
            order: formattedTest.order
          };
        } else {
          targetArr.push(formattedTest);
        }
      };

      let hasAnyOpenEnded = false;
      let hasAnyMultipleChoice = false;

      const formatTestPayload = (testData, subjectId, topicId = null, testIdx = 0) => {
        const testNameClean = String(testData.name || testData.testAdi || testData.test_adi || testData.title || testData.adi || `Test ${testIdx + 1}`).trim();

        const testIsOpenEnded =
          testData.isOpenEnded === true ||
          testData.is_open_ended === true ||
          testData.questionType === 'acik_uclu' ||
          testData.question_type === 'acik_uclu' ||
          (book.bookType === 'open_ended' && testData.questionType !== 'coktan_secmeli') ||
          testNameClean.toLowerCase().includes('açık uçlu') ||
          testNameClean.toLowerCase().includes('acik uclu') ||
          testNameClean.toLowerCase().includes('klasik');

        const questionType = testData.questionType || testData.question_type ||
          (testIsOpenEnded ? 'acik_uclu' : 'coktan_secmeli');

        if (testIsOpenEnded || questionType === 'acik_uclu') hasAnyOpenEnded = true;
        else hasAnyMultipleChoice = true;

        // 1. Check if test already exists in this subject/topic or book with matching name or ID
        let existingTest = null;
        if (testData.id) {
          existingTest = existingTestsList.find(t => String(t.id) === String(testData.id));
        }
        if (!existingTest) {
          existingTest = existingTestsList.find(t => {
            if (usedExistingTestIds.has(String(t.id))) return false;
            const nameMatch = String(t.name || '').trim().toLowerCase() === testNameClean.toLowerCase();
            if (!nameMatch) return false;
            const sMatch = String(t.subjectId || '') === String(subjectId);
            const topMatch = topicId ? String(t.topicId || '') === String(topicId) : (!t.topicId || t.topicId === 'direct' || String(t.topicId) === String(subjectId));
            return sMatch && topMatch;
          });
        }
        if (!existingTest) {
          existingTest = existingTestsList.find(t => {
            if (usedExistingTestIds.has(String(t.id))) return false;
            return String(t.name || '').trim().toLowerCase() === testNameClean.toLowerCase();
          });
        }

        let testId;
        if (existingTest) {
          testId = String(existingTest.id);
          usedExistingTestIds.add(testId);
        } else if (testData.id) {
          testId = String(testData.id);
          usedExistingTestIds.add(testId);
        } else {
          testId = genId("tbt");
        }

        const rawAns = testData.answerKey || testData.answer_key || testData.cevapAnahtari || testData.cevap_anahtari || testData.answers || testData.cevaplar;
        const ansCount = rawAns ? (Array.isArray(rawAns) ? rawAns.length : Object.keys(rawAns).filter(k => k !== '__meta').length) : 0;
        const qCount = Number(testData.questionCount || testData.question_count || testData.soruSayisi || testData.soru_sayisi) || ansCount || (existingTest?.questionCount || 20);

        let detectedStartQNo = Number(
          testData.startQuestionNumber || 
          testData.start_question_number || 
          testData.ilkSoruNo || 
          testData.ilk_soru_no || 
          testData.startQuestion || 
          testData.startQNo || 
          existingTest?.startQuestionNumber
        ) || 1;

        if (detectedStartQNo === 1 && rawAns && typeof rawAns === 'object' && !Array.isArray(rawAns)) {
          const numericKeys = Object.keys(rawAns)
            .filter(k => k !== '__meta' && !isNaN(Number(k)))
            .map(Number)
            .sort((a, b) => a - b);
          if (numericKeys.length > 0 && numericKeys[0] > 1) {
            detectedStartQNo = numericKeys[0];
          }
        }

        const assignedOrder = typeof testData.orderIndex === 'number'
          ? testData.orderIndex
          : typeof testData.order === 'number'
            ? testData.order
            : typeof existingTest?.orderIndex === 'number'
              ? existingTest.orderIndex
              : testIdx;

        const testPayload = {
          id: testId,
          bookId: String(book.id),
          subjectId: String(subjectId),
          topicId: topicId ? String(topicId) : null,
          name: testNameClean,
          questionCount: qCount,
          startQuestionNumber: detectedStartQNo,
          start_question_number: detectedStartQNo,
          answerKey: {},
          isOpenEnded: testIsOpenEnded,
          questionType,
          orderIndex: assignedOrder,
          order: assignedOrder,
          pdfUrl: testData.pdfUrl || testData.pdf_url || existingTest?.pdfUrl || '',
          updatedAt: new Date().toISOString()
        };

        if (rawAns) {
          if (Array.isArray(rawAns)) {
            rawAns.forEach((ans, idx) => {
              if (ans !== undefined && ans !== null && ans !== "") {
                testPayload.answerKey[String(detectedStartQNo + idx)] = String(ans);
              }
            });
          } else if (typeof rawAns === 'object') {
            Object.entries(rawAns).forEach(([k, v]) => {
              if (v !== undefined && v !== null && v !== "" && k !== '__meta') {
                testPayload.answerKey[String(k)] = String(v);
              }
            });
          } else if (typeof rawAns === 'string') {
            if (testIsOpenEnded && (rawAns.includes(',') || !/^[A-Ea-e]+$/.test(rawAns.trim()))) {
              rawAns.split(/[,;\s]+/).filter(Boolean).forEach((p, idx) => {
                testPayload.answerKey[String(detectedStartQNo + idx)] = p.trim();
              });
            } else {
              testPayload.answerKey = parseAnswerKeyString(rawAns, testPayload.questionCount, 5, detectedStartQNo);
            }
          }
        } else if (existingTest?.answerKey) {
          testPayload.answerKey = { ...existingTest.answerKey };
        }

        if (!testPayload.answerKey.__meta) {
          testPayload.answerKey.__meta = {};
        }
        testPayload.answerKey.__meta.startQuestionNumber = detectedStartQNo;

        return testPayload;
      };

      for (const subjData of rawList) {
        const subjName = String(subjData.name || subjData.ders || subjData.dersAdi || subjData.title || subjData.subject || book?.title || 'Ders').trim();
        if (!subjName) continue;

        let subject = updatedSubjects.find(s => s && s.name && s.name.toLocaleLowerCase('tr-TR') === subjName.toLocaleLowerCase('tr-TR'));
        if (!subject) {
          subject = {
            id: genId("s"),
            name: subjName,
            topics: [],
            tests: []
          };
          updatedSubjects.push(subject);
        } else {
          if (!Array.isArray(subject.topics)) subject.topics = [];
          if (!Array.isArray(subject.tests)) subject.tests = [];
        }

        // 1. Direct tests under subject (Ders > Test)
        const directTestsRaw = subjData.tests || subjData.testler || subjData.Tests || subjData.denemeler || subjData.items || [];
        if (Array.isArray(directTestsRaw)) {
          directTestsRaw.forEach((testData, tIdx) => {
            const formatted = formatTestPayload(testData, subject.id, null, tIdx);
            allTestsToSave.push(formatted);
            upsertTestIntoArray(subject.tests, formatted);
          });
          subject.tests.sort((a, b) => (a.orderIndex ?? 999999) - (b.orderIndex ?? 999999));
        }

        // 2. Topic-based tests (Ders > Konu > Test)
        const topicsRaw = subjData.topics || subjData.konular || subjData.uniteler || subjData.unite || [];
        if (Array.isArray(topicsRaw)) {
          for (const topicData of topicsRaw) {
            const topicName = String(topicData.name || topicData.konu || topicData.konuAdi || topicData.uniteAdi || topicData.title || 'Konu').trim();
            if (!topicName) continue;

            let topic = (subject.topics || []).find(t => t && t.name && t.name.toLocaleLowerCase('tr-TR') === topicName.toLocaleLowerCase('tr-TR'));
            if (!topic) {
              topic = {
                id: genId("t"),
                name: topicName,
                tests: []
              };
              subject.topics.push(topic);
            } else {
              if (!Array.isArray(topic.tests)) topic.tests = [];
            }

            const topicTestsRaw = topicData.tests || topicData.testler || topicData.Tests || topicData.denemeler || [];
            if (Array.isArray(topicTestsRaw)) {
              topicTestsRaw.forEach((testData, tIdx) => {
                const formatted = formatTestPayload(testData, subject.id, topic.id, tIdx);
                allTestsToSave.push(formatted);
                upsertTestIntoArray(topic.tests, formatted);
              });
              topic.tests.sort((a, b) => (a.orderIndex ?? 999999) - (b.orderIndex ?? 999999));
            }
          }
        }
      }

      if (allTestsToSave.length === 0) {
        throw new Error("JSON verisinde hiçbir test bulunamadı! 'tests' veya 'testler' dizisinin dolu olduğundan emin olun.");
      }

      let newBookType = book.bookType || 'standard';
      if (parsedData.bookType) {
        newBookType = parsedData.bookType;
      } else if (hasAnyOpenEnded && hasAnyMultipleChoice) {
        newBookType = 'mixed';
      } else if (hasAnyOpenEnded && !hasAnyMultipleChoice) {
        newBookType = 'open_ended';
      }

      setLocalLiveBook(prev => prev ? ({ ...prev, subjects: updatedSubjects, bookType: newBookType }) : prev);
      await updateTrackedBook(book.id, { 
        title: book.title,
        publisher: book.publisher,
        subjects: updatedSubjects, 
        bookType: newBookType, 
        updatedAt: new Date().toISOString() 
      });

      if (allTestsToSave.length > 0) {
        setLocalLiveTests(prev => {
          const map = new Map((prev || []).map(t => [String(t.id), t]));
          allTestsToSave.forEach(t => {
            const idStr = String(t.id);
            map.set(idStr, { ...(map.get(idStr) || {}), ...t });
          });
          return Array.from(map.values());
        });
        await batchSaveTrackedBookTests(allTestsToSave);
      }

      showToast(`${book.title} kitabına ${allTestsToSave.length} test ve ${updatedSubjects.length} ders başarıyla güncellendi/eklendi! 🎉`);
      setJsonInput("");
      setIsBulkWizardOpen(false);
    } catch (error) {
      console.error(error);
      showToast("Geçersiz JSON formatı: " + (error.message || "Lütfen verilen örnekleri inceleyin."), "error");
    }
  };

  // --- OPEN ASSIGN DIALOG PREPARATION ---
  const handleOpenAssignModal = () => {
    if (selectedTests.length === 0) return;
    const selectedTestObjs = tests.filter(t => selectedTests.includes(t.id));
    const testNames = selectedTestObjs.map(t => t.name).join(", ");
    setAssignCustomTitle(`${book.title} - ${testNames}`);
    setAssignTargetMode("class");
    setAssignSelectedTargetIds([]);
    setIsAssignDialogOpen(true);
  };

  const handleToggleTargetId = (targetId) => {
    setAssignSelectedTargetIds(prev => 
      prev.includes(targetId) ? prev.filter(id => id !== targetId) : [...prev, targetId]
    );
  };

  const handleAssignSelectedTestsSubmit = async () => {
    if (selectedTests.length === 0 || assignSelectedTargetIds.length === 0) {
      showToast("Lütfen en az bir hedef kitle (Sınıf veya Öğrenci) seçiniz.", "error");
      return;
    }

    const selectedTestObjs = tests.filter(t => selectedTests.includes(t.id));
    const totalQCount = selectedTestObjs.reduce((acc, t) => acc + (t.questionCount || 20), 0);

    let dueDueDate = new Date();
    if (assignExactDueDate) {
      dueDueDate = new Date(assignExactDueDate);
      dueDueDate.setHours(23, 59, 59, 999);
    } else {
      dueDueDate.setDate(dueDueDate.getDate() + (assignDueDateDays || 7));
    }

    await addHomework({
      title: assignCustomTitle || `${book.title} - ${selectedTests.length} Test`,
      description: `${book.title} fiziki kitaptan ${selectedTestObjs.map(t => t.name).join(', ')} testleri çözülecektir.`,
      targetType: assignTargetMode, // 'class' or 'student'
      targetIds: assignSelectedTargetIds,
      dueDate: dueDueDate.toISOString(),
      tests: selectedTests,
      sourceType: 'trackedBook',
      bookId: book.id,
      isBookAssignment: assignAsBook,
      totalQuestions: totalQCount,
      subject: selectedTestObjs[0]?.subjectName || book.publisher || 'Kitap Takibi'
    });

    showToast(`${selectedTests.length} test ${assignTargetMode === 'class' ? 'sınıfa' : 'öğrenciye'} başarıyla ödev olarak atandı!`);
    setIsAssignDialogOpen(false);
    setSelectedTests([]);
    setAssignSelectedTargetIds([]);
    setAssignAsBook(false);
    setAssignExactDueDate("");
  };

  const handleAssignEntireBook = () => {
    setSelectedTests(tests.map(t => t.id));
    setAssignCustomTitle(`${book.title} (Tüm Kitap Görevi)`);
    setAssignAsBook(true);
    setAssignDueDateDays(90);
    setIsAssignDialogOpen(true);
  };

  const handleAssignSubject = (subject) => {
    const subjectTests = tests.filter(t => String(t.subjectId) === String(subject.id));
    if (subjectTests.length === 0) {
      showToast("Bu derse ait test bulunmamaktadır.", "error");
      return;
    }
    setSelectedTests(subjectTests.map(t => t.id));
    setAssignCustomTitle(`${book.title} - ${subject.name} (Görev)`);
    setAssignAsBook(true);
    setAssignDueDateDays(30);
    setIsAssignDialogOpen(true);
  };

  const handleAssignTopic = (topic) => {
    const topicTests = tests.filter(t => String(t.topicId) === String(topic.id));
    if (topicTests.length === 0) {
      showToast("Bu konuya ait test bulunmamaktadır.", "error");
      return;
    }
    setSelectedTests(topicTests.map(t => t.id));
    setAssignCustomTitle(`${book.title} - ${topic.name} (Görev)`);
    setAssignAsBook(false);
    setAssignDueDateDays(14);
    setIsAssignDialogOpen(true);
  };

  const handleAssignSingleTest = (test) => {
    setSelectedTests([test.id]);
    setAssignCustomTitle(`${book.title} - ${test.name}`);
    setAssignAsBook(false);
    setAssignDueDateDays(7);
    setIsAssignDialogOpen(true);
  };

  const handleDeleteHomeworkItem = (hwId) => {
    askConfirm({
      title: 'Ödevi Sil',
      message: 'Bu ödevi ve ilgili değerlendirme kayıtlarını kalıcı olarak silmek istediğinize emin misiniz?',
      confirmLabel: 'Evet, Ödevi Sil',
      tone: 'danger',
      onConfirm: () => {
        if (typeof deleteHomework === 'function') deleteHomework(hwId);
        if (typeof deleteSubmissionsByTestId === 'function') deleteSubmissionsByTestId(hwId);
        showToast("Ödev ve ilişkili değerlendirmeler silindi.");
      }
    });
  };

  const handleResetStudentBookHomework = (hw, stId, stName) => {
    if (!stId) return;
    const runResetStudentHw = async () => {
    try {
      const allBookTests = bookTests.filter(bt => String(bt.bookId) === String(book?.id)).map(bt => bt.id);
      const hwTests = hw?.tests || allBookTests;
      const allTestIds = Array.from(new Set([...hwTests, ...allBookTests]));

      if (typeof deleteStudentSubmissionsForBookOrHw === 'function') {
        await deleteStudentSubmissionsForBookOrHw(stId, hw?.id, book?.id, allTestIds);
      }
      if (typeof clearHomeworkSubmissionsForStudent === 'function') {
        await clearHomeworkSubmissionsForStudent(hw?.id, stId, book?.id);
      }
      showToast(`${stName || 'Öğrenci'} yanıtları başarıyla sıfırlandı. Öğrenci artık testleri baştan çözebilir.`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Sıfırlama sırasında bir hata oluştu.', 'error');
    }
    };
    askConfirm({
      title: 'Öğrenci Ödevini Sıfırla',
      message: `${stName || 'Öğrenci'} adlı öğrencinin bu ödevdeki yanıtları sıfırlanacak ve testleri baştan çözebilecek. Emin misiniz?`,
      confirmLabel: 'Evet, Sıfırla',
      tone: 'amber',
      onConfirm: runResetStudentHw
    });
  };

  const handleResetSingleBookTestForStudent = (hw, stId, testId, testName, stName, subId) => {
    if (!stId || !testId) return;
    const runResetSingleTest = async () => {
    try {
      if (subId && typeof deleteSubmission === 'function') {
        await deleteSubmission(subId);
      }
      if (typeof deleteStudentSubmissionsForBookOrHw === 'function') {
        await deleteStudentSubmissionsForBookOrHw(stId, hw?.id, book?.id, [testId]);
      }
      if (typeof clearHomeworkSubmissionsForStudent === 'function') {
        await clearHomeworkSubmissionsForStudent(hw?.id, stId, book?.id, [testId]);
      }
      showToast(`${stName || 'Öğrenci'} için "${testName}" testi başarıyla sıfırlandı.`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Sıfırlama sırasında bir hata oluştu.', 'error');
    }
    };
    askConfirm({
      title: 'Test Yanıtını Sıfırla',
      message: `${stName || 'Öğrenci'} adlı öğrencinin "${testName || 'Test'}" testindeki tüm yanıtlarını sıfırlamak istiyor musunuz? Öğrenci bu testi baştan çözebilecek.`,
      confirmLabel: 'Evet, Sıfırla',
      tone: 'amber',
      onConfirm: runResetSingleTest
    });
  };

  const handleResetEntireHomework = (hw) => {
    const runResetEntireHw = async () => {
    try {
      const allBookTests = bookTests.filter(bt => String(bt.bookId) === String(book?.id)).map(bt => bt.id);
      const hwTests = hw?.tests || allBookTests;
      const allTestIds = Array.from(new Set([...hwTests, ...allBookTests]));

      if (typeof deleteBookSubmissionsForEveryone === 'function') {
        await deleteBookSubmissionsForEveryone(book?.id, hw?.id, allTestIds);
      }

      for (const st of (students || [])) {
        if (typeof deleteStudentSubmissionsForBookOrHw === 'function') {
          await deleteStudentSubmissionsForBookOrHw(st.id, hw?.id, book?.id, allTestIds);
        }
        if (typeof clearHomeworkSubmissionsForStudent === 'function') {
          await clearHomeworkSubmissionsForStudent(hw?.id, st.id, book?.id);
        }
      }
      showToast('Tüm öğrencilerin yanıtları başarıyla sıfırlandı.', 'success');
    } catch (e) {
      console.error(e);
      showToast('Sıfırlama sırasında hata oluştu.', 'error');
    }
    };
    askConfirm({
      title: 'Tüm Ödevi Sıfırla',
      message: `"${hw.title}" ödevine ait TÜM öğrencilerin çözümlerini ve yanıtlarını sıfırlamak istediğinize emin misiniz?`,
      confirmLabel: 'Tümünü Sıfırla',
      tone: 'danger',
      onConfirm: runResetEntireHw
    });
  };

  const handleResetMistakeSubmission = (mistake) => {
    const stName = mistake.studentName || mistake.submission?.studentName || 'Öğrenci';
    const testName = mistake.testDef?.name || 'Test';
    const runResetMistake = async () => {
    try {
      const stId = mistake.studentId || mistake.submission?.studentId;
      const testId = mistake.testDef?.id;
      const hwId = mistake.submission?.hwId || mistake.submission?.homeworkId;

      if (typeof deleteSubmission === 'function' && mistake.submission?.id) {
        await deleteSubmission(mistake.submission.id);
      }
      if (typeof deleteStudentSubmissionsForBookOrHw === 'function') {
        await deleteStudentSubmissionsForBookOrHw(stId, hwId, book?.id, [testId]);
      }
      if (typeof clearHomeworkSubmissionsForStudent === 'function') {
        await clearHomeworkSubmissionsForStudent(hwId, stId, book?.id);
      }
      showToast(`${stName} için "${testName}" testi başarıyla sıfırlandı. Öğrenci artık teste tekrar sonuç girebilir.`, 'success');
    } catch (e) {
      console.error(e);
      showToast('Sıfırlama sırasında bir hata oluştu.', 'error');
    }
    };
    askConfirm({
      title: 'Öğrenci Testini Sıfırla',
      message: `${stName} adlı öğrencinin "${testName}" testindeki tüm yanıtlarını sıfırlamak istiyor musunuz? Öğrenci teste tekrar sonuç girebilecek.`,
      confirmLabel: 'Evet, Sıfırla',
      tone: 'amber',
      onConfirm: runResetMistake
    });
  };

  const handleDownloadMistakes = () => {
    if (!book || filteredMistakes.length === 0) {
      showToast("İndirilecek yanlış bulunamadı.", "error");
      return;
    }
    
    let content = `"${book.title}" Kitabı Yanlış Analizi\n====================================\n\n`;
    
    const sorted = [...filteredMistakes].sort((a, b) => {
       if (a.subjectName !== b.subjectName) return a.subjectName.localeCompare(b.subjectName);
       if (a.topicName !== b.topicName) return a.topicName.localeCompare(b.topicName);
       return a.testDef.name.localeCompare(b.testDef.name);
    });

    let currentSubjectName = "";
    let currentTopicName = "";

    sorted.forEach(m => {
       if (m.subjectName !== currentSubjectName) {
           content += `\nDERS: ${m.subjectName}\n--------------------\n`;
           currentSubjectName = m.subjectName;
           currentTopicName = "";
       }
       if (m.topicName !== currentTopicName) {
           content += `  Konu: ${m.topicName}\n`;
           currentTopicName = m.topicName;
       }
       const questionsStr = m.questionData.map(q => q.num + (q.isBlank ? " (Boş)" : "")).join(", ");
       content += `    - Test: ${m.testDef.name} | Öğrenci: ${m.submission.studentName} | Hatalı Sorular: ${questionsStr}\n`;
    });
    
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `yanlis-analizi-${book.title.replace(/ /g, '_')}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Yanlış analizi indirildi.");
  };

  const handleCleanDuplicatesFromDb = () => {
    if (!book?.id) return;
    const runCleanDuplicates = async () => {

    try {
      showToast("Mükerrer testler taranıyor...", "info");
      const candidateBookIds = Array.from(new Set([toUUID(book.id), String(book.id), toUUID(id), String(id)].filter(Boolean)));
      
      const { data: dbTests, error: fetchErr } = await supabase
        .from('tracked_book_tests')
        .select('*')
        .in('book_id', candidateBookIds)
        .order('created_at', { ascending: true });

      if (fetchErr) throw fetchErr;
      if (!dbTests || dbTests.length === 0) {
        showToast("Veritabanında bu kitaba ait test bulunamadı.", "info");
        return;
      }

      // Group by canonical key: normalized test name
      const groups = new Map();
      dbTests.forEach(t => {
        const nameKey = String(t.name || '').trim().toLowerCase();
        if (!nameKey) return;
        if (!groups.has(nameKey)) groups.set(nameKey, []);
        groups.get(nameKey).push(t);
      });

      const toDeleteIds = [];

      groups.forEach((group) => {
        if (group.length > 1) {
          // Sort group to pick the best test to KEEP:
          // 1. Matches subject_id of book.subjects directly
          // 2. Has more answer keys
          // 3. Oldest created_at
          group.sort((a, b) => {
            const aMatchesSubj = book.subjects?.some(s => String(s.id) === String(a.subject_id)) ? 1 : 0;
            const bMatchesSubj = book.subjects?.some(s => String(s.id) === String(b.subject_id)) ? 1 : 0;
            if (aMatchesSubj !== bMatchesSubj) return bMatchesSubj - aMatchesSubj;

            const aAnsCount = Object.keys(a.answer_key || {}).filter(k => k !== '__meta').length;
            const bAnsCount = Object.keys(b.answer_key || {}).filter(k => k !== '__meta').length;
            if (aAnsCount !== bAnsCount) return bAnsCount - aAnsCount;

            return new Date(a.created_at || 0) - new Date(b.created_at || 0);
          });

          // Keep the first (best), delete the rest
          for (let i = 1; i < group.length; i++) {
            toDeleteIds.push(group[i].id);
          }
        }
      });

      // Also clean up any test with name === 'Test' and no answer key
      dbTests.forEach(t => {
        if (String(t.name || '').trim().toLowerCase() === 'test' && !toDeleteIds.includes(t.id)) {
          const ansCount = Object.keys(t.answer_key || {}).filter(k => k !== '__meta').length;
          if (ansCount === 0) {
            toDeleteIds.push(t.id);
          }
        }
      });

      // Clear local storage cache
      try {
        localStorage.removeItem('eTestTrackedBookTests');
      } catch {}

      if (toDeleteIds.length === 0) {
        await fetchLiveDirect();
        if (refreshTrackedBooks) await refreshTrackedBooks(true);
        showToast("Veritabanı ve liste tertemiz! Mükerrer kayıt bulunamadı. ✨", "success");
        return;
      }

      // Also clean duplicate tests from embedded book.subjects
      const toDeleteSet = new Set(toDeleteIds.map(String));
      toDeleteIds.forEach(did => {
        const u = toUUID(did);
        if (u) toDeleteSet.add(u);
      });

      const currentSubjects = localLiveBook?.subjects || book?.subjects || [];
      const cleanedSubjects = currentSubjects.map(s => {
        const seenInSubj = new Set();
        const newTests = (s.tests || []).filter(t => {
          if (!t) return false;
          const tid = String(t.id || '');
          const tidU = toUUID(tid);
          if (toDeleteSet.has(tid) || (tidU && toDeleteSet.has(tidU))) return false;
          const nameK = String(t.name || t.testAdi || '').trim().toLowerCase();
          if (nameK && seenInSubj.has(nameK)) return false;
          if (nameK) seenInSubj.add(nameK);
          return true;
        });

        const newTopics = (s.topics || []).map(tp => {
          const seenInTopic = new Set();
          const newTpTests = (tp.tests || []).filter(t => {
            if (!t) return false;
            const tid = String(t.id || '');
            const tidU = toUUID(tid);
            if (toDeleteSet.has(tid) || (tidU && toDeleteSet.has(tidU))) return false;
            const nameK = String(t.name || t.testAdi || '').trim().toLowerCase();
            if (nameK && seenInTopic.has(nameK)) return false;
            if (nameK) seenInTopic.add(nameK);
            return true;
          });
          return { ...tp, tests: newTpTests };
        });

        return { ...s, tests: newTests, topics: newTopics };
      });

      setLocalLiveBook(prev => prev ? ({ ...prev, subjects: cleanedSubjects }) : prev);
      if (book?.id) {
        await updateTrackedBook(book.id, { subjects: cleanedSubjects });
      }

      // Use batchDeleteTrackedBookTests which deletes from tracked_book_tests, submissions, context & localStorage
      await batchDeleteTrackedBookTests(toDeleteIds, book?.id);

      // Refresh live
      await fetchLiveDirect();
      if (refreshTrackedBooks) await refreshTrackedBooks(true);

      showToast(`✓ ${toDeleteIds.length} mükerrer test veritabanından başarıyla temizlendi! ✨`, "success");
    } catch (err) {
      console.error('[CleanDuplicates Error]', err);
      showToast(`Temizleme sırasında hata: ${err.message || 'Bilinmeyen hata'}`, "error");
    }
    };
    askConfirm({
      title: 'Mükerrer Kayıtları Temizle',
      message: `"${book.title}" kitabındaki mükerrer kopya testler taranıp veritabanından ve önbellekten temizlenecek. Devam etmek istiyor musunuz?`,
      confirmLabel: 'Tara ve Temizle',
      tone: 'indigo',
      onConfirm: runCleanDuplicates
    });
  };

  if (!book) return <QuizLoadingState message="Kitap İçeriği Yükleniyor..." />;

  const bookTypeLabel = book.bookType === 'open_ended'
    ? '✍️ Açık Uçlu Kitap'
    : book.bookType === 'mixed'
      ? '🔀 Karma Kitap'
      : '🔘 Standart Soru Bankası';
  const optBadge = book.bookType !== 'open_ended'
    ? (book.optionCount === 4 ? ' • 🎯 4 Şık Optik (Ortaokul / LGS)' : ' • 🎯 5 Şık Optik (Lise / YKS)')
    : '';

  const totalTopicsCount = (book.subjects || []).reduce((acc, s) => acc + (s?.topics?.length || 0), 0);
  const totalBookQuestionsCount = tests.reduce((acc, t) => acc + (t.questionCount || 0), 0);
  const contentSearchNorm = contentSearch.trim().toLowerCase();
  const matchesTestFilters = (t, subjName = '', topicName = '') => {
    const isOe = Boolean(t?.isOpenEnded || t?.questionType === 'acik_uclu');
    if (contentTypeFilter === 'oe' && !isOe) return false;
    if (contentTypeFilter === 'mc' && isOe) return false;
    if (!contentSearchNorm) return true;
    return (
      String(t?.name || '').toLowerCase().includes(contentSearchNorm) ||
      String(subjName || '').toLowerCase().includes(contentSearchNorm) ||
      String(topicName || '').toLowerCase().includes(contentSearchNorm)
    );
  };

  return (
    <PageShell maxWidth="max-w-7xl" className={selectedTests.length > 0 ? '!pb-28' : ''}>
      <PageHeader
        title={book.title}
        subtitle={`İçerik & Ödev Takip Stüdyosu • ${book.publisher} • ${bookTypeLabel}${optBadge}`}
        icon={BookMarked}
        iconGradient="from-indigo-500 via-violet-500 to-fuchsia-500"
        backTo="/books"
        backLabel="Kitaplar"
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCleanDuplicatesFromDb}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs sm:text-sm font-extrabold text-rose-500 transition hover:bg-rose-500/20"
              title="Mükerrer ve boş kopya testleri veritabanından temizle"
            >
              <RotateCcw size={15} /> Mükerrerleri Temizle
            </button>
            <button
              onClick={() => {
                setBookSettingsForm({
                  title: book.title,
                  publisher: book.publisher,
                  bookType: book.bookType || 'standard',
                  optionCount: book.optionCount || 5,
                  pdfUrl: book.pdfUrl || '',
                  maxPage: book.maxPage !== undefined && book.maxPage !== null ? book.maxPage : (book.raw_data?.maxPage || ''),
                  hideAnswerKey: book.hideAnswerKey !== undefined ? book.hideAnswerKey : (book.raw_data?.hideAnswerKey !== false)
                });
                setIsBookSettingsDialogOpen(true);
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs sm:text-sm font-extrabold text-[var(--color-text)] transition hover:bg-[var(--color-surface-hover)]"
            >
              <Settings size={15} /> Ayarlar
            </button>
            <button
              onClick={handleAssignEntireBook}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3.5 py-2 text-xs sm:text-sm font-black text-white shadow-md shadow-amber-500/20 transition hover:brightness-105"
            >
              <BookOpen size={15} /> Tüm Kitabı Ata
            </button>
            <button
              onClick={() => setIsBulkWizardOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-3.5 py-2 text-xs sm:text-sm font-black text-white shadow-md shadow-indigo-500/20 transition hover:brightness-105"
            >
              <Zap size={15} /> Toplu Ekle
            </button>
            <button
              onClick={() => { setCurrentSubject(null); setNewSubjectName(""); setIsSubjectDialogOpen(true); }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2 text-xs sm:text-sm font-black text-white shadow-md shadow-emerald-500/20 transition hover:brightness-105"
            >
              <Plus size={15} /> Ders Ekle
            </button>
          </div>
        )}
      />

      {/* ── STUDIO OVERVIEW KPI STRIP ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mt-4 mb-5">
        <StatCard
          label="İçerik Yapısı"
          value={`${book.subjects?.length || 0} Ders`}
          subtext={`${totalTopicsCount} konu / ünite`}
          icon={Layers}
          tone="indigo"
        />
        <StatCard
          label="Test Envanteri"
          value={`${tests.length} Test`}
          subtext={`${totalBookQuestionsCount} toplam soru`}
          icon={FileText}
          tone="sky"
        />
        <StatCard
          label="Ödev Tamamlanma"
          value={`%${homeworkAnalytics.completionRate}`}
          subtext={`${homeworkAnalytics.totalAssigned} ödev • ${homeworkAnalytics.totalTargetStudents} öğrenci`}
          icon={CheckSquare}
          tone="emerald"
          progressPct={homeworkAnalytics.completionRate}
        />
        <StatCard
          label="Yanlış Analizi"
          value={filteredMistakes?.length || 0}
          subtext="Tespit edilen hatalı test"
          icon={ListX}
          tone="rose"
        />
      </div>

      {/* ── MODERN SEGMENTED GLASS TABS ── */}
      <div className="mb-6 inline-flex flex-wrap gap-1.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-1.5 shadow-xs backdrop-blur-md">
        <button
          type="button"
          onClick={() => setActiveTab("contents")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold transition ${
            activeTab === "contents"
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          <BookOpen size={16} /> İçindekiler Yapısı
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("homeworks")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold transition ${
            activeTab === "homeworks"
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          <CheckSquare size={16} /> Atanan Ödevler &amp; İlerleme
          {bookHomeworks.length > 0 && (
            <span className={`rounded-full px-2 py-0.5 text-[11px] font-black leading-none ${
              activeTab === "homeworks" ? 'bg-white/25 text-white' : 'bg-indigo-500/15 text-indigo-500'
            }`}>
              {bookHomeworks.length}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("mistakes")}
          className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold transition ${
            activeTab === "mistakes"
              ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/25'
              : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
          }`}
        >
          <ListX size={16} /> Yanlış Analizi
          {filteredMistakes && filteredMistakes.length > 0 && (
            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-black leading-none text-white">
              {filteredMistakes.length}
            </span>
          )}
        </button>
      </div>

      {/* ── TAB 1: CONTENTS TAB (İÇİNDEKİLER YAPISI) ── */}
      {activeTab === "contents" && (
        <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-5 sm:p-6 shadow-sm backdrop-blur-md">
          {book.subjects && book.subjects.length > 0 ? (
            <div className="flex flex-col gap-5">
              {/* Studio Toolbar: Search + Type Filter + Quick Actions */}
              <div className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-4 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative w-full sm:w-64">
                    <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-text-muted)]" />
                    <input
                      type="text"
                      value={contentSearch}
                      onChange={(e) => setContentSearch(e.target.value)}
                      placeholder="Ders, konu veya test ara..."
                      className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 pr-3 pl-9 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
                    {[
                      { id: 'all', label: 'Tümü' },
                      { id: 'mc', label: 'Çoktan Seçmeli' },
                      { id: 'oe', label: 'Açık Uçlu' }
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setContentTypeFilter(f.id)}
                        className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                          contentTypeFilter === f.id
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCleanDuplicateTests}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-extrabold text-rose-500 transition hover:bg-rose-500/20"
                    title="Kitap içerisindeki mükerrer/çift kayıtlı testleri bulup veritabanından temizler"
                  >
                    🧹 Mükerrerleri Temizle
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetchLiveDirect();
                      if (refreshTrackedBooks) {
                        await refreshTrackedBooks();
                      }
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-extrabold text-indigo-500 transition hover:bg-indigo-500/20"
                  >
                    <RefreshCw size={13} /> Yenile
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const allOpenSubj = {};
                      const allOpenTop = {};
                      book.subjects?.forEach(s => {
                        allOpenSubj[s.id] = false;
                        s.topics?.forEach(t => { allOpenTop[t.id] = false; });
                      });
                      setCollapsedSubjects(allOpenSubj);
                      setCollapsedTopics(allOpenTop);
                    }}
                    className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)] transition hover:border-indigo-400"
                  >
                    Tümünü Aç
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const allClosedSubj = {};
                      const allClosedTop = {};
                      book.subjects?.forEach(s => {
                        allClosedSubj[s.id] = true;
                        s.topics?.forEach(t => { allClosedTop[t.id] = true; });
                      });
                      setCollapsedSubjects(allClosedSubj);
                      setCollapsedTopics(allClosedTop);
                    }}
                    className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)] transition hover:border-indigo-400"
                  >
                    Tümünü Kapat
                  </button>
                </div>
              </div>

              {/* Sticky Topic / Section Quick Jump Strip */}
              {(() => {
                const jumpItems = [];
                (book.subjects || []).forEach((s) => {
                  if ((s.topics || []).length > 0) {
                    s.topics.forEach((tp) => {
                      const tpCount = resolveTopicTests(tp).length;
                      jumpItems.push({ subjId: s.id, topicId: tp.id, label: tp.name, count: tpCount });
                    });
                  } else {
                    jumpItems.push({ subjId: s.id, topicId: null, label: s.name, count: resolveSubjectDirectTests(s).length });
                  }
                });
                if (jumpItems.length < 2) return null;
                return (
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-[var(--color-text-muted)] shrink-0 pr-1">
                      <Compass size={13} className="text-indigo-500" /> Hızlı Git:
                    </span>
                    {jumpItems.map((ji) => (
                      <button
                        key={`${ji.subjId}_${ji.topicId || 'direct'}`}
                        type="button"
                        onClick={() => handleJumpToManageTopic(ji.subjId, ji.topicId)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--color-text)] whitespace-nowrap transition hover:border-indigo-400 hover:text-indigo-500"
                      >
                        <span className="max-w-[170px] truncate">{ji.label}</span>
                        <span className="rounded-md bg-[var(--color-surface-hover)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-muted)]">
                          {ji.count}
                        </span>
                      </button>
                    ))}
                  </div>
                );
              })()}

              {book.subjects.map(subject => {
                const topicsList = subject.topics || [];
                const directTests = resolveSubjectDirectTests(subject).filter((t) => matchesTestFilters(t, subject.name, ''));

                let totalSubjectTopicTests = 0;
                topicsList.forEach(tp => {
                  const tList = (testLookup.byTopic.get(String(tp.id)) || []).filter((t) => matchesTestFilters(t, subject.name, tp.name));
                  totalSubjectTopicTests += tList.length;
                });

                const isFiltering = Boolean(contentSearchNorm || contentTypeFilter !== 'all');
                if (isFiltering && directTests.length === 0 && totalSubjectTopicTests === 0 && !String(subject.name || '').toLowerCase().includes(contentSearchNorm)) {
                  return null;
                }

                // Open by default unless explicitly toggled to true (closed)
                const isExpanded = collapsedSubjects[subject.id] !== true;

                return (
                  <div id={`manage-subj-${subject.id}`} key={subject.id} className="overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xs transition hover:border-indigo-500/35 scroll-mt-4">
                    
                    {/* Subject Header */}
                    <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--color-surface-hover)]/80 px-5 py-3.5" style={{ borderBottom: isExpanded ? '1px solid var(--color-border)' : 'none' }}>
                      <div 
                        onClick={() => toggleSubject(subject.id)}
                        className="flex flex-1 cursor-pointer items-center gap-2.5 min-w-0"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-500">
                          {isExpanded ? <ChevronDown size={17} /> : <ChevronRight size={17} />}
                        </span>
                        <h3 className="m-0 truncate text-base sm:text-lg font-black text-[var(--color-text)]">
                          {subject.name}
                        </h3>
                        <span className="rounded-full border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-500">
                          {topicsList.length > 0 ? `${topicsList.length} Konu • ${totalSubjectTopicTests + directTests.length} Test` : directTests.length > 0 ? `${directTests.length} Test` : 'İçerik Yok'}
                        </span>
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button onClick={(e) => { e.stopPropagation(); handleBulkChangeSubjectTestType(subject, 'acik_uclu'); }} className="cursor-pointer rounded-xl border border-violet-500/30 bg-violet-500/10 px-2.5 py-1.5 text-[11px] font-extrabold text-violet-500 transition hover:bg-violet-500/20" title="Bu dersteki tüm testleri Açık Uçlu / Sayısal yap">
                          ✍️ Açık Uçlu Yap
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleBulkChangeSubjectTestType(subject, 'coktan_secmeli'); }} className="cursor-pointer rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-[11px] font-extrabold text-indigo-500 transition hover:bg-indigo-500/20" title="Bu dersteki tüm testleri Çoktan Seçmeli yap">
                          🔘 ÇS Yap
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleAssignSubject(subject); }} className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 px-3 py-1.5 text-xs font-black text-white shadow-sm" title="Tüm Dersi Ödev Olarak Ata">
                          <BookOpen size={13} /> Dersi Ata
                        </button>
                        <button onClick={() => { setCurrentSubject(subject); setNewSubjectName(subject.name); setIsSubjectDialogOpen(true); }} className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 text-[var(--color-text-muted)] hover:text-indigo-500" title="Dersi Düzenle">
                          <Edit size={14} />
                        </button>
                        <button onClick={() => handleDeleteSubject(subject.id)} className="cursor-pointer rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20" title="Dersi Sil">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Expanded Subject Content */}
                    {isExpanded && (
                      <div className="p-5">

                        {/* Direct Tests (when Ders > Test structure) */}
                        {directTests.length > 0 && (
                          <div className="mb-5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)]/60 p-4">
                            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                              <h4 className="m-0 flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-sky-500">
                                <FileText size={14} /> Direkt Testler ({directTests.length})
                              </h4>
                              <button
                                type="button"
                                onClick={() => toggleGroupSelection(directTests.map(dt => dt.id))}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-indigo-500"
                              >
                                <CheckSquare size={12} />
                                {directTests.every(dt => selectedTests.includes(dt.id)) ? 'Seçimi Kaldır' : 'Tümünü Seç'}
                              </button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                              {directTests.map(test => {
                                const isChecked = selectedTests.includes(test.id);
                                const isOe = test.isOpenEnded || test.questionType === 'acik_uclu';
                                const keyCount = test.answerKey ? Object.keys(test.answerKey).filter(k => k !== '__meta').length : 0;
                                return (
                                  <div
                                    key={test.id}
                                    className={`flex items-center justify-between gap-2 rounded-2xl border p-3 transition ${
                                      isChecked
                                        ? 'border-indigo-500 bg-indigo-500/8 ring-2 ring-indigo-500/20'
                                        : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/50'
                                    }`}
                                  >
                                    <div className="flex min-w-0 items-center gap-2.5">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => toggleTestSelection(test.id)}
                                        className="h-4 w-4 shrink-0 cursor-pointer accent-indigo-600"
                                      />
                                      <div className="min-w-0">
                                        <h5 className="m-0 truncate text-sm font-black text-[var(--color-text)]">{test.name}</h5>
                                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                                          <span>{test.questionCount} Soru</span>
                                          <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                                            isOe ? 'bg-violet-500/12 text-violet-500' : 'bg-indigo-500/10 text-indigo-500'
                                          }`}>
                                            {isOe ? 'Açık Uçlu' : 'ÇS'}
                                          </span>
                                          {keyCount > 0 && (
                                            <span className="text-emerald-500 font-extrabold">• {keyCount} Anahtar</span>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-1">
                                      <button className="cursor-pointer rounded-lg border border-sky-500/30 bg-sky-500/10 p-1.5 text-sky-500 hover:bg-sky-500/20" onClick={() => handleAssignSingleTest(test)} title="Bu Teste Bitirme Tarihi / Ödev Ata">
                                        <Calendar size={13} />
                                      </button>
                                      <button className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-1.5 text-[var(--color-text)] hover:text-indigo-500" onClick={(e) => { e.stopPropagation(); handleOpenEditTest(subject, null, test); }} title="Bu Testi Düzenle">
                                        <Edit size={13} />
                                      </button>
                                      <button className="cursor-pointer rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20" onClick={() => handleDeleteTest(test)} title="Bu Testi Sil">
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Topics List (when Ders > Konu > Test structure) */}
                        {topicsList.map(topic => {
                          const topicTests = resolveTopicTests(topic).filter((t) => matchesTestFilters(t, subject.name, topic.name));
                          if (isFiltering && topicTests.length === 0 && !String(topic.name || '').toLowerCase().includes(contentSearchNorm)) {
                            return null;
                          }
                          const isTopicExpanded = collapsedTopics[topic.id] !== true;

                          const topicDraftKey = `topic_${topic.id}`;
                          const topicDraft = quickTestDrafts[topicDraftKey] || { name: '', qCount: 20 };
                          const isAllTopicSelected = topicTests.length > 0 && topicTests.every(tt => selectedTests.includes(tt.id));

                          return (
                            <div id={`manage-topic-${topic.id}`} key={topic.id} className="my-2 ml-1 border-l-4 border-indigo-500 pl-4 pb-3 scroll-mt-4">
                              <div className="mb-2.5 flex flex-wrap items-center gap-2">
                                <div 
                                  onClick={() => toggleTopic(topic.id)}
                                  className="flex flex-1 cursor-pointer items-center gap-2 min-w-0"
                                >
                                  {isTopicExpanded ? <ChevronDown size={16} className="text-indigo-500 shrink-0" /> : <ChevronRight size={16} className="text-indigo-500 shrink-0" />}
                                  <h4 className="m-0 flex items-center gap-1.5 truncate text-sm sm:text-base font-extrabold text-[var(--color-text)]">
                                    <FileText size={15} className="text-violet-500 shrink-0" /> {topic.name}
                                  </h4>
                                  <span className="rounded-full border border-[var(--color-border)] bg-[var(--color-surface-hover)] px-2 py-0.5 text-[11px] font-extrabold text-[var(--color-text-muted)]">
                                    {topicTests.length} Test
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {topicTests.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => toggleGroupSelection(topicTests.map(tt => tt.id))}
                                      className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-extrabold transition ${
                                        isAllTopicSelected
                                          ? 'border-indigo-500 bg-indigo-500/12 text-indigo-500'
                                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-indigo-500'
                                      }`}
                                      title="Bu konudaki tüm testleri seç/bırak"
                                    >
                                      <CheckSquare size={12} /> {isAllTopicSelected ? 'Seçildi' : 'Tümünü Seç'}
                                    </button>
                                  )}
                                  <button onClick={() => handleAssignTopic(topic)} className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 text-xs font-extrabold text-sky-500 transition hover:bg-sky-500/20" title="Bu Konudaki Testlere Bitirme Tarihi / Ödev Ata">
                                    <Calendar size={12} /> Ata
                                  </button>
                                  <button onClick={() => { setCurrentSubject(subject); setCurrentTopic(topic); setNewTopicName(topic.name); setIsTopicDialogOpen(true); }} className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 text-[var(--color-text-muted)] hover:text-indigo-500"><Edit size={13} /></button>
                                  <button onClick={() => handleDeleteTopic(subject.id, topic.id)} className="cursor-pointer rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20"><Trash2 size={13} /></button>
                                </div>
                              </div>

                              {/* Tests under Topic */}
                              {isTopicExpanded && (
                                <div className="mt-2.5">
                                  <div className="mb-3 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                                    {topicTests.length > 0 ? (
                                      topicTests.map(test => {
                                        const isChecked = selectedTests.includes(test.id);
                                        const isOe = test.isOpenEnded || test.questionType === 'acik_uclu';
                                        const keyCount = test.answerKey ? Object.keys(test.answerKey).filter(k => k !== '__meta').length : 0;
                                        return (
                                          <div
                                            key={test.id}
                                            className={`flex items-center justify-between gap-2 rounded-2xl border p-3 transition ${
                                              isChecked
                                                ? 'border-indigo-500 bg-indigo-500/8 ring-2 ring-indigo-500/20'
                                                : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/50'
                                            }`}
                                          >
                                            <div className="flex min-w-0 items-center gap-2.5">
                                              <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() => toggleTestSelection(test.id)}
                                                className="h-4 w-4 shrink-0 cursor-pointer accent-indigo-600"
                                              />
                                              <div className="min-w-0">
                                                <h5 className="m-0 truncate text-sm font-black text-[var(--color-text)]">{test.name}</h5>
                                                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                                                  <span>{test.questionCount} Soru</span>
                                                  <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${
                                                    isOe ? 'bg-violet-500/12 text-violet-500' : 'bg-indigo-500/10 text-indigo-500'
                                                  }`}>
                                                    {isOe ? 'Açık Uçlu' : 'ÇS'}
                                                  </span>
                                                  {keyCount > 0 && (
                                                    <span className="text-emerald-500 font-extrabold">• {keyCount} Anahtar</span>
                                                  )}
                                                </div>
                                              </div>
                                            </div>
                                            <div className="flex shrink-0 items-center gap-1">
                                              <button className="cursor-pointer rounded-lg border border-sky-500/30 bg-sky-500/10 p-1.5 text-sky-500 hover:bg-sky-500/20" onClick={() => handleAssignSingleTest(test)} title="Bu Teste Bitirme Tarihi / Ödev Ata">
                                                <Calendar size={13} />
                                              </button>
                                              <button className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-1.5 text-[var(--color-text)] hover:text-indigo-500" onClick={(e) => { e.stopPropagation(); handleOpenEditTest(subject, topic, test); }} title="Bu Testi Düzenle">
                                                <Edit size={13} />
                                              </button>
                                              <button className="cursor-pointer rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20" onClick={() => handleDeleteTest(test)} title="Bu Testi Sil">
                                                <Trash2 size={13} />
                                              </button>
                                            </div>
                                          </div>
                                        );
                                      })
                                    ) : (
                                      <div className="col-span-full rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)]/50 p-4 text-center text-xs font-semibold text-[var(--color-text-muted)]">
                                        Bu konuda eşleşen test bulunmuyor.
                                      </div>
                                    )}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface-hover)]/60 p-2.5">
                                    <input
                                      type="text"
                                      value={topicDraft.name}
                                      onChange={(e) => setQuickTestDrafts(p => ({ ...p, [topicDraftKey]: { ...topicDraft, name: e.target.value } }))}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          handleQuickInlineAddTest(subject, topic, topicDraft.name, topicDraft.qCount);
                                        }
                                      }}
                                      placeholder={`Hızlı test adı (ör. ${getNextAutoTestName(topicTests)})`}
                                      className="min-w-[180px] flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                                    />
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="number"
                                        min="1"
                                        max="200"
                                        value={topicDraft.qCount}
                                        onChange={(e) => setQuickTestDrafts(p => ({ ...p, [topicDraftKey]: { ...topicDraft, qCount: Number(e.target.value) } }))}
                                        title="Soru sayısı"
                                        className="w-16 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1.5 text-center text-xs font-extrabold text-[var(--color-text)] outline-none focus:border-indigo-500"
                                      />
                                      <span className="text-[11px] font-bold text-[var(--color-text-muted)]">soru</span>
                                    </div>
                                    <button
                                      type="button"
                                      disabled={isQuickAddingKey === topicDraftKey}
                                      onClick={() => handleQuickInlineAddTest(subject, topic, topicDraft.name, topicDraft.qCount)}
                                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                                    >
                                      <Plus size={13} /> Hızlı Ekle
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isQuickAddingKey === topicDraftKey}
                                      onClick={() => handleQuickInlineAddTest(subject, topic, getNextAutoTestName(topicTests), topicDraft.qCount)}
                                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 py-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400 transition hover:bg-emerald-500/20 disabled:opacity-50"
                                      title="Sonraki test numarasını tek tıkla ekle"
                                    >
                                      <Zap size={12} /> +1 Oto ({getNextAutoTestName(topicTests)})
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => { setCurrentSubject(subject); setCurrentTopic(topic); setCurrentTest(null); setTestFormData({ name: "", questionCount: 20, startQuestionNumber: 1, answerKey: {}, pdfUrl: '' }); setIsTestDialogOpen(true); }}
                                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-extrabold text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-indigo-500"
                                      title="Cevap anahtarı / PDF linki ile detaylı ekle"
                                    >
                                      Detaylı Form
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}

                        {/* Subject Level Actions */}
                        <div className="mt-4 flex flex-wrap gap-2 pt-2">
                          <button type="button" onClick={() => { setCurrentSubject(subject); setCurrentTopic(null); setNewTopicName(""); setIsTopicDialogOpen(true); }} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-indigo-500/50 bg-indigo-500/8 px-3.5 py-2 text-xs font-extrabold text-indigo-500 transition hover:bg-indigo-500/15">
                            <Plus size={14} /> Konu Ekle
                          </button>
                          <button type="button" onClick={() => { setCurrentSubject(subject); setCurrentTopic(null); setCurrentTest(null); setTestFormData({ name: "", questionCount: 20, startQuestionNumber: 1, answerKey: {}, pdfUrl: '' }); setIsTestDialogOpen(true); }} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-emerald-500/50 bg-emerald-500/8 px-3.5 py-2 text-xs font-extrabold text-emerald-500 transition hover:bg-emerald-500/15">
                            <Plus size={14} /> Direkt Test Ekle (Konusuz)
                          </button>
                          <button type="button" onClick={() => { setBulkSeriesData(p => ({ ...p, subjectName: subject.name })); setIsBulkWizardOpen(true); setBulkWizardTab("series"); }} className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-fuchsia-500/50 bg-fuchsia-500/8 px-3.5 py-2 text-xs font-extrabold text-fuchsia-500 transition hover:bg-fuchsia-500/15">
                            <Zap size={14} /> Seri Test Ekle
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={BookMarked}
              title="Bu kitaba henüz ders veya test eklenmemiş"
              description="İlk dersinizi oluşturun ya da Toplu İçerik Sihirbazı ile tüm kitabı saniyeler içinde içeri aktarın."
              actionLabel="İlk Dersi Ekle"
              onAction={() => { setCurrentSubject(null); setNewSubjectName(""); setIsSubjectDialogOpen(true); }}
              secondaryActionLabel="Toplu İçerik Sihirbazı"
              onSecondaryAction={() => setIsBulkWizardOpen(true)}
            />
          )}
        </div>
      )}

      {/* ── TAB 2: ATANAN ÖDEVLER & İLERLEME TAB ── */}
      {activeTab === "homeworks" && (
        <div className="flex flex-col gap-5">
          
          {/* 4 V2 STAT CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCard
              label="Atanan Ödevler"
              value={`${homeworkAnalytics.totalAssigned} Adet`}
              icon={CheckSquare}
              tone="indigo"
            />
            <StatCard
              label="Hedef Öğrenciler"
              value={`${homeworkAnalytics.totalTargetStudents} Öğrenci`}
              icon={Users}
              tone="emerald"
            />
            <StatCard
              label="Tamamlama Oranı"
              value={`%${homeworkAnalytics.completionRate}`}
              icon={BarChart2}
              tone="sky"
              progressPct={homeworkAnalytics.completionRate}
            />
            <StatCard
              label="Canlı Veri Durumu"
              value={isEvaluationSyncing ? 'Senkronize...' : '✓ Güncel'}
              icon={RotateCcw}
              tone="rose"
            />
          </div>

          {/* HOMEWORKS LIST CARD */}
          <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-5 sm:p-6 shadow-sm backdrop-blur-md">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="m-0 flex items-center gap-2 text-base sm:text-lg font-black text-[var(--color-text)]">
                  <CheckSquare size={20} className="text-indigo-500" /> Bu Kitaptan Atanan Ödevler &amp; Öğrenci İlerlemeleri
                </h3>
                <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
                  {[
                    { id: 'all', label: 'Tümü' },
                    { id: 'active', label: 'Aktif' },
                    { id: 'expired', label: 'Süresi Biten' }
                  ].map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setHwStatusFilter(st.id)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                        hwStatusFilter === st.id
                          ? 'bg-indigo-600 text-white'
                          : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={async () => {
                  if (typeof refreshSubmissions === 'function') {
                    await refreshSubmissions();
                    showToast('Öğrenci verileri veritabanından güncellendi!', 'success');
                  }
                }}
                disabled={isEvaluationSyncing}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3.5 py-2 text-xs font-extrabold text-sky-500 transition hover:bg-sky-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                title="Supabase'den en güncel öğrenci çözümlerini canlı çek"
              >
                <RotateCcw size={14} className={isEvaluationSyncing ? 'animate-spin' : ''} />
                {isEvaluationSyncing ? 'Güncelleniyor...' : 'Canlı Verileri Yenile'}
              </button>
            </div>

            {bookHomeworks.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                {bookHomeworks
                  .filter((hw) => {
                    const expired = new Date(hw.dueDate) < new Date();
                    if (hwStatusFilter === 'active') return !expired;
                    if (hwStatusFilter === 'expired') return expired;
                    return true;
                  })
                  .map(hw => {
                  let targetStudents = [];
                  if (hw.targetType === 'grade' || hw.targetType === 'class') {
                    targetStudents = students.filter(s => (hw.targetIds || []).some(tid => String(s.gradeId) === String(tid) || String(s.grade) === String(tid) || String(s.className) === String(tid)));
                  } else {
                    targetStudents = (hw.targetIds || []).map(tid => {
                      const tidStr = String(tid);
                      const tidUuid = toUUID(tidStr);
                      return students.find(s =>
                        String(s.id) === tidStr ||
                        String(s.supabaseId || '') === tidStr ||
                        (tidUuid && (toUUID(String(s.id)) === tidUuid || String(s.id) === tidUuid || String(s.supabaseId || '') === tidUuid))
                      ) || { id: tidStr, name: 'Öğrenci' };
                    });
                  }
                  if (targetStudents.length === 0 && students.length > 0) {
                    if (hw.targetType === 'all' || !hw.targetType) {
                      targetStudents = students;
                    }
                  }

                  let hwTests = (hw.tests && hw.tests.length > 0)
                    ? hw.tests
                    : (hw.testDueDates && Object.keys(hw.testDueDates).length > 0)
                      ? Object.keys(hw.testDueDates)
                      : tests.map(t => t.id);

                  // Fallback: if hwTests is still empty (book has no tests in book_tests table),
                  // derive test IDs from actual submissions that match this book by title or bookId
                  if (hwTests.length === 0 && allCombinedSubmissions && allCombinedSubmissions.length > 0) {
                    const bookTitleCleanForMatch = (book?.title || hw.title || '').replace(/\s*\(Tüm Kitap Görevi\)/gi, '').replace(/\s*\(Tüm Kitap\)/gi, '').trim().toLowerCase();
                    const hwBookId = hw.bookId || hw.book_id || hw.raw_data?.bookId;
                    const derivedTestIds = new Set();
                    allCombinedSubmissions.forEach(sub => {
                      if (!sub) return;
                      const subTestId = String(sub.test_id || sub.testId || sub.bookTestId || sub.id || '');
                      if (!subTestId) return;
                      // Match by bookId or title
                      const subTitle = String(sub.title || sub.testTitle || '').toLowerCase();
                      const subBookId = String(sub.bookId || sub.book_id || '');
                      const bookIdMatch = hwBookId && (subBookId === String(hwBookId) || toUUID(subBookId) === toUUID(hwBookId));
                      const titleMatch = bookTitleCleanForMatch && subTitle.includes(bookTitleCleanForMatch.slice(0, 20));
                      if (bookIdMatch || titleMatch) {
                        derivedTestIds.add(subTestId);
                      }
                    });
                    if (derivedTestIds.size > 0) {
                      hwTests = [...derivedTestIds];
                    }
                  }

                  const isFullBookHw = hw.title && (hw.title.includes('(Tüm Kitap Görevi)') || hw.title.includes('(Tüm Kitap)'));
                  if (isFullBookHw && tests && tests.length > 0) {
                      hwTests = tests.map(t => String(t.id));
                  }

                  const totalTestsInHw = hwTests.length || 1;
                  const hwTestsSet = new Set(hwTests.map(String));
                  const hwTestsUuidSet = new Set(hwTests.map(tid => toUUID(tid)).filter(Boolean));

                  let completedStudentsCount = 0;
                  const studentProgressDetails = (targetStudents || []).map(st => {
                    if (!st) return null;
                    const stId = String(st.id);
                    const stSet = studentSolvedIndex.solvedMap.get(stId) || new Set();

                    const solvedSubmissions = [];
                    const uniqueSolvedTests = new Set();

                    hwTests.forEach(tid => {
                      const tIdStr = String(tid);
                      if (stSet.has(tIdStr)) {
                        uniqueSolvedTests.add(tIdStr);
                        const sub = studentSolvedIndex.submissionMap.get(`${stId}_${tIdStr}`);
                        if (sub) solvedSubmissions.push(sub);
                      }
                    });

                    const solvedCount = uniqueSolvedTests.size;
                    const isDone = solvedCount >= totalTestsInHw && totalTestsInHw > 0;
                    if (isDone) completedStudentsCount++;
                    
                    const pct = totalTestsInHw > 0 ? Math.round((solvedCount / totalTestsInHw) * 100) : 0;
                    return { student: st, studentId: stId, solvedCount, totalTestsInHw, isDone, pct, solvedSubmissions };
                  }).filter(Boolean);

                  const totalSolvedInHw = studentProgressDetails.reduce((sum, item) => sum + (item.solvedCount || 0), 0);
                  const totalPossibleInHw = (targetStudents.length || 1) * totalTestsInHw;
                  const overallHwProgressPct = totalPossibleInHw > 0 ? Math.round((totalSolvedInHw / totalPossibleInHw) * 100) : 0;
                  const isExpanded = expandedHomeworkDetails[hw.id];
                  const isExpired = new Date(hw.dueDate) < new Date();

                  return (
                    <div key={hw.id} style={{ border: '1.5px solid var(--color-border)', borderRadius: '1rem', overflow: 'hidden', background: 'var(--color-surface)', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
                      
                      {/* HOMEWORK HEADER */}
                      <div style={{ padding: '1.15rem 1.35rem', background: 'var(--color-surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', borderBottom: isExpanded ? '1.5px solid var(--color-border)' : 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                          <div style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', padding: '0.65rem', borderRadius: '0.75rem', display: 'flex', boxShadow: '0 4px 12px rgba(99,102,241,0.25)' }}>
                            <BookOpen size={20} />
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                              <h4 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--color-text)', fontWeight: 900 }}>{hw.title}</h4>
                              <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: '0.45rem', fontWeight: 900, background: isExpired ? '#fef2f2' : '#f0fdf4', color: isExpired ? '#b91c1c' : '#15803d', border: `1px solid ${isExpired ? '#fecaca' : '#bbf7d0'}` }}>
                                {isExpired ? '⏳ Süresi Bitti' : '✓ Aktif'}
                              </span>
                              {hw.targetType === 'class' || hw.targetType === 'grade' ? (
                                <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: '0.45rem', fontWeight: 800, background: 'rgba(37,99,235,0.12)', color: '#60a5fa', border: '1px solid #3b82f6' }}>
                                  🏫 Sınıf ({targetStudents.length} Öğrenci)
                                </span>
                              ) : targetStudents.length === 1 ? (
                                <span style={{ fontSize: '0.78rem', padding: '0.2rem 0.65rem', borderRadius: '0.45rem', fontWeight: 900, background: '#faf5ff', color: '#7c3aed', border: '1px solid #e9d5ff' }}>
                                  👤 Öğrenci: {targetStudents[0]?.name}
                                </span>
                              ) : targetStudents.length > 1 && targetStudents.length <= 3 ? (
                                <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: '0.45rem', fontWeight: 800, background: '#faf5ff', color: '#7c3aed', border: '1px solid #e9d5ff' }}>
                                  👤 {targetStudents.map(s => s.name).join(', ')}
                                </span>
                              ) : (
                                <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.6rem', borderRadius: '0.45rem', fontWeight: 800, background: 'var(--color-surface)', color: 'var(--color-text-muted)', border: '1px solid var(--color-border)' }}>
                                  👤 {targetStudents.length} Öğrenci ({targetStudents.slice(0, 2).map(s => s.name).join(', ')}...)
                                </span>
                              )}
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '0.35rem', display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center' }}>
                              <span>📝 {totalTestsInHw} Test ({hw.totalQuestions || '?'} Soru)</span>
                              <span>📅 Genel Son Tarih: <strong style={{ color: 'var(--color-text)' }}>{new Date(hw.dueDate).toLocaleDateString('tr-TR')}</strong></span>
                            </div>
                          </div>
                        </div>

                        {/* PROGRESS BAR & ACTIONS */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', flexWrap: 'wrap' }}>
                          <div style={{ minWidth: '160px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                              <span style={{ color: 'var(--color-text-muted)' }}>İlerleme</span>
                              <span style={{ color: overallHwProgressPct === 100 ? '#16a34a' : '#4f46e5', fontWeight: 900 }}>%{overallHwProgressPct} ({totalSolvedInHw}/{totalPossibleInHw} Test)</span>
                            </div>
                            <div style={{ background: 'var(--color-border)', borderRadius: 99, height: 7, overflow: 'hidden' }}>
                              <div style={{ width: `${overallHwProgressPct}%`, background: overallHwProgressPct === 100 ? '#10b981' : 'linear-gradient(90deg, #6366f1, #0284c7)', height: '100%', borderRadius: 99 }} />
                            </div>
                          </div>

                          <button 
                            onClick={() => {
                              setEditDateHw(hw);
                              setEditDateValue(hw.dueDate ? hw.dueDate.split('T')[0] : '');
                            }}
                            style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#60a5fa', background: 'rgba(37,99,235,0.12)', border: '1.5px solid #3b82f6', borderRadius: '0.6rem', cursor: 'pointer' }}
                            title="Tüm Kitap İçin Bitirme Tarihini Güncelle"
                          >
                            <Calendar size={15} /> Genel Tarih
                          </button>

                          <button 
                            onClick={() => {
                              setScheduleModalHw(hw);
                              const initialDates = {};

                              const addDateEntry = (tid, dVal) => {
                                if (!tid || !dVal) return;
                                const formatted = formatSafeInputYMD(dVal);
                                if (!formatted) return;
                                const sId = String(tid);
                                const sClean = sId.replace(/^bt_/, '').replace(/^q_/, '');
                                const sUuid = String(toUUID(sId) || '');

                                initialDates[sId] = formatted;
                                if (sClean) initialDates[sClean] = formatted;
                                if (sUuid) initialDates[sUuid] = formatted;
                                initialDates[`bt_${sClean}`] = formatted;
                              };

                              // 1. From this specific homework only (isolated per student/homework)
                              const hwDates = hw.testDueDates || hw.raw_data?.testDueDates || hw.scheduleDates || hw.raw_data?.scheduleDates || {};
                              Object.entries(hwDates).forEach(([tid, d]) => addDateEntry(tid, d));

                              setScheduleDates(initialDates);
                              setAutoStartDate(new Date().toISOString().split('T')[0]);
                              setScheduleSelectedTestIds([]);
                              setBulkApplyDate('');
                              const initialCollapsedSubj = {};
                              const initialCollapsedTopic = {};
                              book?.subjects?.forEach(s => {
                                initialCollapsedSubj[s.id] = true;
                                s.topics?.forEach(t => { initialCollapsedTopic[t.id] = true; });
                              });
                              setScheduleCollapsedSubj(initialCollapsedSubj);
                              setScheduleCollapsedTopic(initialCollapsedTopic);
                            }}
                            style={{ padding: '0.45rem 0.95rem', fontSize: '0.85rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#38bdf8', background: 'rgba(2,132,199,0.12)', border: '1.5px solid #0284c7', borderRadius: '0.6rem', cursor: 'pointer' }}
                            title="Kitap İçindeki Her Teste Özel Tek Tek Tarih Belirle"
                          >
                            <Clock size={16} /> İçerik Test Tarihlerini Planla
                          </button>

                          <button 
                            onClick={() => {
                              if (targetStudents.length === 1) {
                                navigate(`/student/books/${book?.id}?studentId=${targetStudents[0].id}&fromTeacher=true`);
                              } else {
                                toggleHwDetails(hw.id);
                              }
                            }}
                            style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--color-text)', background: 'var(--color-surface)', border: '1.5px solid var(--color-border-input)', borderRadius: '0.6rem', cursor: 'pointer' }}
                            title="Öğrencinin gördüğü birebir kitap ekranında detaylı ilerlemeyi aç"
                          >
                            <BookOpen size={15} /> Detaylı İlerleme
                          </button>

                          <button 
                            onClick={() => handleResetEntireHomework(hw)}
                            style={{ padding: '0.45rem 0.75rem', fontSize: '0.82rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#dc2626', background: '#fef2f2', border: '1.5px solid #fecaca', borderRadius: '0.6rem', cursor: 'pointer' }}
                            title="Bu ödeve ait tüm öğrencilerin çözümlerini ve yanıtlarını sıfırla"
                          >
                            <RotateCcw size={14} /> Tümünü Sıfırla
                          </button>

                          <button 
                            onClick={() => handleDeleteHomeworkItem(hw.id)}
                            style={{ padding: '0.45rem', color: '#ef4444', background: 'transparent', border: 'none', cursor: 'pointer' }}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>

                      {/* EXPANDED STUDENT DETAILS */}
                      {isExpanded && (
                        <div style={{ padding: '1.25rem', borderTop: '1.5px solid var(--color-border)', background: 'var(--color-bg)' }}>
                          <h5 style={{ margin: '0 0 0.85rem 0', fontSize: '0.95rem', color: 'var(--color-text)', fontWeight: 900 }}>
                            Öğrenci Bazlı İlerleme Tablosu ({targetStudents.length} Öğrenci)
                          </h5>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {studentProgressDetails.map(item => {
                              const stKey = `${hw.id}_${item.student.id}`;
                              const isTestsOpen = expandedStudentTests[stKey];
                              const searchQuery = (studentTestSearch[stKey] || '').toLowerCase().trim();
                              const filterTab = studentTestFilter[stKey] || 'all';

                              const allHwTestsWithStatus = hwTests.map((tId, idx) => {
                                const testDef = bookTests.find(bt => String(bt.id) === String(tId)) || { id: tId, name: `Test ${idx + 1}` };
                                const parentSubject = book?.subjects?.find(s => s.id === testDef.subjectId || s.topics?.some(tp => tp.id === testDef.topicId));
                                const parentTopic = parentSubject?.topics?.find(tp => tp.id === testDef.topicId);
                                const subjName = testDef.subjectName || parentSubject?.name || '';
                                const topicName = testDef.topicName || parentTopic?.name || '';
                                const stUuid = toUUID(item.student?.id);

                                const testSub = studentSolvedIndex.submissionMap.get(`${item.student?.id}_${tId}`) || null;

                                const isSolved = Boolean(testSub && testSub.status !== 'in_progress' && testSub.status !== 'draft');
                                const isDraft = Boolean(testSub && (testSub.status === 'in_progress' || testSub.status === 'draft'));
                                const testDueDate = hw.testDueDates?.[tId] || null;
                                const questionCount = testDef.questionCount || (testDef.answerKey ? Object.keys(testDef.answerKey).length : null);

                                return {
                                  id: tId,
                                  testDef,
                                  subjName,
                                  topicName,
                                  testSub,
                                  isSolved,
                                  isDraft,
                                  testDueDate,
                                  questionCount
                                };
                              });

                              const solvedTestsCount = allHwTestsWithStatus.filter(t => t.isSolved).length;
                              const unsolvedTestsCount = allHwTestsWithStatus.length - solvedTestsCount;
                              const mistakeTestsCount = allHwTestsWithStatus.filter(t => t.isSolved && (t.testSub?.wrongCount > 0)).length;

                              const filteredHwTests = allHwTestsWithStatus.filter(t => {
                                if (searchQuery) {
                                  const nameMatch = (t.testDef?.name || '').toLowerCase().includes(searchQuery);
                                  const subjMatch = (t.subjName || '').toLowerCase().includes(searchQuery);
                                  const topicMatch = (t.topicName || '').toLowerCase().includes(searchQuery);
                                  if (!nameMatch && !subjMatch && !topicMatch) return false;
                                }
                                if (filterTab === 'solved') return t.isSolved;
                                if (filterTab === 'unsolved') return !t.isSolved;
                                if (filterTab === 'mistakes') return t.isSolved && (t.testSub?.wrongCount > 0);
                                return true;
                              });

                              return (
                                <div key={item.student.id} style={{ background: 'var(--color-surface)', padding: '1.15rem', borderRadius: '0.85rem', border: '1.5px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '0.85rem', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                                  
                                  {/* Top Student Header */}
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                      <div style={{ width: '2.4rem', height: '2.4rem', borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #a855f7)', color: 'white', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.95rem', boxShadow: '0 4px 12px rgba(99,102,241,0.25)' }}>
                                        {item.student.name?.charAt(0).toUpperCase()}
                                      </div>
                                      <div>
                                        <div style={{ fontWeight: 900, fontSize: '1rem', color: 'var(--color-text)' }}>
                                          {item.student.name}
                                        </div>
                                        <div style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '0.15rem' }}>
                                          Çözülen: <strong style={{ color: '#6366f1' }}>{item.solvedCount}</strong> / {item.totalTestsInHw} Test
                                          {item.solvedSubmissions.length > 0 && (
                                            <> • Ortalama Başarı: <strong style={{ color: '#10b981' }}>%{Math.round(item.solvedSubmissions.reduce((a, b) => {
                                              const c = b.correctCount ?? b.correct ?? 0;
                                              const w = b.wrongCount ?? b.wrong ?? 0;
                                              const bl = b.emptyCount ?? b.blankCount ?? 0;
                                              const q = b.totalQuestions || (c + w + bl);
                                              const bPct = q > 0 && (c > 0 || w > 0 || bl > 0)
                                                ? (c / q) * 100
                                                : (b.scorePercentage !== undefined && b.scorePercentage !== null
                                                  ? +b.scorePercentage
                                                  : (b.score || 0));
                                              return a + bPct;
                                            }, 0) / item.solvedSubmissions.length)}</strong></>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                      <span style={{ fontSize: '0.78rem', fontWeight: 900, padding: '0.25rem 0.65rem', borderRadius: '0.45rem', background: item.isDone ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)', color: item.isDone ? '#10b981' : '#f59e0b', border: `1px solid ${item.isDone ? 'rgba(16, 185, 129, 0.3)' : 'rgba(245, 158, 11, 0.3)'}` }}>
                                        {item.isDone ? '✅ Tamamladı' : `⏳ %${item.pct}`}
                                      </span>

                                      {item.solvedCount > 0 && (
                                        <button 
                                          onClick={() => handleResetStudentBookHomework(hw, item.student.id, item.student.name)}
                                          style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '0.35rem 0.75rem', borderRadius: '0.5rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                                          title="Öğrencinin bu ödevdeki tüm yanıtlarını sıfırla ve yeniden çözmesini sağla"
                                        >
                                          <RotateCcw size={13} /> Tümünü Sıfırla
                                        </button>
                                      )}
                                    </div>
                                  </div>

                                  {/* Progress Bar */}
                                  <div style={{ background: 'var(--color-border)', borderRadius: 99, height: 7, overflow: 'hidden' }}>
                                    <div style={{ width: `${item.pct}%`, background: item.isDone ? '#10b981' : '#0ea5e9', height: '100%', borderRadius: 99, transition: 'width 0.3s' }} />
                                  </div>

                                  {/* PROMINENT BUTTON: OPEN STUDENT BOOK SCREEN */}
                                  <button
                                    onClick={() => navigate(`/student/books/${book?.id}?studentId=${item.student.id}&fromTeacher=true`)}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      gap: '0.5rem',
                                      padding: '0.75rem 1.25rem',
                                      borderRadius: '0.75rem',
                                      background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                                      color: 'white',
                                      border: 'none',
                                      fontWeight: 900,
                                      fontSize: '0.9rem',
                                      cursor: 'pointer',
                                      boxShadow: '0 4px 16px rgba(99,102,241,0.25)',
                                      transition: 'all 0.2s'
                                    }}
                                    className="hover:scale-[1.02] active:scale-95"
                                    title="Öğrencinin gördüğü birebir kitap sayfasını açarak ünite, konu, test ve soru bazlı tüm sonuçları inceleyin"
                                  >
                                    <BookOpen size={16} />
                                    📖 Öğrencinin Birebir Kitap Ekranını Aç ({item.student.name})
                                  </button>

                                  {/* TOGGLE TEST BREAKDOWN BUTTON */}
                                  <button
                                    onClick={() => setExpandedStudentTests(prev => ({ ...prev, [stKey]: !prev[stKey] }))}
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'space-between',
                                      padding: '0.6rem 0.95rem',
                                      borderRadius: '0.65rem',
                                      background: isTestsOpen ? 'rgba(59, 130, 246, 0.15)' : 'var(--color-surface-hover)',
                                      border: `1px solid ${isTestsOpen ? 'rgba(59, 130, 246, 0.35)' : 'var(--color-border)'}`,
                                      color: isTestsOpen ? '#60a5fa' : 'var(--color-text)',
                                      fontWeight: 800,
                                      fontSize: '0.84rem',
                                      cursor: 'pointer',
                                      transition: 'all 0.15s'
                                    }}
                                  >
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                      <FileText size={15} style={{ color: '#6366f1' }} />
                                      <span>📋 Test Bazlı Başarı &amp; Durum Listesi ({allHwTestsWithStatus.length} Test)</span>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', fontWeight: 800 }}>
                                      <span>{isTestsOpen ? 'Listeyi Gizle' : 'Testleri İncele'}</span>
                                      {isTestsOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </div>
                                  </button>

                                  {/* EXPANDED TEST-BY-TEST BREAKDOWN */}
                                  {isTestsOpen && (
                                    <div style={{ background: 'var(--color-surface-hover)', padding: '1rem', borderRadius: '0.75rem', border: '1px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                      
                                      {/* Filter and Search Bar */}
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                                        <div style={{ position: 'relative', flex: '1 1 200px', minWidth: '180px' }}>
                                          <Search size={14} style={{ position: 'absolute', left: '0.65rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--color-text-muted)' }} />
                                          <input
                                            type="text"
                                            placeholder="Test veya ünite ara..."
                                            value={studentTestSearch[stKey] || ''}
                                            onChange={e => setStudentTestSearch(prev => ({ ...prev, [stKey]: e.target.value }))}
                                            style={{ width: '100%', padding: '0.45rem 0.65rem 0.45rem 2rem', borderRadius: '0.5rem', border: '1.5px solid var(--color-border-input)', fontSize: '0.82rem', background: 'var(--color-surface)', color: 'var(--color-text)', boxSizing: 'border-box' }}
                                          />
                                        </div>

                                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                                          <button
                                            onClick={() => setStudentTestFilter(prev => ({ ...prev, [stKey]: 'all' }))}
                                            style={{ padding: '0.35rem 0.65rem', borderRadius: '0.45rem', fontSize: '0.75rem', fontWeight: 800, border: '1px solid', borderColor: filterTab === 'all' ? '#6366f1' : 'var(--color-border-input)', cursor: 'pointer', background: filterTab === 'all' ? '#6366f1' : 'var(--color-surface)', color: filterTab === 'all' ? '#ffffff' : 'var(--color-text)' }}
                                          >
                                            Tümü ({allHwTestsWithStatus.length})
                                          </button>
                                          <button
                                            onClick={() => setStudentTestFilter(prev => ({ ...prev, [stKey]: 'solved' }))}
                                            style={{ padding: '0.35rem 0.65rem', borderRadius: '0.45rem', fontSize: '0.75rem', fontWeight: 800, border: '1px solid', borderColor: filterTab === 'solved' ? '#10b981' : 'var(--color-border-input)', cursor: 'pointer', background: filterTab === 'solved' ? '#10b981' : 'var(--color-surface)', color: filterTab === 'solved' ? '#ffffff' : 'var(--color-text)' }}
                                          >
                                            ✅ Çözülenler ({solvedTestsCount})
                                          </button>
                                          <button
                                            onClick={() => setStudentTestFilter(prev => ({ ...prev, [stKey]: 'unsolved' }))}
                                            style={{ padding: '0.35rem 0.65rem', borderRadius: '0.45rem', fontSize: '0.75rem', fontWeight: 800, border: '1px solid', borderColor: filterTab === 'unsolved' ? '#f59e0b' : 'var(--color-border-input)', cursor: 'pointer', background: filterTab === 'unsolved' ? '#f59e0b' : 'var(--color-surface)', color: filterTab === 'unsolved' ? '#ffffff' : 'var(--color-text)' }}
                                          >
                                            ⏳ Çözülmeyenler ({unsolvedTestsCount})
                                          </button>
                                          {mistakeTestsCount > 0 && (
                                            <button
                                              onClick={() => setStudentTestFilter(prev => ({ ...prev, [stKey]: 'mistakes' }))}
                                              style={{ padding: '0.35rem 0.65rem', borderRadius: '0.45rem', fontSize: '0.75rem', fontWeight: 800, border: '1px solid', borderColor: filterTab === 'mistakes' ? '#ef4444' : 'rgba(239, 68, 68, 0.3)', cursor: 'pointer', background: filterTab === 'mistakes' ? '#ef4444' : 'rgba(239, 68, 68, 0.15)', color: filterTab === 'mistakes' ? '#ffffff' : '#ef4444' }}
                                            >
                                              ❌ Yanlışı Olanlar ({mistakeTestsCount})
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      {/* Scrollable Test List */}
                                      <div style={{ maxHeight: '380px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '0.2rem' }} className="custom-scrollbar">
                                        {filteredHwTests.map((t, tIdx) => {
                                          return (
                                            <div 
                                              key={t.id}
                                              style={{
                                                background: 'var(--color-surface)',
                                                padding: '0.75rem 1rem',
                                                borderRadius: '0.65rem',
                                                border: `1.5px solid ${t.isSolved ? 'rgba(16, 185, 129, 0.4)' : t.isDraft ? 'rgba(245, 158, 11, 0.4)' : 'var(--color-border)'}`,
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                alignItems: 'center',
                                                flexWrap: 'wrap',
                                                gap: '0.5rem',
                                                boxShadow: '0 1px 4px rgba(0,0,0,0.02)'
                                              }}
                                            >
                                              {/* Test Title & Subject */}
                                              <div style={{ flex: '1 1 200px', minWidth: '180px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
                                                  <span style={{ fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>
                                                    {t.testDef?.name || `Test ${tIdx + 1}`}
                                                  </span>
                                                  {t.testDueDate && (
                                                    <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#38bdf8', background: 'rgba(2, 132, 199, 0.15)', padding: '0.15rem 0.5rem', borderRadius: '0.4rem', border: '1px solid rgba(2, 132, 199, 0.3)' }}>
                                                      📅 {new Date(t.testDueDate).toLocaleDateString('tr-TR')}
                                                    </span>
                                                  )}
                                                  {t.questionCount && (
                                                    <span style={{ fontSize: '0.7rem', color: 'var(--color-text-secondary)', background: 'var(--color-surface-hover)', padding: '0.15rem 0.5rem', borderRadius: '0.4rem', border: '1px solid var(--color-border)' }}>
                                                      {t.questionCount} Soru
                                                    </span>
                                                  )}
                                                </div>
                                                {(t.subjName || t.topicName) && (
                                                  <div style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: '0.15rem' }}>
                                                    {t.subjName}{t.topicName ? ` / ${t.topicName}` : ''}
                                                  </div>
                                                )}
                                              </div>

                                              {/* Performance / Status Badges & Actions */}
                                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
                                                {t.isSolved ? (
                                                  <>
                                                    <div style={{ textAlign: 'right' }}>
                                                      {(() => {
                                                        const c = t.testSub?.correctCount ?? 0;
                                                        const w = t.testSub?.wrongCount ?? 0;
                                                        const b = t.testSub?.emptyCount ?? 0;
                                                        const q = t.testSub?.totalQuestions || (c + w + b);
                                                        const pct = q > 0 && (c > 0 || w > 0 || b > 0)
                                                          ? Math.min(100, Math.max(0, Math.round((c / q) * 100)))
                                                          : Math.round(t.testSub?.scorePercentage ?? t.testSub?.score ?? 0);
                                                        const badgeBg = pct >= 70 ? 'rgba(16, 185, 129, 0.15)' : pct >= 50 ? 'rgba(59, 130, 246, 0.15)' : 'rgba(239, 68, 68, 0.15)';
                                                        const badgeColor = pct >= 70 ? '#10b981' : pct >= 50 ? '#60a5fa' : '#ef4444';
                                                        const badgeBorder = pct >= 70 ? 'rgba(16, 185, 129, 0.3)' : pct >= 50 ? 'rgba(59, 130, 246, 0.3)' : 'rgba(239, 68, 68, 0.3)';
                                                        return (
                                                          <span style={{ fontSize: '0.75rem', fontWeight: 900, padding: '0.15rem 0.55rem', borderRadius: '0.4rem', background: badgeBg, color: badgeColor, border: `1px solid ${badgeBorder}` }}>
                                                            %{pct} Başarı
                                                          </span>
                                                        );
                                                      })()}
                                                      <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', marginTop: '0.15rem' }}>
                                                        <strong style={{ color: '#10b981' }}>{t.testSub?.correctCount ?? 0}D</strong> • <strong style={{ color: '#ef4444' }}>{t.testSub?.wrongCount ?? 0}Y</strong> • <strong style={{ color: 'var(--color-text-muted)' }}>{t.testSub?.emptyCount ?? 0}B</strong>
                                                      </div>
                                                    </div>
                                                    <button
                                                       onClick={() => handleOpenManualTestForStudent(item.student, t, hw)}
                                                       style={{ background: 'var(--color-surface)', color: 'var(--color-text)', border: '1.5px solid var(--color-border-input)', padding: '0.3rem 0.65rem', borderRadius: '0.45rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                                                       title="Test sonucunu düzenle"
                                                     >
                                                       <Edit size={11} /> Düzenle
                                                     </button>

                                                     <button
                                                       onClick={() => navigate(`/review/${t.testSub.id}`)}
                                                       style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', border: '1.5px solid rgba(59, 130, 246, 0.3)', padding: '0.3rem 0.65rem', borderRadius: '0.45rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                                                       title="Bu testin optik ve cevap detaylarını incele"
                                                     >
                                                       <Eye size={12} /> İncele
                                                     </button>

                                                     <button
                                                       onClick={() => handleResetSingleBookTestForStudent(hw, item.student.id, t.id, t.testDef?.name, item.student.name, t.testSub?.id)}
                                                       style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#ef4444', border: '1.5px solid rgba(239, 68, 68, 0.3)', padding: '0.3rem 0.65rem', borderRadius: '0.45rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
                                                       title="Sadece bu testin yanıtını sıfırla"
                                                     >
                                                       <RotateCcw size={11} /> Sıfırla
                                                     </button>
                                                  </>
                                                ) : t.isDraft ? (
                                                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                                     <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.2rem 0.6rem', borderRadius: '0.45rem', background: 'rgba(245, 158, 11, 0.15)', color: '#f59e0b', border: '1px solid rgba(245, 158, 11, 0.3)' }}>
                                                       🔄 Devam Ediyor
                                                     </span>
                                                     <button
                                                       onClick={() => handleOpenManualTestForStudent(item.student, t, hw)}
                                                       style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', padding: '0.28rem 0.65rem', borderRadius: '0.45rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', boxShadow: '0 2px 6px rgba(16,185,129,0.25)' }}
                                                       title="Öğrenci adına test sonucunu gir / tamamla"
                                                     >
                                                       <Plus size={12} /> Sonuç Gir
                                                     </button>
                                                   </div>
                                                ) : (
                                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                                                    <span style={{ fontSize: '0.75rem', fontWeight: 800, padding: '0.2rem 0.6rem', borderRadius: '0.45rem', background: 'var(--color-surface-hover)', color: 'var(--color-text-muted)', border: '1px solid var(--color-border)' }}>
                                                      ⏳ Çözülmedi
                                                    </span>
                                                    <button
                                                      onClick={() => handleOpenManualTestForStudent(item.student, t, hw)}
                                                      style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: '#fff', border: 'none', padding: '0.28rem 0.65rem', borderRadius: '0.45rem', fontSize: '0.75rem', fontWeight: 800, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.25rem', boxShadow: '0 2px 6px rgba(16,185,129,0.25)' }}
                                                      title="Bu test için öğrencinin sonucunu (Doğru/Yanlış/Boş) gir"
                                                    >
                                                      <Plus size={12} /> Sonuç Gir
                                                    </button>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          );
                                        })}

                                        {filteredHwTests.length === 0 && (
                                          <div style={{ textAlign: 'center', padding: '1.75rem', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                                            Arama kriterine uygun test bulunamadı.
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                            {targetStudents.length === 0 && (
                              <p style={{ fontSize: '0.88rem', margin: 0, color: 'var(--color-text-muted)' }}>Bu ödev için atanmış öğrenci bulunamadı.</p>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={CheckSquare}
                title="Henüz Ödev Atanmamış"
                description="İçindekiler sekmesinden testleri seçip Ata butonuna basarak sınıfa veya öğrencilere ödev atayabilirsiniz."
                actionLabel="İçindekiler Sekmesine Git"
                onAction={() => setActiveTab("contents")}
              />
            )}
          </div>
        </div>
      )}

      {/* ── TAB 3: MISTAKES TAB (YANLIŞ ANALİZİ) ── */}
      {activeTab === "mistakes" && (
        <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-5 sm:p-6 shadow-sm backdrop-blur-md">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/12 text-rose-500">
                <ListX size={22} />
              </div>
              <div>
                <h3 className="m-0 text-base sm:text-lg font-black text-[var(--color-text)]">Yanlış Analizi</h3>
                <p className="m-0 mt-0.5 text-xs font-semibold text-[var(--color-text-muted)]">Kitaptaki hatalı cevapların öğrenci ve konu dökümü.</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {studentOptions.length > 0 && (
                <select 
                  value={mistakeFilterStudent} 
                  onChange={e => setMistakeFilterStudent(e.target.value)} 
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                >
                  <option value="all">👤 Tüm Öğrenciler ({studentOptions.length})</option>
                  {studentOptions.map(st => <option key={st.id} value={st.id}>👤 {st.name}</option>)}
                </select>
              )}
              {subjectOptions.length > 0 && (
                <select 
                  value={mistakeFilterSubject} 
                  onChange={e => setMistakeFilterSubject(e.target.value)} 
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                >
                  <option value="all">Tüm Dersler</option>
                  {subjectOptions.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              )}
              <select 
                value={mistakeFilterTopic} 
                onChange={e => setMistakeFilterTopic(e.target.value)} 
                disabled={mistakeFilterSubject === 'all' && topicOptions.length === 0} 
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500 disabled:opacity-50"
              >
                <option value="all">Tüm Konular</option>
                {topicOptions.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              {Object.keys(mistakeList).length > 0 && (
                <button 
                  onClick={handleDownloadMistakes}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] px-3.5 py-2 text-xs font-extrabold text-[var(--color-text)] transition hover:border-indigo-400"
                >
                  <FileOutput size={14} /> İndir
                </button>
              )}
            </div>
          </div>

          {filteredMistakes.length > 0 ? (
            <div className="overflow-x-auto rounded-2xl border border-[var(--color-border)]">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                    <th className="px-4 py-3">Ders</th>
                    <th className="px-4 py-3">Konu</th>
                    <th className="px-4 py-3">Test</th>
                    <th className="px-4 py-3">Hatalı Sorular</th>
                    <th className="px-4 py-3">Öğrenci</th>
                    <th className="px-4 py-3 text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)] text-sm">
                  {filteredMistakes.map((mistake, i) => (
                    <tr key={i} className="transition hover:bg-[var(--color-surface-hover)]/60">
                      <td className="px-4 py-3"><span className="inline-flex rounded-lg border border-sky-500/25 bg-sky-500/12 px-2.5 py-0.5 text-xs font-extrabold text-sky-500">{mistake.subjectName}</span></td>
                      <td className="px-4 py-3 text-xs sm:text-sm font-bold text-[var(--color-text)]">{mistake.topicName}</td>
                      <td className="px-4 py-3 text-xs sm:text-sm font-black text-indigo-500">{mistake.testDef.name}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {mistake.questionData.map((q, idx) => (
                            <span key={idx} className={`rounded-md border px-2 py-0.5 text-[11px] font-extrabold ${
                              q.isBlank
                                ? 'border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                                : 'border-rose-500/30 bg-rose-500/12 text-rose-500'
                            }`}>
                              S.{q.num}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs sm:text-sm font-extrabold text-[var(--color-text)]">
                        👤 {mistake.studentName || mistake.submission.studentName || 'Öğrenci'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleResetMistakeSubmission(mistake)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/12 px-2.5 py-1.5 text-xs font-extrabold text-rose-500 transition hover:bg-rose-500/20"
                          title="Bu test sonucunu sil ve öğrencinin tekrar sonuç girmesine izin ver"
                        >
                          <RotateCcw size={12} /> Sıfırla
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              icon={CheckCircle}
              title="Yanlış soru bulunamadı"
              description="Seçili kriterlere göre hatalı veya boş bırakılmış test cevabı görünmüyor."
            />
          )}
        </div>
      )}

      {/* FLOATING GLASS ACTION DOCK FOR SELECTED TESTS */}
      {selectedTests.length > 0 && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/25 bg-gradient-to-r from-indigo-600/95 via-violet-600/95 to-fuchsia-600/95 px-5 py-3 text-white shadow-2xl shadow-indigo-500/40 backdrop-blur-xl">
          <span className="text-xs sm:text-sm font-black whitespace-nowrap">
            {selectedTests.length} Test Seçildi
          </span>
          <div className="h-5 w-px bg-white/30" />
          <button
            type="button"
            onClick={handleOpenAssignModal}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs sm:text-sm font-black text-indigo-700 shadow-sm transition hover:scale-105"
          >
            Ödev Ata <Send size={14} />
          </button>
          <button
            type="button"
            onClick={() => setSelectedTests([])}
            aria-label="Seçimi temizle"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-black/25 text-white transition hover:bg-black/40"
          >
            <XCircle size={16} />
          </button>
        </div>
      )}

      {/* --- MODALS --- */}

      {/* ── ⚡ UNIFIED BULK IMPORT WIZARD ── */}
      <Modal
        isOpen={isBulkWizardOpen}
        onClose={() => setIsBulkWizardOpen(false)}
        title="Toplu İçerik & Test Sihirbazı"
        subtitle="Hızlı metin listesi, seri oluşturucu veya JSON şablonları ile test ekleyin."
        icon={Zap}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-2xl"
      >
        <div>
            {/* Wizard Tabs */}
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.25rem', background: 'var(--color-surface-hover)', padding: '0.35rem', borderRadius: '0.75rem', border: '1px solid var(--color-border)' }}>
              <button
                onClick={() => setBulkWizardTab("text")}
                style={{
                  flex: 1, padding: '0.6rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.85rem',
                  background: bulkWizardTab === "text" ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'transparent',
                  color: bulkWizardTab === "text" ? '#ffffff' : 'var(--color-text-muted)',
                  boxShadow: bulkWizardTab === "text" ? '0 2px 8px rgba(99,102,241,0.3)' : 'none'
                }}
              >
                📝 Hızlı Liste Yapıştır
              </button>
              <button
                onClick={() => setBulkWizardTab("series")}
                style={{
                  flex: 1, padding: '0.6rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.85rem',
                  background: bulkWizardTab === "series" ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'transparent',
                  color: bulkWizardTab === "series" ? '#ffffff' : 'var(--color-text-muted)',
                  boxShadow: bulkWizardTab === "series" ? '0 2px 8px rgba(99,102,241,0.3)' : 'none'
                }}
              >
                ⚡ Seri Test Oluştur
              </button>
              <button
                onClick={() => setBulkWizardTab("json")}
                style={{
                  flex: 1, padding: '0.6rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.85rem',
                  background: bulkWizardTab === "json" ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'transparent',
                  color: bulkWizardTab === "json" ? '#ffffff' : 'var(--color-text-muted)',
                  boxShadow: bulkWizardTab === "json" ? '0 2px 8px rgba(99,102,241,0.3)' : 'none'
                }}
              >
                📄 JSON Aktar
              </button>
            </div>

            {/* TAB 1: TEXT LIST IMPORT */}
            {bulkWizardTab === "text" && (
              <div>
                <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: 0 }}>
                  Aşağıdaki alana metin listesini yapıştırabilirsiniz. Sistem yapıyı ve cevap anahtarlarını otomatik algılar:
                </p>
                <div style={{ background: 'rgba(37,99,235,0.12)', padding: '0.85rem', borderRadius: '0.65rem', border: '1px solid #3b82f6', fontSize: '0.82rem', color: '#60a5fa', marginBottom: '1rem' }}>
                  <strong style={{ color: 'var(--color-text)' }}>Örnek Satırlar:</strong><br />
                  • <code>Matematik &gt; Çarpanlar ve Katlar &gt; Test 1 : ABCDEABCDE</code><br />
                  • <code>Türkçe &gt; Test 1 [ABCDEABCDE]</code><br />
                  • <code>Paragraf (5 Test)</code>
                </div>

                <textarea
                  value={bulkTextInput}
                  onChange={(e) => setBulkTextInput(e.target.value)}
                  placeholder={`Matematik > Üslü Sayılar > Test 1 : ABCDEABCDEAB\nMatematik > Üslü Sayılar > Test 2 [ABCDEABCDEAB]\nTürkçe > Test 1 : BACDEBACDE`}
                  rows={8}
                  style={{ width: '100%', padding: '0.85rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontFamily: 'monospace', fontSize: '0.88rem', boxSizing: 'border-box' }}
                />

                {/* Live Preview */}
                {parsedBulkStructure.totalTests > 0 && (
                  <div style={{ marginTop: '1rem', padding: '0.85rem', background: '#f0fdf4', borderRadius: '0.75rem', border: '1.5px solid #bbf7d0', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                      <strong style={{ color: '#15803d', fontSize: '0.9rem' }}>Önizleme Algılandı:</strong>
                      <div style={{ fontSize: '0.82rem', color: '#16a34a', marginTop: '0.2rem' }}>
                        📘 {parsedBulkStructure.totalSubjects} Ders | 📑 {parsedBulkStructure.totalTopics} Konu | 📝 {parsedBulkStructure.totalTests} Test
                      </div>
                    </div>
                    <button onClick={handleExecuteBulkText} style={{ padding: '0.5rem 1.25rem', fontWeight: 900, background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', borderRadius: '0.5rem', color: 'white', cursor: 'pointer' }}>
                      Toplu Oluştur
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: BULK SERIES GENERATOR */}
            {bulkWizardTab === "series" && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>Hedef Ders Adı</label>
                  <input
                    type="text"
                    value={bulkSeriesData.subjectName}
                    onChange={(e) => setBulkSeriesData(p => ({ ...p, subjectName: e.target.value }))}
                    placeholder="Örn: Matematik, Fizik..."
                    style={{ width: '100%', padding: '0.75rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <input
                    type="checkbox"
                    id="isDirectSubj"
                    checked={bulkSeriesData.isDirectSubject}
                    onChange={(e) => setBulkSeriesData(p => ({ ...p, isDirectSubject: e.target.checked }))}
                    style={{ accentColor: '#6366f1' }}
                  />
                  <label htmlFor="isDirectSubj" style={{ fontSize: '0.85rem', fontWeight: 800, cursor: 'pointer', color: 'var(--color-text)' }}>
                    Konusuz - Testleri doğrudan derse ekle
                  </label>
                </div>

                {!bulkSeriesData.isDirectSubject && (
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>Hedef Konu Adı (İsteğe Bağlı)</label>
                    <input
                      type="text"
                      value={bulkSeriesData.topicName}
                      onChange={(e) => setBulkSeriesData(p => ({ ...p, topicName: e.target.value }))}
                      placeholder="Örn: Çarpanlar ve Katlar"
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', boxSizing: 'border-box' }}
                    />
                  </div>
                )}

                {/* Test Tipi Seçimi */}
                <div>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.85rem', color: 'var(--color-text)' }}>Test Tipi</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 0.85rem', border: `1.5px solid ${bulkSeriesData.testType !== 'acik_uclu' ? '#6366f1' : 'var(--color-border)'}`, borderRadius: '0.65rem', cursor: 'pointer', background: bulkSeriesData.testType !== 'acik_uclu' ? 'rgba(99,102,241,0.1)' : 'var(--color-surface-hover)', flex: 1 }}>
                      <input
                        type="radio"
                        name="bulkTestType"
                        value="coktan_secmeli"
                        checked={bulkSeriesData.testType !== 'acik_uclu'}
                        onChange={() => setBulkSeriesData(p => ({ ...p, testType: 'coktan_secmeli' }))}
                        style={{ accentColor: '#6366f1' }}
                      />
                      <span style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--color-text)' }}>🔘 Çoktan Seçmeli</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.55rem 0.85rem', border: `1.5px solid ${bulkSeriesData.testType === 'acik_uclu' ? '#8b5cf6' : 'var(--color-border)'}`, borderRadius: '0.65rem', cursor: 'pointer', background: bulkSeriesData.testType === 'acik_uclu' ? 'rgba(139,92,246,0.1)' : 'var(--color-surface-hover)', flex: 1 }}>
                      <input
                        type="radio"
                        name="bulkTestType"
                        value="acik_uclu"
                        checked={bulkSeriesData.testType === 'acik_uclu'}
                        onChange={() => setBulkSeriesData(p => ({ ...p, testType: 'acik_uclu' }))}
                        style={{ accentColor: '#8b5cf6' }}
                      />
                      <span style={{ fontWeight: 800, fontSize: '0.82rem', color: 'var(--color-text)' }}>✍️ Açık Uçlu / Sayısal</span>
                    </label>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.82rem', color: 'var(--color-text)' }}>Test Ön Eki</label>
                    <input
                      type="text"
                      value={bulkSeriesData.prefix}
                      onChange={(e) => setBulkSeriesData(p => ({ ...p, prefix: e.target.value }))}
                      placeholder="Test"
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.82rem', color: 'var(--color-text)' }}>Test Sayısı</label>
                    <input
                      type="number"
                      value={bulkSeriesData.testCount}
                      onChange={(e) => setBulkSeriesData(p => ({ ...p, testCount: parseInt(e.target.value) || 1 }))}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', boxSizing: 'border-box' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.82rem', color: 'var(--color-text)' }}>Soru Sayısı/Test</label>
                    <input
                      type="number"
                      value={bulkSeriesData.questionCount}
                      onChange={(e) => setBulkSeriesData(p => ({ ...p, questionCount: parseInt(e.target.value) || 1 }))}
                      style={{ width: '100%', padding: '0.65rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', boxSizing: 'border-box' }}
                    />
                  </div>
                </div>

                <div style={{ background: bulkSeriesData.testType === 'acik_uclu' ? 'rgba(139,92,246,0.12)' : 'rgba(16, 185, 129, 0.12)', padding: '0.85rem', borderRadius: '0.75rem', border: `1.5px solid ${bulkSeriesData.testType === 'acik_uclu' ? 'rgba(139,92,246,0.3)' : 'rgba(16, 185, 129, 0.3)'}` }}>
                  <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.85rem', color: bulkSeriesData.testType === 'acik_uclu' ? '#8b5cf6' : '#10b981' }}>
                    {bulkSeriesData.testType === 'acik_uclu' ? '✍️ Cevap Anahtarı (İsteğe Bağlı - Virgülle Ayrılmış Sayılar)' : '🔑 Toplu Cevap Anahtarı (İsteğe Bağlı - Örn: ABCDEABCDE...)'}
                  </label>
                  <input
                    type="text"
                    value={bulkSeriesData.rawAnswerKey || ''}
                    onChange={(e) => setBulkSeriesData(p => ({ ...p, rawAnswerKey: e.target.value }))}
                    placeholder={bulkSeriesData.testType === 'acik_uclu' ? "Örn: 103959, 2, 503976, 22... veya boş bırakın" : "Örn: ABCDEABCDEABCDEABCDE"}
                    style={{ width: '100%', padding: '0.65rem', borderRadius: '0.5rem', border: `1.5px solid ${bulkSeriesData.testType === 'acik_uclu' ? 'rgba(139,92,246,0.4)' : 'rgba(16, 185, 129, 0.4)'}`, background: 'var(--color-surface)', color: 'var(--color-text)', fontFamily: 'monospace', fontWeight: 800, fontSize: '0.9rem', letterSpacing: bulkSeriesData.testType === 'acik_uclu' ? 'normal' : '0.08em', boxSizing: 'border-box' }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                  <button onClick={handleExecuteBulkSeries} style={{ padding: '0.65rem 1.5rem', fontWeight: 900, background: 'linear-gradient(135deg, #6366f1, #4f46e5)', border: 'none', borderRadius: '0.65rem', color: 'white', cursor: 'pointer' }}>
                    {bulkSeriesData.testCount} Testi Otomatik Oluştur
                  </button>
                </div>
              </div>
            )}

            {/* TAB 3: JSON IMPORT (FULL 4-FORMAT TEMPLATES) */}
            {bulkWizardTab === "json" && (
              <div>
                <p style={{ fontSize: '0.88rem', color: 'var(--color-text-muted)', marginTop: 0, marginBottom: '1rem' }}>
                  <strong style={{ color: '#60a5fa' }}>{book.title}</strong> kitabına ait dersleri, konuları ve testleri (çoktan seçmeli veya açık uçlu) JSON ile tek seferde ekleyin.
                </p>

                <div style={{ background: 'rgba(37,99,235,0.1)', border: '1.5px solid #3b82f6', padding: '1rem', borderRadius: '0.85rem', marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span style={{ fontWeight: 800, color: '#60a5fa', fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <AlertCircle size={16} /> Kopyalanabilir Örnek JSON Formatları:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const sampleCode = sampleJsonFormats[sampleFormatTab];
                        copyToClipboard(sampleFormatTab, sampleCode);
                        setJsonInput(sampleCode);
                      }}
                      style={{ padding: '0.35rem 0.85rem', fontSize: '0.8rem', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', border: 'none', borderRadius: '0.5rem', fontWeight: 800, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem' }}
                    >
                      {copiedFormat === sampleFormatTab ? <Check size={14} /> : <Copy size={14} />} 
                      {copiedFormat === sampleFormatTab ? 'Kopyalandı & Yapıştırıldı!' : 'Kopyala ve Kutuya Yapıştır'}
                    </button>
                  </div>

                  {/* Format Selection Sub-tabs */}
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => setSampleFormatTab("standard")}
                      style={{
                        padding: '0.4rem 0.85rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.8rem',
                        background: sampleFormatTab === "standard" ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'var(--color-surface)',
                        color: sampleFormatTab === "standard" ? '#ffffff' : 'var(--color-text)',
                        boxShadow: sampleFormatTab === "standard" ? '0 2px 8px rgba(99,102,241,0.2)' : 'none'
                      }}
                    >
                      📘 3 Kademeli (Ders &gt; Konu &gt; Test)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSampleFormatTab("direct")}
                      style={{
                        padding: '0.4rem 0.85rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.8rem',
                        background: sampleFormatTab === "direct" ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'var(--color-surface)',
                        color: sampleFormatTab === "direct" ? '#ffffff' : 'var(--color-text)',
                        boxShadow: sampleFormatTab === "direct" ? '0 2px 8px rgba(99,102,241,0.2)' : 'none'
                      }}
                    >
                      📗 2 Kademeli (Ders &gt; Test)
                    </button>
                    <button
                      type="button"
                      onClick={() => setSampleFormatTab("open_ended")}
                      style={{
                        padding: '0.4rem 0.85rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.8rem',
                        background: sampleFormatTab === "open_ended" ? 'linear-gradient(135deg, #8b5cf6, #7c3aed)' : 'var(--color-surface)',
                        color: sampleFormatTab === "open_ended" ? '#ffffff' : 'var(--color-text)',
                        boxShadow: sampleFormatTab === "open_ended" ? '0 2px 8px rgba(139,92,246,0.2)' : 'none'
                      }}
                    >
                      ✍️ Açık Uçlu / Sayısal
                    </button>
                    <button
                      type="button"
                      onClick={() => setSampleFormatTab("mixed")}
                      style={{
                        padding: '0.4rem 0.85rem', borderRadius: '0.5rem', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.8rem',
                        background: sampleFormatTab === "mixed" ? 'linear-gradient(135deg, #0891b2, #0e7490)' : 'var(--color-surface)',
                        color: sampleFormatTab === "mixed" ? '#ffffff' : 'var(--color-text)',
                        boxShadow: sampleFormatTab === "mixed" ? '0 2px 8px rgba(8,145,178,0.2)' : 'none'
                      }}
                    >
                      🔀 Karma (ÇS + Açık Uçlu)
                    </button>
                  </div>

                  <pre style={{ background: 'var(--color-surface)', color: '#38bdf8', padding: '0.85rem', borderRadius: '0.5rem', fontSize: '0.82rem', overflowX: 'auto', margin: 0, maxHeight: '180px', border: '1px solid var(--color-border)' }}>
                    {sampleJsonFormats[sampleFormatTab]}
                  </pre>
                </div>

                <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)', marginBottom: '0.4rem' }}>JSON Verisini Buraya Yapıştırın</label>
                  <textarea
                    autoFocus
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    placeholder='Yukarıdaki "Kopyala ve Kutuya Yapıştır" butonuna basarak örnek veriyi buraya aktarabilir ve düzenleyebilirsiniz...'
                    style={{ width: '100%', minHeight: '180px', padding: '0.85rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontFamily: 'monospace', fontSize: '0.85rem', boxSizing: 'border-box' }}
                    spellCheck={false}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', borderTop: '1px solid var(--color-border)', paddingTop: '1.25rem' }}>
                  <button className="btn btn-outline" onClick={() => setIsBulkWizardOpen(false)} style={{ color: 'var(--color-text)', borderColor: 'var(--color-border-input)', background: 'var(--color-surface-hover)', padding: '0.65rem 1.25rem', borderRadius: '0.5rem' }}>Vazgeç</button>
                  <button className="btn btn-primary" onClick={handleExecuteJsonImport} style={{ background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', fontWeight: 900, color: 'white', padding: '0.65rem 1.5rem', borderRadius: '0.5rem', cursor: 'pointer' }}>Verileri Aktar</button>
                </div>
              </div>
            )}
        </div>
      </Modal>

      {/* ── SUBJECT MODAL ── */}
      <Modal
        isOpen={isSubjectDialogOpen}
        onClose={() => setIsSubjectDialogOpen(false)}
        title={currentSubject ? 'Dersi Düzenle' : 'Yeni Ders Ekle'}
        icon={BookOpen}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-md"
        footer={(
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', width: '100%' }}>
            <button className="btn btn-outline" onClick={() => setIsSubjectDialogOpen(false)} style={{ color: 'var(--color-text)', borderColor: 'var(--color-border-input)', background: 'var(--color-surface)' }}>İptal</button>
            <button className="btn btn-primary" onClick={handleSubjectSave} style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)', fontWeight: 900, border: 'none', padding: '0.65rem 1.25rem', borderRadius: '0.5rem', color: 'white' }}>Kaydet</button>
          </div>
        )}
      >
        <div className="form-group">
          <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>Ders Adı</label>
          <input type="text" value={newSubjectName} onChange={e => setNewSubjectName(e.target.value)} placeholder="Matematik, Fizik..." style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', boxSizing: 'border-box', fontSize: '0.95rem' }} autoFocus />
        </div>
      </Modal>

      {/* ── TOPIC MODAL ── */}
      <Modal
        isOpen={isTopicDialogOpen}
        onClose={() => setIsTopicDialogOpen(false)}
        title={currentTopic ? 'Konuyu Düzenle' : 'Yeni Konu Ekle'}
        icon={Layers}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-md"
        footer={(
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', width: '100%' }}>
            <button className="btn btn-outline" onClick={() => setIsTopicDialogOpen(false)} style={{ color: 'var(--color-text)', borderColor: 'var(--color-border-input)', background: 'var(--color-surface)' }}>İptal</button>
            <button className="btn btn-primary" onClick={handleTopicSave} style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)', fontWeight: 900, border: 'none', padding: '0.65rem 1.25rem', borderRadius: '0.5rem', color: 'white' }}>Kaydet</button>
          </div>
        )}
      >
        <div className="form-group">
          <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>Konu Adı</label>
          <input type="text" value={newTopicName} onChange={e => setNewTopicName(e.target.value)} placeholder="Üslü Sayılar, Dinamik..." style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', boxSizing: 'border-box', fontSize: '0.95rem' }} autoFocus />
        </div>
      </Modal>

      {/* ── TEST MODAL ── */}
      <Modal
        isOpen={isTestDialogOpen}
        onClose={() => setIsTestDialogOpen(false)}
        title={currentTest ? `Testi Düzenle: ${currentTest.name}` : 'Yeni Test Ekle'}
        icon={FileText}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-xl"
        footer={(
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', width: '100%' }}>
            <button className="btn btn-outline" onClick={() => setIsTestDialogOpen(false)} style={{ color: 'var(--color-text)', borderColor: 'var(--color-border-input)', background: 'var(--color-surface)', padding: '0.6rem 1.25rem', borderRadius: '0.6rem', fontWeight: 700 }}>İptal</button>
            <button className="btn btn-primary" onClick={handleTestSave} style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)', padding: '0.6rem 1.4rem', fontWeight: 900, border: 'none', borderRadius: '0.6rem', color: 'white', cursor: 'pointer' }}>Kaydet</button>
          </div>
        )}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', boxSizing: 'border-box' }}>
              <div className="form-group">
                <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 800, fontSize: '0.86rem', color: 'var(--color-text)' }}>Test Adı</label>
                <input 
                  type="text" 
                  value={testFormData.name} 
                  onChange={e => setTestFormData(p => ({...p, name: e.target.value}))} 
                  placeholder="Örn: Test 1, Kazanım Testi 1..." 
                  style={{ width: '100%', padding: '0.7rem 0.95rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontWeight: 800, fontSize: '0.92rem', boxSizing: 'border-box' }} 
                  autoFocus 
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 800, fontSize: '0.86rem', color: 'var(--color-text)' }}>İlk Soru No</label>
                  <input 
                    type="number" 
                    min="1"
                    max="1000"
                    value={testFormData.startQuestionNumber || 1} 
                    onChange={e => setTestFormData(p => ({...p, startQuestionNumber: parseInt(e.target.value) || 1}))} 
                    style={{ width: '100%', padding: '0.7rem 0.95rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontWeight: 800, fontSize: '0.92rem', boxSizing: 'border-box' }} 
                  />
                </div>
                <div className="form-group">
                  <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 800, fontSize: '0.86rem', color: 'var(--color-text)' }}>Soru Sayısı</label>
                  <input 
                    type="number" 
                    min="1"
                    max="100"
                    value={testFormData.questionCount} 
                    onChange={e => setTestFormData(p => ({...p, questionCount: parseInt(e.target.value) || 0}))} 
                    style={{ width: '100%', padding: '0.7rem 0.95rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontWeight: 800, fontSize: '0.92rem', boxSizing: 'border-box' }} 
                  />
                </div>
              </div>

              <div className="form-group">
                <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 800, fontSize: '0.86rem', color: 'var(--color-text)' }}>PDF Linki (İsteğe Bağlı)</label>
                <input
                  type="url"
                  value={testFormData.pdfUrl || ''}
                  onChange={e => setTestFormData(p => ({...p, pdfUrl: e.target.value}))}
                  placeholder="https://drive.google.com/... veya PDF URL"
                  style={{ width: '100%', padding: '0.7rem 0.95rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.88rem', boxSizing: 'border-box' }}
                />
              </div>

              {/* ── Test Tipi Seçimi ── */}
              <div className="form-group">
                <label style={{ display: 'block', marginBottom: '0.35rem', fontWeight: 800, fontSize: '0.86rem', color: 'var(--color-text)' }}>Test Tipi</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.9rem', border: `1.5px solid ${!testFormData.isOpenEnded ? '#6366f1' : 'var(--color-border)'}`, borderRadius: '0.75rem', cursor: 'pointer', background: !testFormData.isOpenEnded ? 'rgba(99,102,241,0.1)' : 'var(--color-surface-hover)', flex: 1 }}>
                    <input type="radio" name="testType" value="coktan_secmeli"
                      checked={!testFormData.isOpenEnded}
                      onChange={() => setTestFormData(p => ({ ...p, isOpenEnded: false, questionType: 'coktan_secmeli' }))}
                      style={{ accentColor: '#6366f1' }}
                    />
                    <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--color-text)' }}>🔘 Çoktan Seçmeli</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.9rem', border: `1.5px solid ${testFormData.isOpenEnded ? '#8b5cf6' : 'var(--color-border)'}`, borderRadius: '0.75rem', cursor: 'pointer', background: testFormData.isOpenEnded ? 'rgba(139,92,246,0.1)' : 'var(--color-surface-hover)', flex: 1 }}>
                    <input type="radio" name="testType" value="acik_uclu"
                      checked={testFormData.isOpenEnded}
                      onChange={() => setTestFormData(p => ({ ...p, isOpenEnded: true, questionType: 'acik_uclu' }))}
                      style={{ accentColor: '#8b5cf6' }}
                    />
                    <span style={{ fontWeight: 800, fontSize: '0.85rem', color: 'var(--color-text)' }}>✍️ Açık Uçlu/Sayısal</span>
                  </label>
                </div>
              </div>

              {/* ── Cevap Anahtarı ── */}
              {testFormData.isOpenEnded ? (
                /* Açık Uçlu: Sayısal/Metin cevap alanları */
                <div className="form-group">
                  <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>
                    <span>✍️ Cevap Anahtarı (Sayısal / Boş Bırakılabilir)</span>
                    <button
                      type="button"
                      onClick={() => setTestFormData(p => ({ ...p, answerKey: {} }))}
                      style={{ fontSize: '0.75rem', color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}
                    >
                      Temizle
                    </button>
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: '0.4rem', maxHeight: '240px', overflowY: 'auto', padding: '0.75rem', background: 'var(--color-bg)', borderRadius: '0.65rem', border: '1.5px solid var(--color-border)' }}>
                    {(() => {
                      const startQ = Number(testFormData.startQuestionNumber) || 1;
                      return Array.from({ length: testFormData.questionCount || 0 }).map((_, i) => {
                        const qNum = startQ + i;
                        const val = testFormData.answerKey?.[qNum] ?? testFormData.answerKey?.[String(qNum)] ?? '';
                        return (
                          <div key={qNum} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: val ? 'rgba(139,92,246,0.07)' : 'var(--color-surface)', padding: '0.35rem 0.5rem', borderRadius: '0.45rem', border: val ? '1px solid #c4b5fd' : '1px solid var(--color-border)' }}>
                            <div style={{ width: '28px', fontWeight: 800, fontSize: '0.78rem', color: 'var(--color-text-muted)', flexShrink: 0 }}>{qNum}.</div>
                            <input
                              type="text"
                              inputMode="text"
                              autoCapitalize="sentences"
                              autoCorrect="on"
                              spellCheck="true"
                              value={val}
                              onChange={e => setTestFormData(p => ({
                                ...p,
                                answerKey: { ...p.answerKey, [qNum]: e.target.value, [String(qNum)]: e.target.value }
                              }))}
                              placeholder="Cevap..."
                              style={{
                                flex: 1,
                                minWidth: 0,
                                padding: '0.25rem 0.4rem',
                                borderRadius: '0.35rem',
                                border: '1px solid var(--color-border-input)',
                                background: 'var(--color-surface)',
                                color: 'var(--color-text)',
                                fontSize: '0.85rem',
                                fontWeight: 700,
                                fontFamily: 'inherit',
                                outline: 'none'
                              }}
                            />
                          </div>
                        );
                      });
                    })()}
                    {(!testFormData.questionCount || testFormData.questionCount === 0) && (
                      <span style={{ fontSize: '0.8rem', gridColumn: '1 / -1', textAlign: 'center', padding: '1rem 0', color: 'var(--color-text-muted)' }}>Önce soru sayısı girin.</span>
                    )}
                  </div>
                  <p style={{ margin: '0.5rem 0 0', fontSize: '0.75rem', color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
                    💡 Boş bırakılan sorular "öğretmen kontrolünde" olarak işaretlenir.
                  </p>
                </div>
              ) : book.bookType !== 'open_ended' ? (
                /* Çoktan Seçmeli: ABCDE balonlar */
                <div className="form-group">
                  <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)', flexWrap: 'wrap', gap: '0.4rem' }}>
                    <span>Cevap Anahtarı ({book.optionCount === 4 ? 'A, B, C, D' : 'A, B, C, D, E'})</span>
                    <input 
                      type="text" 
                      placeholder="Toplu Gir (Örn: ABC...)"
                      onChange={(e) => {
                        const str = e.target.value;
                        const startQ = Number(testFormData.startQuestionNumber) || 1;
                        const newKey = { ...testFormData.answerKey };
                        str.replace(/[^A-Ea-e]/g, '').toUpperCase().split('').forEach((char, idx) => {
                          if (idx < testFormData.questionCount) {
                            newKey[startQ + idx] = char;
                            newKey[String(startQ + idx)] = char;
                          }
                        });
                        setTestFormData(p => ({...p, answerKey: newKey}));
                      }}
                      style={{ padding: '0.35rem 0.55rem', fontSize: '0.8rem', borderRadius: '0.5rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', width: '150px', fontWeight: 800 }}
                    />
                  </label>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '0.4rem', maxHeight: '200px', overflowY: 'auto', padding: '0.75rem', background: 'var(--color-bg)', borderRadius: '0.65rem', border: '1.5px solid var(--color-border)' }}>
                    {(() => {
                      const startQ = Number(testFormData.startQuestionNumber) || 1;
                      return Array.from({ length: testFormData.questionCount || 0 }).map((_, i) => {
                        const qNum = startQ + i;
                        const val = testFormData.answerKey?.[qNum] ?? testFormData.answerKey?.[String(qNum)] ?? '';
                        const optList = book.optionCount === 4 ? ['A','B','C','D'] : ['A','B','C','D','E'];
                        return (
                          <div key={qNum} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: 'var(--color-surface)', padding: '0.35rem 0.5rem', borderRadius: '0.45rem', border: '1px solid var(--color-border)' }}>
                            <div style={{ width: '28px', fontWeight: 800, fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>{qNum}.</div>
                            <div style={{ display: 'flex', gap: '0.2rem' }}>
                              {optList.map(opt => {
                                const isSelected = val === opt;
                                return (
                                  <button
                                    type="button"
                                    key={opt}
                                    onClick={() => setTestFormData(p => ({ ...p, answerKey: { ...p.answerKey, [qNum]: opt, [String(qNum)]: opt } }))}
                                    style={{
                                      width: '24px', height: '24px', borderRadius: '50%', border: isSelected ? 'none' : '1px solid var(--color-border-input)',
                                      background: isSelected ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'var(--color-surface)',
                                      color: isSelected ? 'white' : 'var(--color-text)', cursor: 'pointer', fontWeight: 900, fontSize: '0.72rem',
                                      display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s'
                                    }}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      });
                    })()}
                    {(!testFormData.questionCount || testFormData.questionCount === 0) && (
                      <span style={{ fontSize: '0.8rem', gridColumn: '1 / -1', textAlign: 'center', padding: '1rem 0', color: 'var(--color-text-muted)' }}>Önce soru sayısı girin.</span>
                    )}
                  </div>
                </div>
              ) : null}
        </div>
      </Modal>

      {/* ── 🏫 ADVANCED ASSIGN HOMEWORK MODAL ── */}
      <Modal
        isOpen={isAssignDialogOpen}
        onClose={() => setIsAssignDialogOpen(false)}
        title={`Ödev Ata (${selectedTests.length} Test Seçildi)`}
        subtitle="Seçili testleri sınıf veya öğrencilere bitirme süresi ile atayın."
        icon={Send}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-xl"
        footer={(
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', width: '100%' }}>
            <button className="btn btn-outline" onClick={() => setIsAssignDialogOpen(false)} style={{ color: 'var(--color-text)', borderColor: 'var(--color-border-input)', background: 'var(--color-surface)', padding: '0.6rem 1.25rem', borderRadius: '0.6rem', fontWeight: 700 }}>İptal</button>
            <button className="btn btn-primary" onClick={handleAssignSelectedTestsSubmit} style={{ background: 'linear-gradient(135deg, #6366f1, #4f46e5)', padding: '0.6rem 1.5rem', fontWeight: 900, border: 'none', borderRadius: '0.6rem', color: 'white', cursor: 'pointer' }}>
              Ödevi {assignTargetMode === 'class' ? 'Sınıfa' : 'Öğrenciye'} Ata
            </button>
          </div>
        )}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', boxSizing: 'border-box' }}>
              {/* Custom Homework Title Input */}
              <div>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>Ödev Başlığı</label>
                <input
                  type="text"
                  value={assignCustomTitle}
                  onChange={(e) => setAssignCustomTitle(e.target.value)}
                  placeholder="Örn: LGS Matematik 1. Dönem Ödevi"
                  style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontWeight: 800, boxSizing: 'border-box' }}
                />
              </div>

              {/* Target Type Selector (Class vs Student) */}
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>Hedef Kitle Seçimi</label>
                <div style={{ display: 'flex', gap: '0.5rem', background: 'var(--color-surface-hover)', padding: '0.35rem', borderRadius: '0.75rem', border: '1px solid var(--color-border)' }}>
                  <button
                    type="button"
                    onClick={() => { setAssignTargetMode("class"); setAssignSelectedTargetIds([]); }}
                    style={{
                      flex: 1, padding: '0.6rem', borderRadius: '0.55rem', border: 'none', cursor: 'pointer', fontWeight: 900, fontSize: '0.85rem',
                      background: assignTargetMode === "class" ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'transparent',
                      color: assignTargetMode === "class" ? 'white' : 'var(--color-text-muted)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem'
                    }}
                  >
                    <GraduationCap size={16} /> 🏫 Sınıfa Özel (Tüm Sınıf)
                  </button>
                  <button
                    type="button"
                    onClick={() => { setAssignTargetMode("student"); setAssignSelectedTargetIds([]); }}
                    style={{
                      flex: 1, padding: '0.6rem', borderRadius: '0.55rem', border: 'none', cursor: 'pointer', fontWeight: 900, fontSize: '0.85rem',
                      background: assignTargetMode === "student" ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'transparent',
                      color: assignTargetMode === "student" ? 'white' : 'var(--color-text-muted)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem'
                    }}
                  >
                    <Users size={16} /> 👤 Öğrenciye Özel
                  </button>
                </div>
              </div>

              {/* Target Options Checklist */}
              <div>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>
                  {assignTargetMode === "class" ? 'Hedef Sınıf(ları) Seçin:' : 'Hedef Öğrenci(leri) Seçin:'}
                </label>

                <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1.5px solid var(--color-border)', borderRadius: '0.75rem', padding: '0.65rem', background: 'var(--color-surface-hover)', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  
                  {/* CLASS LIST */}
                  {assignTargetMode === "class" && availableClasses.map(cls => {
                    const isChecked = assignSelectedTargetIds.includes(cls.id);
                    const classStudentsCount = students.filter(s => 
                      String(s.gradeId) === String(cls.id) || 
                      s.gradeId === cls.name || 
                      String(s.classId) === String(cls.id) || 
                      s.grade === cls.id || 
                      s.grade === cls.name || 
                      s.className === cls.name
                    ).length;

                    return (
                      <label key={cls.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 0.85rem', background: isChecked ? 'rgba(99, 102, 241, 0.15)' : 'var(--color-surface)', borderRadius: '0.55rem', border: `1.5px solid ${isChecked ? '#6366f1' : 'var(--color-border)'}`, cursor: 'pointer', transition: 'all 0.15s' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <input 
                            type="checkbox" 
                            checked={isChecked} 
                            onChange={() => handleToggleTargetId(cls.id)} 
                            style={{ width: '1.15rem', height: '1.15rem', accentColor: '#6366f1', cursor: 'pointer' }} 
                          />
                          <span style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--color-text)' }}>
                            🏫 {cls.name}
                          </span>
                        </div>
                        <span style={{ fontSize: '0.78rem', color: '#60a5fa', background: 'rgba(59, 130, 246, 0.15)', padding: '0.15rem 0.55rem', borderRadius: '1rem', fontWeight: 800, border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                          {classStudentsCount} Öğrenci
                        </span>
                      </label>
                    );
                  })}

                  {/* STUDENT LIST */}
                  {assignTargetMode === "student" && students.map(st => {
                    const isChecked = assignSelectedTargetIds.includes(st.id);
                    return (
                      <label key={st.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.65rem 0.85rem', background: isChecked ? 'rgba(99, 102, 241, 0.15)' : 'var(--color-surface)', borderRadius: '0.55rem', border: `1.5px solid ${isChecked ? '#6366f1' : 'var(--color-border)'}`, cursor: 'pointer', transition: 'all 0.15s' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                          <input 
                            type="checkbox" 
                            checked={isChecked} 
                            onChange={() => handleToggleTargetId(st.id)} 
                            style={{ width: '1.15rem', height: '1.15rem', accentColor: '#6366f1', cursor: 'pointer' }} 
                          />
                          <span style={{ fontWeight: 800, fontSize: '0.92rem', color: 'var(--color-text)' }}>
                            👤 {st.name}
                          </span>
                        </div>
                        <span style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)' }}>
                          {st.grade || st.className || 'Öğrenci'}
                        </span>
                      </label>
                    );
                  })}

                  {assignTargetMode === "class" && availableClasses.length === 0 && (
                    <p style={{ padding: '1rem', textAlign: 'center', margin: 0, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Tanımlı sınıf bulunamadı.</p>
                  )}
                  {assignTargetMode === "student" && students.length === 0 && (
                    <p style={{ padding: '1rem', textAlign: 'center', margin: 0, fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Tanımlı öğrenci bulunamadı.</p>
                  )}
                </div>
              </div>

              {/* Due Date Selector */}
              <div>
                <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>
                  Ödev / Bitirme Tarihi veya Süresi
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 700, marginBottom: '0.25rem' }}>Hazır Gün Seçin:</label>
                    <select
                      value={assignDueDateDays}
                      onChange={(e) => {
                        setAssignDueDateDays(parseInt(e.target.value) || 7);
                        setAssignExactDueDate("");
                      }}
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontWeight: 800, boxSizing: 'border-box' }}
                    >
                      {!assignAsBook && (
                        <>
                          <option value={3}>3 Gün</option>
                          <option value={5}>5 Gün</option>
                        </>
                      )}
                      <option value={7}>1 Hafta (7 Gün)</option>
                      <option value={14}>2 Hafta (14 Gün)</option>
                      <option value={30}>1 Ay (30 Gün)</option>
                      {assignAsBook && (
                        <>
                          <option value={60}>2 Ay (60 Gün)</option>
                          <option value={90}>Dönem Sonu (90 Gün)</option>
                          <option value={180}>Yıl Sonu (180 Gün)</option>
                        </>
                      )}
                    </select>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--color-text-muted)', fontWeight: 700, marginBottom: '0.25rem' }}>Veya Takvimden Seçin:</label>
                    <input
                      type="date"
                      value={assignExactDueDate}
                      min={new Date().toISOString().split('T')[0]}
                      onChange={(e) => setAssignExactDueDate(e.target.value)}
                      style={{ width: '100%', padding: '0.75rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontWeight: 800, boxSizing: 'border-box' }}
                    />
                  </div>
                </div>
                {assignExactDueDate ? (
                  <p style={{ fontSize: '0.78rem', color: '#38bdf8', fontWeight: 800, marginTop: '0.45rem' }}>
                    🗓️ Seçilen Bitirme Tarihi: {new Date(assignExactDueDate).toLocaleDateString('tr-TR')}
                  </p>
                ) : (
                  <p style={{ fontSize: '0.78rem', color: 'var(--color-text-muted)', marginTop: '0.45rem' }}>
                    Hedef Bitirme Tarihi: {new Date(Date.now() + (assignDueDateDays || 7) * 86400000).toLocaleDateString('tr-TR')}
                  </p>
                )}
              </div>
        </div>
      </Modal>

      {/* ── 📅 EDIT ASSIGNED HOMEWORK DUE DATE MODAL ── */}
      <Modal
        isOpen={Boolean(editDateHw)}
        onClose={() => setEditDateHw(null)}
        title="Bitirme Tarihini Değiştir / Süre Uzat"
        subtitle={editDateHw?.title || ''}
        icon={Calendar}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-lg"
        footer={(
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', width: '100%' }}>
            <button className="btn btn-outline" onClick={() => setEditDateHw(null)} style={{ color: 'var(--color-text)', borderColor: 'var(--color-border-input)', background: 'var(--color-surface)', padding: '0.6rem 1.25rem', borderRadius: '0.6rem', fontWeight: 700 }}>İptal</button>
            <button 
              className="btn btn-primary"
              onClick={async () => {
                if (!editDateValue || !editDateHw) return;
                const newDueDate = new Date(editDateValue);
                newDueDate.setHours(23, 59, 59, 999);
                if (typeof updateHomework === 'function') {
                  await updateHomework(editDateHw.id, { dueDate: newDueDate.toISOString() });
                }
                showToast('Ödev bitirme tarihi başarıyla güncellendi!');
                setEditDateHw(null);
              }}
              style={{ padding: '0.6rem 1.5rem', fontWeight: 900, background: 'linear-gradient(135deg, #6366f1, #4f46e5)', border: 'none', borderRadius: '0.6rem', color: 'white', cursor: 'pointer' }}
            >
              Yeni Tarihi Kaydet
            </button>
          </div>
        )}
      >
        {editDateHw && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', boxSizing: 'border-box' }}>
            <div style={{ background: 'var(--color-surface-hover)', padding: '0.95rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border)' }}>
              <div style={{ fontWeight: 900, fontSize: '1rem', color: 'var(--color-text)' }}>{editDateHw.title}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '0.25rem' }}>
                Mevcut Son Tarih: <strong style={{ color: '#60a5fa' }}>{editDateHw.dueDate ? new Date(editDateHw.dueDate).toLocaleDateString('tr-TR') : 'Yok'}</strong>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontWeight: 800, fontSize: '0.88rem', color: 'var(--color-text)' }}>Yeni Bitirme Tarihi Seçin:</label>
              <input
                type="date"
                value={editDateValue}
                min={new Date().toISOString().split('T')[0]}
                onChange={(e) => setEditDateValue(e.target.value)}
                style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontWeight: 800, boxSizing: 'border-box' }}
              />
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.75rem', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', alignSelf: 'center', fontWeight: 800 }}>Hızlı Uzat:</span>
                <button type="button" onClick={() => { const d = new Date(); d.setDate(d.getDate() + 7); setEditDateValue(d.toISOString().split('T')[0]); }} style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem', fontWeight: 800, borderRadius: '0.5rem', background: 'var(--color-surface-hover)', color: 'var(--color-text)', border: '1px solid var(--color-border-input)', cursor: 'pointer' }}>+7 Gün</button>
                <button type="button" onClick={() => { const d = new Date(); d.setDate(d.getDate() + 14); setEditDateValue(d.toISOString().split('T')[0]); }} style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem', fontWeight: 800, borderRadius: '0.5rem', background: 'var(--color-surface-hover)', color: 'var(--color-text)', border: '1px solid var(--color-border-input)', cursor: 'pointer' }}>+14 Gün</button>
                <button type="button" onClick={() => { const d = new Date(); d.setDate(d.getDate() + 30); setEditDateValue(d.toISOString().split('T')[0]); }} style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem', fontWeight: 800, borderRadius: '0.5rem', background: 'var(--color-surface-hover)', color: 'var(--color-text)', border: '1px solid var(--color-border-input)', cursor: 'pointer' }}>+30 Gün (1 Ay)</button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* ── 🗓️ DETAILED PER-TEST SCHEDULER MODAL FOR ASSIGNED BOOK ── */}
      {(() => {
        let modalTargetStudents = [];
        if (scheduleModalHw) {
          if (scheduleModalHw.targetType === 'grade' || scheduleModalHw.targetType === 'class') {
            modalTargetStudents = students.filter(s => (scheduleModalHw.targetIds || []).some(tid => String(s.gradeId) === String(tid) || String(s.grade) === String(tid) || String(s.className) === String(tid)));
          } else {
            modalTargetStudents = (scheduleModalHw.targetIds || []).map(tid => {
              return students.find(s => String(s.id) === String(tid)) || { id: tid, name: 'Öğrenci' };
            });
          }
          if (modalTargetStudents.length === 0 && students.length > 0) {
            if (scheduleModalHw.targetType === 'all' || !scheduleModalHw.targetType) {
              modalTargetStudents = students;
            }
          }
        }

        const getTestSolveDetails = (testIdOrObj) => {
          const tObj = typeof testIdOrObj === 'object' ? testIdOrObj : (testLookup.byId.get(String(testIdOrObj)) || { id: testIdOrObj });
          const tIdStr = String(tObj?.id || testIdOrObj || '');
          const tUuidStr = String(toUUID(tIdStr) || '');
          const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '');
          const tName = String(tObj?.name || '').toLowerCase().trim();

          const list = [];
          (modalTargetStudents || []).forEach(st => {
            const stId = String(st.id);
            const stUuid = String(toUUID(st.id) || '');

            const sub = 
              studentSolvedIndex.submissionMap.get(`${stId}_${tIdStr}`) ||
              (tUuidStr && studentSolvedIndex.submissionMap.get(`${stId}_${tUuidStr}`)) ||
              studentSolvedIndex.submissionMap.get(`${stId}_${tCleanId}`) ||
              (stUuid && studentSolvedIndex.submissionMap.get(`${stUuid}_${tIdStr}`)) ||
              (stUuid && tUuidStr && studentSolvedIndex.submissionMap.get(`${stUuid}_${tUuidStr}`)) ||
              (stUuid && studentSolvedIndex.submissionMap.get(`${stUuid}_${tCleanId}`)) ||
              null;

            if (sub) {
              list.push(sub);
            } else {
              const stSet = studentSolvedIndex.solvedMap.get(stId) || (stUuid ? studentSolvedIndex.solvedMap.get(stUuid) : null);
              if (stSet && (stSet.has(tIdStr) || (tUuidStr && stSet.has(tUuidStr)) || stSet.has(tCleanId) || (tName && stSet.has(`name_${tName}`)))) {
                list.push({ isSolved: true, status: 'completed' });
              }
            }
          });
          return list;
        };

        const totalBookTests = tests.length;
        const totalSolvedBookTests = scheduleModalHw ? tests.filter(t => getTestSolveDetails(t.id).length > 0).length : 0;
        const bookSolvePct = totalBookTests > 0 ? Math.round((totalSolvedBookTests / totalBookTests) * 100) : 0;

        const getScheduleDateVal = (tId) => {
          if (!tId) return '';
          const sId = String(tId);
          const sClean = sId.replace(/^bt_/, '').replace(/^q_/, '');
          const sUuid = String(toUUID(sId) || '');

          const val = scheduleDates[sId] ||
            (sUuid && scheduleDates[sUuid]) ||
            scheduleDates[sClean] ||
            scheduleDates[`bt_${sClean}`] ||
            scheduleDates[`bt_${sId}`] ||
            '';

          return formatSafeInputYMD(val);
        };

        const setScheduleDateVal = (tId, dateVal) => {
          if (!tId) return;
          const formatted = formatSafeInputYMD(dateVal);
          const sId = String(tId);
          const sClean = sId.replace(/^bt_/, '').replace(/^q_/, '');
          const sUuid = String(toUUID(sId) || '');

          setScheduleDates(prev => {
            const next = { ...prev, [sId]: formatted };
            if (sClean) next[sClean] = formatted;
            if (sUuid) next[sUuid] = formatted;
            next[`bt_${sClean}`] = formatted;
            return next;
          });
        };

        const scheduleSubtitle = scheduleModalHw
          ? `${scheduleModalHw.title} • ${totalSolvedBookTests}/${totalBookTests} Çözüldü (%${bookSolvePct})${modalTargetStudents.length === 1 ? ` • ${modalTargetStudents[0].name}` : modalTargetStudents.length > 1 ? ` • ${modalTargetStudents.length} Öğrenci` : ''}`
          : '';

        return (
          <Modal
            isOpen={Boolean(scheduleModalHw)}
            onClose={() => setScheduleModalHw(null)}
            title="İçerik Test Tarihlerini Planla"
            subtitle={scheduleSubtitle}
            icon={Clock}
            iconGradient="from-sky-500 to-blue-600"
            maxWidth="max-w-4xl"
            footer={(
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', width: '100%' }}>
                <button className="btn btn-outline" onClick={() => setScheduleModalHw(null)} style={{ color: 'var(--color-text)', borderColor: 'var(--color-border-input)', background: 'var(--color-surface)' }}>İptal</button>
                <button
                  className="btn btn-primary"
                  onClick={async () => {
                    try {
                      const cleanedScheduleDates = {};
                      tests.forEach(t => {
                        const v = getScheduleDateVal(t.id);
                        const f = formatSafeInputYMD(v);
                        if (f) {
                          const sId = String(t.id);
                          const sClean = sId.replace(/^bt_/, '').replace(/^q_/, '');
                          cleanedScheduleDates[sClean || sId] = f;
                        }
                      });

                      if (typeof updateHomework === 'function' && scheduleModalHw?.id) {
                        await updateHomework(scheduleModalHw.id, {
                          test_due_dates: cleanedScheduleDates,
                          testDueDates: cleanedScheduleDates,
                          scheduleDates: cleanedScheduleDates
                        });
                      }

                      try {
                        const stdId = scheduleModalHw?.studentId || scheduleModalHw?.student_id || scheduleModalHw?.targetIds?.[0];
                        if (stdId) localStorage.removeItem(`dismissed_tasks_${stdId}`);
                        localStorage.removeItem('dismissed_tasks_default');
                      } catch {}

                      showToast('Test bazlı bitirme tarihleri veritabanına başarıyla kaydedildi! 🎉');
                      setScheduleModalHw(null);
                    } catch (err) {
                      console.error('Error saving schedule dates:', err);
                      showToast('Tarihler kaydedilirken hata oluştu!', 'error');
                    }
                  }}
                  style={{ padding: '0.65rem 1.6rem', fontWeight: 900, background: 'linear-gradient(135deg, #0ea5e9, #0284c7)', color: 'white', border: 'none', borderRadius: '0.5rem', cursor: 'pointer', boxShadow: '0 4px 14px rgba(14,165,233,0.35)' }}
                >
                  Tüm Test Tarihlerini Kaydet
                </button>
              </div>
            )}
          >
            {scheduleModalHw && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }} className="custom-scrollbar">
                
                {/* Quick Auto Distribute Box */}
                <div style={{ background: 'var(--color-surface-hover)', padding: '1.15rem 1.35rem', borderRadius: '1rem', border: '1.5px solid var(--color-border)', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div style={{ fontWeight: 900, fontSize: '0.95rem', color: '#0284c7', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <Zap size={18} /> Otomatik Tarih Dağıtıcı (Hızlı Planlama)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.85rem', alignItems: 'end' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text)', fontWeight: 800, marginBottom: '0.35rem' }}>Başlangıç Tarihi:</label>
                      <input
                        type="date"
                        value={autoStartDate}
                        onChange={(e) => setAutoStartDate(e.target.value)}
                        style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface)', color: 'var(--color-text)', fontWeight: 800, fontSize: '0.88rem', boxSizing: 'border-box' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.78rem', color: 'var(--color-text)', fontWeight: 800, marginBottom: '0.35rem' }}>Test Sıklığı (Aralık):</label>
                      <select
                        value={autoIntervalDays}
                        onChange={(e) => setAutoIntervalDays(Number(e.target.value))}
                        style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface)', color: 'var(--color-text)', fontWeight: 800, fontSize: '0.88rem', boxSizing: 'border-box' }}
                      >
                        <option value={1}>Her Gün 1 Test (+1 Gün)</option>
                        <option value={2}>2 Günde 1 Test (+2 Gün - Önerilen)</option>
                        <option value={3}>3 Günde 1 Test (+3 Gün)</option>
                        <option value={4}>4 Günde 1 Test (+4 Gün)</option>
                        <option value={7}>Haftada 1 Test (+7 Gün)</option>
                      </select>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => {
                          if (!autoStartDate) return;
                          const datesMap = {};
                          let currDate = new Date(autoStartDate);
                          let testCounter = 0;

                          book.subjects?.forEach(subj => {
                            const topicsList = subj.topics || [];
                            const directTests = resolveSubjectDirectTests(subj);

                            if (topicsList.length > 0) {
                              directTests.forEach(t => {
                                if (testCounter > 0) currDate.setDate(currDate.getDate() + autoIntervalDays);
                                const dStr = formatSafeInputYMD(currDate);
                                const sId = String(t.id);
                                const sClean = sId.replace(/^bt_/, '').replace(/^q_/, '');
                                const sUuid = String(toUUID(sId) || '');
                                datesMap[sId] = dStr;
                                if (sClean) datesMap[sClean] = dStr;
                                if (sUuid) datesMap[sUuid] = dStr;
                                datesMap[`bt_${sClean}`] = dStr;
                                testCounter++;
                              });
                              topicsList.forEach(topic => {
                                const topicTests = resolveTopicTests(topic);
                                topicTests.forEach(t => {
                                  if (testCounter > 0) currDate.setDate(currDate.getDate() + autoIntervalDays);
                                  const dStr = formatSafeInputYMD(currDate);
                                  const sId = String(t.id);
                                  const sClean = sId.replace(/^bt_/, '').replace(/^q_/, '');
                                  const sUuid = String(toUUID(sId) || '');
                                  datesMap[sId] = dStr;
                                  if (sClean) datesMap[sClean] = dStr;
                                  if (sUuid) datesMap[sUuid] = dStr;
                                  datesMap[`bt_${sClean}`] = dStr;
                                  testCounter++;
                                });
                              });
                            } else {
                              const subjTests = resolveSubjectDirectTests(subj);
                              subjTests.forEach(t => {
                                if (testCounter > 0) currDate.setDate(currDate.getDate() + autoIntervalDays);
                                const dStr = formatSafeInputYMD(currDate);
                                const sId = String(t.id);
                                const sClean = sId.replace(/^bt_/, '').replace(/^q_/, '');
                                const sUuid = String(toUUID(sId) || '');
                                datesMap[sId] = dStr;
                                if (sClean) datesMap[sClean] = dStr;
                                if (sUuid) datesMap[sUuid] = dStr;
                                datesMap[`bt_${sClean}`] = dStr;
                                testCounter++;
                              });
                            }
                          });
                          setScheduleDates(datesMap);
                          showToast(`${testCounter} teste sırayla otomatik tarihler atandı! ✨`);
                        }}
                        style={{ width: '100%', padding: '0.65rem 1rem', fontWeight: 900, fontSize: '0.88rem', background: 'linear-gradient(135deg, #0ea5e9, #0284c7)', color: 'white', border: 'none', borderRadius: '0.65rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', cursor: 'pointer', boxShadow: '0 4px 14px rgba(14,165,233,0.25)' }}
                      >
                        <Zap size={16} /> Otomatik Tarihleri Dağıt
                      </button>
                    </div>
                  </div>
                </div>

                {/* Header Actions for Test List: Expand/Collapse All + Bulk Select */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', padding: '0.5rem 0.25rem' }}>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--color-text)', fontWeight: 900 }}>
                    Kitap İçindekiler Yapısı & Test Bazlı Tarihler
                  </h4>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const allOpenSubj = {};
                        const allOpenTop = {};
                        book.subjects?.forEach(s => {
                          allOpenSubj[s.id] = false;
                          s.topics?.forEach(t => { allOpenTop[t.id] = false; });
                        });
                        setScheduleCollapsedSubj(allOpenSubj);
                        setScheduleCollapsedTopic(allOpenTop);
                      }}
                      style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem', fontWeight: 800, borderRadius: '0.5rem', background: 'var(--color-surface-hover)', color: 'var(--color-text)', border: '1px solid var(--color-border-input)', cursor: 'pointer' }}
                    >
                      📂 Tümünü Aç
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const allClosedSubj = {};
                        const allClosedTop = {};
                        book.subjects?.forEach(s => {
                          allClosedSubj[s.id] = true;
                          s.topics?.forEach(t => { allClosedTop[t.id] = true; });
                        });
                        setScheduleCollapsedSubj(allClosedSubj);
                        setScheduleCollapsedTopic(allClosedTop);
                      }}
                      style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem', fontWeight: 800, borderRadius: '0.5rem', background: 'var(--color-surface-hover)', color: 'var(--color-text)', border: '1px solid var(--color-border-input)', cursor: 'pointer' }}
                    >
                      📁 Tümünü Kapat
                    </button>
                    <button
                      type="button"
                      onClick={handleCleanDuplicatesFromDb}
                      style={{ fontSize: '0.78rem', padding: '0.35rem 0.65rem', fontWeight: 800, borderRadius: '0.5rem', background: 'rgba(239, 68, 68, 0.12)', color: '#ef4444', border: '1px solid rgba(239, 68, 68, 0.3)', cursor: 'pointer' }}
                      title="Mükerrer testleri veritabanından temizle"
                    >
                      🧹 Mükerrerleri Temizle
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const allTestIds = tests.map(t => t.id);
                        if (scheduleSelectedTestIds.length === allTestIds.length) {
                          setScheduleSelectedTestIds([]);
                        } else {
                          setScheduleSelectedTestIds(allTestIds);
                        }
                      }}
                      style={{ fontSize: '0.8rem', padding: '0.35rem 0.75rem', fontWeight: 900, borderRadius: '0.5rem', background: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.3)', cursor: 'pointer' }}
                    >
                      {scheduleSelectedTestIds.length === tests.length ? '✅ Tüm Kitabı Kaldır' : '☑️ Tüm Kitabı Seç'}
                    </button>
                  </div>
                </div>

                {/* Sticky/Top Bulk Date Action Bar */}
                {scheduleSelectedTestIds.length > 0 && (
                  <div style={{ background: 'rgba(59, 130, 246, 0.15)', border: '1.5px solid rgba(59, 130, 246, 0.3)', padding: '0.95rem 1.35rem', borderRadius: '1rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.85rem' }}>
                    <div style={{ fontWeight: 900, color: '#60a5fa', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <CheckSquare size={18} style={{ color: '#6366f1' }} /> {scheduleSelectedTestIds.length} Test Seçildi
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
                      <label style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--color-text)' }}>Toplu Tarih Seçin:</label>
                      <input
                        type="date"
                        value={bulkApplyDate}
                        onChange={(e) => setBulkApplyDate(e.target.value)}
                        style={{ padding: '0.5rem 0.75rem', borderRadius: '0.55rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface)', color: 'var(--color-text)', fontWeight: 800, fontSize: '0.88rem' }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!bulkApplyDate) {
                            showToast('Lütfen önce bir tarih seçiniz!', 'error');
                            return;
                          }
                          const formattedBulk = formatSafeInputYMD(bulkApplyDate);
                          setScheduleDates(prev => {
                            const updated = { ...prev };
                            scheduleSelectedTestIds.forEach(tId => {
                              const sId = String(tId);
                              const sClean = sId.replace(/^bt_/, '').replace(/^q_/, '');
                              const sUuid = String(toUUID(sId) || '');
                              updated[sId] = formattedBulk;
                              if (sClean) updated[sClean] = formattedBulk;
                              if (sUuid) updated[sUuid] = formattedBulk;
                              updated[`bt_${sClean}`] = formattedBulk;
                            });
                            return updated;
                          });
                          showToast(`${scheduleSelectedTestIds.length} teste seçilen tarih başarıyla uygulandı! ✅`);
                        }}
                        style={{ padding: '0.55rem 1.15rem', fontWeight: 900, fontSize: '0.85rem', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', border: 'none', borderRadius: '0.55rem', cursor: 'pointer', boxShadow: '0 4px 12px rgba(99,102,241,0.25)' }}
                      >
                        Seçilenlere Uygula
                      </button>
                      <button
                        type="button"
                        onClick={() => setScheduleSelectedTestIds([])}
                        style={{ padding: '0.55rem 0.85rem', fontSize: '0.82rem', fontWeight: 800, borderRadius: '0.55rem', background: 'var(--color-surface)', color: 'var(--color-text)', border: '1px solid var(--color-border-input)', cursor: 'pointer' }}
                      >
                        Seçimi Temizle
                      </button>
                    </div>
                  </div>
                )}

                {/* Per-Test Date Settings List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {/* If tests not loaded yet, trigger fetch and show loading */}
                  {tests.length === 0 && !isLiveLoading && (
                    <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)' }}>
                      <div style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: '0.75rem' }}>⏳ Testler yükleniyor...</div>
                      <button
                        onClick={() => fetchLiveDirect()}
                        style={{ padding: '0.5rem 1.2rem', borderRadius: '0.65rem', background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1.5px solid rgba(99,102,241,0.35)', fontWeight: 800, cursor: 'pointer', fontSize: '0.85rem' }}
                      >🔄 Yeniden Yükle</button>
                    </div>
                  )}
                  {tests.length === 0 && isLiveLoading && (
                    <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-muted)', fontSize: '0.95rem', fontWeight: 700 }}>
                      ⏳ Yükleniyor...
                    </div>
                  )}

                  {book.subjects?.map(subj => {
                    const topicsList = subj.topics || [];
                    const directTests = resolveSubjectDirectTests(subj);
                    const allSubjTests = topicsList.length > 0
                      ? [...directTests, ...topicsList.flatMap(tp => resolveTopicTests(tp))]
                      : directTests;
                    if (allSubjTests.length === 0) return null;

                    const allSubjSelected = allSubjTests.every(t => scheduleSelectedTestIds.includes(t.id));
                    
                    // Default to collapsed (true) if undefined
                    const isExpanded = scheduleCollapsedSubj[subj.id] === false;
                    const subjSolvedCount = allSubjTests.filter(t => getTestSolveDetails(t.id).length > 0).length;

                    return (
                      <div key={subj.id} style={{ border: '1.5px solid var(--color-border)', borderRadius: '1rem', overflow: 'hidden', background: 'var(--color-surface)', boxShadow: '0 2px 8px rgba(0,0,0,0.02)' }}>
                        {/* Subject Header (Collapsible) */}
                        <div style={{ background: 'var(--color-surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.85rem 1.15rem', cursor: 'pointer', borderBottom: isExpanded ? '1.5px solid var(--color-border)' : 'none', flexWrap: 'wrap', gap: '0.5rem' }}>
                          <div 
                            onClick={() => setScheduleCollapsedSubj(p => ({ ...p, [subj.id]: p[subj.id] === false ? true : false }))}
                            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flex: 1 }}
                          >
                            {isExpanded ? <ChevronDown size={20} style={{ color: '#6366f1' }} /> : <ChevronRight size={20} style={{ color: '#6366f1' }} />}
                            <h4 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '0.4rem', fontWeight: 900 }}>
                              <Layers size={18} style={{ color: '#6366f1' }} /> {subj.name}
                            </h4>
                            <span style={{ fontSize: '0.78rem', color: '#60a5fa', background: 'rgba(59, 130, 246, 0.15)', padding: '0.2rem 0.6rem', borderRadius: '1rem', fontWeight: 800, marginLeft: '0.5rem', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                              {topicsList.length > 0 ? `${topicsList.length} Ünite / Konu • ` : ''}{allSubjTests.length} Test
                              {subjSolvedCount > 0 && (
                                <strong style={{ color: '#10b981', marginLeft: '0.4rem' }}>• 🟢 {subjSolvedCount} Çözüldü</strong>
                              )}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const subjTestIds = allSubjTests.map(t => t.id);
                                if (allSubjSelected) {
                                  setScheduleSelectedTestIds(prev => prev.filter(id => !subjTestIds.includes(id)));
                                } else {
                                  setScheduleSelectedTestIds(prev => Array.from(new Set([...prev, ...subjTestIds])));
                                }
                              }}
                              style={{ fontSize: '0.78rem', padding: '0.3rem 0.75rem', fontWeight: 800, background: 'var(--color-surface)', color: 'var(--color-text)', border: '1px solid var(--color-border-input)', borderRadius: '0.5rem', cursor: 'pointer' }}
                            >
                              {allSubjSelected ? '✅ Tüm Dersi Kaldır' : '☑️ Tüm Dersi Seç'}
                            </button>
                          </div>
                        </div>

                        {/* Subject Content (Expanded Only) */}
                        {isExpanded && (
                          <div style={{ padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {topicsList.length > 0 ? (
                              <>
                                {/* Direct Tests under Subject (if any exist alongside topics) */}
                                {directTests.length > 0 && (
                                  <div style={{ padding: '0.85rem 1rem', background: 'var(--color-surface-hover)', borderRadius: '0.75rem', border: '1.5px solid var(--color-border)' }}>
                                    <h5 style={{ margin: '0 0 0.65rem 0', fontSize: '0.9rem', color: '#60a5fa', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                      <FileText size={15} /> Direkt Testler ({directTests.length})
                                    </h5>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '0.65rem' }}>
                                      {directTests.map(t => {
                                        const testVal = getScheduleDateVal(t.id);
                                        const isSelected = scheduleSelectedTestIds.includes(t.id);
                                        const matchedSubs = getTestSolveDetails(t.id);
                                        const isSolved = matchedSubs.length > 0;
                                        const primarySub = isSolved ? matchedSubs[0] : null;

                                        return (
                                          <div 
                                            key={t.id} 
                                            style={{ 
                                              background: isSelected ? 'rgba(99, 102, 241, 0.15)' : isSolved ? 'rgba(16, 185, 129, 0.12)' : 'var(--color-surface)', 
                                              padding: '0.75rem 0.95rem', 
                                              borderRadius: '0.75rem', 
                                              border: `1.5px solid ${isSelected ? '#6366f1' : isSolved ? 'rgba(16, 185, 129, 0.4)' : 'var(--color-border)'}`, 
                                              display: 'flex', 
                                              alignItems: 'center', 
                                              justifyContent: 'space-between', 
                                              gap: '0.65rem',
                                              boxShadow: isSolved ? '0 2px 10px rgba(16,185,129,0.08)' : 'none'
                                            }}
                                          >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: 1 }}>
                                              <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => setScheduleSelectedTestIds(prev => prev.includes(t.id) ? prev.filter(id => id !== t.id) : [...prev, t.id])}
                                                style={{ width: '1.15rem', height: '1.15rem', cursor: 'pointer', accentColor: '#6366f1', flexShrink: 0 }}
                                              />
                                              <div style={{ minWidth: 0, flex: 1 }}>
                                                <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--color-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                  {t.name}
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                                                  <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{t.questionCount || 20} Soru</span>
                                                  
                                                  {isSolved ? (
                                                    modalTargetStudents.length === 1 ? (
                                                      <span style={{ fontSize: '0.72rem', fontWeight: 900, background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '0.12rem 0.5rem', borderRadius: '0.4rem', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                        {(() => {
                                                          const c = Number(primarySub?.correct_count ?? primarySub?.correctCount ?? primarySub?.correct ?? 0);
                                                          const w = Number(primarySub?.wrong_count ?? primarySub?.wrongCount ?? primarySub?.wrong ?? 0);
                                                          const b = Number(primarySub?.empty_count ?? primarySub?.blankCount ?? primarySub?.blank ?? 0);
                                                          const q = Number(primarySub?.total_questions ?? primarySub?.totalQuestions ?? (c + w + b));
                                                          const pct = q > 0 ? Math.round((c / q) * 100) : Math.round(primarySub?.score_percentage ?? primarySub?.scorePercentage ?? primarySub?.score ?? 0);
                                                          return `✅ Çözüldü (%${pct} • ${c}D ${w}Y)`;
                                                        })()}
                                                      </span>
                                                    ) : (
                                                      <span style={{ fontSize: '0.72rem', fontWeight: 900, background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '0.12rem 0.5rem', borderRadius: '0.4rem', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                                                        ✅ {matchedSubs.length}/{modalTargetStudents.length} Çözdü
                                                      </span>
                                                    )
                                                  ) : (
                                                    <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', background: 'var(--color-surface-hover)', padding: '0.1rem 0.45rem', borderRadius: '0.35rem' }}>
                                                      ⏳ Çözülmedi
                                                    </span>
                                                  )}
                                                </div>
                                              </div>
                                            </div>

                                            <input
                                              type="date"
                                              value={testVal}
                                              onChange={e => setScheduleDateVal(t.id, e.target.value)}
                                              style={{ width: '135px', padding: '0.35rem 0.5rem', borderRadius: '0.45rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.82rem', fontWeight: 800, flexShrink: 0 }}
                                            />
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}

                                {/* Topics List */}
                                {topicsList.map(topic => {
                                  const topicTests = resolveTopicTests(topic);
                                  if (topicTests.length === 0) return null;

                                  const isTopicExpanded = scheduleCollapsedTopic[topic.id] === false;
                                  const allTopicSelected = topicTests.every(t => scheduleSelectedTestIds.includes(t.id));
                                  const topicSolvedCount = topicTests.filter(t => getTestSolveDetails(t.id).length > 0).length;

                                  return (
                                    <div key={topic.id} style={{ borderLeft: '3.5px solid #6366f1', paddingLeft: '0.85rem', background: 'var(--color-surface)', borderRadius: '0.75rem', border: '1.5px solid var(--color-border)', overflow: 'hidden' }}>
                                      <div 
                                        style={{ padding: '0.75rem 0.95rem', background: 'var(--color-surface-hover)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', borderBottom: isTopicExpanded ? '1.5px solid var(--color-border)' : 'none', flexWrap: 'wrap', gap: '0.5rem' }}
                                        onClick={() => setScheduleCollapsedTopic(p => ({ ...p, [topic.id]: p[topic.id] === false ? true : false }))}
                                      >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                                          {isTopicExpanded ? <ChevronDown size={16} style={{ color: '#6366f1' }} /> : <ChevronRight size={16} style={{ color: '#6366f1' }} />}
                                          <h5 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                                            <FileText size={15} style={{ color: '#7c3aed' }} /> {topic.name}
                                          </h5>
                                          <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', background: 'var(--color-surface)', color: 'var(--color-text-muted)', padding: '0.15rem 0.55rem', borderRadius: '1rem', fontWeight: 800 }}>
                                            {topicTests.length} Test
                                            {topicSolvedCount > 0 && (
                                              <strong style={{ color: '#10b981', marginLeft: '0.35rem' }}>• 🟢 {topicSolvedCount} Çözüldü</strong>
                                            )}
                                          </span>
                                        </div>

                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const topicTestIds = topicTests.map(t => t.id);
                                            if (allTopicSelected) {
                                              setScheduleSelectedTestIds(prev => prev.filter(id => !topicTestIds.includes(id)));
                                            } else {
                                              setScheduleSelectedTestIds(prev => Array.from(new Set([...prev, ...topicTestIds])));
                                            }
                                          }}
                                          style={{ fontSize: '0.75rem', padding: '0.25rem 0.55rem', fontWeight: 800, background: 'var(--color-surface)', color: 'var(--color-text)', border: '1px solid var(--color-border-input)', borderRadius: '0.45rem', cursor: 'pointer' }}
                                        >
                                          {allTopicSelected ? '✅ Üniteyi Kaldır' : '☑️ Üniteyi Seç'}
                                        </button>
                                      </div>

                                      {isTopicExpanded && (
                                        <div style={{ padding: '0.85rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '0.65rem' }}>
                                          {topicTests.map(t => {
                                            const testVal = getScheduleDateVal(t.id);
                                            const isSelected = scheduleSelectedTestIds.includes(t.id);
                                            const matchedSubs = getTestSolveDetails(t.id);
                                            const isSolved = matchedSubs.length > 0;
                                            const primarySub = isSolved ? matchedSubs[0] : null;

                                            return (
                                              <div 
                                                key={t.id} 
                                                style={{ 
                                                  background: isSelected ? 'rgba(99, 102, 241, 0.15)' : isSolved ? 'rgba(16, 185, 129, 0.12)' : 'var(--color-surface)', 
                                                  padding: '0.75rem 0.95rem', 
                                                  borderRadius: '0.75rem', 
                                                  border: `1.5px solid ${isSelected ? '#6366f1' : isSolved ? 'rgba(16, 185, 129, 0.4)' : 'var(--color-border)'}`, 
                                                  display: 'flex', 
                                                  alignItems: 'center', 
                                                  justifyContent: 'space-between', 
                                                  gap: '0.65rem', 
                                                  transition: 'all 0.15s',
                                                  boxShadow: isSolved ? '0 2px 10px rgba(16,185,129,0.08)' : 'none'
                                                }}
                                              >
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: 1 }}>
                                                  <input
                                                    type="checkbox"
                                                    checked={isSelected}
                                                    onChange={() => setScheduleSelectedTestIds(prev => prev.includes(t.id) ? prev.filter(id => id !== t.id) : [...prev, t.id])}
                                                    style={{ width: '1.15rem', height: '1.15rem', cursor: 'pointer', accentColor: '#6366f1', flexShrink: 0 }}
                                                  />
                                                  <div style={{ minWidth: 0, flex: 1 }}>
                                                    <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--color-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                      {t.name}
                                                    </div>
                                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                                                      <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{t.questionCount || 20} Soru</span>
                                                      
                                                      {isSolved ? (
                                                        modalTargetStudents.length === 1 ? (
                                                          <span style={{ fontSize: '0.72rem', fontWeight: 900, background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '0.12rem 0.5rem', borderRadius: '0.4rem', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                            {(() => {
                                                              const c = Number(primarySub?.correct_count ?? primarySub?.correctCount ?? primarySub?.correct ?? 0);
                                                              const w = Number(primarySub?.wrong_count ?? primarySub?.wrongCount ?? primarySub?.wrong ?? 0);
                                                              const b = Number(primarySub?.empty_count ?? primarySub?.blankCount ?? primarySub?.blank ?? 0);
                                                              const q = Number(primarySub?.total_questions ?? primarySub?.totalQuestions ?? (c + w + b));
                                                              const pct = q > 0 ? Math.round((c / q) * 100) : Math.round(primarySub?.score_percentage ?? primarySub?.scorePercentage ?? primarySub?.score ?? 0);
                                                              return `✅ Çözüldü (%${pct} • ${c}D ${w}Y)`;
                                                            })()}
                                                          </span>
                                                        ) : (
                                                          <span style={{ fontSize: '0.72rem', fontWeight: 900, background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '0.12rem 0.5rem', borderRadius: '0.4rem', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                                                            ✅ {matchedSubs.length}/{modalTargetStudents.length} Çözdü
                                                          </span>
                                                        )
                                                      ) : (
                                                        <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', background: 'var(--color-surface-hover)', padding: '0.1rem 0.45rem', borderRadius: '0.35rem' }}>
                                                          ⏳ Çözülmedi
                                                        </span>
                                                      )}
                                                    </div>
                                                  </div>
                                                </div>

                                                <input
                                                  type="date"
                                                  value={testVal}
                                                  onChange={(e) => setScheduleDateVal(t.id, e.target.value)}
                                                  style={{ width: '135px', padding: '0.35rem 0.5rem', borderRadius: '0.45rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.82rem', fontWeight: 800, flexShrink: 0 }}
                                                />
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </>
                            ) : (
                              /* No Topics in Subject (All tests are direct tests under the subject) */
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '0.65rem' }}>
                                {allSubjTests.map(t => {
                                  const testVal = getScheduleDateVal(t.id);
                                  const isSelected = scheduleSelectedTestIds.includes(t.id);
                                  const matchedSubs = getTestSolveDetails(t.id);
                                  const isSolved = matchedSubs.length > 0;
                                  const primarySub = isSolved ? matchedSubs[0] : null;

                                  return (
                                    <div 
                                      key={t.id} 
                                      style={{ 
                                        background: isSelected ? 'rgba(99, 102, 241, 0.15)' : isSolved ? 'rgba(16, 185, 129, 0.12)' : 'var(--color-surface)', 
                                        padding: '0.75rem 0.95rem', 
                                        borderRadius: '0.75rem', 
                                        border: `1.5px solid ${isSelected ? '#6366f1' : isSolved ? 'rgba(16, 185, 129, 0.4)' : 'var(--color-border)'}`, 
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'space-between', 
                                        gap: '0.65rem', 
                                        transition: 'all 0.15s',
                                        boxShadow: isSolved ? '0 2px 10px rgba(16,185,129,0.08)' : 'none'
                                      }}
                                    >
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0, flex: 1 }}>
                                        <input
                                          type="checkbox"
                                          checked={isSelected}
                                          onChange={() => setScheduleSelectedTestIds(prev => prev.includes(t.id) ? prev.filter(id => id !== t.id) : [...prev, t.id])}
                                          style={{ width: '1.15rem', height: '1.15rem', cursor: 'pointer', accentColor: '#6366f1', flexShrink: 0 }}
                                        />
                                        <div style={{ minWidth: 0, flex: 1 }}>
                                          <div style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--color-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                            {t.name}
                                          </div>
                                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                                            <span style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)' }}>{t.questionCount || 20} Soru</span>
                                            
                                            {isSolved ? (
                                              modalTargetStudents.length === 1 ? (
                                                <span style={{ fontSize: '0.72rem', fontWeight: 900, background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '0.12rem 0.5rem', borderRadius: '0.4rem', border: '1px solid rgba(16, 185, 129, 0.3)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                                  {(() => {
                                                    const c = Number(primarySub?.correct_count ?? primarySub?.correctCount ?? primarySub?.correct ?? 0);
                                                    const w = Number(primarySub?.wrong_count ?? primarySub?.wrongCount ?? primarySub?.wrong ?? 0);
                                                    const b = Number(primarySub?.empty_count ?? primarySub?.blankCount ?? primarySub?.blank ?? 0);
                                                    const q = Number(primarySub?.total_questions ?? primarySub?.totalQuestions ?? (c + w + b));
                                                    const pct = q > 0 ? Math.round((c / q) * 100) : Math.round(primarySub?.score_percentage ?? primarySub?.scorePercentage ?? primarySub?.score ?? 0);
                                                    return `✅ Çözüldü (%${pct} • ${c}D ${w}Y)`;
                                                  })()}
                                                </span>
                                              ) : (
                                                <span style={{ fontSize: '0.72rem', fontWeight: 900, background: 'rgba(16, 185, 129, 0.15)', color: '#10b981', padding: '0.12rem 0.5rem', borderRadius: '0.4rem', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                                                  ✅ {matchedSubs.length}/{modalTargetStudents.length} Çözdü
                                                </span>
                                              )
                                            ) : (
                                              <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', background: 'var(--color-surface-hover)', padding: '0.1rem 0.45rem', borderRadius: '0.35rem' }}>
                                                ⏳ Çözülmedi
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>

                                      <input
                                        type="date"
                                        value={testVal}
                                        onChange={(e) => setScheduleDateVal(t.id, e.target.value)}
                                        style={{ width: '135px', padding: '0.35rem 0.5rem', borderRadius: '0.45rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.82rem', fontWeight: 800, flexShrink: 0 }}
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

              </div>
            )}
          </Modal>
        );
      })()}

      {/* ── BOOK SETTINGS MODAL ── */}
      <Modal
        isOpen={isBookSettingsDialogOpen}
        onClose={() => setIsBookSettingsDialogOpen(false)}
        title="Kitap Ayarlarını Düzenle"
        subtitle="Kitap başlığı, yayınevi, seviye ve e-kitap ayarlarını güncelleyin."
        icon={Settings}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-xl"
        footer={(
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', width: '100%' }}>
            <button className="btn btn-outline" onClick={() => setIsBookSettingsDialogOpen(false)} style={{ color: 'var(--color-text)', borderColor: 'var(--color-border-input)', background: 'var(--color-surface)', padding: '0.6rem 1.25rem', borderRadius: '0.6rem', fontWeight: 700 }}>İptal</button>
            <button
              className="btn btn-primary"
              onClick={async () => {
                const updatedData = {
                  ...bookSettingsForm,
                  optionCount: Number(bookSettingsForm.optionCount) || 5,
                  maxPage: bookSettingsForm.maxPage ? Number(bookSettingsForm.maxPage) : null,
                  hideAnswerKey: bookSettingsForm.hideAnswerKey !== false
                };
                setLocalLiveBook(prev => prev ? ({ ...prev, ...updatedData }) : prev);
                await updateTrackedBook(book.id, updatedData);
                setIsBookSettingsDialogOpen(false);
                showToast("Kitap ayarları başarıyla güncellendi. 🎉");
              }}
              style={{ padding: '0.6rem 1.5rem', fontWeight: 900, background: 'linear-gradient(135deg, #6366f1, #4f46e5)', border: 'none', borderRadius: '0.6rem', color: 'white', cursor: 'pointer' }}
            >
              Kaydet
            </button>
          </div>
        )}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', boxSizing: 'border-box' }}>
              <div className="form-group">
                <label style={{ display: 'block', fontWeight: 800, marginBottom: '0.35rem', fontSize: '0.86rem', color: 'var(--color-text)' }}>Kitap Adı</label>
                <input
                  type="text"
                  value={bookSettingsForm.title}
                  onChange={(e) => setBookSettingsForm({ ...bookSettingsForm, title: e.target.value })}
                  style={{ width: '100%', padding: '0.7rem 0.95rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.92rem', boxSizing: 'border-box' }}
                />
              </div>

              <div className="form-group">
                <label style={{ display: 'block', fontWeight: 800, marginBottom: '0.35rem', fontSize: '0.86rem', color: 'var(--color-text)' }}>Yayınevi</label>
                <input
                  type="text"
                  value={bookSettingsForm.publisher}
                  onChange={(e) => setBookSettingsForm({ ...bookSettingsForm, publisher: e.target.value })}
                  style={{ width: '100%', padding: '0.7rem 0.95rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.92rem', boxSizing: 'border-box' }}
                />
              </div>

              <div className="form-group">
                <label style={{ display: 'block', fontWeight: 800, marginBottom: '0.35rem', fontSize: '0.86rem', color: 'var(--color-text)' }}>Kitap Türü (Formatı)</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.5rem' }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', padding: '0.65rem 0.75rem', border: `1.5px solid ${bookSettingsForm.bookType === 'standard' ? '#6366f1' : 'var(--color-border)'}`, borderRadius: '0.75rem', cursor: 'pointer', background: bookSettingsForm.bookType === 'standard' ? 'rgba(99, 102, 241, 0.12)' : 'var(--color-surface-hover)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <input
                        type="radio"
                        name="bookSettingBookType"
                        value="standard"
                        checked={bookSettingsForm.bookType === 'standard'}
                        onChange={() => setBookSettingsForm({ ...bookSettingsForm, bookType: 'standard' })}
                        style={{ accentColor: '#6366f1' }}
                      />
                      <span style={{ fontWeight: 900, fontSize: '0.82rem', color: 'var(--color-text)' }}>🔘 Standart</span>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', paddingLeft: '1.2rem' }}>Çoktan Seçmeli</span>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', padding: '0.65rem 0.75rem', border: `1.5px solid ${bookSettingsForm.bookType === 'open_ended' ? '#8b5cf6' : 'var(--color-border)'}`, borderRadius: '0.75rem', cursor: 'pointer', background: bookSettingsForm.bookType === 'open_ended' ? 'rgba(139, 92, 246, 0.12)' : 'var(--color-surface-hover)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <input
                        type="radio"
                        name="bookSettingBookType"
                        value="open_ended"
                        checked={bookSettingsForm.bookType === 'open_ended'}
                        onChange={() => setBookSettingsForm({ ...bookSettingsForm, bookType: 'open_ended' })}
                        style={{ accentColor: '#8b5cf6' }}
                      />
                      <span style={{ fontWeight: 900, fontSize: '0.82rem', color: 'var(--color-text)' }}>✍️ Açık Uçlu</span>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', paddingLeft: '1.2rem' }}>Klasik / Sayısal</span>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem', padding: '0.65rem 0.75rem', border: `1.5px solid ${bookSettingsForm.bookType === 'mixed' ? '#0891b2' : 'var(--color-border)'}`, borderRadius: '0.75rem', cursor: 'pointer', background: bookSettingsForm.bookType === 'mixed' ? 'rgba(8, 145, 178, 0.12)' : 'var(--color-surface-hover)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <input
                        type="radio"
                        name="bookSettingBookType"
                        value="mixed"
                        checked={bookSettingsForm.bookType === 'mixed'}
                        onChange={() => setBookSettingsForm({ ...bookSettingsForm, bookType: 'mixed' })}
                        style={{ accentColor: '#0891b2' }}
                      />
                      <span style={{ fontWeight: 900, fontSize: '0.82rem', color: 'var(--color-text)' }}>🔀 Karma</span>
                    </div>
                    <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', paddingLeft: '1.2rem' }}>ÇS + Açık Uçlu</span>
                  </label>
                </div>
              </div>

              {bookSettingsForm.bookType !== 'open_ended' && (
                <div className="form-group">
                  <label style={{ display: 'block', fontWeight: 800, marginBottom: '0.35rem', fontSize: '0.86rem', color: 'var(--color-text)' }}>Optik Form Seçenek Sayısı (Seviye)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '0.65rem' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.65rem 0.75rem', border: `1.5px solid ${bookSettingsForm.optionCount === 4 ? '#10b981' : 'var(--color-border)'}`, borderRadius: '0.75rem', cursor: 'pointer', background: bookSettingsForm.optionCount === 4 ? 'rgba(16, 185, 129, 0.12)' : 'var(--color-surface-hover)' }}>
                      <input
                        type="radio"
                        name="bookSettingOptionCount"
                        value={4}
                        checked={bookSettingsForm.optionCount === 4}
                        onChange={() => setBookSettingsForm({ ...bookSettingsForm, optionCount: 4 })}
                        style={{ accentColor: '#10b981' }}
                      />
                      <div>
                        <div style={{ fontWeight: 900, fontSize: '0.82rem', color: 'var(--color-text)' }}>4 Şık (A-D)</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>İlkokul / Ortaokul / LGS</div>
                      </div>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', padding: '0.65rem 0.75rem', border: `1.5px solid ${bookSettingsForm.optionCount === 5 ? '#8b5cf6' : 'var(--color-border)'}`, borderRadius: '0.75rem', cursor: 'pointer', background: bookSettingsForm.optionCount === 5 ? 'rgba(139, 92, 246, 0.12)' : 'var(--color-surface-hover)' }}>
                      <input
                        type="radio"
                        name="bookSettingOptionCount"
                        value={5}
                        checked={bookSettingsForm.optionCount === 5}
                        onChange={() => setBookSettingsForm({ ...bookSettingsForm, optionCount: 5 })}
                        style={{ accentColor: '#8b5cf6' }}
                      />
                      <div>
                        <div style={{ fontWeight: 900, fontSize: '0.82rem', color: 'var(--color-text)' }}>5 Şık (A-E)</div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>Lise / YKS</div>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              <div className="form-group">
                <label style={{ display: 'block', fontWeight: 800, marginBottom: '0.35rem', fontSize: '0.86rem', color: 'var(--color-text)' }}>PDF / E-Kitap Linki (İsteğe Bağlı)</label>
                <input
                  type="url"
                  value={bookSettingsForm.pdfUrl || ''}
                  onChange={(e) => setBookSettingsForm({ ...bookSettingsForm, pdfUrl: e.target.value })}
                  placeholder="https://drive.google.com/... veya https://www.ataekitap.com/.../index.html"
                  style={{ width: '100%', padding: '0.7rem 0.95rem', borderRadius: '0.75rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface-hover)', color: 'var(--color-text)', fontSize: '0.88rem', boxSizing: 'border-box' }}
                />
                <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', marginTop: '0.3rem' }}>
                  Google Drive PDF linkleri veya Ata E-Kitap / FlipHTML5 linkleri girilebilir.
                </div>
              </div>

              {/* E-Book / Flipbook Answer Key Protection */}
              <div style={{
                padding: '0.9rem',
                borderRadius: '0.85rem',
                background: 'rgba(99, 102, 241, 0.05)',
                border: '1.5px solid rgba(99, 102, 241, 0.2)',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.75rem'
              }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.65rem', cursor: 'pointer', margin: 0 }}>
                  <input
                    type="checkbox"
                    checked={bookSettingsForm.hideAnswerKey !== false}
                    onChange={(e) => setBookSettingsForm({ ...bookSettingsForm, hideAnswerKey: e.target.checked })}
                    style={{ width: 18, height: 18, accentColor: '#6366f1', cursor: 'pointer', marginTop: '2px', flexShrink: 0 }}
                  />
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.86rem', color: 'var(--color-text)' }}>
                      🔒 Cevap Anahtarını Öğrencilerden Gizle
                    </div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                      Öğrenciler testi çözerken kitabın sonundaki cevap anahtarı sayfalarına geçemez.
                    </div>
                  </div>
                </label>

                <div>
                  <label style={{ display: 'block', fontWeight: 700, marginBottom: '0.3rem', fontSize: '0.78rem', color: 'var(--color-text)' }}>
                    📄 Son Sayfa Sınırı (Maksimum Sayfa)
                  </label>
                  <input
                    type="number"
                    value={bookSettingsForm.maxPage ?? ''}
                    onChange={(e) => setBookSettingsForm({ ...bookSettingsForm, maxPage: e.target.value })}
                    placeholder="Örn: 277 (Boş bırakılırsa cevap anahtarı otomatik tespit edilir)"
                    style={{ width: '100%', padding: '0.55rem 0.8rem', borderRadius: '0.65rem', border: '1.5px solid var(--color-border-input)', background: 'var(--color-surface)', color: 'var(--color-text)', fontSize: '0.84rem', boxSizing: 'border-box' }}
                  />
                  <div style={{ fontSize: '0.7rem', color: '#6366f1', marginTop: '0.3rem', fontWeight: 600 }}>
                    💡 Ata E-Kitap veya FlipHTML5 linklerinde sistem otomatik olarak son sayfayı bulur. İsterseniz buradan manuel sınır da koyabilirsiniz.
                  </div>
                </div>
              </div>
            </div>
          </Modal>

      {/* Unified Confirmation Modal */}
      <Modal
        isOpen={!!confirmDialog}
        onClose={() => !isConfirmBusy && setConfirmDialog(null)}
        title={confirmDialog?.title || 'İşlemi Onayla'}
        subtitle={book?.title}
        icon={confirmDialog?.tone === 'indigo' ? Zap : AlertTriangle}
        iconGradient={
          confirmDialog?.tone === 'indigo'
            ? 'from-indigo-500 to-violet-600'
            : confirmDialog?.tone === 'amber'
              ? 'from-amber-500 to-orange-600'
              : 'from-rose-500 to-red-600'
        }
        maxWidth="max-w-md"
        footer={
          <div className="flex items-center justify-end gap-2.5 w-full">
            <button
              type="button"
              onClick={() => setConfirmDialog(null)}
              disabled={isConfirmBusy}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={handleConfirmAction}
              disabled={isConfirmBusy}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold text-white shadow-sm transition-all disabled:opacity-50 ${
                confirmDialog?.tone === 'indigo'
                  ? 'bg-indigo-600 hover:bg-indigo-700'
                  : confirmDialog?.tone === 'amber'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {isConfirmBusy ? 'İşleniyor...' : (confirmDialog?.confirmLabel || 'Onayla')}
            </button>
          </div>
        }
      >
        <p className="text-sm font-medium text-slate-600 dark:text-slate-300 leading-relaxed">
          {confirmDialog?.message}
        </p>
      </Modal>

      {/* Manual Test Score Entry Modal */}
      <ManualTestModal
        isOpen={manualModalData.isOpen}
        initialData={manualModalData.data}
        onClose={() => setManualModalData({ isOpen: false, data: null })}
      />
    </PageShell>
  );
}
