import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCoaching } from '../context/CoachingContext';
import { useEvaluation } from '../context/EvaluationContext';
import { useHomework } from '../context/HomeworkContext';
import { useRoadmaps } from '../context/RoadmapContext';
import { useStudyPlan } from '../context/StudyPlanContext';
import { isHomeworkForStudent } from '../utils/testResolver';
import { toUUID } from '../services/supabaseService';

/**
 * Shared badge counters for Sidebar and MobileBottomNav so student overdue
 * homework counts and teacher/admin pending approval counts stay consistent.
 */
export function useNavBadges() {
  const { currentUser } = useAuth();
  const { isStudentCoached, mockExams = [] } = useCoaching();
  const { submissions = [] } = useEvaluation();
  const { homeworks = [] } = useHomework();
  const { getRoadmapsForStudent } = useRoadmaps();
  const { studyAssignments = [] } = useStudyPlan();

  const studentOverdueBadgeCount = useMemo(() => {
    if (!currentUser || currentUser.role !== 'student') return 0;
    const studentId = String(currentUser.id);
    const studentUuid = String(toUUID(currentUser.id) || '');
    const nowZero = new Date();
    nowZero.setHours(0, 0, 0, 0);

    const solvedSet = new Set();
    (submissions || []).forEach((s) => {
      if (!s) return;
      const sid = String(s.studentId || s.userId || '');
      if (sid !== studentId && (studentUuid && sid !== studentUuid) && (studentUuid && toUUID(sid) !== studentUuid)) return;
      if (s.status === 'in_progress' || s.status === 'draft') return;
      if (s.isManual && (s.approvalStatus === 'pending' || s.approvalStatus === 'rejected')) return;

      const ids = [s.testId, s.realTestId, s.bookTestId, s.homeworkId, s.hwId, s.id, s.supabaseId];
      ids.forEach((id) => {
        if (id) {
          const str = String(id);
          solvedSet.add(str);
          solvedSet.add(str.replace(/^bt_/, '').replace(/^q_/, ''));
        }
      });
      if (Array.isArray(s.bookTestIds)) {
        s.bookTestIds.forEach((id) => {
          if (id) {
            const str = String(id);
            solvedSet.add(str);
            solvedSet.add(str.replace(/^bt_/, '').replace(/^q_/, ''));
          }
        });
      }
    });

    const isTestSolved = (tId, hId) => {
      if (tId && (solvedSet.has(String(tId)) || solvedSet.has(String(tId).replace(/^bt_/, '').replace(/^q_/, '')))) return true;
      if (hId && (solvedSet.has(String(hId)) || solvedSet.has(String(hId).replace(/^hw_/, '')))) return true;
      return false;
    };

    let count = 0;
    const seen = new Set();

    (homeworks || []).forEach((hw) => {
      if (!hw || !isHomeworkForStudent(hw, currentUser, [])) return;

      if (Array.isArray(hw.tests) && hw.tests.length > 0) {
        hw.tests.forEach((t) => {
          const tDate = t.dueDate || hw.dueDate;
          if (!tDate) return;
          const dObj = new Date(tDate);
          if (isNaN(dObj.getTime()) || dObj >= nowZero) return;
          const tId = t.testId || t.id;
          if (!tId || isTestSolved(tId, hw.id)) return;
          const k = `t_${tId}`;
          if (!seen.has(k)) {
            seen.add(k);
            count++;
          }
        });
      } else {
        const dObj = hw.dueDate ? new Date(hw.dueDate) : null;
        if (!dObj || isNaN(dObj.getTime()) || dObj >= nowZero) return;
        const hwKey = `hw_${hw.id}`;
        if (!seen.has(hwKey) && !isTestSolved(hw.id, hw.id)) {
          seen.add(hwKey);
          count++;
        }
      }
    });

    return count;
  }, [currentUser, homeworks, submissions]);

  const pendingApprovalsCount = useMemo(() => {
    if (!currentUser || (currentUser.role !== 'teacher' && currentUser.role !== 'admin')) return 0;
    const manualTests = (submissions || []).filter((s) => {
      if (!s || s.status === 'draft' || s.status === 'in_progress') return false;
      if (
        s.sourceType === 'trackedBook' ||
        s.sourceType === 'online_quiz' ||
        s.sourceType === 'modular_quiz' ||
        s.sourceType === 'physical_exam' ||
        s.sourceType === 'exam'
      ) {
        return false;
      }
      const isManual = Boolean(
        s.isManual === true ||
          s.sourceType === 'manual_test' ||
          String(s.id || '').startsWith('sub_manual') ||
          String(s.testId || '').startsWith('sub_manual')
      );
      return (
        isManual &&
        (s.approvalStatus === 'pending' ||
          s.status === 'pending_approval' ||
          (s.isApproved === false && s.approvalStatus !== 'rejected'))
      );
    }).length;

    const manualMocks = (mockExams || []).filter((m) => {
      return (
        m.approvalStatus === 'pending' ||
        (m.createdBy === 'student' && m.approvalStatus !== 'approved' && m.approvalStatus !== 'rejected')
      );
    }).length;

    return manualTests + manualMocks;
  }, [submissions, mockExams, currentUser]);

  const coached = useMemo(() => {
    if (!currentUser || currentUser.role !== 'student') return false;
    return Boolean(isStudentCoached(currentUser.id));
  }, [currentUser, isStudentCoached]);

  const assignedRoadmapCount = useMemo(() => {
    if (!currentUser || currentUser.role !== 'student') return 0;
    return getRoadmapsForStudent(currentUser).length;
  }, [currentUser, getRoadmapsForStudent]);

  const hasLegacyStudyPlan = useMemo(() => {
    if (!currentUser || currentUser.role !== 'student') return false;
    const sid = String(currentUser.id || '').trim();
    const sUuid = String(toUUID(sid) || '');
    return (studyAssignments || []).some((a) => {
      if (!a) return false;
      const aSid = String(a.studentId || a.userId || '').trim();
      if (aSid === sid || (sUuid && (aSid === sUuid || toUUID(aSid) === sUuid))) return true;
      return Array.isArray(a.studentIds) && a.studentIds.some((x) => String(x) === sid || (sUuid && String(x) === sUuid));
    });
  }, [currentUser, studyAssignments]);

  return {
    studentOverdueBadgeCount,
    pendingApprovalsCount,
    isCoachedStudent: coached,
    assignedRoadmapCount,
    hasLegacyStudyPlan,
  };
}
