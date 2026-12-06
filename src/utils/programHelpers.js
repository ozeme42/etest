import { createCompositeTestKey, getSubmissionCompositeKey, isSubmissionMatchingBookTest } from './testResolver';
import { toUUID } from '../services/supabaseService';
import { isRemedialStageDone } from '../services/remedialSpacedRepetitionService';

/* ─── Constants ─── */
export const DAYS = [
  { key: 'Pzt', long: 'Pazartesi' },
  { key: 'Sal', long: 'Salı' },
  { key: 'Çrş', long: 'Çarşamba' },
  { key: 'Prş', long: 'Perşembe' },
  { key: 'Cum', long: 'Cuma' },
  { key: 'Cts', long: 'Cumartesi' },
  { key: 'Paz', long: 'Pazar' },
];

export const SUBJECTS = [
  'Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler',
  'İnkılap Tarihi', 'İngilizce', 'Din Kültürü', 'Fizik', 'Kimya',
  'Biyoloji', 'Tarih', 'Coğrafya', 'Geometri', 'Felsefe',
  'Genel Tekrar', 'Soru Çözümü', 'Deneme Sınavı'
];

export const TOPIC_STATUSES = ['Başlanmadı', 'Başlandı', 'Öğrenildi', 'Tekrar Yapıldı', 'Tamamlandı'];
export const STATUS_COLORS = {
  'Başlanmadı':    { bg: '#f1f5f9', text: '#64748b', border: '#e2e8f0' },
  'Başlandı':      { bg: '#fef9c3', text: '#a16207', border: '#fde68a' },
  'Öğrenildi':     { bg: '#dbeafe', text: '#1d4ed8', border: '#bfdbfe' },
  'Tekrar Yapıldı':{ bg: '#fed7aa', text: '#c2410c', border: '#fdba74' },
  'Tamamlandı':    { bg: '#dcfce7', text: '#15803d', border: '#86efac' },
};

export const TASK_TYPES = [
  { id: 'konu',   label: 'Konu Çalışması', icon: '📖', color: '#6366f1', bg: '#eef2ff' },
  { id: 'soru',   label: 'Soru Çözme',     icon: '✏️', color: '#7c3aed', bg: '#f5f3ff' },
  { id: 'tekrar', label: 'Tekrar',          icon: '🔄', color: '#0891b2', bg: '#ecfeff' },
  { id: 'okuma',  label: 'Kitap Okuma',    icon: '📖', color: '#ec4899', bg: '#fdf2f8' },
  { id: 'kitap',  label: 'Kitap Takibi (Soru Bankası)', icon: '📚', color: '#059669', bg: '#f0fdf4' },
  { id: 'deneme', label: 'Deneme Sınavı',   icon: '📊', color: '#d97706', bg: '#fffbeb' },
  { id: 'diger',  label: 'Diğer',           icon: '✨', color: '#64748b', bg: '#f8fafc' },
];

export const DAY_THEMES = {
  'Pzt': { gradient: 'linear-gradient(135deg, #4f46e5, #6366f1)', lightBg: '#f5f3ff', border: '#c7d2fe', text: '#4f46e5', badgeBg: '#4f46e5' },
  'Sal': { gradient: 'linear-gradient(135deg, #0891b2, #06b6d4)', lightBg: '#ecfeff', border: '#a5f3fc', text: '#0891b2', badgeBg: '#0891b2' },
  'Çrş': { gradient: 'linear-gradient(135deg, #059669, #10b981)', lightBg: '#ecfdf5', border: '#a7f3d0', text: '#059669', badgeBg: '#059669' },
  'Prş': { gradient: 'linear-gradient(135deg, #d97706, #f59e0b)', lightBg: '#fffbeb', border: '#fde68a', text: '#d97706', badgeBg: '#d97706' },
  'Cum': { gradient: 'linear-gradient(135deg, #7c3aed, #8b5cf6)', lightBg: '#faf5ff', border: '#ddd6fe', text: '#7c3aed', badgeBg: '#7c3aed' },
  'Cts': { gradient: 'linear-gradient(135deg, #e11d48, #f43f5e)', lightBg: '#fff1f2', border: '#fecdd3', text: '#e11d48', badgeBg: '#e11d48' },
  'Paz': { gradient: 'linear-gradient(135deg, #2563eb, #3b82f6)', lightBg: '#eff6ff', border: '#bfdbfe', text: '#2563eb', badgeBg: '#2563eb' },
};

