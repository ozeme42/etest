import { canonicalSubjectKey, extractKeywords, normalizeTr } from './dersligPoolHelpers';

export const STUDY_SOURCE_TYPES = [
  {
    id: 'youtube',
    label: 'YouTube',
    emoji: '▶️',
    badgeClass: 'border-rose-500/30 bg-rose-500/12 text-rose-600 dark:text-rose-300',
    placeholder: 'https://www.youtube.com/watch?v=...'
  },
  {
    id: 'eba',
    label: 'EBA',
    emoji: '🏛️',
    badgeClass: 'border-emerald-500/30 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300',
    placeholder: 'https://ders.eba.gov.tr/...'
  },
  {
    id: 'book',
    label: 'Konu Kitabı',
    emoji: '📖',
    badgeClass: 'border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-300',
    placeholder: 'Dijital kitap linki (opsiyonel)'
  },
  {
    id: 'pdf',
    label: 'PDF / Çalışma Kağıdı',
    emoji: '📑',
    badgeClass: 'border-violet-500/30 bg-violet-500/12 text-violet-600 dark:text-violet-300',
    placeholder: 'Google Drive veya PDF linki'
  },
  {
    id: 'note',
    label: 'Kısa Not / Özet',
    emoji: '📝',
    badgeClass: 'border-teal-500/30 bg-teal-500/12 text-teal-600 dark:text-teal-300',
    placeholder: 'Bağlantı gerekmez, aşağıya notunuzu yazın'
  },
  {
    id: 'platform',
    label: 'Web / Platform',
    emoji: '🌐',
    badgeClass: 'border-sky-500/30 bg-sky-500/12 text-sky-600 dark:text-sky-300',
    placeholder: 'https://...'
  },
  {
    id: 'summary',
    label: 'Ders Özeti',
    emoji: '📚',
    badgeClass: 'border-indigo-500/30 bg-indigo-500/12 text-indigo-600 dark:text-indigo-300',
    placeholder: 'Sistem içi ders özeti veya bağlantı'
  },
  {
    id: 'other',
    label: 'Diğer',
    emoji: '🔗',
    badgeClass: 'border-slate-500/30 bg-slate-500/12 text-slate-600 dark:text-slate-300',
    placeholder: 'https://...'
  }
];

export function normalizeResourceUrl(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (/^(https?:\/\/|mailto:|\/)/i.test(s)) return s;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(s)) return `https://${s}`;
  return s;
}

export function detectSourceTypeFromUrl(rawUrl = '', fallback = 'platform') {
  const u = String(rawUrl || '').toLowerCase();
  if (!u) return fallback;
  if (u.includes('youtube.com') || u.includes('youtu.be')) return 'youtube';
  if (u.includes('eba.gov.tr')) return 'eba';
  if (u.endsWith('.pdf') || u.includes('drive.google.com') || u.includes('docs.google.com')) return 'pdf';
  if (u.includes('derslig.com') || u.includes('morpakampus') || u.includes('vitamin')) return 'platform';
  return fallback;
}

