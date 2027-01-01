import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useUser } from '../../../context/UserContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useQuestionBank } from '../../../context/QuestionBankContext';
import { useTrackedBooks, getDeletedBookIds } from '../../../context/TrackedBookContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useCoaching } from '../../../context/CoachingContext';
import { useRoadmaps } from '../../../context/RoadmapContext';
import { useReading } from '../../../context/ReadingContext';
import { DERSLIG_5_SUBJECTS } from '../../../data/derslig5Curriculum';
import { MEB_6_WEEKLY_HOURS, buildGrade6SubjectsFromDb } from '../../../data/derslig6Curriculum';
import {
  MEB_5_WEEKLY_HOURS,
  findActiveMebWeek,
  getMebWeeklyScheduleForSubjects
} from '../../../data/meb5WeeklyPlan';
import {
  buildAssignedBooksWithStats,
  filterBookAssignments,
  filterBookStudentSubmissions
} from '../../student-books/domain/booksSelectors';
import { buildStudentIdSet } from '../../student-home/domain/studentHomeSelectors';
import { makeRoadmapTopicKey } from '../../../services/studyRoadmapService';
import { toUUID } from '../../../services/supabaseService';
import {
  buildActivePracticePool,
  buildSolvedSubmissionMap,
  canonicalSubjectKey,
  cleanTestId,
  detectStudentGradeLevel,
  filterActiveStudentSubmissions,
  isExactSubtopicMatch,
  isSubmissionInPracticePool,
  resolveSubmissionSourceFromPool,
  resolveTestsInPool,
  summarizeSubmissionsList
} from '../../../utils/dersligPoolHelpers';
import {
  loadStudentStudyMetaMap,
  saveStudentStudyMetaMap
} from '../../../utils/curriculumCenterHelpers';
import { buildCoachPlan, COACH_THRESHOLD_PCT } from '../domain/coachPlan';
import {
  buildBookTrack,
  buildCoachQueue,
  buildReadingTask,
  buildReadingTrack,
  buildSchoolTrack,
  resolveRoadmapSource
} from '../domain/coachTracks';
import {
  appendCoachTasksToWeeklyProgram,
  appendCoachTaskToWeeklyProgram,
  collectTransferredCoachRefKeys
} from '../domain/coachTransfer';

function topicStatusStorageKey(studentId) {
  return `etest_derslig5_progress_${studentId || 'guest'}`;
}

function mebStorageKey(studentId) {
  return `etest_meb_studied_${studentId || 'guest'}`;
}

