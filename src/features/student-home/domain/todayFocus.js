/**
 * "Bugün" odaklı ana sayfa için 3 sayılı özet üretir.
 * - Bugün çözülen soru
 * - Bugün çalışma süresi
 * - Haftalık hedef ilerlemesi (önce görsel hedefler, sonra plan uyumu, en son soru hedefi)
 */

import { MIN_PLAN_ADHERENCE_SAMPLE } from '../../student-progress/domain/developmentReport';

const clampPct = (value) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));

export function buildTodayFocusSummary({
  todaySolvedQuestions = 0,
  todayStudyMinutes = 0,
  weekStudyMinutes = 0,
  weeklySolvedQuestions = 0,
  weeklyGoalPct = null,
  planAdherence = null,
  weeklyQuestionTarget = 150,
  completedToday = 0,
  totalToday = 0
} = {}) {
  const safeTodayQuestions = Math.max(0, Math.round(Number(todaySolvedQuestions) || 0));
  const safeTodayMinutes = Math.max(0, Math.round(Number(todayStudyMinutes) || 0));
  const safeWeekMinutes = Math.max(0, Math.round(Number(weekStudyMinutes) || 0));
  const safeWeeklyQuestions = Math.max(0, Math.round(Number(weeklySolvedQuestions) || 0));
  const safeTotalToday = Math.max(0, Math.round(Number(totalToday) || 0));
  const safeCompletedToday = Math.min(
    safeTotalToday,
    Math.max(0, Math.round(Number(completedToday) || 0))
  );
  const safeQuestionTarget = Math.max(1, Math.round(Number(weeklyQuestionTarget) || 150));

  const hasGoalPct =
    weeklyGoalPct !== null &&
    weeklyGoalPct !== undefined &&
    Number.isFinite(Number(weeklyGoalPct));
  const hasPlanPct =
    Boolean(planAdherence?.hasPlan) &&
    Number(planAdherence.dueTotal) >= MIN_PLAN_ADHERENCE_SAMPLE &&
    planAdherence?.duePct !== null &&
    planAdherence?.duePct !== undefined &&
    Number.isFinite(Number(planAdherence.duePct));

  let weeklySource = 'questionTarget';
  let weeklyPct = clampPct((safeWeeklyQuestions / safeQuestionTarget) * 100);
  let planCompleted = 0;
  let planTotal = 0;

  if (hasGoalPct) {
    weeklySource = 'goal';
    weeklyPct = clampPct(weeklyGoalPct);
  } else if (hasPlanPct) {
    weeklySource = 'plan';
    weeklyPct = clampPct(planAdherence.duePct);
    planCompleted = Math.max(0, Math.round(Number(planAdherence.dueCompleted) || 0));
    planTotal = Math.max(0, Math.round(Number(planAdherence.dueTotal) || 0));
  }

  const taskPct = safeTotalToday > 0 ? clampPct((safeCompletedToday / safeTotalToday) * 100) : 0;

  return {
    todayQuestions: safeTodayQuestions,
    todayMinutes: safeTodayMinutes,
    weekMinutes: safeWeekMinutes,
    weeklyQuestions: safeWeeklyQuestions,
    weeklyPct,
    weeklySource,
    questionTarget: safeQuestionTarget,
    planCompleted,
    planTotal,
    completedToday: safeCompletedToday,
    totalToday: safeTotalToday,
    taskPct
  };
}
