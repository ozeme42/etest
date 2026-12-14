import { getSubjectTheme } from '../../../pages/StudyPlanDetail';

export function resolveEffectiveStudent(currentUser, users = []) {
  if (currentUser?.role === 'student') return currentUser;
  const studentMembers = (users || []).filter((u) => u.role === 'student');
  try {
    const savedId = localStorage.getItem('etest_selected_student_id');
    if (savedId) {
      const found = studentMembers.find((s) => String(s.id) === String(savedId));
      if (found) return found;
    }
  } catch {
    // Ignore storage access errors
  }
  return studentMembers[0] || currentUser;
}

export function resolveActivePlan({ assignment, studyPlans, coachingProfile }) {
  if (assignment) {
    const targetPlanId = String(assignment?.planId || assignment?.studyPlanId || '');
    const found =
      (studyPlans || []).find((p) => String(p.id) === targetPlanId) ||
      (coachingProfile?.personalStepPlans || []).find((p) => String(p.id) === targetPlanId);
    if (found) return found;
  }
  if (
    coachingProfile &&
    Array.isArray(coachingProfile.topicPool) &&
    coachingProfile.topicPool.length > 0
  ) {
    return {
      id: 'coaching_plan',
      title: 'Müfredat Yol Haritası',
      description: 'Öğrencinin güncel müfredat ve konu havuzu',
      definedSubjects: coachingProfile.topicPool.map((s) => s.name || s.subject).filter(Boolean),
      subjects: coachingProfile.topicPool.map((s, idx) => ({
        id: `c_unit_${idx}`,
        name: s.name || s.subject || `${idx + 1}. Ders`,
        subject: s.name || s.subject || 'Genel',
        topics: (s.topics || []).map((t, tIdx) =>
          typeof t === 'string'
            ? { id: `ct_${idx}_${tIdx}`, name: t }
            : { id: t.id || `ct_${idx}_${tIdx}`, name: t.name || `Konu ${tIdx + 1}` }
        ),
      })),
    };
  }
  return null;
}

export function parseCompletedTopicsSet(assignment, plan, studentId) {
  let list = assignment?.completedTopics || [];
  if (typeof list === 'string') {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }
  const planStudentCompletions =
    plan?.raw_data?.completedTopicsByStudent?.[studentId] ||
    plan?.completedTopicsByStudent?.[studentId] ||
    [];
  return new Set([
    ...(Array.isArray(list) ? list : []),
    ...(Array.isArray(planStudentCompletions) ? planStudentCompletions : []),
  ]);
}

export function buildTopicSubmissionMap(submissions = [], studentId) {
  const map = new Map();
  (submissions || []).forEach((sub) => {
    if (!sub) return;
    if (studentId && sub.studentId && String(sub.studentId) !== String(studentId)) return;
    const tName = sub.topic || sub.unitTopic || sub.testName || sub.title;
    if (tName) {
      const cleanName = String(tName).trim().toLowerCase();
      const prev = map.get(cleanName);
      if (
        !prev ||
        new Date(sub.submittedAt || sub.createdAt || 0) > new Date(prev.submittedAt || 0)
      ) {
        map.set(cleanName, sub);
      }
    }
    if (sub.topicId) {
      map.set(String(sub.topicId), sub);
    }
  });
  return map;
}

export function getTopicResult(topic, groupDersName, topicSubmissionMap) {
  if (!topic || !topicSubmissionMap) return null;
  const cleanTopic = String(topic.name || '').trim().toLowerCase();
  const sub =
    topicSubmissionMap.get(String(topic.id)) ||
    topicSubmissionMap.get(cleanTopic) ||
    (groupDersName
      ? topicSubmissionMap.get(`${groupDersName} - ${cleanTopic}`.toLowerCase())
      : null);

  if (!sub) return null;

  const c = Number(sub.correctCount ?? sub.correct_count ?? sub.correct ?? 0);
  const w = Number(sub.wrongCount ?? sub.wrong_count ?? sub.wrong ?? 0);
  const e = Number(sub.emptyCount ?? sub.empty_count ?? sub.blankCount ?? 0);
  const explicitQ = Number(sub.totalQuestions ?? sub.questionCount ?? 0);
  const q = c + w + e > 0 ? c + w + e : explicitQ > 0 ? explicitQ : 20;

  let scoreVal = 0;
  const explicitPct = sub.scorePercentage ?? sub.scorePct ?? sub.accuracy ?? sub.successRate;
  if (explicitPct !== undefined && explicitPct !== null && !Number.isNaN(Number(explicitPct))) {
    scoreVal = Math.min(100, Math.max(0, Math.round(Number(explicitPct))));
  } else if (q > 0) {
    scoreVal = Math.min(100, Math.max(0, Math.round((c / q) * 100)));
  } else if (c > 0 && w === 0) {
    scoreVal = 100;
  }

  return {
    score: scoreVal,
    correctCount: c,
    wrongCount: w,
    emptyCount: e,
    totalQuestions: q,
  };
}

