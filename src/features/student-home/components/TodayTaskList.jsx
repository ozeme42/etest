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
 * Tek çerçeveli, ders renk vurgulu günlük görev listesi ve yatay gün seçici.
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
    <section aria-label="Günlük program" className="flex h-full flex-col gap-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold text-[var(--color-text)] break-words">
                {isShowingToday ? 'Bugünün programı' : `${dayProgramInfo?.dayName || activeDayKey} programı`}
              </h3>
              {totalCount > 0 && (
                <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-xs font-medium tabular-nums text-indigo-700 dark:text-indigo-300">
                  %{completionPct}
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">
              {totalCount > 0
                ? `${completedCount} / ${totalCount} görev tamamlandı`
                : 'Bu gün için planlanmış görev yok'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAddTask}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 text-sm font-medium text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300 sm:min-h-[36px]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Görev ekle</span>
        </button>
      </div>

      {totalCount > 0 && (
        <div
          className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-500/15"
          role="progressbar"
          aria-valuenow={completionPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Günlük görev tamamlanma oranı"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-[width] duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Haftanın günleri">
        {daysOfWeek.map((day) => {
          const isActive = day.key === activeDayKey;
          const isToday = day.key === todayDayKey;
          const dayCount = weekTasksCountMap[day.key] || 0;

          return (
            <button
              key={day.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => onSelectDay(day.key)}
              className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition sm:min-h-[34px] sm:text-xs ${
                isActive
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : isToday
                  ? 'border-indigo-500/35 bg-indigo-500/[0.08] text-indigo-700 dark:text-indigo-300'
                  : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:border-indigo-400/50 hover:text-[var(--color-text)]'
              }`}
            >
              <span>{day.short}</span>
              {isToday && (
                <span className={`text-[11px] ${isActive ? 'text-white/90' : 'text-indigo-600 dark:text-indigo-300'}`}>
                  Bugün
                </span>
              )}
              {dayCount > 0 && (
                <span
                  className={`rounded-full px-1.5 py-0.5 text-xs leading-none tabular-nums ${
                    isActive ? 'bg-white/25 text-white' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  }`}
                >
                  {dayCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-indigo-500/25 bg-indigo-500/[0.03] px-4 py-7 text-center">
          <p className="text-sm font-semibold text-[var(--color-text)]">
            {isShowingToday ? 'Bugün için planlı görev görünmüyor.' : 'Bu gün için görev eklenmemiş.'}
          </p>
          <p className="mt-1 max-w-xs text-xs text-[var(--color-text-muted)]">
            Ders veya konu seçerek kendine kısa bir çalışma hedefi ekleyebilirsin.
          </p>
          <button
            type="button"
            onClick={onOpenAddTask}
            className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 text-sm font-medium text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300 sm:min-h-[36px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Hızlı görev planla</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
          {items.map((item, idx) => {
            const subject = item.subject || item.ders || 'Genel';
            const theme = getSubjectTheme(subject, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const title = item.title || item.topic || item.name || subject;
            const isDone = Boolean(item.done);
            const accentColor = isDone ? '#10b981' : theme.accent || theme.color || '#6366f1';

            return (
              <div
                key={item.id || item.uniqueKey || idx}
                style={{ borderLeftWidth: '4px', borderLeftColor: accentColor }}
                className={`flex items-center gap-3 px-3 py-2.5 transition ${
                  isDone ? 'bg-emerald-500/[0.05] opacity-80' : 'hover:bg-indigo-500/[0.03]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onToggleTask(item)}
                  aria-pressed={isDone}
                  aria-label={isDone ? `${title} tamamlandı işaretini kaldır` : `${title} görevini tamamlandı işaretle`}
                  className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition sm:h-8 sm:w-8 sm:rounded-lg ${
                    isDone
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-500'
                  }`}
                >
                  {isDone && <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />}
                </button>

                <button
                  type="button"
                  onClick={() => onTaskAction(item)}
                  className="min-w-0 flex-1 cursor-pointer text-left"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: theme.badgeBg || 'rgba(99,102,241,0.12)',
                        color: theme.color || theme.text || '#6366f1'
                      }}
                    >
                      <SubjectIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{subject}</span>
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs ${
                        isDone
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {isDone ? 'Tamamlandı' : 'Bekliyor'}
                    </span>
                    {item.questionCount > 0 && (
                      <span className="text-xs text-[var(--color-text-muted)]">· {item.questionCount} soru</span>
                    )}
                    {item.duration > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-xs text-[var(--color-text-muted)]">
                        · <Clock className="h-3 w-3" aria-hidden="true" /> {item.duration} dk
                      </span>
                    )}
                  </div>
                  <p
                    className={`mt-1 text-sm font-medium break-words ${
                      isDone ? 'text-[var(--color-text-muted)] line-through' : 'text-[var(--color-text)]'
                    }`}
                  >
                    {title}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => onTaskAction(item)}
                  aria-label={isDone ? `${title} görevini incele` : `${title} görevini başlat`}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300 sm:min-h-[36px] sm:min-w-[36px]"
                >
                  <PlayCircle className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {pendingHomeworks.length > 0 && (
        <div className="flex flex-col gap-2 rounded-xl border border-rose-500/30 border-l-4 border-l-rose-500 bg-rose-500/[0.07] px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-sm font-medium text-rose-800 dark:text-rose-200">
              Durum: {pendingHomeworks.length} bekleyen ödevin var
            </p>
            <p className="truncate text-xs text-[var(--color-text-muted)]">
              İlk sıradaki: {pendingHomeworks[0].title}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/homeworks')}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-rose-500/35 bg-[var(--color-surface)] px-3.5 text-sm font-medium text-rose-700 transition hover:bg-rose-500 hover:text-white dark:text-rose-300 sm:min-h-[36px]"
          >
            <span>Ödevlere git</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {catchUpTasks.length > 0 && (
        <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.05] px-3 py-2">
          <button
            type="button"
            aria-expanded={showCatchUp}
            onClick={() => setShowCatchUp((prev) => !prev)}
            className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 text-left text-sm font-medium text-amber-800 dark:text-amber-300 sm:min-h-[36px]"
          >
            <span className="inline-flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
              <span>Bu haftadan kalan {catchUpTasks.length} telafi görevi</span>
            </span>
            <span className="text-xs font-medium">{showCatchUp ? 'Gizle' : 'Göster'}</span>
          </button>

          {showCatchUp && (
            <div className="mt-2 overflow-hidden rounded-xl border border-amber-500/25 bg-[var(--color-surface)] divide-y divide-[var(--color-border)]">
              {catchUpTasks.slice(0, 4).map((task, idx) => (
                <button
                  key={task.id || idx}
                  type="button"
                  onClick={() => onTaskAction(task)}
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-sm transition hover:bg-amber-500/[0.08]"
                >
                  <span className="min-w-0 truncate font-medium text-[var(--color-text)]">
                    {task.title || task.topic || task.subject}
                  </span>
                  <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300">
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