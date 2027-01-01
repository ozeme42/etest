export const COACH_DAILY_PLAN_SIZE = 2;

export const COACH_PLAN_PERIODS = [
  { key: 'day', label: 'Günlük', hint: 'Bugün' },
  { key: 'week', label: 'Haftalık', hint: '7 gün' },
  { key: 'month', label: 'Aylık', hint: '4 hafta' }
];

const TR_MONTHS_SHORT = [
  'Oca',
  'Şub',
  'Mar',
  'Nis',
  'May',
  'Haz',
  'Tem',
  'Ağu',
  'Eyl',
  'Eki',
  'Kas',
  'Ara'
];

const TR_WEEKDAYS = [
  'Pazar',
  'Pazartesi',
  'Salı',
  'Çarşamba',
  'Perşembe',
  'Cuma',
  'Cumartesi'
];

function startOfLocalDay(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return startOfLocalDay(new Date());
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function ymd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatCoachShortDate(date) {
  return `${date.getDate()} ${TR_MONTHS_SHORT[date.getMonth()]}`;
}

function summarizeWeekSubjects(items = []) {
  const map = new Map();
  const seenHabits = new Set();
  items.forEach((it) => {
    const key = String(it.subject?.name || it.subject?.id || 'subject');
    if (it.track === 'reading') {
      if (seenHabits.has(key)) return;
      seenHabits.add(key);
    }
    if (!map.has(key)) {
      map.set(key, {
        id: key,
        name: it.subject?.name || 'Ders',
        emoji: it.subject?.emoji || '📚',
        count: 0
      });
    }
    map.get(key).count += 1;
  });
  return Array.from(map.values()).sort((a, b) => b.count - a.count);
}

/**
 * Koç kuyruğundan günlük / haftalık / aylık çalışma planı üretir.
 * Kuyruk hazır sıralı gelir; her güne sıradaki görevler yerleştirilir.
 * Okuma görevi (readingTask) varsa her günün planına eklenir.
 */
export function buildCoachSchedule(
  queue = [],
  { period = 'day', now = new Date(), dailySize = COACH_DAILY_PLAN_SIZE, readingTask = null } = {}
) {
  const ordered = (Array.isArray(queue) ? queue : []).filter(Boolean);
  const capacity = Math.max(1, Number(dailySize) || 1);
  const today = startOfLocalDay(now);
  const dailyReading = readingTask ? [{ ...readingTask, isDailyHabit: true }] : [];

  const dayCount = period === 'day' ? 1 : period === 'week' ? 7 : 28;
  const days = [];
  for (let i = 0; i < dayCount; i += 1) {
    const date = addDays(today, i);
    const items = [
      ...dailyReading,
      ...ordered.slice(i * capacity, (i + 1) * capacity)
    ];
    let relativeLabel = TR_WEEKDAYS[date.getDay()];
    if (i === 0) relativeLabel = 'Bugün';
    else if (i === 1) relativeLabel = 'Yarın';
    days.push({
      key: ymd(date),
      date,
      dateLabel: formatCoachShortDate(date),
      weekdayLabel: TR_WEEKDAYS[date.getDay()],
      relativeLabel,
      isToday: i === 0,
      items
    });
  }

  const weeks = [];
  if (period === 'month') {
    for (let w = 0; w < 4; w += 1) {
      const weekDays = days.slice(w * 7, (w + 1) * 7);
      const items = weekDays.flatMap((d) => d.items);
      const startDate = weekDays[0].date;
      const endDate = weekDays[weekDays.length - 1].date;
      weeks.push({
        key: `week_${w}`,
        index: w,
        label: w === 0 ? 'Bu hafta' : w === 1 ? 'Gelecek hafta' : `${w + 1}. hafta`,
        rangeLabel: `${formatCoachShortDate(startDate)} – ${formatCoachShortDate(endDate)}`,
        startDate,
        endDate,
        days: weekDays,
        items,
        subjectSummary: summarizeWeekSubjects(items)
      });
    }
  }

  const scheduledCount = Math.min(ordered.length, dayCount * capacity);
  return {
    period,
    queueCount: ordered.length,
    dailySize: capacity,
    days,
    weeks,
    today: days[0] || null,
    scheduledCount,
    remainingCount: Math.max(0, ordered.length - scheduledCount)
  };
}
