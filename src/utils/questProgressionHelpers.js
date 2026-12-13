export const QUEST_XP_PER_LEVEL = 120;

const LEVEL_TITLES = [
  'Çırak Kaşif',
  'Bilgi Avcısı',
  'Konu Ustası',
  'Aşama Lideri',
  'Süper Bilge',
  'Efsane Şampiyon'
];

export function getQuestLevelMeta(totalXp = 0) {
  const level = Math.max(1, Math.floor(totalXp / QUEST_XP_PER_LEVEL) + 1);
  const xpIntoLevel = totalXp % QUEST_XP_PER_LEVEL;
  const pctInLevel = Math.round((xpIntoLevel / QUEST_XP_PER_LEVEL) * 100);
  const titleIdx = Math.min(LEVEL_TITLES.length - 1, level - 1);
  return {
    level,
    title: LEVEL_TITLES[titleIdx],
    totalXp,
    xpIntoLevel,
    xpPerLevel: QUEST_XP_PER_LEVEL,
    pctInLevel
  };
}

/**
 * Computes XP and 0..3 star rating for a single enriched subtopic.
 */
export function computeTopicQuestMeta(item) {
  if (!item) return { xp: 0, stars: 0, isCompleted: false, needsRemedial: false };
  const isStudied = item.status === 'studied';
  const tm = item.topicMetrics || { solvedCount: 0, successPct: null };
  const hasSolved = (tm.solvedCount || 0) > 0;
  const pct = tm.successPct;

  let xp = 0;
  if (isStudied) xp += 20;
  if (hasSolved) {
    xp += 30;
    if (pct !== null && pct >= 85) xp += 20;
    else if (pct !== null && pct >= 65) xp += 10;
  }

  let stars = 0;
  if (hasSolved && pct !== null && pct >= 85) stars = 3;
  else if ((hasSolved && pct !== null && pct >= 65) || (isStudied && hasSolved)) stars = 2;
  else if (isStudied || hasSolved) stars = 1;

  const needsRemedial = hasSolved && pct !== null && pct < 70;
  const isCompleted = isStudied || (hasSolved && !needsRemedial);

  return { xp, stars, isCompleted, needsRemedial };
}

/**
 * Computes total XP, level, stars, and per-subject quest metrics across all subjects.
 */
export function computeQuestSummary(enrichedSubjects = []) {
  let totalXp = 0;
  let totalStars = 0;
  let completedTopics = 0;
  let totalTopics = 0;
  let masteredUnits = 0;
  let totalUnits = 0;
  const perSubject = {};

  (enrichedSubjects || []).forEach((subj) => {
    let sXp = 0;
    let sStars = 0;
    let sCompleted = 0;
    let sTopics = 0;
    let sMasteredUnits = 0;
    let sUnits = 0;

    (subj.themes || []).forEach((theme) => {
      (theme.units || []).forEach((unit) => {
        sUnits += 1;
        totalUnits += 1;
        let uCompleted = 0;
        const uTopics = unit.enrichedTopics || [];
        uTopics.forEach((item) => {
          sTopics += 1;
          totalTopics += 1;
          const qm = computeTopicQuestMeta(item);
          sXp += qm.xp;
          totalXp += qm.xp;
          sStars += qm.stars;
          totalStars += qm.stars;
          if (qm.isCompleted) {
            sCompleted += 1;
            completedTopics += 1;
            uCompleted += 1;
          }
        });
        if (uTopics.length > 0 && uCompleted === uTopics.length) {
          sMasteredUnits += 1;
          masteredUnits += 1;
        }
      });
    });

    perSubject[subj.id] = {
      xp: sXp,
      stars: sStars,
      completedTopics: sCompleted,
      totalTopics: sTopics,
      masteredUnits: sMasteredUnits,
      totalUnits: sUnits,
      levelInfo: getQuestLevelMeta(sXp)
    };
  });

  return {
    levelInfo: getQuestLevelMeta(totalXp),
    totalXp,
    totalStars,
    completedTopics,
    totalTopics,
    masteredUnits,
    totalUnits,
    perSubject
  };
}
