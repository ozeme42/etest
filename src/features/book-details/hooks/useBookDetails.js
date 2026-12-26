import { useMemo, useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useUser } from '../../../context/UserContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { isExamBook } from '../../../utils/testResolver';
import { toUUID } from '../../../services/supabaseService';
import { purgeTestCache } from '../../../services/unifiedResultAdapter';
import {
  buildAllStudentIds,
  computeBookAssignmentData,
  computeSubjectProgress,
  computeBookChartData,
  computeBookMistakeStats
} from '../domain/bookDetailsSelectors';

export function useBookDetails() {
  const { bookId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const {
    homeworks = [],
    isLoading: hwLoading,
    updateHomework,
    clearHomeworkSubmissionsForStudent
  } = useHomework();
  const {
    books = [],
    bookTests = [],
    isLoading: booksLoading,
    updateTrackedBookTest,
    updateTrackedBook
  } = useTrackedBooks();
  const {
    submissions = [],
    updateSubmission,
    deleteSubmission,
    deleteStudentSubmissionsForBookOrHw,
    deleteSubmissionsByTestId
  } = useEvaluation();
  const { data: curData } = useCurriculum();

  const [feedbackToast, setFeedbackToast] = useState(null);
  const [mistakeModalTest, setMistakeModalTest] = useState(null);
  const [manualTestModalData, setManualTestModalData] = useState({ isOpen: false, data: null });
  const [openSubjects, setOpenSubjects] = useState({});
  const [openTopics, setOpenTopics] = useState({});
  const [isEditTestModalOpen, setIsEditTestModalOpen] = useState(false);
  const [editingTest, setEditingTest] = useState(null);
  const [editTestFormData, setEditTestFormData] = useState({
    name: '',
    questionCount: 20,
    startQuestionNumber: 1,
    answerKey: {},
    pdfUrl: '',
    dueDate: ''
  });
  const [isSlicerModalOpen, setIsSlicerModalOpen] = useState(false);
  const [activeBookTab, setActiveBookTab] = useState('tests');
  const [testSearchQuery, setTestSearchQuery] = useState('');
  const [testStatusFilter, setTestStatusFilter] = useState('all');
  const [isFocusMode, setIsFocusMode] = useState(() => {
    try {
      return localStorage.getItem(`sbdp_focus_mode_${bookId}`) === 'true';
    } catch {
      return false;
    }
  });
  const [focusTestFilter, setFocusTestFilter] = useState('pending');
  const [isBulkSettingsModalOpen, setIsBulkSettingsModalOpen] = useState(false);
  const [bulkSettings, setBulkSettings] = useState({});
  const [isSavingBulk, setIsSavingBulk] = useState(false);
  const [showBookPdf, setShowBookPdf] = useState(false);

  const [selectedChartSubject, setSelectedChartSubject] = useState('all');
  const [selectedChartTopic, setSelectedChartTopic] = useState('all');
  const [bookChartMetric, setBookChartMetric] = useState('grouped');

  const queryStudentId = searchParams.get('studentId');
  const isFromTeacher =
    searchParams.get('fromTeacher') === 'true' ||
    (currentUser?.role !== 'student' && Boolean(queryStudentId));
  const isTeacherViewing =
    currentUser?.role === 'teacher' || currentUser?.role === 'admin' || isFromTeacher;

  const targetStudent = useMemo(() => {
    if (queryStudentId) {
      return (
        (users || []).find(
          (u) => String(u.id) === String(queryStudentId) || toUUID(u.id) === toUUID(queryStudentId)
        ) || { id: queryStudentId, name: 'Öğrenci' }
      );
    }
    return currentUser;
  }, [queryStudentId, users, currentUser]);

  const studentId = targetStudent?.id || currentUser?.id;

  const allStudentIds = useMemo(
    () => buildAllStudentIds(targetStudent, users),
    [targetStudent, users]
  );

  const book = useMemo(
    () => (books || []).find((b) => String(b.id) === String(bookId)),
    [books, bookId]
  );

  const bookData = useMemo(
    () =>
      computeBookAssignmentData({
        homeworks,
        bookId,
        targetStudent,
        bookTests,
        curData,
        book,
        allStudentIds,
        isTeacherViewing,
        currentUser
      }),
    [
      homeworks,
      bookId,
      targetStudent,
      bookTests,
      curData,
      book,
      allStudentIds,
      isTeacherViewing,
      currentUser
    ]
  );

  const subjectProgress = useMemo(
    () =>
      computeSubjectProgress({
        book,
        bookTests,
        bookData,
        submissions,
        studentId,
        targetStudent,
        homeworks,
        allStudentIds,
        isTeacherViewing,
        currentUser,
        curData
      }),
    [
      book,
      bookTests,
      bookData,
      submissions,
      studentId,
      targetStudent,
      homeworks,
      allStudentIds,
      isTeacherViewing,
      currentUser,
      curData
    ]
  );

  const nextIncompleteTest = useMemo(() => {
    for (const subj of subjectProgress) {
      for (const t of subj.directTests || []) {
        if (!t.isCompleted && !t.isLocked) return { test: t, subject: subj, topic: null };
      }
      for (const top of subj.topics || []) {
        for (const t of top.tests || []) {
          if (!t.isCompleted && !t.isLocked) return { test: t, subject: subj, topic: top };
        }
      }
    }
    return null;
  }, [subjectProgress]);

  const allFocusedTests = useMemo(() => {
    const list = [];
    subjectProgress.forEach((subj) => {
      (subj.directTests || []).forEach((t) =>
        list.push({ ...t, subjectName: subj.name, topicName: null, subjectId: subj.id })
      );
      (subj.topics || []).forEach((tp) => {
        (tp.tests || []).forEach((t) =>
          list.push({
            ...t,
            subjectName: subj.name,
            topicName: tp.name,
            subjectId: subj.id,
            topicId: tp.id
          })
        );
      });
    });
    return list;
  }, [subjectProgress]);

  const pendingFocusCount = useMemo(
    () => allFocusedTests.filter((t) => !t.isCompleted && !t.isLocked).length,
    [allFocusedTests]
  );
  const completedFocusCount = useMemo(
    () => allFocusedTests.filter((t) => t.isCompleted).length,
    [allFocusedTests]
  );
  const filteredFocusedTests = useMemo(() => {
    if (focusTestFilter === 'pending') return allFocusedTests.filter((t) => !t.isCompleted && !t.isLocked);
    if (focusTestFilter === 'completed') return allFocusedTests.filter((t) => t.isCompleted);
    return allFocusedTests;
  }, [allFocusedTests, focusTestFilter]);

  const filteredSubjectProgress = useMemo(() => {
    if (!testSearchQuery.trim() && testStatusFilter === 'all') return subjectProgress;
    const q = testSearchQuery.trim().toLowerCase();
    return subjectProgress
      .map((subj) => {
        const filteredDirect = (subj.directTests || []).filter((t) => {
          const matchQ = !q || t.name.toLowerCase().includes(q) || subj.name.toLowerCase().includes(q);
          const matchStatus =
            testStatusFilter === 'all' ||
            (testStatusFilter === 'completed' && t.isCompleted) ||
            (testStatusFilter === 'pending' && !t.isCompleted);
          return matchQ && matchStatus;
        });

        const filteredTopics = (subj.topics || [])
          .map((topic) => ({
            ...topic,
            tests: (topic.tests || []).filter((t) => {
              const matchQ =
                !q ||
                t.name.toLowerCase().includes(q) ||
                topic.name.toLowerCase().includes(q) ||
                subj.name.toLowerCase().includes(q);
              const matchStatus =
                testStatusFilter === 'all' ||
                (testStatusFilter === 'completed' && t.isCompleted) ||
                (testStatusFilter === 'pending' && !t.isCompleted);
              return matchQ && matchStatus;
            })
          }))
          .filter((topic) => topic.tests.length > 0);

        if (filteredDirect.length === 0 && filteredTopics.length === 0) return null;
        return { ...subj, directTests: filteredDirect, topics: filteredTopics };
      })
      .filter(Boolean);
  }, [subjectProgress, testSearchQuery, testStatusFilter]);

  // Keep units/topics closed by default under subjects; only auto-expand matches during active search
  useEffect(() => {
    const q = testSearchQuery.trim();
    if (!q) return;
    const matchedTopics = {};
    filteredSubjectProgress.forEach((subj) => {
      (subj.topics || []).forEach((tp) => {
        matchedTopics[tp.id] = true;
      });
    });
    if (Object.keys(matchedTopics).length > 0) {
      setOpenTopics((prev) => ({ ...prev, ...matchedTopics }));
    }
  }, [testSearchQuery, filteredSubjectProgress]);

  useEffect(() => {
    if (isBulkSettingsModalOpen) {
      const initial = {};
      subjectProgress.forEach((subj) => {
        subj.tests.forEach((t) => {
          let akString = '';
          if (t.answerKey && typeof t.answerKey === 'object') {
            const maxQ = Math.max(...Object.keys(t.answerKey).map(Number).filter((n) => !Number.isNaN(n)), 0);
            for (let i = 1; i <= maxQ; i++) akString += t.answerKey[i] || ' ';
          }
          initial[t.id] = {
            questionCount: t.questionCount || 20,
            answerKeyString: akString.trim()
          };
        });
      });
      setBulkSettings(initial);
    }
  }, [isBulkSettingsModalOpen, subjectProgress]);

  const totals = useMemo(() => {
    let overallCompleted = 0;
    let overallTotal = 0;
    let overallCorrect = 0;
    let overallWrong = 0;
    let overallBlank = 0;

    subjectProgress.forEach((subj) => {
      overallCompleted += subj.completedCount;
      overallTotal += subj.totalCount;
      subj.tests.forEach((test) => {
        if (test.isCompleted && test.bestSub) {
          overallCorrect += Number(
            test.bestSub.correct_count ?? test.bestSub.correctCount ?? test.bestSub.correct ?? 0
          );
          overallWrong += Number(
            test.bestSub.wrong_count ?? test.bestSub.wrongCount ?? test.bestSub.wrong ?? 0
          );
          overallBlank += Number(
            test.bestSub.empty_count ?? test.bestSub.blankCount ?? test.bestSub.blank ?? 0
          );
        }
      });
    });

    const overallPct = overallTotal > 0 ? Math.round((overallCompleted / overallTotal) * 100) : 0;
    const totalQ = overallCorrect + overallWrong + overallBlank;
    const overallSuccessRate = totalQ > 0 ? Math.round((overallCorrect / totalQ) * 100) : 0;

    return {
      overallCompleted,
      overallTotal,
      overallCorrect,
      overallWrong,
      overallBlank,
      overallPct,
      totalQ,
      overallSuccessRate
    };
  }, [subjectProgress]);

  const currentChartSubjectObj = useMemo(
    () =>
      selectedChartSubject === 'all'
        ? null
        : subjectProgress.find((s) => String(s.id) === String(selectedChartSubject)) || null,
    [subjectProgress, selectedChartSubject]
  );

  const currentChartTopicObj = useMemo(
    () =>
      !currentChartSubjectObj || selectedChartTopic === 'all'
        ? null
        : (currentChartSubjectObj.topics || []).find(
            (t) => String(t.id) === String(selectedChartTopic)
          ) || null,
    [currentChartSubjectObj, selectedChartTopic]
  );

  const subjectChartData = useMemo(() => {
    if (activeBookTab !== 'analytics') return [];
    return computeBookChartData(subjectProgress, selectedChartSubject, selectedChartTopic);
  }, [subjectProgress, selectedChartSubject, selectedChartTopic, activeBookTab]);

  const bookMistakeStats = useMemo(() => {
    if (activeBookTab !== 'analytics') {
      return {
        reasonDefs: {},
        totalWrongInBook: 0,
        totalClassified: 0,
        unclassifiedCount: 0,
        topReason: null,
        questionsList: [],
        testsWithMistakesList: [],
        pendingTestsList: [],
        classifiedTestsList: []
      };
    }
    return computeBookMistakeStats({
      subjectProgress,
      studentId,
      submissions,
      homeworks,
      currentUser
    });
  }, [subjectProgress, studentId, submissions, homeworks, currentUser, activeBookTab]);

  // Handlers
  const handleToggleFocusMode = () => {
    setIsFocusMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(`sbdp_focus_mode_${bookId}`, String(next));
      } catch {}
      return next;
    });
  };

  const toggleSubject = (subjId) => {
    setOpenSubjects((prev) => ({ ...prev, [subjId]: !(prev[subjId] !== false) }));
  };

  const toggleTopic = (topicId) => {
    setOpenTopics((prev) => ({ ...prev, [topicId]: !prev[topicId] }));
  };

  const expandAllSubjects = () => {
    const allS = {};
    const allT = {};
    subjectProgress.forEach((s) => {
      allS[s.id] = true;
      (s.topics || []).forEach((t) => {
        allT[t.id] = true;
      });
    });
    setOpenSubjects(allS);
    setOpenTopics(allT);
  };

  const collapseAllSubjects = () => {
    const allS = {};
    const allT = {};
    subjectProgress.forEach((s) => {
      allS[s.id] = false;
      (s.topics || []).forEach((t) => {
        allT[t.id] = false;
      });
    });
    setOpenSubjects(allS);
    setOpenTopics(allT);
  };

  const handleOpenEditTest = (test) => {
    const rawAns = test.answerKey || test.answer_key || {};
    const ansMeta = rawAns.__meta || {};
    let detectedStartQNo =
      Number(
        test.startQuestionNumber ||
          test.start_question_number ||
          test.ilkSoruNo ||
          ansMeta.startQuestionNumber
      ) || 1;
    if (detectedStartQNo === 1 && rawAns && typeof rawAns === 'object' && !Array.isArray(rawAns)) {
      const numericKeys = Object.keys(rawAns)
        .filter((k) => k !== '__meta' && !Number.isNaN(Number(k)))
        .map(Number)
        .sort((a, b) => a - b);
      if (numericKeys.length > 0 && numericKeys[0] > 1) detectedStartQNo = numericKeys[0];
    }

    setEditingTest(test);
    setEditTestFormData({
      name: test.name || '',
      questionCount: test.questionCount || 20,
      startQuestionNumber: detectedStartQNo,
      answerKey: test.answerKey || {},
      pdfUrl: test.pdfUrl || '',
      dueDate: test.testDueDate || test.dueDate || ''
    });
    setIsEditTestModalOpen(true);
  };

  const handleSaveEditTest = async () => {
    if (!editingTest || !editTestFormData.name?.trim()) return;
    try {
      const dStr = editTestFormData.dueDate || null;
      const startQNo = Number(editTestFormData.startQuestionNumber) || 1;
      const qCount = Number(editTestFormData.questionCount) || 20;
      const endQNo = startQNo + qCount - 1;
      const rawAnsKey = editTestFormData.answerKey || {};

      const cleanAnswerKey = {};
      Object.entries(rawAnsKey).forEach(([k, v]) => {
        if (k === '__meta' || k === 'meta') return;
        const num = Number(k);
        if (!Number.isNaN(num) && num >= startQNo && num <= endQNo) {
          cleanAnswerKey[num] = v;
          cleanAnswerKey[String(num)] = v;
        }
      });

      const ansMeta = rawAnsKey.__meta || {};
      const enrichedAnswerKey = {
        ...cleanAnswerKey,
        __meta: { ...ansMeta, startQuestionNumber: startQNo }
      };

      const nowIso = new Date().toISOString();
      const testUpdates = {
        bookId: String(book?.id || editingTest.bookId),
        subjectId: editingTest.subjectId ? String(editingTest.subjectId) : null,
        topicId: editingTest.topicId ? String(editingTest.topicId) : null,
        name: editTestFormData.name.trim(),
        questionCount: qCount,
        startQuestionNumber: startQNo,
        start_question_number: startQNo,
        answerKey: enrichedAnswerKey,
        pdfUrl: editTestFormData.pdfUrl || '',
        dueDate: dStr,
        testDueDate: dStr,
        date: dStr,
        updatedAt: nowIso
      };

      await updateTrackedBookTest(editingTest.id, testUpdates);

      const bId = String(book?.id || editingTest.bookId || '');
      const matchingHws = (homeworks || []).filter(
        (hw) =>
          hw.isBookAssignment &&
          (String(hw.bookId || hw.book_id) === bId ||
            (toUUID(hw.bookId) && toUUID(hw.bookId) === toUUID(bId)))
      );
      for (const mHw of matchingHws) {
        const nextDueMap = { ...(mHw.testDueDates || mHw.scheduleDates || {}) };
        if (dStr) nextDueMap[editingTest.id] = dStr;
        else delete nextDueMap[editingTest.id];
        await updateHomework(mHw.id, { testDueDates: nextDueMap });
      }

      if (typeof updateTrackedBook === 'function' && book?.id) {
        const matchTest = (t) =>
          String(t.id) === String(editingTest.id) ||
          (toUUID(t.id) && toUUID(t.id) === toUUID(editingTest.id)) ||
          (t.name &&
            editingTest.name &&
            String(t.name).trim().toLowerCase() === String(editingTest.name).trim().toLowerCase());

        const updatedSubjects = (book.subjects || []).map((s) => ({
          ...s,
          tests: (s.tests || []).map((t) =>
            matchTest(t) ? { ...t, ...testUpdates, id: t.id || editingTest.id } : t
          ),
          topics: (s.topics || []).map((tp) => ({
            ...tp,
            tests: (tp.tests || []).map((t) =>
              matchTest(t) ? { ...t, ...testUpdates, id: t.id || editingTest.id } : t
            )
          }))
        }));
        await updateTrackedBook(book.id, { subjects: updatedSubjects });
      }

      setIsEditTestModalOpen(false);
    } catch (err) {
      console.error('Save test error:', err);
    }
  };

  const handleOpenManualTest = (test = null, subjectName = '', topicName = '') => {
    if (test) {
      const bestSub = test.bestSub;
      setManualTestModalData({
        isOpen: true,
        data: {
          studentId,
          bookId: book?.id,
          bookTitle: book?.title,
          testId: test.id,
          testName: test.name,
          subject:
            subjectName ||
            test.subjectName ||
            (book?.subjects && book.subjects[0]?.name) ||
            'Genel',
          unitTopic: topicName || test.topicName || '',
          totalQuestions: test.questionCount || 20,
          startQuestionNumber:
            test.startQuestionNumber ||
            test.start_question_number ||
            test.answerKey?.__meta?.startQuestionNumber ||
            1,
          correctCount: bestSub?.correctCount || 0,
          wrongCount: bestSub?.wrongCount || 0,
          emptyCount:
            bestSub?.blankCount ??
            bestSub?.emptyCount ??
            Math.max(
              0,
              (test.questionCount || 20) -
                ((bestSub?.correctCount || 0) + (bestSub?.wrongCount || 0))
            ),
          submissionId: test.latestSubId || bestSub?.id,
          mistakeReasons: bestSub?.mistakeReasons || {},
          answerKey: test.answerKey || test.answer_key || test.raw_data?.answerKey,
          isOpenEnded: Boolean(
            test.isOpenEnded ||
              test.is_open_ended ||
              test.questionType === 'acik_uclu' ||
              book?.bookType === 'open_ended'
          ),
          studentAnswers:
            bestSub?.studentAnswers || bestSub?.studentAnswersMap || bestSub?.answers
        }
      });
    } else {
      setManualTestModalData({
        isOpen: true,
        data: { studentId, bookId: book?.id, bookTitle: book?.title }
      });
    }
  };

  const handleStartInStudyRoom = (test, subjectName = '', topicName = '') => {
    if (!test) return;
    const taskPayload = {
      id: test.id,
      testId: test.id,
      realTestId: test.id,
      bookTestId: test.id,
      bookId: book?.id,
      bookTitle: book?.title || 'Kitap',
      title: `${book?.title || 'Kitap'} • ${test.name || test.title || 'Test'}`,
      subtitle: topicName || subjectName || test.topicName || test.subjectName || book?.subject || '',
      subject: subjectName || test.subjectName || book?.subject || 'Genel',
      unit: topicName || subjectName || '',
      topic: topicName || test.topicName || '',
      pdfUrl: test.pdfUrl || test.pdf_url || book?.pdfUrl || book?.pdf_url || '',
      maxPage: book?.maxPage || book?.raw_data?.maxPage || null,
      hideAnswerKey: book?.hideAnswerKey !== false,
      questionCount:
        Number(test.questionCount) ||
        (test.answer_key
          ? Object.keys(test.answer_key).filter((k) => !k.startsWith('_')).length
          : test.answerKey
          ? Object.keys(test.answerKey).filter((k) => !k.startsWith('_')).length
          : 12),
      answerKey: test.answer_key || test.answerKey || test.correctAnswers,
      isOpenEnded: Boolean(
        test.isOpenEnded ||
          test.is_open_ended ||
          test.questionType === 'acik_uclu' ||
          book?.bookType === 'open_ended'
      ),
      sourceType: 'book',
      sourceLabel: '📚 Kütüphane Kitabı'
    };

    try {
      localStorage.setItem('study_active_selected_task', JSON.stringify(taskPayload));
    } catch {}
    navigate('/study-room', { state: { autoStartTask: taskPayload } });
  };

  const handleReviewTest = useCallback(
    (test) => {
      if (!test) return;
      const isHtmlOrDigital = Boolean(
        test.isHtml ||
          test.contentType === 'html' ||
          test.formatType === 'html' ||
          test.htmlPayload ||
          test.raw_data?.contentType === 'html' ||
          test.raw_data?.htmlPayload ||
          test.sourceType === 'questionBank'
      );
      const isExam =
        !isHtmlOrDigital &&
        (isExamBook(book) || test.type === 'physicalExam' || test.contentType === 'physicalExam');

      if (isExam) {
        navigate(
          `/physical-exam/${test.hwId || book?.id || test.id}?studentId=${studentId}&submissionId=${
            test.bestSub?.id || test.latestSubId || test.submissionId || test.submission?.id || ''
          }&fromTeacher=${isFromTeacher}`,
          { state: { from: `/student/books/${book?.id}?studentId=${studentId}&fromTeacher=${isFromTeacher}` } }
        );
        return;
      }
      const subId =
        test.bestSub?.id || test.latestSubId || test.submissionId || test.submission?.id;
      const fromState = {
        from: `/student/books/${book?.id}?studentId=${studentId}&fromTeacher=${isFromTeacher}`
      };
      if (subId) {
        navigate(`/review/${subId}?studentId=${studentId}&fromTeacher=${isFromTeacher}`, {
          state: fromState
        });
      } else {
        navigate(`/quiz-review/${test.id}?studentId=${studentId}&fromTeacher=${isFromTeacher}`, {
          state: fromState
        });
      }
    },
    [book, studentId, isFromTeacher, navigate]
  );

  const handleSaveBulkSettings = async () => {
    setIsSavingBulk(true);
    try {
      const promises = [];
      const bulkUpdatesMap = new Map();
      const nowIso = new Date().toISOString();
      Object.entries(bulkSettings).forEach(([testId, data]) => {
        const akStr = (data.answerKeyString || '').replace(/[^A-Ea-e]/g, '').toUpperCase();
        const akObj = {};
        for (let i = 0; i < akStr.length; i++) {
          akObj[i + 1] = akStr[i];
          akObj[String(i + 1)] = akStr[i];
        }
        const payload = {
          questionCount: Number(data.questionCount) || 20,
          answerKey: akObj,
          updatedAt: nowIso
        };
        bulkUpdatesMap.set(String(testId), payload);
        promises.push(updateTrackedBookTest(testId, payload));
      });
      await Promise.all(promises);

      if (typeof updateTrackedBook === 'function' && book?.id) {
        const updatedSubjects = (book.subjects || []).map((s) => ({
          ...s,
          tests: (s.tests || []).map((t) => {
            const u =
              bulkUpdatesMap.get(String(t.id)) ||
              (toUUID(t.id) && bulkUpdatesMap.get(String(toUUID(t.id))));
            return u ? { ...t, ...u } : t;
          }),
          topics: (s.topics || []).map((tp) => ({
            ...tp,
            tests: (tp.tests || []).map((t) => {
              const u =
                bulkUpdatesMap.get(String(t.id)) ||
                (toUUID(t.id) && bulkUpdatesMap.get(String(toUUID(t.id))));
              return u ? { ...t, ...u } : t;
            })
          }))
        }));
        await updateTrackedBook(book.id, { subjects: updatedSubjects });
      }
      setIsBulkSettingsModalOpen(false);
    } catch (err) {
      console.error('Save bulk error:', err);
    } finally {
      setIsSavingBulk(false);
    }
  };

  const handleAssignMistakeInModal = async (testItem, qNo, reasonLabel) => {
    const currentQ = testItem.wrongQuestions?.find((q) => q.qNo === qNo);
    const nextReason = currentQ?.reason === reasonLabel ? null : reasonLabel;

    setMistakeModalTest((prev) => {
      if (!prev) return null;
      const updatedWrongQ = (prev.wrongQuestions || []).map((q) =>
        q.qNo === qNo ? { ...q, reason: nextReason, rawReason: nextReason } : q
      );
      const newClassified = updatedWrongQ.filter((q) => Boolean(q.reason)).length;
      return {
        ...prev,
        wrongQuestions: updatedWrongQ,
        classifiedCount: newClassified,
        pendingCount: updatedWrongQ.length - newClassified
      };
    });

    try {
      const targetStudentId = String(targetStudent?.id || currentUser?.id || 'u1');
      const key1 = `mistake_reasons_${testItem.testId}_${targetStudentId}`;
      const key2 = `mistake_reasons_bt_${testItem.testId}_${targetStudentId}`;
      let prevObj = {};
      try {
        prevObj = JSON.parse(localStorage.getItem(key1) || '{}') || {};
      } catch {}
      const nextObj = { ...prevObj, [qNo]: nextReason };
      try {
        localStorage.setItem(key1, JSON.stringify(nextObj));
        localStorage.setItem(key2, JSON.stringify(nextObj));
      } catch {}

      const subTarget = submissions.find(
        (s) =>
          String(s.id) === String(testItem.latestSubId || testItem.subId) ||
          String(s.testId) === String(testItem.testId) ||
          String(s.bookTestId) === String(testItem.testId)
      );
      if (subTarget && updateSubmission) {
        const updatedAnswers = (subTarget.answers || []).map((a) => {
          const num = a.questionNo || a.questionIndex;
          if (num === qNo || String(num) === String(qNo)) {
            return { ...a, reason: nextReason, mistakeReason: nextReason };
          }
          return a;
        });
        await updateSubmission(subTarget.id, {
          mistakeReasons: { ...(subTarget.mistakeReasons || {}), [qNo]: nextReason },
          answers: updatedAnswers
        });
      }

      setFeedbackToast(
        nextReason
          ? `✓ Soru ${qNo}: "${nextReason}" kaydedildi!`
          : `Soru ${qNo} sebebi kaldırıldı`
      );
      setTimeout(() => setFeedbackToast(null), 2500);
    } catch (err) {
      console.error(err);
    }
  };

  const canResetTestResult = Boolean(isTeacherViewing || bookData?.isSelfAdded);

  const handleResetTestResult = async (test, e) => {
    if (e) e.stopPropagation();
    if (!canResetTestResult) {
      setFeedbackToast('Atanan kitaplardaki çözülmüş testler öğrenci tarafından sıfırlanamaz.');
      setTimeout(() => setFeedbackToast(null), 3000);
      return;
    }
    if (
      !test ||
      !window.confirm(
        `"${test.name || 'Bu test'}" sonucunu sıfırlamak istiyor musunuz? Tüm çözülmüş kayıtları ve istatistikleri silinecektir.`
      )
    ) {
      return;
    }

    try {
      const allTestIdentifiers = [
        test.id,
        test.testId,
        test.bookTestId,
        test.realTestId,
        test.latestSubId,
        test.bestSub?.id,
        test.bestSub?.testId,
        test.bestSub?.supabaseId
      ].filter(Boolean);

      allTestIdentifiers.forEach((id) => {
        purgeTestCache(id, studentId);
        purgeTestCache(id);
      });

      if (test.latestSubId) await deleteSubmission(test.latestSubId);
      if (test.bestSub?.id) await deleteSubmission(test.bestSub.id);
      if (test.bestSub?.supabaseId) await deleteSubmission(test.bestSub.supabaseId);
      if (typeof deleteSubmissionsByTestId === 'function' && test.id) {
        await deleteSubmissionsByTestId(test.id);
      }
      if (typeof deleteStudentSubmissionsForBookOrHw === 'function') {
        await deleteStudentSubmissionsForBookOrHw(studentId, null, book?.id, allTestIdentifiers);
      }
      if (typeof clearHomeworkSubmissionsForStudent === 'function') {
        await clearHomeworkSubmissionsForStudent(null, studentId, book?.id, allTestIdentifiers);
      }

      if (typeof window !== 'undefined') {
        allTestIdentifiers.forEach((id) => {
          window.dispatchEvent(
            new CustomEvent('test-cache-purged', { detail: { testId: id, studentId } })
          );
          window.dispatchEvent(
            new CustomEvent('test-reset-cleared', { detail: { testId: id, studentId } })
          );
        });
        window.dispatchEvent(
          new CustomEvent('test-reset', { detail: { testId: test.id, studentId, bookId: book?.id } })
        );
        window.dispatchEvent(
          new CustomEvent('submissions-updated', { detail: { testId: test.id, studentId } })
        );
      }

      setFeedbackToast(`✓ "${test.name}" başarıyla sıfırlandı!`);
      setTimeout(() => setFeedbackToast(null), 2500);
    } catch (err) {
      console.error('Reset test error:', err);
    }
  };

  const isDataLoading = booksLoading || (hwLoading && homeworks.length === 0);

  return {
    navigate,
    currentUser,
    isTeacherViewing,
    isFromTeacher,
    targetStudent,
    studentId,
    book,
    bookData,
    isDataLoading,
    subjectProgress,
    filteredSubjectProgress,
    nextIncompleteTest,
    allFocusedTests,
    filteredFocusedTests,
    pendingFocusCount,
    completedFocusCount,
    totals,
    subjectChartData,
    currentChartSubjectObj,
    currentChartTopicObj,
    bookMistakeStats,
    activeBookTab,
    setActiveBookTab,
    testSearchQuery,
    setTestSearchQuery,
    testStatusFilter,
    setTestStatusFilter,
    isFocusMode,
    handleToggleFocusMode,
    focusTestFilter,
    setFocusTestFilter,
    openSubjects,
    openTopics,
    toggleSubject,
    toggleTopic,
    expandAllSubjects,
    collapseAllSubjects,
    selectedChartSubject,
    setSelectedChartSubject,
    selectedChartTopic,
    setSelectedChartTopic,
    bookChartMetric,
    setBookChartMetric,
    showBookPdf,
    setShowBookPdf,
    feedbackToast,
    // Modals
    mistakeModalTest,
    setMistakeModalTest,
    manualTestModalData,
    setManualTestModalData,
    isEditTestModalOpen,
    setIsEditTestModalOpen,
    editingTest,
    editTestFormData,
    setEditTestFormData,
    isBulkSettingsModalOpen,
    setIsBulkSettingsModalOpen,
    bulkSettings,
    setBulkSettings,
    isSavingBulk,
    isSlicerModalOpen,
    setIsSlicerModalOpen,
    // Handlers
    handleOpenEditTest,
    handleSaveEditTest,
    handleOpenManualTest,
    handleStartInStudyRoom,
    handleReviewTest,
    handleSaveBulkSettings,
    handleAssignMistakeInModal,
    canResetTestResult,
    handleResetTestResult
  };
}
