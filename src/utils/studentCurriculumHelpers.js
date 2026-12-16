import { DERSLIG_5_SUBJECTS } from '../data/derslig5Curriculum';
import { buildGrade6SubjectsFromDb } from '../data/derslig6Curriculum';
import { canonicalSubjectKey } from './dersligPoolHelpers';

export const SUBJECT_PALETTE = [
  '#3b82f6',
  '#10b981',
  '#8b5cf6',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#f43f5e',
  '#6366f1'
];

export function resolveStudentGradeInfo(student, curGrades = []) {
  const gradesList = Array.isArray(curGrades) ? curGrades : [];
  if (!student) {
    const g5 = gradesList.find((g) => /(?:^|\D)5(?:\D|$)/.test(String(g?.name || g?.grade || '')));
    return { gradeObj: g5 || null, gradeNum: 5, gradeLabel: g5?.name || '5. Sınıf' };
  }
  const byId = gradesList.find(
    (g) => String(g.id) === String(student.gradeId || student.classId || '')
  );
  const rawText = `${student.grade || ''} ${student.className || ''} ${byId?.name || ''}`.trim();
  const numMatch = rawText.match(/\b(1[0-2]|[1-9])\b/);
  const byNumGrade =
    !byId && numMatch
      ? gradesList.find((g) =>
          new RegExp(`(?:^|\\D)${numMatch[1]}(?:\\D|$)`).test(String(g?.name || g?.grade || ''))
        )
      : null;
  const gradeObj = byId || byNumGrade || null;
  const gradeNum = numMatch ? Number(numMatch[1]) : 5;
  const gradeLabel = gradeObj?.name || `${gradeNum}. Sınıf`;
  return { gradeObj, gradeNum, gradeLabel };
}

export function buildGradeCurriculumTree(gradeInfo, curData = {}, topicPool = []) {
  const subjectMap = new Map();

  const ensureSubject = (name) => {
    const cleanName = String(name || '').trim();
    if (!cleanName) return null;
    const key = canonicalSubjectKey(cleanName) || cleanName.toLowerCase();
    if (!subjectMap.has(key)) {
      subjectMap.set(key, { name: cleanName, canonKey: key, units: [], unitMap: new Map() });
    }
    return subjectMap.get(key);
  };

  const addUnitTopic = (subjEntry, unitName, topicName) => {
    if (!subjEntry) return;
    const cleanTopic = String(topicName || '').trim();
    if (!cleanTopic) return;
    const cleanUnit = String(unitName || '').trim() || 'Genel Konular';
    const uKey = cleanUnit.toLowerCase();
    if (!subjEntry.unitMap.has(uKey)) {
      const unitObj = { name: cleanUnit, topics: [], topicSet: new Set() };
      subjEntry.unitMap.set(uKey, unitObj);
      subjEntry.units.push(unitObj);
    }
    const unitObj = subjEntry.unitMap.get(uKey);
    if (!unitObj.topicSet.has(cleanTopic)) {
      unitObj.topicSet.add(cleanTopic);
      unitObj.topics.push(cleanTopic);
    }
  };

  const targetGradeId = gradeInfo?.gradeObj?.id;
  if (targetGradeId) {
    const dbSubjects = (curData?.subjects || []).filter((s) => String(s.gradeId) === String(targetGradeId));
    dbSubjects.forEach((subj) => {
      const entry = ensureSubject(subj.name);
      const dbUnits = (curData?.units || []).filter((u) => String(u.subjectId) === String(subj.id));
      dbUnits.forEach((u) => {
        const dbTopics = (curData?.topics || []).filter((t) => String(t.unitId) === String(u.id));
        if (dbTopics.length > 0) {
          dbTopics.forEach((t) => addUnitTopic(entry, u.name, t.name));
        } else if (u.name) {
          addUnitTopic(entry, u.name, u.name);
        }
      });
    });
  }

  const presetSubjects =
    gradeInfo?.gradeNum === 5
      ? DERSLIG_5_SUBJECTS
      : gradeInfo?.gradeNum === 6
        ? buildGrade6SubjectsFromDb(curData)
        : [];

  presetSubjects.forEach((subj) => {
    const entry = ensureSubject(subj.name);
    (subj.themes || []).forEach((theme) => {
      (theme.units || []).forEach((unit) => {
        const unitTitle =
          unit.name && theme.name && !unit.name.includes(theme.name)
            ? `${theme.name} · ${unit.name}`
            : unit.name || theme.name || 'Genel';
        (unit.topics || []).forEach((tName) => {
          const cleanT = typeof tName === 'string' ? tName : tName?.name || tName?.title || '';
          addUnitTopic(entry, unitTitle, cleanT);
        });
      });
    });
  });

  (topicPool || []).forEach((poolSubj) => {
    const entry = ensureSubject(poolSubj?.name);
    (poolSubj?.topics || []).forEach((tp) => {
      const tName = typeof tp === 'string' ? tp : tp?.name || tp?.title || '';
      const uName = typeof tp === 'object' ? tp.unitName || tp.unit || 'Konu Havuzu' : 'Konu Havuzu';
      addUnitTopic(entry, uName, tName);
    });
  });

  return Array.from(subjectMap.values());
}

export function treeToTopicPool(treeSubjects = [], existingPool = []) {
  const existingStatusMap = new Map();
  (existingPool || []).forEach((ps) => {
    const sKey = (canonicalSubjectKey(ps?.name) || String(ps?.name || '').toLowerCase());
    (ps?.topics || []).forEach((tp) => {
      const tName = typeof tp === 'string' ? tp : tp?.name || '';
      if (tName) {
        existingStatusMap.set(`${sKey}::${tName.toLowerCase()}`, tp?.status || 'Devam Ediyor');
      }
    });
  });

  return treeSubjects.map((subj, idx) => {
    const sKey = subj.canonKey || canonicalSubjectKey(subj.name) || subj.name.toLowerCase();
    const topics = [];
    (subj.units || []).forEach((u) => {
      (u.topics || []).forEach((tName, tIdx) => {
        const prevStatus = existingStatusMap.get(`${sKey}::${String(tName).toLowerCase()}`);
        topics.push({
          id: `tp_${sKey.replace(/[^a-z0-9]/g, '')}_${topics.length + 1}_${tIdx}`,
          name: tName,
          unitName: u.name,
          status: prevStatus || 'Devam Ediyor'
        });
      });
    });
    return {
      id: `pool_${idx}_${sKey.replace(/[^a-z0-9]/g, '')}`,
      name: subj.name,
      color: SUBJECT_PALETTE[idx % SUBJECT_PALETTE.length],
      topics
    };
  });
}