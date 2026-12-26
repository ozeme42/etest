import {
  buildTopicMatrix,
  MATRIX_MIN_QUESTIONS
} from '../../topic-matrix/domain/topicMatrixSelectors';

const ISLAND_THEMES = {
  turkce: {
    gradient: 'from-rose-500 to-pink-600',
    softBg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
    accentText: 'text-rose-600 dark:text-rose-300',
    trailColor: '#f43f5e',
    nodeBg: 'from-rose-500 to-pink-600',
    nodeShadow: 'shadow-[0_6px_0_0_rgba(190,18,60,0.9)]'
  },
  matematik: {
    gradient: 'from-blue-500 to-indigo-600',
    softBg: 'bg-indigo-500/10',
    border: 'border-indigo-500/30',
    accentText: 'text-indigo-600 dark:text-indigo-300',
    trailColor: '#6366f1',
    nodeBg: 'from-blue-500 to-indigo-600',
    nodeShadow: 'shadow-[0_6px_0_0_rgba(55,48,163,0.9)]'
  },
  'fen-bilimleri': {
    gradient: 'from-emerald-500 to-teal-600',
    softBg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    accentText: 'text-emerald-600 dark:text-emerald-300',
    trailColor: '#10b981',
    nodeBg: 'from-emerald-500 to-teal-600',
    nodeShadow: 'shadow-[0_6px_0_0_rgba(4,120,87,0.9)]'
  },
  'sosyal-bilgiler': {
    gradient: 'from-amber-500 to-orange-600',
    softBg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    accentText: 'text-amber-700 dark:text-amber-300',
    trailColor: '#f59e0b',
    nodeBg: 'from-amber-500 to-orange-600',
    nodeShadow: 'shadow-[0_6px_0_0_rgba(180,83,9,0.9)]'
  },
  ingilizce: {
    gradient: 'from-violet-500 to-purple-600',
    softBg: 'bg-violet-500/10',
    border: 'border-violet-500/30',
    accentText: 'text-violet-600 dark:text-violet-300',
    trailColor: '#8b5cf6',
    nodeBg: 'from-violet-500 to-purple-600',
    nodeShadow: 'shadow-[0_6px_0_0_rgba(109,40,217,0.9)]'
  },
  'din-kulturu': {
    gradient: 'from-cyan-500 to-sky-600',
    softBg: 'bg-cyan-500/10',
    border: 'border-cyan-500/30',
    accentText: 'text-cyan-700 dark:text-cyan-300',
    trailColor: '#06b6d4',
    nodeBg: 'from-cyan-500 to-sky-600',
    nodeShadow: 'shadow-[0_6px_0_0_rgba(14,116,144,0.9)]'
  }
};

const DEFAULT_THEME = ISLAND_THEMES.matematik;

export function getPlayerAdventureRank(totalStars = 0) {
  if (totalStars >= 90) return { title: 'Büyük Şampiyon', icon: '👑', nextAt: null };
  if (totalStars >= 60) return { title: 'Tema Ustası', icon: '🏆', nextAt: 90 };
  if (totalStars >= 35) return { title: 'Bilgi Avcısı', icon: '🚀', nextAt: 60 };
  if (totalStars >= 12) return { title: 'Yıldız Kâşif', icon: '⭐', nextAt: 35 };
  return { title: 'Kâşif Adayı', icon: '🌱', nextAt: 12 };
}

function stripThemePrefix(name = '') {
  return String(name || '').replace(/^\d+\.\s*(Tema|Ünite|Öğrenme\s+Alanı)\s*:\s*/i, '').trim() || String(name || '');
}

/**
 * Builds the Duolingo / Elifba Macerası style islands & S-curve stages
 * directly from buildTopicMatrix + global_topic_matrix_config_store.
 * Soft-lock: every stage is accessible; the first unfinished stage glows as recommended.
 */
