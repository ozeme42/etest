import React, { useState } from 'react';
import {
  Check,
  Plus,
  PlayCircle,
  AlertTriangle,
  ChevronRight,
  CalendarDays,
  Clock,
  BookOpen
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * Günlük görev listesi: kompakt gün seçici, ilerleme çubuğu ve ders renkli görev satırları.
 */
export default function TodayTaskList({
  daysOfWeek = [],
  activeDayKey,
  todayDayKey,
  onSelectDay,
  dayProgramInfo,
  weekTasksCountMap = {},
  pendingHomeworks = [],
  catchUpTasks = [],
  onToggleTask,
  onTaskAction,
  onOpenAddTask
}) {
  const navigate = useNavigate();
  const [showCatchUp, setShowCatchUp] = useState(false);

  const items = dayProgramInfo?.items || [];
  const totalCount = dayProgramInfo?.totalCount || items.length;
  const completedCount = dayProgramInfo?.completedCount || items.filter((i) => i.done).length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isShowingToday = activeDayKey === todayDayKey;

  return (
    <section aria-label="Günlük program" className="sh-card">
      <div className="sh-card-head">
        <div className="sh-sec-title">
          <span className="sh-sec-ico is-indigo" aria-hidden="true">
            <CalendarDays className="h-4 w-4" />
          </span>
          <div className="sh-sec-text">
            <div className="sh-title-row">
              <h3 className="sh-title">
                {isShowingToday ? 'Bugünün programı' : `${dayProgramInfo?.dayName || activeDayKey} programı`}
              </h3>
              {totalCount > 0 && <span className="sh-chip is-indigo">%{completionPct}</span>}
            </div>
            <p className="sh-sub">
              {totalCount > 0
                ? `${completedCount} / ${totalCount} görev tamamlandı`
                : 'Bu gün için planlanmış görev yok'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAddTask}
          aria-label="Görev ekle"
          className="sh-linkbtn is-indigo"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Görev ekle</span>
        </button>
      </div>

      {totalCount > 0 && (
        <div
          className="sh-progress sh-tasks-progress"
          role="progressbar"
          aria-valuenow={completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Günlük görev tamamlanma oranı"
        >
          <div style={{ width: `${completionPct}%` }} />
        </div>
      )}

      <div className="sh-days" role="group" aria-label="Haftanın günleri">
        {daysOfWeek.map((day) => {
          const isActive = day.key === activeDayKey;
          const isToday = day.key === todayDayKey;
          const dayCount = weekTasksCountMap[day.key] || 0;

          return (
            <button
              key={day.key}
              type="button"
              aria-pressed={isActive}
              aria-label={`${day.name || day.short}${isToday ? ' (Bugün)' : ''}${dayCount > 0 ? `, ${dayCount} görev` : ''}`}
              onClick={() => onSelectDay(day.key)}
              className={`sh-day ${isActive ? 'is-active' : ''} ${isToday ? 'is-today' : ''}`}
            >
              <span>{day.short}</span>
              {dayCount > 0 ? (
                <span className="sh-day-count">{dayCount}</span>
              ) : (
                <span className="sh-day-dot" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div className="sh-empty">
          <p className="sh-empty-title">
            {isShowingToday ? 'Bugün için planlı görev görünmüyor.' : 'Bu gün için görev eklenmemiş.'}
          </p>
          <p className="sh-empty-text">
            Ders veya konu seçerek kendine kısa bir çalışma hedefi ekleyebilirsin.
          </p>
          <button type="button" onClick={onOpenAddTask} className="sh-linkbtn is-indigo">
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Hızlı görev planla</span>
          </button>
        </div>
      ) : (
        <div className="sh-task-list">
          {items.map((item, idx) => {
            const subject = item.subject || item.ders || 'Genel';
            const theme = getSubjectTheme(subject, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const title = item.title || item.topic || item.name || subject;
            const isDone = Boolean(item.done);

            return (
              <div
                key={item.id || item.uniqueKey || idx}
                className={`sh-task ${isDone ? 'is-done' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(item)}
                  aria-pressed={isDone}
                  aria-label={isDone ? `${title} tamamlandı işaretini kaldır` : `${title} görevini tamamlandı işaretle`}
                  className="sh-task-check"
                >
                  <span className="sh-task-box" aria-hidden="true">
                    {isDone && <Check className="h-4 w-4" strokeWidth={3} />}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onTaskAction(item)}
                  className="sh-task-body"
                >
                  <span className="sh-task-meta">
                    <span
                      className="sh-task-subject"
                      style={{
                        backgroundColor: theme.badgeBg || 'rgba(99,102,241,0.12)',
                        color: theme.color || theme.text || '#6366f1'
                      }}
                    >
                      <SubjectIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{subject}</span>
                    </span>
                    {item.duration > 0 && (
                      <span className="sh-task-time">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {item.duration} dk
                      </span>
                    )}
                    {item.questionCount > 0 && (
                      <span className="sh-task-time">{item.questionCount} soru</span>
                    )}
                    {isDone && <span className="sh-task-done">Tamamlandı</span>}
                  </span>
                  <span className="sh-task-title">{title}</span>
                </button>

                <button
                  type="button"
                  onClick={() => onTaskAction(item)}
                  aria-label={isDone ? `${title} görevini incele` : `${title} görevini başlat`}
                  className="sh-task-play"
                >
                  <PlayCircle className="h-[19px] w-[19px]" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {pendingHomeworks.length > 0 && (
        <div className="sh-notice is-rose">
          <div className="sh-notice-left">
            <span className="sh-notice-ico" aria-hidden="true">
              <BookOpen className="h-4 w-4" />
            </span>
            <div className="sh-notice-text">
              <p className="sh-notice-title">{pendingHomeworks.length} bekleyen ödevin var</p>
              <p className="sh-notice-sub">İlk sıradaki: {pendingHomeworks[0].title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/homeworks')}
            aria-label="Ödevlere git"
            className="sh-linkbtn is-rose"
          >
            <span>Ödevler</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {catchUpTasks.length > 0 && (
        <div className="sh-notice is-amber">
          <button
            type="button"
            aria-expanded={showCatchUp}
            onClick={() => setShowCatchUp((prev) => !prev)}
            className="sh-catchup-toggle"
          >
            <span className="sh-notice-left">
              <span className="sh-notice-ico" aria-hidden="true">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <span className="sh-notice-title">
                Bu haftadan kalan {catchUpTasks.length} telafi görevi
              </span>
            </span>
            <span className="sh-chip is-amber">{showCatchUp ? 'Gizle' : 'Göster'}</span>
          </button>

          {showCatchUp && (
            <div className="sh-catchup-list">
              {catchUpTasks.slice(0, 4).map((task, idx) => (
                <button
                  key={task.id || idx}
                  type="button"
                  onClick={() => onTaskAction(task)}
                  className="sh-catchup-item"
                >
                  <span>{task.title || task.topic || task.subject}</span>
                  <span className="sh-catchup-day">{task.pastDayName}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
