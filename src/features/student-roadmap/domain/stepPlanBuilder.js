import { DERSLIG_5_SUBJECTS } from '../../../data/derslig5Curriculum';
import { normalizeWeeklyProgram } from '../../../utils/programHelpers';
import { dayKeyFromYMD, enumerateDatesYMD } from '../../../utils/dersligPoolHelpers';

export const CADENCE_OPTIONS = [
  { id: 'daily', label: 'Her Gün (1 günde 1)', desc: 'Arka arkaya her güne 1 adım' },
  { id: 'every_2', label: '2 Günde 1', desc: 'Gün aşırı sakin tempo' },
  { id: 'every_3', label: '3 Günde 1', desc: 'Haftada ~2–3 adım temposu' },
  { id: 'weekdays', label: 'Hafta İçi (Pzt–Cum)', desc: 'Yalnızca okul günleri' },
  { id: 'mwf', label: 'Pzt · Çrş · Cum', desc: 'Haftada 3 gün düzenli çalışma' },
  { id: 'weekends', label: 'Hafta Sonu (Cts–Paz)', desc: 'Cumartesi & Pazar günleri' },
  { id: 'spread_range', label: 'Tarih Aralığına Eşit Yay', desc: 'Başlangıç ve bitiş arasına otomatik dağıt' }
];

export const SUBJECT_SUGGESTIONS = [
  'Türkçe',
  'Matematik',
  'Fen Bilimleri',
  'Sosyal Bilgiler',
  'İngilizce',
  'Din Kültürü ve Ahlak Bilgisi',
  'Genel'
];

export function toLocalYMD(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysYMD(ymd, deltaDays = 0) {
  const [y, m, d] = String(ymd || toLocalYMD()).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays, 12, 0, 0);
  return toLocalYMD(dt);
}

function makeUid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Generates an array of YYYY-MM-DD dates of length `count` using the chosen cadence.
 */
export function generateCadenceDates({ startYMD, endYMD, count = 1, cadence = 'daily' }) {
  const safeCount = Math.max(0, Number(count) || 0);
  if (safeCount === 0) return [];
  const start = startYMD || toLocalYMD();

  if (cadence === 'spread_range' && endYMD && endYMD >= start) {
    const span = enumerateDatesYMD(start, endYMD);
    const out = [];
    for (let i = 0; i < safeCount; i++) {
      const idx = Math.min(span.length - 1, Math.floor((i * span.length) / safeCount));
      out.push(span[idx]);
    }
    return out;
  }

  const out = [];
  let cursorOffset = 0;
  let safety = 0;

  while (out.length < safeCount && safety < 730) {
    safety += 1;
    const candidateYMD = addDaysYMD(start, cursorOffset);
    const [yy, mm, dd] = candidateYMD.split('-').map(Number);
    const dow = new Date(yy, mm - 1, dd, 12, 0, 0).getDay(); // 0=Paz, 1=Pzt..6=Cts

    let include = true;
    if (cadence === 'weekdays') include = dow >= 1 && dow <= 5;
    else if (cadence === 'weekends') include = dow === 0 || dow === 6;
    else if (cadence === 'mwf') include = dow === 1 || dow === 3 || dow === 5;

    if (include) {
      out.push(candidateYMD);
      if (cadence === 'every_2') cursorOffset += 2;
      else if (cadence === 'every_3') cursorOffset += 3;
      else cursorOffset += 1;
    } else {
      cursorOffset += 1;
    }
  }

  return out;
}

/**
 * Builds preset Step-Chain Plan payloads cleanly for students & teachers.
 */
