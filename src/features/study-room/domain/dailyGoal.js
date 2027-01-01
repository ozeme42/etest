export const DEFAULT_DAILY_GOAL = {
  minutes: 40,
  questions: 20,
  tests: 1,
};

export const DAILY_GOAL_LIMITS = {
  minutes: { min: 5, max: 600, step: 5, uiStep: 5, unit: 'dk', label: 'Süre' },
  questions: { min: 0, max: 500, step: 1, uiStep: 5, unit: 'soru', label: 'Soru' },
  tests: { min: 0, max: 20, step: 1, uiStep: 1, unit: 'test', label: 'Test' },
};

export function getDateKey(date = new Date()) {
  try {
    return date.toISOString().split('T')[0];
  } catch {
    return '';
  }
}

export function clampGoalValue(key, value) {
  const limits = DAILY_GOAL_LIMITS[key] || DAILY_GOAL_LIMITS.questions;
  const num = Number(value);
  if (!Number.isFinite(num)) return DEFAULT_DAILY_GOAL[key] ?? limits.min;
  const rounded = limits.step > 1 ? Math.round(num / limits.step) * limits.step : Math.round(num);
  return Math.min(limits.max, Math.max(limits.min, rounded));
}

export function normalizeDailyGoal(raw) {
  const source = raw && typeof raw === 'object' ? raw : {};
  return {
    minutes: clampGoalValue('minutes', source.minutes ?? DEFAULT_DAILY_GOAL.minutes),
    questions: clampGoalValue('questions', source.questions ?? DEFAULT_DAILY_GOAL.questions),
    tests: clampGoalValue('tests', source.tests ?? DEFAULT_DAILY_GOAL.tests),
  };
}

/**
 * Haftalık/günlük hedeflerden (GoalContext) basit bir günlük çalışma hedefi önerir.
 * Öğrencinin "Günlük" periyotlu Soru ve Dakika hedefleri varsa onları kullanır.
 */
export function buildSuggestedDailyGoal(goals = [], studentId = null) {
  let questions = 0;
  let minutes = 0;

  (Array.isArray(goals) ? goals : []).forEach((goal) => {
    if (!goal) return;
    const goalStudent = goal.studentId ?? goal.student_id;
    if (studentId && goalStudent && String(goalStudent) !== String(studentId)) return;
    if (goal.period !== 'Günlük') return;
    const target = Number(goal.target) || 0;
    if (target <= 0) return;
    if (goal.type === 'Soru') questions += target;
    if (goal.type === 'Dakika') minutes += target;
  });

  return normalizeDailyGoal({
    minutes: minutes > 0 ? minutes : DEFAULT_DAILY_GOAL.minutes,
    questions: questions > 0 ? questions : DEFAULT_DAILY_GOAL.questions,
    tests: DEFAULT_DAILY_GOAL.tests,
  });
}

function percentOf(done, target) {
  if (!target || target <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((done / target) * 100)));
}

export function calculateDailyGoalProgress(goal, stats = {}) {
  const safeGoal = normalizeDailyGoal(goal);
  const minutesDone = Math.max(0, Number(stats.totalMinutes) || 0);
  const questionsDone = Math.max(0, Number(stats.questionsDone) || 0);
  const testsDone = Math.max(0, Number(stats.testsDone) || 0);

  const minutesPct = percentOf(minutesDone, safeGoal.minutes);
  const questionsPct = percentOf(questionsDone, safeGoal.questions);
  const testsPct = percentOf(testsDone, safeGoal.tests);

  const checks = [];
  if (safeGoal.minutes > 0) checks.push(minutesDone >= safeGoal.minutes);
  if (safeGoal.questions > 0) checks.push(questionsDone >= safeGoal.questions);
  if (safeGoal.tests > 0) checks.push(testsDone >= safeGoal.tests);

  const pcts = [minutesPct, questionsPct, testsPct].filter((p) => p !== null);
  const overallPct = pcts.length
    ? Math.round(pcts.reduce((sum, p) => sum + p, 0) / pcts.length)
    : 0;

  return {
    goal: safeGoal,
    minutesDone,
    questionsDone,
    testsDone,
    minutesPct,
    questionsPct,
    testsPct,
    overallPct,
    remainingMinutes: Math.max(0, safeGoal.minutes - minutesDone),
    remainingQuestions: Math.max(0, safeGoal.questions - questionsDone),
    remainingTests: Math.max(0, safeGoal.tests - testsDone),
    isComplete: checks.length > 0 && checks.every(Boolean),
  };
}

export function isDailyGoalComplete(goal, stats = {}) {
  return calculateDailyGoalProgress(goal, stats).isComplete;
}

/**
 * Üst üste hedef tamamlanan gün sayısını hesaplar.
 * Bugün henüz tamamlanmadıysa dünden geriye doğru sayar.
 */
export function computeGoalStreak(history = {}, todayKey = getDateKey()) {
  const records = history && typeof history === 'object' ? history : {};
  if (!todayKey) return 0;

  const cursor = new Date(`${todayKey}T00:00:00.000Z`);
  if (Number.isNaN(cursor.getTime())) return 0;

  if (!records[todayKey]?.completed) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  let streak = 0;
  // Güvenlik sınırı: en fazla 5 yıl geriye bak
  for (let i = 0; i < 1825; i += 1) {
    const key = cursor.toISOString().split('T')[0];
    if (!records[key]?.completed) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}