export function buildDersGroups(plan, completedTopics) {
  if (!plan) return [];
  const map = new Map();
  const defined = plan.definedSubjects || [];

  defined.forEach((d) => {
    if (!map.has(d)) map.set(d, []);
  });

  (plan.subjects || []).forEach((unit) => {
    const ders = unit.subject || (defined.length === 1 ? defined[0] : null);
    const key = ders || (defined.length === 1 ? defined[0] : 'Genel');
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(unit);
  });

  return Array.from(map.entries()).map(([dersName, units]) => {
    const theme = getSubjectTheme(dersName);
    const allTopics = [];
    units.forEach((u, uIdx) => {
      (u.topics || []).forEach((t) => {
        allTopics.push({
          ...t,
          unitId: u.id,
          unitName: u.name,
          unitIdx: uIdx + 1,
          unitDueDate: u.dueDate,
          unitResourceUrl: u.resourceUrl,
          subjectName: dersName,
          isCompleted: completedTopics.has(t.id),
        });
      });
    });

    const totalTopics = allTopics.length;
    const completedTopicsCount = allTopics.filter((t) => t.isCompleted).length;
    const progress = totalTopics > 0 ? Math.round((completedTopicsCount / totalTopics) * 100) : 0;
    const nextTopic = allTopics.find((t) => !t.isCompleted) || null;

    return {
      dersName,
      theme,
      units,
      totalUnits: units.length,
      topics: allTopics,
      totalTopics,
      completedTopicsCount,
      progress,
      nextTopic,
      status: progress === 100 ? 'completed' : progress > 0 ? 'in_progress' : 'not_started',
    };
  });
}

export function buildUnitsToDisplay(
  currentDers,
  completedTopics,
  activeUnitFilter,
  activeStatusFilter
) {
  if (!currentDers) return [];
  let globalStep = 0;
  let foundFirstIncompleteInDers = false;

  return (currentDers.units || [])
    .map((u, uIdx) => {
      let unitTopics = (u.topics || []).map((t) => {
        globalStep += 1;
        const isCompleted = completedTopics.has(t.id);
        let isCurrent = false;
        let isLocked = false;

        if (!isCompleted) {
          if (!foundFirstIncompleteInDers) {
            isCurrent = true;
            foundFirstIncompleteInDers = true;
          } else {
            isLocked = true;
          }
        }

        return {
          ...t,
          unitId: u.id,
          unitName: u.name,
          unitIdx: uIdx + 1,
          unitDueDate: u.dueDate,
          unitResourceUrl: u.resourceUrl,
          subjectName: currentDers.dersName,
          stepIdx: globalStep,
          isCompleted,
          isCurrent,
          isLocked,
        };
      });

      if (activeUnitFilter !== 'all' && String(u.id) !== String(activeUnitFilter)) {
        return null;
      }

      if (activeStatusFilter === 'completed') {
        unitTopics = unitTopics.filter((t) => t.isCompleted);
      } else if (activeStatusFilter === 'pending') {
        unitTopics = unitTopics.filter((t) => !t.isCompleted);
      }

      const totalCount = u.topics?.length || 0;
      const completedCount = (u.topics || []).filter((t) => completedTopics.has(t.id)).length;
      const unitPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

      return {
        id: u.id,
        name: u.name,
        unitIdx: uIdx + 1,
        dueDate: u.dueDate,
        totalCount,
        completedCount,
        unitPct,
        topics: unitTopics,
      };
    })
    .filter(Boolean)
    .filter((u) => u.topics.length > 0);
}
