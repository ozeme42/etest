import { DERSLIG_5_SUBJECTS } from '../data/derslig5Curriculum';
import { buildGrade6SubjectsFromDb } from '../data/derslig6Curriculum';
import { toUUID } from './supabaseService';
import { canonicalSubjectKey, normalizeTr } from '../utils/dersligPoolHelpers';

export const STUDY_ROADMAPS_LOCAL_KEY = 'etest_study_roadmaps_v1';
export const DERSLIG_5_ROADMAP_ID = 'rm_derslig_5';
export const DERSLIG_6_ROADMAP_ID = 'rm_derslig_6';
export const DERSLIG_5_SCHEMA_VERSION = 4;

const SUBJECT_VISUALS = {
  turkce: { emoji: '📘', gradient: 'from-rose-500 to-pink-600', tone: 'rose' },
  matematik: { emoji: '📐', gradient: 'from-blue-500 to-indigo-600', tone: 'blue' },
  'fen-bilimleri': { emoji: '🧪', gradient: 'from-emerald-500 to-teal-600', tone: 'emerald' },
  'sosyal-bilgiler': { emoji: '🌍', gradient: 'from-amber-500 to-orange-600', tone: 'amber' },
  ingilizce: { emoji: '💬', gradient: 'from-violet-500 to-purple-600', tone: 'violet' },
  'din-kulturu': { emoji: '🕌', gradient: 'from-cyan-500 to-sky-600', tone: 'sky' }
};

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function slugifyRoadmapSegment(str = '', fallback = 'item') {
  const base = normalizeTr(str).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  return base || fallback;
}

export function getSubjectVisual(subjectNameOrId = '') {
  const canon = canonicalSubjectKey(subjectNameOrId);
  return (
    SUBJECT_VISUALS[canon] || {
      emoji: '📚',
      gradient: 'from-indigo-500 to-violet-600',
      tone: 'indigo'
    }
  );
}

export function normalizeSubjectsTree(rawSubjects = [], idPrefix = 'rm') {
  if (!Array.isArray(rawSubjects)) return [];
  return rawSubjects
    .filter((s) => s && (s.name || s.title))
    .map((s, sIdx) => {
      const sName = String(s.name || s.title || `Ders ${sIdx + 1}`).trim();
      const canon = canonicalSubjectKey(s.id || sName);
      const vis = getSubjectVisual(canon || sName);
      const subjId = String(s.id || canon || `${idPrefix}_s_${sIdx + 1}`);

      let rawThemes = Array.isArray(s.themes) ? s.themes : null;
      if (!rawThemes && Array.isArray(s.units)) {
        rawThemes = s.units.map((u, uIdx) => ({
          id: u.id || `${subjId}_t_${uIdx + 1}`,
          name: String(u.name || u.title || `${uIdx + 1}. Ünite`),
          units: [
            {
              id: u.id || `${subjId}_u_${uIdx + 1}`,
              name: String(u.name || u.title || `${uIdx + 1}. Ünite`),
              hours: Number(u.hours) || 10,
              url: u.url || '',
              topics: Array.isArray(u.topics) ? u.topics : []
            }
          ]
        }));
      }

      const themes = (rawThemes || [])
        .filter((t) => t && (t.name || t.title))
        .map((t, tIdx) => {
          const tName = String(t.name || t.title || `${tIdx + 1}. Tema`).trim();
          const themeId = String(t.id || `${subjId}_t_${tIdx + 1}`);
          const rawUnits =
            Array.isArray(t.units) && t.units.length > 0
              ? t.units
              : [
                  {
                    id: `${themeId}_u_1`,
                    name: tName,
                    hours: Number(t.hours) || 10,
                    url: t.url || '',
                    topics: Array.isArray(t.topics) ? t.topics : []
                  }
                ];

          const units = rawUnits
            .filter((u) => u && (u.name || u.title))
            .map((u, uIdx) => {
              const uName = String(u.name || u.title || `${uIdx + 1}. Bölüm`).trim();
              const unitId = String(u.id || `${themeId}_u_${uIdx + 1}`);
              const topics = (Array.isArray(u.topics) ? u.topics : [])
                .map((tp) => (typeof tp === 'string' ? tp.trim() : String(tp?.name || tp?.title || '').trim()))
                .filter(Boolean);
              return {
                id: unitId,
                name: uName,
                hours: Math.max(1, Number(u.hours) || 8),
                url: String(u.url || '').trim(),
                topics
              };
            });

          return {
            id: themeId,
            name: tName,
            units
          };
        });

      return {
        id: subjId,
        name: sName,
        emoji: s.emoji || vis.emoji,
        gradient: s.gradient || vis.gradient,
        tone: s.tone || vis.tone,
        url: String(s.url || '').trim(),
        themes
      };
    });
}