export function buildAdventureWorld({
  student,
  coachingProfile = null,
  books = [],
  bookTests = [],
  submissions = [],
  users = [],
  matrixConfig = null
}) {
  const matrix = buildTopicMatrix({
    student,
    coachingProfile,
    books,
    bookTests,
    submissions,
    users,
    matrixConfig
  });

  let totalStars = 0;
  let maxStars = 0;
  let completedStages = 0;
  let totalStages = 0;
  let totalXp = 0;
  let weakStagesCount = 0;

  const islands = matrix.subjects.map((subj) => {
    const theme = ISLAND_THEMES[subj.canon] || DEFAULT_THEME;
    let islandStars = 0;
    let islandMaxStars = 0;
    let islandCompleted = 0;
    let recommendedFound = false;

    const stages = subj.themes.map((t, idx) => {
      const hasAnyActivity = t.studiedCount > 0 || t.studyingCount > 0 || t.totalQuestions > 0;
      const learnDone = t.totalSubTopics > 0 && t.studiedCount >= t.totalSubTopics;
      const reinforceDone = t.totalTests > 0 ? t.totalQuestions >= MATRIX_MIN_QUESTIONS : learnDone;
      const examPassed =
        t.level.key === 'mastered' || (t.totalTests === 0 && learnDone);

      let stars = 0;
      if (t.level.key === 'mastered' || (t.totalTests === 0 && learnDone)) stars = 3;
      else if (t.level.key === 'developing') stars = 2;
      else if (t.level.key === 'weak' || hasAnyActivity) stars = 1;

      const stageState =
        stars === 3
          ? 'mastered'
          : t.level.key === 'weak'
            ? 'weak'
            : hasAnyActivity
              ? 'in_progress'
              : 'ready';

      const isRecommended = !examPassed && !recommendedFound;
      if (isRecommended) recommendedFound = true;

      // Build Mini-Rounds grouped by book (bookPriority order preserved)
      const miniRounds = (t.booksGrouped || []).map((bg, rIdx) => {
        const solvedInRound = bg.tests.filter((x) => x.isCompleted).length;
        const totalInRound = bg.tests.length;
        const nextTest = bg.tests.find((x) => !x.isCompleted) || null;
        const roundCorrect = bg.tests.reduce((a, x) => a + (x.correct || 0), 0);
        const roundWrong = bg.tests.reduce((a, x) => a + (x.wrong || 0), 0);
        const roundGraded = roundCorrect + roundWrong;
        const roundPct = roundGraded > 0 ? Math.round((roundCorrect / roundGraded) * 100) : null;

        return {
          roundIndex: rIdx + 1,
          bookId: bg.bookId,
          bookTitle: bg.bookTitle,
          bookPublisher: bg.bookPublisher,
          tests: bg.tests,
          solvedCount: solvedInRound,
          totalCount: totalInRound,
          progressPct: totalInRound > 0 ? Math.round((solvedInRound / totalInRound) * 100) : 0,
          isDone: totalInRound > 0 && solvedInRound >= totalInRound,
          accuracyPct: roundPct,
          nextTest
        };
      });

      const xp =
        t.studiedCount * 10 +
        t.correct * 5 +
        t.solvedTests * 15 +
        (stars === 3 ? 60 : stars === 2 ? 25 : 0);

      islandStars += stars;
      islandMaxStars += 3;
      if (stars === 3) islandCompleted += 1;
      if (t.level.key === 'weak') weakStagesCount += 1;

      totalStars += stars;
      maxStars += 3;
      if (stars === 3) completedStages += 1;
      totalStages += 1;
      totalXp += xp;

      return {
        ...t,
        stepNumber: idx + 1,
        shortTitle: stripThemePrefix(t.name),
        learnDone,
        reinforceDone,
        examPassed,
        stars,
        stageState,
        isRecommended,
        isSoftAccessible: true,
        miniRounds,
        xp
      };
    });

    const recommendedStage = stages.find((s) => s.isRecommended) || stages[0] || null;
    const weakestStage =
      stages
        .filter((s) => s.level.key === 'weak')
        .sort((a, b) => (a.accuracyPct ?? 0) - (b.accuracyPct ?? 0))[0] || null;

    return {
      id: subj.id,
      canon: subj.canon,
      name: subj.name,
      emoji: subj.emoji,
      theme,
      stages,
      totalStages: stages.length,
      completedStages: islandCompleted,
      stars: islandStars,
      maxStars: islandMaxStars,
      weakCount: subj.weakCount,
      studyPct: subj.studyPct,
      totalQuestions: subj.totalQuestions,
      accuracyPct: subj.accuracyPct,
      recommendedStage,
      weakestStage
    };
  });

  return {
    islands,
    availableBooksCatalog: matrix.availableBooksCatalog,
    allBookTopics: matrix.allBookTopics,
    matrixSubjects: matrix.subjects,
    summary: {
      totalStars,
      maxStars,
      completedStages,
      totalStages,
      weakStagesCount,
      totalXp,
      rank: getPlayerAdventureRank(totalStars),
      totalQuestions: matrix.stats.totalQuestions,
      overallAccuracyPct: matrix.stats.overallAccuracyPct
    }
  };
}

