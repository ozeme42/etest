import { useState, useEffect, useMemo, useCallback } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { useAuth } from '../../../context/AuthContext';
import { useUser } from '../../../context/UserContext';
import { useStudyPlan } from '../../../context/StudyPlanContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useCoaching } from '../../../context/CoachingContext';
import { toUUID } from '../../../services/supabaseService';
import { showToast } from '../../../components/ui/Toast';
import {
  buildDersGroups,
  buildTopicSubmissionMap,
  buildUnitsToDisplay,
  getTopicResult,
  parseCompletedTopicsSet,
  resolveActivePlan,
  resolveEffectiveStudent
} from '../domain/roadmapSelectors';
import {
  applyScheduleDatesToSubjects,
  pushStepsToWeeklyProgram,
  summarizeStepSchedule,
  toLocalYMD
} from '../domain/stepPlanBuilder';

export function useStudentRoadmap() {
  const { assignmentId: paramAssignmentId } = useParams();
  const location = useLocation();
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const {
    studyAssignments = [],
    studyPlans = [],
    addStudyPlan,
    updateStudyPlan,
    deleteStudyPlan,
    addStudyAssignment,
    updateStudyAssignment,
    deleteStudyAssignment
  } = useStudyPlan();
  const { submissions = [] } = useEvaluation();
  const {
    coachingProfile,
    coachingProfiles = [],
    getCoachingProfileForStudent,
    saveCoachingProfile
  } = useCoaching();

  const [manualTestModalData, setManualTestModalData] = useState({
    isOpen: false,
    data: null,
    topicId: null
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

  useEffect(() => {
    try {
      const q = new URLSearchParams(location.search).get('ders');
      if (q) setSelectedDersName(q);
    } catch {}
  }, [location.search]);

  const effectiveStudent = useMemo(
    () => resolveEffectiveStudent(currentUser, users),
    [currentUser, users]
  );
  const studentId = effectiveStudent?.id;
  const studentUuid = useMemo(() => String(toUUID(studentId) || ''), [studentId]);

  const activeCoachingProfile = useMemo(() => {
    if (!studentId) return null;
    const sStr = String(studentId);
    if (
      coachingProfile &&
      (String(coachingProfile.studentId || coachingProfile.userId || '') === sStr ||
        (studentUuid && toUUID(coachingProfile.studentId || coachingProfile.userId) === studentUuid))
    ) {
      return coachingProfile;
    }
    return (
      (coachingProfiles || []).find((p) => {
        const ps = String(p?.studentId || p?.userId || p?.id || '');
        return ps === sStr || (studentUuid && (ps === studentUuid || toUUID(ps) === studentUuid));
      }) ||
      getCoachingProfileForStudent?.(studentId) ||
      null
    );
  }, [studentId, studentUuid, coachingProfile, coachingProfiles, getCoachingProfileForStudent]);

  const myAssignments = useMemo(() => {
    if (!studentId) return [];
    const sStr = String(studentId);
    const list = [];
    const seenIds = new Set();

    const matchesStudent = (rawSid) => {
      const aStr = String(rawSid || '').trim();
      return aStr === sStr || (studentUuid && (aStr === studentUuid || toUUID(aStr) === studentUuid));
    };

    (studyAssignments || []).forEach((a) => {
      if (!a) return;
      if (matchesStudent(a.studentId || a.userId)) {
        seenIds.add(String(a.id));
        list.push(a);
      }
    });

    (activeCoachingProfile?.personalStepAssignments || []).forEach((a) => {
      if (!a || seenIds.has(String(a.id))) return;
      seenIds.add(String(a.id));
      list.push(a);
    });

    return list;
  }, [studyAssignments, activeCoachingProfile, studentId, studentUuid]);

  const mergedStudyPlans = useMemo(() => {
    const map = new Map();
    (studyPlans || []).forEach((p) => p && map.set(String(p.id), p));
    (activeCoachingProfile?.personalStepPlans || []).forEach((p) => {
      if (p && !map.has(String(p.id))) map.set(String(p.id), p);
    });
    return Array.from(map.values());
  }, [studyPlans, activeCoachingProfile]);

  const [activeAssignmentId, setActiveAssignmentId] = useState(paramAssignmentId || null);

  useEffect(() => {
    if (paramAssignmentId) {
      setActiveAssignmentId(paramAssignmentId);
    } else if (myAssignments.length > 0 && !myAssignments.some((a) => String(a.id) === String(activeAssignmentId))) {
      setActiveAssignmentId(myAssignments[0].id);
    }
  }, [paramAssignmentId, myAssignments, activeAssignmentId]);

  const currentAssignmentId = activeAssignmentId || paramAssignmentId || myAssignments[0]?.id;
  const assignment = myAssignments.find((a) => String(a.id) === String(currentAssignmentId)) || null;

  const plan = useMemo(
    () => resolveActivePlan({ assignment, studyPlans: mergedStudyPlans, coachingProfile: activeCoachingProfile }),
    [assignment, mergedStudyPlans, activeCoachingProfile]
  );

  const isOwnPlan = Boolean(
    plan &&
      (plan.isSelfCreated ||
        plan.raw_data?.isSelfCreated ||
        String(plan.ownerStudentId || plan.raw_data?.ownerStudentId || '') === String(studentId) ||
        currentUser?.role === 'admin' ||
        currentUser?.role === 'teacher')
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

  const todayYMD = useMemo(() => toLocalYMD(), []);
  const stepAgendaSummary = useMemo(
    () => summarizeStepSchedule(dersGroups, todayYMD),
    [dersGroups, todayYMD]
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
    () => buildUnitsToDisplay(currentDers, completedTopics, activeUnitFilter, activeStatusFilter),
    [currentDers, completedTopics, activeUnitFilter, activeStatusFilter]
  );

  const persistPersonalBackup = useCallback(
    async ({ nextPlan = null, removePlanId = null, nextAssignment = null, removeAssignmentId = null }) => {
      if (!saveCoachingProfile || !studentId) return;
      const baseProf = activeCoachingProfile || { studentId };
      let nextPlans = Array.isArray(baseProf.personalStepPlans) ? [...baseProf.personalStepPlans] : [];
      let nextAsgns = Array.isArray(baseProf.personalStepAssignments) ? [...baseProf.personalStepAssignments] : [];

      if (removePlanId) nextPlans = nextPlans.filter((p) => String(p.id) !== String(removePlanId));
      if (nextPlan) {
        const idx = nextPlans.findIndex((p) => String(p.id) === String(nextPlan.id));
        if (idx >= 0) nextPlans[idx] = nextPlan;
        else nextPlans.unshift(nextPlan);
      }

      if (removeAssignmentId) nextAsgns = nextAsgns.filter((a) => String(a.id) !== String(removeAssignmentId));
      if (nextAssignment) {
        const idx = nextAsgns.findIndex((a) => String(a.id) === String(nextAssignment.id));
        if (idx >= 0) nextAsgns[idx] = nextAssignment;
        else nextAsgns.unshift(nextAssignment);
      }

      await saveCoachingProfile({
        ...baseProf,
        studentId,
        personalStepPlans: nextPlans,
        personalStepAssignments: nextAsgns
      });
    },
    [saveCoachingProfile, studentId, activeCoachingProfile]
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
          studentId
        });
        await persistPersonalBackup({
          nextAssignment: { ...assignment, completedTopics: newCompleted }
        });
      }
    },
    [assignment, plan, completedTopics, updateStudyAssignment, studentId, persistPersonalBackup]
  );

  const handleUnmarkCompleted = useCallback(
    async (topicId) => {
      if (!assignment && !plan) return;
      const newCompleted = Array.from(completedTopics).filter((id) => String(id) !== String(topicId));
      if (assignment) {
        await updateStudyAssignment(assignment.id, {
          completedTopics: newCompleted,
          studyPlanId: plan?.id || assignment.studyPlanId || assignment.planId,
          studentId
        });
        await persistPersonalBackup({
          nextAssignment: { ...assignment, completedTopics: newCompleted }
        });
      }
    },
    [assignment, plan, completedTopics, updateStudyAssignment, studentId, persistPersonalBackup]
  );

  const createPersonalPlan = useCallback(
    async (planPayload) => {
      if (!studentId || !addStudyPlan || !addStudyAssignment) return null;
      const fullPayload = {
        ...planPayload,
        ownerStudentId: studentId,
        createdBy: studentId,
        isSelfCreated: true,
        raw_data: {
          ...(planPayload.raw_data || {}),
          subjects: planPayload.subjects || [],
          definedSubjects: planPayload.definedSubjects || [],
          description: planPayload.description || '',
          category: planPayload.category || 'Kişisel Plan',
          ownerStudentId: studentId,
          createdBy: studentId,
          isSelfCreated: true
        }
      };
      const createdPlan = await addStudyPlan(fullPayload);
      const createdAsgn = await addStudyAssignment({
        studentId,
        planId: createdPlan.id,
        studyPlanId: createdPlan.id,
        subject: createdPlan.title,
        completedTopics: [],
        status: 'assigned'
      });
      await persistPersonalBackup({
        nextPlan: createdPlan,
        nextAssignment: createdAsgn
      });
      if (createdAsgn?.id) {
        setActiveAssignmentId(createdAsgn.id);
      }
      setSelectedDersName(null);
      showToast(`"${createdPlan.title}" oluşturuldu! Adımlarını takip etmeye başlayabilirsin.`, 'success');
      return createdPlan;
    },
    [studentId, addStudyPlan, addStudyAssignment, persistPersonalBackup]
  );

  const updatePlanSubjects = useCallback(
    async (nextSubjects, nextDefinedSubjects = null) => {
      if (!plan) return;
      const definedSubjects =
        nextDefinedSubjects ||
        Array.from(
          new Set([
            ...(plan.definedSubjects || []),
            ...nextSubjects.map((u) => u.subject).filter(Boolean)
          ])
        );
      const updates = {
        ...plan,
        subjects: nextSubjects,
        definedSubjects,
        raw_data: {
          ...(plan.raw_data || {}),
          subjects: nextSubjects,
          definedSubjects
        }
      };
      await updateStudyPlan(plan.id, updates);
      await persistPersonalBackup({ nextPlan: updates });
    },
    [plan, updateStudyPlan, persistPersonalBackup]
  );

  const addStepsToActivePlan = useCallback(
    async ({ units = [], autoDate = true, startYMD, cadence = 'daily' }) => {
      if (!plan || !units.length) return;
      let incomingUnits = units;
      if (autoDate) {
        const dated = applyScheduleDatesToSubjects(incomingUnits, {
          cadence,
          startYMD: startYMD || todayYMD,
          onlyPending: false,
          onlyUndated: false
        });
        incomingUnits = dated.subjects;
      }

      const nextSubjects = [...(plan.subjects || [])];
      let addedTopicCount = 0;

      incomingUnits.forEach((inc) => {
        addedTopicCount += inc.topics?.length || 0;
        const matchIdx = nextSubjects.findIndex(
          (ex) =>
            String(ex.subject || '').toLowerCase() === String(inc.subject || '').toLowerCase() &&
            String(ex.name || '').toLowerCase() === String(inc.name || '').toLowerCase()
        );
        if (matchIdx >= 0) {
          nextSubjects[matchIdx] = {
            ...nextSubjects[matchIdx],
            topics: [...(nextSubjects[matchIdx].topics || []), ...(inc.topics || [])]
          };
        } else {
          nextSubjects.push(inc);
        }
      });

      await updatePlanSubjects(nextSubjects);
      showToast(`${addedTopicCount} yeni konu planına eklendi!`, 'success');
    },
    [plan, todayYMD, updatePlanSubjects]
  );

  const schedulePlanDates = useCallback(
    async (options) => {
      if (!plan) return;
      const res = applyScheduleDatesToSubjects(plan.subjects || [], {
        ...options,
        completedSet: completedTopics
      });
      await updatePlanSubjects(res.subjects);
      showToast(`${res.scheduledCount} adım otomatik olarak tarihlendi!`, 'success');
    },
    [plan, completedTopics, updatePlanSubjects]
  );

  const setSingleStepDate = useCallback(
    async (topicId, newDueDate) => {
      if (!plan) return;
      const nextSubjects = (plan.subjects || []).map((u) => ({
        ...u,
        topics: (u.topics || []).map((tp) =>
          String(tp.id) === String(topicId) ? { ...tp, dueDate: newDueDate || '' } : tp
        )
      }));
      await updatePlanSubjects(nextSubjects);
      showToast(newDueDate ? `Hedef tarih: ${newDueDate}` : 'Tarih temizlendi', 'info');
    },
    [plan, updatePlanSubjects]
  );

  const deleteSingleStep = useCallback(
    async (topicId) => {
      if (!plan) return;
      const nextSubjects = (plan.subjects || [])
        .map((u) => ({
          ...u,
          topics: (u.topics || []).filter((tp) => String(tp.id) !== String(topicId))
        }))
        .filter((u) => (u.topics || []).length > 0);
      await updatePlanSubjects(nextSubjects);
      showToast('Konu planından kaldırıldı', 'info');
    },
    [plan, updatePlanSubjects]
  );

  const deleteMyPlan = useCallback(
    async (asgnId, planIdToDelete) => {
      if (!planIdToDelete && !asgnId) return;
      if (asgnId && deleteStudyAssignment) await deleteStudyAssignment(asgnId);
      if (planIdToDelete && deleteStudyPlan) await deleteStudyPlan(planIdToDelete);
      await persistPersonalBackup({
        removePlanId: planIdToDelete,
        removeAssignmentId: asgnId
      });
      setSelectedDersName(null);
      setActiveAssignmentId(null);
      showToast('Konu planı silindi', 'info');
    },
    [deleteStudyAssignment, deleteStudyPlan, persistPersonalBackup]
  );

  const pushToWeeklyProgram = useCallback(
    async ({ steps = [], useStepDates = true, fallbackStartYMD, cadence = 'daily', defaultGoalQuestions = 20 }) => {
      if (!studentId || !saveCoachingProfile || steps.length === 0) return { addedCount: 0 };
      const baseProf = activeCoachingProfile || { studentId, weeklyProgram: [] };
      const { updatedWeekly, addedCount } = pushStepsToWeeklyProgram({
        plan,
        steps,
        existingWeeklyProgram: baseProf.weeklyProgram,
        useStepDates,
        fallbackStartYMD: fallbackStartYMD || todayYMD,
        cadence,
        defaultGoalQuestions
      });
      await saveCoachingProfile({
        ...baseProf,
        studentId,
        weeklyProgram: updatedWeekly
      });
      if (addedCount > 0) {
        showToast(`${addedCount} adım Çalışma Planım (/my-program) takvimine eklendi!`, 'success');
      } else {
        showToast('Seçili adımlar zaten aynı tarihlerle Çalışma Planında mevcut.', 'info');
      }
      return { addedCount };
    },
    [studentId, saveCoachingProfile, activeCoachingProfile, plan, todayYMD]
  );

  const toggleUnit = useCallback((unitId) => {
    setExpandedUnits((prev) => ({
      ...prev,
      [unitId]: !prev[unitId]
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

  useEffect(() => {
    if (!currentDers?.units?.length) return;
    setExpandedUnits((prev) => {
      const hasAnyEntry = currentDers.units.some((u) => Object.prototype.hasOwnProperty.call(prev, u.id));
      if (hasAnyEntry) return prev;
      const next = { ...prev };
      if (currentDers.units.length <= 5) {
        currentDers.units.forEach((u) => {
          next[u.id] = true;
        });
      } else {
        const firstIncomplete = currentDers.units.find((u) => u.completedCount < u.totalCount) || currentDers.units[0];
        if (firstIncomplete) next[firstIncomplete.id] = true;
      }
      return next;
    });
  }, [currentDers]);

  const selectSubject = useCallback((dersName) => {
    setSelectedDersName(dersName);
    setActiveUnitFilter('all');
    setActiveStatusFilter('all');
  }, []);

  return {
    studentId,
    plan,
    isOwnPlan,
    assignment,
    myAssignments,
    studyPlans: mergedStudyPlans,
    setActiveAssignmentId,
    dersGroups,
    totalPlanTopics,
    completedPlanTopics,
    overallPct,
    todayYMD,
    stepAgendaSummary,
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
    completedTopics,
    handleMarkCompleted,
    handleUnmarkCompleted,
    createPersonalPlan,
    addStepsToActivePlan,
    schedulePlanDates,
    setSingleStepDate,
    deleteSingleStep,
    deleteMyPlan,
    pushToWeeklyProgram,
    manualTestModalData,
    setManualTestModalData
  };
}