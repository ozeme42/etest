import React, { useMemo, useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useHomework } from '../context/HomeworkContext';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useTheme } from '../context/ThemeContext';
import { useCoaching } from '../context/CoachingContext';
import SimpleStudentBooksView from '../components/student/SimpleStudentBooksView';
import {
  isHomeworkForStudent,
  isSubmissionMatchingBookTest,
  isExamBook,
  isStandardOrMixedBook,
  createCompositeTestKey,
  getSubmissionCompositeKey
} from '../utils/testResolver';
import {
  BookOpen, Map as MapIcon, ArrowRight, BarChart2, Star, Plus, X, Target,
  CheckCircle2, Activity, Layers, Trophy, TrendingUp, Zap, Clock,
  ChevronRight, BookMarked, Search, Filter, RotateCcw, Award, Edit3, ClipboardList, User,
  ArrowLeft, Play, Sparkles, Flame, ShieldCheck, Check, Gamepad2, LayoutGrid, PlayCircle,
  SlidersHorizontal, ChevronDown, ChevronUp
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  Legend, Cell
} from 'recharts';
import { toUUID } from '../services/supabaseService';
import { isDeletedItem } from '../services/unifiedResultAdapter';
import ManualTestModal from '../components/ManualTestModal';
import './StudentDashboard.css';

/* ── Colour palette for book covers & badges ─── */
const BOOK_PALETTES = [
  { from: '#6366f1', to: '#4f46e5', accent: '#818cf8', shadow: 'rgba(99,102,241,0.35)', badgeBg: 'rgba(99,102,241,0.12)' },
  { from: '#10b981', to: '#059669', accent: '#34d399', shadow: 'rgba(16,185,129,0.35)', badgeBg: 'rgba(16,185,129,0.12)' },
  { from: '#f59e0b', to: '#d97706', accent: '#fbbf24', shadow: 'rgba(245,158,11,0.35)', badgeBg: 'rgba(245,158,11,0.12)' },
  { from: '#06b6d4', to: '#0891b2', accent: '#38bdf8', shadow: 'rgba(6,182,212,0.35)', badgeBg: 'rgba(6,182,212,0.12)' },
  { from: '#8b5cf6', to: '#7c3aed', accent: '#a78bfa', shadow: 'rgba(139,92,246,0.35)', badgeBg: 'rgba(139,92,246,0.12)' },
  { from: '#ec4899', to: '#db2777', accent: '#f472b6', shadow: 'rgba(236,72,153,0.35)', badgeBg: 'rgba(236,72,153,0.12)' },
  { from: '#14b8a6', to: '#0d9488', accent: '#2dd4bf', shadow: 'rgba(20,184,166,0.35)', badgeBg: 'rgba(20,184,166,0.12)' },
  { from: '#f43f5e', to: '#e11d48', accent: '#fb7185', shadow: 'rgba(244,63,94,0.35)', badgeBg: 'rgba(244,63,94,0.12)' },
];
const palette = (idx) => BOOK_PALETTES[idx % BOOK_PALETTES.length];

/* ── Gamified Book Rank / Level Helper ─── */
const getBookRank = (pct = 0) => {
  if (pct >= 100) return { level: 5, label: '👑 Şampiyon', color: '#10b981', badgeBg: 'rgba(16, 185, 129, 0.15)', borderColor: '#10b981' };
  if (pct >= 75) return { level: 4, label: '⚡ Efsane', color: '#8b5cf6', badgeBg: 'rgba(139, 92, 246, 0.15)', borderColor: '#a78bfa' };
  if (pct >= 50) return { level: 3, label: '🛡️ Usta', color: '#3b82f6', badgeBg: 'rgba(59, 130, 246, 0.15)', borderColor: '#60a5fa' };
  if (pct >= 25) return { level: 2, label: '⚔️ Çırak', color: '#f59e0b', badgeBg: 'rgba(245, 158, 11, 0.15)', borderColor: '#fbbf24' };
  return { level: 1, label: '🌱 Başlangıç', color: '#06b6d4', badgeBg: 'rgba(6, 182, 212, 0.15)', borderColor: '#38bdf8' };
};

/* ── Subject-based Vibrant Full-Color Themes for Book Cards ─── */
const getBookCardTheme = (book, idx) => {
  const title = String(book?.title || '').toLowerCase();
  const subjName = String(book?.subjects?.[0]?.name || '').toLowerCase();
  const str = `${title} ${subjName}`;

  if (str.includes('sosyal') || str.includes('inkılap') || str.includes('tarih') || str.includes('coğrafya')) {
    return {
      gradient: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 30%, #7c2d12 70%, #c2410c 100%)',
      glow: 'rgba(234, 88, 12, 0.35)',
      border: 'rgba(251, 146, 60, 0.45)',
      accent: '#fb923c',
      badge: '🌍 Sosyal Bilgiler',
      btnColor: '#7c2d12'
    };
  }
  if (str.includes('fen') || str.includes('fizik') || str.includes('kimya') || str.includes('biyoloji')) {
    return {
      gradient: 'linear-gradient(135deg, #064e3b 0%, #065f46 35%, #0f766e 70%, #0284c7 100%)',
      glow: 'rgba(16, 185, 129, 0.35)',
      border: 'rgba(52, 211, 153, 0.45)',
      accent: '#34d399',
      badge: '🔬 Fen Bilimleri',
      btnColor: '#065f46'
    };
  }
  if (str.includes('matematik') || str.includes('geometri')) {
    return {
      gradient: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 35%, #6b21a8 70%, #9d174d 100%)',
      glow: 'rgba(99, 102, 241, 0.35)',
      border: 'rgba(129, 140, 248, 0.45)',
      accent: '#818cf8',
      badge: '📐 Matematik',
      btnColor: '#312e81'
    };
  }
  if (str.includes('türkçe') || str.includes('edebiyat') || str.includes('paragraf')) {
    return {
      gradient: 'linear-gradient(135deg, #881337 0%, #9f1239 35%, #be123c 70%, #e11d48 100%)',
      glow: 'rgba(225, 29, 72, 0.35)',
      border: 'rgba(251, 113, 133, 0.45)',
      accent: '#fb7185',
      badge: '📖 Türkçe',
      btnColor: '#9f1239'
    };
  }
  if (str.includes('din') || str.includes('ahlak')) {
    return {
      gradient: 'linear-gradient(135deg, #134e4a 0%, #115e59 40%, #0f766e 70%, #0d9488 100%)',
      glow: 'rgba(20, 184, 166, 0.35)',
      border: 'rgba(45, 212, 191, 0.45)',
      accent: '#2dd4bf',
      badge: '🕌 Din Kültürü',
      btnColor: '#115e59'
    };
  }
  if (str.includes('ingilizce') || str.includes('english')) {
    return {
      gradient: 'linear-gradient(135deg, #4c1d95 0%, #5b21b6 40%, #6d28d9 70%, #7c3aed 100%)',
      glow: 'rgba(139, 92, 246, 0.35)',
      border: 'rgba(167, 139, 250, 0.45)',
      accent: '#a78bfa',
      badge: '🇬🇧 İngilizce',
      btnColor: '#5b21b6'
    };
  }

  const pal = palette(idx);
  return {
    gradient: `linear-gradient(135deg, #0f172a 0%, ${pal.from} 60%, ${pal.to} 100%)`,
    glow: pal.shadow,
    border: 'rgba(255, 255, 255, 0.25)',
    accent: pal.accent,
    badge: '📚 Kaynak Kitap',
    btnColor: '#0f172a'
  };
};

/* ── Mini Circular Progress Bar ─── */
function CircularProgress({ pct, size = 52, stroke = 5, color = '#6366f1' }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, pct)) / 100) * circ;
  return (
    <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-border, rgba(0,0,0,0.08))" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
      />
    </svg>
  );
}

