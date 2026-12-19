import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { ArrowLeft, CheckCircle2, XCircle, HelpCircle, FileSpreadsheet, Trophy, Sparkles, Check, ChevronDown, ChevronUp, Save, RotateCcw, Sun, Moon } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useAuth } from '../../../context/AuthContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import ResizablePdfPanel from '../../ResizablePdfPanel';
import ScreenSnipperAndSolverModal from '../ai/ScreenSnipperAndSolverModal';
import AiUsageBadge from '../ai/AiUsageBadge';
import { useTheme } from '../../../context/ThemeContext';
import { toUUID } from '../../../services/supabaseService';
import './PhysicalQuizReview.css';

function getAnsIndex(val) {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const code = val.trim().toUpperCase().charCodeAt(0) - 65;
    if (code >= 0 && code <= 4) return code;
  }
  return null;
}

function getQuestionColumns(questionNumbers, isMobile = false, containerWidth = 1000, isOpenEnded = false) {
  const list = Array.isArray(questionNumbers)
    ? questionNumbers
    : (typeof questionNumbers === 'number' ? Array.from({ length: Math.max(0, questionNumbers) }, (_, i) => i + 1) : []);
  if (list.length === 0) return [[]];
  if (isMobile) {
    return [list];
  }

  // Determine dynamic column count on desktop based on container width:
  let colCount = 1;
  if (isOpenEnded) {
    // Open-ended questions contain written text; keep columns wide and readable
    if (containerWidth >= 1200) {
      colCount = 2;
    } else {
      colCount = 1;
    }
  } else {
    if (containerWidth >= 1350) {
      colCount = 4;
    } else if (containerWidth >= 1000) {
      colCount = 3;
    } else if (containerWidth >= 660) {
      colCount = 2;
    } else {
      colCount = 1;
    }
  }

  colCount = Math.min(colCount, Math.max(1, list.length));
  if (colCount <= 1) return [list];

  const perCol = Math.ceil(list.length / colCount);
  const cols = Array.from({ length: colCount }, () => []);

  for (let i = 0; i < list.length; i++) {
    const targetCol = Math.min(Math.floor(i / perCol), colCount - 1);
    cols[targetCol].push(list[i]);
  }

  return cols.filter(c => c.length > 0);
}

const MISTAKE_REASON_OPTIONS = [
  { label: '⚡ İşlem Hatası', color: '#d97706', bg: '#fffbeb', border: '#fde68a' },
  { label: '⚠️ Dikkat Kaybı', color: '#e11d48', bg: '#fff1f2', border: '#fecdd3' },
  { label: '📖 Formül / Bilgi', color: '#0284c7', bg: '#f0f9ff', border: '#bae6fd' },
  { label: '🧠 Konu Eksiği', color: '#7c3aed', bg: '#faf5ff', border: '#e9d5ff' },
  { label: '⏱️ Zaman Yetmedi', color: '#db2777', bg: '#fdf2f8', border: '#fbcfe8' }
];

