import {
  cancelDailyStudyReminder,
  cancelWeeklyReportReminder,
  scheduleDailyStudyReminder,
  scheduleWeeklyReportReminder
} from '../services/nativeMobileService';

export const STUDY_REMINDER_STORAGE_KEY = 'etest_study_reminder_v1';

// Pazar karnesi: her Pazar akşamı haftalık gelişim karnesi hazır olduğunda.
export const WEEKLY_REPORT_REMINDER_TIME = { hour: 19, minute: 0 };

export const DEFAULT_STUDY_REMINDER = {
  enabled: false,
  hour: 20,
  minute: 0,
  lastNotifiedDate: '',
  weeklyReportEnabled: false,
  lastWeeklyReportKey: '',
  reviewReminderEnabled: false,
  lastReviewNotifiedDate: ''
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
      lastNotifiedDate: typeof parsed?.lastNotifiedDate === 'string' ? parsed.lastNotifiedDate : '',
      weeklyReportEnabled: Boolean(parsed?.weeklyReportEnabled),
      lastWeeklyReportKey:
        typeof parsed?.lastWeeklyReportKey === 'string' ? parsed.lastWeeklyReportKey : '',
      reviewReminderEnabled: Boolean(parsed?.reviewReminderEnabled),
      lastReviewNotifiedDate:
        typeof parsed?.lastReviewNotifiedDate === 'string' ? parsed.lastReviewNotifiedDate : ''
    };
  } catch {
    return { ...DEFAULT_STUDY_REMINDER };
  }
}

export function hasAnyReminderEnabled(settings = getStudyReminderSettings()) {
  return Boolean(
    settings?.enabled || settings?.weeklyReportEnabled || settings?.reviewReminderEnabled
  );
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
    lastNotifiedDate: resetLastNotified ? '' : prev.lastNotifiedDate,
    weeklyReportEnabled:
      next?.weeklyReportEnabled === undefined
        ? prev.weeklyReportEnabled
        : Boolean(next.weeklyReportEnabled),
    lastWeeklyReportKey: prev.lastWeeklyReportKey,
    reviewReminderEnabled:
      next?.reviewReminderEnabled === undefined
        ? prev.reviewReminderEnabled
        : Boolean(next.reviewReminderEnabled),
    lastReviewNotifiedDate: prev.lastReviewNotifiedDate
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
 * Saves the reminder settings, asks for notification permission on explicit user action
 * and syncs the native local notifications (daily study + Sunday report card).
 */
export async function applyStudyReminder(settings) {
  const saved = saveStudyReminderSettings(settings, { resetLastNotified: true });
  if (hasAnyReminderEnabled(saved)) {
    const permission = await requestReminderPermission();
    if (saved.enabled) {
      await scheduleDailyStudyReminder(saved.hour, saved.minute);
    } else {
      await cancelDailyStudyReminder();
    }
    if (saved.weeklyReportEnabled) {
      await scheduleWeeklyReportReminder(
        WEEKLY_REPORT_REMINDER_TIME.hour,
        WEEKLY_REPORT_REMINDER_TIME.minute
      );
    } else {
      await cancelWeeklyReportReminder();
    }
    return { settings: saved, permission };
  }
  await cancelDailyStudyReminder();
  await cancelWeeklyReportReminder();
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

function markReminderNotified(patch) {
  const current = getStudyReminderSettings();
  const next = { ...current, ...patch };
  try {
    localStorage.setItem(STUDY_REMINDER_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures.
  }
  return next;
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
  markReminderNotified({ lastNotifiedDate: todayKey });
  return { settings, todayKey };
}

/**
 * Pazar karnesi hatırlatıcısı: Pazar günü belirlenen saatten sonra günde bir kez tetiklenir.
 */
export function checkWeeklyReportReminderDue(now = new Date()) {
  const settings = getStudyReminderSettings();
  if (!settings.weeklyReportEnabled) return null;
  if (now.getDay() !== 0) return null;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes =
    WEEKLY_REPORT_REMINDER_TIME.hour * 60 + WEEKLY_REPORT_REMINDER_TIME.minute;
  if (nowMinutes < targetMinutes) return null;
  const todayKey = getLocalDateKey(now);
  if (settings.lastWeeklyReportKey === todayKey) return null;
  markReminderNotified({ lastWeeklyReportKey: todayKey });
  return {
    todayKey,
    timeLabel: formatReminderTime(
      WEEKLY_REPORT_REMINDER_TIME.hour,
      WEEKLY_REPORT_REMINDER_TIME.minute
    )
  };
}

/**
 * Tekrar zamanı hatırlatıcısı: tekrar zamanı gelen soru varsa gün içinde bir kez tetiklenir.
 */
export function checkReviewReminderDue(dueCount = 0, now = new Date()) {
  const settings = getStudyReminderSettings();
  if (!settings.reviewReminderEnabled) return null;
  const count = Math.max(0, Math.floor(Number(dueCount) || 0));
  if (count <= 0) return null;
  const todayKey = getLocalDateKey(now);
  if (settings.lastReviewNotifiedDate === todayKey) return null;
  markReminderNotified({ lastReviewNotifiedDate: todayKey });
  return { dueCount: count, todayKey };
}
