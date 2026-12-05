import { useState, useMemo, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useCoaching } from '../../../context/CoachingContext';

export const APPROVAL_SUBJECT_THEMES = {
  Türkçe: { badgeCls: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30', icon: '📖' },
  Matematik: { badgeCls: 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30', icon: '📐' },
  'Fen Bilimleri': { badgeCls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30', icon: '🔬' },
  'Sosyal Bilgiler': { badgeCls: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30', icon: '🌍' },
  İngilizce: { badgeCls: 'bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30', icon: '🔤' },
  'Din Kültürü': { badgeCls: 'bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30', icon: '🌙' },
  'Genel Deneme': { badgeCls: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30', icon: '🏛️' },
  'Genel Testler': { badgeCls: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30', icon: '📝' },
};

export function useApprovalsCenter() {
  const { currentUser, users = [] } = useAuth();
  const {
    submissions = [],
    approveSubmission,
    rejectSubmission,
    deleteSubmission,
    refreshSubmissions,
    isSyncing,
  } = useEvaluation();
  const {
    mockExams = [],
    approveMockExam,
    rejectMockExam,
    deleteMockExam,
    updateMockExam,
  } = useCoaching();

  const [activeMainTab, setActiveMainTab] = useState('manual_tests');
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [studentFilter, setStudentFilter] = useState('all');
  const [processingId, setProcessingId] = useState(null);
  const [isBatchApproving, setIsBatchApproving] = useState(false);
  const [manualModalData, setManualModalData] = useState({ isOpen: false, data: null });

  const teacherId = currentUser?.id;
  const isAdmin = currentUser?.role === 'admin';

  const studentUsers = useMemo(
    () => (users || []).filter((u) => u.role === 'student' || !u.role),
    [users]
  );

  const isOwnedStudent = useCallback(
    (studentId) => {
      if (isAdmin) return true;
      if (!teacherId) return false;
      const sId = String(studentId);
      const matchedStudent = (users || []).find(
        (u) => String(u.id) === sId || String(u.studentId) === sId
      );
      const teacherObj = (users || []).find((u) => String(u.id) === String(teacherId));
      if (matchedStudent?.teacherId && String(matchedStudent.teacherId) === String(teacherId)) return true;
      if (teacherObj?.studentIds && teacherObj.studentIds.includes(sId)) return true;
      return false;
    },
    [isAdmin, teacherId, users]
  );

  const enrichedManualTests = useMemo(
    () =>
      (submissions || [])
        .filter((sub) => {
          if (!sub) return false;
          if (sub.status === 'draft' || sub.status === 'in_progress') return false;
          if (
            sub.sourceType === 'trackedBook' ||
            sub.sourceType === 'online_quiz' ||
            sub.sourceType === 'modular_quiz' ||
            sub.sourceType === 'physical_exam' ||
            sub.sourceType === 'exam'
          ) {
            return false;
          }
          return Boolean(
            sub.isManual === true ||
              sub.sourceType === 'manual_test' ||
              String(sub.id || '').startsWith('sub_manual') ||
              String(sub.testId || '').startsWith('sub_manual')
          );
        })
        .map((sub) => {
          const student = (users || []).find(
            (u) => String(u.id) === String(sub.studentId) || String(u.studentId) === String(sub.studentId)
          );
          const studentName = student?.name || sub.studentName || sub.studentUsername || 'Öğrenci';
          const title = sub.title || sub.testTitle || sub.name || 'Manuel Test';
          const subject = sub.subject || 'Genel Testler';
          const totalQ =
            Number(sub.totalQuestions) ||
            Number(sub.questionCount) ||
            (Number(sub.correctCount) || 0) +
              (Number(sub.wrongCount) || 0) +
              (Number(sub.emptyCount) || 0) ||
            20;

          const isPending =
            sub.approvalStatus === 'pending' ||
            sub.status === 'pending_approval' ||
            (sub.isApproved === false && sub.approvalStatus !== 'rejected');
          const isApproved =
            sub.approvalStatus === 'approved' || sub.isApproved === true || sub.status === 'completed';
          const isRejected = sub.approvalStatus === 'rejected' || sub.status === 'rejected';

          return {
            ...sub,
            itemType: 'test',
            studentName,
            studentGrade: student?.grade,
            testTitle: title,
            subject,
            totalQuestions: totalQ,
            isPending,
            isApproved,
            isRejected,
            dateObj: new Date(sub.submittedAt || sub.createdAt || sub.date || 0),
          };
        })
        .filter((sub) => {
          if (!isAdmin && sub.id && String(sub.id).startsWith('sub_sample')) return false;
          return isOwnedStudent(sub.studentId);
        })
        .sort((a, b) => b.dateObj - a.dateObj),
    [submissions, users, isAdmin, isOwnedStudent]
  );

  const enrichedManualMocks = useMemo(
    () =>
      (mockExams || [])
        .map((exam) => {
          const student = (users || []).find(
            (u) => String(u.id) === String(exam.studentId) || String(u.studentId) === String(exam.studentId)
          );
          const studentName = student?.name || exam.studentName || 'Öğrenci';
          const title = exam.title || exam.examName || 'Deneme Sınavı';
          const isPending =
            exam.approvalStatus === 'pending' ||
            (exam.createdBy === 'student' &&
              exam.approvalStatus !== 'approved' &&
              exam.approvalStatus !== 'rejected');
          const isApproved =
            exam.approvalStatus === 'approved' ||
            exam.isApproved === true ||
            (!exam.approvalStatus && exam.createdBy !== 'student');
          const isRejected = exam.approvalStatus === 'rejected';

          let totalD = 0;
          let totalY = 0;
          let totalB = 0;
          let totalNet = Number(exam.totalNet) || 0;
          const scoreEntries = Object.entries(exam.scores || {});
          if (scoreEntries.length > 0) {
            totalD = scoreEntries.reduce((acc, [, sc]) => acc + (Number(sc?.d) || 0), 0);
            totalY = scoreEntries.reduce((acc, [, sc]) => acc + (Number(sc?.y) || 0), 0);
            totalB = scoreEntries.reduce((acc, [, sc]) => acc + (Number(sc?.b) || 0), 0);
            if (!exam.totalNet) {
              totalNet = scoreEntries.reduce((acc, [, sc]) => acc + (Number(sc?.net) || 0), 0);
            }
          }
          const totalQ = totalD + totalY + totalB || 90;

          return {
            ...exam,
            itemType: 'mock',
            studentName,
            studentGrade: student?.grade,
            testTitle: title,
            subject: 'Genel Deneme',
            totalQuestions: totalQ,
            correctCount: totalD,
            wrongCount: totalY,
            emptyCount: totalB,
            totalNet: parseFloat(totalNet.toFixed(2)),
            isPending,
            isApproved,
            isRejected,
            dateObj: new Date(exam.date || exam.createdAt || 0),
          };
        })
        .filter((exam) => isOwnedStudent(exam.studentId))
        .sort((a, b) => b.dateObj - a.dateObj),
    [mockExams, users, isOwnedStudent]
  );

  const pendingManualTests = useMemo(
    () => enrichedManualTests.filter((t) => t.isPending),
    [enrichedManualTests]
  );
  const pendingManualMocks = useMemo(
    () => enrichedManualMocks.filter((m) => m.isPending),
    [enrichedManualMocks]
  );
  const totalApprovedCount =
    enrichedManualTests.filter((t) => t.isApproved).length +
    enrichedManualMocks.filter((m) => m.isApproved).length;

  const displayedList = useMemo(() => {
    let list = [];
    if (activeMainTab === 'manual_tests') {
      if (statusFilter === 'pending') list = enrichedManualTests.filter((t) => t.isPending);
      else if (statusFilter === 'approved') list = enrichedManualTests.filter((t) => t.isApproved);
      else if (statusFilter === 'rejected') list = enrichedManualTests.filter((t) => t.isRejected);
      else list = enrichedManualTests;
    } else if (activeMainTab === 'manual_mocks') {
      if (statusFilter === 'pending') list = enrichedManualMocks.filter((m) => m.isPending);
      else if (statusFilter === 'approved') list = enrichedManualMocks.filter((m) => m.isApproved);
      else if (statusFilter === 'rejected') list = enrichedManualMocks.filter((m) => m.isRejected);
      else list = enrichedManualMocks;
    } else {
      list = [
        ...enrichedManualTests.filter((t) => t.isApproved || t.isRejected),
        ...enrichedManualMocks.filter((m) => m.isApproved || m.isRejected),
      ].sort((a, b) => b.dateObj - a.dateObj);
    }

    const query = search.toLowerCase().trim();
    return list.filter((item) => {
      const sName = String(item.studentName || '').toLowerCase();
      const tTitle = String(item.testTitle || item.title || '').toLowerCase();
      const bTitle = String(item.bookTitle || '').toLowerCase();
      const matchesSearch = !query || sName.includes(query) || tTitle.includes(query) || bTitle.includes(query);
      const matchesSubject =
        subjectFilter === 'all' ||
        (item.subject && item.subject === subjectFilter) ||
        tTitle.includes(subjectFilter.toLowerCase());
      const matchesStudent = studentFilter === 'all' || String(item.studentId) === String(studentFilter);
      return matchesSearch && matchesSubject && matchesStudent;
    });
  }, [
    activeMainTab,
    statusFilter,
    enrichedManualTests,
    enrichedManualMocks,
    search,
    subjectFilter,
    studentFilter,
  ]);

  const handleApproveItem = useCallback(
    async (item) => {
      if (!item?.id) return;
      setProcessingId(item.id);
      try {
        if (item.itemType === 'mock') {
          if (typeof approveMockExam === 'function') await approveMockExam(item.id);
          else await updateMockExam(item.id, { approvalStatus: 'approved', approvedAt: new Date().toISOString() });
        } else {
          await approveSubmission(item.id, currentUser);
        }
      } catch (e) {
        alert(`Onaylama sırasında hata oluştu: ${e.message}`);
      } finally {
        setProcessingId(null);
      }
    },
    [approveMockExam, updateMockExam, approveSubmission, currentUser]
  );

  const handleRejectItem = useCallback(
    async (item) => {
      if (!item?.id) return;
      const reason = window.prompt(
        'Reddetme nedeni belirtmek ister misiniz? (Opsiyonel)',
        'Öğretmen tarafından onaylanmadı'
      );
      if (reason === null) return;
      setProcessingId(item.id);
      try {
        if (item.itemType === 'mock') {
          if (typeof rejectMockExam === 'function') await rejectMockExam(item.id, reason);
          else
            await updateMockExam(item.id, {
              approvalStatus: 'rejected',
              rejectedReason: reason,
              rejectedAt: new Date().toISOString(),
            });
        } else {
          await rejectSubmission(item.id, reason, currentUser);
        }
      } catch (e) {
        alert(`Reddetme sırasında hata oluştu: ${e.message}`);
      } finally {
        setProcessingId(null);
      }
    },
    [rejectMockExam, updateMockExam, rejectSubmission, currentUser]
  );

  const handleDeleteItem = useCallback(
    async (item) => {
      if (!item?.id) return;
      if (!window.confirm(`"${item.testTitle || 'Bu kaydı'}" tamamen silmek istediğinize emin misiniz?`))
        return;
      setProcessingId(item.id);
      try {
        if (item.itemType === 'mock') await deleteMockExam(item.id);
        else await deleteSubmission(item.id);
      } catch (e) {
        alert(`Silme sırasında hata oluştu: ${e.message}`);
      } finally {
        setProcessingId(null);
      }
    },
    [deleteMockExam, deleteSubmission]
  );

  const handleBatchApproveTests = useCallback(async () => {
    if (pendingManualTests.length === 0) return;
    if (
      !window.confirm(
        `Onay bekleyen ${pendingManualTests.length} adet manuel test sonucunun tümünü topluca onaylamak istiyor musunuz?`
      )
    )
      return;
    setIsBatchApproving(true);
    try {
      for (const sub of pendingManualTests) {
        await approveSubmission(sub.id, currentUser);
      }
    } catch (e) {
      alert(`Toplu onaylama sırasında hata oluştu: ${e.message}`);
    } finally {
      setIsBatchApproving(false);
    }
  }, [pendingManualTests, approveSubmission, currentUser]);

  const handleBatchApproveMocks = useCallback(async () => {
    if (pendingManualMocks.length === 0) return;
    if (
      !window.confirm(
        `Onay bekleyen ${pendingManualMocks.length} adet deneme sınavı sonucunun tümünü onaylamak istiyor musunuz?`
      )
    )
      return;
    setIsBatchApproving(true);
    try {
      for (const mock of pendingManualMocks) {
        if (typeof approveMockExam === 'function') await approveMockExam(mock.id);
        else await updateMockExam(mock.id, { approvalStatus: 'approved', approvedAt: new Date().toISOString() });
      }
    } catch (e) {
      alert(`Toplu onaylama sırasında hata oluştu: ${e.message}`);
    } finally {
      setIsBatchApproving(false);
    }
  }, [pendingManualMocks, approveMockExam, updateMockExam]);

  return {
    isAdmin,
    isSyncing,
    refreshSubmissions,
    studentUsers,
    activeMainTab,
    setActiveMainTab,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    subjectFilter,
    setSubjectFilter,
    studentFilter,
    setStudentFilter,
    processingId,
    isBatchApproving,
    manualModalData,
    setManualModalData,
    enrichedManualTests,
    enrichedManualMocks,
    pendingManualTests,
    pendingManualMocks,
    totalApprovedCount,
    displayedList,
    handleApproveItem,
    handleRejectItem,
    handleDeleteItem,
    handleBatchApproveTests,
    handleBatchApproveMocks,
  };
}
