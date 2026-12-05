import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useStudyPlan } from '../../../context/StudyPlanContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useCoaching } from '../../../context/CoachingContext';
import {
  buildDersGroups,
  buildTopicSubmissionMap,
  buildUnitsToDisplay,
  getTopicResult,
  parseCompletedTopicsSet,
  resolveActivePlan,
  resolveEffectiveStudent,
} from '../domain/roadmapSelectors';

export function useStudentRoadmap() {
  const { assignmentId: paramAssignmentId } = useParams();
  const location = useLocation();
  const { currentUser, users } = useAuth();
  const { studyAssignments, studyPlans, updateStudyAssignment } = useStudyPlan();
  const { submissions = [] } = useEvaluation();
  const { coachingProfile } = useCoaching();

  const [manualTestModalData, setManualTestModalData] = useState({
    isOpen: false,
    data: null,
    topicId: null,
  });

  const [selectedDersName, setSelectedDersName] = useState(() => {
    try {
      return new URLSearchParams(window.location.search).get('ders') || null;
    } catch {
      return null;
    }
  });

  const [activeUnitFilter, setActiveUnitFilter] = useState('all');
  const [activeStatusFilter, setActiveStatusFilter] = useState('all');
  const [expandedUnits, setExpandedUnits] = useState({});

  // Sync URL ?ders= changes if navigated with query param
  useEffect(() => {
    try {
      const q = new URLSearchParams(location.search).get('ders');
      if (q) setSelectedDersName(q);
    } catch {
      // Ignore invalid URL search
    }
  }, [location.search]);

  const effectiveStudent = useMemo(
    () => resolveEffectiveStudent(currentUser, users),
    [currentUser, users]
  );
  const studentId = effectiveStudent?.id;

  const myAssignments = useMemo(
    () => (studyAssignments || []).filter((a) => String(a.studentId) === String(studentId)),
    [studyAssignments, studentId]
  );

  const [activeAssignmentId, setActiveAssignmentId] = useState(paramAssignmentId || null);

  useEffect(() => {
    if (paramAssignmentId) {
      setActiveAssignmentId(paramAssignmentId);
    } else if (myAssignments.length > 0 && !activeAssignmentId) {
      setActiveAssignmentId(myAssignments[0].id);
    }
  }, [paramAssignmentId, myAssignments, activeAssignmentId]);

  const currentAssignmentId = activeAssignmentId || paramAssignmentId || myAssignments[0]?.id;
  const assignment = (studyAssignments || []).find(
    (a) => String(a.id) === String(currentAssignmentId)
  );

  const plan = useMemo(
    () => resolveActivePlan({ assignment, studyPlans, coachingProfile }),
    [assignment, studyPlans, coachingProfile]
  );

  const completedTopics = useMemo(
    () => parseCompletedTopicsSet(assignment, plan, studentId),
    [assignment, plan, studentId]
  );

  const topicSubmissionMap = useMemo(
    () => buildTopicSubmissionMap(submissions, studentId),
    [submissions, studentId]
  );

  const lookupTopicResult = useCallback(
    (topic, groupDersName) => getTopicResult(topic, groupDersName, topicSubmissionMap),
    [topicSubmissionMap]
  );

  const dersGroups = useMemo(
    () => buildDersGroups(plan, completedTopics),
    [plan, completedTopics]
  );

  const { totalPlanTopics, completedPlanTopics, overallPct } = useMemo(() => {
    let total = 0;
    let comp = 0;
    dersGroups.forEach((g) => {
      total += g.totalTopics;
      comp += g.completedTopicsCount;
    });
    const pct = total > 0 ? Math.round((comp / total) * 100) : 0;
    return { totalPlanTopics: total, completedPlanTopics: comp, overallPct: pct };
  }, [dersGroups]);

  const currentDers = useMemo(() => {
    if (!selectedDersName) return null;
    return dersGroups.find((g) => g.dersName === selectedDersName) || null;
  }, [dersGroups, selectedDersName]);

  const unitsToDisplay = useMemo(
    () =>
      buildUnitsToDisplay(currentDers, completedTopics, activeUnitFilter, activeStatusFilter),
    [currentDers, completedTopics, activeUnitFilter, activeStatusFilter]
  );

  const handleMarkCompleted = useCallback(
    async (topicId) => {
      if (!assignment && !plan) return;
      if (completedTopics.has(topicId)) return;
      const newCompleted = [...Array.from(completedTopics), topicId];
      if (assignment) {
        await updateStudyAssignment(assignment.id, {
          completedTopics: newCompleted,
          studyPlanId: plan?.id || assignment.studyPlanId || assignment.planId,
          studentId,
        });
      }
    },
    [assignment, plan, completedTopics, updateStudyAssignment, studentId]
  );

  const handleUnmarkCompleted = useCallback(
    async (topicId) => {
      if (!assignment && !plan) return;
      const newCompleted = Array.from(completedTopics).filter(
        (id) => String(id) !== String(topicId)
      );
      if (assignment) {
        await updateStudyAssignment(assignment.id, {
          completedTopics: newCompleted,
          studyPlanId: plan?.id || assignment.studyPlanId || assignment.planId,
          studentId,
        });
      }
    },
    [assignment, plan, completedTopics, updateStudyAssignment, studentId]
  );

  const toggleUnit = useCallback((unitId) => {
    setExpandedUnits((prev) => ({
      ...prev,
      [unitId]: !prev[unitId],
    }));
  }, []);

  const handleToggleAllUnits = useCallback(
    (shouldExpand) => {
      if (!currentDers) return;
      const nextMap = {};
      (currentDers.units || []).forEach((u) => {
        nextMap[u.id] = shouldExpand;
      });
      setExpandedUnits(nextMap);
    },
    [currentDers]
  );

  const selectSubject = useCallback((dersName) => {
    setSelectedDersName(dersName);
    setActiveUnitFilter('all');
    setActiveStatusFilter('all');
  }, []);

  return {
    studentId,
    plan,
    assignment,
    myAssignments,
    studyPlans,
    setActiveAssignmentId,
    dersGroups,
    totalPlanTopics,
    completedPlanTopics,
    overallPct,
    selectedDersName,
    setSelectedDersName,
    selectSubject,
    currentDers,
    unitsToDisplay,
    activeUnitFilter,
    setActiveUnitFilter,
    activeStatusFilter,
    setActiveStatusFilter,
    expandedUnits,
    toggleUnit,
    handleToggleAllUnits,
    lookupTopicResult,
    handleMarkCompleted,
    handleUnmarkCompleted,
    manualTestModalData,
    setManualTestModalData,
  };
}
