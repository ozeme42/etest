import { useEffect } from 'react';
import { showToast } from './ui/Toast';
import {
  checkReviewReminderDue,
  checkStudyReminderDue,
  checkWeeklyReportReminderDue
} from '../utils/studyReminder';
import { checkDueTaskReminders } from '../utils/taskReminders';
import { getLeitnerData } from '../services/spacedRepetitionService';
import { summarizeLeitnerData } from '../features/student-progress/domain/mistakeInsights';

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
 * Öğrenci paneli açıkken günlük çalışma, Pazar karnesi, tekrar zamanı ve
 * hatırlatma saati olan plan görevlerini kontrol eder.
 */
export default function StudyReminderWatcher({ studentId = null }) {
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
        const dueWeeklyReport = checkWeeklyReportReminderDue();
        if (dueWeeklyReport) {
          pushSystemNotification(
            '📊 Pazar karnesi hazır',
            'Bu haftanın gelişim karneni ve önerilerini gözden geçir.',
            'etest-weekly-report'
          );
          showToast(
            '📊 Pazar karnesi hazır! Gelişim sekmesinden haftalık özetini incele.',
            'info',
            8000
          );
        }
      } catch {
        // Watcher must never break the app.
      }

      try {
        if (studentId) {
          const leitner = getLeitnerData(studentId);
          if (leitner && Object.keys(leitner).length > 0) {
            const { dueCount } = summarizeLeitnerData(leitner, new Date());
            const dueReview = checkReviewReminderDue(dueCount);
            if (dueReview) {
              pushSystemNotification(
                '🔁 Tekrar zamanı',
                `${dueReview.dueCount} soru tekrar zamanı geldi. Hata defterinde kısa bir tekrar yap.`,
                'etest-review-due'
              );
              showToast(
                `🔁 ${dueReview.dueCount} soru tekrar zamanı geldi`,
                'info',
                8000
              );
            }
          }
        }
      } catch {
        // Ignore malformed spaced repetition data.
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
  }, [studentId]);

  return null;
}
