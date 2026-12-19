import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useUser } from '../../../context/UserContext';
import { useQuestionBank } from '../../../context/QuestionBankContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useSchedule } from '../../../context/ScheduleContext';
import { useAuth } from '../../../context/AuthContext';
import { toUUID } from '../../../services/supabaseService';
import { compressImageToWebP } from '../../../services/imageCompressionService';
import { getLeitnerOverview } from '../../../services/spacedRepetitionService';
import { resolveTestQuestions } from '../../../utils/testResolver';
import { scheduleRemedialTestInProgram } from '../../../services/remedialSpacedRepetitionService';
import { buildDeletedBookFilter } from '../../../services/unifiedResultAdapter';
import {
  DAYS_LIST,
  readDeletedIdSet,
  filterActiveBooksAndCheck,
  buildCurTestsMap,
  buildAllBookTestsMap,
  computeRemedialTests,
  computeTestGroupedSubmissions,
  computeAvailableBooks,
  filterAndSortWaSubmissions,
  computeBookSequentialMistakes,
  exportBookMistakesCSV,
  computeAllFlatWrongQuestions,
  computeRemedialTestsLeitnerData,
  computeOverallMistakeStats,
  isErrorResolved
} from '../domain/wrongAnswersSelectors';

export function useWrongAnswers() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();
  const { submissions } = useEvaluation();
  const { users } = useUser();
  const { questions: bankQuestions = [], deleteQuestion } = useQuestionBank();
  const { data: curData } = useCurriculum();
  const { homeworks = [] } = useHomework();
  const { books = [], bookTests = [] } = useTrackedBooks();
  const {
    getCoachingProfileForStudent,
    coachingProfiles = [],
    saveCoachingProfile,
    addStudentError,
    updateStudentError,
    deleteStudentError
  } = useCoaching();
  const { addSchedule } = useSchedule();

  const deletedBookFilter = useMemo(
    () => buildDeletedBookFilter({ submissions, homeworks, books, bookTests }),
    [submissions, homeworks, books, bookTests]
  );

  const filteredSubmissions = useMemo(
    () => deletedBookFilter.filterSubmissions(submissions),
    [deletedBookFilter, submissions]
  );
  const filteredHomeworks = useMemo(
    () => deletedBookFilter.filterHomeworks(homeworks),
    [deletedBookFilter, homeworks]
  );
  const filteredBooks = useMemo(
    () => deletedBookFilter.filterBooks(books),
    [deletedBookFilter, books]
  );
  const filteredBookTests = useMemo(
    () => deletedBookFilter.filterBookTests(bookTests),
    [deletedBookFilter, bookTests]
  );

  const deletedBookIdsSet = useMemo(
    () => readDeletedIdSet('eTestDeletedBooks', ['b_', 'book_']),
    [submissions, homeworks, books, bookTests]
  );
  const deletedHwIdsSet = useMemo(
    () => readDeletedIdSet('eTestDeletedHomeworks'),
    [submissions, homeworks, books, bookTests]
  );
  const deletedSubmissionsSet = useMemo(
    () => readDeletedIdSet('eTestDeletedSubmissions'),
    [submissions, homeworks, books, bookTests]
  );

  const { activeBooks, activeBookCheck } = useMemo(
    () => filterActiveBooksAndCheck(filteredBooks, deletedBookIdsSet),
    [filteredBooks, deletedBookIdsSet]
  );

  const activeBookTests = useMemo(
    () =>
      (filteredBookTests || []).filter((t) => {
        if (!t || t.isDeleted || t.deleted || t.deleted_at) return false;
        const bId = String(t.bookId || '').trim();
        if (!bId) return true;
        const uId = toUUID(bId);
        return !(deletedBookIdsSet.has(bId) || (uId && deletedBookIdsSet.has(String(uId))));
      }),
    [filteredBookTests, deletedBookIdsSet]
  );

  const activeHomeworks = useMemo(
    () =>
      (filteredHomeworks || []).filter((h) => {
        if (!h || h.isDeleted || h.deleted || h.deleted_at) return false;
        const sId = String(h.id || '').trim();
        const uId = toUUID(sId);
        if (deletedHwIdsSet.has(sId) || (uId && deletedHwIdsSet.has(String(uId)))) return false;
        const bId = String(h.bookId || (h.raw_data && h.raw_data.bookId) || '').trim();
        if (bId) {
          const bU = toUUID(bId);
          if (deletedBookIdsSet.has(bId) || (bU && deletedBookIdsSet.has(String(bU)))) return false;
        }
        return true;
      }),
    [filteredHomeworks, deletedHwIdsSet, deletedBookIdsSet]
  );

  const studentMembers = useMemo(
    () => (users || []).filter((u) => u.role === 'student'),
    [users]
  );
  const [selectedStudent, setSelectedStudent] = useState(null);

  useEffect(() => {
    if (currentUser?.role === 'student') {
      setSelectedStudent(currentUser);
    } else if (studentMembers.length > 0 && !selectedStudent) {
      setSelectedStudent(studentMembers[0]);
    }
  }, [currentUser, studentMembers, selectedStudent]);

  const [activeMainTab, setActiveMainTab] = useState('remedial');
  const [reviewFilter, setReviewFilter] = useState('unreviewed');
  const [selectedSubject, setSelectedSubject] = useState('Tümü');
  const [sortBy, setSortBy] = useState('date_desc');
  const [isSlicerModalOpen, setIsSlicerModalOpen] = useState(false);
  const [programToast, setProgramToast] = useState(null);
  const [openDaySelectorId, setOpenDaySelectorId] = useState(null);

  useEffect(() => {
    if (location.state?.subject !== undefined) {
      setSelectedSubject(location.state.subject || 'Tümü');
    }
  }, [location.state]);

  const currentStudentId = String(selectedStudent?.id || currentUser?.id || '').trim();

  const allStudentIds = useMemo(() => {
    const ids = new Set();
    if (currentStudentId) {
      ids.add(currentStudentId);
      const u = toUUID(currentStudentId);
      if (u) ids.add(String(u));
    }
    if (currentUser?.id) {
      const uid = String(currentUser.id).trim();
      ids.add(uid);
      const u = toUUID(uid);
      if (u) ids.add(String(u));
    }
    if (selectedStudent?.id) {
      const sid = String(selectedStudent.id).trim();
      ids.add(sid);
      const u = toUUID(sid);
      if (u) ids.add(String(u));
    }
    return ids;
  }, [currentStudentId, currentUser, selectedStudent]);

  const studentGradeName = useMemo(() => {
    const gId = selectedStudent?.gradeId || currentUser?.gradeId || 'grade-8';
    const found = (curData?.grades || []).find((g) => g.id === gId);
    if (found) return found.name;
    const match = String(gId).match(/\d+/);
    return match ? `${match[0]}. Sınıf` : '8. Sınıf';
  }, [selectedStudent, currentUser, curData?.grades]);

  const remedialTests = useMemo(
    () =>
      computeRemedialTests({
        bankQuestions,
        activeHomeworks,
        submissions: filteredSubmissions,
        allStudentIds,
        currentStudentId,
        deletedSubmissionsSet,
        deletedHwIdsSet,
        deletedBookIdsSet,
        activeBookCheck
      }),
    [
      bankQuestions,
      activeHomeworks,
      filteredSubmissions,
      allStudentIds,
      currentStudentId,
      deletedSubmissionsSet,
      deletedHwIdsSet,
      deletedBookIdsSet,
      activeBookCheck
    ]
  );

  const [reviewedSubSet, setReviewedSubSet] = useState(() => {
    try {
      const saved = localStorage.getItem('eTestReviewedSubmissions');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  const toggleSubmissionReviewed = useCallback((subId, e) => {
    if (e) e.stopPropagation();
    setReviewedSubSet((prev) => {
      const next = new Set(prev);
      if (next.has(subId)) next.delete(subId);
      else next.add(subId);
      try {
        localStorage.setItem('eTestReviewedSubmissions', JSON.stringify(Array.from(next)));
      } catch {}
      return next;
    });
  }, []);

  const [viewMode, setViewMode] = useState('table');
  const [remedialViewMode, setRemedialViewMode] = useState('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [wrongOnlyFilter, setWrongOnlyFilter] = useState(false);
  const [isLeitnerModalOpen, setIsLeitnerModalOpen] = useState(false);
  const [leitnerPracticeQuestions, setLeitnerPracticeQuestions] = useState([]);
  const [selectedLeitnerBoxLevel, setSelectedLeitnerBoxLevel] = useState('all');

  const [showAddModal, setShowAddModal] = useState(false);
  const [viewingErrorModal, setViewingErrorModal] = useState(null);
  const [notebookStatusFilter, setNotebookStatusFilter] = useState('all');
  const [notebookSearchQuery, setNotebookSearchQuery] = useState('');
  const [showClassifiedQuestions, setShowClassifiedQuestions] = useState(false);

  const [newErrorForm, setNewErrorForm] = useState({
    homeworkId: '',
    testTitle: '',
    subject: 'Matematik',
    topic: '',
    questionNo: '',
    imageUrl: '',
    reason: '⚡ İşlem Hatası',
    note: '',
    solutionNote: ''
  });

  const activeStudent = useMemo(
    () =>
      selectedStudent ||
      (currentUser?.role === 'student' ? currentUser : studentMembers[0]) || {
        id: 'u1',
        name: 'Öğrenci'
      },
    [selectedStudent, currentUser, studentMembers]
  );

  const currentProfile = useMemo(() => {
    if (!activeStudent?.id) return null;
    return getCoachingProfileForStudent(activeStudent.id);
  }, [getCoachingProfileForStudent, activeStudent]);

  const studentErrors = useMemo(() => currentProfile?.errors || [], [currentProfile]);
  const visibleStudentErrors = useMemo(
    () => (studentErrors || []).filter((err) => !deletedBookFilter.isDeletedBookError(err)),
    [studentErrors, deletedBookFilter]
  );
  const allCurTestsMap = useMemo(() => buildCurTestsMap(curData), [curData]);
  const allBookTestsMap = useMemo(
    () => buildAllBookTestsMap(activeBooks, activeBookTests),
    [activeBooks, activeBookTests]
  );

  const { allSubmissions, testGroupedSubmissions } = useMemo(
    () =>
      computeTestGroupedSubmissions({
        submissions: filteredSubmissions,
        activeHomeworks,
        activeBooks,
        activeBookCheck,
        allBookTestsMap,
        allCurTestsMap,
        bankQuestions,
        activeStudent,
        reviewedSubSet,
        deletedSubmissionsSet,
        deletedHwIdsSet,
        deletedBookIdsSet
      }),
    [
      filteredSubmissions,
      activeHomeworks,
      activeBooks,
      activeBookCheck,
      allBookTestsMap,
      allCurTestsMap,
      bankQuestions,
      activeStudent,
      reviewedSubSet,
      deletedSubmissionsSet,
      deletedHwIdsSet,
      deletedBookIdsSet
    ]
  );

  const unreviewedSubmissions = useMemo(
    () => testGroupedSubmissions.filter((s) => !s.isReviewed),
    [testGroupedSubmissions]
  );
  const reviewedSubmissions = useMemo(
    () => testGroupedSubmissions.filter((s) => s.isReviewed),
    [testGroupedSubmissions]
  );
  const currentTabBaseList = useMemo(
    () => (reviewFilter === 'reviewed' ? reviewedSubmissions : unreviewedSubmissions),
    [reviewFilter, unreviewedSubmissions, reviewedSubmissions]
  );

  const availableBooks = useMemo(
    () => computeAvailableBooks(testGroupedSubmissions, activeBooks),
    [testGroupedSubmissions, activeBooks]
  );

  const [selectedBookId, setSelectedBookId] = useState('all');
  const [bookMistakesViewMode, setBookMistakesViewMode] = useState('tests');
  const [showPrintModal, setShowPrintModal] = useState(false);

  useEffect(() => {
    if (selectedBookId !== 'all') {
      const exists = availableBooks.some(
        (b) =>
          String(b.id) === String(selectedBookId) ||
          String(b.title).toLowerCase() === String(selectedBookId).toLowerCase()
      );
      if (!exists) setSelectedBookId('all');
    }
  }, [availableBooks, selectedBookId]);

  const selectedBook = useMemo(() => {
    if (!selectedBookId || selectedBookId === 'all') return null;
    return (
      availableBooks.find(
        (b) =>
          String(b.id) === String(selectedBookId) ||
          String(b.title).toLowerCase() === String(selectedBookId).toLowerCase()
      ) || null
    );
  }, [availableBooks, selectedBookId]);

  const filteredTestSubmissions = useMemo(
    () =>
      filterAndSortWaSubmissions({
        currentTabBaseList,
        selectedSubject,
        searchQuery,
        wrongOnlyFilter,
        sortBy,
        selectedBookId,
        activeBooks,
        activeBookTests
      }),
    [
      currentTabBaseList,
      selectedSubject,
      searchQuery,
      wrongOnlyFilter,
      sortBy,
      selectedBookId,
      activeBooks,
      activeBookTests
    ]
  );

  const bookSequentialMistakes = useMemo(
    () =>
      computeBookSequentialMistakes({
        filteredTestSubmissions,
        activeBooks,
        activeBookTests,
        bankQuestions,
        sortBy
      }),
    [filteredTestSubmissions, activeBooks, activeBookTests, bankQuestions, sortBy]
  );

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [notebookPage, setNotebookPage] = useState(1);
  const [notebookPageSize, setNotebookPageSize] = useState(12);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchQuery,
    selectedSubject,
    wrongOnlyFilter,
    sortBy,
    activeMainTab,
    reviewFilter,
    pageSize,
    selectedBookId
  ]);

  useEffect(() => {
    setNotebookPage(1);
  }, [notebookStatusFilter, notebookSearchQuery, selectedSubject, notebookPageSize]);

  const totalSubmissionsCount = filteredTestSubmissions.length;
  const totalSubmissionsPages =
    pageSize === 'all' ? 1 : Math.max(1, Math.ceil(totalSubmissionsCount / (Number(pageSize) || 10)));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalSubmissionsPages);

  const paginatedSubmissions = useMemo(() => {
    if (pageSize === 'all') return filteredTestSubmissions;
    const numSize = Number(pageSize) || 10;
    const start = (safeCurrentPage - 1) * numSize;
    return filteredTestSubmissions.slice(start, start + numSize);
  }, [filteredTestSubmissions, safeCurrentPage, pageSize]);

  const totalWrongQuestionsCount = useMemo(
    () => (testGroupedSubmissions || []).reduce((acc, s) => acc + (s?.wrongQuestions?.length || 0), 0),
    [testGroupedSubmissions]
  );
  const totalBlankQuestionsCount = useMemo(
    () => (testGroupedSubmissions || []).reduce((acc, s) => acc + (s?.blankQuestions?.length || 0), 0),
    [testGroupedSubmissions]
  );
  const currentWrongCount = useMemo(
    () => (currentTabBaseList || []).reduce((acc, s) => acc + (s?.wrongQuestions?.length || 0), 0),
    [currentTabBaseList]
  );
  const currentBlankCount = useMemo(
    () => (currentTabBaseList || []).reduce((acc, s) => acc + (s?.blankQuestions?.length || 0), 0),
    [currentTabBaseList]
  );

  const allFlatWrongQuestions = useMemo(
    () =>
      computeAllFlatWrongQuestions({
        testGroupedSubmissions,
        remedialTests,
        submissions: filteredSubmissions,
        bankQuestions,
        allStudentIds
      }),
    [testGroupedSubmissions, remedialTests, filteredSubmissions, bankQuestions, allStudentIds]
  );

  const leitnerOverview = useMemo(() => {
    const sId = selectedStudent?.id || currentUser?.id || 'default_student';
    return getLeitnerOverview(sId, allFlatWrongQuestions);
  }, [selectedStudent, currentUser, allFlatWrongQuestions]);

  const remedialTestsLeitnerData = useMemo(
    () =>
      computeRemedialTestsLeitnerData({
        remedialTests,
        submissions: filteredSubmissions,
        allStudentIds
      }),
    [remedialTests, filteredSubmissions, allStudentIds]
  );

  const filteredStudentErrors = useMemo(() => {
    const q = notebookSearchQuery.toLowerCase().trim();
    const list = visibleStudentErrors.filter((err) => {
      const matchSubject = selectedSubject === 'Tümü' || err.subject === selectedSubject;
      const resolved = isErrorResolved(err);
      const matchStatus =
        notebookStatusFilter === 'all' ||
        (notebookStatusFilter === 'resolved' ? resolved : !resolved);
      const matchQuery =
        !q ||
        (err.testTitle || '').toLowerCase().includes(q) ||
        (err.topic || '').toLowerCase().includes(q) ||
        (err.note || '').toLowerCase().includes(q) ||
        (err.reason || '').toLowerCase().includes(q);
      return matchSubject && matchStatus && matchQuery;
    });

    return [...list].sort((a, b) =>
      sortBy === 'date_asc'
        ? new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
        : new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
  }, [visibleStudentErrors, selectedSubject, notebookStatusFilter, notebookSearchQuery, sortBy]);

  const totalNotebookCount = filteredStudentErrors.length;
  const totalNotebookPages =
    notebookPageSize === 'all'
      ? 1
      : Math.max(1, Math.ceil(totalNotebookCount / (Number(notebookPageSize) || 12)));
  const safeNotebookPage = Math.min(Math.max(1, notebookPage), totalNotebookPages);

  const paginatedNotebookErrors = useMemo(() => {
    if (notebookPageSize === 'all') return filteredStudentErrors;
    const numSize = Number(notebookPageSize) || 12;
    const startIdx = (safeNotebookPage - 1) * numSize;
    return filteredStudentErrors.slice(startIdx, startIdx + numSize);
  }, [filteredStudentErrors, safeNotebookPage, notebookPageSize]);

  const overallMistakeStats = useMemo(
    () =>
      computeOverallMistakeStats({
        allSubmissions,
        activeHomeworks,
        studentErrors: visibleStudentErrors,
        currentWrongCount,
        currentBlankCount,
        studentId: selectedStudent?.id || currentUser?.id
      }),
    [
      allSubmissions,
      activeHomeworks,
      visibleStudentErrors,
      currentWrongCount,
      currentBlankCount,
      selectedStudent?.id,
      currentUser?.id
    ]
  );

  const resolveCoachingProfile = useCallback(
    (studentId) => {
      const sUuid = toUUID(studentId);
      return (
        getCoachingProfileForStudent(studentId) ||
        (coachingProfiles || []).find((p) => {
          if (!p) return false;
          const pSid = String(p.studentId || p.userId || p.id || '');
          return pSid === String(studentId) || (sUuid && (pSid === sUuid || toUUID(pSid) === sUuid));
        }) || {
          id: `cp_${studentId}`,
          studentId,
          weeklyProgram: DAYS_LIST.map((d) => ({ day: d, items: [] }))
        }
      );
    },
    [getCoachingProfileForStudent, coachingProfiles]
  );

  const handleAddTestToProgram = async (testItem, targetDayKey) => {
    const studentId = selectedStudent?.id || currentUser?.id;
    if (!studentId) return;
    const profile = resolveCoachingProfile(studentId);
    const rawProg = Array.isArray(profile.weeklyProgram)
      ? profile.weeklyProgram
      : DAYS_LIST.map((d) => ({ day: d, items: [] }));

    const newItem = {
      id: `remedial_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      text: testItem.title || testItem.name || `${testItem.subject || 'Ders'} Telafi Testi`,
      title: testItem.title || testItem.name || `${testItem.subject || 'Ders'} Telafi Testi`,
      subject: testItem.subject || 'Genel',
      qCount: testItem.questionCount || testItem.totalQuestions || testItem.questionsList?.length || 1,
      targetCount:
        testItem.questionCount || testItem.totalQuestions || testItem.questionsList?.length || 1,
      questionCount:
        testItem.questionCount || testItem.totalQuestions || testItem.questionsList?.length || 1,
      testId: testItem.id,
      realTestId: testItem.id,
      hwId: testItem.hwId || testItem.id,
      type: 'remedialTest',
      taskType: 'remedialTest',
      isTeacherRemedial: true,
      isRemedial: true,
      isRemedialTest: true,
      stage: 1,
      done: false,
      targetDayKey
    };

    const updatedProg = rawProg.map((dObj) => {
      if (dObj.day === targetDayKey) {
        const existing = dObj.items || [];
        const alreadyHas = existing.some(
          (it) => String(it.testId || it.realTestId || it.hwId || it.id) === String(testItem.id)
        );
        return { ...dObj, items: alreadyHas ? existing : [...existing, newItem] };
      }
      return dObj;
    });

    await saveCoachingProfile({ ...profile, studentId, weeklyProgram: updatedProg });

    if (addSchedule) {
      try {
        await addSchedule({
          studentId,
          day: targetDayKey,
          title: `[Telafi] ${testItem.title || testItem.name || 'Özel Telafi Testi'}`,
          done: false
        });
      } catch {}
    }

    setProgramToast(
      `✓ "${testItem.title || 'Test'}" ${targetDayKey} gününün çalışma programına eklendi!`
    );
    setTimeout(() => setProgramToast(null), 3500);
    setOpenDaySelectorId(null);
  };

  const handleAddSpacedRepetitionPlan = async (testItem) => {
    const studentId = selectedStudent?.id || currentUser?.id;
    if (!studentId) return;
    const profile = resolveCoachingProfile(studentId);
    const updatedProg = scheduleRemedialTestInProgram({
      currentWeeklyProgram: profile.weeklyProgram || [],
      testItem: {
        id: testItem.id,
        hwId: testItem.hwId || testItem.id,
        title: testItem.title || testItem.name || 'Özel Telafi Testi',
        subject: testItem.subject || 'Genel',
        questionCount:
          testItem.questionCount || testItem.totalQuestions || testItem.questionsList?.length || 1
      },
      intervals: testItem.repetitionIntervals || [0, 3, 7, 15],
      studentId
    });

    await saveCoachingProfile({ ...profile, studentId, weeklyProgram: updatedProg });

    if (addSchedule) {
      try {
        const todayIdx = (new Date().getDay() + 6) % 7;
        const intervals = testItem.repetitionIntervals || [0, 3, 7, 15];
        for (let i = 0; i < intervals.length; i++) {
          const iv = intervals[i];
          const targetDayKey = DAYS_LIST[(todayIdx + iv) % 7];
          await addSchedule({
            studentId,
            day: targetDayKey,
            title: `[${i + 1}. Tekrar - ${iv === 0 ? 'Bugün' : `${iv}g`}] ${
              testItem.title || testItem.name || 'Özel Telafi Testi'
            }`,
            done: false
          });
        }
      } catch {}
    }

    setProgramToast(
      `🎯 "${testItem.title || 'Test'}" için aralıklı tekrar planı (Bugün, 3, 7, 15 Gün) programınıza eklendi!`
    );
    setTimeout(() => setProgramToast(null), 4000);
    setOpenDaySelectorId(null);
  };

  const handlePracticeTestMistakes = (testItem, subItem) => {
    if (!testItem || !subItem) return;
    const resolvedQuestions =
      testItem.questionsList?.length > 0
        ? testItem.questionsList
        : resolveTestQuestions(testItem, bankQuestions || []);
    const answers = subItem.answers || subItem.formattedAnswers || [];
    const mistakeQuestions = [];

    resolvedQuestions.forEach((q, idx) => {
      const qNo = idx + 1;
      const ans =
        (Array.isArray(answers)
          ? answers.find(
              (a) =>
                Number(a.questionNo || a.questionNoInSection || a.number || a.qNo) === qNo ||
                String(a.questionId || a.id).includes(`_${qNo}`)
            )
          : null) || answers[idx];
      const isRight = ans ? ans.isCorrect === true || ans.evalStatus === 'correct' : false;
      if (!isRight) {
        mistakeQuestions.push({
          ...q,
          id: q.id ? `${testItem.id}_${q.id}` : `${testItem.id}_q${qNo}`,
          testId: testItem.id,
          questionNo: qNo,
          subject: testItem.subject || q.subject || 'Telafi',
          topic: testItem.topic || q.topic || '',
          unit: testItem.unit || q.unit || '',
          imageUrl:
            q.imageUrl ||
            (Array.isArray(testItem.imageUrls)
              ? testItem.imageUrls[idx]
              : testItem.imageUrl && idx === 0
              ? testItem.imageUrl
              : null),
          correctAnswer:
            q.correctAnswer !== undefined
              ? q.correctAnswer
              : typeof q.correctAnswerLetter === 'string'
              ? q.correctAnswerLetter.toUpperCase().charCodeAt(0) - 65
              : 0
        });
      }
    });

    if (mistakeQuestions.length === 0) {
      alert('Bu testte tüm soruları doğru çözmüşsünüz! Tebrikler! 🎉');
      return;
    }

    setLeitnerPracticeQuestions(mistakeQuestions);
    setIsLeitnerModalOpen(true);
  };

  const handleDeleteRemedialTest = async (testId, testTitle, e) => {
    if (e) e.stopPropagation();
    const isTeacher = currentUser?.role === 'teacher' || currentUser?.role === 'admin';
    const testObj = remedialTests.find((t) => String(t.id) === String(testId));
    const isTeacherTask = Boolean(
      testObj?.teacherAssigned ||
        testObj?.isTeacherRemedial ||
        testObj?.assignedTeacherId ||
        testObj?.createdBy === 'teacher' ||
        testObj?.source === 'teacher'
    );
    if (!isTeacher && isTeacherTask) {
      alert(
        'Öğretmeniniz tarafından atanan telafi testleri öğrenciler tarafından silinemez veya değiştirilemez.'
      );
      return;
    }
    if (window.confirm(`"${testTitle || 'Bu telafi testini'}" silmek istediğinize emin misiniz?`)) {
      try {
        await deleteQuestion(testId);
      } catch (err) {
        console.error('Test silinirken hata:', err);
      }
    }
  };

  const handleOpenReview = useCallback(
    (subId, e) => {
      if (e) e.stopPropagation();
      navigate(`/review/${subId}`, {
        state: { from: '/wrong-answers', subject: selectedSubject }
      });
    },
    [navigate, selectedSubject]
  );

  const handleOpenAddModal = (defaultSub = null) => {
    setNewErrorForm({
      homeworkId: defaultSub?.id || '',
      testTitle: defaultSub?.testTitle || defaultSub?.title || '',
      subject: defaultSub?.subject || 'Matematik',
      topic: defaultSub?.topic || (defaultSub?.unit ? `Ünite: ${defaultSub.unit}` : ''),
      questionNo: '',
      imageUrl: '',
      reason: '⚡ İşlem Hatası',
      note: '',
      solutionNote: ''
    });
    setShowAddModal(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToWebP(file, 1400, 0.82);
      setNewErrorForm((prev) => ({ ...prev, imageUrl: compressed?.dataUrl || compressed }));
    } catch {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewErrorForm((prev) => ({ ...prev, imageUrl: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveNewError = async (e) => {
    e?.preventDefault();
    if (!newErrorForm.testTitle?.trim()) {
      alert('Lütfen test veya kitap adını girin.');
      return;
    }
    const targetId = currentStudentId || selectedStudent?.id;
    if (!targetId) return;
    await addStudentError(targetId, {
      ...newErrorForm,
      testTitle: newErrorForm.testTitle.trim(),
      topic: newErrorForm.topic.trim(),
      questionNo: newErrorForm.questionNo.trim(),
      note: newErrorForm.note.trim(),
      solutionNote: newErrorForm.solutionNote.trim(),
      status: 'active',
      isResolved: false
    });
    setShowAddModal(false);
    setNewErrorForm({
      homeworkId: '',
      testTitle: '',
      subject: 'Matematik',
      topic: '',
      questionNo: '',
      imageUrl: '',
      reason: '⚡ İşlem Hatası',
      note: '',
      solutionNote: ''
    });
  };

  const handleToggleErrorResolved = async (errItem, e) => {
    if (e) e.stopPropagation();
    const targetId = currentStudentId || selectedStudent?.id;
    if (!targetId || !errItem) return;
    const nextResolved = !isErrorResolved(errItem);
    await updateStudentError(targetId, errItem.id, {
      isResolved: nextResolved,
      status: nextResolved ? 'resolved' : 'active'
    });
    if (viewingErrorModal && viewingErrorModal.id === errItem.id) {
      setViewingErrorModal((prev) =>
        prev ? { ...prev, isResolved: nextResolved, status: nextResolved ? 'resolved' : 'active' } : null
      );
    }
  };

  const handleDeleteErrorRecord = async (errId, e) => {
    if (e) e.stopPropagation();
    const targetId = currentStudentId || selectedStudent?.id;
    if (!targetId) return;
    if (window.confirm('Bu soru görselini hata defterinizden silmek istediğinize emin misiniz?')) {
      await deleteStudentError(targetId, errId);
      if (viewingErrorModal && viewingErrorModal.id === errId) {
        setViewingErrorModal(null);
      }
    }
  };

  return {
    navigate,
    currentUser,
    studentMembers,
    selectedStudent,
    setSelectedStudent,
    activeStudent,
    currentStudentId,
    studentGradeName,
    submissions: filteredSubmissions,
    activeMainTab,
    setActiveMainTab,
    reviewFilter,
    setReviewFilter,
    selectedSubject,
    setSelectedSubject,
    sortBy,
    setSortBy,
    searchQuery,
    setSearchQuery,
    wrongOnlyFilter,
    setWrongOnlyFilter,
    viewMode,
    setViewMode,
    remedialViewMode,
    setRemedialViewMode,
    remedialTests,
    testGroupedSubmissions,
    unreviewedSubmissions,
    reviewedSubmissions,
    currentTabBaseList,
    availableBooks,
    selectedBookId,
    setSelectedBookId,
    selectedBook,
    bookMistakesViewMode,
    setBookMistakesViewMode,
    filteredTestSubmissions,
    bookSequentialMistakes,
    paginatedSubmissions,
    currentPage: safeCurrentPage,
    setCurrentPage,
    totalSubmissionsPages,
    totalSubmissionsCount,
    pageSize,
    setPageSize,
    totalWrongQuestionsCount,
    totalBlankQuestionsCount,
    currentWrongCount,
    currentBlankCount,
    allFlatWrongQuestions,
    leitnerOverview,
    remedialTestsLeitnerData,
    selectedLeitnerBoxLevel,
    setSelectedLeitnerBoxLevel,
    studentErrors: visibleStudentErrors,
    filteredStudentErrors,
    paginatedNotebookErrors,
    notebookPage: safeNotebookPage,
    setNotebookPage,
    totalNotebookPages,
    totalNotebookCount,
    notebookPageSize,
    setNotebookPageSize,
    notebookStatusFilter,
    setNotebookStatusFilter,
    notebookSearchQuery,
    setNotebookSearchQuery,
    overallMistakeStats,
    showClassifiedQuestions,
    setShowClassifiedQuestions,
    // Modals & UI actions
    isSlicerModalOpen,
    setIsSlicerModalOpen,
    isLeitnerModalOpen,
    setIsLeitnerModalOpen,
    leitnerPracticeQuestions,
    setLeitnerPracticeQuestions,
    showAddModal,
    setShowAddModal,
    viewingErrorModal,
    setViewingErrorModal,
    showPrintModal,
    setShowPrintModal,
    programToast,
    openDaySelectorId,
    setOpenDaySelectorId,
    newErrorForm,
    setNewErrorForm,
    handleAddTestToProgram,
    handleAddSpacedRepetitionPlan,
    handlePracticeTestMistakes,
    handleDeleteRemedialTest,
    toggleSubmissionReviewed,
    handleOpenReview,
    handleOpenAddModal,
    handleImageUpload,
    handleSaveNewError,
    handleToggleErrorResolved,
    handleDeleteErrorRecord,
    handleExportCSV: (title, list) =>
      exportBookMistakesCSV(title, list || filteredTestSubmissions, activeBooks, activeBookTests)
  };
}