export const uid = () => `id_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export const detectSubjectFromText = (text) => {
  if (!text || typeof text !== 'string') return '';
  const lower = text.toLowerCase().trim();

  if (lower === 'geometri' || lower === 'ayt geometri' || lower === 'tyt geometri' || lower === 'yks geometri') {
    return 'Geometri';
  }

  if (
    lower.includes('matematik') ||
    lower.includes('geometri') ||
    lower.includes('geometrik') ||
    lower.includes('sayılar') ||
    lower.includes('çarpan') ||
    lower.includes('üslü') ||
    lower.includes('köklü') ||
    lower.includes('karekök') ||
    lower.includes('cebir') ||
    lower.includes('denklem') ||
    lower.includes('eşitsizlik') ||
    lower.includes('üçgen') ||
    lower.includes('dörtgen') ||
    lower.includes('çember') ||
    lower.includes('daire') ||
    lower.includes('açı') ||
    lower.includes('açılar') ||
    lower.includes('doğru ve açı') ||
    lower.includes('doğru parçası') ||
    lower.includes('ışın') ||
    lower.includes('veri analizi') ||
    lower.includes('olasılık') ||
    lower.includes('oran') ||
    lower.includes('kesir') ||
    lower.includes('pisagor') ||
    lower.includes('trigonometri')
  ) {
    return 'Matematik';
  }

  if (
    lower.includes('türkçe') ||
    lower.includes('turkce') ||
    lower.includes('edebiyat') ||
    lower.includes('paragraf') ||
    lower.includes('dil bilgisi') ||
    lower.includes('fiilimsi') ||
    lower.includes('cümlede anlam') ||
    lower.includes('sözcükte anlam') ||
    lower.includes('metin türleri') ||
    lower.includes('cümlenin ögeleri') ||
    lower.includes('fiilde çatı') ||
    lower.includes('cümle türleri') ||
    lower.includes('yazım kuralları') ||
    lower.includes('noktalama') ||
    lower.includes('söz sanatları')
  ) {
    if (lower.includes('edebiyat')) return 'Türk Dili ve Edebiyatı';
    if (lower.includes('paragraf')) return 'Paragraf';
    return 'Türkçe';
  }

  if (
    lower.includes('fen bilim') ||
    lower.includes('fen ve tek') ||
    lower.includes('fen lisesi fen') ||
    lower.includes('fen ') ||
    lower === 'fen' ||
    lower.includes('dna') ||
    lower.includes('genetik') ||
    lower.includes('fotosentez') ||
    lower.includes('solunum') ||
    lower.includes('basınç') ||
    lower.includes('asit') ||
    lower.includes('baz') ||
    lower.includes('periyodik') ||
    lower.includes('mevsimler ve iklim') ||
    lower.includes('madde ve endüstri') ||
    lower.includes('basit makineler') ||
    lower.includes('elektrik yükleri') ||
    lower.includes('hücre') ||
    lower.includes('kuvvet ve hareket') ||
    lower.includes('ışık ve ses') ||
    lower.includes('canlılar')
  ) {
    return 'Fen Bilimleri';
  }

  if (
    lower.includes('inkılap') ||
    lower.includes('inkilap') ||
    lower.includes('t.c.') ||
    lower.includes('bir kahraman doğuyor') ||
    lower.includes('milli uyanış') ||
    lower.includes('ya istiklal ya ölüm') ||
    lower.includes('atatürkçülük') ||
    lower.includes('çağdaşlaşan türkiye')
  ) {
    return 'T.C. İnkılap Tarihi';
  }
  if (
    lower.includes('sosyal bilim') ||
    lower.includes('sosyal bilg') ||
    lower.includes('sosyal') ||
    lower.includes('birey ve toplum') ||
    lower.includes('kültür ve miras') ||
    lower.includes('etkin vatandaşlık') ||
    lower.includes('küresel bağlantılar')
  ) {
    return 'Sosyal Bilgiler';
  }

  if (
    lower.includes('ingilizce') ||
    lower.includes('english') ||
    lower.includes('yabancı dil') ||
    lower.includes('yabanci dil') ||
    lower.includes('friendship') ||
    lower.includes('teen life') ||
    lower.includes('in the kitchen') ||
    lower.includes('on the phone') ||
    lower.includes('the internet') ||
    lower.includes('chores')
  ) {
    return 'İngilizce';
  }

  if (
    lower.includes('din kültür') ||
    lower.includes('din kultur') ||
    lower.includes('din ve ahlak') ||
    lower.includes('din ') ||
    lower === 'din' ||
    lower.includes('kader inancı') ||
    lower.includes('zekat') ||
    lower.includes('sadaka') ||
    lower.includes('hac') ||
    lower.includes('kurban')
  ) {
    return 'Din Kültürü';
  }

  if (lower.includes('fizik')) return 'Fizik';
  if (lower.includes('kimya')) return 'Kimya';
  if (lower.includes('biyoloji')) return 'Biyoloji';
  if (lower.includes('tarih')) return 'Tarih';
  if (lower.includes('coğrafya') || lower.includes('cografya')) return 'Coğrafya';
  if (lower.includes('felsefe') || lower.includes('mantık') || lower.includes('sosyoloji') || lower.includes('psikoloji')) return 'Felsefe';
  if (lower.includes('hayat bilgisi') || lower.includes('hayat bil')) return 'Hayat Bilgisi';
  if (lower.includes('bilişim') || lower.includes('bilisim') || lower.includes('kodlama')) return 'Bilişim';
  if (lower.includes('almanca')) return 'Almanca';
  if (lower.includes('fransızca') || lower.includes('fransizca')) return 'Fransızca';
  return '';
};

export const getDersNameForRoadmap = (subject, plan) => {
  if (subject?.subject && subject.subject.trim() && !/^genel$/i.test(subject.subject.trim())) {
    const sTrim = subject.subject.trim();
    if (/^geometri$/i.test(sTrim)) return 'Matematik';
    return sTrim;
  }

  if (Array.isArray(plan?.definedSubjects) && plan.definedSubjects.length > 0) {
    const firstDef = plan.definedSubjects.find(s => s?.trim() && !/^genel$/i.test(s.trim()));
    if (firstDef) {
      if (/^geometri$/i.test(firstDef.trim())) return 'Matematik';
      return firstDef.trim();
    }
  }

  if (plan?.category && plan.category.trim() && !/^yol\s*haritası$/i.test(plan.category.trim())) {
    const parts = plan.category.split('/');
    for (const p of parts) {
      const pt = p.trim();
      const detected = detectSubjectFromText(pt);
      if (detected) return detected === 'Geometri' ? 'Matematik' : detected;
    }
  }

  const detectedFromTitle = detectSubjectFromText(plan?.title || '');
  if (detectedFromTitle) return detectedFromTitle === 'Geometri' ? 'Matematik' : detectedFromTitle;

  const detectedFromUnit = detectSubjectFromText(subject?.name || '');
  if (detectedFromUnit) return detectedFromUnit === 'Geometri' ? 'Matematik' : detectedFromUnit;

  if (Array.isArray(subject?.topics)) {
    for (const t of subject.topics) {
      const detectedFromTopic = detectSubjectFromText(t?.name || '');
      if (detectedFromTopic) return detectedFromTopic === 'Geometri' ? 'Matematik' : detectedFromTopic;
    }
  }

  const title = (plan?.title || '').toLowerCase();
  if (title.includes('matematik') || title.includes('geometri')) return 'Matematik';
  if (title.includes('fen') || title.includes('fizik') || title.includes('kimya') || title.includes('biyoloji')) return 'Fen Bilimleri';
  if (title.includes('türkçe') || title.includes('paragraf') || title.includes('edebiyat')) return 'Türkçe';
  if (title.includes('sosyal') || title.includes('tarih') || title.includes('inkılap') || title.includes('coğrafya')) return 'Sosyal Bilgiler';
  if (title.includes('ingilizce')) return 'İngilizce';
  if (title.includes('din')) return 'Din Kültürü';
  return 'Genel';
};

export function canStudentDeleteItem(item, currentUser) {
  if (!item) return false;
  if (currentUser?.role && currentUser.role !== 'student') return true;

  const isTeacherTask = Boolean(
    item.isAutoHomework ||
    item.isTeacherAssigned ||
    item.isTeacherRemedial ||
    item.isRemedial ||
    item.isRemedialTest ||
    item.type === 'remedialTest' ||
    item.taskType === 'remedialTest' ||
    item.type === 'remedial' ||
    item.taskType === 'remedial' ||
    item.isHomework ||
    item.homeworkId ||
    item.hwId ||
    item.roadmapAssignmentId ||
    item.bookTestId ||
    item.testId ||
    item.bookId ||
    item.isCurriculum ||
    item.isRoadmap ||
    item.source === 'teacher' ||
    item.source === 'homework' ||
    item.source === 'curriculum' ||
    item.source === 'roadmap' ||
    (item.assignedBy && currentUser?.id && String(item.assignedBy) !== String(currentUser.id)) ||
    (typeof item.id === 'string' && (
      item.id.startsWith('hw_') ||
      item.id.startsWith('auto_hw_') ||
      item.id.startsWith('remedial_') ||
      item.id.startsWith('tbt_') ||
      item.id.startsWith('bt_') ||
      item.id.startsWith('book_test_')
    ))
  );

  if (isTeacherTask) return false;

  return Boolean(
    item.isSelfAdded === true ||
    item.isCustom === true ||
    item.isStudentAdded === true ||
    item.source === 'student_custom' ||
    item.source === 'manual' ||
    (item.addedBy && currentUser?.id && String(item.addedBy) === String(currentUser.id)) ||
    (item.createdBy && currentUser?.id && String(item.createdBy) === String(currentUser.id)) ||
    (!item.testId && !item.hwId && !item.homeworkId && !item.roadmapAssignmentId && !item.isAutoHomework && !item.isTeacherAssigned)
  );
}

export function getTodayKey() {
  const d = new Date();
  const map = [6, 0, 1, 2, 3, 4, 5];
  return DAYS[map[d.getDay()]]?.key || 'Pzt';
}

export function getLocalYMD(dInput) {
  if (!dInput) return '';
  if (typeof dInput === 'string') {
    const match = dInput.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }
  const dt = new Date(dInput);
  if (isNaN(dt.getTime())) return '';
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMondayYMD(dStr) {
  if (!dStr) return null;
  const ymd = getLocalYMD(dStr);
  const parts = ymd.split('-');
  if (parts.length < 3) return null;
  const y = parseInt(parts[0], 10);
  const m = parseInt(parts[1], 10) - 1;
  const d = parseInt(parts[2], 10);
  if (isNaN(y) || isNaN(m) || isNaN(d)) return null;

  const dt = new Date(y, m, d);
  const day = dt.getDay();
  const diff = dt.getDate() - (day === 0 ? 6 : day - 1);
  const monday = new Date(y, m, diff);

  const monY = monday.getFullYear();
  const monM = String(monday.getMonth() + 1).padStart(2, '0');
  const monD = String(monday.getDate()).padStart(2, '0');
  return `${monY}-${monM}-${monD}`;
}

export function isSameWeek(d1, d2) {
  if (!d1 || !d2) return true;
  const mon1 = getMondayYMD(d1);
  const mon2 = getMondayYMD(d2);
  if (!mon1 || !mon2) return true;
  return mon1 === mon2;
}

export function normalizeWeeklyProgram(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return DAYS.map(d => ({ day: d.key, items: [] }));
  }
  return DAYS.map(d => {
    const found = raw.find(r => r.day === d.key);
    if (!found) return { day: d.key, items: [] };
    if (Array.isArray(found.items)) return { day: d.key, items: found.items };
    return { day: d.key, items: [] };
  });
}

export function checkHasItemBeenAttempted(item, studentId, submissions, allHomeworks) {
  if (!item) return false;

  const studentIdStr = String(studentId || '').trim();
  const studentUuidStr = String(toUUID(studentId) || '').trim();

  const isMatchStudent = (s) => {
    if (!s) return false;
    const subStudentId = String(s.studentId ?? s.student_id ?? s.userId ?? s.user_id ?? '');
    return !studentIdStr || subStudentId === studentIdStr || subStudentId === studentUuidStr || toUUID(subStudentId) === studentUuidStr;
  };

  const hasSpecificTest = Boolean(
    item.testId || item.bookTestId || item.realTestId || item.testName ||
    (item.title && /etkinlik|test|deneme|soru|kazanım|bumerang|kavratan/i.test(item.title))
  );

  const targetIds = [
    item.submissionId,
    item.realTestId,
    item.testId,
    item.bookTestId,
    !hasSpecificTest ? item.hwId : null,
    !hasSpecificTest ? item.id : null
  ].filter(Boolean).map(String);

  const cleanTargetIds = [];
  targetIds.forEach(tId => {
    cleanTargetIds.push(tId);
    cleanTargetIds.push(tId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, ''));
  });

  const isRemedial = Boolean(
    item.type === 'remedialTest' ||
    item.taskType === 'remedialTest' ||
    item.isTeacherRemedial ||
    item.isRemedial ||
    item.isRemedialTest ||
    item.stage !== undefined ||
    /telafi/i.test(item.text || item.title || '') ||
    /tekrar/i.test(item.text || item.title || '')
  );

  const matchInSubs = (submissions || []).some(s => {
    if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
    if (!isMatchStudent(s)) return false;

    const sHasSpecificTest = Boolean(s.testId || s.test_id || s.realTestId || s.bookTestId);
    const sIds = [
      s.id,
      s.submissionId,
      s.testId,
      s.test_id,
      s.realTestId,
      s.bookTestId,
      s.metadata?.realTestId,
      s.metadata?.bookTestId,
      s.metadata?.testId,
      (!hasSpecificTest && !sHasSpecificTest) ? s.hwId : null,
      (!hasSpecificTest && !sHasSpecificTest) ? s.homeworkId : null,
      (!hasSpecificTest && !sHasSpecificTest) ? s.homework_id : null,
    ].filter(Boolean).map(String);

    const hasIdMatch = cleanTargetIds.some(tId => sIds.some(sId => {
      if (!sId || !tId) return false;
      const sClean = sId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      const tClean = tId.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      return sId === tId || sClean === tClean || (toUUID(sClean) && toUUID(tClean) && toUUID(sClean) === toUUID(tClean));
    }));
    if (hasIdMatch) return true;

    if (isRemedial) {
      const itemTitle = String(item.title || item.testTitle || item.text || '').toLowerCase().trim();
      const subTitle = String(s.title || s.testTitle || '').toLowerCase().trim();
      if (itemTitle && subTitle && (itemTitle.includes(subTitle) || subTitle.includes(itemTitle))) return true;
    }

    return false;
  });

  if (matchInSubs) return true;

  if (allHomeworks && Array.isArray(allHomeworks)) {
    const matchInHws = allHomeworks.some(hw => {
      if (!hw || !Array.isArray(hw.submissions)) return false;
      const isTargetHw = targetIds.some(tId => String(hw.id) === tId || (toUUID(hw.id) && toUUID(tId) && toUUID(hw.id) === toUUID(tId)));
      if (!isTargetHw) return false;

      return hw.submissions.some(s => {
        if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
        if (!isMatchStudent(s)) return false;
        if (hasSpecificTest) {
          const sTid = String(s.testId || s.test_id || s.realTestId || s.bookTestId || '');
          const sClean = sTid.replace(/^bt_/, '').replace(/^q_/, '');
          return cleanTargetIds.some(tId => sTid === tId || sClean === tId);
        }
        return true;
      });
    });
    if (matchInHws) return true;
  }

  return false;
}

export function buildSolvedIndex(studentId, submissions = [], allHomeworks = []) {
  const studentIdStr = String(studentId || '');
  const studentUuidStr = String(toUUID(studentId) || '');
  const isMatchStudent = (s) => {
    if (!studentId) return true;
    const sId = String(s.studentId || s.student_id || s.user_id || s.userId || '');
    return sId === studentIdStr || (studentUuidStr && (sId === studentUuidStr || toUUID(sId) === studentUuidStr));
  };

  const idSet = new Set();
  const compKeySet = new Set();
  const normTitleSet = new Set();

  const normalizeKey = (str) => String(str || '').toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '').trim();

  const addId = (id) => {
    if (!id) return;
    const str = String(id);
    const clean = str.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
    idSet.add(str);
    idSet.add(clean);
    idSet.add(`bt_${clean}`);
    const u = toUUID(clean || str);
    if (u) idSet.add(String(u));
  };

  (submissions || []).forEach(s => {
    if (!s || !isMatchStudent(s) || s.status === 'in_progress' || s.status === 'draft') return;
    if (s.isManual && (s.approvalStatus === 'pending' || s.approvalStatus === 'rejected' || s.isApproved === false || s.status === 'pending_approval' || s.status === 'rejected')) return;

    addId(s.id);
    addId(s.testId);
    addId(s.test_id);
    addId(s.realTestId);
    addId(s.bookTestId);
    addId(s.hwId);
    addId(s.homeworkId);
    addId(s.homework_id);
    addId(s.metadata?.realTestId);
    addId(s.metadata?.bookTestId);
    addId(s.metadata?.realId);
    addId(s.metadata?.testId);
    if (Array.isArray(s.bookTestIds)) {
      s.bookTestIds.forEach(addId);
    }

    const compKey = getSubmissionCompositeKey(s);
    if (compKey) {
      compKeySet.add(compKey);
      compKeySet.add(`comp_${compKey}`);
    }

    const rawTitle = s.title || s.testTitle || s.testName || '';
    let rawSubject = s.subjectName || s.subject || s.metadata?.subjectName || s.metadata?.subject || s.lesson;
    if (!rawSubject) {
      const lowT = rawTitle.toLowerCase();
      if (lowT.includes('türkçe') || lowT.includes('turkce') || lowT.includes('paragraf')) rawSubject = 'Türkçe';
      else if (lowT.includes('matematik') || lowT.includes('mat') || lowT.includes('problem')) rawSubject = 'Matematik';
      else if (lowT.includes('fen')) rawSubject = 'Fen Bilimleri';
      else if (lowT.includes('sosyal')) rawSubject = 'Sosyal Bilgiler';
    }
    const sName = normalizeKey(rawSubject);
    const bTitle = normalizeKey(s.bookTitle || s.metadata?.bookTitle);
    const tName = normalizeKey(s.testName || s.title || s.testTitle || s.metadata?.testName);

    if (bTitle && sName && tName) {
      normTitleSet.add(`full_${bTitle}_${sName}_${tName}`);
    }
    if (sName && tName) {
      normTitleSet.add(`subj_test_${sName}_${tName}`);
    }
    const fullNorm = normalizeKey(rawTitle);
    if (fullNorm && fullNorm.length >= 8) {
      normTitleSet.add(`title_${fullNorm}`);
      if (sName) normTitleSet.add(`title_${sName}_${fullNorm}`);
    }
  });

  (allHomeworks || []).forEach(hw => {
    if (hw?.submissions && Array.isArray(hw.submissions)) {
      hw.submissions.forEach(s => {
        if (!s || !isMatchStudent(s) || s.status === 'in_progress' || s.status === 'draft') return;
        addId(s.id);
        addId(s.testId);
        addId(s.test_id);
        addId(s.bookTestId);
        addId(s.realTestId);
        addId(hw.id);
        if (s.hwId) addId(s.hwId);
      });
    }
  });

  return { idSet, compKeySet, normTitleSet };
}

export function checkIsTaskSolved(item, studentId, submissions, allHomeworks, studyAssignments, precomputedSolvedIdsSet = null, bookTests = [], books = []) {
  if (!item) return false;

  const studentIdStr = String(studentId || '');
  const studentUuidStr = String(toUUID(studentId) || '');

  const isMatchStudent = (s) => {
    if (!studentId) return true;
    const sId = String(s.studentId || s.student_id || s.userId || s.user_id || '');
    return sId === studentIdStr || (studentUuidStr && sId === studentUuidStr) || (studentUuidStr && toUUID(sId) === studentUuidStr);
  };

  const specificTestId = item.testId || item.realTestId || item.bookTestId || item.hwId || null;

  const isRemedial = Boolean(
    item.type === 'remedialTest' ||
    item.taskType === 'remedialTest' ||
    item.isTeacherRemedial ||
    item.isRemedial ||
    item.isRemedialTest ||
    item.stage !== undefined ||
    String(item.text || item.title || '').includes('Tekrar')
  );

  if (isRemedial && specificTestId) {
    return isRemedialStageDone(item, submissions, studentId);
  }

  if (item.done || item.isCompleted) return true;

  const idSet = precomputedSolvedIdsSet?.idSet || (precomputedSolvedIdsSet instanceof Set ? precomputedSolvedIdsSet : null);
  const compKeySet = precomputedSolvedIdsSet?.compKeySet || null;
  const normTitleSet = precomputedSolvedIdsSet?.normTitleSet || null;

  if (specificTestId && idSet) {
    const tIdStr = String(specificTestId);
    const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
    const tUuidStr = String(toUUID(tCleanId || specificTestId) || '');

    if (
      idSet.has(tIdStr) ||
      idSet.has(tCleanId) ||
      idSet.has(`bt_${tCleanId}`) ||
      (tUuidStr && idSet.has(tUuidStr))
    ) return true;
  }

  if (compKeySet) {
    const itemCompKey = createCompositeTestKey(
      item.bookTitle || item.bookName,
      item.subject || item.subjectName,
      item.unit || item.unitTopic || item.topicName,
      item.testName || item.name || item.title
    );
    if (itemCompKey && (compKeySet.has(itemCompKey) || compKeySet.has(`comp_${itemCompKey}`))) {
      return true;
    }
  }

  if (normTitleSet) {
    const normalizeKey = (str) => String(str || '').toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '').trim();
    const sName = normalizeKey(item.subject || item.subjectName);
    const bTitle = normalizeKey(item.bookTitle || item.bookName);
    const tName = normalizeKey(item.testName || item.title);

    if (bTitle && sName && tName && normTitleSet.has(`full_${bTitle}_${sName}_${tName}`)) return true;
    if (sName && tName && normTitleSet.has(`subj_test_${sName}_${tName}`)) return true;
    const itemFullNorm = normalizeKey(item.title || item.testName);
    if (itemFullNorm && itemFullNorm.length >= 8) {
      if (sName && normTitleSet.has(`title_${sName}_${itemFullNorm}`)) return true;
      if (normTitleSet.has(`title_${itemFullNorm}`)) return true;
    }
  }

  if (item.roadmapAssignmentId) {
    const assignment = (studyAssignments || []).find(a => String(a.id) === String(item.roadmapAssignmentId));
    if (assignment) {
      if (assignment.status === 'completed' || assignment.status === 'done' || assignment.isCompleted) return true;
      let compTopics = [];
      if (Array.isArray(assignment.completedTopics)) compTopics = assignment.completedTopics;
      else if (typeof assignment.completedTopics === 'string') {
        try { compTopics = JSON.parse(assignment.completedTopics); } catch {}
      }
      const completedSet = new Set(compTopics.map(String));
      if (item.topicId && completedSet.has(String(item.topicId))) return true;
      if (item.topic && completedSet.has(item.topic)) return true;
      if (item.title && completedSet.has(item.title)) return true;
    }
    return false;
  }

  const generalHwId = item.hwId || (item.id && String(item.id).startsWith('hw_') ? String(item.id).replace(/^hw_/, '') : null) || (item.isAutoHomework || item.isHomework ? item.id : null);
  if (generalHwId && idSet) {
    const gHwIdStr = String(generalHwId);
    const gCleanId = gHwIdStr.replace(/^hw_/, '');
    const gUuidStr = String(toUUID(gCleanId || generalHwId) || '');
    if (idSet.has(gHwIdStr) || idSet.has(gCleanId) || (gUuidStr && idSet.has(gUuidStr))) return true;
  }

  if (precomputedSolvedIdsSet) {
    return false;
  }

  if (specificTestId) {
    const tIdStr = String(specificTestId);
    const tCleanId = tIdStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
    const tUuidStr = String(toUUID(tCleanId || specificTestId) || '');

    const isTestSolvedInSubs = (submissions || []).some(s => {
      if (!s || !isMatchStudent(s)) return false;
      if (s.status === 'in_progress' || s.status === 'draft') return false;

      const subFields = [
        s.testId,
        s.test_id,
        s.realTestId,
        s.bookTestId,
        s.metadata?.realTestId,
        s.metadata?.bookTestId,
        s.metadata?.realId,
        s.metadata?.testId
      ].filter(Boolean).map(String);

      if (Array.isArray(s.bookTestIds)) {
        s.bookTestIds.forEach(bid => { if (bid) subFields.push(String(bid)); });
      }

      if (subFields.some(sf => {
        if (!sf) return false;
        const sfClean = sf.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        const sfUuid = toUUID(sfClean || sf);
        return sf === tIdStr || sf === tCleanId || sfClean === tCleanId ||
          (tUuidStr && (sf === tUuidStr || sfClean === tUuidStr || (sfUuid && sfUuid === tUuidStr))) ||
          (toUUID(sf) && (toUUID(sf) === tIdStr || toUUID(sf) === tCleanId));
      })) return true;

      return isSubmissionMatchingBookTest(s, item, bookTests, books);
    });

    if (isTestSolvedInSubs) return true;
  }

  return false;
}
