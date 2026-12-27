import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';
import { dbGetStudyRoadmaps, dbSaveStudyRoadmaps, toUUID } from '../services/supabaseService';
import { safeSetItem } from '../utils/storageUtils';
import {
  STUDY_ROADMAPS_LOCAL_KEY,
  DERSLIG_5_ROADMAP_ID,
  normalizeRoadmap,
  createDerslig5Preset,
  createDerslig6Preset,
  buildSubjectsFromCurriculumGrade,
  ensureInitialRoadmapsList,
  getRoadmapsForStudent as filterRoadmapsForStudent
} from '../services/studyRoadmapService';

const RoadmapContext = createContext();

export function useRoadmaps() {
  const ctx = useContext(RoadmapContext);
  if (!ctx) {
    return {
      roadmaps: [],
      loading: false,
      refreshRoadmaps: async () => {},
      addRoadmap: async () => null,
      updateRoadmap: async () => {},
      deleteRoadmap: async () => {},
      assignRoadmapStudents: async () => {},
      toggleStudentRoadmapAssignment: async () => {},
      duplicateRoadmap: async () => null,
      resetOrAddDerslig5Template: async () => null,
      addDerslig6Template: async () => null,
      createRoadmapFromCurriculum: async () => null,
      getRoadmapsForStudent: () => []
    };
  }
  return ctx;
}

function loadLocalRoadmaps() {
  try {
    const raw = localStorage.getItem(STUDY_ROADMAPS_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return ensureInitialRoadmapsList(parsed);
    }
  } catch {}
  return ensureInitialRoadmapsList(null);
}

