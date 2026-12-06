import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { useAuth } from '../context/AuthContext';
import {
  Plus,
  Trash2,
  BookMarked,
  Library,
  FileText,
  HelpCircle,
  CheckCircle,
  XCircle,
  Edit,
  MoreVertical,
  ArrowRight,
  FileJson,
  AlertCircle,
  Copy,
  Check,
  Sparkles,
  Lock,
  ExternalLink,
  Layers,
  LayoutGrid,
  List,
  BookOpen,
  AlertTriangle,
  Eye,
  GraduationCap,
  ChevronRight
} from 'lucide-react';
import './BookManager.css';
import { isStandardOrMixedBook } from '../utils/testResolver';
import { toUUID } from '../services/supabaseService';
import { parseAnswerKeyString } from '../features/book-management/constants/bookHelpers';
import { EmptyState, FilterBar, PageHeader, PageShell, StatCard } from '../components/v2';
import Modal from '../components/ui/Modal';
import { showToast } from '../components/ui/Toast';

const BOOK_TYPE_META = {
  standard: {
    label: 'Standart Soru Bankası',
    shortLabel: 'Standart',
    spineGradient: 'from-indigo-500 via-blue-500 to-sky-500',
    badgeClass: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 border-indigo-500/25',
    iconBg: 'from-indigo-500 to-blue-600'
  },
  open_ended: {
    label: 'Açık Uçlu / Klasik',
    shortLabel: 'Açık Uçlu',
    spineGradient: 'from-violet-500 via-purple-500 to-fuchsia-500',
    badgeClass: 'bg-violet-500/12 text-violet-600 dark:text-violet-300 border-violet-500/25',
    iconBg: 'from-violet-500 to-purple-600'
  },
  mixed: {
    label: 'Karma Format (ÇS + Açık Uçlu)',
    shortLabel: 'Karma',
    spineGradient: 'from-cyan-500 via-teal-500 to-emerald-500',
    badgeClass: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-300 border-cyan-500/25',
    iconBg: 'from-cyan-500 to-teal-600'
  }
};

function detectBookLevel(book) {
  if (book?.grade) return `${book.grade}. Sınıf`;
  const title = String(book?.title || '');
  const gradeMatch = title.match(/\b([5-9]|1[0-2])\.\s*sınıf/i);
  if (gradeMatch) return `${gradeMatch[1]}. Sınıf`;
  if (/\bLGS\b/i.test(title)) return 'LGS';
  if (/\bTYT\b/i.test(title)) return 'TYT';
  if (/\bAYT\b/i.test(title)) return 'AYT';
  return 'Diğer';
}

function detectPdfPlatform(url = '') {
  const lower = String(url).toLowerCase();
  if (!lower.trim()) return null;
  if (lower.includes('drive.google.com')) return 'Google Drive PDF';
  if (lower.includes('ataekitap')) return 'Ata E-Kitap';
  if (lower.includes('fliphtml5')) return 'FlipHTML5';
  return 'Harici E-Kitap / PDF';
}