function readTopicStatusMap(studentId) {
  try {
    const raw = localStorage.getItem(topicStatusStorageKey(studentId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function readLocalMebMap(studentId) {
  if (!studentId) return {};
  try {
    const raw = localStorage.getItem(mebStorageKey(studentId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function useCoachData({ thresholdPct = COACH_THRESHOLD_PCT } = {}) {
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const { data: curData } = useCurriculum();
  const { questions: allQuestions = [] } = useQuestionBank();
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { homeworks = [] } = useHomework() || {};
  const { submissions = [] } = useEvaluation();
  const { books: readingBooks = [], startReadingBook } = useReading() || {};
  const {
    coachingProfile,
    coachingProfiles = [],
    getCoachingProfileForStudent,
    saveCoachingProfile
  } = useCoaching();
  const { roadmaps = [], getRoadmapsForStudent } = useRoadmaps();

  const studentId = currentUser?.id || '';
  const autoGrade = useMemo(
    () => detectStudentGradeLevel(currentUser, curData?.grades || []),
    [currentUser, curData?.grades]
  );

  const assignedRoadmaps = useMemo(
    () => (currentUser ? getRoadmapsForStudent(currentUser) : []),
    [getRoadmapsForStudent, currentUser]
  );

  const activeRoadmap = useMemo(() => {
    if (assignedRoadmaps.length > 0) {
      return (
        assignedRoadmaps.find((r) => Number(r.gradeNum) === Number(autoGrade)) ||
        assignedRoadmaps[0]
      );
    }
    return (
      (roadmaps || []).find((r) => Number(r.gradeNum) === Number(autoGrade)) ||
      (roadmaps || [])[0] ||
      null
    );
  }, [assignedRoadmaps, roadmaps, autoGrade]);

  const isAssignedRoadmap = assignedRoadmaps.length > 0;
  const activeGrade = activeRoadmap?.gradeNum || autoGrade;

  const activeStudentCoachingProfile = useMemo(() => {
    if (!studentId) return null;
    const sidStr = String(studentId);
    const sidUuid = String(toUUID(sidStr) || '');
    if (
      coachingProfile &&
      (String(coachingProfile.studentId || coachingProfile.userId || '') === sidStr ||
        (sidUuid && toUUID(coachingProfile.studentId || coachingProfile.userId) === sidUuid))
    ) {
      return coachingProfile;
    }
    return (
      (coachingProfiles || []).find((p) => {
        if (!p) return false;
        const pSid = String(p.studentId || p.userId || p.id || '');
        return pSid === sidStr || (sidUuid && (pSid === sidUuid || toUUID(pSid) === sidUuid));
      }) ||
      getCoachingProfileForStudent?.(studentId) ||
      null
    );
  }, [studentId, coachingProfile, coachingProfiles, getCoachingProfileForStudent]);

  const [topicStatusMap, setTopicStatusMap] = useState(() => readTopicStatusMap(studentId));
  const [topicStudyMetaMap, setTopicStudyMetaMap] = useState(() =>
    loadStudentStudyMetaMap(studentId)
  );
  const [mebStudiedMap, setMebStudiedMap] = useState(() => ({
    ...(activeStudentCoachingProfile?.mebStudiedMap &&
    typeof activeStudentCoachingProfile.mebStudiedMap === 'object'
      ? activeStudentCoachingProfile.mebStudiedMap
      : {}),
    ...readLocalMebMap(studentId)
  }));

  const statusRef = useRef(topicStatusMap);
  statusRef.current = topicStatusMap;
  const metaRef = useRef(topicStudyMetaMap);
  metaRef.current = topicStudyMetaMap;
  const mebStudiedRef = useRef(mebStudiedMap);
  mebStudiedRef.current = mebStudiedMap;

  // Öğrenci değişince yerel + koçluk profili kayıtlarını birleştir
  useEffect(() => {
    const localMap = readTopicStatusMap(studentId);
    const sidStr = String(studentId || '');
    const sidUuid = String(toUUID(sidStr) || '');
    const prof = (coachingProfiles || []).find((p) => {
      const pSid = String(p?.studentId || p?.userId || p?.id || '');
      return pSid === sidStr || (sidUuid && (pSid === sidUuid || toUUID(pSid) === sidUuid));
    });
    const remoteMap =
      prof?.dersligTopicStatusMap && typeof prof.dersligTopicStatusMap === 'object'
        ? prof.dersligTopicStatusMap
        : {};
    const mergedStatus = { ...remoteMap, ...localMap };
    statusRef.current = mergedStatus;
    setTopicStatusMap(mergedStatus);

    const localMeta = loadStudentStudyMetaMap(studentId);
    const remoteMeta =
      prof?.dersligStudyMetaMap && typeof prof.dersligStudyMetaMap === 'object'
        ? prof.dersligStudyMetaMap
        : {};
    const mergedMeta = { ...remoteMeta, ...localMeta };
    metaRef.current = mergedMeta;
    setTopicStudyMetaMap(mergedMeta);
  }, [studentId, coachingProfiles]);

  // MEB okul konuları çalışıldı haritası (yerel + koçluk profili)
  useEffect(() => {
    const localMap = readLocalMebMap(studentId);
    const remoteMap =
      activeStudentCoachingProfile?.mebStudiedMap &&
      typeof activeStudentCoachingProfile.mebStudiedMap === 'object'
        ? activeStudentCoachingProfile.mebStudiedMap
        : {};
    const merged = { ...remoteMap, ...localMap };
    mebStudiedRef.current = merged;
    setMebStudiedMap(merged);
  }, [studentId, activeStudentCoachingProfile?.mebStudiedMap]);

  const persistTopicState = useCallback(
    (nextStatusMap, nextMetaMap) => {
      try {
        localStorage.setItem(topicStatusStorageKey(studentId), JSON.stringify(nextStatusMap));
      } catch {
        // Ignore
      }
      saveStudentStudyMetaMap(studentId, nextMetaMap);
      if (saveCoachingProfile && studentId) {
        const baseProf = activeStudentCoachingProfile || { studentId };
        try {
          saveCoachingProfile({
            ...baseProf,
            studentId,
            dersligTopicStatusMap: nextStatusMap,
            dersligStudyMetaMap: nextMetaMap
          });
        } catch {
          // Ignore
        }
      }
    },
    [studentId, saveCoachingProfile, activeStudentCoachingProfile]
  );

  const applyTopicState = useCallback(
    (nextStatusMap, nextMetaMap) => {
      statusRef.current = nextStatusMap;
      metaRef.current = nextMetaMap;
      setTopicStatusMap(nextStatusMap);
      setTopicStudyMetaMap(nextMetaMap);
      persistTopicState(nextStatusMap, nextMetaMap);
    },
    [persistTopicState]
  );

  const markTopicStudied = useCallback(
    (topicKey) => {
      if (!topicKey) return;
      const prevMeta = metaRef.current[topicKey] || {};
      const now = new Date().toISOString();
      const nextStatusMap = { ...statusRef.current, [topicKey]: 'studied' };
      const nextMetaMap = {
        ...metaRef.current,
        [topicKey]: {
          ...prevMeta,
          status: 'studied',
          studiedAt: prevMeta.studiedAt || now
        }
      };
      applyTopicState(nextStatusMap, nextMetaMap);
    },
    [applyTopicState]
  );

  const markTopicRemediated = useCallback(
    (topicKey) => {
      if (!topicKey) return;
      const prevMeta = metaRef.current[topicKey] || {};
      const now = new Date().toISOString();
      const nextStatusMap = { ...statusRef.current, [topicKey]: 'studied' };
      const nextMetaMap = {
        ...metaRef.current,
        [topicKey]: {
          ...prevMeta,
          status: 'studied',
          studiedAt: prevMeta.studiedAt || now,
          remedialAt: now
        }
      };
      applyTopicState(nextStatusMap, nextMetaMap);
    },
    [applyTopicState]
  );

  const persistMebMap = useCallback(
    (nextMap) => {
      try {
        localStorage.setItem(mebStorageKey(studentId), JSON.stringify(nextMap || {}));
      } catch {
        // Ignore
      }
      if (saveCoachingProfile && studentId) {
        const baseProf = activeStudentCoachingProfile || {
          studentId,
          weeklyProgram: [],
          topicPool: []
        };
        try {
          Promise.resolve(
            saveCoachingProfile({
              ...baseProf,
              studentId,
              mebStudiedMap: nextMap
            })
          ).catch(() => {});
        } catch {
          // Ignore
        }
      }
    },
    [studentId, saveCoachingProfile, activeStudentCoachingProfile]
  );

  const markMebTopicStudied = useCallback(
    (topicKey, forceStudied = false) => {
      if (!topicKey) return;
      const prev = mebStudiedRef.current || {};
      const already = prev[topicKey] === true || prev[topicKey] === 'studied';
      const next = { ...prev };
      if (forceStudied || !already) next[topicKey] = true;
      else delete next[topicKey];
      mebStudiedRef.current = next;
      setMebStudiedMap(next);
      persistMebMap(next);
    },
    [persistMebMap]
  );

  // Ders/ünite/konu arama haritaları ve aktif soru havuzu
  const curMaps = useMemo(() => {
    const grades = new Map();
    const subjects = new Map();
    const units = new Map();
    const topics = new Map();
    (curData?.grades || []).forEach((g) => grades.set(String(g.id), g));
    (curData?.subjects || []).forEach((s) => subjects.set(String(s.id), s));
    (curData?.units || []).forEach((u) => units.set(String(u.id), u));
    (curData?.topics || []).forEach((t) => topics.set(String(t.id), t));
    return { grades, subjects, units, topics };
  }, [curData]);

  const {
    allPracticePool,
    practicePoolById,
    booksById,
    activeBookSourceIds,
    deletedBookKeys
  } = useMemo(
    () =>
      buildActivePracticePool({
        allQuestions,
        curMaps,
        books,
        bookTests,
        studentId,
        activeStudent: currentUser,
        users,
        homeworks,
        grades: curData?.grades || [],
        coachingProfile: activeStudentCoachingProfile,
        deletedBookIds: getDeletedBookIds ? getDeletedBookIds() : new Set(),
        targetGrade: activeGrade
      }),
    [
      allQuestions,
      curMaps,
      books,
      bookTests,
      studentId,
      currentUser,
      users,
      homeworks,
      curData?.grades,
      activeStudentCoachingProfile,
      activeGrade
    ]
  );

  const studentSubmissions = useMemo(
    () =>
      filterActiveStudentSubmissions({
        submissions,
        studentId,
        practicePoolById,
        booksById,
        activeBookSourceIds,
        deletedBookKeys,
        targetGrade: activeGrade
      }),
    [
      submissions,
      studentId,
      practicePoolById,
      booksById,
      activeBookSourceIds,
      deletedBookKeys,
      activeGrade
    ]
  );

  const solvedMap = useMemo(() => buildSolvedSubmissionMap(studentSubmissions), [
    studentSubmissions
  ]);

  const getSolvedForTest = useCallback(
    (testId) => {
      if (!testId) return null;
      const raw = String(testId);
      const clean = cleanTestId(raw);
      return (
        solvedMap.get(raw) ||
        solvedMap.get(clean) ||
        solvedMap.get(toUUID(clean || raw)) ||
        null
      );
    },
    [solvedMap]
  );

  const resolveSource = useCallback(
    (sub) =>
      resolveSubmissionSourceFromPool(sub, practicePoolById, booksById) || {
        sourceId: 'diger',
        sourceName: 'Soru Bankası',
        publisher: ''
      },
    [practicePoolById, booksById]
  );

  const directSubsBySubject = useMemo(() => {
    const grouped = new Map();
    studentSubmissions.forEach((sub) => {
      if (sub.isExam || sub.isPhysicalExam) return;
      if (isSubmissionInPracticePool(sub, practicePoolById)) return;
      const subjRaw = sub.subjectName || sub.subject || '';
      const sk = canonicalSubjectKey(subjRaw || sub.testTitle || sub.fullTitle || sub.title || '');
      if (!sk) return;
      if (!grouped.has(sk)) grouped.set(sk, []);
      grouped.get(sk).push(sub);
    });
    return grouped;
  }, [studentSubmissions, practicePoolById]);

  const resolveSolvedForTopic = useCallback(
    (subjectId, unitName, topicName, matches) => {
      const exactSubs = [];
      (matches?.exactTests || []).forEach((t) => {
        const sub = getSolvedForTest(t.id);
        if (sub) exactSubs.push(sub);
      });

      const subjSubs = directSubsBySubject.get(subjectId) || [];
      if (topicName && subjSubs.length > 0) {
        subjSubs.forEach((sub) => {
          const candText = sub.topicName || sub.topic || sub.testName || sub.title || '';
          if (isExactSubtopicMatch(topicName, unitName, candText)) exactSubs.push(sub);
        });
      }

      const unitSubs = [];
      (matches?.unitTests || []).forEach((t) => {
        const sub = getSolvedForTest(t.id);
        if (sub) unitSubs.push(sub);
      });

      return {
        topicMetrics: summarizeSubmissionsList(exactSubs, resolveSource),
        unitMetrics: summarizeSubmissionsList(unitSubs, resolveSource)
      };
    },
    [getSolvedForTest, directSubsBySubject, resolveSource]
  );

  const enrichedSubjects = useMemo(() => {
    if (!activeRoadmap) return [];
    return (activeRoadmap.subjects || []).map((subj) => ({
      id: subj.id,
      name: subj.name,
      emoji: subj.emoji,
      gradient: subj.gradient,
      tone: subj.tone,
      themes: (subj.themes || []).map((theme) => ({
        ...theme,
        units: (theme.units || []).map((unit) => {
          const enrichedTopics = (unit.topics || []).map((topicName, idx) => {
            const topicKey = makeRoadmapTopicKey(activeRoadmap.id, unit.id, idx);
            const status =
              topicStatusMap[topicKey] || topicStatusMap[`${unit.id}__${idx}`] || 'pending';
            const matches = resolveTestsInPool(allPracticePool, subj.id, unit.name, topicName);
            const { topicMetrics } = resolveSolvedForTopic(
              subj.id,
              unit.name,
              topicName,
              matches
            );

            const exactIds = new Set((matches.exactTests || []).map((t) => String(t.id)));
            const testMap = new Map();
            [...(matches.exactTests || []), ...(matches.unitTests || [])].forEach((t) => {
              const tid = String(t.id);
              if (!tid || testMap.has(tid)) return;
              testMap.set(tid, {
                id: t.id,
                title: t.title || t.name || 'Test',
                sourceName: t.sourceName || 'Soru Bankası',
                route: t.route || `/quiz/${t.id}?studentId=${studentId || ''}`,
                questionCount: Number(t.questionCount) || 0,
                isExact: exactIds.has(tid),
                solved: Boolean(getSolvedForTest(t.id))
              });
            });

            return {
              topicName,
              topicKey,
              status,
              topicMetrics,
              tests: Array.from(testMap.values()),
              unitId: unit.id,
              unitName: unit.name,
              themeName: theme.name || ''
            };
          });

          return { ...unit, enrichedTopics };
        })
      }))
    }));
  }, [
    activeRoadmap,
    topicStatusMap,
    allPracticePool,
    resolveSolvedForTopic,
    getSolvedForTest,
    studentId
  ]);

  const roadmapSource = useMemo(() => resolveRoadmapSource(activeRoadmap), [activeRoadmap]);

  const plan = useMemo(
    () =>
      buildCoachPlan({
        subjects: enrichedSubjects,
        topicStudyMetaMap,
        thresholdPct,
        source: roadmapSource
      }),
    [enrichedSubjects, topicStudyMetaMap, thresholdPct, roadmapSource]
  );

  // MEB okul konuları takvimi + çalışılmamış konular sırası
  const mebGradeSubjects = useMemo(
    () => (Number(activeGrade) === 6 ? buildGrade6SubjectsFromDb(curData) : DERSLIG_5_SUBJECTS),
    [activeGrade, curData]
  );
  const mebSchedule = useMemo(
    () =>
      getMebWeeklyScheduleForSubjects(
        mebGradeSubjects,
        Number(activeGrade) === 6 ? MEB_6_WEEKLY_HOURS : MEB_5_WEEKLY_HOURS
      ),
    [mebGradeSubjects, activeGrade]
  );
  const mebActiveWeek = useMemo(
    () => findActiveMebWeek(mebSchedule.rows, new Date()),
    [mebSchedule]
  );
  const schoolTrack = useMemo(
    () =>
      buildSchoolTrack({
        schedule: mebSchedule,
        subjects: mebGradeSubjects,
        mebStudiedMap,
        activeWeekId: mebActiveWeek?.id || null
      }),
    [mebSchedule, mebGradeSubjects, mebStudiedMap, mebActiveWeek]
  );

  // Atanan soru bankaları (Kitaplarım sayfasıyla aynı hesap)
  const bookAllStudentIds = useMemo(
    () => buildStudentIdSet(currentUser, users),
    [currentUser, users]
  );
  const bookAssignments = useMemo(
    () =>
      filterBookAssignments({
        homeworks,
        activeStudent: currentUser,
        grades: curData?.grades || []
      }),
    [homeworks, currentUser, curData?.grades]
  );
  const bookSubmissions = useMemo(
    () =>
      filterBookStudentSubmissions({
        submissions,
        homeworks,
        allStudentIds: bookAllStudentIds
      }),
    [submissions, homeworks, bookAllStudentIds]
  );
  const assignedBooks = useMemo(
    () =>
      buildAssignedBooksWithStats({
        bookAssignments,
        books,
        bookTests,
        studentSubmissions: bookSubmissions,
        allStudentIds: bookAllStudentIds,
        isStudentUser: currentUser?.role === 'student',
        selectedStudentId: null
      }),
    [
      bookAssignments,
      books,
      bookTests,
      bookSubmissions,
      bookAllStudentIds,
      currentUser?.role
    ]
  );
  const bookTrack = useMemo(
    () => buildBookTrack({ assignedBooks, studentId }),
    [assignedBooks, studentId]
  );

  // Okuyacağı kitaplar (okuma takibi sırası)
  const readingTrack = useMemo(() => buildReadingTrack(readingBooks), [readingBooks]);
  const readingTask = useMemo(() => buildReadingTask(readingTrack), [readingTrack]);

  // Üç görev kaynağı tek kuyrukta harmanlanır
  const coachQueue = useMemo(
    () =>
      buildCoachQueue({
        roadmap: plan.queue,
        school: schoolTrack.tasks,
        questionBank: bookTrack.tasks
      }),
    [plan.queue, schoolTrack.tasks, bookTrack.tasks]
  );

  // Ana sayfadaki plana aktarılmış koç görevleri (tekrar eklemeyi engeller)
  const weeklyProgram = activeStudentCoachingProfile?.weeklyProgram;
  const transferredKeys = useMemo(
    () => collectTransferredCoachRefKeys(weeklyProgram),
    [weeklyProgram]
  );

  const addToWeeklyPlan = useCallback(
    async (item, ymd) => {
      if (!item || !studentId || !saveCoachingProfile) {
        return { added: false, already: false, error: 'Profil bulunamadı' };
      }
      const baseProfile = activeStudentCoachingProfile || {
        studentId,
        weeklyProgram: [],
        topicPool: []
      };
      const result = appendCoachTaskToWeeklyProgram({
        weeklyProgram: baseProfile.weeklyProgram,
        item,
        ymd
      });
      if (!result.added) return result;
      await saveCoachingProfile({
        ...baseProfile,
        studentId,
        weeklyProgram: result.updated
      });
      return result;
    },
    [studentId, saveCoachingProfile, activeStudentCoachingProfile]
  );

  const addManyToWeeklyPlan = useCallback(
    async (entries = []) => {
      if (!Array.isArray(entries) || entries.length === 0) {
        return { addedCount: 0, skippedCount: 0 };
      }
      if (!studentId || !saveCoachingProfile) {
        return { addedCount: 0, skippedCount: entries.length, error: 'Profil bulunamadı' };
      }
      const baseProfile = activeStudentCoachingProfile || {
        studentId,
        weeklyProgram: [],
        topicPool: []
      };
      const result = appendCoachTasksToWeeklyProgram({
        weeklyProgram: baseProfile.weeklyProgram,
        entries
      });
      if (result.addedCount === 0) return result;
      await saveCoachingProfile({
        ...baseProfile,
        studentId,
        weeklyProgram: result.updated
      });
      return result;
    },
    [studentId, saveCoachingProfile, activeStudentCoachingProfile]
  );

  return {
    studentId,
    activeRoadmap,
    isAssignedRoadmap,
    activeGrade,
    plan,
    schoolTrack,
    bookTrack,
    readingTrack,
    coachQueue,
    readingTask,
    thresholdPct,
    roadmapSource,
    transferredKeys,
    addToWeeklyPlan,
    addManyToWeeklyPlan,
    markTopicStudied,
    markTopicRemediated,
    markMebTopicStudied,
    startReadingBook
  };
}