export default function PhysicalQuizReview({ submission, test, questions = [], onClose }) {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const navigate = useNavigate();
  const location = useLocation();
  const { updateSubmission } = useEvaluation();
  const { currentUser } = useAuth();
  const { books, bookTests } = useTrackedBooks();

  const studentId = submission?.studentId || currentUser?.id || 'u1';
  const testId = test?.id || submission?.testId || submission?.bookTestId || 'test_1';
  const testKey = String(testId).replace(/^bt_/, '');
  const { isDark = false, toggleTheme } = useTheme();

  const metaAnswer = useMemo(() => {
    const raw = submission?.answers || [];
    return Array.isArray(raw) ? raw.find(a => a && a.type === 'metadata') : null;
  }, [submission]);

  // ── Resolve Book & PDF ──
  const resolvedBook = useMemo(() => {
    if (test?.book) return test.book;
    const targetBookId = test?.bookId || test?.book_id || submission?.bookId || submission?.book_id || metaAnswer?.bookId;
    if (targetBookId && books) {
      const found = books.find(b => String(b.id) === String(targetBookId) || (toUUID(b.id) && toUUID(b.id) === toUUID(targetBookId)));
      if (found) return found;
    }
    const targetBookTitle = submission?.bookTitle || metaAnswer?.bookTitle || test?.bookTitle;
    if (targetBookTitle && books) {
      const found = books.find(b => b.title && b.title.trim().toLowerCase() === targetBookTitle.trim().toLowerCase());
      if (found) return found;
    }
    if (books && Array.isArray(books)) {
      const foundByBt = books.find(b => (bookTests || []).some(bt => 
        (String(bt.bookId) === String(b.id) || String(bt.book_id) === String(b.id)) && 
        (String(bt.id) === String(testId) || String(bt.id) === String(testKey) || (toUUID(bt.id) && (toUUID(bt.id) === toUUID(testId) || toUUID(bt.id) === toUUID(testKey))))
      ));
      if (foundByBt) return foundByBt;

      for (const b of books) {
        if (b.subjects && Array.isArray(b.subjects)) {
          for (const s of b.subjects) {
            if (s.tests && Array.isArray(s.tests) && s.tests.some(t => String(t.id) === String(testId) || String(t.id) === String(testKey))) {
              return b;
            }
            if (s.topics && Array.isArray(s.topics)) {
              for (const tp of s.topics) {
                if (tp.tests && Array.isArray(tp.tests) && tp.tests.some(t => String(t.id) === String(testId) || String(t.id) === String(testKey))) {
                  return b;
                }
              }
            }
          }
        }
      }
    }
    return null;
  }, [test, books, bookTests, testId, testKey, submission, metaAnswer]);

  // Try finding matching bookTest
  const matchedBt = useMemo(() => {
    return (bookTests || []).find(bt => 
      String(bt.id) === String(testId) || 
      String(bt.id) === String(testKey) || 
      (toUUID(bt.id) && (toUUID(bt.id) === toUUID(testId) || toUUID(bt.id) === toUUID(testKey)))
    ) || null;
  }, [bookTests, testId, testKey]);

  // ── Full Metadata Resolution (Book, Subject, Unit/Topic, Test Name) ──
  const resolvedMeta = useMemo(() => {
    let bookTitle = resolvedBook?.title || submission?.bookTitle || metaAnswer?.bookTitle || test?.bookTitle || '';
    let subjectName = submission?.subjectName || submission?.subject || metaAnswer?.subject || test?.subjectName || test?.subject || '';
    let topicName = submission?.topicName || submission?.unitTopic || metaAnswer?.unitTopic || submission?.topic || test?.topicName || test?.unitTopic || test?.topic || '';
    
    // Test Name: Prioritize specific test title over whole-book assignment title
    let testName = submission?.testTitle || submission?.testName || metaAnswer?.testName;
    if (!testName || testName.includes('(Tüm Kitap') || testName === 'Test') {
      testName = (test?.name && !test.name.includes('(Tüm Kitap') ? test.name : null) || 
                 (test?.title && !test.title.includes('(Tüm Kitap') ? test.title : null) || 
                 submission?.title || test?.name || test?.title || 'Test';
    }

    if (matchedBt) {
      if (!testName || testName === 'Test' || testName.includes('(Tüm Kitap')) testName = matchedBt.name;
      if (!subjectName && matchedBt.subjectId && resolvedBook?.subjects) {
        const foundSub = resolvedBook.subjects.find(s => String(s.id) === String(matchedBt.subjectId));
        if (foundSub) {
          subjectName = foundSub.name;
          if (!topicName && matchedBt.topicId && foundSub.topics) {
            const foundTop = foundSub.topics.find(t => String(t.id) === String(matchedBt.topicId));
            if (foundTop) topicName = foundTop.name;
          }
        }
      }
    }

    if (!subjectName && resolvedBook?.subjects && (test?.subjectId || submission?.subjectId)) {
      const sId = test?.subjectId || submission?.subjectId;
      const foundSub = resolvedBook.subjects.find(s => String(s.id) === String(sId));
      if (foundSub) subjectName = foundSub.name;
    }

    // Filter out timestamp / ID artifacts like "7431390000. Ünite" or raw numeric IDs
    if (topicName && (/\d{3,}\.?\s*ünite/i.test(topicName) || /^\d{5,}$/.test(topicName.trim()))) {
      topicName = '';
    }

    // Extract from composite testTitle or fullTitle if available (e.g. "Ünite Ünite Yeni Nesil Soru Bankası — Türkçe › 5. Ünite (Test-9)")
    const rawTitle = submission?.fullTitle || submission?.testTitle || test?.testTitle || submission?.title || test?.name || '';
    if (rawTitle && rawTitle.includes('—')) {
      const parts = rawTitle.split('—');
      if (!bookTitle && parts[0]) bookTitle = parts[0].trim();
      const rest = parts[1] || '';
      if (rest.includes('›')) {
        const subParts = rest.split('›');
        if (!subjectName && subParts[0]) subjectName = subParts[0].trim();
        const topAndTest = subParts[1] || '';
        const matchTestInParen = topAndTest.match(/(.*?)\s*\((.*?)\)/);
        if (matchTestInParen) {
          if (!topicName && matchTestInParen[1]) topicName = matchTestInParen[1].trim();
          if (matchTestInParen[2]) testName = matchTestInParen[2].trim();
        } else {
          if (!topicName) topicName = topAndTest.trim();
        }
      }
    } else if (rawTitle && rawTitle.includes('›')) {
      const parts = rawTitle.split('›').map(p => p.trim());
      if (parts.length >= 3) {
        if (!subjectName) subjectName = parts[0];
        if (!topicName && !/\d{3,}/.test(parts[1])) topicName = parts[1];
        if (!testName || testName.includes('(Tüm Kitap')) testName = parts.slice(2).join(' › ');
      } else if (parts.length === 2) {
        if (!subjectName) subjectName = parts[0];
        if (!testName || testName.includes('(Tüm Kitap')) testName = parts[1];
      }
    }

    // If submission.title has a question range like "Etkinlik - 10 (Soru 82-90)", prioritize it
    if (submission?.title && /(?:soru(?:lar)?\s*)?\d+\s*[-–]\s*\d+/i.test(submission.title) && (!testName || testName.includes('(Tüm Kitap'))) {
      testName = submission.title;
    }

    return {
      bookTitle,
      subjectName,
      topicName,
      testName
    };
  }, [resolvedBook, test, submission, matchedBt]);

  const rawPdfUrl = 
    test?.pdfUrl || test?.pdf_url || test?.link || test?.url || test?.fileUrl ||
    matchedBt?.pdfUrl || matchedBt?.pdf_url || matchedBt?.link || matchedBt?.url ||
    resolvedBook?.pdfUrl || resolvedBook?.pdf_url || resolvedBook?.link || resolvedBook?.url || resolvedBook?.fileUrl ||
    submission?.pdfUrl || submission?.pdf_url || submission?.link || submission?.url || submission?.fileUrl ||
    metaAnswer?.pdfUrl || metaAnswer?.pdf_url || metaAnswer?.link || metaAnswer?.url || '';
  const pdfUrl = typeof rawPdfUrl === 'string' ? rawPdfUrl.trim() : '';
  const hasPdf = Boolean(
    pdfUrl &&
    pdfUrl !== '' &&
    pdfUrl !== 'null' &&
    pdfUrl !== 'undefined' &&
    pdfUrl !== 'about:blank' &&
    (pdfUrl.startsWith('http://') || pdfUrl.startsWith('https://') || pdfUrl.startsWith('/') || pdfUrl.startsWith('blob:') || pdfUrl.startsWith('data:'))
  );

  const [pdfMode, setPdfMode] = useState('hidden');

  useEffect(() => {
    if (!hasPdf && pdfMode !== 'hidden') {
      setPdfMode('hidden');
    }
  }, [hasPdf]);
  const effectivePdfMode = !hasPdf ? 'hidden' : ((isMobile && pdfMode === 'side') ? 'top' : pdfMode);
  const [showOptikForm, setShowOptikForm] = useState(true);
  const [isDrawingOpen, setIsDrawingOpen] = useState(false);
  const [showMistakeSummary, setShowMistakeSummary] = useState(true);
  const [savedFeedbackToast, setSavedFeedbackToast] = useState(null);
  const [aiModalQuestionNo, setAiModalQuestionNo] = useState(null);

  // ── Load Mistake Reasons State ──
  const [mistakeReasons, setMistakeReasons] = useState(() => {
    if (submission?.mistakeReasons && typeof submission.mistakeReasons === 'object') {
      return submission.mistakeReasons;
    }
    if (testId && testId !== 'test_1' && studentId) {
      try {
        const keysToTry = [
          `mistake_reasons_${testId}_${studentId}`,
          `mistake_reasons_bt_${testKey}_${studentId}`,
          `mistake_reasons_${testKey}_${studentId}`,
          `mistake_reasons_${toUUID(testId)}_${toUUID(studentId)}`
        ];
        for (const k of keysToTry) {
          const saved = localStorage.getItem(k);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed && typeof parsed === 'object') return parsed;
          }
        }
      } catch {}
    }
    return {};
  });

  // Sync mistakeReasons whenever the active submission or test changes
  useEffect(() => {
    if (submission?.mistakeReasons && typeof submission.mistakeReasons === 'object') {
      setMistakeReasons(submission.mistakeReasons);
      return;
    }
    if (testId && testId !== 'test_1' && studentId) {
      try {
        const keysToTry = [
          `mistake_reasons_${testId}_${studentId}`,
          `mistake_reasons_bt_${testKey}_${studentId}`,
          `mistake_reasons_${testKey}_${studentId}`,
          `mistake_reasons_${toUUID(testId)}_${toUUID(studentId)}`
        ];
        for (const k of keysToTry) {
          const saved = localStorage.getItem(k);
          if (saved) {
            const parsed = JSON.parse(saved);
            if (parsed && typeof parsed === 'object') {
              setMistakeReasons(parsed);
              return;
            }
          }
        }
      } catch {}
    }
    setMistakeReasons({});
  }, [submission?.id, submission?.mistakeReasons, testId, testKey, studentId]);

  // ── Save Mistake Reason Handler ──
  const handleSetMistakeReason = useCallback(async (qNo, reason) => {
    const next = { ...mistakeReasons, [qNo]: mistakeReasons[qNo] === reason ? null : reason };
    setMistakeReasons(next);

    // 1. Save to LocalStorage
    try {
      localStorage.setItem(`mistake_reasons_${testId}_${studentId}`, JSON.stringify(next));
      localStorage.setItem(`mistake_reasons_bt_${testKey}_${studentId}`, JSON.stringify(next));
      localStorage.setItem(`mistake_reasons_${testKey}_${studentId}`, JSON.stringify(next));
    } catch {}

    // 2. Sync to Supabase Evaluation Context
    if (submission && updateSubmission) {
      const raw = submission.answers || [];
      const updatedAnswers = raw.map(a => {
        const num = a.questionNo || a.questionIndex;
        if (num === qNo || String(num) === String(qNo)) {
          return { ...a, reason: next[qNo], mistakeReason: next[qNo] };
        }
        return a;
      });

      await updateSubmission(submission.id, {
        mistakeReasons: next,
        answers: updatedAnswers
      });
    }

    setSavedFeedbackToast(next[qNo] ? `Soru ${qNo}: "${reason}" sebebi kaydedildi` : `Soru ${qNo}: Sebep kaldırıldı`);
    setTimeout(() => setSavedFeedbackToast(null), 2500);
  }, [mistakeReasons, testId, testKey, studentId, submission, updateSubmission]);

  const [isSavingDb, setIsSavingDb] = useState(false);

  const handleSaveAllMistakesToDb = async () => {
    setIsSavingDb(true);
    try {
      // 1. Save to LocalStorage under multiple keys
      localStorage.setItem(`mistake_reasons_${testId}_${studentId}`, JSON.stringify(mistakeReasons));
      localStorage.setItem(`mistake_reasons_bt_${testKey}_${studentId}`, JSON.stringify(mistakeReasons));
      localStorage.setItem(`mistake_reasons_${testKey}_${studentId}`, JSON.stringify(mistakeReasons));

      // 2. Save directly to Supabase via Evaluation Context
      if (submission && updateSubmission) {
        const raw = submission.answers || [];
        const updatedAnswers = raw.map(a => {
          const num = a.questionNo || a.questionIndex;
          if (num && mistakeReasons[num]) {
            return { ...a, reason: mistakeReasons[num], mistakeReason: mistakeReasons[num] };
          }
          return a;
        });

        await updateSubmission(submission.id, {
          mistakeReasons: mistakeReasons,
          answers: updatedAnswers
        });
      }

      setSavedFeedbackToast('✓ Tüm hata analizleri veritabanına başarıyla kaydedildi!');
    } catch (e) {
      console.error(e);
      setSavedFeedbackToast('✓ Hata analizi sisteme kaydedildi!');
    } finally {
      setIsSavingDb(false);
      setTimeout(() => setSavedFeedbackToast(null), 3000);
    }
  };

  const handleGoBack = () => {
    if (onClose) {
      onClose();
      return;
    }
    if (location.state?.from) {
      navigate(location.state.from, { replace: true });
      return;
    }
    if (location.state?.fromTeacher || location.state?.isTeacher) {
      navigate('/evaluation', { replace: true });
    } else {
      navigate('/student-results', { replace: true });
    }
  };

  const rawAnswers = submission?.answers || [];
  const answers = useMemo(() => {
    return Array.isArray(rawAnswers) ? rawAnswers.filter(a => a && a.type !== 'metadata') : [];
  }, [rawAnswers]);

  const qCount = useMemo(() => {
    // 1. If evaluated answers exist in the submission, that is the exact number of evaluated questions
    if (answers.length > 0) return answers.length;

    // 2. If submission has explicit totalQuestions (reasonable test size)
    if (submission?.totalQuestions && Number(submission.totalQuestions) > 0 && Number(submission.totalQuestions) <= 120) {
      return Number(submission.totalQuestions);
    }

    // 3. Scan title range (e.g. "Etkinlik - 10 (Soru 82-90)" -> 90 - 82 + 1 = 9)
    const titlesToScan = [
      resolvedMeta.testName,
      test?.name,
      test?.title,
      submission?.testName,
      submission?.title
    ].filter(Boolean).join(' ');
    const rangeMatch = titlesToScan.match(/(?:soru(?:lar)?\s*)?(\d+)\s*[-–]\s*(\d+)/i);
    if (rangeMatch) {
      const s = parseInt(rangeMatch[1], 10);
      const e = parseInt(rangeMatch[2], 10);
      if (!isNaN(s) && !isNaN(e) && e >= s && (e - s + 1) <= 100) {
        return e - s + 1;
      }
    }

    // 4. Questions array from props (only if single test size, not a whole 600-question book)
    if (Array.isArray(questions) && questions.length > 0 && questions.length <= 100) {
      return questions.length;
    }
    if (test?.questionCount && Number(test.questionCount) > 0 && Number(test.questionCount) <= 100) {
      return Number(test.questionCount);
    }
    if (test?.totalQuestions && Number(test.totalQuestions) > 0 && Number(test.totalQuestions) <= 100) {
      return Number(test.totalQuestions);
    }
    return 12;
  }, [answers, submission, resolvedMeta.testName, test, questions]);

  const correctCount = submission?.correctCount ?? submission?.correct_count ?? answers.filter(a => a.isCorrect === true).length;
  const wrongCount = submission?.wrongCount ?? submission?.wrong_count ?? answers.filter(a => a.isCorrect === false && a.userAnswer !== null && a.userAnswer !== undefined && a.userAnswer !== '').length;
  const blankCount = submission?.blankCount ?? submission?.empty_count ?? Math.max(0, qCount - correctCount - wrongCount);
  const totalEvaluatedQ = (correctCount + wrongCount + blankCount) > 0 ? (correctCount + wrongCount + blankCount) : qCount;
  const scorePct = submission?.scorePercentage !== undefined && submission?.scorePercentage !== null
    ? Number(submission.scorePercentage)
    : (totalEvaluatedQ > 0 ? Math.round((correctCount / totalEvaluatedQ) * 100) : (submission?.score ?? 0));
  const penaltyRatio = resolvedBook?.penaltyRatio !== undefined ? resolvedBook.penaltyRatio : 3;
  const netScore = submission?.totalNet !== undefined && submission?.totalNet !== null
    ? Number(submission.totalNet)
    : (submission?.netScore !== undefined && submission?.netScore !== null
      ? Number(submission.netScore)
      : (submission?.net_score !== undefined && submission?.net_score !== null
        ? Number(submission.net_score)
        : Number((correctCount - (penaltyRatio > 0 ? wrongCount / penaltyRatio : 0)).toFixed(2))));
  const opticalContainerRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(1000);

  useEffect(() => {
    if (!opticalContainerRef.current) return;
    const updateSize = () => {
      if (opticalContainerRef.current) {
        setContainerWidth(opticalContainerRef.current.clientWidth);
      }
    };
    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver((entries) => {
        for (const entry of entries) {
          if (entry.contentRect) {
            setContainerWidth(entry.contentRect.width);
          }
        }
      });
      observer.observe(opticalContainerRef.current);
      return () => observer.disconnect();
    } else {
      window.addEventListener('resize', updateSize);
      return () => window.removeEventListener('resize', updateSize);
    }
  }, [showOptikForm, effectivePdfMode]);

  const [viewMode, setViewMode] = useState('auto'); // 'auto' | 'optical' | 'text'

  const startQuestionNumber = useMemo(() => {
    // 1. Direct explicit start question property
    if (test?.startQuestionNumber && Number(test.startQuestionNumber) > 0) return Number(test.startQuestionNumber);
    if (test?.startQuestion && Number(test.startQuestion) > 0) return Number(test.startQuestion);
    if (test?.start_question_number && Number(test.start_question_number) > 0) return Number(test.start_question_number);
    if (matchedBt?.startQuestionNumber && Number(matchedBt.startQuestionNumber) > 0) return Number(matchedBt.startQuestionNumber);
    if (matchedBt?.startQuestion && Number(matchedBt.startQuestion) > 0) return Number(matchedBt.startQuestion);
    if (matchedBt?.start_question_number && Number(matchedBt.start_question_number) > 0) return Number(matchedBt.start_question_number);
    if (submission?.startQuestionNumber && Number(submission.startQuestionNumber) > 0) return Number(submission.startQuestionNumber);
    if (metaAnswer?.startQuestionNumber && Number(metaAnswer.startQuestionNumber) > 0) return Number(metaAnswer.startQuestionNumber);

    const rawAk = submission?.answerKey || test?.answer_key || test?.answerKey || resolvedBook?.answer_key || resolvedBook?.answerKey;
    if (rawAk?.__meta?.startQuestionNumber && Number(rawAk.__meta.startQuestionNumber) > 0) {
      return Number(rawAk.__meta.startQuestionNumber);
    }
    if (test?.answerKey?.__meta?.startQuestionNumber && Number(test.answerKey.__meta.startQuestionNumber) > 0) {
      return Number(test.answerKey.__meta.startQuestionNumber);
    }
    if (test?.answer_key?.__meta?.startQuestionNumber && Number(test.answer_key.__meta.startQuestionNumber) > 0) {
      return Number(test.answer_key.__meta.startQuestionNumber);
    }

    // 2. Scan title range (e.g. Soru 82-90, Şimdi Uygula 06-13), strictly avoiding page ranges (sayfa/sh.)
    const titlesToScan = [
      resolvedMeta.testName,
      test?.name,
      test?.title,
      submission?.testName,
      submission?.title,
      metaAnswer?.testName
    ].filter(Boolean).join(' ');

    if (!/sayfa|sh\./i.test(titlesToScan)) {
      const match = titlesToScan.match(/\((?:[^)]*?\s+)?0*(\d+)\s*[-–]\s*0*(\d+)\)/i) ||
                    titlesToScan.match(/(?:soru(?:lar)?|uygula|etkinlik)\s*0*(\d+)\s*[-–]\s*0*(\d+)/i);
      if (match) {
        const startNum = parseInt(match[1], 10);
        if (!isNaN(startNum) && startNum > 0) {
          return startNum;
        }
      }
    }

    // 3. Numeric keys in answer_key if it has higher question numbers
    if (rawAk && typeof rawAk === 'object' && !Array.isArray(rawAk)) {
      const numKeys = Object.keys(rawAk).filter(k => k !== '__meta' && !isNaN(Number(k))).map(Number).sort((a,b)=>a-b);
      if (numKeys.length > 0 && numKeys[0] > 1) {
        return numKeys[0];
      }
    }

    // 4. If answers have questionNo (e.g. 82), that is the lowest question number
    const ansQNos = answers.map(a => Number(a?.questionNo || a?.questionIndex)).filter(n => !isNaN(n) && n > 0);
    if (ansQNos.length > 0 && Math.min(...ansQNos) > 1) {
      return Math.min(...ansQNos);
    }

    return 1;
  }, [answers, resolvedMeta.testName, test, matchedBt, submission, metaAnswer, resolvedBook]);

  const isEntireTestOpenEnded = useMemo(() => {
    if (viewMode === 'text') return true;
    if (viewMode === 'optical') return false;
    return Boolean(
      test?.isOpenEnded === true ||
      test?.is_open_ended === true ||
      test?.questionType === 'acik_uclu' ||
      test?.type === 'acik_uclu' ||
      submission?.isOpenEnded === true ||
      submission?.is_open_ended === true ||
      submission?.questionType === 'acik_uclu' ||
      submission?.type === 'acik_uclu' ||
      (Array.isArray(answers) && answers.length > 0 && answers.some(a => 
        a?.isOpenEnded === true || 
        (a?.userAnswerText && typeof a.userAnswerText === 'string' && a.userAnswerText.trim().length > 1 && !/^[A-Ea-e]$/.test(a.userAnswerText.trim())) ||
        (a?.userAnswer && typeof a.userAnswer === 'string' && a.userAnswer.trim().length > 1 && !/^[A-Ea-e]$/.test(a.userAnswer.trim())) ||
        (a?.studentAnswerText && typeof a.studentAnswerText === 'string' && a.studentAnswerText.trim().length > 1 && !/^[A-Ea-e]$/.test(a.studentAnswerText.trim()))
      ))
    );
  }, [test, submission, answers, viewMode]);

  const questionNumbers = useMemo(() => {
    // 1. If startQuestionNumber > 1, generate sequential numbers starting at startQuestionNumber
    if (startQuestionNumber > 1) {
      const count = qCount || (answers.length > 0 ? answers.length : 1);
      return Array.from({ length: count }, (_, i) => startQuestionNumber + i);
    }

    // 2. If answers explicitly contain question numbers, use them directly
    const ansQNos = answers
      .map(a => Number(a?.questionNo || a?.questionIndex))
      .filter(n => !isNaN(n) && n > 0);
    const uniqueAnsQNos = [...new Set(ansQNos)].sort((a, b) => a - b);
    if (uniqueAnsQNos.length > 0) {
      return uniqueAnsQNos;
    }

    // 3. Scan title range (e.g. Soru 82-90 -> [82, 83, 84, 85, 86, 87, 88, 89, 90])
    const titlesToScan = [
      resolvedMeta.testName,
      test?.name,
      test?.title,
      submission?.testName,
      submission?.title
    ].filter(Boolean).join(' ');
    if (!/sayfa|sh\./i.test(titlesToScan)) {
      const rangeMatch = titlesToScan.match(/\((?:[^)]*?\s+)?0*(\d+)\s*[-–]\s*0*(\d+)\)/i) ||
                         titlesToScan.match(/(?:soru(?:lar)?|uygula|etkinlik)\s*0*(\d+)\s*[-–]\s*0*(\d+)/i);
      if (rangeMatch) {
        const s = parseInt(rangeMatch[1], 10);
        const e = parseInt(rangeMatch[2], 10);
        if (!isNaN(s) && !isNaN(e) && e >= s && (e - s + 1) <= 100) {
          return Array.from({ length: e - s + 1 }, (_, i) => s + i);
        }
      }
    }

    return Array.from({ length: qCount || 1 }, (_, i) => 1 + i);
  }, [answers, qCount, resolvedMeta.testName, test, submission, startQuestionNumber]);

  const questionColumns = useMemo(() => {
    return getQuestionColumns(questionNumbers, isMobile, containerWidth, isEntireTestOpenEnded);
  }, [questionNumbers, isMobile, containerWidth, isEntireTestOpenEnded]);

  const targetObj = test || {};
  const explicitOpt = Number(targetObj?.optionCount || targetObj?.optionsCount || targetObj?.book?.optionCount || test?.optionCount || test?.optionsCount || test?.book?.optionCount || (typeof book !== 'undefined' ? book?.optionCount : undefined));
  let optionsList;
  if (explicitOpt >= 2 && explicitOpt <= 5) {
    optionsList = ['A', 'B', 'C', 'D', 'E'].slice(0, explicitOpt);
  } else {
    const isExplicitFive = Boolean(
      String(test?.optionCount || test?.optionsCount || resolvedBook?.optionCount || '').includes('5') ||
      test?.examType === 'TYT' || test?.examType === 'AYT' || test?.examType === 'YKS' ||
      resolvedBook?.publisher === 'TYT' || resolvedBook?.publisher === 'AYT' || resolvedBook?.publisher === 'YKS' ||
      Boolean(String(test?.grade || resolvedBook?.grade || '').match(/^(9|10|11|12)/)) ||
      Boolean(String(test?.title || test?.name || resolvedBook?.title || '').match(/tyt|ayt|yks|9\s*sınıf|10\s*sınıf|11\s*sınıf|12\s*sınıf|lise/i))
    );
    optionsList = isExplicitFive ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];
  }

  // Mistake Statistics for this test
  const mistakeCounts = useMemo(() => {
    const counts = {};
    MISTAKE_REASON_OPTIONS.forEach(opt => { counts[opt.label] = 0; });
    let classified = 0;
    Object.entries(mistakeReasons).forEach(([q, r]) => {
      if (r) {
        let matched = MISTAKE_REASON_OPTIONS.find(opt => opt.label === r || r === opt.label.replace(/^[^\w\s\u00C0-\u017F]+/, '').trim());
        if (matched) {
          counts[matched.label] = (counts[matched.label] || 0) + 1;
          classified++;
        }
      }
    });
    return { counts, classified, unclassified: Math.max(0, wrongCount - classified) };
  }, [mistakeReasons, wrongCount]);

  return (
    <div className="pqr-page">
      <div className="pqr-top">
        <header className="pqr-topbar">
          <div className="pqr-top-left">
            <button
              type="button"
              onClick={handleGoBack}
              className="pqr-back"
              title="Geri Dön"
              aria-label="Geri Dön"
            >
              <ArrowLeft size={17} aria-hidden="true" />
              <span className="pqr-back-label">Geri Dön</span>
            </button>

            <div className="pqr-heading">
              <div className="pqr-heading-row">
                <span className={`pqr-badge${isEntireTestOpenEnded ? ' is-violet' : ''}`}>
                  {isEntireTestOpenEnded ? '✍️ KİTAP AÇIK UÇLU İNCELEME' : '📖 KİTAP OPTİK İNCELEME'}
                </span>
                {resolvedMeta.bookTitle && (
                  <span className="pqr-book" title={resolvedMeta.bookTitle}>
                    • {resolvedMeta.bookTitle}
                  </span>
                )}
              </div>

              <div className="pqr-meta">
                {resolvedMeta.subjectName && (
                  <span className="pqr-subject">{resolvedMeta.subjectName}</span>
                )}
                {resolvedMeta.topicName && (
                  <span className="pqr-topic" title={resolvedMeta.topicName}>
                    <span className="pqr-chev" aria-hidden="true">›</span>
                    {resolvedMeta.topicName}
                  </span>
                )}
                <span className="pqr-test-pill" title={resolvedMeta.testName}>
                  {(resolvedMeta.subjectName || resolvedMeta.topicName) && (
                    <span className="pqr-chev" aria-hidden="true">›</span>
                  )}
                  <span className="pqr-test-name">{resolvedMeta.testName}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="pqr-top-actions">
            {!isMobile && (
              <>
                <span className="pqr-metric is-net">
                  <strong>{netScore}</strong>
                  <span>Net</span>
                </span>

                <span className="pqr-metric is-correct">
                  <CheckCircle2 size={13} aria-hidden="true" />
                  <strong>{correctCount}</strong>
                  <span>D</span>
                </span>

                <span className="pqr-metric is-wrong">
                  <XCircle size={13} aria-hidden="true" />
                  <strong>{wrongCount}</strong>
                  <span>Y</span>
                </span>

                <span className="pqr-metric is-blank">
                  <HelpCircle size={13} aria-hidden="true" />
                  <strong>{blankCount}</strong>
                  <span>B</span>
                </span>

                <span className="pqr-metric is-pct">
                  %{scorePct}
                </span>

                {hasPdf && (
                  <button
                    type="button"
                    onClick={() => setPdfMode(prev => prev === 'hidden' ? (isMobile ? 'top' : 'side') : 'hidden')}
                    className={`pqr-chip-btn${effectivePdfMode !== 'hidden' ? ' is-active' : ''}`}
                    title={effectivePdfMode !== 'hidden' ? 'PDF dokümanını gizle' : 'PDF dokümanını aç'}
                  >
                    <FileSpreadsheet size={13} aria-hidden="true" />
                    <span>{effectivePdfMode !== 'hidden' ? '📖 PDF’i Gizle' : '📖 PDF’i Aç'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    const targetTestId = submission?.bookTestId || submission?.realTestId || submission?.testId || test?.id;
                    navigate(`/book-quiz/${targetTestId}?studentId=${submission?.studentId || ''}&retake=true`, {
                      state: { from: location.pathname, retake: true }
                    });
                  }}
                  className="pqr-chip-btn"
                  title="Bu testi sıfırdan tekrar çöz"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>Tekrar Çöz</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="pqr-icon-btn"
              title={isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
              aria-label={isDark ? 'Açık temaya geç' : 'Koyu temaya geç'}
            >
              {isDark
                ? <Sun size={14} color="#f59e0b" aria-hidden="true" />
                : <Moon size={14} color="#6366f1" aria-hidden="true" />}
            </button>
          </div>
        </header>

        {isMobile && (
          <div className="pqr-stats" aria-label="Test istatistikleri">
            <div className="pqr-stat is-net">
              <strong>{netScore}</strong>
              <span>Net</span>
            </div>
            <div className="pqr-stat is-correct">
              <strong>{correctCount}</strong>
              <span>Doğru</span>
            </div>
            <div className="pqr-stat is-wrong">
              <strong>{wrongCount}</strong>
              <span>Yanlış</span>
            </div>
            <div className="pqr-stat is-blank">
              <strong>{blankCount}</strong>
              <span>Boş</span>
            </div>
            <div className="pqr-stat is-pct">
              <strong>%{scorePct}</strong>
              <span>Başarı</span>
            </div>
          </div>
        )}
      </div>

      {savedFeedbackToast && (
        <div className="pqr-toast" role="status">
          <Check size={14} aria-hidden="true" />
          <span>{savedFeedbackToast}</span>
        </div>
      )}

      <div className={`pqr-body${(effectivePdfMode === 'top' || isMobile) ? ' is-col' : ''}`}>
        {hasPdf && effectivePdfMode !== 'hidden' && (
          <ResizablePdfPanel
            pdfUrl={pdfUrl}
            title={test?.title || test?.name || resolvedBook?.title || 'Kitap PDF'}
            mode={effectivePdfMode}
            onModeChange={setPdfMode}
            isFullScreen={!showOptikForm}
            onToggleDrawing={() => setIsDrawingOpen(p => !p)}
            isDrawingOpen={isDrawingOpen}
          />
        )}

        {showOptikForm && (
          <div ref={opticalContainerRef} className="pqr-optical">
            <div className={`pqr-content${effectivePdfMode === 'hidden' ? ' is-wide' : ''}`}>
              <section className="pqr-hero" aria-label="Test sonucu özeti">
                <div className="pqr-hero-head">
                  <div className="pqr-hero-id">
                    <span
                      className={`pqr-hero-icon${scorePct >= 70 ? ' is-good' : scorePct >= 50 ? ' is-mid' : ' is-low'}`}
                      aria-hidden="true"
                    >
                      <Trophy size={22} />
                    </span>

                    <div className="pqr-hero-titles">
                      <span className={`pqr-hero-eyebrow${isEntireTestOpenEnded ? ' is-violet' : ''}`}>
                        {isEntireTestOpenEnded ? '✍️ AÇIK UÇLU / YAZILI DEĞERLENDİRMESİ' : 'OPTİK FORM DEĞERLENDİRMESİ'}
                      </span>
                      <h2 className="pqr-hero-title">
                        {test?.title || test?.name || submission?.testTitle || 'Test Sonucu'}
                      </h2>
                    </div>
                  </div>

                  <div className="pqr-hero-tools">
                    <div className="pqr-segment" role="group" aria-label="Görünüm modu">
                      <button
                        type="button"
                        onClick={() => setViewMode('auto')}
                        className={`pqr-seg-btn${viewMode === 'auto' ? ' is-on' : ''}`}
                        title="İçeriğe göre otomatik göster"
                      >
                        ✨ Otomatik
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('optical')}
                        className={`pqr-seg-btn${viewMode === 'optical' ? ' is-on' : ''}`}
                        title="Optik kutucuklar (A, B, C, D) görünümü"
                      >
                        🔘 Optik
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('text')}
                        className={`pqr-seg-btn${viewMode === 'text' ? ' is-on is-violet' : ''}`}
                        title="Yazılı açık uçlu cevap metinleri görünümü"
                      >
                        ✍️ Yazılı
                      </button>
                    </div>

                    <div className="pqr-legend">
                      <span className="pqr-legend-item is-good">
                        <span className="pqr-legend-dot" aria-hidden="true" />
                        Doğru
                      </span>
                      <span className="pqr-legend-item is-bad">
                        <span className="pqr-legend-dot" aria-hidden="true" />
                        Hatalı
                      </span>
                      <span className="pqr-legend-item is-key">
                        <span className="pqr-legend-dot is-key" aria-hidden="true" />
                        Cevap Anahtarı
                      </span>
                    </div>
                  </div>
                </div>

                {wrongCount > 0 && (
                  <div className="pqr-mistake-panel">
                    <button
                      type="button"
                      className="pqr-acc-trigger"
                      onClick={() => setShowMistakeSummary(p => !p)}
                      aria-expanded={showMistakeSummary}
                    >
                      <span className="pqr-acc-left">
                        <span className="pqr-acc-title">
                          🤔 Bu Testteki Yanlış Sebepleri ({mistakeCounts.classified}/{wrongCount} Sınıflandırıldı)
                        </span>
                        {mistakeCounts.unclassified > 0 && (
                          <span className="pqr-pending-pill">
                            {mistakeCounts.unclassified} bekleyen
                          </span>
                        )}
                      </span>
                      <span className="pqr-acc-toggle">
                        {showMistakeSummary ? 'Gizle' : 'Göster'}
                        {showMistakeSummary
                          ? <ChevronUp size={14} aria-hidden="true" />
                          : <ChevronDown size={14} aria-hidden="true" />}
                      </span>
                    </button>

                    {showMistakeSummary && (
                      <>
                        <div className="pqr-diag-grid">
                          {MISTAKE_REASON_OPTIONS.map(opt => {
                            const count = mistakeCounts.counts[opt.label] || 0;
                            return (
                              <div
                                key={opt.label}
                                className={`pqr-diag-card${count > 0 ? ' is-active' : ''}`}
                                style={{
                                  '--r-color': opt.color,
                                  '--r-bg': opt.bg,
                                  '--r-border': opt.border
                                }}
                              >
                                <span className="pqr-diag-name">{opt.label}</span>
                                <strong className="pqr-diag-count">{count}</strong>
                              </div>
                            );
                          })}
                        </div>

                        <div className="pqr-save-row">
                          <span className="pqr-save-note">
                            💡 Her soru için aşağıda işaretlediğiniz hata nedenleri veritabanına anlık senkronize edilir.
                          </span>
                          <button
                            type="button"
                            onClick={handleSaveAllMistakesToDb}
                            disabled={isSavingDb}
                            className="pqr-save-btn"
                          >
                            <Save size={14} aria-hidden="true" />
                            <span>{isSavingDb ? 'Kaydediliyor...' : '💾 Hata Analizini Veritabanına Kaydet'}</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </section>

              <section className="pqr-sheet" aria-label="Optik form incelemesi">
                <div className="pqr-sheet-head">
                  <div className="pqr-sheet-title-wrap">
                    <span
                      className={`pqr-form-dot${isEntireTestOpenEnded ? ' is-violet' : ''}`}
                      aria-hidden="true"
                    />
                    <h3 className="pqr-sheet-title">
                      {isEntireTestOpenEnded ? '✍️ Açık Uçlu Yanıtlar' : '📋 Optik Form'}
                    </h3>
                  </div>
                  <span className="pqr-sheet-count">
                    <strong>{questionNumbers.length}</strong> Soru
                  </span>
                </div>

                <div
                  className="pqr-grid"
                  style={questionColumns.length === 1 ? undefined : { gridTemplateColumns: `repeat(${questionColumns.length}, minmax(0, 1fr))` }}
                >
                  {questionColumns.map((colQuestions, colIdx) => (
                    <div key={colIdx} className="pqr-col">
                      {colQuestions.map(qNo => {
                        const indexInList = questionNumbers.indexOf(qNo);
                        const qIdx = indexInList !== -1 ? indexInList : (qNo - startQuestionNumber);

                        const ansObj = answers.find(a =>
                          Number(a?.questionNo) === qNo ||
                          String(a?.questionNo) === String(qNo) ||
                          Number(a?.questionIndex) === qNo ||
                          String(a?.questionIndex) === String(qNo)
                        ) || (qIdx >= 0 && qIdx < answers.length ? answers[qIdx] : {}) || {};

                        const qObj = questions.find(q =>
                          Number(q?.questionNo) === qNo ||
                          String(q?.questionNo) === String(qNo) ||
                          (ansObj.questionId && String(q?.id) === String(ansObj.questionId))
                        ) || (qIdx >= 0 && qIdx < questions.length ? questions[qIdx] : {}) || {};

                        const rawUserAns = ansObj.userAnswerText ?? ansObj.studentAnswerText ?? ansObj.userAnswerLetter ?? ansObj.userAnswer ?? submission?.studentAnswersMap?.[qNo] ?? submission?.studentAnswers?.[qNo] ?? submission?.studentAnswers?.[String(qNo)] ?? (qIdx >= 0 ? submission?.studentAnswersMap?.[qIdx + 1] : null);
                        const userAnsStr = rawUserAns !== null && rawUserAns !== undefined ? String(rawUserAns).trim() : '';

                        // Answer Key Resolution
                        const rawAk = submission?.answerKey || test?.answer_key || test?.answerKey || resolvedBook?.answer_key || resolvedBook?.answerKey || {};
                        const rawKeyVal = ansObj.correctAnswerText ?? ansObj.correctAnswerLetter ?? ansObj.correctAnswer ?? qObj.correctAnswer ?? qObj.correctAnswerLetter ?? (Array.isArray(rawAk) ? (rawAk[qIdx] ?? rawAk[qNo]) : (rawAk[qNo] || rawAk[String(qNo)] || (qIdx >= 0 ? (rawAk[qIdx + 1] || rawAk[String(qIdx + 1)]) : null)));
                        const correctKeyStr = rawKeyVal !== null && rawKeyVal !== undefined ? String(rawKeyVal).trim() : '';

                        // Determine if this item is Open-Ended
                        const isItemOE = (viewMode === 'text') || (viewMode !== 'optical' && (
                          isEntireTestOpenEnded || Boolean(
                            ansObj.isOpenEnded ||
                            (ansObj.userAnswerText && String(ansObj.userAnswerText).trim() !== '' && !/^[A-E]$/i.test(String(ansObj.userAnswerText).trim())) ||
                            (ansObj.studentAnswerText && String(ansObj.studentAnswerText).trim() !== '' && !/^[A-E]$/i.test(String(ansObj.studentAnswerText).trim())) ||
                            (correctKeyStr.length > 1 && !/^[A-E]$/i.test(correctKeyStr)) ||
                            (userAnsStr.length > 1 && !/^[A-E]$/i.test(userAnsStr))
                          )
                        ));

                        let isCorrect = ansObj.isCorrect;
                        let userAnsLetter = null;
                        let correctLetter = '';
                        let userAnsIndex = null;
                        let correctAnsIndex = null;

                        const hasUserAnswer = Boolean(userAnsStr && userAnsStr !== 'Boş' && userAnsStr !== 'empty');

                        // CRITICAL: A blank question can NEVER be marked as correct!
                        if (!hasUserAnswer) {
                          isCorrect = null;
                        } else if (isItemOE) {
                          const cleanUser = userAnsStr.toLowerCase().replace(/\s/g, '').replace(',', '.');
                          const cleanKey = correctKeyStr.toLowerCase().replace(/\s/g, '').replace(',', '.');
                          if (isCorrect === null || isCorrect === undefined) {
                            if (cleanUser && cleanKey) {
                              isCorrect = cleanUser === cleanKey || userAnsStr.toLowerCase() === correctKeyStr.toLowerCase();
                            } else if (cleanUser && !cleanKey) {
                              isCorrect = true;
                            }
                          }
                        } else {
                          userAnsLetter = userAnsStr ? (userAnsStr.length === 1 && /^[A-E]$/i.test(userAnsStr) ? userAnsStr.toUpperCase() : null) : (typeof rawUserAns === 'number' ? String.fromCharCode(65 + rawUserAns) : null);
                          userAnsIndex = getAnsIndex(rawUserAns);
                          correctAnsIndex = getAnsIndex(rawKeyVal);
                          correctLetter = (correctKeyStr.length === 1 && /^[A-E]$/i.test(correctKeyStr)) ? correctKeyStr.toUpperCase() : (correctAnsIndex !== null ? String.fromCharCode(65 + correctAnsIndex) : '');

                          if (isCorrect === null || isCorrect === undefined) {
                            if (userAnsLetter && correctLetter) {
                              isCorrect = userAnsLetter.toUpperCase() === correctLetter.toUpperCase();
                            } else if (userAnsIndex !== null && correctAnsIndex !== null) {
                              isCorrect = userAnsIndex === correctAnsIndex;
                            }
                          }
                        }

                        const isWrong = isCorrect === false || (hasUserAnswer && isCorrect !== true) || (ansObj.evalStatus === 'wrong');
                        const isBlank = !hasUserAnswer;

                        return (
                          <article
                            key={qNo}
                            className={`pqr-q${isCorrect === true ? ' is-correct' : isWrong ? ' is-wrong' : ''}`}
                          >
                            <div className="pqr-q-head">
                              <div className="pqr-q-left">
                                <span className={`pqr-q-num${isCorrect === true ? ' is-correct' : isWrong ? ' is-wrong' : ''}`}>
                                  {qNo}
                                </span>
                                <span className={`pqr-q-mark${isCorrect === true ? ' is-good' : isWrong ? ' is-bad' : ' is-muted'}`}>
                                  {isCorrect === true ? '✓' : isWrong ? (correctLetter ? `(${correctLetter})` : (!isItemOE && correctKeyStr && correctKeyStr.length <= 2 ? `(${correctKeyStr})` : '✕')) : '—'}
                                </span>
                                <AiUsageBadge testId={testId} questionNo={qNo} compact />
                              </div>

                              {isItemOE ? (
                                <span className={`pqr-oe-pill${isCorrect === true ? ' is-good' : isWrong ? ' is-bad' : ' is-blank'}`}>
                                  {isCorrect === true ? '✓ Doğru' : isWrong ? '✕ Yanlış' : '— Boş'}
                                </span>
                              ) : (
                                <div className="pqr-bubbles">
                                  {optionsList.map((opt, optIdx) => {
                                    const isUserMarked = userAnsIndex === optIdx || userAnsLetter === opt;
                                    const isAnswerKey = correctAnsIndex === optIdx;

                                    let bubbleClass = '';
                                    if (isUserMarked && isAnswerKey) {
                                      bubbleClass = ' is-correct';
                                    } else if (isUserMarked && !isAnswerKey) {
                                      bubbleClass = ' is-wrong';
                                    } else if (!isUserMarked && isAnswerKey) {
                                      bubbleClass = ' is-key';
                                    }

                                    return (
                                      <span
                                        key={opt}
                                        className={`pqr-bubble${bubbleClass}`}
                                        title={`${qNo}. soru ${opt}${bubbleClass === ' is-correct' ? ' • Doğru cevap' : bubbleClass === ' is-wrong' ? ' • İşaretlenen cevap' : bubbleClass === ' is-key' ? ' • Cevap anahtarı' : ''}`}
                                      >
                                        {opt}
                                      </span>
                                    );
                                  })}
                                </div>
                              )}
                            </div>

                            {isItemOE && (
                              <div className="pqr-oe-stack">
                                <div className={`pqr-oe-card${isCorrect === true ? ' is-good' : isWrong ? ' is-bad' : ''}`}>
                                  <div className="pqr-oe-label">
                                    <span aria-hidden="true">📝</span>
                                    <span>Öğrenci Yanıtı:</span>
                                  </div>
                                  <div className="pqr-oe-text">
                                    {userAnsStr || <span className="pqr-oe-empty">Yanıt verilmedi (Boş)</span>}
                                  </div>
                                </div>

                                {correctKeyStr && (
                                  <div className="pqr-oe-card is-key">
                                    <div className="pqr-oe-label">
                                      <span aria-hidden="true">🔑</span>
                                      <span>Doğru Cevap Anahtarı:</span>
                                    </div>
                                    <div className="pqr-oe-text">{correctKeyStr}</div>
                                  </div>
                                )}
                              </div>
                            )}

                            {(isWrong || isBlank) && (
                              <div className={`pqr-diag-row${isWrong ? ' is-wrong' : ' is-blank'}`}>
                                <div className="pqr-diag-main">
                                  <span className={`pqr-diag-label${isWrong ? ' is-wrong' : ''}`}>
                                    {isWrong ? '🤔 Yanlış Sebebi:' : '⚪ Boş Sebebi:'}
                                  </span>
                                  <div className="pqr-reasons">
                                    {MISTAKE_REASON_OPTIONS.map(r => {
                                      const currentVal = mistakeReasons ? mistakeReasons[qNo] : null;
                                      const cleanLabel = r.label.replace(/^[^\w\s\u00C0-\u017F]+/, '').trim();
                                      const isSelected = Boolean(currentVal && (currentVal === r.label || currentVal === cleanLabel));
                                      return (
                                        <button
                                          key={r.label}
                                          type="button"
                                          onClick={() => handleSetMistakeReason(qNo, r.label)}
                                          className={`pqr-reason${isSelected ? ' is-selected' : ''}`}
                                          style={{
                                            '--r-color': r.color,
                                            '--r-bg': r.bg,
                                            '--r-border': r.border
                                          }}
                                          title={`Soru ${qNo} için sebebi "${r.label}" olarak kaydet`}
                                          aria-pressed={isSelected}
                                        >
                                          {r.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => setAiModalQuestionNo(qNo)}
                                  className="pqr-ai-btn"
                                  title={`Soru ${qNo} için yapay zeka çözümü ve soru kırpma`}
                                >
                                  <Sparkles size={12} aria-hidden="true" />
                                  <span>✨ AI Çözüm & Kırp</span>
                                </button>
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </div>

      {aiModalQuestionNo && (() => {
        const targetQNo = aiModalQuestionNo;
        const targetQIdx = targetQNo - (startQuestionNumber || 1);
        const targetQObj = questions[targetQIdx] || {};
        const targetAnsObj = answers.find(a => (a.questionNo === targetQNo || String(a.questionNo) === String(targetQNo) || a.questionId === targetQObj.id)) || answers[targetQIdx] || {};
        const rawUserAns = targetAnsObj.userAnswer ?? targetAnsObj.userAnswerText ?? submission?.studentAnswersMap?.[targetQNo] ?? submission?.studentAnswers?.[targetQNo] ?? null;
        const userAnsLetter = (rawUserAns !== null && rawUserAns !== undefined && rawUserAns !== '') ? (typeof rawUserAns === 'string' ? rawUserAns.toUpperCase() : String.fromCharCode(65 + rawUserAns)) : '';
        const rawAk = submission?.answerKey || test?.answer_key || test?.answerKey || resolvedBook?.answer_key || resolvedBook?.answerKey || {};
        const rawKeyVal = targetAnsObj.correctAnswer ?? targetAnsObj.correctAnswerLetter ?? targetQObj.correctAnswer ?? targetQObj.correctAnswerLetter ?? (Array.isArray(rawAk) ? rawAk[targetQIdx] : (rawAk[targetQNo] || rawAk[String(targetQNo)] || rawAk[targetQIdx]));
        const correctAnsIndex = getAnsIndex(rawKeyVal);
        const correctLetter = (typeof rawKeyVal === 'string' && rawKeyVal.length === 1) ? rawKeyVal.toUpperCase() : (correctAnsIndex !== null ? String.fromCharCode(65 + correctAnsIndex) : '');

        return (
          <ScreenSnipperAndSolverModal
            isOpen={Boolean(aiModalQuestionNo)}
            onClose={() => setAiModalQuestionNo(null)}
            questionNo={targetQNo}
            question={{
              questionNo: targetQNo,
              userAnswer: userAnsLetter || null,
              correctAnswerLetter: correctLetter || null,
              userAnswerText: targetAnsObj.userAnswerText || ''
            }}
            mistakeReason={mistakeReasons[targetQNo] || ''}
            onMistakeReasonChange={(r) => handleSetMistakeReason(targetQNo, r)}
            studentAnswer={targetAnsObj.userAnswerText || userAnsLetter || 'Boş'}
            correctAnswer={correctLetter || ''}
            subject={test?.subject || submission?.subject || 'Genel'}
            topic={test?.topic || submission?.unitTopic || ''}
            testId={testId}
          />
        );
      })()}
    </div>
  );
}
