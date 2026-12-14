import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useTrackedBooks } from '../../../context/TrackedBookContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useUser } from '../../../context/UserContext';
import { useWorkspace } from '../../../context/WorkspaceContext';
import { toUUID } from '../../../services/supabaseService';
import {
  buildStudentHomeworkList,
  groupHomeworksByDueDate,
  isPhysicalHomeworkTask
} from '../domain/homeworksSelectors';

/**
 * Orchestration hook for StudentHomeworksPage.
 */
export function useStudentHomeworks() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { homeworks = [], refreshHomeworks, deleteHomework } = useHomework();
  const { books = [], refreshTrackedBooks } = useTrackedBooks() || {};
  const { submissions = [], syncFromSupabase } = useEvaluation();
  const { data: curData } = useCurriculum();
  const { users = [] } = useUser();
  const workspace = useWorkspace();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');

  const syncRef = useRef({ refreshHomeworks, refreshTrackedBooks, syncFromSupabase });
  syncRef.current = { refreshHomeworks, refreshTrackedBooks, syncFromSupabase };

  useEffect(() => {
    const s = syncRef.current;
    s.refreshHomeworks?.(true);
    s.refreshTrackedBooks?.(true);
    s.syncFromSupabase?.(false, true);
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.allSettled([
        refreshHomeworks?.(true),
        refreshTrackedBooks?.(true),
        syncFromSupabase?.(false, true)
      ]);
    } finally {
      setTimeout(() => setIsRefreshing(false), 350);
    }
  }, [refreshHomeworks, refreshTrackedBooks, syncFromSupabase]);

  const studentMembers = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);
  const [selectedStudent, setSelectedStudent] = useState(() => {
    if (currentUser?.role === 'student') return currentUser;
    if (workspace.selectedStudent) return workspace.selectedStudent;
    return studentMembers[0] || null;
  });

  useEffect(() => {
    if (currentUser?.role === 'student') {
      setSelectedStudent(currentUser);
      return;
    }
    if (workspace.selectedStudentId && studentMembers.length > 0) {
      const wsMatch = studentMembers.find((s) => String(s.id) === String(workspace.selectedStudentId));
      if (wsMatch && String(wsMatch.id) !== String(selectedStudent?.id)) {
        setSelectedStudent(wsMatch);
        return;
      }
    }
    if (!selectedStudent && studentMembers.length > 0) setSelectedStudent(studentMembers[0]);
  }, [currentUser, studentMembers, selectedStudent, workspace.selectedStudentId]);

  const effectiveStudent = useMemo(() => {
    if (!selectedStudent) return null;
    const match = (users || []).find(
      (u) =>
        String(u.id) === String(selectedStudent.id) ||
        (toUUID(u.id) && String(toUUID(u.id)) === String(toUUID(selectedStudent.id)))
    );
    return match ? { ...selectedStudent, ...match } : selectedStudent;
  }, [selectedStudent, users]);

  const allTests = useMemo(
    () =>
      buildStudentHomeworkList({
        homeworks,
        submissions,
        student: effectiveStudent,
        grades: curData?.grades || [],
        books
      }),
    [homeworks, submissions, effectiveStudent, curData?.grades, books]
  );

  const stats = useMemo(() => {
    const pendingCount = allTests.filter((t) => !t.isDone).length;
    const completedCount = allTests.filter((t) => t.isDone).length;
    const totalCount = allTests.length;
    const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
    const setIds = new Set(allTests.map((item) => (item.bookId ? `book_${item.bookId}` : `hw_${item.hwId || item.id}`)));
    return {
      totalCount,
      setCount: setIds.size,
      pendingCount,
      completedCount,
      progressPct
    };
  }, [allTests]);

  const subjectChips = useMemo(() => {
    const set = new Set();
    allTests.forEach((t) => {
      if (t.subject) set.add(t.subject);
    });
    return [{ value: 'all', label: 'Tüm Dersler' }, ...Array.from(set).map((s) => ({ value: s, label: s }))];
  }, [allTests]);

  const dayGroups = useMemo(
    () =>
      groupHomeworksByDueDate({
        allTests,
        activeTab,
        selectedSubject,
        searchQuery
      }),
    [allTests, activeTab, selectedSubject, searchQuery]
  );

  const handleReviewTask = useCallback(
    (task) => {
      const sId = selectedStudent?.id || '';
      if (isPhysicalHomeworkTask(task)) {
        navigate(`/physical-exam/${task.hwId || task.realTestId || task.id}?studentId=${sId}`, {
          state: { from: '/student/homeworks', isReview: true }
        });
        return;
      }
      const stateData = { from: '/student/homeworks', hwId: task.hwId || task.id, test: task.raw_data || task };
      if (task.submissionId) {
        navigate(`/review/${task.submissionId}?studentId=${sId}&hwId=${task.hwId || task.id}`, { state: stateData });
      } else if (task.bookTestId || task.realTestId || task.hwId || task.id) {
        navigate(`/quiz-review/${task.bookTestId || task.realTestId || task.hwId || task.id}?studentId=${sId}&hwId=${task.hwId || task.id}`, {
          state: stateData
        });
      } else {
        navigate('/student-results');
      }
    },
    [navigate, selectedStudent?.id]
  );

  const handleStartTask = useCallback(
    (task) => {
      if (task.isDone || task.submissionId || task.isCompleted) {
        handleReviewTask(task);
        return;
      }
      const sId = selectedStudent?.id || '';
      if (isPhysicalHomeworkTask(task)) {
        navigate(`/physical-exam/${task.hwId || task.realTestId || task.id}?studentId=${sId}`, {
          state: { from: '/student/homeworks' }
        });
      } else if (task.isBookAssignment || task.sourceType === 'trackedBook') {
        navigate(`/book-quiz/${task.bookTestId || task.realTestId || task.testId}?studentId=${sId}`, {
          state: { from: '/student/homeworks' }
        });
      } else {
        navigate(`/quiz/${task.realTestId || task.hwId || task.id}?studentId=${sId}`, {
          state: { from: '/student/homeworks' }
        });
      }
    },
    [handleReviewTask, navigate, selectedStudent?.id]
  );

  const handleDeleteTask = useCallback(
    async (task) => {
      const delTitle = task.title || task.name || 'bu ödevi';
      if (!window.confirm(`"${delTitle}" ödevini veritabanından tamamen silmek istediğinize emin misiniz?`)) return;
      if (task.hwId) await deleteHomework(task.hwId);
      else if (task.id) await deleteHomework(task.id);
      if (task.supabaseId && task.supabaseId !== task.hwId && task.supabaseId !== task.id) {
        await deleteHomework(task.supabaseId);
      }
    },
    [deleteHomework]
  );

  const canDelete = currentUser?.role === 'admin' || currentUser?.role === 'teacher' || currentUser?.role === 'coach';

  return {
    isTeacherPreview: currentUser?.role !== 'student' && studentMembers.length > 1,
    studentMembers,
    selectedStudent,
    setSelectedStudent,
    isRefreshing,
    handleRefresh,
    activeTab,
    setActiveTab,
    searchQuery,
    setSearchQuery,
    selectedSubject,
    setSelectedSubject,
    stats,
    subjectChips,
    dayGroups,
    canDelete,
    handleStartTask,
    handleReviewTask,
    handleDeleteTask
  };
}