export function RoadmapProvider({ children }) {
  const [roadmaps, setRoadmaps] = useState(loadLocalRoadmaps);
  const [loading, setLoading] = useState(false);

  const persistRoadmaps = useCallback(async (nextList) => {
    const normalized = (nextList || []).map(normalizeRoadmap);
    setRoadmaps(normalized);
    safeSetItem(STUDY_ROADMAPS_LOCAL_KEY, JSON.stringify(normalized));
    if (isSupabaseConfigured()) {
      await dbSaveStudyRoadmaps(normalized);
    }
    return normalized;
  }, []);

  const refreshRoadmaps = useCallback(async () => {
    if (!isSupabaseConfigured()) return;
    setLoading(true);
    try {
      const remote = await dbGetStudyRoadmaps();
      if (Array.isArray(remote) && remote.length > 0) {
        const cleaned = ensureInitialRoadmapsList(remote);
        const remoteD5 = remote.find((r) => r?.id === DERSLIG_5_ROADMAP_ID);
        const cleanedD5 = cleaned.find((r) => r?.id === DERSLIG_5_ROADMAP_ID);
        const wasSchemaUpgraded =
          cleanedD5 && (!remoteD5 || (Number(remoteD5.schemaVersion) || 1) < (Number(cleanedD5.schemaVersion) || 1));
        setRoadmaps(cleaned);
        safeSetItem(STUDY_ROADMAPS_LOCAL_KEY, JSON.stringify(cleaned));
        if (wasSchemaUpgraded) {
          await dbSaveStudyRoadmaps(cleaned);
        }
      } else {
        const localSeed = loadLocalRoadmaps();
        await dbSaveStudyRoadmaps(localSeed);
      }
    } catch (err) {
      console.warn('refreshRoadmaps info:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshRoadmaps();
  }, [refreshRoadmaps]);

  const addRoadmap = useCallback(
    async (input = {}) => {
      const created = normalizeRoadmap({
        ...input,
        id: input.id || `rm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        assignedStudentIds: Array.isArray(input.assignedStudentIds) ? input.assignedStudentIds : [],
        isSystemTemplate: Boolean(input.isSystemTemplate),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      await persistRoadmaps([...roadmaps, created]);
      return created;
    },
    [roadmaps, persistRoadmaps]
  );

  const updateRoadmap = useCallback(
    async (roadmapId, updates = {}) => {
      const next = roadmaps.map((rm) =>
        String(rm.id) === String(roadmapId)
          ? normalizeRoadmap({
              ...rm,
              ...updates,
              isCustomized: updates.subjects !== undefined ? true : Boolean(updates.isCustomized ?? rm.isCustomized),
              updatedAt: new Date().toISOString()
            })
          : rm
      );
      await persistRoadmaps(next);
    },
    [roadmaps, persistRoadmaps]
  );

  const deleteRoadmap = useCallback(
    async (roadmapId) => {
      const next = roadmaps.filter((rm) => String(rm.id) !== String(roadmapId));
      await persistRoadmaps(next);
    },
    [roadmaps, persistRoadmaps]
  );

  const assignRoadmapStudents = useCallback(
    async (roadmapId, studentIds = []) => {
      const cleanedIds = Array.from(
        new Set((studentIds || []).map((id) => String(id || '').trim()).filter(Boolean))
      );
      const next = roadmaps.map((rm) =>
        String(rm.id) === String(roadmapId)
          ? {
              ...rm,
              assignedStudentIds: cleanedIds,
              updatedAt: new Date().toISOString()
            }
          : rm
      );
      await persistRoadmaps(next);
    },
    [roadmaps, persistRoadmaps]
  );

  const toggleStudentRoadmapAssignment = useCallback(
    async (roadmapId, studentId, assignBool) => {
      const target = roadmaps.find((r) => String(r.id) === String(roadmapId));
      if (!target || !studentId) return;
      const sid = String(studentId).trim();
      const sUuid = toUUID(sid);
      const existing = target.assignedStudentIds || [];
      const isCurrentlyAssigned = existing.some((x) => x === sid || (sUuid && (x === sUuid || toUUID(x) === sUuid)));
      const shouldAssign = assignBool !== undefined ? assignBool : !isCurrentlyAssigned;

      let nextIds;
      if (shouldAssign) {
        nextIds = isCurrentlyAssigned ? existing : [...existing, sid];
      } else {
        nextIds = existing.filter((x) => x !== sid && (!sUuid || (x !== sUuid && toUUID(x) !== sUuid)));
      }
      await assignRoadmapStudents(roadmapId, nextIds);
    },
    [roadmaps, assignRoadmapStudents]
  );

  const duplicateRoadmap = useCallback(
    async (roadmapId) => {
      const source = roadmaps.find((rm) => String(rm.id) === String(roadmapId));
      if (!source) return null;
      const copyId = `rm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const cloned = normalizeRoadmap({
        ...JSON.parse(JSON.stringify(source)),
        id: copyId,
        title: `${source.title} (Kopya)`,
        sourcePreset: 'custom',
        isSystemTemplate: false,
        isCustomized: true,
        assignedStudentIds: []
      });
      await persistRoadmaps([...roadmaps, cloned]);
      return cloned;
    },
    [roadmaps, persistRoadmaps]
  );

  const resetOrAddDerslig5Template = useCallback(async () => {
    const existing = roadmaps.find((rm) => rm.id === DERSLIG_5_ROADMAP_ID);
    const fresh = createDerslig5Preset(existing?.assignedStudentIds || []);
    if (existing) {
      const next = roadmaps.map((rm) => (rm.id === DERSLIG_5_ROADMAP_ID ? fresh : rm));
      await persistRoadmaps(next);
    } else {
      await persistRoadmaps([fresh, ...roadmaps]);
    }
    return fresh;
  }, [roadmaps, persistRoadmaps]);

  const addDerslig6Template = useCallback(
    async (curData) => {
      const existing = roadmaps.find((rm) => rm.id === 'rm_derslig_6');
      const fresh = createDerslig6Preset(curData, existing?.assignedStudentIds || []);
      if (existing) {
        const next = roadmaps.map((rm) => (rm.id === 'rm_derslig_6' ? fresh : rm));
        await persistRoadmaps(next);
      } else {
        await persistRoadmaps([...roadmaps, fresh]);
      }
      return fresh;
    },
    [roadmaps, persistRoadmaps]
  );

  const createRoadmapFromCurriculum = useCallback(
    async (gradeObj, curData, { title, publisher } = {}) => {
      if (!gradeObj?.id) return null;
      const newId = `rm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const subjects = buildSubjectsFromCurriculumGrade(gradeObj.id, curData);
      return addRoadmap({
        id: newId,
        title: title || `${gradeObj.name} Konu Yol Haritası`,
        publisher: publisher || 'Kurum Müfredatı',
        description: `${gradeObj.name} veritabanı müfredatından oluşturulan çalışma yol haritası.`,
        grade: gradeObj.name,
        sourcePreset: 'curriculum_db',
        assignedStudentIds: [],
        subjects
      });
    },
    [addRoadmap]
  );

  const getRoadmapsForStudent = useCallback(
    (studentOrId) => filterRoadmapsForStudent(roadmaps, studentOrId),
    [roadmaps]
  );

  const value = useMemo(
    () => ({
      roadmaps,
      loading,
      refreshRoadmaps,
      addRoadmap,
      updateRoadmap,
      deleteRoadmap,
      assignRoadmapStudents,
      toggleStudentRoadmapAssignment,
      duplicateRoadmap,
      resetOrAddDerslig5Template,
      addDerslig6Template,
      createRoadmapFromCurriculum,
      getRoadmapsForStudent
    }),
    [
      roadmaps,
      loading,
      refreshRoadmaps,
      addRoadmap,
      updateRoadmap,
      deleteRoadmap,
      assignRoadmapStudents,
      toggleStudentRoadmapAssignment,
      duplicateRoadmap,
      resetOrAddDerslig5Template,
      addDerslig6Template,
      createRoadmapFromCurriculum,
      getRoadmapsForStudent
    ]
  );

  return <RoadmapContext.Provider value={value}>{children}</RoadmapContext.Provider>;
}