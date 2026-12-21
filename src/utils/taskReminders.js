import { getLocalDateKey } from './studyReminder';

export const TASK_REMINDERS_STORAGE_KEY = 'etest_task_reminders_v1';

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

const pad2 = (n) => String(n).padStart(2, '0');

function readState() {
  try {
    const raw = localStorage.getItem(TASK_REMINDERS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return {
      dateKey: typeof parsed.dateKey === 'string' ? parsed.dateKey : '',
      items: Array.isArray(parsed.items) ? parsed.items : [],
      notified: Array.isArray(parsed.notified) ? parsed.notified : []
    };
  } catch {
    return null;
  }
}

function writeState(state) {
  try {
    localStorage.setItem(TASK_REMINDERS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage may be unavailable; reminders are best-effort.
  }
}

function resolveReminderId(item) {
  return String(
    item?.id ||
      item?.uniqueKey ||
      item?.habitId ||
      `${item?.subject || ''}|${item?.title || item?.topic || item?.text || ''}|${item?.reminderTime || ''}`
  );
}

function resolveReminderTitle(item) {
  return String(
    item?.title ||
      item?.topic ||
      item?.text ||
      item?.name ||
      item?.subject ||
      'Plan görevi'
  ).trim();
}

/**
 * Stores today's pending tasks that have a valid HH:MM reminder time so the
 * global watcher can notify the student when their time arrives.
 */
export function syncTaskReminders(items = [], now = new Date()) {
  const dateKey = getLocalDateKey(now);
  const existing = readState();
  const seen = new Set();
  const nextItems = [];

  (Array.isArray(items) ? items : []).forEach((item) => {
    if (!item || item.done) return;
    const time = String(item.reminderTime || '').trim();
    if (!TIME_RE.test(time)) return;
    const id = resolveReminderId(item);
    if (!id || seen.has(id)) return;
    seen.add(id);
    nextItems.push({ id, title: resolveReminderTitle(item), time });
  });

  const prevNotified =
    existing && existing.dateKey === dateKey ? existing.notified.filter((id) => seen.has(id)) : [];

  const state = { dateKey, items: nextItems, notified: prevNotified };
  writeState(state);
  return state;
}

/**
 * Returns today's task reminders whose time matches the current minute and
 * marks them notified so they only fire once per day.
 */
export function checkDueTaskReminders(now = new Date()) {
  const state = readState();
  if (!state || state.dateKey !== getLocalDateKey(now)) return [];
  const hhmm = `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
  const notified = new Set(state.notified);
  const due = state.items.filter((item) => item.time === hhmm && !notified.has(item.id));
  if (due.length === 0) return [];

  due.forEach((item) => notified.add(item.id));
  writeState({ ...state, notified: Array.from(notified) });
  return due;
}
