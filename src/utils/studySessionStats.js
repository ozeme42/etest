import { getTurkeyYMD, getTurkeyWeekRange, getTurkeyMonthRange } from './dateHelpers';

/**
 * Çalışma oturumları için ortak tarih/süre yardımcıları.
 * Oturum kayıtları hem localStorage hem Supabase üzerinden gelebilir;
 * bu yüzden alan adlarında esnek davranır.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function getStudySessionDate(session) {
  if (!session) return null;
  const raw =
    session.date ||
    session.sessionDate ||
    session.session_date ||
    session.completedAt ||
    session.createdAt ||
    session.created_at ||
    session.timestamp;
  if (!raw) return null;
  const dt = new Date(raw);
  if (!Number.isNaN(dt.getTime())) {
    return dt.toISOString();
  }
  return String(raw);
}

export function getStudySessionYMD(session) {
  const date = getStudySessionDate(session);
  if (!date) return null;
  return getTurkeyYMD(date);
}

export function getStudySessionDurationSeconds(session) {
  if (!session) return 0;
  const secs = Number(session.durationSeconds ?? session.duration_seconds);
  if (Number.isFinite(secs) && secs > 0) return Math.round(secs);
  const mins = Number(session.durationMinutes ?? session.duration_minutes ?? session.duration);
  if (Number.isFinite(mins) && mins > 0) return Math.round(mins * 60);
  return 0;
}

export function getStudySessionDurationMinutes(session) {
  const secs = getStudySessionDurationSeconds(session);
  if (secs <= 0) return 0;
  return Math.max(1, Math.round(secs / 60));
}

export function normalizeStudySession(raw, fallbackStudentId = '') {
  if (!raw) return null;
  const studentId = String(raw.studentId || raw.student_id || raw.userId || raw.user_id || fallbackStudentId || '').trim();
  if (!studentId) return null;
  const date = getStudySessionDate(raw) || new Date().toISOString();
  const durationSeconds = getStudySessionDurationSeconds(raw);
  const durationMinutes =
    Number(raw.durationMinutes ?? raw.duration_minutes) > 0
      ? Math.round(Number(raw.durationMinutes ?? raw.duration_minutes))
      : getStudySessionDurationMinutes(raw);
  return {
    id: String(raw.id || ''),
    studentId,
    date,
    durationSeconds,
    durationMinutes,
    subject: String(raw.subject || 'Genel'),
    topic: String(raw.topic || ''),
    title: String(raw.title || raw.taskTitle || ''),
    source: String(raw.source || 'pomodoro'),
    questionsSolved: Math.max(0, Number(raw.questionsSolved ?? raw.questions_solved ?? 0) || 0),
    taskId: raw.taskId || raw.task_id || null,
    completed: raw.completed !== false,
    createdAt: raw.createdAt || raw.created_at || date,
  };
}

function addDaysYMD(ymd, days) {
  const [y, m, d] = String(ymd).split('-').map(Number);
  const dt = new Date(y, m - 1, d, 12);
  dt.setDate(dt.getDate() + days);
  return getTurkeyYMD(dt);
}

export function computeStudyTimeStats(sessions = [], refDate = new Date()) {
  const todayYMD = getTurkeyYMD(refDate);
  const { startYMD: weekStart, endYMD: weekEnd } = getTurkeyWeekRange(refDate);
  const { startYMD: monthStart, endYMD: monthEnd } = getTurkeyMonthRange(refDate);
  const prevWeekRef = new Date(new Date(refDate).getTime() - 7 * DAY_MS);
  const { startYMD: prevWeekStart, endYMD: prevWeekEnd } = getTurkeyWeekRange(prevWeekRef);

  const stats = {
    today: 0,
    thisWeek: 0,
    lastWeek: 0,
    thisMonth: 0,
    total: 0,
    activeDaysThisWeek: 0,
    activeDaysTotal: 0,
    sessionCountThisWeek: 0,
    todayMinutes: 0,
    weekMinutes: 0,
  };

  const weekDays = new Set();
  const allDays = new Set();

  (sessions || []).forEach((session) => {
    if (!session || session.completed === false) return;
    const ymd = getStudySessionYMD(session);
    if (!ymd) return;
    const mins = getStudySessionDurationMinutes(session);
    if (mins <= 0) return;

    stats.total += mins;
    allDays.add(ymd);

    if (ymd === todayYMD) {
      stats.today += mins;
      stats.todayMinutes += mins;
    }
    if (ymd >= weekStart && ymd <= weekEnd) {
      stats.thisWeek += mins;
      stats.weekMinutes += mins;
      stats.sessionCountThisWeek += 1;
      weekDays.add(ymd);
    }
    if (ymd >= prevWeekStart && ymd <= prevWeekEnd) {
      stats.lastWeek += mins;
    }
    if (ymd >= monthStart && ymd <= monthEnd) {
      stats.thisMonth += mins;
    }
  });

  stats.activeDaysThisWeek = weekDays.size;
  stats.activeDaysTotal = allDays.size;
  return stats;
}

export function formatStudyMinutes(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (mins < 60) return `${mins} dk`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} sa ${m} dk` : `${h} sa`;
}

export { addDaysYMD };
