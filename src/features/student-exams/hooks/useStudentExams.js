import { useMemo, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import {
  DEFAULT_EXAM_SUBJECTS,
  computeAssignedExamBooks,
  computeAllExamsList,
  getExamSubjectScores,
  computeOverallExamStats,
  computeExamCharts,
  computeExamInsights,
  computeExamMistakeStats
} from '../domain/examsSelectors';
import { buildDeletedBookFilter } from '../../../services/unifiedResultAdapter';

export function useStudentExams() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { homeworks = [], addHomework, deleteHomework } = useHomework();
  const {
    books = [],
    bookTests = [],
    addTrackedBook,
    addTrackedBookTest,
    deleteTrackedBook
  } = useTrackedBooks();
  const { submissions = [], deleteSubmission } = useEvaluation();
  const {
    mockExams = [],
    addMockExam,
    updateMockExam,
    deleteMockExam,
    getCoachingProfileForStudent
  } = useCoaching();
  const { data: curData } = useCurriculum();

  const studentId = currentUser?.id;

  const [isSaving, setIsSaving] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newBook, setNewBook] = useState({
    title: '',
    publisher: '',
    subjects: [{ id: 'sub_1', name: '', testCount: 20, questionsPerTest: 20 }]
  });

  const [activeMainTab, setActiveMainTab] = useState('exams');
  const [chartMetric, setChartMetric] = useState('Toplam Net');
  const [examChartViewMode, setExamChartViewMode] = useState('exams');
  const [examChartMetric, setExamChartMetric] = useState('grouped');
  const [viewMode, setViewMode] = useState('cards');
  const [activeSection, setActiveSection] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showClassifiedQuestions, setShowClassifiedQuestions] = useState(false);

  const [showMockModal, setShowMockModal] = useState(false);
  const [editingMockId, setEditingMockId] = useState(null);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [netRule, setNetRule] = useState('4');
  const [newManualMock, setNewManualMock] = useState({
    title: '',
    date: new Date().toISOString().split('T')[0],
    subjects: DEFAULT_EXAM_SUBJECTS
  });

  const handleOpenMockModal = useCallback((mock = null) => {
    if (mock) {
      setEditingMockId(mock.id);
      setNewManualMock({
        title: mock.title || '',
        date: mock.date || mock.createdAt?.slice(0, 10) || new Date().toISOString().split('T')[0],
        subjects: mock.scores || {}
      });
    } else {
      setEditingMockId(null);
      setNewManualMock({
        title: '',
        date: new Date().toISOString().split('T')[0],
        subjects: DEFAULT_EXAM_SUBJECTS
      });
    }
    setShowMockModal(true);
  }, []);

  const handleDeleteExam = useCallback(
    async (e, exam) => {
      if (e) e.stopPropagation();
      if (!exam) return;
      const title = exam.title || 'Deneme';
      if (
        !window.confirm(
          `"${title}" denemesini silmek istediğinize emin misiniz?\n\nBu işlem denemeyi hem öğrenci listesinden hem de soru/başarı istatistiklerinden tamamen silecektir.`
        )
      ) {
        return;
      }
      try {
        if (exam.type === 'mock') {
          await deleteMockExam(exam.id);
        } else {
          if (Array.isArray(exam.bestSubs)) {
            for (const sub of exam.bestSubs) {
              if (sub.id) await deleteSubmission(sub.id);
              if (sub.supabaseId) await deleteSubmission(sub.supabaseId);
            }
          }
          if (exam.hwId && typeof deleteHomework === 'function') {
            await deleteHomework(exam.hwId);
          }
          if (Array.isArray(exam.assignedHomeworks)) {
            for (const ahw of exam.assignedHomeworks) {
              if (ahw.id && typeof deleteHomework === 'function') await deleteHomework(ahw.id);
            }
          }
          if (exam.id && String(exam.id).startsWith('b_') && typeof deleteTrackedBook === 'function') {
            await deleteTrackedBook(exam.id);
          }
        }
      } catch (err) {
        console.error(err);
      }
    },
    [deleteMockExam, deleteSubmission, deleteHomework, deleteTrackedBook]
  );

  const addSubjectToMock = () => {
    if (!newSubjectName.trim()) return;
    setNewManualMock((prev) => ({
      ...prev,
      subjects: { ...prev.subjects, [newSubjectName.trim()]: { d: '', y: '', b: '', net: '' } }
    }));
    setNewSubjectName('');
  };

  const handleNetRuleChange = (e) => {
    const newRule = e.target.value;
    setNetRule(newRule);
    setNewManualMock((prev) => {
      const updated = { ...prev.subjects };
      Object.keys(updated).forEach((sn) => {
        const d = Number(updated[sn].d) || 0;
        const y = Number(updated[sn].y) || 0;
        updated[sn].net =
          newRule === '0' ? d : parseFloat((d - y / Number(newRule)).toFixed(2));
      });
      return { ...prev, subjects: updated };
    });
  };

  const updateSubjectScore = (sName, field, value) => {
    setNewManualMock((prev) => {
      const cur = prev.subjects[sName] || { d: '', y: '', b: '', net: '' };
      const upd = { ...cur, [field]: value };
      if (field === 'd' || field === 'y') {
        const d = Number(upd.d) || 0;
        const y = Number(upd.y) || 0;
        upd.net = netRule === '0' ? d : parseFloat((d - y / Number(netRule)).toFixed(2));
      }
      return { ...prev, subjects: { ...prev.subjects, [sName]: upd } };
    });
  };

  const removeSubjectFromMock = (sName) => {
    setNewManualMock((prev) => {
      const copy = { ...prev.subjects };
      delete copy[sName];
      return { ...prev, subjects: copy };
    });
  };

  const totalMockD = Object.values(newManualMock.subjects).reduce((s, v) => s + (Number(v.d) || 0), 0);
  const totalMockY = Object.values(newManualMock.subjects).reduce((s, v) => s + (Number(v.y) || 0), 0);
  const totalMockB = Object.values(newManualMock.subjects).reduce((s, v) => s + (Number(v.b) || 0), 0);
  const totalMockNet = Object.values(newManualMock.subjects).reduce(
    (s, v) => s + (Number(v.net) || 0),
    0
  );

  const handleSaveMock = async (e) => {
    e.preventDefault();
    if (!newManualMock.title) return;
    try {
      if (editingMockId) {
        await updateMockExam(editingMockId, {
          title: newManualMock.title,
          date: newManualMock.date,
          totalNet: totalMockNet,
          scores: newManualMock.subjects
        });
      } else {
        await addMockExam({
          studentId,
          title: newManualMock.title,
          date: newManualMock.date,
          totalNet: totalMockNet,
          scores: newManualMock.subjects
        });
      }
      setShowMockModal(false);
      setEditingMockId(null);
      setNewManualMock({
        title: '',
        date: new Date().toISOString().split('T')[0],
        subjects: DEFAULT_EXAM_SUBJECTS
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveNewBook = async () => {
    if (!newBook.title || !newBook.publisher) return;
    setIsSaving(true);
    try {
      const bookSubjects = newBook.subjects
        .filter((s) => s.name.trim() !== '' && s.testCount > 0)
        .map((s) => ({ id: s.id, name: s.name }));
      if (bookSubjects.length === 0) bookSubjects.push({ id: 'genel', name: 'Genel' });
      const createdBook = await addTrackedBook({
        title: newBook.title,
        publisher: newBook.publisher,
        subjects: bookSubjects,
        bookType: 'exam'
      });
      const testPromises = [];
      const testIds = [];
      newBook.subjects.forEach((subject) => {
        if (!subject.name.trim() || subject.testCount <= 0) return;
        for (let i = 1; i <= subject.testCount; i++) {
          testPromises.push(
            addTrackedBookTest(createdBook.id, {
              subjectId: subject.id,
              name: `Test ${i}`,
              questionCount: subject.questionsPerTest,
              isOpenEnded: false
            }).then((t) => testIds.push(t.id))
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
      setNewBook({
        title: '',
        publisher: '',
        subjects: [{ id: 'sub_1', name: '', testCount: 20, questionsPerTest: 20 }]
      });
    } catch (err) {
      console.error('Failed to add book', err);
    } finally {
      setIsSaving(false);
    }
  };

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

  const assignedBooks = useMemo(
    () =>
      computeAssignedExamBooks({
        homeworks: filteredHomeworks,
        books: filteredBooks,
        bookTests: filteredBookTests,
        submissions: filteredSubmissions,
        currentUser,
        grades: curData?.grades
      }),
    [
      filteredHomeworks,
      filteredBooks,
      filteredBookTests,
      filteredSubmissions,
      currentUser,
      curData?.grades
    ]
  );

  const studentMockExams = useMemo(
    () => (mockExams || []).filter((m) => String(m.studentId) === String(studentId)),
    [mockExams, studentId]
  );

  const allExamsList = useMemo(
    () => computeAllExamsList(studentMockExams, assignedBooks),
    [studentMockExams, assignedBooks]
  );

  const overallStats = useMemo(
    () => computeOverallExamStats(allExamsList, assignedBooks, studentMockExams, studentId),
    [allExamsList, assignedBooks, studentMockExams, studentId]
  );

  const { examChartData, examSubjectChartData, trendData } = useMemo(
    () => computeExamCharts(allExamsList, chartMetric, studentId),
    [allExamsList, chartMetric, studentId]
  );

  const coachingProfile = useMemo(
    () => (studentId && getCoachingProfileForStudent ? getCoachingProfileForStudent(studentId) : null),
    [studentId, getCoachingProfileForStudent]
  );

  const targetNet = useMemo(() => {
    const rawNet = coachingProfile?.targetNet ?? coachingProfile?.goals?.targetNet;
    const parsed = Number(rawNet);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [coachingProfile]);

  const examInsights = useMemo(
    () =>
      computeExamInsights({
        allExamsList,
        overallStats,
        targetNet,
        studentId
      }),
    [allExamsList, overallStats, targetNet, studentId]
  );

  const displayedExams = useMemo(
    () =>
      allExamsList.filter((exam) => {
        const sectionOk = activeSection === 'all' || exam.type === activeSection;
        const searchOk = (exam.title || '').toLowerCase().includes(searchQuery.toLowerCase());
        return sectionOk && searchOk;
      }),
    [allExamsList, activeSection, searchQuery]
  );

  const examMistakeStats = useMemo(
    () =>
      computeExamMistakeStats({
        allExamsList,
        submissions: filteredSubmissions,
        homeworks: filteredHomeworks,
        overallStats,
        studentId
      }),
    [allExamsList, filteredSubmissions, filteredHomeworks, overallStats, studentId]
  );

  const handleOpenExam = useCallback(
    (exam) => {
      if (!exam) return;
      if (exam.type === 'mock') {
        handleOpenMockModal(exam.original);
      } else if (exam.hwId) {
        navigate(`/physical-exam/${exam.hwId}`);
      } else if (exam.assignedHomeworks?.[0]?.id) {
        navigate(`/physical-exam/${exam.assignedHomeworks[0].id}`);
      } else if (exam.type === 'book') {
        navigate(`/student/books/${exam.id}`);
      }
    },
    [handleOpenMockModal, navigate]
  );

  return {
    navigate,
    currentUser,
    studentId,
    allExamsList,
    displayedExams,
    overallStats,
    examChartData,
    examSubjectChartData,
    trendData,
    targetNet,
    examInsights,
    examMistakeStats,
    getExamSubjectScoresForStudent: (exam) => getExamSubjectScores(exam, studentId),
    activeMainTab,
    setActiveMainTab,
    chartMetric,
    setChartMetric,
    examChartViewMode,
    setExamChartViewMode,
    examChartMetric,
    setExamChartMetric,
    viewMode,
    setViewMode,
    activeSection,
    setActiveSection,
    searchQuery,
    setSearchQuery,
    showClassifiedQuestions,
    setShowClassifiedQuestions,
    // Modals
    isSaving,
    isAddModalOpen,
    setIsAddModalOpen,
    newBook,
    setNewBook,
    showMockModal,
    setShowMockModal,
    editingMockId,
    newSubjectName,
    setNewSubjectName,
    netRule,
    newManualMock,
    setNewManualMock,
    totalMockStats: { totalMockD, totalMockY, totalMockB, totalMockNet },
    handleOpenMockModal,
    handleDeleteExam,
    addSubjectToMock,
    handleNetRuleChange,
    updateSubjectScore,
    removeSubjectFromMock,
    handleSaveMock,
    handleSaveNewBook,
    handleOpenExam
  };
}