export function computeAdventureBadges(world) {
  if (!world || !Array.isArray(world.islands) || !world.summary) return [];
  const { islands, summary } = world;
  const allStages = islands.flatMap((i) => i.stages || []);
  const studiedAny = allStages.some((s) => s.studiedCount > 0);
  const completedAnyStudyTheme = allStages.some((s) => s.learnDone);
  const masteredCount = summary.completedStages || 0;
  const totalQ = summary.totalQuestions || 0;
  const totalStars = summary.totalStars || 0;
  const totalXp = summary.totalXp || 0;

  const coreBadges = [
    {
      id: 'first-step',
      icon: '🌱',
      title: 'İlk Adım',
      desc: 'Herhangi bir konuda ilk çalışmayı veya soruyu tamamla.',
      unlocked: studiedAny || totalQ > 0,
      progressLabel: studiedAny || totalQ > 0 ? 'Açıldı' : '0/1',
      tone: 'emerald'
    },
    {
      id: 'topic-explorer',
      icon: '📘',
      title: 'Konu Kâşifi',
      desc: 'En az 1 adımın tüm alt konularını çalışıldı olarak işaretle.',
      unlocked: completedAnyStudyTheme,
      progressLabel: completedAnyStudyTheme ? 'Açıldı' : '0/1 adım',
      tone: 'indigo'
    },
    {
      id: 'question-100',
      icon: '🎯',
      title: '100 Soru Kulübü',
      desc: 'Toplamda 100 soru çöz.',
      unlocked: totalQ >= 100,
      progressLabel: `${Math.min(totalQ, 100)}/100`,
      tone: 'sky'
    },
    {
      id: 'question-500',
      icon: '🔥',
      title: 'Soru Şampiyonu',
      desc: 'Toplamda 500 soru çöz.',
      unlocked: totalQ >= 500,
      progressLabel: `${Math.min(totalQ, 500)}/500`,
      tone: 'amber'
    },
    {
      id: 'first-mastery',
      icon: '🏅',
      title: 'İlk Ustalık',
      desc: 'En az 1 adımda 3 yıldız (≥%85) kazan.',
      unlocked: masteredCount >= 1,
      progressLabel: `${Math.min(masteredCount, 1)}/1 adım`,
      tone: 'amber'
    },
    {
      id: 'mastery-5',
      icon: '🏆',
      title: 'Ustalık Koleksiyoncusu',
      desc: '5 farklı adımda 3 yıldız kazan.',
      unlocked: masteredCount >= 5,
      progressLabel: `${Math.min(masteredCount, 5)}/5 adım`,
      tone: 'violet'
    },
    {
      id: 'star-30',
      icon: '⭐',
      title: 'Yıldız Yağmuru',
      desc: 'Toplamda 30 yıldız topla.',
      unlocked: totalStars >= 30,
      progressLabel: `${Math.min(totalStars, 30)}/30 ⭐`,
      tone: 'amber'
    },
    {
      id: 'xp-1000',
      icon: '⚡',
      title: 'Bilgi Fırtınası',
      desc: '1.000 XP barajını geç.',
      unlocked: totalXp >= 1000,
      progressLabel: `${Math.min(totalXp, 1000)}/1000 XP`,
      tone: 'rose'
    }
  ];

  const islandBadges = islands.map((isl) => {
    const isIslandMastered = isl.totalStages > 0 && isl.completedStages >= isl.totalStages;
    return {
      id: `island-${isl.canon}`,
      icon: isl.emoji || '🏝️',
      title: `${isl.name} Hâkimi`,
      desc: `${isl.name} adasındaki tüm adımlarda 3 yıldız kazan.`,
      unlocked: isIslandMastered,
      progressLabel: `${isl.completedStages}/${isl.totalStages} adım`,
      tone: 'emerald'
    };
  });

  return [...coreBadges, ...islandBadges];
}