export function buildPresetStepPlanPayload(presetId = 'meb5_all') {
  const convertSubjectFromDerslig = (subj) =>
    (subj.themes || []).flatMap((th) =>
      (th.units || []).map((u) => {
        const unitTitle = (th.units || []).length > 1 ? `${th.name} · ${u.name}` : th.name;
        return {
          id: makeUid('u'),
          subject: subj.name,
          name: unitTitle,
          resourceUrl: u.url || '',
          topics: (u.topics || []).map((tp, idx) => ({
            id: makeUid('t'),
            name: tp,
            day: String(idx + 1),
            targetQuestions: 20,
            resourceUrl: u.url || ''
          }))
        };
      })
    );

  if (presetId === 'meb5_all') {
    const subjects = DERSLIG_5_SUBJECTS.flatMap(convertSubjectFromDerslig);
    return {
      title: '5. Sınıf MEB TYMM Kişisel Adım Planım',
      description: '5. sınıf güncel MEB Türkiye Yüzyılı Maarif Modeli tüm dersler konu adımları.',
      category: '5. Sınıf · Kişisel Plan',
      definedSubjects: DERSLIG_5_SUBJECTS.map((s) => s.name),
      subjects
    };
  }

  if (presetId === 'meb5_math') {
    const mathSubj = DERSLIG_5_SUBJECTS.find((s) => s.id === 'matematik');
    return {
      title: '5. Sınıf Matematik Konu & Soru Kampı',
      description: '5. sınıf güncel MEB Matematik tüm temaları için adım adım kamp programı.',
      category: 'Matematik Kampı',
      definedSubjects: ['Matematik'],
      subjects: mathSubj ? convertSubjectFromDerslig(mathSubj) : []
    };
  }

  if (presetId === 'meb5_fen') {
    const fenSubj = DERSLIG_5_SUBJECTS.find((s) => s.id === 'fen-bilimleri');
    return {
      title: '5. Sınıf Fen Bilimleri Konu & Soru Kampı',
      description: '5. sınıf güncel MEB Fen Bilimleri 7 ünitelik adım adım çalışma planı.',
      category: 'Fen Kampı',
      definedSubjects: ['Fen Bilimleri'],
      subjects: fenSubj ? convertSubjectFromDerslig(fenSubj) : []
    };
  }

  if (presetId === 'lgs8_math') {
    return {
      title: '8. Sınıf LGS Matematik Kamp Planı',
      description: 'LGS Matematik tüm üniteler için adım zinciri çalışma planı.',
      category: 'LGS / 8. Sınıf',
      definedSubjects: ['Matematik'],
      subjects: [
        {
          id: makeUid('u'),
          subject: 'Matematik',
          name: '1. Ünite: Çarpanlar ve Katlar & Üslü İfadeler',
          topics: [
            { id: makeUid('t'), name: 'Çarpanlar ve Asal Çarpanlara Ayırma', day: '1', targetQuestions: 25 },
            { id: makeUid('t'), name: 'EBOB ve EKOK Problemleri', day: '2', targetQuestions: 25 },
            { id: makeUid('t'), name: 'Üslü İfadeler ve Özellikleri', day: '3', targetQuestions: 25 },
            { id: makeUid('t'), name: 'Bilimsel Gösterim ve Çözümleme', day: '4', targetQuestions: 20 }
          ]
        },
        {
          id: makeUid('u'),
          subject: 'Matematik',
          name: '2. Ünite: Kareköklü İfadeler & Veri Analizi',
          topics: [
            { id: makeUid('t'), name: 'Tam Kare Sayılar ve Karekök Alma', day: '5', targetQuestions: 25 },
            { id: makeUid('t'), name: 'Kareköklü İfadelerde Dört İşlem', day: '6', targetQuestions: 25 },
            { id: makeUid('t'), name: 'Sütun, Çizgi ve Daire Grafiği Yorumlama', day: '7', targetQuestions: 20 }
          ]
        },
        {
          id: makeUid('u'),
          subject: 'Matematik',
          name: '3. Ünite: Olasılık, Cebirsel İfadeler & Denklemler',
          topics: [
            { id: makeUid('t'), name: 'Basit Olayların Olma Olasılığı', day: '8', targetQuestions: 20 },
            { id: makeUid('t'), name: 'Cebirsel İfadeler ve Özdeşlikler', day: '9', targetQuestions: 25 },
            { id: makeUid('t'), name: 'Doğrusal Denklemler ve Eğim', day: '10', targetQuestions: 25 }
          ]
        }
      ]
    };
  }

  return {
    title: 'Kişisel Adım Planım',
    description: 'Kendi belirlediğim konu ve soru hedefleriyle günlük adım takip planı.',
    category: 'Kişisel Plan',
    definedSubjects: ['Matematik'],
    subjects: []
  };
}

