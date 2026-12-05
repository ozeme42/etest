import React, { useState } from 'react';
import { Check, Plus, PlayCircle, AlertTriangle, ChevronRight, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * Colorful, lively daily checklist with subject badges and smooth progress bar.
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
    <section className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 p-4 shadow-sm backdrop-blur-md sm:p-5">
      {/* Header + Add Task */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-black text-[var(--color-text)]">
              {isShowingToday ? '📋 Bugünün Programı' : `📋 ${dayProgramInfo?.dayName || activeDayKey} Programı`}
            </h3>
            {totalCount > 0 && (
              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300">
                %{completionPct}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
            {totalCount > 0 ? `${completedCount} / ${totalCount} görev tamamlandı` : 'Bu gün için henüz planlı görev yok'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAddTask}
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm shadow-indigo-500/25 transition hover:-translate-y-0.5 hover:brightness-110"
        >
          <Plus size={14} strokeWidth={2.5} />
          <span>Görev Ekle</span>
        </button>
      </div>

      {/* Slim Colorful Completion Bar */}
      {totalCount > 0 && (
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-bg)]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-500 transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      )}

      {/* Vibrant Day Selector */}
      <div className="mt-3.5 grid grid-cols-7 gap-1.5">
        {daysOfWeek.map((day) => {
          const isActive = day.key === activeDayKey;
          const isToday = day.key === todayDayKey;
          const hasTasks = (weekTasksCountMap[day.key] || 0) > 0;

          return (
            <button
              key={day.key}
              type="button"
              onClick={() => onSelectDay(day.key)}
              className={`relative rounded-xl py-2 text-center text-xs font-extrabold transition ${
                isActive
                  ? 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-md shadow-indigo-500/25'
                  : 'bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
              }`}
            >
              <span>{day.short}</span>
              {(isToday || hasTasks) && !isActive && (
                <span
                  className={`mx-auto mt-0.5 block h-1 w-1 rounded-full ${
                    isToday ? 'bg-indigo-500' : 'bg-emerald-400'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Task Rows */}
      <div className="mt-4 space-y-2.5">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-indigo-500/25 bg-gradient-to-br from-indigo-500/5 via-violet-500/5 to-fuchsia-500/5 px-4 py-6 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/15 to-fuchsia-500/15 text-xl">
              ✨
            </div>
            <p className="mt-2.5 text-sm font-extrabold text-[var(--color-text)]">
              Bugün programın tertemiz!
            </p>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
              Kendi hedefini belirleyip küçük bir çalışma görevi ekleyebilirsin.
            </p>
            <button
              type="button"
              onClick={onOpenAddTask}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-extrabold text-indigo-600 transition hover:bg-indigo-500/10 dark:text-indigo-300"
            >
              <Sparkles size={13} />
              <span>Hızlı Görev Planla</span>
            </button>
          </div>
        ) : (
          items.map((item, idx) => {
            const subject = item.subject || item.ders || 'Genel';
            const theme = getSubjectTheme(subject, idx);
            const title = item.title || item.topic || item.name || subject;
            const isDone = Boolean(item.done);

            return (
              <div
                key={item.id || item.uniqueKey || idx}
                className={`group flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition ${
                  isDone
                    ? 'border-[var(--color-border)] bg-[var(--color-bg)]/70 opacity-70'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:-translate-y-0.5 hover:border-indigo-400/50 hover:shadow-sm'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(item)}
                  aria-label={isDone ? 'Tamamlandı işaretini kaldır' : 'Tamamlandı olarak işaretle'}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                    isDone
                      ? 'border-emerald-500 bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-xs'
                      : 'border-[var(--color-border-input)] bg-[var(--color-bg)] hover:border-indigo-500'
                  }`}
                >
                  {isDone && <Check size={14} strokeWidth={3} />}
                </button>

                <button
                  type="button"
                  onClick={() => onTaskAction(item)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                      style={{
                        backgroundColor: theme.badgeBg || 'rgba(99,102,241,0.14)',
                        color: theme.color || theme.text || '#6366f1'
                      }}
                    >
                      {subject}
                    </span>
                    {item.questionCount > 0 && (
                      <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                        · {item.questionCount} soru
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-0.5 truncate text-sm font-extrabold ${
                      isDone ? 'text-[var(--color-text-muted)] line-through' : 'text-[var(--color-text)]'
                    }`}
                  >
                    {title}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onTaskAction(item)}
                  className="shrink-0 rounded-xl p-1.5 text-[var(--color-text-muted)] transition hover:bg-indigo-500/12 hover:text-indigo-500"
                  title={isDone ? 'İncele' : 'Başla'}
                >
                  <PlayCircle size={19} />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Pending Homeworks Summary Strip */}
      {pendingHomeworks.length > 0 && (
        <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-500/25 bg-gradient-to-r from-rose-500/10 via-orange-500/8 to-amber-500/10 px-4 py-3">
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-[var(--color-text)]">
              📜 {pendingHomeworks.length} bekleyen ödevin var
            </p>
            <p className="truncate text-[11px] text-[var(--color-text-muted)]">
              İlk sıradaki: {pendingHomeworks[0].title}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/homeworks')}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-rose-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-rose-600"
          >
            <span>Ödevlere Git</span>
            <ChevronRight size={14} />
          </button>
        </div>
      )}

      {/* Collapsible Catch-up Drawer */}
      {catchUpTasks.length > 0 && (
        <div className="mt-3.5 border-t border-[var(--color-border)] pt-3">
          <button
            type="button"
            onClick={() => setShowCatchUp((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs font-extrabold text-amber-600 dark:text-amber-400"
          >
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle size={14} />
              Bu haftadan kalan {catchUpTasks.length} telafi görevi
            </span>
            <span>{showCatchUp ? 'Gizle' : 'Göster'}</span>
          </button>

          {showCatchUp && (
            <div className="mt-2.5 space-y-1.5">
              {catchUpTasks.slice(0, 4).map((task, idx) => (
                <button
                  key={task.id || idx}
                  type="button"
                  onClick={() => onTaskAction(task)}
                  className="flex w-full items-center justify-between rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-left text-xs transition hover:bg-amber-500/15"
                >
                  <span className="truncate font-bold text-[var(--color-text)]">
                    {task.title || task.topic || task.subject}
                  </span>
                  <span className="ml-2 shrink-0 rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                    {task.pastDayName}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
