import { getTurkeyToday } from './dateHelpers';

const DAYS_KEYS = ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'];

export const getTodayDayShortKey = () => {
  const idx = new Date().getDay();
  return idx === 0 ? 'Paz' : DAYS_KEYS[idx - 1];
};

const emptyDays = () => DAYS_KEYS.reduce((acc, d) => ({ ...acc, [d]: false }), {});

export const KIDS_STARTER_HABITS = [
  {
    id: 'kid_bag',
    label: 'Çantamı Akşamdan Hazırladım',
    emoji: '🎒',
    category: 'yasam',
    xp: 10,
  },
  {
    id: 'kid_desk',
    label: 'Masanı & Odanı Topladım',
    emoji: '🛏️',
    category: 'yasam',
    xp: 10,
  },
  {
    id: 'kid_read',
    label: '20 Dk Kitap Okudum',
    emoji: '📖',
    category: 'ders',
    xp: 15,
  },
  {
    id: 'kid_study',
    label: 'Günlük Ders & Testimi Yaptım',
    emoji: '📝',
    category: 'ders',
    xp: 20,
  },
  {
    id: 'kid_screen',
    label: 'Akşam Ekranı Zamanında Kapattım',
    emoji: '📵',
    category: 'yasam',
    xp: 15,
  },
  {
    id: 'kid_teeth',
    label: 'Dişlerimi Fırçaladım & Vaktinde Yattım',
    emoji: '🦷',
    category: 'yasam',
    xp: 10,
  },
];

export const createStarterHabitList = () =>
  KIDS_STARTER_HABITS.map((h) => ({
    ...h,
    days: emptyDays(),
    history: {},
  }));

export const DEFAULT_REWARDS_CATALOG = [
  { id: 'rew_film', title: 'Akşam Film & Mısır Seçimi', emoji: '🎬', cost: 80 },
  { id: 'rew_game', title: '+30 Dk Ekstra Oyun / Ekran', emoji: '🎮', cost: 120 },
  { id: 'rew_sweet', title: 'Favori Tatlı / Dondurma Keyfi', emoji: '🍦', cost: 160 },
  { id: 'rew_weekend', title: 'Hafta Sonu Özel Aktivite Seçimi', emoji: '🎡', cost: 280 },
];

export const getHabitDoneOnDate = (habit, dayKey = getTodayDayShortKey(), ymd = getTurkeyToday()) => {
  if (!habit) return false;
  if (habit.history && Object.prototype.hasOwnProperty.call(habit.history, ymd)) {
    return Boolean(habit.history[ymd]);
  }
  return Boolean(habit.days?.[dayKey]);
};

export const calcKidsStarBalance = ({ gamificationXp = 0, profile = {} }) => {
  const kg = profile?.kidsGamification || {};
  const bonusXp = Number(kg.bonusXp || 0);
  const spentXp = Number(kg.spentXp || 0);
  const totalEarned = Math.max(0, Number(gamificationXp || 0) + bonusXp);
  const available = Math.max(0, totalEarned - spentXp);
  return {
    totalEarned,
    bonusXp,
    spentXp,
    available,
  };
};

export const computeDailyRoutineStreak = (habits = []) => {
  if (!Array.isArray(habits) || habits.length === 0) return 0;
  const now = new Date();
  let streak = 0;
  for (let offset = 0; offset < 30; offset++) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const anyHistory = habits.some((h) => Boolean(h?.history?.[ymd]));
    if (anyHistory) {
      streak++;
    } else if (offset === 0) {
      // Today not checked yet does not break yesterday's active streak
      continue;
    } else {
      break;
    }
  }
  return streak;
};