export const STEP_PLAN_PRESETS = [
  {
    id: 'meb5_all',
    title: '5. Sınıf MEB TYMM Tam Plan',
    badge: '6 Ders · Hazır',
    desc: 'Türkçe, Matematik, Fen, Sosyal, İngilizce ve Din Kültürü güncel adımları'
  },
  {
    id: 'meb5_math',
    title: '5. Sınıf Matematik Kampı',
    badge: 'Matematik · Hazır',
    desc: '7 temalık güncel Matematik konu adımları'
  },
  {
    id: 'meb5_fen',
    title: '5. Sınıf Fen Bilimleri Kampı',
    badge: 'Fen · Hazır',
    desc: '7 ünitelik güncel Fen Bilimleri adımları'
  },
  {
    id: 'lgs8_math',
    title: '8. Sınıf LGS Matematik Kampı',
    badge: 'LGS · Hazır',
    desc: '10 adımlık temel LGS Matematik tekrar kampı'
  }
];

/**
 * Parses free-form text or hierarchical outline into plan units & topics:
 * Supports:
 * - `# Ders Adı` or `Ders: Matematik`
 * - `## Ünite Adı` or `1. Ünite: Doğal Sayılar`
 * - `Ders > Ünite > Konu` or `Ünite > Konu`
 * - `- Konu Adı | 25 soru` or `1. Gün: Konu Adı` or plain lines
 */
