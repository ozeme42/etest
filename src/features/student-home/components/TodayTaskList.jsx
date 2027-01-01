import React, { useState } from 'react';
import {
  Check,
  Plus,
  PlayCircle,
  AlertTriangle,
  ChevronRight,
  CalendarDays,
  Clock,
  BookOpen,
  Flame,
  Pencil,
  Trash2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';
import { resolveTaskSource } from '../domain/taskSource';

/**
 * Günlük görev listesi: kompakt gün seçici, ilerleme çubuğu ve ders renkli görev satırları.
 * Günlük rutinler (alışkanlıklar) görev listesinin üstünde rozetli olarak görünür ve
 * ekleme / düzenleme / silme işlemleri görev akışı üzerinden yapılır.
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
  onOpenAddTask,
  onOpenAddRoutine,
  onEditTask,
  onDeleteTask,
  streakDays = 0
}) {
  const navigate = useNavigate();
  const [showCatchUp, setShowCatchUp] = useState(false);

  const items = dayProgramInfo?.items || [];
  const totalCount = dayProgramInfo?.totalCount || items.length;
  const completedCount = dayProgramInfo?.completedCount || items.filter((i) => i.done).length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isShowingToday = activeDayKey === todayDayKey;

  const routineItems = items.filter((i) => i?.isDailyHabit || i?.isRoutine || i?.taskType === 'rutin');
  const routineCount = routineItems.length;
  const completedRoutines = routineItems.filter((i) => i.done).length;

  return (
    <section aria-label="Günlük program" className="sh-card">
      <div className="sh-card-head sh-task-head">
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
              {streakDays > 0 && (
                <span className="sh-chip is-rose" title="Günlük seri">
                  <Flame className="h-3 w-3" aria-hidden="true" />
                  {streakDays} gün
                </span>
              )}
            </div>
            <p className="sh-sub">
              {totalCount > 0
                ? `${completedCount} / ${totalCount} görev tamamlandı${routineCount > 0 ? ` · ${routineCount} rutin` : ''}`
                : 'Bu gün için planlanmış görev yok'}
            </p>
          </div>
        </div>

        <div className="sh-task-head-actions">
          {onOpenAddRoutine && (
            <button
              type="button"
              onClick={onOpenAddRoutine}
              aria-label="Günlük rutin ekle"
              className="sh-linkbtn is-rose"
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Rutin</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenAddTask}
            aria-label="Görev ekle"
            className="sh-linkbtn is-indigo"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Görev</span>
          </button>
        </div>
      </div>

      {routineCount > 0 && (
        <div className="sh-routine-strip">
          <span className="sh-routine-strip-ico" aria-hidden="true">
            <Flame className="h-4 w-4" />
          </span>
          <div className="sh-routine-strip-text">
            <p className="sh-routine-strip-title">
              {completedRoutines}/{routineCount} günlük rutin tamamlandı
            </p>
            <p className="sh-routine-strip-sub">Rutinleri düzenlemek için kalem, silmek için çöp kutusu simgesini kullan.</p>
          </div>
        </div>
      )}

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
            Ders veya konu seçerek kendine kısa bir çalışma hedefi ya da günlük rutin ekleyebilirsin.
          </p>
          <div className="sh-empty-actions">
            <button type="button" onClick={onOpenAddTask} className="sh-linkbtn is-indigo">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Hızlı görev planla</span>
            </button>
            {onOpenAddRoutine && (
              <button type="button" onClick={onOpenAddRoutine} className="sh-linkbtn is-rose">
                <Flame className="h-4 w-4" aria-hidden="true" />
                <span>Rutin ekle</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="sh-task-list">
          {items.map((item, idx) => {
            const isRoutine = Boolean(item.isDailyHabit || item.isRoutine || item.taskType === 'rutin');
            const subject = item.subject || item.ders || 'Genel';
            const theme = getSubjectTheme(subject, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const title = item.title || item.topic || item.name || subject;
            const taskSource = resolveTaskSource(item);
            const isDone = Boolean(item.done);
            const category = item.category && item.category !== 'Genel' ? item.category : '';
            const canManage = Boolean(
              onEditTask || onDeleteTask
            ) && Boolean(item.isDailyHabit || item.isRoutine || item.isWeeklyProgItem) && !item.isAutoHomework;

            return (
              <div
                key={item.id || item.uniqueKey || idx}
                className={`sh-task ${isDone ? 'is-done' : ''} ${isRoutine ? 'is-routine' : ''}`}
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
                    {isRoutine ? (
                      <>
                        <span className="sh-task-routine-pill">
                          <Flame className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span>Rutin</span>
                        </span>
                        {category && <span className="sh-task-category">{category}</span>}
                        {item.reminderTime && (
                          <span className="sh-task-time">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {item.reminderTime}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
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
                        {taskSource && (
                          <span
                            className={`sh-task-source is-${taskSource.tone}`}
                            title={`Kaynak: ${taskSource.label}`}
                          >
                            {taskSource.label}
                          </span>
                        )}
                        {item.duration > 0 && (
                          <span className="sh-task-time">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {item.duration} dk
                          </span>
                        )}
                        {item.questionCount > 0 && (
                          <span className="sh-task-time">{item.questionCount} soru</span>
                        )}
                        {item.reminderTime && (
                          <span className="sh-task-time">
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            {item.reminderTime}
                          </span>
                        )}
                      </>
                    )}
                    {isDone && <span className="sh-task-done">Tamamlandı</span>}
                  </span>
                  <span className="sh-task-title">{title}</span>
                </button>

                <div className="sh-task-actions">
                  {canManage && onEditTask && (
                    <button
                      type="button"
                      onClick={() => onEditTask(item)}
                      aria-label={`${title} ${isRoutine ? 'rutinini' : 'görevini'} düzenle`}
                      title="Düzenle"
                      className="sh-task-icon-btn is-edit"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {canManage && onDeleteTask && (
                    <button
                      type="button"
                      onClick={() => onDeleteTask(item)}
                      aria-label={`${title} ${isRoutine ? 'rutinini' : 'görevini'} sil`}
                      title="Sil"
                      className="sh-task-icon-btn is-delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                  {!isRoutine && !canManage && (
                    <button
                      type="button"
                      onClick={() => onTaskAction(item)}
                      aria-label={isDone ? `${title} görevini incele` : `${title} görevini başlat`}
                      className="sh-task-play"
                    >
                      <PlayCircle className="h-[19px] w-[19px]" aria-hidden="true" />
                    </button>
                  )}
                </div>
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
                Bu haftadan kalan {catchUpTasks.length} eksik görev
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
