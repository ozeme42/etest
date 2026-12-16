import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useUser } from '../../../context/UserContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useReading } from '../../../context/ReadingContext';
import { resolveStudentGradeInfo, buildGradeCurriculumTree } from '../../../utils/studentCurriculumHelpers';
import { toUUID } from '../../../services/supabaseService';
import { buildStudentIdSet } from '../../student-home/domain/studentHomeSelectors';
import {
  filterBookAssignments,
  filterBookStudentSubmissions,
  buildAssignedBooksWithStats,
  computeOverallBookStats,
  buildBooksChartsData,
  buildBookMistakeStats
} from '../domain/booksSelectors';

/**
 * Orchestration hook for StudentBooksPage.
 */
export function useStudentBooks() {
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const { homeworks = [], addHomework } = useHomework();
  const { books = [], bookTests = [], isLoading: booksLoading, addTrackedBook, addTrackedBookTest } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: curData } = useCurriculum();
  const { isStudentCoached, getCoachingProfileForStudent } = useCoaching();
  const { books: readingBooks } = useReading();

  const studentMembers = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);
  const [selectedStudentId, setSelectedStudentId] = useState(null);

  const activeStudent = useMemo(() => {
    if (currentUser?.role === 'student') return currentUser;
    const queryStudentId = searchParams.get('studentId');
    if (queryStudentId) {
      const found = studentMembers.find(
        (s) => String(s.id) === String(queryStudentId) || (toUUID(s.id) && String(toUUID(s.id)) === String(queryStudentId))
      );
      if (found) return found;
    }
    if (selectedStudentId) {
      const found = studentMembers.find(
        (s) => String(s.id) === String(selectedStudentId) || (toUUID(s.id) && String(toUUID(s.id)) === String(selectedStudentId))
      );
      if (found) return found;
    }
    try {
      const saved = localStorage.getItem('etest_selected_student_id');
      if (saved) {
        const found = studentMembers.find((s) => String(s.id) === String(saved) || (toUUID(s.id) && String(toUUID(s.id)) === String(saved)));
        if (found) return found;
      }
    } catch {}
    return studentMembers[0] || currentUser;
  }, [currentUser, searchParams, selectedStudentId, studentMembers]);

  const studentId = activeStudent?.id || currentUser?.id;
  const grade = activeStudent?.grade;
  const defaultOptionCount = grade && String(grade).match(/^[5-8]/) ? 4 : 5;

  const tabFromUrl = searchParams.get('tab');
  const [activeTab, setActiveTabState] = useState(tabFromUrl || 'kitaplar');
  const setActiveTab = (tabId) => {
    setActiveTabState(tabId);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };
  useEffect(() => {
    if (tabFromUrl && ['kitaplar', 'okuma', 'grafikler', 'analiz'].includes(tabFromUrl) && tabFromUrl !== activeTab) {
      setActiveTabState(tabFromUrl);
    }
  }, [tabFromUrl, activeTab]);

  const isCoachedStudent = Boolean(
    activeStudent?.id && typeof isStudentCoached === 'function' && isStudentCoached(activeStudent.id)
  );
  const readingCount = (readingBooks || []).length;
  const gradeSubjectNames = useMemo(() => {
    const gradeInfo = resolveStudentGradeInfo(activeStudent, curData?.grades);
    const profile = activeStudent?.id && getCoachingProfileForStudent ? getCoachingProfileForStudent(activeStudent.id) : null;
    const tree = buildGradeCurriculumTree(gradeInfo, curData, profile?.topicPool || []);
    return tree.map((s) => s.name).filter(Boolean);
  }, [activeStudent, curData, getCoachingProfileForStudent]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [sortBy, setSortBy] = useState('progress');

  const allStudentIds = useMemo(() => buildStudentIdSet(activeStudent, users), [activeStudent, users]);

  const bookAssignments = useMemo(
    () => filterBookAssignments({ homeworks, activeStudent, grades: curData?.grades || [] }),
    [homeworks, activeStudent, curData?.grades]
  );

  const studentSubmissions = useMemo(
    () => filterBookStudentSubmissions({ submissions, homeworks, allStudentIds }),
    [submissions, homeworks, allStudentIds]
  );

  const assignedBooks = useMemo(
    () =>
      buildAssignedBooksWithStats({
        bookAssignments,
        books,
        bookTests,
        studentSubmissions,
        allStudentIds,
        isStudentUser: currentUser?.role === 'student',
        selectedStudentId
      }),
    [bookAssignments, books, bookTests, studentSubmissions, allStudentIds, currentUser?.role, selectedStudentId]
  );

  const overallStats = useMemo(() => computeOverallBookStats(assignedBooks), [assignedBooks]);

  const heroBook = useMemo(() => {
    if (!assignedBooks.length) return null;
    const urgent = assignedBooks.find((b) => b.progressPct < 100 && b.remainingDays !== undefined && b.remainingDays <= 3);
    if (urgent) return urgent;
    const inProgress = assignedBooks.filter((b) => b.progressPct > 0 && b.progressPct < 100).sort((a, b) => b.progressPct - a.progressPct)[0];
    return inProgress || assignedBooks.find((b) => b.progressPct < 100) || assignedBooks[0];
  }, [assignedBooks]);

  const subjectChips = useMemo(() => {
    const set = new Set();
    assignedBooks.forEach((b) => {
      (b.subjects || []).forEach((s) => {
        const n = s?.name || s;
        if (n && typeof n === 'string' && n.trim() && n.toLowerCase() !== 'genel') set.add(n.trim());
      });
    });
    return [{ value: 'all', label: 'Tüm Dersler' }, ...Array.from(set).map((s) => ({ value: s, label: s }))];
  }, [assignedBooks]);

  const displayedBooks = useMemo(() => {
    let list = assignedBooks.filter((b) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q || String(b.title || '').toLowerCase().includes(q) || String(b.publisher || '').toLowerCase().includes(q);
      if (!matchSearch) return false;

      if (subjectFilter !== 'all') {
        const hasSubj = (b.subjects || []).some((s) => String(s?.name || s || '').toLowerCase().includes(subjectFilter.toLowerCase()));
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

  const chartsData = useMemo(() => {
    if (activeTab !== 'grafikler') return { bookChartData: [], subjectChartData: [] };
    return buildBooksChartsData({ assignedBooks, bookTests, studentSubmissions, homeworks, allStudentIds });
  }, [activeTab, assignedBooks, bookTests, studentSubmissions, homeworks, allStudentIds]);

  const mistakeStats = useMemo(() => {
    if (activeTab !== 'analiz') {
      return { sortedReasons: [], totalWrongAndBlank: 0, totalClassified: 0, unclassifiedCount: 0, topReason: null, questionsList: [] };
    }
    return buildBookMistakeStats({
      submissions,
      homeworks,
      allStudentIds,
      totalWrongAndBlank: (overallStats.totalY || 0) + (overallStats.totalB || 0)
    });
  }, [activeTab, submissions, homeworks, allStudentIds, overallStats.totalY, overallStats.totalB]);

  const saveNewBook = async (newBook) => {
    if (!newBook.title || !newBook.publisher) return false;
    const rawSubjects = Array.isArray(newBook.subjects) ? newBook.subjects : [];
    const bookSubjects = rawSubjects
      .filter((s) => {
        if (!s?.name?.trim()) return false;
        const hasTopicTests = Array.isArray(s.topics) && s.topics.some((tp) => (tp.tests || []).length > 0);
        const hasDirect = Array.isArray(s.directTests) && s.directTests.length > 0;
        return hasTopicTests || hasDirect || Number(s.testCount) > 0;
      })
      .map((s) => ({
        id: s.id,
        name: s.name.trim(),
        ...(Array.isArray(s.topics) && s.topics.length > 0
          ? {
              topics: s.topics.map((tp) => ({
                id: tp.id,
                name: tp.name,
                tests: []
              }))
            }
          : {})
      }));
    if (bookSubjects.length === 0) bookSubjects.push({ id: 'genel', name: 'Genel' });

    const createdBook = await addTrackedBook({
      title: newBook.title,
      publisher: newBook.publisher,
      optionCount: newBook.optionCount || defaultOptionCount,
      subjects: bookSubjects
    });

    const testIds = [];
    const testPromises = [];
    let orderCursor = 1;

    rawSubjects.forEach((subject) => {
      if (!subject?.name?.trim()) return;
      const hasTopicTree = Array.isArray(subject.topics) && subject.topics.some((tp) => (tp.tests || []).length > 0);
      const hasDirect = Array.isArray(subject.directTests) && subject.directTests.length > 0;

      if (hasTopicTree || hasDirect) {
        (subject.directTests || []).forEach((dt) => {
          const ord = orderCursor++;
          testPromises.push(
            addTrackedBookTest(createdBook.id, {
              subjectId: subject.id,
              subjectName: subject.name,
              name: dt.name || `Test ${ord}`,
              questionCount: Number(dt.questionCount) || 12,
              isOpenEnded: false,
              orderIndex: ord,
              ...(dt.answerKey ? { answerKey: dt.answerKey } : {})
            }).then((t) => { if (t?.id) testIds.push(t.id); })
          );
        });
        (subject.topics || []).forEach((tp) => {
          (tp.tests || []).forEach((tt) => {
            const ord = orderCursor++;
            testPromises.push(
              addTrackedBookTest(createdBook.id, {
                subjectId: subject.id,
                subjectName: subject.name,
                topicId: tp.id,
                topicName: tp.name,
                unitName: tp.name,
                name: tt.name || `Test ${ord}`,
                questionCount: Number(tt.questionCount) || 12,
                isOpenEnded: false,
                orderIndex: ord,
                ...(tt.answerKey ? { answerKey: tt.answerKey } : {})
              }).then((t) => { if (t?.id) testIds.push(t.id); })
            );
          });
        });
      } else if (Number(subject.testCount) > 0) {
        for (let i = 1; i <= Number(subject.testCount); i++) {
          const ord = orderCursor++;
          testPromises.push(
            addTrackedBookTest(createdBook.id, {
              subjectId: subject.id,
              subjectName: subject.name,
              name: `Test ${i}`,
              questionCount: Number(subject.questionsPerTest) || 12,
              isOpenEnded: false,
              orderIndex: ord
            }).then((t) => { if (t?.id) testIds.push(t.id); })
          );
        }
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
    return true;
  };

  return {
    isTeacherPreview: currentUser?.role !== 'student' && studentMembers.length > 0,
    studentMembers,
    activeStudent,
    studentId,
    defaultOptionCount,
    setSelectedStudentId: (id) => {
      setSelectedStudentId(id);
      try {
        localStorage.setItem('etest_selected_student_id', id);
        window.dispatchEvent(new CustomEvent('etest_selected_student_changed', { detail: { studentId: id } }));
      } catch {}
    },
    booksLoading,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    subjectFilter,
    setSubjectFilter,
    sortBy,
    setSortBy,
    overallStats,
    isCoachedStudent,
    readingCount,
    gradeSubjectNames,
    heroBook,
    subjectChips,
    displayedBooks,
    chartsData,
    mistakeStats,
    saveNewBook
  };
}