const SAMPLE_JSON_FORMATS = {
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
          "questionCount": 6,
          "answerKey": {
            "1": "103959",
            "2": "2",
            "3": "503976",
            "4": "22",
            "5": "715392",
            "6": "34253"
          }
        },
        {
          "name": "79-80. Sayfa (Çoktan Seçmeli)",
          "questionType": "coktan_secmeli",
          "questionCount": 8,
          "answerKey": {
            "1": "B",
            "2": "A",
            "3": "A",
            "4": "C",
            "5": "D",
            "6": "A",
            "7": "C",
            "8": "B"
          }
        }
      ]
    }
  ]
}`
};

function inspectJsonDraft(raw) {
  if (!raw || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    let list = null;
    if (Array.isArray(parsed.subjects)) list = parsed.subjects;
    else if (Array.isArray(parsed.dersler)) list = parsed.dersler;
    else if (Array.isArray(parsed.data)) list = parsed.data;
    else if (Array.isArray(parsed)) list = parsed;
    else if (typeof parsed === 'object' && parsed !== null) list = [parsed];

    if (!list || list.length === 0) {
      return { valid: false, error: 'Dizi veya geçerli konu/test nesnesi bulunamadı.' };
    }

    let subjects = 0;
    let topics = 0;
    let tests = 0;
    list.forEach((entry) => {
      if (!entry || typeof entry !== 'object') return;
      if (entry.name || entry.ders || entry.dersAdi || entry.topics || entry.konular || entry.tests || entry.testler) {
        subjects += 1;
      }
      const dTests = entry.tests || entry.testler || entry.Tests || entry.denemeler || entry.items || [];
      if (Array.isArray(dTests)) tests += dTests.length;
      const tArr = entry.topics || entry.konular || entry.uniteler || entry.unite || [];
      if (Array.isArray(tArr)) {
        topics += tArr.length;
        tArr.forEach((tp) => {
          const tpTests = tp?.tests || tp?.testler || tp?.Tests || tp?.denemeler || [];
          if (Array.isArray(tpTests)) tests += tpTests.length;
        });
      }
      if (!Array.isArray(dTests) && !Array.isArray(tArr) && (entry.questionCount || entry.answerKey || entry.soruSayisi || entry.cevapAnahtari)) {
        tests += 1;
      }
    });

    if (tests === 0) {
      return { valid: false, error: "JSON geçerli ancak 'tests' / 'testler' dizisi boş." };
    }
    return { valid: true, subjects: Math.max(1, subjects), topics, tests };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

export default function BookManager() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const {
    books,
    bookTests,
    addTrackedBook,
    updateTrackedBook,
    deleteTrackedBook,
    batchSaveTrackedBookTests
  } = useTrackedBooks();
  const { submissions } = useEvaluation();

  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'standard' | 'open_ended' | 'mixed' | 'ebook'
  const [gradeFilter, setGradeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('default'); // 'default' | 'tests_desc' | 'solved_desc' | 'alpha'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [previewBook, setPreviewBook] = useState(null);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [isSavingBook, setIsSavingBook] = useState(false);
  const [newBook, setNewBook] = useState({
    title: '',
    publisher: '',
    bookType: 'standard',
    optionCount: 5,
    pdfUrl: '',
    maxPage: '',
    hideAnswerKey: true
  });

  const [bookToDelete, setBookToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [importModal, setImportModal] = useState({ isOpen: false, book: null });
  const [jsonInput, setJsonInput] = useState('');
  const [sampleFormatTab, setSampleFormatTab] = useState('standard');
  const [copiedFormat, setCopiedFormat] = useState(null);
  const [isImporting, setIsImporting] = useState(false);

  const [activeDropdown, setActiveDropdown] = useState(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setActiveDropdown(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (editingBook) {
      setNewBook({
        title: editingBook.title || '',
        publisher: editingBook.publisher || '',
        bookType: editingBook.bookType || 'standard',
        optionCount: Number(editingBook.optionCount) === 4 ? 4 : 5,
        pdfUrl: editingBook.pdfUrl || '',
        maxPage:
          editingBook.maxPage !== undefined && editingBook.maxPage !== null
            ? editingBook.maxPage
            : editingBook.raw_data?.maxPage || '',
        hideAnswerKey:
          editingBook.hideAnswerKey !== undefined
            ? editingBook.hideAnswerKey
            : editingBook.raw_data?.hideAnswerKey !== false
      });
    } else {
      setNewBook({
        title: '',
        publisher: '',
        bookType: 'standard',
        optionCount: 5,
        pdfUrl: '',
        maxPage: '',
        hideAnswerKey: true
      });
    }
  }, [editingBook]);

  const enrichedBooks = useMemo(() => {
    let filteredBooks = (books || []).filter((b) => isStandardOrMixedBook(b));
    if (currentUser?.role === 'teacher' && currentUser?.id) {
      filteredBooks = filteredBooks.filter(
        (b) => b.createdBy === currentUser.id || b.teacherId === currentUser.id
      );
    }

    return filteredBooks.map((book) => {
      const bookIdStr = String(book.id || '');
      const bookUuid = toUUID(bookIdStr);
      const bookTitleNorm = String(book.title || '').trim().toLowerCase();

      const tests = (bookTests || []).filter((bt) => {
        if (!bt) return false;
        const btBId = String(bt.bookId || bt.book_id || '');
        if (btBId === bookIdStr) return true;
        if (bookUuid && (btBId === bookUuid || toUUID(btBId) === bookUuid)) return true;
        if (bookTitleNorm && bt.bookTitle && String(bt.bookTitle).trim().toLowerCase() === bookTitleNorm) {
          return true;
        }
        return false;
      });

      const testIdSet = new Set(tests.map((t) => String(t.id)));
      const solvedSubmissions = (submissions || []).filter(
        (s) => s && s.status === 'completed' && testIdSet.has(String(s.testId))
      );

      const subjectCount = Array.isArray(book.subjects)
        ? book.subjects.filter((s) => s && s.id !== '__book_meta__').length
        : 0;
      const topicCount = Array.isArray(book.subjects)
        ? book.subjects.reduce((acc, s) => acc + (Array.isArray(s?.topics) ? s.topics.length : 0), 0)
        : 0;
      const testCount = tests.length;
      const questionCount = tests.reduce((acc, bt) => acc + (bt.questionCount || 0), 0);

      const totalCorrect = solvedSubmissions.reduce(
        (acc, sub) => acc + (sub.answers || []).filter((a) => a.isCorrect === true).length,
        0
      );
      const totalIncorrect = solvedSubmissions.reduce(
        (acc, sub) => acc + (sub.answers || []).filter((a) => a.isCorrect === false).length,
        0
      );
      const totalChecked = totalCorrect + totalIncorrect;
      const accuracyPct = totalChecked > 0 ? Math.round((totalCorrect / totalChecked) * 100) : null;

      return {
        ...book,
        detectedLevel: detectBookLevel(book),
        subjectCount,
        topicCount,
        testCount,
        questionCount,
        solvedTestCount: solvedSubmissions.length,
        totalCorrectAnswers: totalCorrect,
        totalIncorrectAnswers: totalIncorrect,
        accuracyPct
      };
    });
  }, [books, bookTests, submissions, currentUser]);

  const tabCounts = useMemo(() => {
    const counts = {
      all: enrichedBooks.length,
      standard: 0,
      open_ended: 0,
      mixed: 0,
      ebook: 0
    };
    enrichedBooks.forEach((b) => {
      if (b.bookType === 'open_ended') counts.open_ended += 1;
      else if (b.bookType === 'mixed') counts.mixed += 1;
      else counts.standard += 1;
      if (b.pdfUrl && String(b.pdfUrl).trim()) counts.ebook += 1;
    });
    return counts;
  }, [enrichedBooks]);

  const levelOptions = useMemo(() => {
    const counts = {};
    enrichedBooks.forEach((b) => {
      const lvl = b.detectedLevel || 'Diğer';
      counts[lvl] = (counts[lvl] || 0) + 1;
    });
    return Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b, 'tr', { numeric: true }))
      .map(([label, count]) => ({ label, count }));
  }, [enrichedBooks]);

  const visibleBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedBooks.filter((b) => {
      if (activeTab === 'standard' && (b.bookType === 'open_ended' || b.bookType === 'mixed')) return false;
      if (activeTab === 'open_ended' && b.bookType !== 'open_ended') return false;
      if (activeTab === 'mixed' && b.bookType !== 'mixed') return false;
      if (activeTab === 'ebook' && !(b.pdfUrl && String(b.pdfUrl).trim())) return false;
      if (gradeFilter !== 'all' && b.detectedLevel !== gradeFilter) return false;

      if (q) {
        const matchTitle = String(b.title || '').toLowerCase().includes(q);
        const matchPub = String(b.publisher || '').toLowerCase().includes(q);
        return matchTitle || matchPub;
      }
      return true;
    });

    if (sortBy === 'tests_desc') {
      return [...list].sort((a, b) => (b.testCount || 0) - (a.testCount || 0));
    }
    if (sortBy === 'solved_desc') {
      return [...list].sort((a, b) => (b.solvedTestCount || 0) - (a.solvedTestCount || 0));
    }
    if (sortBy === 'alpha') {
      return [...list].sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'tr'));
    }
    return list;
  }, [enrichedBooks, activeTab, gradeFilter, searchQuery, sortBy]);

  const jsonPreview = useMemo(() => inspectJsonDraft(jsonInput), [jsonInput]);

  const handleAddOrUpdateBook = async () => {
    if (!newBook.title.trim() || !newBook.publisher.trim()) {
      showToast('Lütfen kitap adı ve yayınevi alanlarını doldurun.', 'error');
      return;
    }

    setIsSavingBook(true);
    try {
      const bookPayload = {
        ...newBook,
        optionCount: Number(newBook.optionCount) || 5,
        maxPage: newBook.maxPage ? Number(newBook.maxPage) : null,
        hideAnswerKey: newBook.hideAnswerKey !== false
      };
      if (editingBook) {
        await updateTrackedBook(editingBook.id, {
          ...editingBook,
          ...bookPayload
        });
        showToast(`"${newBook.title}" başarıyla güncellendi!`, 'success');
      } else {
        await addTrackedBook({
          ...bookPayload,
          createdBy: currentUser?.id,
          teacherId: currentUser?.id
        });
        showToast(`"${newBook.title}" kütüphaneye eklendi!`, 'success');
      }
      setNewBook({
        title: '',
        publisher: '',
        bookType: 'standard',
        optionCount: 5,
        pdfUrl: '',
        maxPage: '',
        hideAnswerKey: true
      });
      setIsDialogOpen(false);
      setEditingBook(null);
    } catch {
      showToast('Kitap kaydedilirken bir hata oluştu!', 'error');
    } finally {
      setIsSavingBook(false);
    }
  };

  const confirmDeleteBook = async () => {
    if (!bookToDelete) return;
    setIsDeleting(true);
    try {
      await deleteTrackedBook(bookToDelete.id);
      showToast(`"${bookToDelete.title}" silindi.`, 'success');
      setBookToDelete(null);
    } catch {
      showToast('Kitap silinirken bir hata oluştu.', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  const openDialog = (book) => {
    setEditingBook(book);
    setIsDialogOpen(true);
    setActiveDropdown(null);
  };

  const handleImportJson = async () => {
    if (!importModal.book || !jsonInput.trim()) return;
    const targetBook = importModal.book;

    setIsImporting(true);
    try {
      const parsedData = JSON.parse(jsonInput);

      let rawList = null;
      if (Array.isArray(parsedData.subjects)) rawList = parsedData.subjects;
      else if (Array.isArray(parsedData.dersler)) rawList = parsedData.dersler;
      else if (Array.isArray(parsedData.data)) rawList = parsedData.data;
      else if (Array.isArray(parsedData)) {
        if (parsedData.length === 0) throw new Error('JSON dizisi boş.');
        const first = parsedData[0];
        const isSubjectArray =
          first &&
          (first.tests ||
            first.testler ||
            first.topics ||
            first.konular ||
            first.uniteler ||
            (!first.questionCount && !first.soruSayisi && !first.answerKey && !first.cevapAnahtari));
        rawList = isSubjectArray ? parsedData : [{ name: targetBook?.title || 'Genel', tests: parsedData }];
      } else if (typeof parsedData === 'object' && parsedData !== null) {
        if (
          parsedData.tests ||
          parsedData.testler ||
          parsedData.topics ||
          parsedData.konular ||
          parsedData.name ||
          parsedData.ders ||
          parsedData.dersAdi
        ) {
          rawList = [parsedData];
        } else if (
          parsedData.questionCount ||
          parsedData.soruSayisi ||
          parsedData.answerKey ||
          parsedData.cevapAnahtari
        ) {
          rawList = [{ name: targetBook?.title || 'Genel', tests: [parsedData] }];
        }
      }

      if (!rawList || !Array.isArray(rawList) || rawList.length === 0) {
        throw new Error("Geçersiz format: JSON verisi bir 'subjects' veya 'dersler' dizisi içermelidir.");
      }

      const existingSubjects = targetBook.subjects || [];
      const existingTestsList = (bookTests || []).filter(
        (t) =>
          String(t.bookId) === String(targetBook.id) ||
          String(t.book_id) === String(targetBook.id) ||
          (toUUID(t.bookId) && toUUID(t.bookId) === toUUID(targetBook.id))
      );
      const usedExistingTestIds = new Set();
      const allTestsToSave = [];

      const genId = (prefix) =>
        `${prefix}_${Math.random().toString(36).substring(2, 9)}_${Date.now().toString(36)}_${Math.random()
          .toString(36)
          .substring(2, 7)}`;

      const updatedSubjects = JSON.parse(JSON.stringify(existingSubjects || [])).filter(
        (s) => s && s.id !== '__book_meta__'
      );

      const upsertTestIntoArray = (targetArr, formattedTest) => {
        const testIdStr = String(formattedTest.id);
        const testIdUuid = toUUID(testIdStr);
        const testNameNorm = String(formattedTest.name || '').trim().toLowerCase();

        const existingIdx = targetArr.findIndex((et) => {
          if (!et) return false;
          const etId = String(et.id || '');
          if (etId === testIdStr || (testIdUuid && (etId === testIdUuid || toUUID(etId) === testIdUuid))) {
            return true;
          }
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
        const testNameClean = String(
          testData.name || testData.testAdi || testData.test_adi || testData.title || testData.adi || `Test ${testIdx + 1}`
        ).trim();

        const testIsOpenEnded =
          testData.isOpenEnded === true ||
          testData.is_open_ended === true ||
          testData.questionType === 'acik_uclu' ||
          testData.question_type === 'acik_uclu' ||
          (targetBook.bookType === 'open_ended' && testData.questionType !== 'coktan_secmeli') ||
          testNameClean.toLowerCase().includes('açık uçlu') ||
          testNameClean.toLowerCase().includes('acik uclu') ||
          testNameClean.toLowerCase().includes('klasik');

        const questionType =
          testData.questionType || testData.question_type || (testIsOpenEnded ? 'acik_uclu' : 'coktan_secmeli');

        if (testIsOpenEnded || questionType === 'acik_uclu') hasAnyOpenEnded = true;
        else hasAnyMultipleChoice = true;

        let existingTest = null;
        if (testData.id) {
          existingTest = existingTestsList.find((t) => String(t.id) === String(testData.id));
        }
        if (!existingTest) {
          existingTest = existingTestsList.find((t) => {
            if (usedExistingTestIds.has(String(t.id))) return false;
            const nameMatch = String(t.name || '').trim().toLowerCase() === testNameClean.toLowerCase();
            if (!nameMatch) return false;
            const sMatch = String(t.subjectId || '') === String(subjectId);
            const topMatch = topicId
              ? String(t.topicId || '') === String(topicId)
              : !t.topicId || t.topicId === 'direct' || String(t.topicId) === String(subjectId);
            return sMatch && topMatch;
          });
        }
        if (!existingTest) {
          existingTest = existingTestsList.find((t) => {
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
          testId = genId('tbt');
        }

        const rawAns =
          testData.answerKey ||
          testData.answer_key ||
          testData.cevapAnahtari ||
          testData.cevap_anahtari ||
          testData.answers ||
          testData.cevaplar;
        const ansCount = rawAns
          ? Array.isArray(rawAns)
            ? rawAns.length
            : Object.keys(rawAns).filter((k) => k !== '__meta').length
          : 0;
        const qCount =
          Number(testData.questionCount || testData.question_count || testData.soruSayisi || testData.soru_sayisi) ||
          ansCount ||
          existingTest?.questionCount ||
          20;

        let detectedStartQNo =
          Number(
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
            .filter((k) => k !== '__meta' && !isNaN(Number(k)))
            .map(Number)
            .sort((a, b) => a - b);
          if (numericKeys.length > 0 && numericKeys[0] > 1) {
            detectedStartQNo = numericKeys[0];
          }
        }

        const assignedOrder =
          typeof testData.orderIndex === 'number'
            ? testData.orderIndex
            : typeof testData.order === 'number'
            ? testData.order
            : typeof existingTest?.orderIndex === 'number'
            ? existingTest.orderIndex
            : testIdx;

        const testPayload = {
          id: testId,
          bookId: String(targetBook.id),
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
              if (ans !== undefined && ans !== null && ans !== '') {
                testPayload.answerKey[String(detectedStartQNo + idx)] = String(ans);
              }
            });
          } else if (typeof rawAns === 'object') {
            Object.entries(rawAns).forEach(([k, v]) => {
              if (v !== undefined && v !== null && v !== '' && k !== '__meta') {
                testPayload.answerKey[String(k)] = String(v);
              }
            });
          } else if (typeof rawAns === 'string') {
            if (testIsOpenEnded && (rawAns.includes(',') || !/^[A-Ea-e]+$/.test(rawAns.trim()))) {
              rawAns
                .split(/[,;\s]+/)
                .filter(Boolean)
                .forEach((p, idx) => {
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
        const subjName = String(
          subjData.name || subjData.ders || subjData.dersAdi || subjData.title || subjData.subject || targetBook?.title || 'Ders'
        ).trim();
        if (!subjName) continue;

        let subject = updatedSubjects.find(
          (s) => s && s.name && s.name.toLocaleLowerCase('tr-TR') === subjName.toLocaleLowerCase('tr-TR')
        );
        if (!subject) {
          subject = { id: genId('s'), name: subjName, topics: [], tests: [] };
          updatedSubjects.push(subject);
        } else {
          if (!Array.isArray(subject.topics)) subject.topics = [];
          if (!Array.isArray(subject.tests)) subject.tests = [];
        }

        const directTestsRaw = subjData.tests || subjData.testler || subjData.Tests || subjData.denemeler || subjData.items || [];
        if (Array.isArray(directTestsRaw)) {
          directTestsRaw.forEach((testData, tIdx) => {
            const formatted = formatTestPayload(testData, subject.id, null, tIdx);
            allTestsToSave.push(formatted);
            upsertTestIntoArray(subject.tests, formatted);
          });
          subject.tests.sort((a, b) => (a.orderIndex ?? 999999) - (b.orderIndex ?? 999999));
        }

        const topicsRaw = subjData.topics || subjData.konular || subjData.uniteler || subjData.unite || [];
        if (Array.isArray(topicsRaw)) {
          for (const topicData of topicsRaw) {
            const topicName = String(
              topicData.name || topicData.konu || topicData.konuAdi || topicData.uniteAdi || topicData.title || 'Konu'
            ).trim();
            if (!topicName) continue;

            let topic = (subject.topics || []).find(
              (t) => t && t.name && t.name.toLocaleLowerCase('tr-TR') === topicName.toLocaleLowerCase('tr-TR')
            );
            if (!topic) {
              topic = { id: genId('t'), name: topicName, tests: [] };
              subject.topics.push(topic);
            } else if (!Array.isArray(topic.tests)) {
              topic.tests = [];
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

      let newBookType = targetBook.bookType || 'standard';
      if (parsedData.bookType) newBookType = parsedData.bookType;
      else if (hasAnyOpenEnded && hasAnyMultipleChoice) newBookType = 'mixed';
      else if (hasAnyOpenEnded && !hasAnyMultipleChoice) newBookType = 'open_ended';

      await updateTrackedBook(targetBook.id, {
        title: targetBook.title,
        publisher: targetBook.publisher,
        subjects: updatedSubjects,
        bookType: newBookType,
        updatedAt: new Date().toISOString()
      });

      if (allTestsToSave.length > 0) {
        await batchSaveTrackedBookTests(allTestsToSave);
      }

      showToast(`${targetBook.title} kitabına ${allTestsToSave.length} test başarıyla aktarıldı!`, 'success');
      setJsonInput('');
      setImportModal({ isOpen: false, book: null });
    } catch (error) {
      console.error(error);
      showToast('Geçersiz JSON formatı: ' + (error.message || 'Lütfen verilen örnekleri inceleyin.'), 'error');
    } finally {
      setIsImporting(false);
    }
  };

  const copyToClipboard = (key, text) => {
    try {
      navigator.clipboard.writeText(text);
    } catch {}
    setCopiedFormat(key);
    setTimeout(() => setCopiedFormat(null), 2000);
  };

  const totalTestsPool = enrichedBooks.reduce((sum, b) => sum + (b.testCount || 0), 0);
  const totalQuestionsPool = enrichedBooks.reduce((sum, b) => sum + (b.questionCount || 0), 0);
  const totalSolvedPool = enrichedBooks.reduce((sum, b) => sum + (b.solvedTestCount || 0), 0);
  const totalD = enrichedBooks.reduce((sum, b) => sum + (b.totalCorrectAnswers || 0), 0);
  const totalY = enrichedBooks.reduce((sum, b) => sum + (b.totalIncorrectAnswers || 0), 0);
  const totalChecked = totalD + totalY;
  const accuracyPct = totalChecked > 0 ? Math.round((totalD / totalChecked) * 100) : null;
  const accuracyText = accuracyPct !== null ? `%${accuracyPct}` : '—';

  return (
    <PageShell maxWidth="max-w-7xl">
      <div className="space-y-6 pb-12">
        <PageHeader
          title="Kitap & Kütüphane Stüdyosu"
          subtitle={`${enrichedBooks.length} kaynak kitap • ${totalTestsPool} test • ${totalQuestionsPool} soru envanteri`}
          icon={Library}
          iconGradient="from-indigo-500 via-violet-500 to-fuchsia-500"
          backTo={currentUser?.role === 'admin' ? '/admin' : '/teacher'}
          backLabel={currentUser?.role === 'admin' ? 'Yönetim Paneli' : 'Öğretmen Paneli'}
          actions={(
            <button
              type="button"
              onClick={() => openDialog(null)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 px-4.5 py-2.5 text-xs sm:text-sm font-black text-white shadow-lg shadow-indigo-500/25 transition hover:-translate-y-0.5 hover:brightness-105 active:scale-95"
            >
              <Plus size={17} /> Yeni Kitap Ekle
            </button>
          )}
        />

        {/* ── KPI HERO ROW ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatCard
            label="Kayıtlı Kaynak"
            value={enrichedBooks.length}
            subtext={`${tabCounts.ebook} e-kitap bağlantılı`}
            icon={BookMarked}
            tone="indigo"
          />
          <StatCard
            label="Test Havuzu"
            value={`${totalTestsPool} Test`}
            subtext={`${totalQuestionsPool} toplam soru`}
            icon={FileText}
            tone="sky"
          />
          <StatCard
            label="Tamamlanan Çözüm"
            value={`${totalSolvedPool} Çözüm`}
            subtext={totalTestsPool > 0 ? `${Math.round((totalSolvedPool / totalTestsPool) * 100)}% test aktivitesi` : 'Henüz çözüm yok'}
            icon={CheckCircle}
            tone="emerald"
          />
          <StatCard
            label="Ortalama Başarı"
            value={accuracyText}
            subtext={totalChecked > 0 ? `${totalD} Doğru • ${totalY} Yanlış` : 'Veri bekleniyor'}
            icon={Sparkles}
            tone="rose"
            progressPct={accuracyPct}
          />
        </div>

        {/* ── FILTER & STUDIO CONTROLS ── */}
        <div className="flex flex-col gap-3">
          <FilterBar
            tabs={[
              { id: 'all', label: 'Tümü', count: tabCounts.all, gradient: 'from-indigo-500 to-violet-600' },
              { id: 'standard', label: 'Standart', count: tabCounts.standard, gradient: 'from-blue-500 to-indigo-600' },
              { id: 'open_ended', label: 'Açık Uçlu', count: tabCounts.open_ended, gradient: 'from-violet-500 to-fuchsia-600' },
              { id: 'mixed', label: 'Karma', count: tabCounts.mixed, gradient: 'from-cyan-500 to-teal-600' },
              { id: 'ebook', label: 'E-Kitaplı', count: tabCounts.ebook, gradient: 'from-amber-500 to-orange-600' }
            ]}
            activeTab={activeTab}
            onTabChange={setActiveTab}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder="Kitap veya yayınevi ara..."
            chipLabel="Sırala:"
            activeChip={sortBy}
            onChipChange={setSortBy}
            chips={[
              { value: 'default', label: 'Varsayılan' },
              { value: 'tests_desc', label: 'En Çok Test' },
              { value: 'solved_desc', label: 'En Çok Çözülen' },
              { value: 'alpha', label: 'A-Z' }
            ]}
          />

          {/* Quick Grade / Level Pills + Count & View Mode Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="m-0 text-xs font-bold text-[var(--color-text-muted)]">
                <span className="font-black text-[var(--color-text)]">{visibleBooks.length}</span> kitap
                {searchQuery && ` ("${searchQuery}")`}
              </p>
              {levelOptions.length > 1 && (
                <div className="flex flex-wrap items-center gap-1 border-l border-[var(--color-border)] pl-2">
                  <button
                    type="button"
                    onClick={() => setGradeFilter('all')}
                    className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold transition ${
                      gradeFilter === 'all'
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-500'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    Tüm Seviyeler
                  </button>
                  {levelOptions.map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setGradeFilter((prev) => (prev === opt.label ? 'all' : opt.label))}
                      className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold transition ${
                        gradeFilter === opt.label
                          ? 'border-indigo-500 bg-indigo-500/15 text-indigo-500'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      {opt.label} ({opt.count})
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                  viewMode === 'grid'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <LayoutGrid size={14} /> Kart
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-extrabold transition ${
                  viewMode === 'list'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                <List size={14} /> Liste
              </button>
            </div>
          </div>
        </div>

        {/* ── MAIN BOOK COLLECTION ── */}
        {visibleBooks.length === 0 ? (
          <EmptyState
            icon={searchQuery || activeTab !== 'all' || gradeFilter !== 'all' ? '🔍' : '📚'}
            title={searchQuery || activeTab !== 'all' || gradeFilter !== 'all' ? 'Eşleşen Kitap Bulunamadı' : 'Henüz Kitap Eklenmemiş'}
            description={
              searchQuery || activeTab !== 'all' || gradeFilter !== 'all'
                ? 'Arama veya filtre kriterlerini temizleyip yeniden deneyin.'
                : 'Takip edilecek fiziksel soru bankalarını, e-kitap linklerini ve toplu cevap anahtarlarını buradan ekleyin.'
            }
            actionLabel={searchQuery || activeTab !== 'all' || gradeFilter !== 'all' ? 'Filtreleri Temizle' : 'İlk Kitabı Ekle'}
            onAction={() => {
              if (searchQuery || activeTab !== 'all' || gradeFilter !== 'all') {
                setSearchQuery('');
                setActiveTab('all');
                setGradeFilter('all');
              } else {
                openDialog(null);
              }
            }}
          />
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {visibleBooks.map((book) => {
              const meta = BOOK_TYPE_META[book.bookType] || BOOK_TYPE_META.standard;
              const hasPdf = Boolean(book.pdfUrl && String(book.pdfUrl).trim());
              const isDropdownOpen = activeDropdown === book.id;

              return (
                <article
                  key={book.id}
                  className="group relative flex flex-col overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 shadow-sm backdrop-blur-md transition-all duration-200 hover:-translate-y-1 hover:border-indigo-500/40 hover:shadow-xl hover:shadow-indigo-500/10"
                >
                  {/* Signature 3D Spine Accent Strip */}
                  <div className={`h-1.5 w-full bg-gradient-to-r ${meta.spineGradient}`} />

                  <div className="flex flex-1 flex-col p-5">
                    {/* Card Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <div
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${meta.iconBg}`}
                        >
                          <BookOpen size={20} />
                        </div>
                        <div className="min-w-0">
                          <h3 className="m-0 line-clamp-2 text-base font-black leading-snug text-[var(--color-text)] group-hover:text-indigo-500 transition-colors">
                            {book.title}
                          </h3>
                          <p className="mt-0.5 truncate text-xs font-bold text-[var(--color-text-muted)]">
                            {book.publisher || 'Yayınevi belirtilmedi'}
                          </p>
                        </div>
                      </div>

                      {/* Overflow Menu */}
                      <div className="relative shrink-0" ref={isDropdownOpen ? dropdownRef : null}>
                        <button
                          type="button"
                          onClick={() => setActiveDropdown(isDropdownOpen ? null : book.id)}
                          aria-label="Kitap menüsü"
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-[var(--color-text)]"
                        >
                          <MoreVertical size={16} />
                        </button>

                        {isDropdownOpen && (
                          <div className="absolute right-0 top-full z-30 mt-1.5 w-44 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-2xl">
                            <button
                              type="button"
                              onClick={() => openDialog(book)}
                              className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-[var(--color-text)] transition hover:bg-[var(--color-surface-hover)]"
                            >
                              <Edit size={14} className="text-indigo-500" /> Bilgileri Düzenle
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveDropdown(null);
                                setJsonInput('');
                                setImportModal({ isOpen: true, book });
                              }}
                              className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-[var(--color-text)] transition hover:bg-[var(--color-surface-hover)]"
                            >
                              <FileJson size={14} className="text-sky-500" /> JSON İçe Aktar
                            </button>
                            <div className="my-1 border-t border-[var(--color-border)]" />
                            <button
                              type="button"
                              onClick={() => {
                                setActiveDropdown(null);
                                setBookToDelete(book);
                              }}
                              className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-rose-500 transition hover:bg-rose-500/10"
                            >
                              <Trash2 size={14} /> Kitabı Sil
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Format & Feature Badges */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${meta.badgeClass}`}
                      >
                        {meta.shortLabel}
                      </span>
                      {book.bookType !== 'open_ended' && book.bookType !== 'mixed' && (
                        <span className="inline-flex items-center rounded-full border border-sky-500/25 bg-sky-500/10 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-600 dark:text-sky-300">
                          {book.optionCount === 4 ? '4 Şık (A-D)' : '5 Şık (A-E)'}
                        </span>
                      )}
                      {hasPdf && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-600 dark:text-amber-300">
                          {book.hideAnswerKey !== false ? <Lock size={10} /> : <ExternalLink size={10} />}
                          E-Kitap
                        </span>
                      )}
                    </div>

                    {/* Crisp 3-Column Metrics Strip */}
                    <div className="mt-4 grid grid-cols-3 divide-x divide-[var(--color-border)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/60 p-3 text-center">
                      <div className="px-1">
                        <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-muted)]">
                          <Layers size={11} /> Ders
                        </div>
                        <div className="mt-0.5 text-base font-black text-[var(--color-text)]">
                          {book.subjectCount || 0}
                        </div>
                      </div>
                      <div className="px-1">
                        <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-muted)]">
                          <FileText size={11} /> Test
                        </div>
                        <div className="mt-0.5 text-base font-black text-sky-500">
                          {book.testCount || 0}
                        </div>
                      </div>
                      <div className="px-1">
                        <div className="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wide text-[var(--color-text-muted)]">
                          <HelpCircle size={11} /> Soru
                        </div>
                        <div className="mt-0.5 text-base font-black text-indigo-500">
                          {book.questionCount || 0}
                        </div>
                      </div>
                    </div>

                    {/* Performance Bar (Only when solved submissions exist) */}
                    {book.solvedTestCount > 0 ? (
                      <div className="mt-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-3">
                        <div className="flex items-center justify-between text-[11px] font-extrabold">
                          <span className="text-[var(--color-text-muted)]">
                            <strong className="text-[var(--color-text)]">{book.solvedTestCount}</strong> çözüm kaydı
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="text-emerald-500">{book.totalCorrectAnswers}D</span>
                            <span className="text-rose-500">{book.totalIncorrectAnswers}Y</span>
                            {book.accuracyPct !== null && (
                              <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-300">
                                %{book.accuracyPct}
                              </span>
                            )}
                          </div>
                        </div>
                        {book.accuracyPct !== null && (
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-bg)]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-teal-500 transition-all duration-500"
                              style={{ width: `${book.accuracyPct}%` }}
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 rounded-2xl border border-dashed border-[var(--color-border)] px-3 py-2 text-center text-[11px] font-semibold text-[var(--color-text-muted)]">
                        Henüz çözülmüş test kaydı bulunmuyor
                      </div>
                    )}

                    {/* Action Dock */}
                    <div className="mt-auto pt-4 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigate(`/books/${book.id}`)}
                        className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2.5 text-xs sm:text-sm font-black text-white shadow-md shadow-indigo-500/20 transition hover:brightness-110 active:scale-95"
                      >
                        İçerik Yönet <ArrowRight size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewBook(book)}
                        title="İçindekileri Hızlı Önizle"
                        className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] transition hover:border-indigo-400 hover:text-indigo-500 active:scale-95"
                      >
                        <Eye size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/student/books/${book.id}?fromTeacher=true`)}
                        title="Öğrenci Görünümü & Çözüm Ekranı"
                        className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-500 transition hover:bg-emerald-500/20 active:scale-95"
                      >
                        <GraduationCap size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setJsonInput('');
                          setImportModal({ isOpen: true, book });
                        }}
                        title="JSON İle Toplu İçerik Ekle"
                        className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] transition hover:border-indigo-400 hover:text-indigo-500 active:scale-95"
                      >
                        <FileJson size={16} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* ── LIST / COMPACT TABLE VIEW ── */
          <div className="overflow-x-auto rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 shadow-sm backdrop-blur-md">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                  <th className="px-5 py-3.5">Kitap &amp; Yayınevi</th>
                  <th className="px-4 py-3.5">Format</th>
                  <th className="px-4 py-3.5 text-center">Ders / Test / Soru</th>
                  <th className="px-4 py-3.5 text-center">Çözüm &amp; Başarı</th>
                  <th className="px-5 py-3.5 text-right">İşlemler</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)] text-sm">
                {visibleBooks.map((book) => {
                  const meta = BOOK_TYPE_META[book.bookType] || BOOK_TYPE_META.standard;
                  const hasPdf = Boolean(book.pdfUrl && String(book.pdfUrl).trim());
                  return (
                    <tr key={book.id} className="transition hover:bg-[var(--color-surface-hover)]/60">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white ${meta.iconBg}`}>
                            <BookOpen size={16} />
                          </div>
                          <div>
                            <div className="font-black text-[var(--color-text)]">{book.title}</div>
                            <div className="text-xs font-semibold text-[var(--color-text-muted)]">
                              {book.publisher} {hasPdf ? '• E-Kitaplı' : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${meta.badgeClass}`}>
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs font-extrabold text-[var(--color-text)]">
                        {book.subjectCount} Ders • <span className="text-sky-500">{book.testCount} Test</span> • <span className="text-indigo-500">{book.questionCount} Soru</span>
                      </td>
                      <td className="px-4 py-3.5 text-center text-xs font-extrabold">
                        {book.solvedTestCount > 0 ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-1 text-emerald-500">
                            {book.solvedTestCount} çözüm ({book.accuracyPct !== null ? `%${book.accuracyPct}` : '—'})
                          </span>
                        ) : (
                          <span className="text-[var(--color-text-muted)]">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/books/${book.id}`)}
                            className="cursor-pointer rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-black text-white transition hover:bg-indigo-500"
                          >
                            Yönet →
                          </button>
                          <button
                            type="button"
                            onClick={() => setPreviewBook(book)}
                            title="İçindekileri Hızlı Önizle"
                            className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 text-[var(--color-text-muted)] hover:text-indigo-500"
                          >
                            <Eye size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/student/books/${book.id}?fromTeacher=true`)}
                            title="Öğrenci Görünümü"
                            className="cursor-pointer rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-1.5 text-emerald-500 hover:bg-emerald-500/20"
                          >
                            <GraduationCap size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setJsonInput('');
                              setImportModal({ isOpen: true, book });
                            }}
                            title="JSON İçe Aktar"
                            className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 text-[var(--color-text-muted)] hover:text-indigo-500"
                          >
                            <FileJson size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDialog(book)}
                            title="Düzenle"
                            className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 text-[var(--color-text-muted)] hover:text-indigo-500"
                          >
                            <Edit size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setBookToDelete(book)}
                            title="Sil"
                            className="cursor-pointer rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── NEW / EDIT BOOK STUDIO MODAL ── */}
        <Modal
          isOpen={isDialogOpen}
          onClose={() => setIsDialogOpen(false)}
          title={editingBook ? 'Kitabı Düzenle' : 'Yeni Kaynak Kitap Oluştur'}
          subtitle={editingBook ? 'Kitap metadata ve optik ayarlarını güncelleyin.' : 'Soru bankanızı, optik şık tipini ve varsa e-kitap URL bilgisini tanımlayın.'}
          icon={BookMarked}
          iconGradient="from-indigo-500 via-violet-500 to-fuchsia-500"
          maxWidth="max-w-xl"
          footer={(
            <>
              <button
                type="button"
                onClick={() => setIsDialogOpen(false)}
                className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs sm:text-sm font-bold text-[var(--color-text)] transition hover:bg-[var(--color-surface-hover)]"
              >
                İptal
              </button>
              <button
                type="button"
                disabled={isSavingBook}
                onClick={handleAddOrUpdateBook}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-xs sm:text-sm font-black text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110 disabled:opacity-60"
              >
                {editingBook ? <Check size={15} /> : <Plus size={15} />}
                {isSavingBook ? 'Kaydediliyor...' : editingBook ? 'Değişiklikleri Kaydet' : 'Kitabı Oluştur'}
              </button>
            </>
          )}
        >
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-muted)]">
                  Kitap Adı *
                </label>
                <input
                  type="text"
                  value={newBook.title}
                  onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                  placeholder="Örn: 8. Sınıf LGS Matematik Soru Bankası"
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-bold text-[var(--color-text)] outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-muted)]">
                  Yayınevi *
                </label>
                <input
                  type="text"
                  value={newBook.publisher}
                  onChange={(e) => setNewBook({ ...newBook, publisher: e.target.value })}
                  placeholder="Örn: Hiperzeka, Çap, Hız..."
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-bold text-[var(--color-text)] outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-muted)]">
                Kitap Soru Tipi
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { id: 'standard', emoji: '🔘', title: 'Standart', desc: 'Çoktan seçmeli' },
                  { id: 'open_ended', emoji: '✍️', title: 'Açık Uçlu', desc: 'Klasik / sayısal' },
                  { id: 'mixed', emoji: '🔀', title: 'Karma', desc: 'ÇS + açık uçlu' }
                ].map((opt) => {
                  const selected = newBook.bookType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNewBook({ ...newBook, bookType: opt.id })}
                      className={`flex cursor-pointer flex-col items-start rounded-2xl border p-3 text-left transition ${
                        selected
                          ? 'border-indigo-500 bg-indigo-500/12 shadow-xs'
                          : 'border-[var(--color-border)] bg-[var(--color-surface-hover)] hover:border-indigo-400/50'
                      }`}
                    >
                      <span className="text-base">{opt.emoji}</span>
                      <span className="mt-1 text-xs font-black text-[var(--color-text)]">{opt.title}</span>
                      <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">{opt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {newBook.bookType !== 'open_ended' && (
              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-muted)]">
                  Optik Şık Sayısı
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { count: 4, label: '4 Şık (A-D)', sub: 'İlkokul / Ortaokul / LGS' },
                    { count: 5, label: '5 Şık (A-E)', sub: 'Lise / TYT-AYT' }
                  ].map((opt) => {
                    const selected = Number(newBook.optionCount) === opt.count;
                    return (
                      <button
                        key={opt.count}
                        type="button"
                        onClick={() => setNewBook({ ...newBook, optionCount: opt.count })}
                        className={`flex cursor-pointer items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition ${
                          selected
                            ? 'border-emerald-500 bg-emerald-500/12'
                            : 'border-[var(--color-border)] bg-[var(--color-surface-hover)] hover:border-emerald-400/50'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-black text-[var(--color-text)]">{opt.label}</div>
                          <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">{opt.sub}</div>
                        </div>
                        {selected && <CheckCircle size={16} className="text-emerald-500" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-muted)]">
                  PDF / E-Kitap Linki (İsteğe Bağlı)
                </label>
                {detectPdfPlatform(newBook.pdfUrl) && (
                  <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-extrabold text-indigo-500">
                    ✓ {detectPdfPlatform(newBook.pdfUrl)}
                  </span>
                )}
              </div>
              <input
                type="url"
                value={newBook.pdfUrl || ''}
                onChange={(e) => setNewBook({ ...newBook, pdfUrl: e.target.value })}
                placeholder="https://drive.google.com/... veya https://www.ataekitap.com/.../index.html"
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-medium text-[var(--color-text)] outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="flex flex-col gap-3 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-3.5">
              <label className="flex cursor-pointer items-start gap-2.5 m-0">
                <input
                  type="checkbox"
                  checked={newBook.hideAnswerKey !== false}
                  onChange={(e) => setNewBook({ ...newBook, hideAnswerKey: e.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-indigo-600 cursor-pointer shrink-0"
                />
                <div>
                  <div className="text-xs font-black text-[var(--color-text)]">
                    🔒 Cevap Anahtarını Öğrencilerden Gizle
                  </div>
                  <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
                    Öğrenciler e-kitapta soru çözerken kitabın sonundaki cevap anahtarı sayfalarına geçemez.
                  </div>
                </div>
              </label>

              <div>
                <label className="mb-1 block text-[11px] font-extrabold text-[var(--color-text-muted)]">
                  Son Sayfa Sınırı (İsteğe Bağlı)
                </label>
                <input
                  type="number"
                  value={newBook.maxPage ?? ''}
                  onChange={(e) => setNewBook({ ...newBook, maxPage: e.target.value })}
                  placeholder="Örn: 277 (Boş bırakılırsa otomatik tespit edilir)"
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>
        </Modal>

        {/* ── JSON IMPORT STUDIO MODAL ── */}
        <Modal
          isOpen={importModal.isOpen}
          onClose={() => setImportModal({ isOpen: false, book: null })}
          title="Toplu JSON İçerik İçe Aktar"
          subtitle={importModal.book ? `${importModal.book.title} • Ders, ünite, test ve cevap anahtarlarını tek adımda yükleyin.` : ''}
          icon={FileJson}
          iconGradient="from-sky-500 to-indigo-600"
          maxWidth="max-w-2xl"
          footer={(
            <div className="flex w-full items-center justify-between gap-2">
              <div>
                {jsonPreview && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold ${
                      jsonPreview.valid
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-rose-500/15 text-rose-500'
                    }`}
                  >
                    {jsonPreview.valid
                      ? `✓ Hazır: ${jsonPreview.subjects} Ders • ${jsonPreview.topics} Konu • ${jsonPreview.tests} Test`
                      : `⚠️ ${jsonPreview.error}`}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setImportModal({ isOpen: false, book: null })}
                  className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs sm:text-sm font-bold text-[var(--color-text)]"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  disabled={isImporting || !jsonInput.trim()}
                  onClick={handleImportJson}
                  className="cursor-pointer rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 py-2 text-xs sm:text-sm font-black text-white shadow-md shadow-emerald-500/25 transition hover:brightness-110 disabled:opacity-50"
                >
                  {isImporting ? 'Aktarılıyor...' : 'Verileri Aktar'}
                </button>
              </div>
            </div>
          )}
        >
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-black text-sky-600 dark:text-sky-400">
                  <AlertCircle size={15} /> Hazır JSON Şablonları
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const sampleCode = SAMPLE_JSON_FORMATS[sampleFormatTab];
                    copyToClipboard(sampleFormatTab, sampleCode);
                    setJsonInput(sampleCode);
                  }}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-sm"
                >
                  {copiedFormat === sampleFormatTab ? <Check size={13} /> : <Copy size={13} />}
                  {copiedFormat === sampleFormatTab ? 'Kopyalandı & Yapıştırıldı' : 'Şablonu Kullan'}
                </button>
              </div>

              <div className="mb-3 flex flex-wrap gap-1.5">
                {[
                  { id: 'standard', label: '📘 3 Kademeli (Ders > Konu > Test)' },
                  { id: 'direct', label: '📗 2 Kademeli (Ders > Test)' },
                  { id: 'open_ended', label: '✍️ Açık Uçlu' },
                  { id: 'mixed', label: '🔀 Karma' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSampleFormatTab(tab.id)}
                    className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-[11px] font-extrabold transition ${
                      sampleFormatTab === tab.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <pre className="m-0 max-h-40 overflow-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 font-mono text-[11px] text-sky-600 dark:text-sky-400">
                {SAMPLE_JSON_FORMATS[sampleFormatTab]}
              </pre>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wide text-[var(--color-text-muted)]">
                JSON Verisini Buraya Yapıştırın
              </label>
              <textarea
                autoFocus
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='Yukarıdaki "Şablonu Kullan" butonuna basıp düzenleyebilir veya kendi JSON verinizi yapıştırabilirsiniz...'
                spellCheck={false}
                rows={8}
                className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 font-mono text-xs text-[var(--color-text)] outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </Modal>

        {/* ── QUICK OUTLINE PREVIEW MODAL ── */}
        <Modal
          isOpen={Boolean(previewBook)}
          onClose={() => setPreviewBook(null)}
          title={previewBook?.title || 'Kitap Önizleme'}
          subtitle={`${previewBook?.publisher || 'Yayınevi'} • ${previewBook?.subjectCount || 0} Ders • ${previewBook?.topicCount || 0} Konu • ${previewBook?.testCount || 0} Test`}
          icon={Eye}
          iconGradient="from-sky-500 to-indigo-600"
          maxWidth="max-w-2xl"
          footer={previewBook && (
            <div className="flex flex-wrap items-center justify-end gap-2 w-full">
              <button
                type="button"
                onClick={() => setPreviewBook(null)}
                className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-bold text-[var(--color-text)]"
              >
                Kapat
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetId = previewBook.id;
                  setPreviewBook(null);
                  navigate(`/student/books/${targetId}?fromTeacher=true`);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-4 py-2 text-xs font-black text-emerald-600 dark:text-emerald-300"
              >
                <GraduationCap size={14} /> Öğrenci Görünümü
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetId = previewBook.id;
                  setPreviewBook(null);
                  navigate(`/books/${targetId}`);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-black text-white shadow-sm"
              >
                İçerik Stüdyosunda Aç <ArrowRight size={14} />
              </button>
            </div>
          )}
        >
          {previewBook && (
            <div className="flex flex-col gap-3">
              {(previewBook.subjects || []).filter((s) => s && s.id !== '__book_meta__').length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[var(--color-border)] p-6 text-center text-xs font-semibold text-[var(--color-text-muted)]">
                  Bu kitaba henüz ders/konu yapısı eklenmemiş.
                </div>
              ) : (
                (previewBook.subjects || [])
                  .filter((s) => s && s.id !== '__book_meta__')
                  .map((subj) => {
                    const topics = Array.isArray(subj.topics) ? subj.topics : [];
                    const directCount = Array.isArray(subj.tests) ? subj.tests.length : 0;
                    return (
                      <div
                        key={subj.id}
                        className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)]/60 p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-black text-[var(--color-text)]">{subj.name}</span>
                          <span className="rounded-full bg-indigo-500/12 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-500">
                            {topics.length > 0 ? `${topics.length} Konu` : `${directCount} Direkt Test`}
                          </span>
                        </div>
                        {topics.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {topics.map((tp) => (
                              <span
                                key={tp.id}
                                className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-text)]"
                              >
                                <ChevronRight size={11} className="text-indigo-500" />
                                {tp.name}
                                {Array.isArray(tp.tests) && tp.tests.length > 0 && (
                                  <span className="text-[10px] text-[var(--color-text-muted)]">({tp.tests.length})</span>
                                )}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          )}
        </Modal>

        {/* ── DELETE CONFIRMATION MODAL ── */}
        <Modal
          isOpen={Boolean(bookToDelete)}
          onClose={() => setBookToDelete(null)}
          title="Kitabı Sil"
          subtitle={bookToDelete ? `"${bookToDelete.title}" kalıcı olarak silinecek.` : ''}
          icon={AlertTriangle}
          iconGradient="from-rose-500 to-red-600"
          maxWidth="max-w-md"
          footer={(
            <>
              <button
                type="button"
                onClick={() => setBookToDelete(null)}
                className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs sm:text-sm font-bold text-[var(--color-text)]"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={confirmDeleteBook}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-rose-500 to-red-600 px-5 py-2 text-xs sm:text-sm font-black text-white shadow-md shadow-rose-500/25 disabled:opacity-60"
              >
                {isDeleting ? 'Siliniyor...' : 'Evet, Kitabı Sil'}
              </button>
            </>
          )}
        >
          <p className="m-0 text-sm font-medium leading-relaxed text-[var(--color-text-muted)]">
            Bu işlem kitaba bağlı <strong className="text-[var(--color-text)]">{bookToDelete?.testCount || 0} test</strong> ve
            cevap anahtarı kaydını kalıcı olarak kaldırır. Devam etmek istiyor musunuz?
          </p>
        </Modal>
      </div>
    </PageShell>
  );
}
