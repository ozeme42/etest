import { canonicalSubjectKey, extractKeywords, normalizeTr } from './dersligPoolHelpers';

export const STUDY_SOURCE_TYPES = [
  {
    id: 'derslig',
    label: 'Derslig',
    emoji: '🌐',
    badgeClass: 'border-sky-500/30 bg-sky-500/12 text-sky-600 dark:text-sky-300',
    placeholder: 'https://www.derslig.com/...'
  },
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
    placeholder: 'Opsiyonel PDF/dijital link veya sayfa notu yazın'
  },
  {
    id: 'summary',
    label: 'Ders Özeti',
    emoji: '📝',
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

export function getStudySourceTypeMeta(typeId) {
  return STUDY_SOURCE_TYPES.find((t) => t.id === typeId) || STUDY_SOURCE_TYPES[STUDY_SOURCE_TYPES.length - 1];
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
    const key = `${item.type}_${normalizeTr(item.title)}_${item.url || item.route || item.pageNote || ''}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    list.push(item);
  };

  // 1. Custom resources matching exact topicKey or unit-level scope
  const topicNorm = normalizeTr(topicName || '');
  (customResources || []).forEach((res) => {
    if (!res) return;
    const matchExactTopic = topicKey && res.topicKey && res.topicKey === topicKey;
    const matchUnit = res.scope === 'unit' && unit?.id && String(res.unitId) === String(unit.id);
    const matchTopicName =
      !matchExactTopic &&
      topicNorm &&
      res.topicName &&
      normalizeTr(res.topicName) === topicNorm &&
      (!res.subjectId || canonicalSubjectKey(res.subjectId) === canonicalSubjectKey(subject?.id || subject?.name));
    if (matchExactTopic || matchUnit || matchTopicName) {
      pushUnique({
        ...res,
        isCustom: true
      });
    }
  });

  // 2. Internal SummaryContext matches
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

  // 3. Default Derslig link
  if (unit?.url) {
    pushUnique({
      id: `default_derslig_${unit.id}`,
      type: 'derslig',
      title: `${unit.name} — Derslig Konu Anlatımı`,
      subtitle: topicName ? `Derslig 5/6 · ${topicName}` : 'Derslig Ünite Sayfası',
      url: unit.url,
      isSystemDefault: true
    });
  }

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