export function parseQuickStepsInput(
  rawText = '',
  { defaultSubject = 'Matematik', defaultUnitName = '1. Ünite', defaultGoalQuestions = 20 } = {}
) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const units = [];
  let curSubject = defaultSubject || 'Genel';
  let curUnit = null;

  const ensureUnit = (subjName, unitName) => {
    const sClean = String(subjName || curSubject || 'Genel').trim();
    const uClean = String(unitName || defaultUnitName || '1. Ünite').trim();
    let existing = units.find(
      (u) => u.subject.toLowerCase() === sClean.toLowerCase() && u.name.toLowerCase() === uClean.toLowerCase()
    );
    if (!existing) {
      existing = {
        id: makeUid('u'),
        subject: sClean,
        name: uClean,
        topics: []
      };
      units.push(existing);
    }
    return existing;
  };

  const parseTopicAttributes = (rawTopicStr) => {
    let title = String(rawTopicStr || '')
      .replace(/^[-*•]\s*/, '')
      .replace(/^\d+[.)]\s*/, '')
      .trim();
    let targetQuestions = Number(defaultGoalQuestions) || 20;
    let day = '';

    // Extract `| 25 soru` or `| 30`
    if (title.includes('|')) {
      const parts = title.split('|').map((p) => p.trim());
      title = parts[0];
      const metaPart = parts.slice(1).join(' ');
      const qMatch = metaPart.match(/(\d+)\s*(?:soru|s)?/i);
      if (qMatch) targetQuestions = Math.max(1, Number(qMatch[1]));
    }

    const dayMatch = title.match(/^(?:(\d+)\.\s*gün|gün\s*(\d+))\s*[:\-–]\s*(.+)$/i);
    if (dayMatch) {
      day = dayMatch[1] || dayMatch[2] || '';
      title = dayMatch[3].trim();
    }

    return { title, targetQuestions, day };
  };

  for (const line of lines) {
    // Subject headers: "# Matematik" or "Ders: Matematik"
    if (/^#\s+/.test(line) || /^ders\s*[:=]/i.test(line)) {
      const sName = line.replace(/^(#+\s+|ders\s*[:=]\s*)/i, '').trim();
      if (sName) {
        curSubject = sName;
        curUnit = null;
      }
      continue;
    }

    // Unit headers: "## 1. Ünite" or "1. Ünite: ..." or "Ünite 2:"
    if (/^##\s+/.test(line) || (/^(?:\d+\.\s*(?:ünite|tema)|ünite\s*\d+)/i.test(line) && !line.includes('>'))) {
      const uName = line.replace(/^##\s+/, '').replace(/:$/, '').trim();
      if (uName) {
        curUnit = ensureUnit(curSubject, uName);
      }
      continue;
    }

    // Hierarchy with ">"
    if (line.includes('>')) {
      const parts = line.split('>').map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 3) {
        const targetU = ensureUnit(parts[0], parts[1]);
        const parsed = parseTopicAttributes(parts.slice(2).join(' > '));
        if (parsed.title) {
          targetU.topics.push({
            id: makeUid('t'),
            name: parsed.title,
            targetQuestions: parsed.targetQuestions,
            day: parsed.day || String(targetU.topics.length + 1)
          });
        }
        continue;
      }
      if (parts.length === 2) {
        const targetU = ensureUnit(curSubject, parts[0]);
        const parsed = parseTopicAttributes(parts[1]);
        if (parsed.title) {
          targetU.topics.push({
            id: makeUid('t'),
            name: parsed.title,
            targetQuestions: parsed.targetQuestions,
            day: parsed.day || String(targetU.topics.length + 1)
          });
        }
        continue;
      }
    }

    // Plain topic line
    if (!curUnit) {
      curUnit = ensureUnit(curSubject, defaultUnitName);
    }
    const parsed = parseTopicAttributes(line);
    if (parsed.title) {
      curUnit.topics.push({
        id: makeUid('t'),
        name: parsed.title,
        targetQuestions: parsed.targetQuestions,
        day: parsed.day || String(curUnit.topics.length + 1)
      });
    }
  }

  return units.filter((u) => u.topics.length > 0);
}

/**
 * Distributes dueDate values cleanly across matching topics inside `subjects` array.
 */
export function applyScheduleDatesToSubjects(
  subjects = [],
  {
    cadence = 'daily',
    startYMD,
    endYMD,
    scopeUnitId = 'all',
    scopeSubjectName = 'all',
    onlyUndated = false,
    onlyPending = true,
    completedSet = new Set()
  } = {}
) {
  const targets = [];
  (subjects || []).forEach((u, uIdx) => {
    if (scopeUnitId !== 'all' && String(u.id) !== String(scopeUnitId)) return;
    if (scopeSubjectName !== 'all' && String(u.subject || '').toLowerCase() !== String(scopeSubjectName).toLowerCase()) return;
    (u.topics || []).forEach((tp, tIdx) => {
      if (onlyPending && completedSet.has(tp.id)) return;
      if (onlyUndated && tp.dueDate) return;
      targets.push({ uIdx, tIdx });
    });
  });

  if (targets.length === 0) return { subjects, scheduledCount: 0, lastDateYMD: startYMD };

  const dates = generateCadenceDates({ startYMD, endYMD, count: targets.length, cadence });
  const targetMap = new Map();
  targets.forEach((pair, idx) => {
    targetMap.set(`${pair.uIdx}__${pair.tIdx}`, dates[idx]);
  });

  const nextSubjects = (subjects || []).map((u, uIdx) => ({
    ...u,
    topics: (u.topics || []).map((tp, tIdx) => {
      const assignedDate = targetMap.get(`${uIdx}__${tIdx}`);
      if (!assignedDate) return tp;
      return { ...tp, dueDate: assignedDate };
    })
  }));

  return {
    subjects: nextSubjects,
    scheduledCount: targets.length,
    lastDateYMD: dates[dates.length - 1] || startYMD
  };
}

/**
 * Merges selected step-chain topics into `coachingProfile.weeklyProgram` so they appear
 * inside student's Çalışma Planım (`/my-program`) without duplicating identical topic/date tasks.
 */
export function pushStepsToWeeklyProgram({
  plan,
  steps = [],
  existingWeeklyProgram,
  useStepDates = true,
  fallbackStartYMD,
  cadence = 'daily',
  defaultGoalQuestions = 20
}) {
  const baseWeekly = normalizeWeeklyProgram(existingWeeklyProgram);
  const start = fallbackStartYMD || toLocalYMD();
  const autoDates = generateCadenceDates({ startYMD: start, count: steps.length, cadence });

  const existingKeys = new Set();
  baseWeekly.forEach((dObj) => {
    (dObj.items || []).forEach((it) => {
      if (it?.stepTopicId && it?.singleDate) {
        existingKeys.add(`${it.stepTopicId}__${it.singleDate}`);
      }
    });
  });

  const additionsByDayKey = new Map();
  let addedCount = 0;

  steps.forEach((step, idx) => {
    const assignedYMD = (useStepDates && step.dueDate) ? step.dueDate : (autoDates[idx] || start);
    const dedupKey = `${step.id}__${assignedYMD}`;
    if (existingKeys.has(dedupKey)) return;
    existingKeys.add(dedupKey);

    const dayKey = dayKeyFromYMD(assignedYMD);
    const qGoal = Number(step.targetQuestions) || Number(defaultGoalQuestions) || 20;

    const newItem = {
      id: `sp_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      taskType: 'soru',
      subject: step.subjectName || step.subject || 'Genel',
      topic: step.name,
      unitTopic: step.unitName || '',
      title: `Adım Planı: ${step.name}`,
      goalQuestions: qGoal,
      goalText: `${qGoal} Soru · Adım Planım`,
      note: `${plan?.title || 'Adım Planım'}${step.unitName ? ` (${step.unitName})` : ''}`,
      stepPlanId: plan?.id || null,
      stepTopicId: step.id,
      repeatType: 'none',
      isRecurring: false,
      singleDate: assignedYMD,
      scheduledDate: assignedYMD,
      date: assignedYMD,
      targetDate: assignedYMD,
      specificDate: assignedYMD,
      done: false
    };

    if (!additionsByDayKey.has(dayKey)) additionsByDayKey.set(dayKey, []);
    additionsByDayKey.get(dayKey).push(newItem);
    addedCount += 1;
  });

  const updatedWeekly = baseWeekly.map((dayObj) => {
    const extra = additionsByDayKey.get(dayObj.day) || [];
    if (extra.length === 0) return dayObj;
    return {
      ...dayObj,
      items: [...(dayObj.items || []), ...extra]
    };
  });

  return { updatedWeekly, addedCount };
}

/**
 * Summarizes overdue, today, and upcoming (next 7 days) uncompleted steps across all subjects.
 */
export function summarizeStepSchedule(dersGroups = [], todayYMD = toLocalYMD()) {
  const overdueSteps = [];
  const todaySteps = [];
  const upcomingSteps = [];
  let undatedCount = 0;

  const plus7 = addDaysYMD(todayYMD, 7);

  (dersGroups || []).forEach((g) => {
    (g.topics || []).forEach((t) => {
      if (t.isCompleted) return;
      const d = t.dueDate || t.unitDueDate || '';
      if (!d) {
        undatedCount += 1;
        return;
      }
      const entry = { ...t, resolvedDueDate: d, dersName: g.dersName, theme: g.theme };
      if (d < todayYMD) overdueSteps.push(entry);
      else if (d === todayYMD) todaySteps.push(entry);
      else if (d <= plus7) upcomingSteps.push(entry);
    });
  });

  overdueSteps.sort((a, b) => a.resolvedDueDate.localeCompare(b.resolvedDueDate));
  upcomingSteps.sort((a, b) => a.resolvedDueDate.localeCompare(b.resolvedDueDate));

  return { overdueSteps, todaySteps, upcomingSteps, undatedCount };
}