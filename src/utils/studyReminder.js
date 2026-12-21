import {
  cancelDailyStudyReminder,
  scheduleDailyStudyReminder
} from '../services/nativeMobileService';

export const STUDY_REMINDER_STORAGE_KEY = 'etest_study_reminder_v1';

export const DEFAULT_STUDY_REMINDER = {
  enabled: false,
  hour: 20,
  minute: 0,
  lastNotifiedDate: ''
};

const pad2 = (n) => String(n).padStart(2, '0');

export function formatReminderTime(hour, minute) {
  const h = Number(hour);
  const m = Number(minute);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return '20:00';
  return `${pad2(Math.min(23, Math.max(0, Math.round(h))))}:${pad2(Math.min(59, Math.max(0, Math.round(m))))}`;
}

export function getStudyReminderSettings() {
  try {
    const raw = localStorage.getItem(STUDY_REMINDER_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STUDY_REMINDER };
    const parsed = JSON.parse(raw);
    const hour = Number.isFinite(Number(parsed?.hour))
      ? Math.min(23, Math.max(0, Math.round(Number(parsed.hour))))
      : DEFAULT_STUDY_REMINDER.hour;
    const minute = Number.isFinite(Number(parsed?.minute))
      ? Math.min(59, Math.max(0, Math.round(Number(parsed.minute))))
      : DEFAULT_STUDY_REMINDER.minute;
    return {
      enabled: Boolean(parsed?.enabled),
      hour,
      minute,
      lastNotifiedDate: typeof parsed?.lastNotifiedDate === 'string' ? parsed.lastNotifiedDate : ''
    };
  } catch {
    return { ...DEFAULT_STUDY_REMINDER };
  }
}

export function saveStudyReminderSettings(next, { resetLastNotified = false } = {}) {
  const prev = getStudyReminderSettings();
  const merged = {
    enabled: Boolean(next?.enabled),
    hour: Number.isFinite(Number(next?.hour))
      ? Math.min(23, Math.max(0, Math.round(Number(next.hour))))
      : prev.hour,
    minute: Number.isFinite(Number(next?.minute))
      ? Math.min(59, Math.max(0, Math.round(Number(next.minute))))
      : prev.minute,
    lastNotifiedDate: resetLastNotified ? '' : prev.lastNotifiedDate
  };
  try {
    localStorage.setItem(STUDY_REMINDER_STORAGE_KEY, JSON.stringify(merged));
  } catch {
    // Storage may be unavailable; the reminder still schedules for this session.
  }
  window.dispatchEvent(new CustomEvent('study_reminder_updated', { detail: merged }));
  return merged;
}

export function getReminderPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return window.Notification.permission;
}

export async function requestReminderPermission() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (window.Notification.permission === 'granted') return 'granted';
  if (window.Notification.permission === 'denied') return 'denied';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return 'unsupported';
  }
}

/**
 * Saves the reminder setting, asks for notification permission on explicit user action
 * and syncs the native daily local notification.
 */
export async function applyStudyReminder(settings) {
  const saved = saveStudyReminderSettings(settings, { resetLastNotified: true });
  if (saved.enabled) {
    const permission = await requestReminderPermission();
    await scheduleDailyStudyReminder(saved.hour, saved.minute);
    return { settings: saved, permission };
  }
  await cancelDailyStudyReminder();
  return { settings: saved, permission: getReminderPermission() };
}

/**
 * Reads the current settings and returns the next reminder date.
 */
export function getNextReminderDate(settings = getStudyReminderSettings()) {
  const now = new Date();
  const next = new Date(now);
  next.setHours(settings.hour, settings.minute, 0, 0);
  if (next.getTime() <= now.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

export function describeReminderSchedule(settings) {
  if (!settings?.enabled) return 'Kapalı';
  const next = getNextReminderDate(settings);
  const today = new Date();
  const isToday = next.toDateString() === today.toDateString();
  const dayLabel = isToday
    ? 'Bugün'
    : next.toDateString() === new Date(today.getTime() + 86400000).toDateString()
      ? 'Yarın'
      : next.toLocaleDateString('tr-TR', { weekday: 'short' });
  return `${dayLabel} ${formatReminderTime(settings.hour, settings.minute)}`;
}

export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Fires the reminder once per day if the local clock matches the saved time.
 * Returns true when a reminder was triggered.
 */
export function checkStudyReminderDue() {
  const settings = getStudyReminderSettings();
  if (!settings.enabled) return false;
  const now = new Date();
  if (now.getHours() !== settings.hour || now.getMinutes() !== settings.minute) return false;
  const todayKey = getLocalDateKey(now);
  if (settings.lastNotifiedDate === todayKey) return false;
  try {
    const stored = JSON.parse(localStorage.getItem(STUDY_REMINDER_STORAGE_KEY) || '{}');
    localStorage.setItem(
      STUDY_REMINDER_STORAGE_KEY,
      JSON.stringify({ ...stored, ...settings, lastNotifiedDate: todayKey })
    );
  } catch {
    // Ignore storage failures.
  }
  return { settings, todayKey };
}
