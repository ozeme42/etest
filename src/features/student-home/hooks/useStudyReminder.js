import { useCallback, useEffect, useState } from 'react';
import {
  applyStudyReminder,
  describeReminderSchedule,
  getReminderPermission,
  getStudyReminderSettings,
  hasAnyReminderEnabled
} from '../../../utils/studyReminder';

/**
 * Günlük çalışma hatırlatıcısı ayarlarını okur, kaydeder ve izin durumunu takip eder.
 */
export default function useStudyReminder() {
  const [settings, setSettings] = useState(() => getStudyReminderSettings());
  const [permission, setPermission] = useState(() => getReminderPermission());

  useEffect(() => {
    const sync = (event) => {
      if (event?.detail) {
        setSettings(event.detail);
      } else {
        setSettings(getStudyReminderSettings());
      }
      setPermission(getReminderPermission());
    };
    window.addEventListener('study_reminder_updated', sync);
    return () => window.removeEventListener('study_reminder_updated', sync);
  }, []);

  const saveReminder = useCallback(async (next) => {
    const result = await applyStudyReminder(next);
    setSettings(result.settings);
    setPermission(result.permission);
    return result;
  }, []);

  return {
    settings,
    permission,
    saveReminder,
    anyEnabled: hasAnyReminderEnabled(settings),
    scheduleLabel: describeReminderSchedule(settings)
  };
}