export function getUrlHostnameLabel(rawUrl = '') {
  const norm = normalizeResourceUrl(rawUrl);
  if (!norm || norm.startsWith('/')) return '';
  try {
    return new URL(norm).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

export function parseBulkStudyLinks(rawText = '', { defaultScope = 'unit', subjectId = '', unitId = '', topicKey = '', topicName = '' } = {}) {
  const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out = [];
  lines.forEach((line, idx) => {
    const clean = line.replace(/^[-*•]\s*/, '').trim();
    if (!clean) return;
    const parts = clean.split('|').map((x) => x.trim()).filter(Boolean);
    let title = '';
    let url = '';
    let pageNote = '';

    const looksLikeUrl = (v) => /^(https?:\/\/|[a-z0-9.-]+\.[a-z]{2,}(\/|$))/i.test(v || '');

    if (parts.length >= 2) {
      if (looksLikeUrl(parts[0]) && !looksLikeUrl(parts[1])) {
        url = normalizeResourceUrl(parts[0]);
        title = parts[1];
        pageNote = parts[2] || '';
      } else {
        title = parts[0];
        url = normalizeResourceUrl(parts[1]);
        pageNote = parts[2] || '';
      }
    } else if (looksLikeUrl(clean)) {
      url = normalizeResourceUrl(clean);
      const host = getUrlHostnameLabel(url);
      title = host ? `${host} Kaynağı` : `Bağlantı #${idx + 1}`;
    } else {
      title = clean;
    }

    const type = url ? detectSourceTypeFromUrl(url, 'platform') : 'book';
    const meta = getStudySourceTypeMeta(type);
    out.push({
      id: `cres_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      type,
      title: title || `${meta.label} Kaynağı`,
      url,
      pageNote,
      scope: topicKey ? defaultScope : 'unit',
      subjectId,
      unitId,
      topicKey: defaultScope === 'topic' ? topicKey : '',
      topicName: defaultScope === 'topic' ? topicName : '',
      createdAt: new Date().toISOString()
    });
  });
  return out;
}

export function getStudySourceTypeMeta(typeId) {
  const normalizedId = typeId === 'derslig' ? 'platform' : typeId;
  return STUDY_SOURCE_TYPES.find((t) => t.id === normalizedId) || STUDY_SOURCE_TYPES[STUDY_SOURCE_TYPES.length - 1];
}

export function globalStudyResourcesStorageKey(gradeLevel = 5) {
  return `etest_curriculum_study_resources_g${gradeLevel || 5}`;
}

export function studentStudyMetaStorageKey(studentId) {
  return `etest_curriculum_study_meta_${studentId || 'guest'}`;
}

export function loadGlobalStudyResources(gradeLevel = 5) {
  try {
    const raw = localStorage.getItem(globalStudyResourcesStorageKey(gradeLevel));
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGlobalStudyResources(gradeLevel = 5, list = []) {
  try {
    localStorage.setItem(globalStudyResourcesStorageKey(gradeLevel), JSON.stringify(list));
  } catch {}
}

export function loadStudentStudyMetaMap(studentId) {
  try {
    const raw = localStorage.getItem(studentStudyMetaStorageKey(studentId));
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveStudentStudyMetaMap(studentId, metaMap = {}) {
  try {
    localStorage.setItem(studentStudyMetaStorageKey(studentId), JSON.stringify(metaMap));
  } catch {}
}

/**
 * Matches internal SummaryContext summaries to a curriculum unit/topic using
 * subject canonical match + keyword overlap.
 */
export function findMatchingSummariesForNode({
  summaries = [],
  curSubjects = [],
  curUnits = [],
  curTopics = [],
  gradeLevel,
  subject,
  unit,
  topicName = ''
}) {
  if (!Array.isArray(summaries) || summaries.length === 0) return [];
  const subjMap = new Map((curSubjects || []).map((s) => [String(s.id), s]));
  const unitMap = new Map((curUnits || []).map((u) => [String(u.id), u]));
  const topicMap = new Map((curTopics || []).map((t) => [String(t.id), t]));

  const targetSubjKey = canonicalSubjectKey(subject?.id || subject?.name || '');
  const topicNorm = normalizeTr(topicName || '');
  const unitNorm = normalizeTr(unit?.name || '');
  const topicKws = extractKeywords(topicName || '');
  const unitKws = extractKeywords(unit?.name || '');

  const results = [];
  summaries.forEach((sum) => {
    if (!sum) return;
    const sumSubjObj = subjMap.get(String(sum.subjectId || ''));
    const sumUnitObj = unitMap.get(String(sum.unitId || ''));
    const sumTopicObj = topicMap.get(String(sum.topicId || ''));
    const haystack = normalizeTr(
      [sum.title, sumUnitObj?.name, sumTopicObj?.name].filter(Boolean).join(' ')
    );

    if (targetSubjKey) {
      const sumSubjKey = canonicalSubjectKey(sumSubjObj?.name || sum.subjectName || '');
      if (sumSubjKey && sumSubjKey !== targetSubjKey) return;
      if (!sumSubjKey && gradeLevel && sum.gradeId) {
        // Accept when subjectId couldn't resolve cleanly
      }
    }

    let score = 0;
    if (topicNorm && haystack.includes(topicNorm)) score += 100;
    else if (topicKws.length > 0) {
      const matched = topicKws.filter((k) => haystack.includes(k)).length;
      if (matched >= Math.min(2, topicKws.length)) score += 60 + matched * 10;
    }

    if (score === 0 && unitNorm && (haystack.includes(unitNorm) || unitKws.some((k) => haystack.includes(k)))) {
      score += 40;
    }

    if (score > 0) {
      results.push({
        id: `sum_${sum.id}`,
        type: 'summary',
        title: sum.title || sumTopicObj?.name || sumUnitObj?.name || 'Ders Özeti',
        subtitle: sumTopicObj?.name ? `Ders Özeti · ${sumTopicObj.name}` : 'Sistem İçi Ders Özeti',
        route: '/student/summaries',
        summaryId: sum.id,
        score,
        isSystemDefault: true
      });
    }
  });

  return results.sort((a, b) => b.score - a.score).slice(0, 4);
}

/**
 * Merges custom topic/unit study links (YouTube, EBA, Book, Derslig), matching internal summaries,
 * and default Derslig unit link into a single ordered list for any topic or unit.
 */
export function resolveStudyResourcesForNode({
  subject,
  unit,
  topicName = '',
  topicKey = '',
  customResources = [],
  summaries = [],
  curData = null
}) {
  const list = [];
  const seenKeys = new Set();

  const pushUnique = (item) => {
    const key = `${item.id || ''}_${item.type}_${normalizeTr(item.title)}_${item.url || item.route || item.pageNote || ''}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    list.push(item);
  };

  const targetSubjKey = canonicalSubjectKey(subject?.id || subject?.name || '');
  const topicNorm = normalizeTr(topicName || '');

  (customResources || []).forEach((res) => {
    if (!res) return;
    const resSubjKey = canonicalSubjectKey(res.subjectId || '');
    const sameSubject = !resSubjKey || !targetSubjKey || resSubjKey === targetSubjKey;
    if (!sameSubject) return;

    const matchSubjectWide = res.scope === 'subject' && sameSubject;
    const matchExactTopic = topicKey && res.topicKey && res.topicKey === topicKey;
    const matchUnitWide = res.scope === 'unit' && unit?.id && String(res.unitId) === String(unit.id);
    const matchAnyTopicInsideUnit = !topicKey && unit?.id && String(res.unitId) === String(unit.id);
    const matchTopicName =
      !matchExactTopic &&
      topicNorm &&
      res.topicName &&
      normalizeTr(res.topicName) === topicNorm;

    if (matchExactTopic || matchUnitWide || matchAnyTopicInsideUnit || matchTopicName || matchSubjectWide) {
      pushUnique({
        ...res,
        isCustom: true
      });
    }
  });

  // Sort pinned custom links first, keeping insertion order for the rest
  list.sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));

  // Internal SummaryContext matches
  const summaryMatches = findMatchingSummariesForNode({
    summaries,
    curSubjects: curData?.subjects || [],
    curUnits: curData?.units || [],
    curTopics: curData?.topics || [],
    subject,
    unit,
    topicName
  });
  summaryMatches.forEach(pushUnique);

  return list;
}

/**
 * Evaluates enrichedSubjects + topicStudyMetaMap to find gaps requiring either:
 * - Ek Konu Çalışması + Telafi Soru Çözümü (low score < threshold)
 * - Soru Bankasından Çözüm (studied, ready tests remain or 0 solved)
 * - Konu + Soru Takibi (unstudied topics with ready Soru Bankası tests)
 */
export function buildRemedialCandidates({
  enrichedSubjects = [],
  topicStudyMetaMap = {},
  thresholdPct = 70
}) {
  const items = [];
  let lowScoreCount = 0;
  let studiedUntestedCount = 0;
  let unstudiedWithTestsCount = 0;

  (enrichedSubjects || []).forEach((subj) => {
    (subj.themes || []).forEach((theme) => {
      (theme.units || []).forEach((unit) => {
        (unit.enrichedTopics || []).forEach((item) => {
          const tm = item.topicMetrics || {};
          const comp = item.completionInfo || {};
          const exactTests = item.matches?.exactTests || [];
          const unitTests = item.matches?.unitTests || [];
          const hasSolved = (tm.solvedCount || 0) > 0;
          const isLowScore = hasSolved && tm.successPct !== null && tm.successPct < thresholdPct;
          const isStudied = item.status === 'studied';
          const hasRemainingExact = comp.totalPoolTests > 0 && comp.remainingPoolTests > 0;
          const hasReadyTests = exactTests.length > 0 || unitTests.length > 0;

          let reasonType = null;
          let priority = 99;
          let actionHint = '';

          if (isLowScore) {
            reasonType = 'low_score';
            priority = 1;
            lowScoreCount += 1;
            actionHint = `%${tm.successPct} başarı (< %${thresholdPct}). Önce ek konu çalışması yapıp telafi soru çözün.`;
          } else if (isStudied && (!hasSolved || hasRemainingExact)) {
            reasonType = 'studied_untested';
            priority = 2;
            studiedUntestedCount += 1;
            actionHint = !hasSolved
              ? 'Konu çalışıldı ama henüz soru çözülmedi. Soru bankasından test çözün.'
              : `Konu çalışıldı; havuzda ${comp.remainingPoolTests} test daha bekliyor.`;
          } else if (!isStudied && exactTests.length > 0 && !hasSolved) {
            reasonType = 'unstudied_with_tests';
            priority = 3;
            unstudiedWithTestsCount += 1;
            actionHint = `Sahip olduğunuz kaynaklarda ${exactTests.length} hazır test var. Konu çalışıp testi tamamlayın.`;
          }

          if (!reasonType) return;

          items.push({
            id: `rem_${item.topicKey}`,
            reasonType,
            priority,
            actionHint,
            subject: subj,
            theme,
            unit,
            topicName: item.topicName,
            topicKey: item.topicKey,
            status: item.status,
            studyMeta: topicStudyMetaMap[item.topicKey] || null,
            topicMetrics: tm,
            completionInfo: comp,
            matches: item.matches,
            hasReadyTests
          });
        });
      });
    });
  });

  items.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.reasonType === 'low_score' && b.reasonType === 'low_score') {
      return (a.topicMetrics?.successPct ?? 100) - (b.topicMetrics?.successPct ?? 100);
    }
    return 0;
  });

  return {
    items,
    counts: {
      lowScore: lowScoreCount,
      studiedUntested: studiedUntestedCount,
      unstudiedWithTests: unstudiedWithTestsCount,
      total: items.length
    }
  };
}
