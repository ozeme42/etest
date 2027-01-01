import { extractSubStats, getSubTimestamp } from '../../../utils/dersligPoolHelpers';

export const COACH_THRESHOLD_PCT = 70;

export const COACH_STAGE_META = {
  remediate: {
    key: 'remediate',
    label: 'Eksik giderme',
    badge: 'Eksik',
    tone: 'rose'
  },
  practice: {
    key: 'practice',
    label: 'Test çöz',
    badge: 'Test bekliyor',
    tone: 'amber'
  },
  study: {
    key: 'study',
    label: 'Konu çalış',
    badge: 'Çalışılmadı',
    tone: 'indigo'
  },
  done: {
    key: 'done',
    label: 'Tamamlandı',
    badge: 'Tamamlandı',
    tone: 'emerald'
  }
};

function getLatestSubmissionInfo(topicMetrics) {
  const subs = Array.isArray(topicMetrics?.submissions) ? topicMetrics.submissions : [];
  if (subs.length === 0) return { lastPct: null, lastSubmissionAt: 0 };
  let latest = null;
  let latestTs = 0;
  subs.forEach((sub) => {
    const ts = getSubTimestamp(sub);
    if (!latest || ts > latestTs) {
      latest = sub;
      latestTs = ts;
    }
  });
  const stats = latest ? extractSubStats(latest) : null;
  return {
    lastPct: stats?.pct ?? null,
    lastSubmissionAt: latestTs
  };
}

function parseTimeMs(value) {
  if (!value) return 0;
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

/**
 * Yol haritası konularını koç kuyruğuna dönüştürür.
 * Sıralama: eksikler (düşük başarı → tekrar → telafi testi), test bekleyenler,
 * ardından yol haritası sırasıyla çalışılmamış konular.
 */
export function buildCoachPlan({
  subjects = [],
  topicStudyMetaMap = {},
  thresholdPct = COACH_THRESHOLD_PCT,
  source = null
} = {}) {
  const items = [];
  const sourceKey = source?.key || 'roadmap';
  const sourceLabel = source?.label || 'Yol haritası';
  const sourceTone = source?.tone || 'indigo';
  let orderCounter = 0;

  (subjects || []).forEach((subject) => {
    (subject.themes || []).forEach((theme) => {
      (theme.units || []).forEach((unit) => {
        (unit.enrichedTopics || []).forEach((topic) => {
          orderCounter += 1;
          const topicKey = String(topic.topicKey || '');
          const meta = topicStudyMetaMap?.[topicKey] || {};
          const status = topic.status || meta.status || 'pending';
          const studied = status === 'studied';
          const topicMetrics = topic.topicMetrics || {};
          const tests = Array.isArray(topic.tests) ? topic.tests : [];
          const hasTests = tests.length > 0;
          const solvedTests = tests.filter((t) => t.solved).length;
          const hasSolved = (topicMetrics.solvedCount || 0) > 0 || solvedTests > 0;
          const { lastPct, lastSubmissionAt } = getLatestSubmissionInfo(topicMetrics);
          const evaluationPct = lastPct ?? topicMetrics.successPct ?? null;

          const isGap =
            hasSolved && evaluationPct !== null && Number(evaluationPct) < Number(thresholdPct);

          const remedialAtMs = parseTimeMs(meta.remedialAt);
          const remediatedSinceLastTest =
            Boolean(remedialAtMs) && (!lastSubmissionAt || remedialAtMs > lastSubmissionAt);

          let stage = 'done';
          let reasonType = 'done';
          if (isGap) {
            reasonType = 'low_score';
            if (studied && remediatedSinceLastTest) {
              stage = 'practice';
            } else {
              stage = 'remediate';
            }
          } else if (!studied) {
            reasonType = 'not_studied';
            stage = 'study';
          } else if (hasTests && !hasSolved) {
            reasonType = 'studied_untested';
            stage = 'practice';
          } else if (hasSolved && evaluationPct !== null && Number(evaluationPct) < Number(thresholdPct)) {
            reasonType = 'low_score';
            stage = remediatedSinceLastTest ? 'practice' : 'remediate';
          } else {
            reasonType = 'done';
            stage = 'done';
          }

          let priority = 50;
          if (isGap || reasonType === 'low_score') {
            priority = stage === 'remediate' ? 10 : 15;
          } else if (studied && hasTests && !hasSolved) {
            priority = 20;
          } else if (!studied) {
            priority = 30;
          } else {
            priority = 90;
          }

          const unsolvedTests = tests.filter((t) => !t.solved);
          const nextTest = unsolvedTests[0] || tests[0] || null;
          const stageMeta = COACH_STAGE_META[stage] || COACH_STAGE_META.done;

          items.push({
            id: `coach_${topicKey}`,
            track: 'roadmap',
            topicKey,
            title: topic.topicName || '',
            order: orderCounter,
            subject: {
              id: subject.id,
              name: subject.name,
              emoji: subject.emoji || '📚',
              gradient: subject.gradient || '',
              tone: subject.tone || 'indigo'
            },
            themeName: theme.name || '',
            unitId: unit.id,
            unitName: unit.name || '',
            topicName: topic.topicName || '',
            sourceKey,
            sourceLabel,
            sourceTone,
            status,
            studied,
            meta,
            tests,
            nextTest,
            hasTests,
            hasSolved,
            solvedTests,
            totalTests: tests.length,
            solvedCount: topicMetrics.solvedCount || 0,
            overallPct: topicMetrics.successPct ?? null,
            lastPct,
            evaluationPct,
            lastSubmissionAt: lastSubmissionAt || null,
            isGap,
            reasonType,
            stage,
            stageLabel: stageMeta.label,
            stageBadge: stageMeta.badge,
            stageTone: stageMeta.tone,
            priority
          });
        });
      });
    });
  });

  const activeItems = items.filter((it) => it.stage !== 'done');

  activeItems.sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;
    if (a.priority <= 15 && b.priority <= 15) {
      const pa = a.evaluationPct ?? 100;
      const pb = b.evaluationPct ?? 100;
      if (pa !== pb) return pa - pb;
    }
    return a.order - b.order;
  });

  const queueRankByKey = new Map();
  activeItems.forEach((it, idx) => {
    queueRankByKey.set(it.topicKey, idx + 1);
  });
  items.forEach((it) => {
    it.queueRank = queueRankByKey.get(it.topicKey) || null;
  });

  const gapItems = items.filter((it) => it.isGap);
  const studiedCount = items.filter((it) => it.studied).length;
  const doneCount = items.filter((it) => it.stage === 'done').length;
  const testedCount = items.filter((it) => it.hasSolved).length;
  const practiceWaitingCount = items.filter(
    (it) => it.studied && it.hasTests && !it.hasSolved && !it.isGap
  ).length;
  const totalTestsAvailable = items.reduce((sum, it) => sum + it.totalTests, 0);
  const solvedTestsCount = items.reduce((sum, it) => sum + it.solvedTests, 0);

  return {
    items,
    queue: activeItems,
    gapItems,
    thresholdPct,
    stats: {
      totalTopics: items.length,
      studiedCount,
      doneCount,
      testedCount,
      practiceWaitingCount,
      gapCount: gapItems.length,
      queueCount: activeItems.length,
      totalTestsAvailable,
      solvedTestsCount,
      progressPct: items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0,
      studyPct: items.length > 0 ? Math.round((studiedCount / items.length) * 100) : 0
    }
  };
}
