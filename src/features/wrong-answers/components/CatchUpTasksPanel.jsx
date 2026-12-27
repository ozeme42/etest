import React, { useState, useMemo, useCallback } from 'react';
import {
  Flame,
  Check,
  Play,
  Trash2,
  Search,
  X,
  BookOpen,
  Calendar,
  Headphones,
  AlertTriangle,
  GraduationCap,
  CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useStudentWeeklySchedule } from '../../dashboard/hooks/useStudentWeeklySchedule';
import { useCoaching } from '../../../context/CoachingContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useSchedule } from '../../../context/ScheduleContext';
import { toUUID } from '../../../services/supabaseService';
import { getSubjectTheme } from '../../../config/subjectThemes';
import '../../student-home/components/tabs/StudentHomeTabs.css';

function buildSubjectStyle(theme, fallbackColor = '#f59e0b') {
  return {
    '--subj-accent': theme?.accent || theme?.color || fallbackColor,
    '--subj-gradient': theme?.gradient || `linear-gradient(135deg, ${theme?.accent || fallbackColor}, ${theme?.color || fallbackColor})`,
    '--subj-badge-bg': theme?.badgeBg || 'rgba(245, 158, 11, 0.14)',
    '--subj-badge-text': theme?.text || theme?.color || '#b45309',
    '--subj-dark-bg': theme?.darkBg || 'rgba(245, 158, 11, 0.15)'
  };
}

/**
 * Gelişim > Yanlışlarım & Tekrar altındaki Eksik Görevler bölümü.
 * Haftanın geçmiş günlerinden kalan ertelenmiş plan görevlerini yönetir.
 */
