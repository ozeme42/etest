import { useState, useMemo, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useUser } from '../../../context/UserContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useAuth } from '../../../context/AuthContext';
import { useCoaching } from '../../../context/CoachingContext';
import { computeStudentAnalyticsData } from '../../../utils/testResolver';
import { getAllUnifiedStudentSubmissions, buildDeletedBookFilter } from '../../../services/unifiedResultAdapter';
import {
  getTurkeyYMD,
  getTurkeyToday,
  getTurkeyWeekRange,
  getTurkeyMonthRange
} from '../../../utils/dateHelpers';
import {
  computeOverallStats,
  computeRadarData,
  computeTypeBreakdown,
  computeSubjectBreakdown,
  computeTrendData,
  filterAndSortSubmissions,
  computeTableTotals,
  computeTopTopics,
  computeChartSeriesForSubject,
  resolveReviewRoute
} from '../domain/resultsSelectors';

export function useStudentResults({ propStudentId, onBack } = {}) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    submissions,
    deleteSubmission,
    deleteSubmissionsByTestId,
    clearSubmissionsForStudent,
    deleteStudentSubmissionsForBookOrHw
  } = useEvaluation();
  const { users } = useUser();
  const { homeworks, clearHomeworkSubmissionsForStudent } = useHomework();
  const { data: curData } = useCurriculum();
  const { books, bookTests } = useTrackedBooks();
  const { getMockExamsForStudent, coachedIds, toggleCoachedStudent } = useCoaching();
  const { currentUser } = useAuth();

  const isStudentRole = currentUser?.role === 'student';

  const studentMembers = useMemo(
    () =>
      (users || []).filter(
        (u) =>
          u.role === 'student' &&
          (currentUser?.role === 'admin' ||
            u.teacherId === currentUser?.id ||
            currentUser?.id === u.id)
      ),
    [users, currentUser]
  );

  const activeTargetStudentId = propStudentId || searchParams.get('studentId');

  const initialStudent = useMemo(() => {
    if (activeTargetStudentId) {
      const match = studentMembers.find((u) => String(u.id) === String(activeTargetStudentId));
      if (match) return match;
    }
    if (isStudentRole && currentUser) {
      return studentMembers.find((u) => String(u.id) === String(currentUser.id)) || currentUser;
    }
    return studentMembers[0] || null;
  }, [activeTargetStudentId, isStudentRole, currentUser, studentMembers]);

  const [selectedStudent, setSelectedStudent] = useState(initialStudent);
  const [manualTestModalData, setManualTestModalData] = useState({ isOpen: false, data: null });
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  useEffect(() => {
    if (activeTargetStudentId) {
      const match = studentMembers.find((u) => String(u.id) === String(activeTargetStudentId));
      if (match) setSelectedStudent(match);
    } else if (isStudentRole && currentUser) {
      const match =
        studentMembers.find((u) => String(u.id) === String(currentUser.id)) || currentUser;
      setSelectedStudent(match);
    } else if (!selectedStudent && studentMembers.length > 0) {
      setSelectedStudent(studentMembers[0]);
    }
  }, [activeTargetStudentId, isStudentRole, currentUser, studentMembers, selectedStudent]);

  const studentMockExams = useMemo(() => {
    if (!selectedStudent?.id || typeof getMockExamsForStudent !== 'function') return [];
    return getMockExamsForStudent(selectedStudent.id) || [];
  }, [selectedStudent, getMockExamsForStudent]);

  const effectiveStudent =
    selectedStudent || initialStudent || (isStudentRole ? currentUser : studentMembers[0]);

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

  const { generalTrialExams, otherHomeworkSubmissions } = useMemo(
    () =>
      computeStudentAnalyticsData({
        studentId: effectiveStudent?.id,
        targetStudent: effectiveStudent,
        submissions: filteredSubmissions,
        homeworks: filteredHomeworks,
        books: filteredBooks,
        bookTests: filteredBookTests,
        studentMockExams
      }),
    [
      effectiveStudent,
      filteredSubmissions,
      filteredHomeworks,
      filteredBooks,
      filteredBookTests,
      studentMockExams
    ]
  );

  const studentSubmissions = useMemo(() => {
    const currentTargetStudent = selectedStudent || effectiveStudent;
    if (!currentTargetStudent?.id) return [];
    return getAllUnifiedStudentSubmissions({
      studentId: currentTargetStudent.id,
      targetStudent: currentTargetStudent,
      submissions: filteredSubmissions,
      homeworks: filteredHomeworks,
      books: filteredBooks,
      bookTests: filteredBookTests,
      mockExams: generalTrialExams
    });
  }, [
    selectedStudent,
    effectiveStudent,
    filteredSubmissions,
    filteredHomeworks,
    filteredBooks,
    filteredBookTests,
    generalTrialExams
  ]);

  // Filters & UI State
  const [activeTab, setActiveTab] = useState('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [datePreset, setDatePreset] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [viewMode, setViewMode] = useState(() =>
    typeof window !== 'undefined' && window.innerWidth <= 768 ? 'cards' : 'table'
  );
  const [tableSortBy, setTableSortBy] = useState('date_desc');
  const [perfViewMode, setPerfViewMode] = useState('radar');
  const [subjChartType, setSubjChartType] = useState('bar');
  const [selectedSubjFilter, setSelectedSubjFilter] = useState('all');
  const [expandedSubject, setExpandedSubject] = useState(null);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, subjectFilter, typeFilter, startDate, endDate, selectedStudent, tableSortBy]);

  const handleSort = useCallback((column) => {
    setCurrentPage(1);
    if (column === 'score') {
      setTableSortBy((prev) => (prev === 'score_desc' ? 'score_asc' : 'score_desc'));
    } else if (column === 'date') {
      setTableSortBy((prev) => (prev === 'date_desc' ? 'date_asc' : 'date_desc'));
    } else if (column === 'questions') {
      setTableSortBy((prev) => (prev === 'questions_desc' ? 'questions_asc' : 'questions_desc'));
    } else if (column === 'name') {
      setTableSortBy((prev) => (prev === 'name_asc' ? 'name_desc' : 'name_asc'));
    }
  }, []);

  const handleDatePreset = useCallback((preset) => {
    setDatePreset(preset);
    if (preset === 'all') {
      setStartDate('');
      setEndDate('');
    } else if (preset === 'today') {
      const t = getTurkeyToday();
      setStartDate(t);
      setEndDate(t);
    } else if (preset === 'yesterday') {
      const y = getTurkeyYMD(new Date(Date.now() - 86400000));
      setStartDate(y);
      setEndDate(y);
    } else if (preset === 'week') {
      const { startYMD, endYMD } = getTurkeyWeekRange();
      setStartDate(startYMD);
      setEndDate(endYMD);
    } else if (preset === 'month') {
      const { startYMD, endYMD } = getTurkeyMonthRange();
      setStartDate(startYMD);
      setEndDate(endYMD);
    }
  }, []);

  const handleSelectStudent = useCallback(
    (studentIdVal) => {
      const s = studentMembers.find((st) => String(st.id) === String(studentIdVal));
      if (s) {
        setSelectedStudent(s);
        if (!propStudentId) setSearchParams({ studentId: s.id });
      }
    },
    [studentMembers, propStudentId, setSearchParams]
  );

  const handleDeleteResult = useCallback(
    async (subObj, e) => {
      if (e) e.stopPropagation();
      if (
        !window.confirm(
          `"${subObj.testTitle || subObj.testName || 'Bu sınav'}" sonucunu kalıcı olarak silmek istediğinizden emin misiniz?`
        )
      ) {
        return;
      }
      try {
        const allTestIdentifiers = [
          subObj.testId,
          subObj.bookTestId,
          subObj.realTestId,
          subObj.id,
          subObj.submissionId,
          subObj.supabaseId
        ].filter(Boolean);

        if (subObj.id) await deleteSubmission(subObj.id);
        if (subObj.supabaseId) await deleteSubmission(subObj.supabaseId);
        if (subObj.testId) await deleteSubmissionsByTestId(subObj.testId);
        if (subObj.hwId && subObj.hwId !== subObj.testId) {
          await deleteSubmissionsByTestId(subObj.hwId);
        }
        if (typeof deleteStudentSubmissionsForBookOrHw === 'function') {
          await deleteStudentSubmissionsForBookOrHw(
            subObj.studentId,
            subObj.hwId,
            subObj.bookId,
            allTestIdentifiers
          );
        }
        if (typeof clearHomeworkSubmissionsForStudent === 'function') {
          await clearHomeworkSubmissionsForStudent(
            subObj.hwId,
            subObj.studentId,
            subObj.bookId,
            allTestIdentifiers
          );
        }
      } catch (err) {
        console.error('Delete error:', err);
      }
    },
    [
      deleteSubmission,
      deleteSubmissionsByTestId,
      deleteStudentSubmissionsForBookOrHw,
      clearHomeworkSubmissionsForStudent
    ]
  );

  const handleClearAllResults = useCallback(async () => {
    if (!selectedStudent?.id) return;
    if (
      !window.confirm(
        `${selectedStudent.name || 'Öğrencinin'} tüm sınav sonuçlarını ve geçmişini kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`
      )
    ) {
      return;
    }
    try {
      await clearSubmissionsForStudent(selectedStudent.id);
      if (typeof clearHomeworkSubmissionsForStudent === 'function') {
        await clearHomeworkSubmissionsForStudent(null, selectedStudent.id, null, []);
      }
      if (typeof deleteStudentSubmissionsForBookOrHw === 'function') {
        await deleteStudentSubmissionsForBookOrHw(selectedStudent.id, null, null, []);
      }
    } catch (err) {
      console.error('Clear all error:', err);
    }
  }, [
    selectedStudent,
    clearSubmissionsForStudent,
    clearHomeworkSubmissionsForStudent,
    deleteStudentSubmissionsForBookOrHw
  ]);

  const handleOpenReview = useCallback(
    (s) => {
      if (!s) return;
      const matchedBook = filteredBooks?.find((b) => String(b.id) === String(s.bookId));
      const route = resolveReviewRoute({ ...s, matchedBook }, selectedStudent?.id);
      if (route) navigate(route.path, { state: route.state });
    },
    [filteredBooks, navigate, selectedStudent?.id]
  );

  const handleBack = useCallback(() => {
    if (onBack) onBack();
    else if (window.history.length > 1) navigate(-1);
    else navigate(currentUser?.role === 'student' ? '/student-v2' : '/statistics');
  }, [onBack, navigate, currentUser?.role]);

  // Derived Analytics
  const overallStats = useMemo(() => computeOverallStats(studentSubmissions), [studentSubmissions]);
  const radarData = useMemo(() => computeRadarData(studentSubmissions), [studentSubmissions]);
  const typeBreakdown = useMemo(
    () => computeTypeBreakdown(studentSubmissions),
    [studentSubmissions]
  );
  const subjectBreakdown = useMemo(
    () => computeSubjectBreakdown(studentSubmissions),
    [studentSubmissions]
  );
  const trendData = useMemo(() => computeTrendData(studentSubmissions), [studentSubmissions]);

  const { filteredSubs, sortedSubs } = useMemo(
    () =>
      filterAndSortSubmissions({
        studentSubmissions,
        searchQuery,
        subjectFilter,
        typeFilter,
        startDate,
        endDate,
        tableSortBy
      }),
    [studentSubmissions, searchQuery, subjectFilter, typeFilter, startDate, endDate, tableSortBy]
  );

  const tableTotals = useMemo(() => computeTableTotals(filteredSubs), [filteredSubs]);
  const totalPages = Math.max(1, Math.ceil(sortedSubs.length / (pageSize || 15)));
  const paginatedSubs = useMemo(() => {
    if (!pageSize || pageSize >= 9999) return sortedSubs;
    const start = (currentPage - 1) * pageSize;
    return sortedSubs.slice(start, start + pageSize);
  }, [sortedSubs, currentPage, pageSize]);

  const { topBestTopics, topWeakTopics } = useMemo(
    () => computeTopTopics(subjectBreakdown),
    [subjectBreakdown]
  );

  const chartSeries = useMemo(
    () => computeChartSeriesForSubject(subjectBreakdown, radarData, selectedSubjFilter),
    [subjectBreakdown, radarData, selectedSubjFilter]
  );

  return {
    currentUser,
    isStudentRole,
    studentMembers,
    selectedStudent,
    handleSelectStudent,
    effectiveStudent,
    activeTab,
    setActiveTab,
    // Raw contexts for Periodic/Report modals
    submissions: filteredSubmissions,
    homeworks: filteredHomeworks,
    books: filteredBooks,
    bookTests: filteredBookTests,
    grades: curData?.grades || [],
    coachedIds,
    toggleCoachedStudent,
    generalTrialExams,
    otherHomeworkSubmissions,
    studentSubmissions,
    // Aggregated Analytics
    overallStats,
    radarData,
    typeBreakdown,
    subjectBreakdown,
    trendData,
    filteredSubs,
    sortedSubs,
    paginatedSubs,
    tableTotals,
    topBestTopics,
    topWeakTopics,
    chartSeries,
    // Filters & Controls
    searchQuery,
    setSearchQuery,
    subjectFilter,
    setSubjectFilter,
    typeFilter,
    setTypeFilter,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    datePreset,
    handleDatePreset,
    currentPage,
    setCurrentPage,
    totalPages,
    pageSize,
    setPageSize,
    viewMode,
    setViewMode,
    tableSortBy,
    handleSort,
    perfViewMode,
    setPerfViewMode,
    subjChartType,
    setSubjChartType,
    selectedSubjFilter,
    setSelectedSubjFilter,
    expandedSubject,
    setExpandedSubject,
    // Modals & Navigation Actions
    manualTestModalData,
    setManualTestModalData,
    isReportModalOpen,
    setIsReportModalOpen,
    handleDeleteResult,
    handleClearAllResults,
    handleOpenReview,
    handleBack,
    goToStudyRoom: () => navigate('/study-room')
  };
}
