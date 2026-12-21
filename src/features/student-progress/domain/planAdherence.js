import { getTurkeyYMD } from '../../../utils/dateHelpers';

/**
 * Haftalık plan uyumu metriği.
 * Haftalık programdaki (görev + rutin) tamamlanma durumunu; teslim zamanı gelmiş
 * görevlere göre "plan uyumu" yüzdesine, gecikmiş görev sayısına ve günlük
 * kırılıma çevirir. Hem Gelişim Merkezi haftalık karnesini hem de Hedefler
 * sayfasındaki plan özetini besler.
 */

export const PLAN_DAY_DEFS = [
  { key: 'Pzt', label: 'Pzt' },
  { key: 'Sal', label: 'Sal' },
  { key: 'Çrş', label: 'Çrş' },
  { key: 'Prş', label: 'Prş' },
  { key: 'Cum', label: 'Cum' },
  { key: 'Cts', label: 'Cts' },
  { key: 'Paz', label: 'Paz' }
];

const PLAN_STATUS = {
  none: { key: 'none', label: 'Plan yok', tone: 'slate' },
  upcoming: { key: 'upcoming', label: 'Planlandı', tone: 'sky' },
  'on-track': { key: 'on-track', label: 'Uyumlu', tone: 'emerald' },
  partial: { key: 'partial', label: 'Kısmi', tone: 'amber' },
  behind: { key: 'behind', label: 'Geride', tone: 'rose' }
};

function isRoutineItem(item) {
  if (!item) return false;
  return Boolean(
    item.isDailyHabit ||
      item.isRoutine ||
      item.taskType === 'rutin' ||
      item.subject === 'Rutin'
  );
}

function toCount(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

export function buildPlanAdherence(weekMap = {}, { today = new Date() } = {}) {
  const todayYMD = getTurkeyYMD(today);
  const map = weekMap && typeof weekMap === 'object' ? weekMap : {};

  const days = PLAN_DAY_DEFS.map((def) => {
    const info = map[def.key] || {};
    const items = Array.isArray(info.items) ? info.items : [];
    const total = toCount(info.totalCount, items.length);
    const completed = Math.min(total, toCount(info.completedCount, items.filter((it) => it?.done).length));
    const ymd = info.ymd || null;
    const isPast = Boolean(ymd && ymd < todayYMD);
    const isToday = Boolean(ymd && ymd === todayYMD);
    const isFuture = Boolean(ymd && ymd > todayYMD);

    const routineItems = items.filter(isRoutineItem);
    const routineTotal = routineItems.length;
    const routineCompleted = routineItems.filter((it) => it?.done).length;

    let dayStatus = 'empty';
    if (total > 0) {
      if (completed >= total) dayStatus = 'done';
      else if (isPast) dayStatus = 'missed';
      else if (isToday) dayStatus = completed > 0 ? 'partial' : 'today';
      else dayStatus = 'upcoming';
    }

    return {
      key: def.key,
      label: def.label,
      dayName: info.dayName || def.label,
      dateLabel: info.dateLabel || '',
      ymd,
      total,
      completed,
      pct: total > 0 ? Math.round((completed / total) * 100) : null,
      routineTotal,
      routineCompleted,
      isPast,
      isToday,
      isFuture,
      statusKey: dayStatus
    };
  });

  const sum = (fn) => days.reduce((acc, d) => acc + (fn(d) || 0), 0);
  const total = sum((d) => d.total);
  const completed = sum((d) => d.completed);
  const pastTotal = sum((d) => (d.isPast ? d.total : 0));
  const pastCompleted = sum((d) => (d.isPast ? d.completed : 0));
  const todayTotal = sum((d) => (d.isToday ? d.total : 0));
  const todayCompleted = sum((d) => (d.isToday ? d.completed : 0));
  const dueTotal = pastTotal + todayTotal;
  const dueCompleted = pastCompleted + todayCompleted;
  const overdue = Math.max(0, pastTotal - pastCompleted);
  const routineTotal = sum((d) => d.routineTotal);
  const routineCompleted = sum((d) => d.routineCompleted);
  const todayRoutineTotal = sum((d) => (d.isToday ? d.routineTotal : 0));
  const todayRoutineCompleted = sum((d) => (d.isToday ? d.routineCompleted : 0));
  const plannedDays = days.filter((d) => d.total > 0);
  const completedDays = plannedDays.filter((d) => d.completed >= d.total);

  const pct = total > 0 ? Math.round((completed / total) * 100) : null;
  const duePct = dueTotal > 0 ? Math.round((dueCompleted / dueTotal) * 100) : null;

  let status = PLAN_STATUS.none;
  if (total > 0) {
    if (dueTotal === 0) {
      status = PLAN_STATUS.upcoming;
    } else if (overdue === 0 && duePct != null && duePct >= 85) {
      status = PLAN_STATUS['on-track'];
    } else if (duePct != null && duePct >= 60) {
      status = PLAN_STATUS.partial;
    } else {
      status = PLAN_STATUS.behind;
    }
  }

  return {
    total,
    completed,
    pct,
    remaining: Math.max(0, total - completed),
    dueTotal,
    dueCompleted,
    duePct,
    overdue,
    todayTotal,
    todayCompleted,
    routineTotal,
    routineCompleted,
    todayRoutineTotal,
    todayRoutineCompleted,
    plannedDayCount: plannedDays.length,
    completedDayCount: completedDays.length,
    status,
    hasPlan: total > 0,
    days,
    todayYMD
  };
}

export function getPlanAdherenceStatusLabel(status) {
  if (!status) return PLAN_STATUS.none.label;
  return status.label || PLAN_STATUS.none.label;
}