export default function StudentBooksPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { theme, isDark } = useTheme();
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const { homeworks = [], addHomework } = useHomework();
  const { books = [], bookTests = [], isLoading: booksLoading, addTrackedBook, addTrackedBookTest } = useTrackedBooks();
  const { submissions = [] } = useEvaluation();
  const { data: curData } = useCurriculum();
  const { getCoachingProfileForStudent } = useCoaching();
  const [showDetailedBooks, setShowDetailedBooks] = useState(false);

  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Student resolution
  const studentMembers = useMemo(() => (users || []).filter(u => u.role === 'student'), [users]);
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  const activeStudent = useMemo(() => {
    if (currentUser?.role === 'student') return currentUser;
    const queryStudentId = searchParams.get('studentId');
    if (queryStudentId) {
      const found = studentMembers.find(s => String(s.id) === String(queryStudentId) || (toUUID(s.id) && String(toUUID(s.id)) === String(queryStudentId)));
      if (found) return found;
    }
    if (selectedStudentId) {
      const found = studentMembers.find(s => String(s.id) === String(selectedStudentId) || (toUUID(s.id) && String(toUUID(s.id)) === String(selectedStudentId)));
      if (found) return found;
    }
    const saved = localStorage.getItem('etest_selected_student_id');
    if (saved) {
      const found = studentMembers.find(s => String(s.id) === String(saved) || (toUUID(s.id) && String(toUUID(s.id)) === String(saved)));
      if (found) return found;
    }
    return studentMembers[0] || currentUser;
  }, [currentUser, searchParams, selectedStudentId, studentMembers]);

  const studentId = activeStudent?.id || currentUser?.id;
  const grade = activeStudent?.grade;
  const studentDisplayName = activeStudent?.name || activeStudent?.username || currentUser?.name || 'Öğrenci';

  // Comprehensive Student ID Set for submissions matching
  const allStudentIds = useMemo(() => {
    const ids = new Set();
    if (!activeStudent) return ids;

    const addId = (val) => {
      if (!val) return;
      const sVal = String(val).trim();
      ids.add(sVal);
      const uv = toUUID(sVal);
      if (uv) ids.add(uv);
    };

    addId(activeStudent.id);
    addId(activeStudent.student_id);
    addId(activeStudent.studentId);
    addId(activeStudent.uuid);

    const sName = String(activeStudent.name || '').trim().toLowerCase();
    const sEmail = String(activeStudent.email || '').trim().toLowerCase();

    (users || []).forEach(u => {
      const uName = String(u.name || '').trim().toLowerCase();
      const uEmail = String(u.email || '').trim().toLowerCase();
      const isNameMatch = sName && uName && sName === uName;
      const isEmailMatch = sEmail && uEmail && (sEmail === uEmail || sEmail.split('@')[0] === uEmail.split('@')[0]);
      if (isNameMatch || isEmailMatch) {
        addId(u.id);
        addId(u.student_id);
        addId(u.studentId);
      }
    });

    return ids;
  }, [activeStudent, users]);

  // Tab State: 'kitaplar' | 'grafikler' | 'analiz'
  const [activeTab, setActiveTab] = useState('kitaplar');

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'in_progress' | 'completed' | 'urgent'
  const [sortBy, setSortBy] = useState('progress'); // 'progress' | 'success' | 'title'
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (statusFilter !== 'all') count++;
    if (subjectFilter !== 'all') count++;
    if (sortBy !== 'progress') count++;
    return count;
  }, [statusFilter, subjectFilter, sortBy]);

  const handleResetFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setSubjectFilter('all');
    setSortBy('progress');
  };
  const [gameModeView, setGameModeView] = useState('quest'); // 'quest' | 'list'
  const [selectedFocusBookId, setSelectedFocusBookId] = useState(null);
  const [focusModeOnly, setFocusModeOnly] = useState(() => {
    try {
      return localStorage.getItem('etest_books_focus_mode') === 'true';
    } catch {
      return false;
    }
  });

  const handleToggleFocusMode = () => {
    setFocusModeOnly(prev => {
      const next = !prev;
      try {
        localStorage.setItem('etest_books_focus_mode', String(next));
      } catch {}
      return next;
    });
  };

  // Chart View Options
  const [bookChartViewMode, setBookChartViewMode] = useState('books'); // 'books' | 'subjects'
  const [bookChartMetric, setBookChartMetric] = useState('grouped'); // 'grouped' | 'rate'

  // Modals
  const defaultOptionCount = (grade && String(grade).match(/^[5-8]/)) ? 4 : 5;
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isManualTestModalOpen, setIsManualTestModalOpen] = useState(false);
  const [newBook, setNewBook] = useState({
    title: '',
    publisher: '',
    optionCount: defaultOptionCount,
    subjects: [{ id: 'sub_1', name: '', testCount: 20, questionsPerTest: 20 }]
  });
  const [isSaving, setIsSaving] = useState(false);
  const [showClassifiedQuestions, setShowClassifiedQuestions] = useState(false);

  // Add Book action
  const handleSaveNewBook = async () => {
    if (!newBook.title || !newBook.publisher) return;
    setIsSaving(true);
    try {
      const bookSubjects = newBook.subjects
        .filter(s => s.name.trim() !== '' && s.testCount > 0)
        .map(s => ({ id: s.id, name: s.name }));
      if (bookSubjects.length === 0) bookSubjects.push({ id: 'genel', name: 'Genel' });

      const createdBook = await addTrackedBook({
        title: newBook.title,
        publisher: newBook.publisher,
        optionCount: newBook.optionCount || defaultOptionCount,
        subjects: bookSubjects
      });
      const testPromises = [];
      const testIds = [];

      newBook.subjects.forEach(subject => {
        if (subject.name.trim() === '' || subject.testCount <= 0) return;
        for (let i = 1; i <= subject.testCount; i++) {
          testPromises.push(
            addTrackedBookTest(createdBook.id, { subjectId: subject.id, name: `Test ${i}`, questionCount: subject.questionsPerTest, isOpenEnded: false })
              .then(test => testIds.push(test.id))
          );
        }
      });

      await Promise.all(testPromises);
      await addHomework({
        title: `${newBook.title} (Kendi Eklediğim)`,
        isBookAssignment: true,
        bookId: createdBook.id,
        targetType: 'student',
        targetIds: [studentId],
        tests: testIds
      });

      setIsAddModalOpen(false);
      setNewBook({ title: '', publisher: '', optionCount: defaultOptionCount, subjects: [{ id: 'sub_1', name: '', testCount: 20, questionsPerTest: 20 }] });
    } catch (e) {
      console.error('Failed to add book', e);
    } finally {
      setIsSaving(false);
    }
  };

  // 1. Book Assignments
  const bookAssignments = useMemo(() => {
    return homeworks.filter(hw => {
      if (isExamBook(hw)) return false;
      const raw = hw.raw_data || {};
      const isBookHw = hw.isBookAssignment || raw.isBookAssignment || hw.bookId || raw.bookId || hw.sourceType === 'trackedBook' || hw.title?.includes('(Tüm Kitap') || hw.title?.includes('(Kendi Eklediğim)');
      if (!isBookHw) return false;
      return isHomeworkForStudent(hw, activeStudent, curData?.grades);
    });
  }, [homeworks, activeStudent, curData?.grades]);

  // 2. Student Submissions
  const studentSubmissions = useMemo(() => {
    const seenSubKeys = new Set();
    const list = [];

    (submissions || []).forEach(s => {
      if (!s || isDeletedItem(s)) return;
      const sId = String(s.studentId || s.student_id || s.userId || s.user_id || '');
      const isMatchStudent = allStudentIds.has(sId) || (toUUID(sId) && allStudentIds.has(toUUID(sId)));
      if (!isMatchStudent || s.status === 'in_progress' || s.status === 'draft') return;
      if (s.isManual && (s.approvalStatus === 'pending' || s.approvalStatus === 'rejected' || s.isApproved === false || s.status === 'pending_approval' || s.status === 'rejected')) return;

      list.push(s);
      if (s.id) seenSubKeys.add(String(s.id));
      if (s.test_id) seenSubKeys.add(`test_${s.test_id}`);
      if (s.testId) seenSubKeys.add(`test_${s.testId}`);
      if (s.bookTestId) seenSubKeys.add(`test_${s.bookTestId}`);
    });

    (homeworks || []).forEach(hw => {
      const hwSubs = hw.submissions || hw.raw_data?.submissions || [];
      (hwSubs || []).forEach(sub => {
        if (!sub || isDeletedItem(sub)) return;
        const sId = String(sub.studentId || sub.student_id || sub.userId || sub.user_id || '');
        const isMatchStudent = allStudentIds.has(sId) || (toUUID(sId) && allStudentIds.has(toUUID(sId)));
        if (isMatchStudent && sub.status !== 'in_progress' && sub.status !== 'draft') {
          const subId = sub.id ? String(sub.id) : null;
          const subTId = sub.testId ? `test_${sub.testId}` : (sub.test_id ? `test_${sub.test_id}` : null);
          const subBtId = sub.bookTestId ? `test_${sub.bookTestId}` : null;

          const isAlreadyAdded = (subId && seenSubKeys.has(subId)) ||
                                 (subTId && seenSubKeys.has(subTId)) ||
                                 (subBtId && seenSubKeys.has(subBtId));
          if (!isAlreadyAdded) {
            list.push(sub);
            if (subId) seenSubKeys.add(subId);
            if (subTId) seenSubKeys.add(subTId);
            if (subBtId) seenSubKeys.add(subBtId);
          }
        }
      });
    });

    return list;
  }, [submissions, homeworks, allStudentIds]);

  // 3. Assigned Books and Multi-level Stats
  const assignedBooks = useMemo(() => {
    const bookMap = {};
    const getNormKey = (b) => `${String(b.title || '').trim().toLowerCase().replace(/\s+/g, ' ')}___${String(b.publisher || '').trim().toLowerCase().replace(/\s+/g, ' ')}`;
    const isStudentUser = currentUser?.role === 'student';

    // 1. If teacher/admin and not filtering by a specific student, show all standard books
    if (!isStudentUser && !selectedStudentId) {
      (books || []).filter(b => isStandardOrMixedBook(b)).forEach(b => {
        const normK = getNormKey(b);
        if (!bookMap[normK]) {
          bookMap[normK] = { ...b, assignedHomeworks: [] };
        }
      });
    }

    // 2. Attach assignments strictly from bookAssignments
    (bookAssignments || []).forEach(hw => {
      const raw = hw.raw_data || {};
      if (isExamBook(hw)) return;

      const targetBookId = String(hw.bookId || raw.bookId || '');
      let book = (books || []).find(b => {
        if (!isStandardOrMixedBook(b)) return false;
        const bId = String(b.id || '');
        return (targetBookId && (bId === targetBookId || toUUID(bId) === targetBookId || bId === toUUID(targetBookId) || (toUUID(bId) && toUUID(bId) === toUUID(targetBookId))));
      });

      if (!book && hw.title) {
        const cleanHwTitle = hw.title.replace(/\s*\(Tüm Kitap Görevi\)/gi, '').replace(/\s*\(Tüm Kitap\)/gi, '').replace(/\s*\(Kendi Eklediğim\)/gi, '').trim().toLowerCase();
        book = (books || []).find(b => {
          const bT = String(b.title).toLowerCase().trim();
          return isStandardOrMixedBook(b) && (cleanHwTitle.includes(bT) || bT.includes(cleanHwTitle));
        });
      }

      if (!book && Array.isArray(hw.tests) && hw.tests.length > 0) {
        const matchedBt = (bookTests || []).find(bt => hw.tests.includes(bt.id) || (toUUID(bt.id) && hw.tests.includes(toUUID(bt.id))));
        if (matchedBt) {
          const matchedBtBookId = String(matchedBt.bookId || matchedBt.book_id || '');
          book = (books || []).find(b => (String(b.id) === matchedBtBookId || (toUUID(b.id) && toUUID(b.id) === toUUID(matchedBtBookId))) && isStandardOrMixedBook(b));
        }
      }

      if (book) {
        const normK = getNormKey(book);
        if (!bookMap[normK]) {
          bookMap[normK] = { ...book, assignedHomeworks: [] };
        }
        bookMap[normK].assignedHomeworks.push(hw);
        if (hw.dueDate) {
          const dueDate = new Date(hw.dueDate);
          if (!bookMap[normK].targetDueDate || dueDate > bookMap[normK].targetDueDate) {
            bookMap[normK].targetDueDate = dueDate;
          }
        }
      }
    });

    // 3. Also include books created by the student or directly targeting this student
    (books || []).filter(b => isStandardOrMixedBook(b)).forEach(b => {
      const isOwner = (b.studentId && allStudentIds.has(String(b.studentId))) || (b.userId && allStudentIds.has(String(b.userId)));
      const isCreator = (b.createdBy && allStudentIds.has(String(b.createdBy)));
      const isDirectlyAssigned = (Array.isArray(b.assignedStudents) && b.assignedStudents.some(sid => allStudentIds.has(String(sid)))) ||
                                 (Array.isArray(b.targetIds) && b.targetIds.some(tid => allStudentIds.has(String(tid))));
      if (isOwner || isCreator || isDirectlyAssigned) {
        const normK = getNormKey(b);
        if (!bookMap[normK]) {
          bookMap[normK] = { ...b, assignedHomeworks: [] };
        }
      }
    });

    const normClean = (str) => String(str || '').toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '').trim();

    // Pre-index student submissions for O(1) lookup
    const solvedSubsMap = new Map();
    (studentSubmissions || []).forEach(s => {
      const compKey = getSubmissionCompositeKey(s);
      const score = Number(s.score || s.computedScore || (s.correct_count ?? s.correctCount ?? s.correct ?? 0));
      if (compKey) {
        const existing = solvedSubsMap.get(compKey);
        const exScore = Number(existing?.score || existing?.computedScore || (existing?.correct_count ?? existing?.correctCount ?? existing?.correct ?? 0));
        if (!existing || score >= exScore) {
          solvedSubsMap.set(compKey, s);
        }
      }

      const sBId = String(s.bookId || s.metadata?.bookId || '');
      const sTopicId = String(s.topicId || s.topic_id || s.metadata?.topicId || '').trim();
      const sTopicName = normClean(s.unitTopic || s.unit || s.unitName || s.topic || s.topicName || s.metadata?.unitTopic || s.metadata?.topicName || '');
      const sTopicNum = sTopicName.match(/(\d+)/)?.[1] || '';

      const matchIds = [
        s.testId, s.test_id, s.bookTestId, s.realTestId,
        s.metadata?.testId, s.metadata?.bookTestId, s.metadata?.realTestId
      ];
      if (Array.isArray(s.bookTestIds)) matchIds.push(...s.bookTestIds);
      matchIds.forEach(id => {
        if (!id) return;
        const strId = String(id);
        const cleanId = strId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        const u = toUUID(strId);
        
        // Direct ID lookup (unconditional O(1) match)
        if (!solvedSubsMap.has(strId)) solvedSubsMap.set(strId, s);
        if (cleanId && !solvedSubsMap.has(cleanId)) solvedSubsMap.set(cleanId, s);
        if (u && !solvedSubsMap.has(u)) solvedSubsMap.set(u, s);

        // Book & Topic scoped indexing
        if (sBId) {
          if (sTopicId) {
            solvedSubsMap.set(`${sBId}:::top_${sTopicId}:::${strId}`, s);
            solvedSubsMap.set(`${sBId}:::top_${sTopicId}:::${cleanId}`, s);
          }
          if (sTopicName) {
            solvedSubsMap.set(`${sBId}:::top_${sTopicName}:::${strId}`, s);
            solvedSubsMap.set(`${sBId}:::top_${sTopicName}:::${cleanId}`, s);
          }
          if (sTopicNum) {
            solvedSubsMap.set(`${sBId}:::u${sTopicNum}:::${strId}`, s);
            solvedSubsMap.set(`${sBId}:::u${sTopicNum}:::${cleanId}`, s);
          }
          // Always index by strId and cleanId and UUID
          solvedSubsMap.set(`${sBId}:::${strId}`, s);
          if (cleanId && cleanId !== strId) {
            solvedSubsMap.set(`${sBId}:::${cleanId}`, s);
          }
          if (u) {
            solvedSubsMap.set(`${sBId}:::${u}`, s);
          }

          const sBUuid = toUUID(sBId);
          if (sBUuid && sBUuid !== sBId) {
            solvedSubsMap.set(`${sBUuid}:::${strId}`, s);
            if (cleanId && cleanId !== strId) {
              solvedSubsMap.set(`${sBUuid}:::${cleanId}`, s);
            }
          }
        }
      });
    });

    // Pre-index bookTests by bookId for O(1) lookup
    const bookTestsByBookIdMap = new Map();
    (bookTests || []).forEach(bt => {
      const bId = String(bt.bookId || bt.book_id || '');
      if (bId) {
        if (!bookTestsByBookIdMap.has(bId)) bookTestsByBookIdMap.set(bId, []);
        bookTestsByBookIdMap.get(bId).push(bt);
        const u = toUUID(bId);
        if (u && u !== bId) {
          if (!bookTestsByBookIdMap.has(u)) bookTestsByBookIdMap.set(u, []);
          bookTestsByBookIdMap.get(u).push(bt);
        }
      }
    });

    // 4. Compute stats for each book with multi-level submission matching
    Object.values(bookMap).forEach(b => {
      const bId = String(b.id);
      const bUuid = String(toUUID(b.id) || '');

      const rawSubjects = (b.subjects && b.subjects.length > 0) ? b.subjects : (b.raw_data?.subjects || []);
      const subjects = rawSubjects.filter(s => s && s.name);

      // Deduplicate tests in book
      const deduplicatedMap = new Map();
      const testsForThisBook = bookTestsByBookIdMap.get(bId) || (bUuid ? bookTestsByBookIdMap.get(bUuid) : null) || [];
      testsForThisBook.forEach(t => {
        const nameKey = String(t.name || t.title || '').trim().toLowerCase();
        const topKey = String(t.topicId || t.topic_id || 'direct').trim().toLowerCase();
        const sId = String(t.subjectId || t.subject_id || 'direct').trim().toLowerCase();
        const key = `${sId}___${topKey}___${nameKey}`;
        if (!deduplicatedMap.has(key)) {
          deduplicatedMap.set(key, t);
        }
      });
      const testsInBook = Array.from(deduplicatedMap.values());
      const totalBookTests = testsInBook.length > 0 ? testsInBook.length : (b.total_tests || b.totalTests || 1);

      // Build quick lookup sets for tests and subjects in this book
      const bookTestIdsSet = new Set();
      testsInBook.forEach(t => {
        const idStr = String(t.id);
        const clean = idStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        bookTestIdsSet.add(idStr);
        bookTestIdsSet.add(clean);
        const u = toUUID(idStr);
        if (u) bookTestIdsSet.add(u);
      });
      const bookSubjectNamesSet = new Set(subjects.map(s => normClean(s.name)).filter(Boolean));

      // Pre-filter submissions for this book for massive speedup
      const bookSubs = (studentSubmissions || []).filter(s => {
        const sBId = String(s.bookId || s.metadata?.bookId || '');
        if (sBId) {
          return sBId === bId || (bUuid && toUUID(sBId) === bUuid);
        }
        // Submissions without explicit bookId
        const sTestId = String(s.testId || s.test_id || s.bookTestId || s.realTestId || s.metadata?.testId || '');
        const sClean = sTestId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        if (sTestId && (bookTestIdsSet.has(sTestId) || bookTestIdsSet.has(sClean))) return true;

        const sBookTitle = normClean(s.bookTitle || s.metadata?.bookTitle || '');
        if (sBookTitle && normClean(b.title).includes(sBookTitle)) return true;

        const sSubj = normClean(s.subject || s.subjectName || s.metadata?.subject || s.metadata?.subjectName || s.lesson || '');
        if (sSubj && bookSubjectNamesSet.has(sSubj)) return true;

        return false;
      });

      const matchedSubByTestId = new Map();
      const unmatchedSubs = new Set(bookSubs);

      const subjectsMap = new Map();
      const topicsMap = new Map();
      subjects.forEach(s => {
        subjectsMap.set(String(s.id), s);
        (s.topics || []).forEach(tp => {
          topicsMap.set(String(tp.id), tp);
        });
      });

      // Contextualize tests & try O(1) candidate lookup
      const contextualTestsInBook = testsInBook.map(t => {
        const tSubjId = String(t.subject_id || t.subjectId || '');
        const tTopId = String(t.topic_id || t.topicId || '');
        const parentSubj = tSubjId ? subjectsMap.get(tSubjId) : null;
        const parentTopic = tTopId ? (topicsMap.get(tTopId) || (parentSubj?.topics || []).find(tp => String(tp.id) === tTopId)) : null;

        const contextualTest = {
          ...t,
          subject: parentSubj?.name || t.subject || t.subjectName || '',
          subjectName: parentSubj?.name || t.subject || t.subjectName || '',
          unit: parentTopic?.name || t.unit || t.unitName || '',
          unitName: parentTopic?.name || t.unit || t.unitName || '',
          bookId: b.id,
          bookTitle: b.title
        };

        const tIdStr = String(t.id);
        const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        const tUuid = toUUID(tIdStr);
        const tCompKey = createCompositeTestKey(b.title, contextualTest.subject, contextualTest.unit, t.name || t.title);

        const bTopicId = String(tTopId || parentTopic?.id || '').trim();
        const bTopicName = normClean(contextualTest.unit || parentTopic?.name || '');
        const bTopicNum = bTopicName.match(/(\d+)/)?.[1] || '';

        const candidateSub = (tCompKey && solvedSubsMap.get(tCompKey)) ||
                             solvedSubsMap.get(`${bId}:::${tIdStr}`) ||
                             solvedSubsMap.get(`${bId}:::${tCleanId}`) ||
                             (tUuid ? solvedSubsMap.get(`${bId}:::${tUuid}`) : null) ||
                             (bUuid ? solvedSubsMap.get(`${bUuid}:::${tIdStr}`) : null) ||
                             (bUuid ? solvedSubsMap.get(`${bUuid}:::${tCleanId}`) : null) ||
                             solvedSubsMap.get(tIdStr) ||
                             solvedSubsMap.get(tCleanId) ||
                             (bTopicId && solvedSubsMap.get(`${bId}:::top_${bTopicId}:::${tIdStr}`)) ||
                             (bTopicId && solvedSubsMap.get(`${bId}:::top_${bTopicId}:::${tCleanId}`)) ||
                             (bTopicName && solvedSubsMap.get(`${bId}:::top_${bTopicName}:::${tIdStr}`)) ||
                             (bTopicName && solvedSubsMap.get(`${bId}:::top_${bTopicName}:::${tCleanId}`)) ||
                             (bTopicNum && solvedSubsMap.get(`${bId}:::u${bTopicNum}:::${tIdStr}`)) ||
                             (bTopicNum && solvedSubsMap.get(`${bId}:::u${bTopicNum}:::${tCleanId}`));

        if (candidateSub && isSubmissionMatchingBookTest(candidateSub, contextualTest, testsInBook, books)) {
          matchedSubByTestId.set(t.id, candidateSub);
          unmatchedSubs.delete(candidateSub);
        }

        return contextualTest;
      });

      // Quick fallback ONLY for the few remaining unmatched submissions (runs at most once per unmatched sub, not per test!)
      if (unmatchedSubs.size > 0) {
        for (const sub of Array.from(unmatchedSubs)) {
          const matchedTest = contextualTestsInBook.find(t => !matchedSubByTestId.has(t.id) && isSubmissionMatchingBookTest(sub, t, testsInBook, books));
          if (matchedTest) {
            matchedSubByTestId.set(matchedTest.id, sub);
            unmatchedSubs.delete(sub);
          }
        }
      }

      let totalCorrect = 0;
      let totalWrong = 0;
      let totalBlank = 0;
      let totalSolvedTests = 0;
      let nextIncompleteTest = null;
      const incompleteTests = [];

      contextualTestsInBook.forEach(contextualTest => {
        const bestSub = matchedSubByTestId.get(contextualTest.id) || null;

        if (bestSub) {
          totalSolvedTests++;
          totalCorrect += Number(bestSub.correct_count ?? bestSub.correctCount ?? bestSub.correct ?? 0);
          totalWrong += Number(bestSub.wrong_count ?? bestSub.wrongCount ?? bestSub.wrong ?? 0);
          totalBlank += Number(bestSub.empty_count ?? bestSub.blankCount ?? bestSub.blank ?? 0);
        } else {
          incompleteTests.push(contextualTest);
          if (!nextIncompleteTest) {
            nextIncompleteTest = contextualTest;
          }
        }
      });

      b.nextIncompleteTest = nextIncompleteTest;
      b.incompleteTests = incompleteTests;

      if (b.targetDueDate) {
        const diff = b.targetDueDate.getTime() - new Date().getTime();
        b.remainingDays = Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
      }

      b.totalAssignedTests = totalBookTests;
      b.totalBookTests = totalBookTests;
      b.totalSolvedTests = totalSolvedTests;
      b.totalCorrect = totalCorrect;
      b.totalWrong = totalWrong;
      b.totalBlank = totalBlank;

      const totalQuestions = totalCorrect + totalWrong + totalBlank;
      b.successRate = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;
      b.progressPct = totalBookTests > 0 ? Math.min(100, Math.round((totalSolvedTests / totalBookTests) * 100)) : 0;
    });

    return Object.values(bookMap);
  }, [bookAssignments, books, studentSubmissions, bookTests, homeworks, allStudentIds, currentUser?.role, selectedStudentId]);

  // Overall statistics
  const overallStats = useMemo(() => {
    let totalD = 0, totalY = 0, totalB = 0, totalAssigned = 0, totalSolved = 0;
    assignedBooks.forEach(b => {
      totalD += b.totalCorrect || 0;
      totalY += b.totalWrong || 0;
      totalB += b.totalBlank || 0;
      totalAssigned += b.totalAssignedTests || 0;
      totalSolved += b.totalSolvedTests || 0;
    });
    const totalQ = totalD + totalY + totalB;
    const completedBooks = assignedBooks.filter(b => b.progressPct >= 100).length;
    const inProgressBooks = assignedBooks.filter(b => b.progressPct < 100).length;
    const urgentBooks = assignedBooks.filter(b => b.remainingDays !== undefined && b.remainingDays <= 5 && b.progressPct < 100).length;

    // Gamification XP (Solved test: +25 XP, Completed book: +100 XP)
    const totalXp = (totalSolved * 25) + (completedBooks * 100);

    return {
      totalD, totalY, totalB, totalQ,
      successRate: totalQ > 0 ? Math.round((totalD / totalQ) * 100) : 0,
      progressRate: totalAssigned > 0 ? Math.round((totalSolved / totalAssigned) * 100) : 0,
      totalAssigned, totalSolved,
      totalBooks: assignedBooks.length,
      completedBooks,
      inProgressBooks,
      urgentBooks,
      totalXp
    };
  }, [assignedBooks]);

  // Gamified Hero Active Book (The primary quest for the student)
  const heroBook = useMemo(() => {
    if (!assignedBooks || assignedBooks.length === 0) return null;
    const urgent = assignedBooks.find(b => b.progressPct < 100 && b.remainingDays !== undefined && b.remainingDays <= 3);
    if (urgent) return urgent;
    const inProgress = assignedBooks
      .filter(b => b.progressPct > 0 && b.progressPct < 100)
      .sort((a, b) => (b.progressPct || 0) - (a.progressPct || 0))[0];
    if (inProgress) return inProgress;
    const unstarted = assignedBooks.find(b => b.progressPct < 100);
    if (unstarted) return unstarted;
    return assignedBooks[0];
  }, [assignedBooks]);

  // Active book for Focus Mode (custom selection or highest priority hero)
  const activeFocusBook = useMemo(() => {
    if (!assignedBooks || assignedBooks.length === 0) return null;
    if (selectedFocusBookId) {
      const found = assignedBooks.find(b => String(b.id) === String(selectedFocusBookId));
      if (found) return found;
    }
    return heroBook || assignedBooks[0];
  }, [assignedBooks, selectedFocusBookId, heroBook]);

  // Distinct subjects for gaming category filters
  const availableSubjects = useMemo(() => {
    const set = new Set();
    assignedBooks.forEach(b => {
      (b.subjects || []).forEach(s => {
        const name = s?.name || s;
        if (name && typeof name === 'string' && name.trim() !== '' && name.toLowerCase() !== 'genel') {
          set.add(name.trim());
        }
      });
    });
    return Array.from(set);
  }, [assignedBooks]);

  // Filter + Sort Books
  const displayedBooks = useMemo(() => {
    let list = assignedBooks.filter(b => {
      const matchSearch = String(b.title || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        String(b.publisher || '').toLowerCase().includes(searchQuery.toLowerCase());
      if (!matchSearch) return false;

      if (subjectFilter !== 'all') {
        const hasSubj = (b.subjects || []).some(s => {
          const n = (s?.name || s || '').toLowerCase();
          return n.includes(subjectFilter.toLowerCase());
        });
        if (!hasSubj) return false;
      }

      if (statusFilter === 'in_progress') return b.progressPct < 100;
      if (statusFilter === 'completed') return b.progressPct >= 100;
      if (statusFilter === 'urgent') return b.remainingDays !== undefined && b.remainingDays <= 5 && b.progressPct < 100;

      return true;
    });

    if (sortBy === 'progress') list = [...list].sort((a, b) => b.progressPct - a.progressPct);
    else if (sortBy === 'success') list = [...list].sort((a, b) => b.successRate - a.successRate);
    else if (sortBy === 'title') list = [...list].sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
    return list;
  }, [assignedBooks, searchQuery, statusFilter, subjectFilter, sortBy]);

  // Bar Chart Data (Books)
  const chartData = useMemo(() => {
    if (activeTab !== 'grafikler') return [];
    return assignedBooks.map(b => {
      const d = b.totalCorrect || 0;
      const y = b.totalWrong || 0;
      const bl = b.totalBlank || 0;
      const totalQ = d + y + bl;
      const rate = b.successRate || (totalQ > 0 ? Math.round((d / totalQ) * 100) : 0);

      return {
        id: b.id,
        name: b.title?.length > 18 ? b.title.slice(0, 16) + '…' : b.title,
        fullName: b.title,
        Doğru: d,
        Yanlış: y,
        Boş: bl,
        rate: rate,
        totalQ: totalQ,
        progress: b.progressPct || 0,
        solvedTests: b.totalSolvedTests || 0,
        totalAssignedTests: b.totalAssignedTests || 0
      };
    });
  }, [assignedBooks, activeTab]);

  // Subject Chart Data (Subjects)
  const subjectChartData = useMemo(() => {
    if (activeTab !== 'grafikler') return [];
    const subMap = {};

    // Pre-index studentSubmissions by test id for O(1) matching instead of O(N*M)
    const subsByTestId = new Map();
    (studentSubmissions || []).forEach(s => {
      const matchFields = [
        String(s.testId || ''),
        String(s.realTestId || ''),
        String(s.bookTestId || ''),
        String(s.metadata?.realTestId || ''),
        String(s.metadata?.bookTestId || ''),
        String(s.metadata?.realId || '')
      ];
      if (s.bookTestIds && Array.isArray(s.bookTestIds)) {
        matchFields.push(...s.bookTestIds.map(String));
      }
      matchFields.filter(Boolean).forEach(f => {
        if (!subsByTestId.has(f)) subsByTestId.set(f, []);
        subsByTestId.get(f).push(s);
        const cl = f.replace(/^bt_/, '').replace(/^q_/, '');
        if (cl !== f) {
          if (!subsByTestId.has(cl)) subsByTestId.set(cl, []);
          subsByTestId.get(cl).push(s);
        }
        const u = toUUID(f);
        if (u) {
          if (!subsByTestId.has(u)) subsByTestId.set(u, []);
          subsByTestId.get(u).push(s);
        }
      });
    });

    // Pre-index homework submissions as well
    (homeworks || []).forEach(hw => {
      (hw.submissions || []).forEach(s => {
        const sid = String(s.studentId || s.student_id || s.userId || s.user_id || '');
        const isMatchStudent = allStudentIds.has(sid) || (toUUID(sid) && allStudentIds.has(toUUID(sid)));
        if (!isMatchStudent || s.status === 'in_progress' || s.status === 'draft') return;
        const subTId = String(s.testId || s.bookTestId || s.realTestId || '');
        if (!subTId) return;
        if (!subsByTestId.has(subTId)) subsByTestId.set(subTId, []);
        subsByTestId.get(subTId).push(s);
        const cl = subTId.replace(/^bt_/, '').replace(/^q_/, '');
        if (cl !== subTId) {
          if (!subsByTestId.has(cl)) subsByTestId.set(cl, []);
          subsByTestId.get(cl).push(s);
        }
        const u = toUUID(subTId);
        if (u) {
          if (!subsByTestId.has(u)) subsByTestId.set(u, []);
          subsByTestId.get(u).push(s);
        }
      });
    });

    assignedBooks.forEach(b => {
      if (b.subjects && Array.isArray(b.subjects)) {
        b.subjects.forEach(s => {
          const sName = typeof s === 'string' ? s : s?.name;
          if (sName && sName.trim() !== '' && !subMap[sName]) {
            subMap[sName] = {
              id: `sub_${sName}`,
              name: sName,
              fullName: sName,
              Doğru: 0,
              Yanlış: 0,
              Boş: 0,
              totalQ: 0,
              rate: 0,
              totalSolvedTests: 0,
              totalAssignedTests: Number(s.testCount) || 0
            };
          }
        });
      }

      const testsInBook = (bookTests || []).filter(bt => String(bt.bookId) === String(b.id));

      testsInBook.forEach(t => {
        const tIdStr = String(t.id);
        const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '');
        const tUuidStr = String(toUUID(t.id) || '');

        const subObj = (b.subjects || []).find(s => String(s.id) === String(t.subjectId) || String(s.name) === String(t.subjectName)) || { name: t.name || 'Genel' };
        let subjectName = subObj.name || t.name || 'Genel';
        if (/^test\s*\d+/i.test(subjectName) && b.subjects && b.subjects.length > 0) {
          subjectName = b.subjects[0]?.name || subjectName;
        }

        if (!subMap[subjectName]) {
          subMap[subjectName] = {
            id: `sub_${subjectName}`,
            name: subjectName,
            fullName: subjectName,
            Doğru: 0,
            Yanlış: 0,
            Boş: 0,
            totalQ: 0,
            rate: 0,
            totalSolvedTests: 0,
            totalAssignedTests: 0
          };
        }

        subMap[subjectName].totalAssignedTests++;

        const solvedSubs = subsByTestId.get(tIdStr) || subsByTestId.get(tCleanId) || (tUuidStr ? subsByTestId.get(tUuidStr) : null) || [];

        if (solvedSubs.length > 0) {
          subMap[subjectName].totalSolvedTests++;
          const bestSub = solvedSubs.reduce((prev, curr) => ((curr.score || 0) > (prev.score || 0) ? curr : prev), solvedSubs[0]);

          if (bestSub) {
            subMap[subjectName].Doğru += Number(bestSub.correctCount ?? bestSub.correct_count ?? bestSub.correct ?? 0);
            subMap[subjectName].Yanlış += Number(bestSub.wrongCount ?? bestSub.wrong_count ?? bestSub.wrong ?? 0);
            subMap[subjectName].Boş += Number(bestSub.emptyCount ?? bestSub.blankCount ?? bestSub.blank ?? 0);
          }
        }
      });
    });

    return Object.values(subMap).map(item => {
      const totalQ = item.Doğru + item.Yanlış + item.Boş;
      const rate = totalQ > 0 ? Math.round((item.Doğru / totalQ) * 100) : 0;
      const progress = item.totalAssignedTests > 0 ? Math.round((item.totalSolvedTests / item.totalAssignedTests) * 100) : 0;
      return {
        ...item,
        totalQ,
        rate,
        progress
      };
    }).sort((a, b) => b.totalQ - a.totalQ);
  }, [assignedBooks, bookTests, studentSubmissions, homeworks, allStudentIds, activeTab]);

  const activeChartData = bookChartViewMode === 'books' ? chartData : subjectChartData;

  // Mistake Diagnostic Analysis
  const bookMistakeStats = useMemo(() => {
    const reasonDefs = {
      '⚡ İşlem Hatası': { key: '⚡ İşlem Hatası', color: '#d97706', bg: '#fffbeb', border: '#fde68a', count: 0 },
      '⚠️ Dikkat Kaybı': { key: '⚠️ Dikkat Kaybı', color: '#e11d48', bg: '#fff1f2', border: '#fecdd3', count: 0 },
      '📖 Formül / Bilgi': { key: '📖 Formül / Bilgi', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd', count: 0 },
      '🧠 Konu Eksiği': { key: '🧠 Konu Eksiği', color: '#7c3aed', bg: '#faf5ff', border: '#e9d5ff', count: 0 },
      '⏱️ Zaman Yetmedi': { key: '⏱️ Zaman Yetmedi', color: '#db2777', bg: '#fdf2f8', border: '#fbcfe8', count: 0 }
    };

    if (activeTab !== 'analiz') {
      return {
        reasonDefs,
        totalWrongAndBlank: 0,
        totalClassified: 0,
        unclassifiedCount: 0,
        topReason: null,
        recommendation: '',
        questionsList: []
      };
    }

    let totalWrongAndBlank = (overallStats.totalY || 0) + (overallStats.totalB || 0);
    const questionsList = [];
    const countedKeys = new Set();

    // 1. Scan LocalStorage for mistake reasons
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k || (!k.startsWith('mistake_reasons_') && !k.startsWith('book_mistake_reasons_'))) continue;
        const valStr = localStorage.getItem(k);
        if (!valStr) continue;
        try {
          const parsed = JSON.parse(valStr);
          if (parsed && typeof parsed === 'object') {
            Object.entries(parsed).forEach(([subKey, reason]) => {
              if (!reason || typeof reason !== 'string') return;
              const dedupeKey = `${k}_${subKey}`;
              if (countedKeys.has(dedupeKey)) return;
              countedKeys.add(dedupeKey);

              const matchedKey = Object.keys(reasonDefs).find(rk =>
                reason.includes(rk) || rk.includes(reason) ||
                (reason.includes('İşlem') && rk.includes('İşlem')) ||
                (reason.includes('Dikkat') && rk.includes('Dikkat')) ||
                (reason.includes('Formül') && rk.includes('Formül')) ||
                (reason.includes('Konu') && rk.includes('Konu')) ||
                (reason.includes('Zaman') && rk.includes('Zaman'))
              );
              if (matchedKey) {
                reasonDefs[matchedKey].count++;
                questionsList.push({
                  id: dedupeKey,
                  bookTitle: 'Kitap Testi',
                  subject: subKey.includes('_') ? subKey.split('_')[0] : 'Soru',
                  qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
                  reason: matchedKey,
                  def: reasonDefs[matchedKey]
                });
              }
            });
          }
        } catch {}
      }
    } catch {}

    // 2. Scan Submissions in EvaluationContext
    (submissions || []).forEach(sub => {
      const sid = String(sub.studentId || sub.student_id || sub.userId || sub.user_id || '');
      const isMatch = allStudentIds.has(sid) || (toUUID(sid) && allStudentIds.has(toUUID(sid)));
      if (!isMatch || sub.status === 'in_progress' || sub.status === 'draft') return;
      if (!sub.mistakeReasons || typeof sub.mistakeReasons !== 'object') return;

      Object.entries(sub.mistakeReasons).forEach(([subKey, reason]) => {
        if (!reason || typeof reason !== 'string') return;
        const dedupeKey = `sub_${sub.id || sub.testId}_${subKey}`;
        if (countedKeys.has(dedupeKey)) return;
        countedKeys.add(dedupeKey);

        const matchedKey = Object.keys(reasonDefs).find(rk =>
          reason.includes(rk) || rk.includes(reason) ||
          (reason.includes('İşlem') && rk.includes('İşlem')) ||
          (reason.includes('Dikkat') && rk.includes('Dikkat')) ||
          (reason.includes('Formül') && rk.includes('Formül')) ||
          (reason.includes('Konu') && rk.includes('Konu')) ||
          (reason.includes('Zaman') && rk.includes('Zaman'))
        );
        if (matchedKey) {
          reasonDefs[matchedKey].count++;
          questionsList.push({
            id: dedupeKey,
            bookTitle: sub.testTitle || sub.bookTitle || 'Kitap Testi',
            subject: subKey.includes('_') ? subKey.split('_')[0] : (sub.testTitle || 'Soru'),
            qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
            reason: matchedKey,
            def: reasonDefs[matchedKey]
          });
        }
      });
    });

    // 3. Scan Homeworks in HomeworkContext
    (homeworks || []).forEach(hw => {
      (hw.submissions || []).forEach(hs => {
        const sid = String(hs.studentId || hs.student_id || hs.userId || hs.user_id || '');
        const isMatch = allStudentIds.has(sid) || (toUUID(sid) && allStudentIds.has(toUUID(sid)));
        if (!isMatch) return;
        if (!hs.mistakeReasons || typeof hs.mistakeReasons !== 'object') return;

        Object.entries(hs.mistakeReasons).forEach(([subKey, reason]) => {
          if (!reason || typeof reason !== 'string') return;
          const dedupeKey = `hw_${hw.id}_${subKey}`;
          if (countedKeys.has(dedupeKey)) return;
          countedKeys.add(dedupeKey);

          const matchedKey = Object.keys(reasonDefs).find(rk =>
            reason.includes(rk) || rk.includes(reason) ||
            (reason.includes('İşlem') && rk.includes('İşlem')) ||
            (reason.includes('Dikkat') && rk.includes('Dikkat')) ||
            (reason.includes('Formül') && rk.includes('Formül')) ||
            (reason.includes('Konu') && rk.includes('Konu')) ||
            (reason.includes('Zaman') && rk.includes('Zaman'))
          );
          if (matchedKey) {
            reasonDefs[matchedKey].count++;
            questionsList.push({
              id: dedupeKey,
              bookTitle: hw.title || 'Ödev / Test',
              subject: subKey.includes('_') ? subKey.split('_')[0] : (hw.subject || 'Soru'),
              qNo: subKey.includes('_') ? subKey.split('_')[1] : subKey,
              reason: matchedKey,
              def: reasonDefs[matchedKey]
            });
          }
        });
      });
    });

    const totalClassified = Object.values(reasonDefs).reduce((acc, r) => acc + r.count, 0);
    const unclassifiedCount = Math.max(0, totalWrongAndBlank - totalClassified);
    const sortedReasons = Object.values(reasonDefs).sort((a, b) => b.count - a.count);
    const topReason = sortedReasons[0]?.count > 0 ? sortedReasons[0] : null;

    return {
      reasonDefs,
      totalWrongAndBlank,
      totalClassified,
      unclassifiedCount,
      topReason,
      sortedReasons,
      questionsList
    };
  }, [activeTab, submissions, overallStats.totalY, overallStats.totalB, homeworks, allStudentIds]);

  if (!currentUser) return null;

  const isSimpleBooksMode = (() => {
    const prof = getCoachingProfileForStudent ? getCoachingProfileForStudent(studentId) : null;
    const allowedByProfile = prof ? prof.simpleKidsMode !== false : true;
    return allowedByProfile && !showDetailedBooks;
  })();

  if (isSimpleBooksMode) {
    return (
      <SimpleStudentBooksView
        assignedBooks={assignedBooks}
        studentId={studentId}
        isDark={isDark}
        isMobile={isMobile}
        onSwitchToDetailed={() => setShowDetailedBooks(true)}
      />
    );
  }

  return (
    <div
      className="student-dashboard-page"
      style={{
        minHeight: '100vh',
        backgroundColor: 'var(--color-bg)',
        backgroundImage: isDark
          ? 'radial-gradient(ellipse at 15% 15%, rgba(99, 102, 241, 0.15) 0%, transparent 45%), radial-gradient(ellipse at 85% 25%, rgba(6, 182, 212, 0.12) 0%, transparent 45%), var(--color-bg)'
          : 'radial-gradient(ellipse at 15% 15%, rgba(99, 102, 241, 0.08) 0%, transparent 45%), radial-gradient(ellipse at 85% 25%, rgba(6, 182, 212, 0.06) 0%, transparent 45%), var(--color-bg)',
        color: 'var(--color-text)',
        padding: isMobile ? '0.75rem 0.65rem calc(85px + env(safe-area-inset-bottom, 0px))' : '1.25rem 1.25rem 100px',
        boxSizing: 'border-box'
      }}
    >
      <style>{`
        @keyframes fadeInSlide {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .books-anim-in {
          animation: fadeInSlide 0.22s ease-out both;
        }
        .tab-btn-pill {
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .tab-btn-pill:hover {
          transform: translateY(-1px);
        }
        .book-quest-card {
          transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1), box-shadow 0.2s;
        }
        .book-quest-card:hover {
          transform: translateY(-4px);
        }
        .filter-chip-pill {
          transition: all 0.18s ease;
        }
        .filter-chip-pill:hover {
          transform: translateY(-1px);
        }
        .sbp-stats-grid {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          width: 100%;
        }
        .sbp-stat-item {
          border-right: 1px solid rgba(255, 255, 255, 0.18);
          padding: 1rem 0.75rem;
          text-align: center;
          box-sizing: border-box;
          transition: background 0.2s ease;
        }
        .sbp-stat-item:last-child {
          border-right: none;
        }
        @media (max-width: 640px) {
          .sbp-stats-grid {
            grid-template-columns: repeat(6, 1fr);
          }
          .sbp-stat-kitap {
            grid-column: span 2;
            grid-row: 1;
            border-right: 1px solid rgba(255, 255, 255, 0.18);
            padding: 0.75rem 0.35rem;
          }
          .sbp-stat-test {
            grid-column: span 2;
            grid-row: 1;
            border-right: 1px solid rgba(255, 255, 255, 0.18);
            padding: 0.75rem 0.35rem;
          }
          .sbp-stat-dogru {
            grid-column: span 2;
            grid-row: 1;
            border-right: none;
            padding: 0.75rem 0.35rem;
          }
          .sbp-stat-yanlis {
            grid-column: span 3;
            grid-row: 2;
            border-top: 1px solid rgba(255, 255, 255, 0.18);
            border-right: 1px solid rgba(255, 255, 255, 0.18);
            padding: 0.75rem 0.5rem;
          }
          .sbp-stat-basari {
            grid-column: span 3;
            grid-row: 2;
            border-top: 1px solid rgba(255, 255, 255, 0.18);
            border-right: none;
            padding: 0.75rem 0.5rem;
          }
        }
      `}</style>

      <div style={{ width: '100%', maxWidth: 1200, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>

        {/* ── TEACHER / ADMIN STUDENT SELECTOR (IF APPLICABLE) ── */}
        {currentUser?.role !== 'student' && studentMembers.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            marginBottom: '0.2rem'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--color-surface)',
              border: '1.5px solid var(--color-border)',
              borderRadius: 12,
              padding: isMobile ? '0.35rem 0.65rem' : '0.4rem 0.85rem',
              boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
            }}>
              <User size={15} style={{ color: '#6366f1', flexShrink: 0 }} />
              <label style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--color-text-muted)' }}>Öğrenci Seçimi:</label>
              <select
                value={activeStudent?.id || ''}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--color-text)',
                  fontWeight: 800,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  outline: 'none'
                }}
              >
                {studentMembers.map(st => (
                  <option key={st.id} value={st.id} style={{ background: 'var(--color-surface)', color: 'var(--color-text)' }}>
                    {st.name} ({st.className || st.grade || 'Öğrenci'})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {focusModeOnly ? (
          <div className="books-anim-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            {/* Focus Notice Banner */}
            <div style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(6, 182, 212, 0.15))'
                : 'linear-gradient(135deg, #ecfdf5, #eff6ff)',
              border: '1.5px solid rgba(16, 185, 129, 0.4)',
              borderRadius: 20,
              padding: isMobile ? '0.9rem 1rem' : '1.1rem 1.4rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.85rem',
              boxShadow: '0 4px 18px rgba(16, 185, 129, 0.15)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{
                  width: 42,
                  height: 42,
                  borderRadius: 14,
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  boxShadow: '0 3px 10px rgba(16, 185, 129, 0.4)'
                }}>
                  <Target size={22} />
                </div>
                <div>
                  <div style={{ fontWeight: 900, fontSize: isMobile ? '0.92rem' : '1.05rem', color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span>🎯 Sade Odak Modu Etkin</span>
                    <span style={{ fontSize: '0.65rem', background: '#10b981', color: '#ffffff', padding: '2px 7px', borderRadius: 99, fontWeight: 900 }}>AKTİF</span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--color-text-muted)', fontWeight: 600, marginTop: 2 }}>
                    Dikkat dağıtıcı tüm grafikler ve listeler gizlendi. Sadece bu kitaptaki testlerini sırayla çöz!
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setShowDetailedBooks(false)}
                  className="game-btn-3d"
                  style={{
                    background: 'linear-gradient(135deg, #4f46e5, #6366f1)',
                    border: 'none',
                    borderRadius: 10,
                    padding: '0.45rem 0.85rem',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    color: '#ffffff',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <Sparkles size={14} /> Sade Görünüm
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/student')}
                  className="game-btn-3d"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
                    border: '1px solid var(--color-border)',
                    borderRadius: 10,
                    padding: '0.45rem 0.85rem',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    color: 'var(--color-text)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <ArrowLeft size={14} />
                  <span>Öğrenci Paneli</span>
                </button>

                <button
                  onClick={() => setIsManualTestModalOpen(true)}
                  className="game-btn-3d"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
                    border: '1px solid var(--color-border)',
                    borderRadius: 10,
                    padding: '0.45rem 0.85rem',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    color: 'var(--color-text)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                >
                  <Edit3 size={14} />
                  <span>Manuel Test Gir</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleFocusMode}
                  className="game-btn-3d"
                  style={{
                    background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 10,
                    padding: '0.45rem 0.95rem',
                    fontSize: '0.78rem',
                    fontWeight: 900,
                    cursor: 'pointer',
                    boxShadow: '0 2px 8px rgba(239, 68, 68, 0.35)'
                  }}
                >
                  Odak Modundan Çık
                </button>
              </div>
            </div>

            {/* Book Switcher Pills */}
            {assignedBooks.length > 1 && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                overflowX: 'auto',
                paddingBottom: 4,
                scrollbarWidth: 'none'
              }}>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                  Kitap Seç:
                </span>
                {assignedBooks.map(b => {
                  const isSelected = activeFocusBook && String(b.id) === String(activeFocusBook.id);
                  const r = getBookRank(b.progressPct);
                  return (
                    <button
                      key={b.id}
                      onClick={() => setSelectedFocusBookId(b.id)}
                      className="tab-btn-pill"
                      style={{
                        background: isSelected
                          ? 'linear-gradient(135deg, #0284c7, #2563eb)'
                          : (isDark ? 'rgba(255,255,255,0.06)' : 'var(--color-surface)'),
                        border: isSelected ? '1px solid #38bdf8' : '1px solid var(--color-border)',
                        borderRadius: 12,
                        padding: '0.45rem 0.85rem',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        cursor: 'pointer',
                        color: isSelected ? '#ffffff' : 'var(--color-text)',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        whiteSpace: 'nowrap',
                        boxShadow: isSelected ? '0 3px 10px rgba(37,99,235,0.35)' : 'none'
                      }}
                    >
                      <span>{r.label.split(' ')[0]}</span>
                      <span>{b.title}</span>
                      <span style={{
                        background: isSelected ? 'rgba(255,255,255,0.2)' : 'var(--color-surface-hover)',
                        padding: '1px 6px',
                        borderRadius: 99,
                        fontSize: '0.68rem',
                        fontWeight: 900
                      }}>
                        %{b.progressPct || 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Focused Book Stage Arena */}
            {activeFocusBook ? (() => {
              const b = activeFocusBook;
              const rank = getBookRank(b.progressPct);
              const isCompleted = b.progressPct >= 100;

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
                  {/* Main Focus Card */}
                  <div
                    className="game-card-elevated"
                    style={{
                      background: 'var(--color-surface, #ffffff)',
                      border: '2px solid rgba(99, 102, 241, 0.4)',
                      borderRadius: 24,
                      padding: isMobile ? '1.25rem 1rem' : '1.75rem 2rem',
                      boxShadow: isDark ? '0 12px 36px rgba(0,0,0,0.45)' : '0 10px 30px rgba(99, 102, 241, 0.1)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '1.25rem'
                    }}
                  >
                    {/* Top row: Rank Badge + Deadline */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{
                          background: rank.badgeBg,
                          color: rank.color,
                          border: `1.5px solid ${rank.borderColor}`,
                          padding: '4px 12px',
                          borderRadius: 99,
                          fontSize: '0.76rem',
                          fontWeight: 900,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5
                        }}>
                          {rank.label} • Seviye {rank.level}
                        </span>

                        <span className="game-badge-xp" style={{ fontSize: '0.72rem', padding: '3px 9px' }}>
                          +{b.totalSolvedTests * 25} XP
                        </span>
                      </div>

                      {b.remainingDays !== undefined && !isCompleted && (
                        <span style={{
                          background: b.remainingDays <= 3 ? 'rgba(239, 68, 68, 0.12)' : 'rgba(245, 158, 11, 0.12)',
                          color: b.remainingDays <= 3 ? '#ef4444' : '#f59e0b',
                          border: `1px solid ${b.remainingDays <= 3 ? 'rgba(239, 68, 68, 0.3)' : 'rgba(245, 158, 11, 0.3)'}`,
                          padding: '3px 10px',
                          borderRadius: 99,
                          fontSize: '0.72rem',
                          fontWeight: 900,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5
                        }}>
                          <Clock size={13} /> {b.remainingDays} Gün Kaldı
                        </span>
                      )}
                    </div>

                    {/* Book Details + Big Progress Ring */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexDirection: isMobile ? 'column' : 'row',
                      gap: '1.25rem'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0, width: isMobile ? '100%' : 'auto' }}>
                        <div style={{
                          width: isMobile ? 62 : 76,
                          height: isMobile ? 86 : 105,
                          borderRadius: 16,
                          background: 'linear-gradient(135deg, #4f46e5, #06b6d4)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxShadow: '0 8px 24px rgba(79, 70, 229, 0.4)',
                          flexShrink: 0
                        }}>
                          <BookMarked size={isMobile ? 30 : 38} color="#ffffff" />
                        </div>

                        <div style={{ minWidth: 0 }}>
                          <h2 style={{
                            margin: '0 0 4px',
                            fontSize: isMobile ? '1.15rem' : '1.45rem',
                            fontWeight: 900,
                            color: 'var(--color-text)',
                            fontFamily: "'Outfit', sans-serif",
                            lineHeight: 1.2
                          }}>
                            {b.title}
                          </h2>
                          <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                            {b.publisher || 'Kaynak Kitap'} • {b.totalSolvedTests} / {b.totalAssignedTests} test çözüldü
                          </div>

                          <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                            {(b.subjects || []).map((s, i) => (
                              <span
                                key={i}
                                style={{
                                  background: 'var(--color-surface-hover)',
                                  color: 'var(--color-text)',
                                  border: '1px solid var(--color-border)',
                                  borderRadius: 8,
                                  padding: '3px 9px',
                                  fontSize: '0.72rem',
                                  fontWeight: 800
                                }}
                              >
                                {s?.name || s}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Progress Ring & Stats */}
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 16,
                        justifyContent: isMobile ? 'space-between' : 'flex-end',
                        width: isMobile ? '100%' : 'auto',
                        borderTop: isMobile ? '1px solid var(--color-border)' : 'none',
                        paddingTop: isMobile ? '1rem' : 0
                      }}>
                        <div style={{ textAlign: isMobile ? 'left' : 'right' }}>
                          <div style={{ fontSize: '0.7rem', fontWeight: 900, color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>
                            Genel İlerleme
                          </div>
                          <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#6366f1', lineHeight: 1.1 }}>
                            %{b.progressPct || 0}
                          </div>
                          <div style={{ fontSize: '0.76rem', color: '#10b981', fontWeight: 800, marginTop: 2 }}>
                            %{b.successRate} Başarı
                          </div>
                        </div>

                        <div style={{ position: 'relative', width: 64, height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <CircularProgress pct={b.progressPct || 0} size={64} stroke={6} color="#6366f1" />
                          <div style={{ position: 'absolute', fontSize: '0.82rem', fontWeight: 900, color: 'var(--color-text)' }}>
                            %{b.progressPct || 0}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 4 Mini KPI Stats */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                      {[
                        { label: 'Doğru', value: b.totalCorrect, color: '#10b981', bg: isDark ? 'rgba(16, 185, 129, 0.14)' : '#f0fdf4', border: isDark ? 'rgba(16, 185, 129, 0.3)' : '#bbf7d0' },
                        { label: 'Yanlış', value: b.totalWrong, color: '#ef4444', bg: isDark ? 'rgba(239, 68, 68, 0.14)' : '#fef2f2', border: isDark ? 'rgba(239, 68, 68, 0.3)' : '#fecaca' },
                        { label: 'Boş', value: b.totalBlank, color: 'var(--color-text-muted)', bg: isDark ? 'rgba(148, 163, 184, 0.12)' : '#f8fafc', border: isDark ? 'rgba(148, 163, 184, 0.25)' : '#e2e8f0' },
                        { label: 'Başarı', value: `%${b.successRate}`, color: '#2563eb', bg: isDark ? 'rgba(37, 99, 235, 0.14)' : '#eff6ff', border: isDark ? 'rgba(37, 99, 235, 0.3)' : '#bfdbfe' },
                      ].map((s, i) => (
                        <div key={i} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 12, padding: '0.55rem 0.3rem', textAlign: 'center' }}>
                          <div style={{ fontSize: '0.62rem', color: s.color, fontWeight: 900, textTransform: 'uppercase' }}>{s.label}</div>
                          <div style={{ fontSize: '0.98rem', fontWeight: 900, color: s.color, marginTop: 2 }}>{s.value}</div>
                        </div>
                      ))}
                    </div>

                    {/* Huge CTA Buttons */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', paddingTop: '0.5rem' }}>
                      {b.nextIncompleteTest ? (
                        <button
                          onClick={() => navigate(`/book-quiz/${b.nextIncompleteTest.id}?studentId=${studentId}`)}
                          className="game-btn-3d game-btn-primary"
                          style={{
                            flex: isMobile ? '1 1 100%' : '1 1 280px',
                            padding: isMobile ? '0.78rem 1.25rem' : '0.88rem 1.6rem',
                            borderRadius: 16,
                            fontWeight: 900,
                            fontSize: isMobile ? '0.88rem' : '0.98rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 8,
                            boxShadow: '0 6px 20px rgba(99, 102, 241, 0.45)'
                          }}
                        >
                          <Play size={18} fill="#ffffff" />
                          <span>⚡ Sıradaki Testi Çöz: {b.nextIncompleteTest.name}</span>
                        </button>
                      ) : (
                        <div style={{
                          flex: 1,
                          padding: '0.8rem 1.25rem',
                          borderRadius: 14,
                          background: 'rgba(16, 185, 129, 0.15)',
                          color: '#10b981',
                          fontWeight: 900,
                          fontSize: '0.9rem',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8
                        }}>
                          <CheckCircle2 size={20} />
                          <span>🎉 Bu kitaptaki tüm testleri tamamladın! Tebrikler!</span>
                        </div>
                      )}

                      <button
                        onClick={() => navigate(`/student/books/${b.id}`)}
                        className="game-btn-3d"
                        style={{
                          padding: isMobile ? '0.78rem 1.25rem' : '0.88rem 1.5rem',
                          borderRadius: 16,
                          fontWeight: 800,
                          fontSize: isMobile ? '0.84rem' : '0.92rem',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 8,
                          background: isDark ? 'rgba(255,255,255,0.08)' : '#ffffff',
                          border: '1.5px solid var(--color-border)',
                          color: 'var(--color-text)',
                          flex: isMobile ? '1 1 100%' : 'none'
                        }}
                      >
                        <MapIcon size={18} color="#06b6d4" />
                        <span>Kitap Haritasını Aç</span>
                      </button>
                    </div>
                  </div>

                  {/* Upcoming Tests of this Book */}
                  {b.incompleteTests && b.incompleteTests.length > 0 && (
                    <div
                      className="game-card-elevated"
                      style={{
                        background: 'var(--color-surface, #ffffff)',
                        border: '1.5px solid var(--color-border)',
                        borderRadius: 20,
                        padding: isMobile ? '1.1rem 1rem' : '1.35rem 1.6rem',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.85rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ fontWeight: 900, fontSize: isMobile ? '0.88rem' : '0.98rem', color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <span>📋 Sıradaki Görev Testleri</span>
                          <span style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                            ({b.incompleteTests.length} test kaldı)
                          </span>
                        </div>
                        <button
                          onClick={() => navigate(`/student/books/${b.id}`)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#6366f1',
                            fontWeight: 800,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4
                          }}
                        >
                          Tümünü Gör <ChevronRight size={14} />
                        </button>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                        {b.incompleteTests.slice(0, 5).map((test, tIdx) => (
                          <div
                            key={test.id || tIdx}
                            style={{
                              background: isDark ? 'rgba(255,255,255,0.03)' : '#f8fafc',
                              border: '1px solid var(--color-border)',
                              borderRadius: 14,
                              padding: isMobile ? '0.65rem 0.85rem' : '0.75rem 1.15rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 10
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                              <div style={{
                                width: 32,
                                height: 32,
                                borderRadius: 10,
                                background: tIdx === 0 ? 'linear-gradient(135deg, #4f46e5, #6366f1)' : (isDark ? 'rgba(255,255,255,0.06)' : '#e2e8f0'),
                                color: tIdx === 0 ? '#ffffff' : 'var(--color-text-muted)',
                                fontWeight: 900,
                                fontSize: '0.78rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                flexShrink: 0
                              }}>
                                {tIdx + 1}
                              </div>

                              <div style={{ minWidth: 0 }}>
                                <div style={{
                                  fontWeight: 800,
                                  fontSize: isMobile ? '0.8rem' : '0.86rem',
                                  color: 'var(--color-text)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis'
                                }}>
                                  {test.name || test.title || `Test ${tIdx + 1}`}
                                </div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                                  {test.unit || test.subject || b.title} • {test.questionCount || 20} Soru
                                </div>
                              </div>
                            </div>

                            <button
                              onClick={() => navigate(`/book-quiz/${test.id}?studentId=${studentId}`)}
                              className={`game-btn-3d ${tIdx === 0 ? 'game-btn-primary' : ''}`}
                              style={{
                                padding: isMobile ? '0.42rem 0.85rem' : '0.5rem 1.15rem',
                                borderRadius: 10,
                                fontWeight: 900,
                                fontSize: isMobile ? '0.75rem' : '0.82rem',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 5,
                                flexShrink: 0,
                                background: tIdx === 0 ? undefined : 'var(--color-surface)',
                                border: tIdx === 0 ? undefined : '1px solid var(--color-border)',
                                color: tIdx === 0 ? undefined : 'var(--color-text)'
                              }}
                            >
                              <Play size={13} fill="currentColor" />
                              <span>{tIdx === 0 ? 'Hemen Başla' : 'Çöz'}</span>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })() : null}
          </div>
        ) : (
          <>
            {/* 🌟 MODERN HERO BANNER WITH BOLD TYPOGRAPHY & INTEGRATED STATS BAR 🌟 */}
            <div
              className="sbdp-anim"
              style={{
                borderRadius: '1.75rem',
                overflow: 'hidden',
                boxShadow: isDark ? '0 12px 36px rgba(0,0,0,0.45)' : '0 8px 30px rgba(0,0,0,0.08)',
                border: isDark ? '1.5px solid rgba(255,255,255,0.1)' : '1.5px solid #e2e8f0'
              }}
            >
              <div
                className="sbdp-hero-box"
                style={{
                  background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)',
                  padding: isMobile ? '1.15rem 1rem' : '1.75rem 2.25rem',
                  position: 'relative',
                  overflow: 'hidden'
                }}
              >
                {/* Glowing ambient circles */}
                <div style={{ position: 'absolute', top: -50, right: -50, width: 220, height: 220, borderRadius: '50%', background: 'rgba(99, 102, 241, 0.18)', filter: 'blur(30px)', pointerEvents: 'none' }} />
                <div style={{ position: 'absolute', bottom: -70, left: '20%', width: 240, height: 240, borderRadius: '50%', background: 'rgba(14, 165, 233, 0.14)', filter: 'blur(40px)', pointerEvents: 'none' }} />

                {/* 🧭 Minimalist Top Utility Bar inside Hero: Back Button, Tab Switcher & Quick Actions */}
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '1.35rem',
                  position: 'relative',
                  zIndex: 30,
                  gap: '0.75rem',
                  flexWrap: 'wrap'
                }}>
                  {/* Back Button */}
                  <button
                    type="button"
                    onClick={() => navigate('/student')}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      background: 'rgba(0,0,0,0.26)',
                      backdropFilter: 'blur(10px)',
                      border: '1.5px solid rgba(255,255,255,0.24)',
                      color: '#ffffff',
                      padding: isMobile ? '0.45rem 0.85rem' : '0.55rem 1.15rem',
                      borderRadius: '0.85rem',
                      fontSize: isMobile ? '0.82rem' : '0.9rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                      transition: 'all 0.15s ease'
                    }}
                    title="Öğrenci Paneline Dön"
                  >
                    <ArrowLeft size={16} />
                    <span>Öğrenci Paneli</span>
                  </button>

                  {/* Glassmorphic Segmented Tabs */}
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: isMobile ? 'center' : 'flex-start',
                    width: isMobile ? '100%' : 'auto',
                    background: 'rgba(0,0,0,0.28)',
                    backdropFilter: 'blur(12px)',
                    border: '1.5px solid rgba(255,255,255,0.22)',
                    borderRadius: '0.85rem',
                    padding: 3,
                    gap: 3,
                    boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
                    order: isMobile ? 3 : 'unset'
                  }}>
                    {[
                      { id: 'kitaplar', label: `📚 Kitaplarım (${overallStats.totalBooks})` },
                      { id: 'grafikler', label: '📊 Başarı Grafikleri' },
                      { id: 'analiz', label: '🧠 Hata Analizi' }
                    ].map(tab => {
                      const isActive = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id)}
                          style={{
                            flex: isMobile ? 1 : 'initial',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 6,
                            padding: isMobile ? '0.45rem 0.65rem' : '0.48rem 1.1rem',
                            borderRadius: '0.65rem',
                            border: 'none',
                            background: isActive ? '#ffffff' : 'transparent',
                            color: isActive ? '#0f172a' : '#ffffff',
                            fontWeight: 900,
                            fontSize: isMobile ? '0.78rem' : '0.86rem',
                            cursor: 'pointer',
                            boxShadow: isActive ? '0 2px 10px rgba(0,0,0,0.2)' : 'none',
                            transition: 'all 0.15s ease',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Action Buttons: Odak Modu, Manuel Test Gir, Kitap Ekle */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={handleToggleFocusMode}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: focusModeOnly ? 'linear-gradient(135deg, #10b981, #059669)' : 'rgba(0,0,0,0.26)',
                        backdropFilter: 'blur(10px)',
                        border: focusModeOnly ? '1.5px solid #34d399' : '1.5px solid rgba(255,255,255,0.24)',
                        color: '#ffffff',
                        padding: isMobile ? '0.45rem 0.8rem' : '0.52rem 1.05rem',
                        borderRadius: '0.85rem',
                        fontSize: isMobile ? '0.8rem' : '0.88rem',
                        fontWeight: 900,
                        cursor: 'pointer',
                        boxShadow: focusModeOnly ? '0 0 18px rgba(16,185,129,0.5)' : '0 4px 14px rgba(0,0,0,0.15)',
                        transition: 'all 0.15s ease'
                      }}
                      title="Sadece testlere odaklanmak için tıkla"
                    >
                      <Target size={15} color={focusModeOnly ? '#ffffff' : '#34d399'} />
                      <span>{focusModeOnly ? '🎯 Odak Modu: AÇIK' : '🎯 Odak Modu'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsManualTestModalOpen(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'rgba(255,255,255,0.12)',
                        backdropFilter: 'blur(10px)',
                        border: '1.5px solid rgba(255,255,255,0.24)',
                        color: '#ffffff',
                        padding: isMobile ? '0.45rem 0.8rem' : '0.52rem 1.05rem',
                        borderRadius: '0.85rem',
                        fontSize: isMobile ? '0.8rem' : '0.88rem',
                        fontWeight: 900,
                        cursor: 'pointer',
                        boxShadow: '0 4px 14px rgba(0,0,0,0.15)',
                        transition: 'all 0.15s ease'
                      }}
                      title="Manuel test sonucu / optik formu gir"
                    >
                      <Edit3 size={15} />
                      <span>Manuel Test Gir</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(true)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        background: 'linear-gradient(135deg, #10b981, #059669)',
                        border: 'none',
                        color: '#ffffff',
                        padding: isMobile ? '0.45rem 0.85rem' : '0.52rem 1.1rem',
                        borderRadius: '0.85rem',
                        fontSize: isMobile ? '0.8rem' : '0.88rem',
                        fontWeight: 900,
                        cursor: 'pointer',
                        boxShadow: '0 4px 14px rgba(16,185,129,0.4)',
                        transition: 'all 0.15s ease'
                      }}
                      title="Kendi soru bankanı ekle"
                    >
                      <Plus size={16} strokeWidth={2.8} />
                      <span>Kitap Ekle</span>
                    </button>
                  </div>
                </div>

                {/* Hero Main Content: Book Icon + Title + Overall Progress */}
                <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '1rem' : '1.5rem', flexWrap: 'wrap', position: 'relative' }}>
                  <div style={{
                    width: isMobile ? 64 : 88,
                    height: isMobile ? 74 : 100,
                    background: 'rgba(255,255,255,0.15)',
                    backdropFilter: 'blur(12px)',
                    borderRadius: '1.2rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    flexShrink: 0,
                    border: '2px solid rgba(255,255,255,0.28)',
                    boxShadow: '0 10px 28px rgba(0,0,0,0.25)'
                  }}>
                    <BookOpen size={isMobile ? 32 : 46} />
                  </div>

                  <div style={{ flex: 1, minWidth: 260 }}>
                    {/* Badges / Greeting */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                      <span style={{
                        fontSize: '0.74rem',
                        fontWeight: 900,
                        color: 'rgba(255,255,255,0.92)',
                        background: 'rgba(255,255,255,0.15)',
                        padding: '2px 9px',
                        borderRadius: 8,
                        border: '1px solid rgba(255,255,255,0.22)'
                      }}>
                        👤 {studentDisplayName}
                      </span>
                      <span style={{
                        fontSize: '0.74rem',
                        fontWeight: 900,
                        background: 'rgba(59, 130, 246, 0.3)',
                        color: '#93c5fd',
                        padding: '2px 9px',
                        borderRadius: 8,
                        border: '1px solid rgba(96, 165, 250, 0.35)'
                      }}>
                        📚 Soru Bankaları & Takip Kitapları
                      </span>
                    </div>

                    <h1 style={{
                      fontSize: isMobile ? '1.35rem' : '1.85rem',
                      fontWeight: 900,
                      color: '#ffffff',
                      margin: '0 0 0.75rem',
                      lineHeight: 1.25,
                      letterSpacing: '-0.02em',
                      fontFamily: "'Outfit', sans-serif"
                    }}>
                      Soru Bankaları & Takip Kitaplarım
                    </h1>

                    {/* Progress Bar with Big Percentage */}
                    <div style={{ maxWidth: 580 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'rgba(255,255,255,0.9)' }}>
                          Genel İlerleme
                        </span>
                        <span style={{ fontSize: '1.05rem', fontWeight: 900, color: overallStats.progressRate === 100 ? '#4ade80' : '#ffffff' }}>
                          %{overallStats.progressRate}
                        </span>
                      </div>
                      <div style={{ background: 'rgba(255,255,255,0.2)', height: 10, borderRadius: 99, overflow: 'hidden', padding: 2 }}>
                        <div style={{
                          width: `${overallStats.progressRate}%`,
                          height: '100%',
                          background: overallStats.progressRate === 100
                            ? 'linear-gradient(90deg, #4ade80, #22c55e)'
                            : 'linear-gradient(90deg, #38bdf8, #818cf8)',
                          borderRadius: 99,
                          transition: 'width 0.6s ease'
                        }} />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 📊 Translucent 5-Metric Stats Bar on Hero */}
                <div
                  className="sbp-stats-grid"
                  style={{
                    marginTop: isMobile ? '1.15rem' : '1.5rem',
                    background: 'rgba(0, 0, 0, 0.24)',
                    backdropFilter: 'blur(12px)',
                    borderRadius: '1.15rem',
                    border: '1.5px solid rgba(255, 255, 255, 0.22)',
                    overflow: 'hidden'
                  }}
                >
                  <div className="sbp-stat-item sbp-stat-kitap" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '1.35rem', marginBottom: 2 }}>📚</div>
                    <div className="sbp-stat-val" style={{ fontSize: isMobile ? '1.25rem' : '1.65rem', fontWeight: 900, color: '#93c5fd' }}>
                      {overallStats.totalBooks}
                    </div>
                    <div className="sbp-stat-lbl" style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', fontWeight: 900, color: 'rgba(255,255,255,0.9)' }}>
                      Toplam Kitap
                    </div>
                  </div>

                  <div className="sbp-stat-item sbp-stat-test" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '1.35rem', marginBottom: 2 }}>📋</div>
                    <div className="sbp-stat-val" style={{ fontSize: isMobile ? '1.25rem' : '1.65rem', fontWeight: 900, color: '#c4b5fd' }}>
                      {overallStats.totalSolved}/{overallStats.totalAssigned}
                    </div>
                    <div className="sbp-stat-lbl" style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', fontWeight: 900, color: 'rgba(255,255,255,0.9)' }}>
                      Çözülen Test
                    </div>
                  </div>

                  <div className="sbp-stat-item sbp-stat-dogru" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '1.35rem', marginBottom: 2 }}>✅</div>
                    <div className="sbp-stat-val" style={{ fontSize: isMobile ? '1.25rem' : '1.65rem', fontWeight: 900, color: '#4ade80' }}>
                      {overallStats.totalD}
                    </div>
                    <div className="sbp-stat-lbl" style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', fontWeight: 900, color: 'rgba(255,255,255,0.9)' }}>
                      Doğru
                    </div>
                  </div>

                  <div className="sbp-stat-item sbp-stat-yanlis" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '1.35rem', marginBottom: 2 }}>❌</div>
                    <div className="sbp-stat-val" style={{ fontSize: isMobile ? '1.25rem' : '1.65rem', fontWeight: 900, color: '#f87171' }}>
                      {overallStats.totalY}
                    </div>
                    <div className="sbp-stat-lbl" style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', fontWeight: 900, color: 'rgba(255,255,255,0.9)' }}>
                      Yanlış
                    </div>
                  </div>

                  <div className="sbp-stat-item sbp-stat-basari" style={{ background: 'rgba(255,255,255,0.05)' }}>
                    <div style={{ fontSize: '1.35rem', marginBottom: 2 }}>🎯</div>
                    <div className="sbp-stat-val" style={{ fontSize: isMobile ? '1.25rem' : '1.65rem', fontWeight: 900, color: '#fde047' }}>
                      %{overallStats.successRate}
                    </div>
                    <div className="sbp-stat-lbl" style={{ fontSize: isMobile ? '0.72rem' : '0.8rem', fontWeight: 900, color: 'rgba(255,255,255,0.9)' }}>
                      Başarı Oranı
                    </div>
                  </div>
                </div>
              </div>
            </div>

        {/* ═══════════════════════════════════════════════════════════════
            TAB 1: KİTAPLARIM & GÖREV HARİTASI (FOCUSED BOOKS HUB)
        ═══════════════════════════════════════════════════════════════ */}
        {activeTab === 'kitaplar' && (
          <div className="books-anim-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>



            {/* ── SLEEK ACTION TOOLBAR & COLLAPSIBLE FILTERS ── */}
            {assignedBooks.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                {/* 1. Single-Line Sleek Action Toolbar */}
                <div
                  style={{
                    background: 'var(--color-surface, #ffffff)',
                    border: '1.5px solid var(--color-border, #e2e8f0)',
                    borderRadius: 14,
                    padding: isMobile ? '0.5rem 0.75rem' : '0.55rem 0.95rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '0.65rem',
                    flexWrap: isMobile ? 'wrap' : 'nowrap',
                    boxShadow: isDark ? '0 4px 14px rgba(0,0,0,0.2)' : '0 2px 8px rgba(0,0,0,0.03)'
                  }}
                >
                  {/* Left: Compact Search Box */}
                  <div style={{
                    position: 'relative',
                    flex: isMobile ? '1 1 100%' : '1 1 280px',
                    minWidth: isMobile ? '100%' : 220,
                    maxWidth: isMobile ? '100%' : 380
                  }}>
                    <Search
                      size={14}
                      style={{
                        position: 'absolute',
                        left: 11,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        color: 'var(--color-text-muted)'
                      }}
                    />
                    <input
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      placeholder="Kitap veya yayınevi ara..."
                      style={{
                        width: '100%',
                        paddingLeft: 32,
                        paddingRight: searchQuery ? 30 : 12,
                        paddingTop: 7,
                        paddingBottom: 7,
                        borderRadius: 10,
                        border: '1px solid var(--color-border-input, #cbd5e1)',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        background: isDark ? 'rgba(255,255,255,0.04)' : '#f8fafc',
                        outline: 'none',
                        color: 'var(--color-text)',
                        boxSizing: 'border-box'
                      }}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        style={{
                          position: 'absolute',
                          right: 8,
                          top: '50%',
                          transform: 'translateY(-50%)',
                          background: 'none',
                          border: 'none',
                          cursor: 'pointer',
                          color: 'var(--color-text-muted)',
                          padding: 2,
                          display: 'flex',
                          alignItems: 'center'
                        }}
                        title="Aramayı temizle"
                      >
                        <X size={13} />
                      </button>
                    )}
                  </div>

                  {/* Right Side: Active Badges, Filter Toggle, Book Count */}
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    flexWrap: 'wrap',
                    justifyContent: isMobile ? 'space-between' : 'flex-end',
                    width: isMobile ? '100%' : 'auto'
                  }}>
                    {/* Active Filter Quick Badges */}
                    {statusFilter !== 'all' && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        background: 'rgba(99, 102, 241, 0.12)',
                        color: '#6366f1',
                        border: '1px solid rgba(99, 102, 241, 0.3)',
                        borderRadius: 8,
                        padding: '2px 7px',
                        fontSize: '0.72rem',
                        fontWeight: 800
                      }}>
                        {statusFilter === 'in_progress' ? '⚡ Devam Edenler' : statusFilter === 'completed' ? '🏆 Tamamlananlar' : '🔥 Hedef Yaklaşan'}
                        <X size={11} style={{ cursor: 'pointer' }} onClick={() => setStatusFilter('all')} />
                      </span>
                    )}

                    {subjectFilter !== 'all' && (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        background: 'rgba(2, 132, 199, 0.12)',
                        color: '#0284c7',
                        border: '1px solid rgba(2, 132, 199, 0.3)',
                        borderRadius: 8,
                        padding: '2px 7px',
                        fontSize: '0.72rem',
                        fontWeight: 800
                      }}>
                        🎯 {subjectFilter}
                        <X size={11} style={{ cursor: 'pointer' }} onClick={() => setSubjectFilter('all')} />
                      </span>
                    )}

                    {/* Filter Toggle Button */}
                    <button
                      type="button"
                      onClick={() => setIsFilterPanelOpen(prev => !prev)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '0.42rem 0.75rem',
                        borderRadius: 10,
                        border: isFilterPanelOpen
                          ? '1.5px solid #6366f1'
                          : (activeFilterCount > 0 ? '1.5px solid #818cf8' : '1px solid var(--color-border)'),
                        background: isFilterPanelOpen
                          ? 'linear-gradient(135deg, #4f46e5, #6366f1)'
                          : (activeFilterCount > 0 ? 'rgba(99, 102, 241, 0.1)' : 'var(--color-surface-hover, #f1f5f9)'),
                        color: isFilterPanelOpen ? '#ffffff' : (activeFilterCount > 0 ? '#6366f1' : 'var(--color-text)'),
                        fontWeight: 800,
                        fontSize: '0.76rem',
                        cursor: 'pointer',
                        boxShadow: isFilterPanelOpen ? '0 2px 8px rgba(99, 102, 241, 0.3)' : 'none',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <SlidersHorizontal size={13} />
                      <span>Filtreler & Sıralama</span>
                      {activeFilterCount > 0 && (
                        <span style={{
                          background: isFilterPanelOpen ? '#ffffff' : '#6366f1',
                          color: isFilterPanelOpen ? '#4f46e5' : '#ffffff',
                          borderRadius: 99,
                          padding: '0 5px',
                          fontSize: '0.64rem',
                          fontWeight: 900
                        }}>
                          {activeFilterCount}
                        </span>
                      )}
                      <ChevronDown
                        size={13}
                        style={{
                          transform: isFilterPanelOpen ? 'rotate(180deg)' : 'none',
                          transition: 'transform 0.2s ease'
                        }}
                      />
                    </button>

                    {/* Reset Button (only if filters active) */}
                    {(activeFilterCount > 0 || searchQuery) && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          padding: '0.42rem 0.6rem',
                          borderRadius: 10,
                          border: '1px solid var(--color-border)',
                          background: 'transparent',
                          color: 'var(--color-text-muted)',
                          fontSize: '0.72rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                        title="Tüm filtreleri temizle"
                      >
                        <RotateCcw size={11} />
                        <span>Sıfırla</span>
                      </button>
                    )}

                    {/* Count */}
                    <span style={{
                      fontSize: '0.74rem',
                      fontWeight: 800,
                      color: 'var(--color-text-muted)',
                      paddingLeft: 4,
                      whiteSpace: 'nowrap'
                    }}>
                      {displayedBooks.length} kitap
                    </span>
                  </div>
                </div>

                {/* 2. Expandable Filter & Sort Drawer */}
                {isFilterPanelOpen && (
                  <div
                    style={{
                      background: 'var(--color-surface, #ffffff)',
                      border: '1.5px solid var(--color-border, #e2e8f0)',
                      borderRadius: 14,
                      padding: isMobile ? '0.85rem' : '1rem 1.15rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.85rem',
                      boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.3)' : '0 4px 16px rgba(0,0,0,0.06)',
                      animation: 'fadeIn 0.2s ease'
                    }}
                  >
                    {/* Status Filter Row */}
                    <div>
                      <div style={{ fontSize: '0.68rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-muted)', marginBottom: 6 }}>
                        📌 Kitap Durumu
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {[
                          { id: 'all', label: `Tümü (${overallStats.totalBooks})`, icon: '📚' },
                          { id: 'in_progress', label: `Devam Edenler (${overallStats.inProgressBooks})`, icon: '⚡' },
                          { id: 'completed', label: `Tamamlananlar (${overallStats.completedBooks})`, icon: '🏆' },
                          ...(overallStats.urgentBooks > 0 ? [{ id: 'urgent', label: `Hedef Yaklaşan (${overallStats.urgentBooks})`, icon: '🔥' }] : [])
                        ].map(chip => {
                          const isSel = statusFilter === chip.id;
                          return (
                            <button
                              key={chip.id}
                              type="button"
                              onClick={() => setStatusFilter(chip.id)}
                              style={{
                                background: isSel
                                  ? 'linear-gradient(135deg, #4f46e5, #6366f1)'
                                  : (isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9'),
                                color: isSel ? '#ffffff' : 'var(--color-text)',
                                border: isSel ? '1px solid #818cf8' : '1px solid var(--color-border)',
                                borderRadius: 9,
                                padding: '0.35rem 0.75rem',
                                fontWeight: 800,
                                fontSize: '0.74rem',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4,
                                boxShadow: isSel ? '0 2px 8px rgba(99, 102, 241, 0.35)' : 'none',
                                transition: 'all 0.15s ease'
                              }}
                            >
                              <span>{chip.icon}</span>
                              <span>{chip.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Subject Filter Row */}
                    {availableSubjects.length > 0 && (
                      <div>
                        <div style={{ fontSize: '0.68rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--color-text-muted)', marginBottom: 6 }}>
                          🎯 Ders Filtresi
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => setSubjectFilter('all')}
                            style={{
                              background: subjectFilter === 'all'
                                ? 'linear-gradient(135deg, #0284c7, #2563eb)'
                                : (isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9'),
                              color: subjectFilter === 'all' ? '#ffffff' : 'var(--color-text)',
                              border: subjectFilter === 'all' ? '1px solid #38bdf8' : '1px solid var(--color-border)',
                              borderRadius: 9,
                              padding: '0.35rem 0.75rem',
                              fontWeight: 800,
                              fontSize: '0.74rem',
                              cursor: 'pointer',
                              boxShadow: subjectFilter === 'all' ? '0 2px 8px rgba(37,99,235,0.35)' : 'none'
                            }}
                          >
                            🎯 Tüm Dersler
                          </button>
                          {availableSubjects.map(subj => {
                            const isSel = subjectFilter.toLowerCase() === subj.toLowerCase();
                            return (
                              <button
                                key={subj}
                                type="button"
                                onClick={() => setSubjectFilter(isSel ? 'all' : subj)}
                                style={{
                                  background: isSel
                                    ? 'linear-gradient(135deg, #0284c7, #2563eb)'
                                    : (isDark ? 'rgba(255, 255, 255, 0.06)' : '#f1f5f9'),
                                  color: isSel ? '#ffffff' : 'var(--color-text)',
                                  border: isSel ? '1px solid #38bdf8' : '1px solid var(--color-border)',
                                  borderRadius: 9,
                                  padding: '0.35rem 0.75rem',
                                  fontWeight: 800,
                                  fontSize: '0.74rem',
                                  cursor: 'pointer',
                                  boxShadow: isSel ? '0 2px 8px rgba(37,99,235,0.35)' : 'none'
                                }}
                              >
                                {subj}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Sort Options & Close Footer */}
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 8,
                      paddingTop: 6,
                      borderTop: '1px solid var(--color-border)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.68rem', fontWeight: 900, textTransform: 'uppercase', color: 'var(--color-text-muted)', marginRight: 2 }}>
                          🔤 Sırala:
                        </span>
                        {[
                          { key: 'progress', label: '📊 İlerleme' },
                          { key: 'success', label: '🏆 Başarı' },
                          { key: 'title', label: '🔤 A-Z' },
                        ].map(s => (
                          <button
                            key={s.key}
                            type="button"
                            onClick={() => setSortBy(s.key)}
                            style={{
                              padding: '0.3rem 0.65rem',
                              borderRadius: 8,
                              border: sortBy === s.key ? '1px solid #818cf8' : '1px solid var(--color-border)',
                              fontWeight: 800,
                              fontSize: '0.72rem',
                              cursor: 'pointer',
                              background: sortBy === s.key ? '#6366f1' : (isDark ? 'rgba(255,255,255,0.05)' : '#f1f5f9'),
                              color: sortBy === s.key ? '#ffffff' : 'var(--color-text-muted)',
                              boxShadow: sortBy === s.key ? '0 2px 6px rgba(99, 102, 241, 0.3)' : 'none'
                            }}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
                        {(activeFilterCount > 0 || searchQuery) && (
                          <button
                            type="button"
                            onClick={handleResetFilters}
                            style={{
                              padding: '0.3rem 0.7rem',
                              borderRadius: 8,
                              border: '1px solid var(--color-border)',
                              background: 'transparent',
                              color: 'var(--color-text-muted)',
                              fontSize: '0.72rem',
                              fontWeight: 800,
                              cursor: 'pointer'
                            }}
                          >
                            Temizle
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsFilterPanelOpen(false)}
                          style={{
                            padding: '0.3rem 0.75rem',
                            borderRadius: 8,
                            border: 'none',
                            background: 'var(--color-surface-hover, #e2e8f0)',
                            color: 'var(--color-text)',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            cursor: 'pointer'
                          }}
                        >
                          Tamam
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── BOOK QUEST CARDS GRID ── */}
            {assignedBooks.length === 0 ? (
              booksLoading ? (
                <div style={{
                  background: 'var(--color-surface)',
                  borderRadius: 20,
                  padding: isMobile ? '3rem 1.25rem' : '4rem 2rem',
                  textAlign: 'center',
                  border: '1.5px solid var(--color-border)'
                }}>
                  <div style={{
                    width: 42,
                    height: 42,
                    border: '4px solid var(--color-border)',
                    borderTopColor: '#6366f1',
                    borderRadius: '50%',
                    animation: 'spin 0.9s linear infinite',
                    margin: '0 auto 14px'
                  }} />
                  <div style={{ fontWeight: 800, fontSize: isMobile ? '0.86rem' : '0.96rem', color: 'var(--color-text-muted)' }}>
                    Kitaplar ve ilerleme haritası yükleniyor…
                  </div>
                  <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                </div>
              ) : (
                <div style={{
                  background: 'var(--color-surface)',
                  borderRadius: 22,
                  padding: isMobile ? '3rem 1.25rem' : '5rem 2rem',
                  textAlign: 'center',
                  border: '1.5px solid var(--color-border)',
                  boxShadow: '0 4px 20px -2px rgba(0,0,0,0.03)'
                }}>
                  <div style={{
                    width: isMobile ? 68 : 88,
                    height: isMobile ? 68 : 88,
                    background: 'rgba(37,99,235,0.12)',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 16px',
                    border: '2px solid #3b82f6',
                    fontSize: isMobile ? '2rem' : '2.5rem'
                  }}>
                    📚
                  </div>
                  <h2 style={{ margin: '0 0 6px', color: 'var(--color-text)', fontWeight: 900, fontSize: isMobile ? '1.2rem' : '1.5rem', fontFamily: "'Outfit', sans-serif" }}>
                    Henüz Atanmış Kitap Yok
                  </h2>
                  <p style={{ color: 'var(--color-text-muted)', margin: '0 auto 20px', maxWidth: 460, fontSize: isMobile ? '0.82rem' : '0.92rem', fontWeight: 600 }}>
                    Öğretmenin sana bir kitap atadığında burada görünecek veya hemen kendi soru bankanı ekleyip haritanı başlatabilirsin!
                  </p>
                  <button
                    onClick={() => setIsAddModalOpen(true)}
                    className="game-btn-3d game-btn-emerald"
                    style={{
                      padding: isMobile ? '0.65rem 1.25rem' : '0.75rem 1.6rem',
                      borderRadius: 14,
                      fontWeight: 900,
                      fontSize: isMobile ? '0.82rem' : '0.9rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6
                    }}
                  >
                    <Plus size={16} strokeWidth={2.8} /> Kendi Kitabını Ekle
                  </button>
                </div>
              )
            ) : displayedBooks.length === 0 ? (
              <div style={{
                background: 'var(--color-surface)',
                borderRadius: 20,
                padding: '3rem 1.5rem',
                textAlign: 'center',
                border: '1.5px solid var(--color-border)'
              }}>
                <div style={{ fontSize: '2rem', marginBottom: 10 }}>🔍</div>
                <h3 style={{ margin: 0, fontWeight: 900, color: 'var(--color-text)' }}>Aranan Kriterde Kitap Bulunamadı</h3>
                <p style={{ margin: '4px 0 14px', fontSize: '0.82rem', color: 'var(--color-text-muted)' }}>Filtreleri veya arama kelimesini temizleyerek tüm kitaplarına erişebilirsin.</p>
                <button
                  onClick={() => { setSearchQuery(''); setStatusFilter('all'); }}
                  className="game-btn-3d"
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: 10,
                    background: 'var(--color-surface-hover)',
                    border: '1px solid var(--color-border)',
                    fontWeight: 800,
                    fontSize: '0.8rem',
                    color: 'var(--color-text)'
                  }}
                >
                  Filtreleri Temizle
                </button>
              </div>
            ) : (
              <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(auto-fill, minmax(235px, 1fr))',
                gap: isMobile ? '0.75rem' : '0.85rem'
              }}>
                {displayedBooks.map((book, bookIdx) => {
                  const cardTheme = getBookCardTheme(book, bookIdx);
                  const isCompleted = book.progressPct >= 100;
                  const pct = book.progressPct || 0;
                  const rank = getBookRank(pct);

                  return (
                    <div
                      key={book.id || bookIdx}
                      onClick={() => navigate(`/student/books/${book.id}`)}
                      style={{
                        background: cardTheme.gradient,
                        borderRadius: 16,
                        border: isCompleted ? '2px solid #34d399' : `1.5px solid ${cardTheme.border}`,
                        padding: '0.85rem 0.9rem',
                        cursor: 'pointer',
                        position: 'relative',
                        overflow: 'hidden',
                        boxShadow: `0 8px 22px ${cardTheme.glow}`,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '0.65rem',
                        transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                        color: '#ffffff'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.transform = 'translateY(-3px)';
                        e.currentTarget.style.boxShadow = `0 12px 28px ${cardTheme.glow}`;
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.transform = 'translateY(0)';
                        e.currentTarget.style.boxShadow = `0 8px 22px ${cardTheme.glow}`;
                      }}
                    >
                      {/* Decorative ambient lighting */}
                      <div style={{
                        position: 'absolute',
                        top: -30,
                        right: -30,
                        width: 100,
                        height: 100,
                        borderRadius: '50%',
                        background: 'radial-gradient(circle, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0) 70%)',
                        pointerEvents: 'none'
                      }} />

                      {/* Top Header: Mini Book Spine & Status Badge */}
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                          {/* Mini Book Spine Icon */}
                          <div style={{
                            width: 34,
                            height: 44,
                            borderRadius: 8,
                            background: 'rgba(255,255,255,0.18)',
                            border: '1px solid rgba(255,255,255,0.3)',
                            backdropFilter: 'blur(4px)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#ffffff',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.2)',
                            flexShrink: 0,
                            position: 'relative'
                          }}>
                            <BookMarked size={18} />
                            {isCompleted && (
                              <div style={{
                                position: 'absolute',
                                bottom: -4,
                                right: -4,
                                background: '#10b981',
                                color: '#ffffff',
                                borderRadius: 99,
                                width: 16,
                                height: 16,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.6rem',
                                fontWeight: 900,
                                boxShadow: '0 2px 5px rgba(0,0,0,0.3)'
                              }}>
                                ✓
                              </div>
                            )}
                          </div>

                          {/* Status Badge */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            {isCompleted ? (
                              <span style={{
                                background: 'rgba(16, 185, 129, 0.9)',
                                color: '#ffffff',
                                padding: '2px 7px',
                                borderRadius: 99,
                                fontSize: '0.64rem',
                                fontWeight: 900,
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 3,
                                boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                              }}>
                                <Star size={10} fill="#ffffff" /> BİTTİ
                              </span>
                            ) : book.remainingDays !== undefined && book.remainingDays <= 3 ? (
                              <span style={{
                                background: 'rgba(239, 68, 68, 0.9)',
                                color: '#ffffff',
                                padding: '2px 7px',
                                borderRadius: 99,
                                fontSize: '0.64rem',
                                fontWeight: 900,
                                boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                              }}>
                                ⚡ {book.remainingDays} gün
                              </span>
                            ) : (
                              <span style={{
                                background: 'rgba(0, 0, 0, 0.25)',
                                color: 'rgba(255,255,255,0.95)',
                                border: '1px solid rgba(255, 255, 255, 0.25)',
                                padding: '2px 7px',
                                borderRadius: 99,
                                fontSize: '0.64rem',
                                fontWeight: 800
                              }}>
                                {rank.label}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Subject & Publisher Meta */}
                        <div style={{
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          color: 'rgba(255,255,255,0.82)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                          marginBottom: 3
                        }}>
                          <span>{cardTheme.badge}</span>
                          <span style={{ opacity: 0.5 }}>•</span>
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {book.publisher || 'Kaynak Kitap'}
                          </span>
                        </div>

                        {/* Title */}
                        <h3 style={{
                          margin: '0 0 6px',
                          fontSize: '0.94rem',
                          fontWeight: 900,
                          color: '#ffffff',
                          lineHeight: 1.25,
                          fontFamily: "'Outfit', sans-serif",
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          minHeight: '2.4rem'
                        }} title={book.title}>
                          {book.title}
                        </h3>

                        {/* Micro Progress */}
                        <div style={{ marginBottom: 6 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3, fontSize: '0.68rem', fontWeight: 800, color: 'rgba(255,255,255,0.88)' }}>
                            <span>{book.totalSolvedTests}/{book.totalAssignedTests} Test</span>
                            <span style={{ fontWeight: 900, color: isCompleted ? '#34d399' : '#ffffff' }}>%{pct}</span>
                          </div>
                          <div style={{ height: 4.5, background: 'rgba(0,0,0,0.28)', borderRadius: 99, overflow: 'hidden' }}>
                            <div style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: isCompleted ? '#34d399' : '#ffffff',
                              borderRadius: 99,
                              boxShadow: '0 0 6px rgba(255,255,255,0.6)',
                              transition: 'width 0.6s ease'
                            }} />
                          </div>
                        </div>

                        {/* 3 Glassmorphic Micro Stats */}
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(3, 1fr)',
                          gap: 3,
                          background: 'rgba(0, 0, 0, 0.22)',
                          backdropFilter: 'blur(6px)',
                          padding: '0.38rem 0.45rem',
                          borderRadius: 10,
                          border: '1px solid rgba(255, 255, 255, 0.15)',
                          textAlign: 'center'
                        }}>
                          <div>
                            <div style={{ fontSize: '0.58rem', fontWeight: 800, color: 'rgba(255,255,255,0.75)' }}>✅ Doğru</div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 900, color: '#34d399', marginTop: 1 }}>{book.totalCorrect}</div>
                          </div>
                          <div style={{ borderLeft: '1px solid rgba(255,255,255,0.15)', borderRight: '1px solid rgba(255,255,255,0.15)' }}>
                            <div style={{ fontSize: '0.58rem', fontWeight: 800, color: 'rgba(255,255,255,0.75)' }}>❌ Yanlış</div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 900, color: '#f87171', marginTop: 1 }}>{book.totalWrong}</div>
                          </div>
                          <div>
                            <div style={{ fontSize: '0.58rem', fontWeight: 800, color: 'rgba(255,255,255,0.75)' }}>🎯 Başarı</div>
                            <div style={{ fontSize: '0.85rem', fontWeight: 900, color: '#67e8f9', marginTop: 1 }}>%{book.successRate}</div>
                          </div>
                        </div>
                      </div>

                      {/* Compact CTA Button */}
                      <div style={{ marginTop: 'auto', paddingTop: 2 }}>
                        {isCompleted ? (
                          <button
                            type="button"
                            onClick={e => { e.stopPropagation(); navigate(`/student/books/${book.id}`); }}
                            style={{
                              width: '100%',
                              padding: '0.45rem 0.65rem',
                              background: 'rgba(255, 255, 255, 0.2)',
                              color: '#ffffff',
                              border: '1px solid rgba(255, 255, 255, 0.35)',
                              borderRadius: 10,
                              fontWeight: 900,
                              fontSize: '0.76rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 5,
                              cursor: 'pointer',
                              backdropFilter: 'blur(4px)',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <span>🏆 Kitabı İncele</span>
                            <ArrowRight size={13} />
                          </button>
                        ) : book.nextIncompleteTest ? (
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              navigate(`/book-quiz/${book.nextIncompleteTest.id}?studentId=${studentId}`);
                            }}
                            style={{
                              width: '100%',
                              padding: '0.45rem 0.65rem',
                              background: '#ffffff',
                              color: cardTheme.btnColor || '#0f172a',
                              border: 'none',
                              borderRadius: 10,
                              fontWeight: 900,
                              fontSize: '0.76rem',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 5,
                              cursor: 'pointer',
                              boxShadow: '0 4px 12px rgba(0,0,0,0.22)',
                              transition: 'all 0.15s ease'
                            }}
                            title={`${book.nextIncompleteTest.name} testini hemen çöz`}
                          >
                            <Play size={11} fill="currentColor" />
                            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              Sıradaki: {book.nextIncompleteTest.name}
                            </span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={e => { e.stopPropagation(); navigate(`/student/books/${book.id}`); }}
                            style={{
                              width: '100%',
                              padding: '0.45rem 0.65rem',
                              background: 'rgba(255, 255, 255, 0.2)',
                              color: '#ffffff',
                              border: '1px solid rgba(255, 255, 255, 0.35)',
                              borderRadius: 10,
                              fontWeight: 900,
                              fontSize: '0.76rem',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: 5,
                              cursor: 'pointer',
                              backdropFilter: 'blur(4px)',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <MapIcon size={12} color="#ffffff" />
                            <span>Kitaba Git</span>
                            <ArrowRight size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            TAB 2: İLERLEME & BAŞARI GRAFİKLERİ (ANALYTICS HUB)
        ═══════════════════════════════════════════════════════════════ */}
        {activeTab === 'grafikler' && (
          <div className="books-anim-in game-card-elevated" style={{
            background: 'var(--color-surface, #ffffff)',
            borderRadius: 22,
            border: '1.5px solid var(--color-border)',
            boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.4)' : '0 8px 24px rgba(99,102,241,0.08)',
            padding: isMobile ? '1.1rem 0.95rem' : '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}>
            {/* Header + Mode Switcher */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 12,
              paddingBottom: '0.85rem',
              borderBottom: '1px solid var(--color-border)'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('kitaplar')}
                  className="game-btn-3d"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                    border: '1px solid var(--color-border)',
                    borderRadius: 10,
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    color: 'var(--color-text)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                  title="Kitaplarıma Dön"
                >
                  <ArrowLeft size={14} />
                  <span>Kitaplarıma Dön</span>
                </button>

                <div>
                  <h3 style={{ margin: 0, fontSize: isMobile ? '1.05rem' : '1.2rem', fontWeight: 900, color: 'var(--color-text)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <BarChart2 size={20} color="#6366f1" />
                    <span>Soru & Başarı Analizi</span>
                  </h3>
                  <p style={{ margin: '3px 0 0', fontSize: '0.76rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                    Kitap ve ders bazında doğru, yanlış, boş ve başarı yüzdelerini incele
                  </p>
                </div>
              </div>

              {/* View & Metric Controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {/* Books vs Subjects toggle */}
                <div style={{ display: 'flex', background: 'var(--color-surface-hover)', padding: 3, borderRadius: 10, border: '1px solid var(--color-border)' }}>
                  <button
                    onClick={() => setBookChartViewMode('books')}
                    style={{
                      padding: isMobile ? '0.28rem 0.6rem' : '0.35rem 0.8rem',
                      borderRadius: 8,
                      border: 'none',
                      fontSize: isMobile ? '0.72rem' : '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      background: bookChartViewMode === 'books' ? '#4f46e5' : 'transparent',
                      color: bookChartViewMode === 'books' ? '#ffffff' : 'var(--color-text-muted)',
                      boxShadow: bookChartViewMode === 'books' ? '0 2px 8px rgba(79,70,229,0.3)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    📚 Kitaplar
                  </button>
                  <button
                    onClick={() => setBookChartViewMode('subjects')}
                    style={{
                      padding: isMobile ? '0.28rem 0.6rem' : '0.35rem 0.8rem',
                      borderRadius: 8,
                      border: 'none',
                      fontSize: isMobile ? '0.72rem' : '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      background: bookChartViewMode === 'subjects' ? '#4f46e5' : 'transparent',
                      color: bookChartViewMode === 'subjects' ? '#ffffff' : 'var(--color-text-muted)',
                      boxShadow: bookChartViewMode === 'subjects' ? '0 2px 8px rgba(79,70,229,0.3)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    🎓 Dersler
                  </button>
                </div>

                {/* Metric toggle */}
                <div style={{ display: 'flex', background: 'var(--color-surface-hover)', padding: 3, borderRadius: 10, border: '1px solid var(--color-border)' }}>
                  <button
                    onClick={() => setBookChartMetric('grouped')}
                    style={{
                      padding: isMobile ? '0.28rem 0.6rem' : '0.35rem 0.8rem',
                      borderRadius: 8,
                      border: 'none',
                      fontSize: isMobile ? '0.72rem' : '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      background: bookChartMetric === 'grouped' ? '#6366f1' : 'transparent',
                      color: bookChartMetric === 'grouped' ? '#ffffff' : 'var(--color-text-muted)',
                      boxShadow: bookChartMetric === 'grouped' ? '0 2px 8px rgba(99,102,241,0.3)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {isMobile ? '📊 D / Y / B' : '📊 Soru Dağılımı'}
                  </button>
                  <button
                    onClick={() => setBookChartMetric('rate')}
                    style={{
                      padding: isMobile ? '0.28rem 0.6rem' : '0.35rem 0.8rem',
                      borderRadius: 8,
                      border: 'none',
                      fontSize: isMobile ? '0.72rem' : '0.78rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      background: bookChartMetric === 'rate' ? '#6366f1' : 'transparent',
                      color: bookChartMetric === 'rate' ? '#ffffff' : 'var(--color-text-muted)',
                      boxShadow: bookChartMetric === 'rate' ? '0 2px 8px rgba(99,102,241,0.3)' : 'none',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    {isMobile ? '🎯 Başarı %' : '🎯 Başarı %'}
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Mini Cards (Books or Subjects) */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? 'repeat(auto-fit, minmax(135px, 1fr))' : 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: isMobile ? 8 : 10
            }}>
              {activeChartData.map((item, idx) => {
                const rateColor = item.rate >= 70 ? '#10b981' : item.rate >= 50 ? '#f59e0b' : item.totalQ === 0 ? '#94a3b8' : '#ef4444';
                const rateBg = isDark ? (item.rate >= 70 ? 'rgba(16, 185, 129, 0.12)' : item.rate >= 50 ? 'rgba(245, 158, 11, 0.12)' : 'rgba(239, 68, 68, 0.12)') : (item.rate >= 70 ? '#f0fdf4' : item.rate >= 50 ? '#fffbeb' : '#fff1f2');
                const rateBorder = isDark ? (item.rate >= 70 ? 'rgba(16, 185, 129, 0.3)' : item.rate >= 50 ? 'rgba(245, 158, 11, 0.3)' : 'rgba(239, 68, 68, 0.3)') : (item.rate >= 70 ? '#bbf7d0' : item.rate >= 50 ? '#fde68a' : '#fecdd3');

                const totalQ = item.totalQ || 0;
                const pctD = totalQ > 0 ? ((item.Doğru || 0) / totalQ) * 100 : 0;
                const pctY = totalQ > 0 ? ((item.Yanlış || 0) / totalQ) * 100 : 0;
                const pctB = totalQ > 0 ? ((item.Boş || 0) / totalQ) * 100 : 0;

                return (
                  <div
                    key={idx}
                    onClick={() => {
                      if (bookChartViewMode === 'books' && item.id) {
                        navigate(`/student/books/${item.id}`);
                      }
                    }}
                    style={{
                      background: rateBg,
                      border: `1.5px solid ${rateBorder}`,
                      borderRadius: 14,
                      padding: isMobile ? '0.65rem 0.75rem' : '0.85rem 1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 6,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                      cursor: bookChartViewMode === 'books' && item.id ? 'pointer' : 'default',
                      transition: 'all 0.18s ease'
                    }}
                    title={bookChartViewMode === 'books' && item.id ? `${item.fullName} haritasına git` : item.fullName}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                      <span style={{ fontSize: isMobile ? '0.78rem' : '0.86rem', fontWeight: 900, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.fullName}
                      </span>
                      <span style={{ fontSize: isMobile ? '0.84rem' : '0.94rem', fontWeight: 900, color: rateColor }}>
                        %{item.rate}
                      </span>
                    </div>

                    {/* Multi-segment mini progress bar */}
                    <div style={{ width: '100%', height: 6, background: 'var(--color-border)', borderRadius: 99, overflow: 'hidden', display: 'flex', gap: 1 }}>
                      {totalQ > 0 ? (
                        <>
                          {pctD > 0 && <div style={{ width: `${pctD}%`, background: '#10b981', height: '100%' }} title={`Doğru: ${item.Doğru}`} />}
                          {pctY > 0 && <div style={{ width: `${pctY}%`, background: '#ef4444', height: '100%' }} title={`Yanlış: ${item.Yanlış}`} />}
                          {pctB > 0 && <div style={{ width: `${pctB}%`, background: '#94a3b8', height: '100%' }} title={`Boş: ${item.Boş}`} />}
                        </>
                      ) : (
                        <div style={{ width: '100%', background: 'var(--color-border)', height: '100%' }} />
                      )}
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: isMobile ? '0.66rem' : '0.72rem', color: 'var(--color-text-muted)', fontWeight: 700 }}>
                      <span>%{item.progress} İlerleme</span>
                      <span style={{ display: 'flex', gap: 5, fontWeight: 800 }}>
                        <span style={{ color: '#10b981' }}>{item.Doğru}D</span>
                        <span style={{ color: '#ef4444' }}>{item.Yanlış}Y</span>
                        <span style={{ color: 'var(--color-text-muted)' }}>{item.Boş}B</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Recharts Bar Chart Component */}
            <div style={{ width: '100%', height: isMobile ? 240 : 320, minWidth: 0, marginTop: 6 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activeChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <defs>
                    <linearGradient id="booksCorrectGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#34d399" stopOpacity={1} />
                      <stop offset="100%" stopColor="#059669" stopOpacity={0.9} />
                    </linearGradient>
                    <linearGradient id="booksWrongGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#fb7185" stopOpacity={1} />
                      <stop offset="100%" stopColor="#e11d48" stopOpacity={0.9} />
                    </linearGradient>
                    <linearGradient id="booksBlankGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#cbd5e1" stopOpacity={0.85} />
                      <stop offset="100%" stopColor="#64748b" stopOpacity={0.65} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: isMobile ? 10 : 12, fill: 'var(--color-text)', fontWeight: 800 }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: isMobile ? 10 : 12, fill: 'var(--color-text-muted)', fontWeight: 700 }} tickFormatter={v => bookChartMetric === 'rate' ? `%${v}` : v} domain={bookChartMetric === 'rate' ? [0, 100] : ['auto', 'auto']} />
                  <Tooltip
                    cursor={{ fill: 'rgba(99, 102, 241, 0.05)' }}
                    contentStyle={{ background: 'var(--color-surface)', borderRadius: 14, border: '1.5px solid var(--color-border)', boxShadow: '0 8px 24px rgba(0,0,0,0.12)', fontWeight: 800, fontSize: '0.82rem', color: 'var(--color-text)' }}
                    formatter={(value, name) => [
                      bookChartMetric === 'rate' ? `%${value} Başarı` : `${value} Soru`,
                      name
                    ]}
                  />
                  <Legend wrapperStyle={{ paddingTop: 10, fontSize: isMobile ? '0.74rem' : '0.82rem', fontWeight: 800 }} />

                  {bookChartMetric === 'grouped' ? (
                    <>
                      <Bar dataKey="Doğru" name="🟢 Doğru" fill="url(#booksCorrectGrad)" radius={[8, 8, 2, 2]} />
                      <Bar dataKey="Yanlış" name="🔴 Yanlış" fill="url(#booksWrongGrad)" radius={[8, 8, 2, 2]} />
                      <Bar dataKey="Boş" name="⚪ Boş" fill="url(#booksBlankGrad)" radius={[8, 8, 2, 2]} />
                    </>
                  ) : (
                    <Bar dataKey="rate" name="🎯 Başarı Oranı (%)" fill="#6366f1" radius={[6, 6, 0, 0]}>
                      {activeChartData.map((entry, idx) => {
                        const col = entry.rate >= 70 ? '#10b981' : entry.rate >= 50 ? '#f59e0b' : '#ef4444';
                        return <Cell key={`cell-bk-${idx}`} fill={col} />;
                      })}
                    </Bar>
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════
            TAB 3: HATA & YANLIŞ SEBEPLERİ TEŞHİSİ (DIAGNOSTICS HUB)
        ═══════════════════════════════════════════════════════════════ */}
        {activeTab === 'analiz' && (
          <div className="books-anim-in game-card-elevated" style={{
            background: 'var(--color-surface, #ffffff)',
            borderRadius: 22,
            border: '1.5px solid var(--color-border)',
            boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.4)' : '0 8px 24px rgba(99,102,241,0.08)',
            padding: isMobile ? '1.1rem 0.95rem' : '1.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', alignItems: isMobile ? 'flex-start' : 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingBottom: '0.85rem', borderBottom: '1px solid var(--color-border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('kitaplar')}
                  className="game-btn-3d"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.06)' : '#f1f5f9',
                    border: '1px solid var(--color-border)',
                    borderRadius: 10,
                    padding: '0.4rem 0.75rem',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    color: 'var(--color-text)',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 5
                  }}
                  title="Kitaplarıma Dön"
                >
                  <ArrowLeft size={14} />
                  <span>Kitaplarıma Dön</span>
                </button>

                <div style={{
                  width: isMobile ? 34 : 40,
                  height: isMobile ? 34 : 40,
                  borderRadius: 12,
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 14px rgba(217,119,6,0.3)',
                  flexShrink: 0
                }}>
                  <Zap size={isMobile ? 18 : 22} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: isMobile ? '1rem' : '1.18rem', fontWeight: 900, color: 'var(--color-text)', fontFamily: "'Outfit', sans-serif" }}>
                    Kitap & Test Hata Sebepleri Teşhis Analizi 🤔
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: '0.74rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                    Yanlış ve boş bırakılan soruların kök nedenlerini analiz et
                  </p>
                </div>
              </div>

              {/* Status pills */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: isMobile ? '0.7rem' : '0.76rem', fontWeight: 800, flexWrap: 'wrap' }}>
                <span style={{ background: 'var(--color-surface-hover)', padding: '3px 8px', borderRadius: 8, border: '1px solid var(--color-border)' }}>
                  Yanlış & Boş: <strong style={{ color: 'var(--color-text)' }}>{bookMistakeStats.totalWrongAndBlank}</strong>
                </span>
                <span style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '3px 8px', borderRadius: 8, border: '1px solid rgba(16, 185, 129, 0.25)' }}>
                  Teşhis Edilen: <strong>{bookMistakeStats.totalClassified}</strong>
                </span>
                <span style={{ background: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', padding: '3px 8px', borderRadius: 8, border: '1px solid rgba(245, 158, 11, 0.25)' }}>
                  Bekleyen: <strong>{bookMistakeStats.unclassifiedCount}</strong>
                </span>
              </div>
            </div>

            {/* Multi-segment Progress Bar */}
            {bookMistakeStats.totalClassified > 0 && (
              <div style={{
                width: '100%',
                height: 10,
                borderRadius: 99,
                background: 'var(--color-surface-hover, #f1f5f9)',
                overflow: 'hidden',
                display: 'flex',
                border: '1px solid var(--color-border)'
              }}>
                {Object.values(bookMistakeStats.reasonDefs).map(r => {
                  if (r.count <= 0) return null;
                  const pct = (r.count / bookMistakeStats.totalClassified) * 100;
                  return (
                    <div
                      key={r.key}
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        background: r.color,
                        transition: 'width 0.3s ease'
                      }}
                      title={`${r.key}: ${r.count} soru (%${Math.round(pct)})`}
                    />
                  );
                })}
              </div>
            )}

            {/* 5 Reason Bento Cards Grid */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(5, 1fr)',
              gap: isMobile ? '0.65rem' : '0.85rem'
            }}>
              {Object.values(bookMistakeStats.reasonDefs).map((r, i) => {
                const pct = bookMistakeStats.totalClassified > 0 ? Math.round((r.count / bookMistakeStats.totalClassified) * 100) : 0;
                const isLastOnMobile = isMobile && i === 4;
                return (
                  <div
                    key={r.key}
                    style={{
                      background: r.count > 0 ? r.bg : 'var(--color-surface-hover)',
                      border: `1.5px solid ${r.count > 0 ? r.border : 'var(--color-border)'}`,
                      borderRadius: 14,
                      padding: isMobile ? '0.75rem 0.85rem' : '0.95rem 1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      gridColumn: isLastOnMobile ? 'span 2' : 'auto',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
                      <span style={{ fontSize: isMobile ? '0.74rem' : '0.8rem', fontWeight: 900, color: r.count > 0 ? r.color : 'var(--color-text-muted)' }}>
                        {r.key}
                      </span>
                      <span style={{ fontSize: isMobile ? '0.82rem' : '0.88rem', fontWeight: 900, color: r.count > 0 ? r.color : 'var(--color-text-muted)' }}>
                        %{pct}
                      </span>
                    </div>
                    <div style={{ fontSize: isMobile ? '1.15rem' : '1.3rem', fontWeight: 900, color: 'var(--color-text)', marginTop: 2 }}>
                      {r.count} <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-text-muted)' }}>soru</span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Smart Coaching Tip */}
            {bookMistakeStats.topReason && bookMistakeStats.topReason.count > 0 ? (
              <div style={{
                background: isDark ? 'rgba(99, 102, 241, 0.1)' : 'rgba(99, 102, 241, 0.05)',
                border: '1.5px dashed #818cf8',
                borderRadius: 14,
                padding: isMobile ? '0.75rem 0.85rem' : '0.95rem 1.15rem',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: isMobile ? '0.76rem' : '0.84rem',
                color: 'var(--color-text)'
              }}>
                <span style={{ fontSize: isMobile ? '1.25rem' : '1.5rem', flexShrink: 0 }}>💡</span>
                <div style={{ lineHeight: 1.45 }}>
                  <strong>Kitap Çalışma İpucu:</strong> En yaygın hata nedeniniz <strong style={{ color: bookMistakeStats.topReason.color }}>{bookMistakeStats.topReason.key}</strong> (%{Math.round((bookMistakeStats.topReason.count / bookMistakeStats.totalClassified) * 100)}).
                  {bookMistakeStats.topReason.key.includes('Dikkat') && ' Soru köklerine ve altı çizili ifadelere odaklanarak test çözmeniz dikkat hatalarını sıfırlayacaktır.'}
                  {bookMistakeStats.topReason.key.includes('İşlem') && ' Karalama alanında adımları alt alta düzenli yazmanız işlem hatalarını önler.'}
                  {bookMistakeStats.topReason.key.includes('Konu') && ' Konu özetlerini ve çözümlü örnekleri tekrar çalıştıktan sonra yeni teste geçmeniz önerilir.'}
                  {bookMistakeStats.topReason.key.includes('Formül') && ' Formül özetlerini test öncesi 2 dakika gözden geçirebilirsiniz.'}
                  {bookMistakeStats.topReason.key.includes('Zaman') && ' Soru başına süre tutarak çalışmanız pratikliğinizi artıracaktır.'}
                </div>
              </div>
            ) : null}

            {/* Collapsible Questions List */}
            {bookMistakeStats.questionsList.length > 0 && (
              <div style={{ marginTop: 4 }}>
                <button
                  type="button"
                  onClick={() => setShowClassifiedQuestions(p => !p)}
                  className="game-btn-3d"
                  style={{
                    background: 'var(--color-surface-hover)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 10,
                    color: '#6366f1',
                    fontSize: isMobile ? '0.74rem' : '0.8rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '0.45rem 0.85rem'
                  }}
                >
                  <span>{showClassifiedQuestions ? '▲ Soru Listesini Gizle' : `▼ Sınıflandırılan Soruları İncele (${bookMistakeStats.questionsList.length} Soru)`}</span>
                </button>

                {showClassifiedQuestions && (
                  <div style={{
                    marginTop: 10,
                    background: 'var(--color-surface-hover)',
                    borderRadius: 14,
                    border: '1px solid var(--color-border)',
                    padding: isMobile ? '0.65rem' : '0.85rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 7,
                    maxHeight: 280,
                    overflowY: 'auto'
                  }}>
                    {bookMistakeStats.questionsList.map(item => (
                      <div
                        key={item.id}
                        style={{
                          background: 'var(--color-surface)',
                          border: `1.5px solid ${item.def.border}`,
                          borderRadius: 10,
                          padding: isMobile ? '0.45rem 0.65rem' : '0.55rem 0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          fontSize: isMobile ? '0.72rem' : '0.78rem'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, overflow: 'hidden' }}>
                          <span style={{ fontWeight: 800, color: 'var(--color-text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.bookTitle}</span>
                          <span style={{ color: 'var(--color-text-muted)' }}>•</span>
                          <span style={{ color: 'var(--color-text-muted)', fontWeight: 700, whiteSpace: 'nowrap' }}>{item.subject}</span>
                          <span style={{ color: 'var(--color-text-muted)' }}>•</span>
                          <span style={{ fontWeight: 800, color: 'var(--color-text)', whiteSpace: 'nowrap' }}>S.{item.qNo}</span>
                        </div>
                        <span style={{
                          padding: '0.15rem 0.5rem',
                          borderRadius: 6,
                          background: item.def.bg,
                          color: item.def.color,
                          fontWeight: 800,
                          fontSize: isMobile ? '0.66rem' : '0.72rem',
                          border: `1px solid ${item.def.border}`,
                          whiteSpace: 'nowrap',
                          flexShrink: 0
                        }}>
                          {item.reason}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

          </>
        )}

      </div>

      {/* ═══════════════════════════════════════════════════════════════
          ADD BOOK MODAL (GAMIFIED & MOBILE FRIENDLY)
      ═══════════════════════════════════════════════════════════════ */}
      {isAddModalOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 99999,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'var(--color-modal-overlay, rgba(0,0,0,0.65))',
          backdropFilter: 'blur(8px)',
          padding: isMobile ? '0.75rem' : '1.25rem'
        }}>
          <div style={{
            background: 'var(--color-surface)',
            border: '2px solid var(--color-border)',
            borderRadius: 22,
            width: '100%',
            maxWidth: 520,
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: isMobile ? '1.25rem 1rem' : '1.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.15rem',
            boxShadow: '0 24px 48px rgba(0,0,0,0.3)',
            animation: 'scaleIn 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ margin: '0 0 3px', fontSize: isMobile ? '1.2rem' : '1.35rem', fontWeight: 900, color: 'var(--color-text)', fontFamily: "'Outfit', sans-serif" }}>
                  Kendi Kitabını Ekle 📚
                </h2>
                <p style={{ margin: 0, fontSize: isMobile ? '0.72rem' : '0.78rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>
                  Çalışmak istediğin soru bankasını haritana dahil et
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                style={{
                  background: 'var(--color-surface-hover)',
                  border: 'none',
                  borderRadius: 10,
                  width: 34,
                  height: 34,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'var(--color-text-muted)'
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Inputs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              {[
                { label: 'Kitap Adı', key: 'title', placeholder: 'Örn: TYT Matematik Soru Bankası' },
                { label: 'Yayınevi', key: 'publisher', placeholder: 'Örn: 3D Yayınları' },
              ].map(field => (
                <div key={field.key}>
                  <label style={{ display: 'block', marginBottom: 5, fontSize: '0.8rem', fontWeight: 800, color: 'var(--color-text)' }}>
                    {field.label}
                  </label>
                  <input
                    type="text"
                    value={newBook[field.key]}
                    onChange={e => setNewBook(p => ({ ...p, [field.key]: e.target.value }))}
                    placeholder={field.placeholder}
                    style={{
                      width: '100%',
                      padding: isMobile ? '0.65rem 0.8rem' : '0.75rem 0.9rem',
                      borderRadius: 12,
                      border: '1.5px solid var(--color-border-input)',
                      fontSize: isMobile ? '0.84rem' : '0.9rem',
                      fontWeight: 700,
                      outline: 'none',
                      background: 'var(--color-surface-hover)',
                      color: 'var(--color-text)',
                      boxSizing: 'border-box'
                    }}
                  />
                </div>
              ))}

              {/* Option Count (4 or 5) */}
              <div>
                <label style={{ display: 'block', marginBottom: 5, fontSize: '0.8rem', fontWeight: 800, color: 'var(--color-text)' }}>
                  Optik Form Seçenek Sayısı (Seviye)
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: isMobile ? '0.55rem 0.7rem' : '0.65rem 0.85rem',
                    borderRadius: 12,
                    border: `1.5px solid ${newBook.optionCount === 4 ? '#3b82f6' : 'var(--color-border)'}`,
                    background: newBook.optionCount === 4 ? 'rgba(37,99,235,0.12)' : 'var(--color-surface-hover)',
                    cursor: 'pointer'
                  }}>
                    <input
                      type="radio"
                      name="studentBookOptionCount"
                      value={4}
                      checked={newBook.optionCount === 4}
                      onChange={() => setNewBook(p => ({ ...p, optionCount: 4 }))}
                      style={{ accentColor: '#2563eb' }}
                    />
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--color-text)' }}>4 Seçenek (A-D)</div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>Ortaokul / LGS</div>
                    </div>
                  </label>

                  <label style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: isMobile ? '0.55rem 0.7rem' : '0.65rem 0.85rem',
                    borderRadius: 12,
                    border: `1.5px solid ${newBook.optionCount === 5 ? '#3b82f6' : 'var(--color-border)'}`,
                    background: newBook.optionCount === 5 ? 'rgba(37,99,235,0.12)' : 'var(--color-surface-hover)',
                    cursor: 'pointer'
                  }}>
                    <input
                      type="radio"
                      name="studentBookOptionCount"
                      value={5}
                      checked={newBook.optionCount === 5}
                      onChange={() => setNewBook(p => ({ ...p, optionCount: 5 }))}
                      style={{ accentColor: '#2563eb' }}
                    />
                    <div>
                      <div style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--color-text)' }}>5 Seçenek (A-E)</div>
                      <div style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)', fontWeight: 600 }}>Lise / YKS</div>
                    </div>
                  </label>
                </div>
              </div>

              {/* Subjects / Sections */}
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 800, color: 'var(--color-text)', marginBottom: 8, paddingBottom: 6, borderBottom: '1px solid var(--color-border)' }}>
                  Dersler / Bölümler
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                  {newBook.subjects.map((subj, idx) => (
                    <div key={subj.id} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <input
                        type="text"
                        value={subj.name}
                        placeholder={`Ders Adı ${idx + 1}`}
                        onChange={e => {
                          const s = [...newBook.subjects];
                          s[idx].name = e.target.value;
                          setNewBook({ ...newBook, subjects: s });
                        }}
                        style={{
                          flex: 2,
                          padding: isMobile ? '0.5rem 0.65rem' : '0.6rem 0.75rem',
                          borderRadius: 10,
                          border: '1.5px solid var(--color-border-input)',
                          fontSize: isMobile ? '0.78rem' : '0.82rem',
                          fontWeight: 700,
                          outline: 'none',
                          background: 'var(--color-surface-hover)',
                          color: 'var(--color-text)'
                        }}
                      />
                      <input
                        type="number"
                        min="1"
                        value={subj.testCount}
                        title="Test Sayısı"
                        onChange={e => {
                          const s = [...newBook.subjects];
                          s[idx].testCount = Number(e.target.value);
                          setNewBook({ ...newBook, subjects: s });
                        }}
                        style={{
                          width: isMobile ? 56 : 64,
                          padding: isMobile ? '0.5rem 0.4rem' : '0.6rem 0.5rem',
                          borderRadius: 10,
                          border: '1.5px solid var(--color-border-input)',
                          fontSize: isMobile ? '0.78rem' : '0.82rem',
                          fontWeight: 700,
                          outline: 'none',
                          textAlign: 'center',
                          background: 'var(--color-surface-hover)',
                          color: 'var(--color-text)'
                        }}
                      />
                      <input
                        type="number"
                        min="1"
                        value={subj.questionsPerTest}
                        title="Test başına soru"
                        onChange={e => {
                          const s = [...newBook.subjects];
                          s[idx].questionsPerTest = Number(e.target.value);
                          setNewBook({ ...newBook, subjects: s });
                        }}
                        style={{
                          width: isMobile ? 56 : 64,
                          padding: isMobile ? '0.5rem 0.4rem' : '0.6rem 0.5rem',
                          borderRadius: 10,
                          border: '1.5px solid var(--color-border-input)',
                          fontSize: isMobile ? '0.78rem' : '0.82rem',
                          fontWeight: 700,
                          outline: 'none',
                          textAlign: 'center',
                          background: 'var(--color-surface-hover)',
                          color: 'var(--color-text)'
                        }}
                      />
                      <button
                        onClick={() => {
                          const s = newBook.subjects.filter((_, i) => i !== idx);
                          setNewBook({ ...newBook, subjects: s });
                        }}
                        disabled={newBook.subjects.length <= 1}
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: 8,
                          border: 'none',
                          background: newBook.subjects.length > 1 ? '#fee2e2' : 'var(--color-surface-hover)',
                          color: newBook.subjects.length > 1 ? '#ef4444' : 'var(--color-text-muted)',
                          cursor: newBook.subjects.length > 1 ? 'pointer' : 'not-allowed',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: 4, fontSize: '0.66rem', color: 'var(--color-text-muted)', fontWeight: 700, marginTop: 2 }}>
                    <span style={{ flex: 2 }}>Ders Adı</span>
                    <span style={{ width: isMobile ? 56 : 64, textAlign: 'center' }}>Test</span>
                    <span style={{ width: isMobile ? 56 : 64, textAlign: 'center' }}>Soru</span>
                    <span style={{ width: 32 }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => setNewBook(p => ({ ...p, subjects: [...p.subjects, { id: `sub_${Date.now()}`, name: '', testCount: 20, questionsPerTest: 20 }] }))}
                    style={{
                      padding: '0.55rem',
                      background: 'rgba(37,99,235,0.12)',
                      color: '#60a5fa',
                      border: '1.5px dashed #3b82f6',
                      borderRadius: 10,
                      cursor: 'pointer',
                      fontSize: isMobile ? '0.76rem' : '0.8rem',
                      fontWeight: 800,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      marginTop: 4
                    }}
                  >
                    <Plus size={14} /> Yeni Ders Ekle
                  </button>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <button
              onClick={handleSaveNewBook}
              disabled={isSaving || !newBook.title || !newBook.publisher || newBook.subjects.every(s => !s.name)}
              className="game-btn-3d game-btn-emerald"
              style={{
                width: '100%',
                padding: isMobile ? '0.75rem' : '0.85rem',
                borderRadius: 14,
                fontWeight: 900,
                fontSize: isMobile ? '0.86rem' : '0.94rem',
                cursor: (isSaving || !newBook.title || !newBook.publisher) ? 'not-allowed' : 'pointer',
                opacity: (isSaving || !newBook.title || !newBook.publisher) ? 0.65 : 1
              }}
            >
              {isSaving ? '⏳ Harita Oluşturuluyor…' : '🗺️ Kitabı Haritama Ekle'}
            </button>
          </div>
          <style>{`@keyframes scaleIn { from { transform: scale(0.93) translateY(10px); opacity: 0; } to { transform: scale(1) translateY(0); opacity: 1; } }`}</style>
        </div>
      )}

      {/* ── Manuel Test Girişi Modalı ── */}
      <ManualTestModal
        isOpen={isManualTestModalOpen}
        onClose={() => setIsManualTestModalOpen(false)}
      />
    </div>
  );
}