export function normalizeRoadmap(raw = {}) {
  const id = String(raw.id || `rm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const gradeStr = String(raw.grade || (raw.gradeNum ? `${raw.gradeNum}. Sınıf` : '5. Sınıf')).trim();
  const gradeMatch = gradeStr.match(/\d+/);
  const gradeNum = Number(raw.gradeNum) || (gradeMatch ? Number(gradeMatch[0]) : 5);
  const assignedStudentIds = Array.from(
    new Set((Array.isArray(raw.assignedStudentIds) ? raw.assignedStudentIds : []).map((x) => String(x || '').trim()).filter(Boolean))
  );

  return {
    id,
    title: String(raw.title || 'Konu Yol Haritası').trim(),
    publisher: String(raw.publisher || raw.source || 'Özel Yol Haritası').trim(),
    description: String(raw.description || '').trim(),
    grade: gradeStr,
    gradeNum,
    sourcePreset: raw.sourcePreset || 'custom',
    isSystemTemplate: Boolean(raw.isSystemTemplate),
    isCustomized: Boolean(raw.isCustomized),
    schemaVersion: Number(raw.schemaVersion) || 1,
    assignedStudentIds,
    subjects: normalizeSubjectsTree(raw.subjects || [], id),
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString()
  };
}

export function createDerslig5Preset(existingAssignedIds = []) {
  return normalizeRoadmap({
    id: DERSLIG_5_ROADMAP_ID,
    title: 'Derslig 5. Sınıf (MEB TYMM) Konu Yol Haritası',
    publisher: 'Derslig · MEB TYMM',
    description: '2025–2027 MEB Türkiye Yüzyılı Maarif Modeli 5. sınıf resmi 6 ders konu çalışma ve soru takip şablonu.',
    grade: '5. Sınıf',
    gradeNum: 5,
    sourcePreset: 'derslig5',
    isSystemTemplate: true,
    isCustomized: false,
    schemaVersion: DERSLIG_5_SCHEMA_VERSION,
    assignedStudentIds: existingAssignedIds,
    subjects: deepClone(DERSLIG_5_SUBJECTS)
  });
}

export function createDerslig6Preset(curData, existingAssignedIds = []) {
  return normalizeRoadmap({
    id: DERSLIG_6_ROADMAP_ID,
    title: 'Derslig 6. Sınıf Konu Yol Haritası',
    publisher: 'Derslig · Veritabanı Müfredatı',
    description: '6. sınıf ders, ünite ve konu çalışma takip şablonu.',
    grade: '6. Sınıf',
    gradeNum: 6,
    sourcePreset: 'derslig6',
    isSystemTemplate: true,
    isCustomized: false,
    schemaVersion: 1,
    assignedStudentIds: existingAssignedIds,
    subjects: deepClone(buildGrade6SubjectsFromDb(curData))
  });
}

export function buildSubjectsFromCurriculumGrade(gradeId, curData = {}) {
  const subjects = (curData.subjects || []).filter((s) => String(s.gradeId) === String(gradeId));
  return normalizeSubjectsTree(
    subjects.map((subj) => {
      const units = (curData.units || []).filter((u) => String(u.subjectId) === String(subj.id));
      return {
        id: canonicalSubjectKey(subj.name) || subj.id,
        name: subj.name,
        themes: units.map((unit) => {
          const topics = (curData.topics || [])
            .filter((tp) => String(tp.unitId) === String(unit.id))
            .map((tp) => tp.name);
          return {
            id: `th_${unit.id}`,
            name: unit.name,
            units: [
              {
                id: String(unit.id),
                name: unit.name,
                hours: 10,
                url: '',
                topics
              }
            ]
          };
        })
      };
    }),
    `db_${gradeId}`
  );
}

export function ensureInitialRoadmapsList(rawList) {
  if (!Array.isArray(rawList) || rawList.length === 0) {
    return [createDerslig5Preset([])];
  }
  const normalized = rawList.map(normalizeRoadmap);
  const d5Idx = normalized.findIndex((r) => r.id === DERSLIG_5_ROADMAP_ID);
  if (d5Idx >= 0) {
    const existing = normalized[d5Idx];
    if ((existing.schemaVersion || 1) < DERSLIG_5_SCHEMA_VERSION && (!existing.isCustomized || (existing.schemaVersion || 1) < 4)) {
      normalized[d5Idx] = createDerslig5Preset(existing.assignedStudentIds || []);
    }
  }
  return normalized;
}

export function isStudentAssignedToRoadmap(roadmap, studentOrId) {
  if (!roadmap || !Array.isArray(roadmap.assignedStudentIds) || roadmap.assignedStudentIds.length === 0) {
    return false;
  }
  const rawId = typeof studentOrId === 'object' ? studentOrId?.id || studentOrId?.userId || studentOrId?.studentId : studentOrId;
  if (!rawId) return false;
  const sid = String(rawId).trim();
  const sUuid = toUUID(sid);
  return roadmap.assignedStudentIds.some((assigned) => {
    const aStr = String(assigned || '').trim();
    if (!aStr) return false;
    return aStr === sid || (sUuid && (aStr === sUuid || toUUID(aStr) === sUuid));
  });
}

export function getRoadmapsForStudent(roadmaps = [], studentOrId) {
  if (!Array.isArray(roadmaps)) return [];
  return roadmaps.filter((rm) => isStudentAssignedToRoadmap(rm, studentOrId));
}

export function makeRoadmapTopicKey(roadmapId, unitId, topicIndex) {
  if (!roadmapId || roadmapId === DERSLIG_5_ROADMAP_ID || roadmapId === DERSLIG_6_ROADMAP_ID) {
    return `${unitId}__${topicIndex}`;
  }
  return `${roadmapId}::${unitId}__${topicIndex}`;
}

export function readRoadmapTopicStatus(statusMap = {}, roadmapId, unitId, topicIndex) {
  if (!statusMap || typeof statusMap !== 'object') return null;
  const primary = makeRoadmapTopicKey(roadmapId, unitId, topicIndex);
  if (statusMap[primary]) return statusMap[primary];
  const fallback = `${unitId}__${topicIndex}`;
  if (primary !== fallback && statusMap[fallback]) return statusMap[fallback];
  return null;
}

export function computeRoadmapStats(roadmap, statusMap = {}) {
  const subjects = roadmap?.subjects || [];
  let totalThemes = 0;
  let totalUnits = 0;
  let totalTopics = 0;
  let studiedCount = 0;
  let studyingCount = 0;

  subjects.forEach((subj) => {
    (subj.themes || []).forEach((theme) => {
      totalThemes += 1;
      (theme.units || []).forEach((unit) => {
        totalUnits += 1;
        (unit.topics || []).forEach((_, idx) => {
          totalTopics += 1;
          const st = readRoadmapTopicStatus(statusMap, roadmap.id, unit.id, idx);
          if (st === 'studied') studiedCount += 1;
          else if (st === 'studying') studyingCount += 1;
        });
      });
    });
  });

  const pct = totalTopics > 0 ? Math.round((studiedCount / totalTopics) * 100) : 0;
  return {
    totalSubjects: subjects.length,
    totalThemes,
    totalUnits,
    totalTopics,
    studiedCount,
    studyingCount,
    pct
  };
}

export function parseOutlineOrJsonToSubjects(rawText = '', idPrefix = 'custom') {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return [];

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const parsed = JSON.parse(trimmed);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    if (arr[0]?.subjects && Array.isArray(arr[0].subjects)) {
      return normalizeSubjectsTree(arr[0].subjects, idPrefix);
    }
    return normalizeSubjectsTree(arr, idPrefix);
  }

  const subjects = [];
  let curSubj = null;
  let curUnit = null;
  const lines = trimmed.split(/\r?\n/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('## ')) {
      if (!curSubj) {
        curSubj = { id: `${idPrefix}_s_${subjects.length + 1}`, name: 'Genel Ders', themes: [] };
        subjects.push(curSubj);
      }
      const uName = line.slice(3).trim();
      curUnit = {
        id: `${curSubj.id}_u_${curSubj.themes.length + 1}`,
        name: uName,
        hours: 8,
        url: '',
        topics: []
      };
      curSubj.themes.push({
        id: `${curSubj.id}_t_${curSubj.themes.length + 1}`,
        name: uName,
        units: [curUnit]
      });
    } else if (line.startsWith('# ')) {
      const sName = line.slice(2).trim();
      curSubj = {
        id: `${idPrefix}_${slugifyRoadmapSegment(sName, `s${subjects.length + 1}`)}`,
        name: sName,
        themes: []
      };
      subjects.push(curSubj);
      curUnit = null;
    } else {
      const topicTitle = line.replace(/^[-*•]\s*/, '').trim();
      if (!topicTitle) continue;
      if (!curSubj) {
        curSubj = { id: `${idPrefix}_s_${subjects.length + 1}`, name: 'Genel Ders', themes: [] };
        subjects.push(curSubj);
      }
      if (!curUnit) {
        curUnit = {
          id: `${curSubj.id}_u_1`,
          name: '1. Ünite',
          hours: 8,
          url: '',
          topics: []
        };
        curSubj.themes.push({
          id: `${curSubj.id}_t_1`,
          name: '1. Ünite',
          units: [curUnit]
        });
      }
      curUnit.topics.push(topicTitle);
    }
  }

  return normalizeSubjectsTree(subjects, idPrefix);
}