export default function CatchUpTasksPanel({
  studentId,
  selectedStudent,
  onOpenNotebook
}) {
  const navigate = useNavigate();
  const weeklySchedule = useStudentWeeklySchedule(studentId, selectedStudent);
  const {
    catchUpTasks = [],
    handleToggleTask,
    handleTaskAction,
    coachingProfile
  } = weeklySchedule;
  const { homeworks = [], deleteHomework, updateHomework } = useHomework();
  const { saveCoachingProfile } = useCoaching();
  const { deleteSchedule } = useSchedule();

  const [selectedSubject, setSelectedSubject] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  const { subjects, totalQuestions } = useMemo(() => {
    const subjSet = new Set(['Tümü']);
    let qSum = 0;
    catchUpTasks.forEach((t) => {
      subjSet.add(t.subject || 'Genel');
      qSum += Number(t.questionCount) || 15;
    });
    return {
      subjects: Array.from(subjSet),
      totalQuestions: qSum
    };
  }, [catchUpTasks]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catchUpTasks.filter((t) => {
      const subj = t.subject || 'Genel';
      const matchSubj = selectedSubject === 'Tümü' || subj === selectedSubject;
      const title = `${t.title || ''} ${t.topic || ''} ${subj}`.toLowerCase();
      return matchSubj && (!q || title.includes(q));
    });
  }, [catchUpTasks, selectedSubject, searchQuery]);

  const handleDeleteTask = useCallback(
    async (task) => {
      if (!task || !studentId) return;
      if (!window.confirm(`"${task.title || task.topic || 'Bu görev'}" eksik görevler listesinden kaldırılsın mı?`)) return;
      try {
        if (task.hwId && !task.testId && !task.bookTestId && deleteHomework) {
          await deleteHomework(task.hwId);
          return;
        }
        const activeTestId = task.testId || task.bookTestId || task.realTestId;
        if (activeTestId && Array.isArray(homeworks) && updateHomework) {
          const cleanTId = String(activeTestId).replace(/^bt_/, '').replace(/^q_/, '');
          const uuidTId = toUUID(cleanTId);
          const matchingHws = homeworks.filter((h) => {
            const d = h.testDueDates || h.scheduleDates || h.test_due_dates || {};
            return d[activeTestId] || d[cleanTId] || d[`bt_${cleanTId}`] || (uuidTId && d[uuidTId]);
          });
          for (const mHw of matchingHws) {
            const newTestDueDates = { ...(mHw.testDueDates || mHw.test_due_dates || {}) };
            const newScheduleDates = { ...(mHw.scheduleDates || {}) };
            [activeTestId, cleanTId, `bt_${cleanTId}`, uuidTId].filter(Boolean).forEach((k) => {
              delete newTestDueDates[k];
              delete newScheduleDates[k];
            });
            await updateHomework(mHw.id, {
              ...mHw,
              testDueDates: newTestDueDates,
              test_due_dates: newTestDueDates,
              scheduleDates: newScheduleDates
            });
          }
        }
        if (task.isScheduleContextItem && deleteSchedule) {
          await deleteSchedule(task.id);
        }
        if (coachingProfile && Array.isArray(coachingProfile.weeklyProgram) && saveCoachingProfile) {
          let modified = false;
          const updated = coachingProfile.weeklyProgram.map((dayRow) => {
            const filtered = (dayRow.items || []).filter((item) => {
              if (task.id != null && item.id === task.id) return false;
              if (task.hwId != null && (item.id === task.hwId || item.hwId === task.hwId)) return false;
              if (task.testId != null && item.testId === task.testId) return false;
              return true;
            });
            if (filtered.length !== (dayRow.items || []).length) modified = true;
            return { ...dayRow, items: filtered };
          });
          if (modified) {
            await saveCoachingProfile({ ...coachingProfile, studentId, weeklyProgram: updated });
          }
        }
      } catch (err) {
        console.error('Error deleting catch-up task:', err);
      }
    },
    [studentId, deleteHomework, homeworks, updateHomework, deleteSchedule, coachingProfile, saveCoachingProfile]
  );

  if (catchUpTasks.length === 0) {
    return (
      <div className="sht-panel sht-remedial">
        <section className="sht-remedial-empty" aria-label="Eksik görev durumu">
          <div className="sht-clean-hero">
            <span className="sht-clean-ico" aria-hidden="true">
              <CheckCircle2 />
            </span>
            <span className="sht-pill is-emerald">
              <Check aria-hidden="true" />
              <span>Durum: Eksik görev yok</span>
            </span>
            <h2>Eksik görevin yok</h2>
            <p>
              Bu haftanın geçmiş günlerinden kalan ertelenmiş görevin bulunmuyor.
              İstersen yanlış defterine göz atabilirsin.
            </p>
          </div>

          <div className="sht-clean-actions">
            <button
              type="button"
              onClick={() => navigate('/student-v2')}
              className="sht-btn is-indigo-solid is-full"
            >
              <Calendar aria-hidden="true" />
              <span>Ana sayfaya dön</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/student/books')}
              className="sht-btn is-sky-soft"
            >
              <BookOpen aria-hidden="true" />
              <span>Kütüphane</span>
            </button>
            <button
              type="button"
              onClick={() => (onOpenNotebook ? onOpenNotebook() : navigate('/wrong-answers'))}
              className="sht-btn is-amber-soft"
            >
              <AlertTriangle aria-hidden="true" />
              <span>Yanlış defterim</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/student/konu-takibi')}
              className="sht-btn is-emerald-soft is-full"
            >
              <GraduationCap aria-hidden="true" />
              <span>Konu ve soru takibi</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="sht-panel sht-remedial">
      <section className="sht-remedial-hero" aria-label="Eksik görev özeti">
        <div className="sht-remedial-hero-copy">
          <span className="sht-pill is-amber">
            <Flame aria-hidden="true" />
            <span>Durum: Eksik görev bekliyor</span>
          </span>
          <h2>{catchUpTasks.length} eksik görev bekliyor</h2>
          <p>Yaklaşık {totalQuestions} soruluk eksik çalışmayı sırayla tamamlayabilirsin.</p>
        </div>

        <div className="sht-remedial-hero-actions">
          <button
            type="button"
            onClick={() => navigate('/study-room')}
            className="sht-btn is-violet-soft"
          >
            <Headphones aria-hidden="true" />
            <span>Çalışma Odası</span>
          </button>
          <button
            type="button"
            onClick={() => handleTaskAction(catchUpTasks[0], navigate)}
            className="sht-btn is-amber-solid"
          >
            <Play aria-hidden="true" fill="currentColor" />
            <span>İlkini başlat</span>
          </button>
        </div>
      </section>

      <section className="sht-card sht-remedial-list-card" aria-label="Eksik görevler">
        <div className="sht-toolbar">
          <div className="sht-filter-scroll" role="group" aria-label="Ders filtresi">
            {subjects.map((subj) => {
              const isActive = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedSubject(subj)}
                  className={`sht-filter-chip${isActive ? ' is-active is-amber' : ''}`}
                >
                  {subj}
                </button>
              );
            })}
          </div>

          <div className="sht-search">
            <Search aria-hidden="true" />
            <input
              type="text"
              aria-label="Eksik görev ara"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Eksik görev ara..."
            />
            {searchQuery && (
              <button
                type="button"
                className="sht-search-clear"
                onClick={() => setSearchQuery('')}
                aria-label="Aramayı temizle"
              >
                <X aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="sht-empty is-compact">
            <span className="sht-empty-ico is-amber" aria-hidden="true">
              <Search />
            </span>
            <p className="sht-empty-title">Eksik görev bulunamadı</p>
            <p className="sht-empty-text">
              Aramana uygun eksik görev yok. Filtreyi değiştirip tekrar deneyebilirsin.
            </p>
          </div>
        ) : (
          <div className="sht-remedial-items">
            {filteredTasks.map((task, idx) => {
              const subject = task.subject || 'Genel';
              const theme = getSubjectTheme(subject, idx);
              const SubjectIcon = theme.icon || BookOpen;
              const title = task.title || task.topic || subject;

              return (
                <article
                  key={task.id || task.uniqueKey || idx}
                  className="sht-remedial-item"
                  style={buildSubjectStyle(theme, '#f59e0b')}
                >
                  <div className="sht-remedial-main">
                    <span
                      className="sht-badge-ico"
                      aria-hidden="true"
                      style={{ background: theme.gradient || theme.accent || '#f59e0b' }}
                    >
                      <SubjectIcon />
                    </span>
                    <div className="sht-remedial-body">
                      <div className="sht-remedial-meta">
                        <span className="sht-subject-pill">
                          <span>{subject}</span>
                        </span>
                        {task.pastDayName && (
                          <span className="sht-status-pill is-warn">{task.pastDayName}</span>
                        )}
                        {task.questionCount > 0 && (
                          <span className="sht-remedial-count">· {task.questionCount} soru</span>
                        )}
                      </div>
                      <h4 className="sht-remedial-title">{title}</h4>
                    </div>
                  </div>

                  <div className="sht-remedial-actions">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task)}
                      aria-label={`${title} görevini tamamlandı işaretle`}
                      className="sht-icon-btn is-emerald"
                    >
                      <Check strokeWidth={2.5} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTaskAction(task, navigate)}
                      className="sht-btn is-amber-solid is-grow"
                    >
                      <Play aria-hidden="true" fill="currentColor" />
                      <span>Çöz</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task)}
                      aria-label={`${title} görevini eksiklerden kaldır`}
                      className="sht-icon-btn is-rose"
                    >
                      <Trash2 aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
