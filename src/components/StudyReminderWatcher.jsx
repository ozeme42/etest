import { useEffect } from 'react';
import { showToast } from './ui/Toast';
import { checkStudyReminderDue } from '../utils/studyReminder';
import { checkDueTaskReminders } from '../utils/taskReminders';

function pushSystemNotification(title, body, tag) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (window.Notification.permission !== 'granted') return;
  try {
    const notification = new window.Notification(title, { body, tag });
    notification.onclick = () => {
      try {
        window.focus();
      } catch {
        // Ignore focus failures.
      }
      notification.close();
    };
  } catch {
    // Some browsers block direct Notification construction; in-app toast still fires.
  }
}

/**
 * Öğrenci paneli açıkken günlük çalışma hatırlatıcısını ve
 * hatırlatma saati olan plan görevlerini kontrol eder.
 */
export default function StudyReminderWatcher() {
  useEffect(() => {
    const check = () => {
      try {
        const dueStudy = checkStudyReminderDue();
        if (dueStudy) {
          const body =
            'Bugünkü soru hedefine ulaşmak için birkaç dakikalık çalışma harika bir adım.';
          pushSystemNotification(
            '📚 Günlük Çalışma Hatırlatıcısı',
            body,
            'etest-study-reminder'
          );
          showToast('📚 Çalışma zamanı! Birkaç dakikalık bir adımla devam et.', 'info', 8000);
        }
      } catch {
        // Watcher must never break the app.
      }

      try {
        const dueTasks = checkDueTaskReminders();
        dueTasks.forEach((task) => {
          pushSystemNotification(
            '⏰ Görev hatırlatıcısı',
            `${task.title} — planındaki görevin zamanı geldi.`,
            `etest-task-${task.id}`
          );
          showToast(`⏰ ${task.title} zamanı geldi`, 'info', 8000);
        });
      } catch {
        // Ignore malformed local reminder state.
      }
    };

    check();
    const intervalId = window.setInterval(check, 15000);
    return () => window.clearInterval(intervalId);
  }, []);

  return null;
}
