import React from 'react';
import { Calendar, Target, BookOpen, CheckCircle2, Eye, Play, Trash2 } from 'lucide-react';
import { getSubjectTheme } from '../../../config/subjectThemes';

const GROUP_BADGE_TONES = {
  rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
  amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  indigo: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300',
  sky: 'bg-sky-500/15 text-sky-600 dark:text-sky-300',
  emerald: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
  slate: 'bg-slate-500/15 text-slate-600 dark:text-slate-300'
};

/**
 * Modern v2 due-date grouped homework cards.
 */
export default function HomeworkGroupList({
  dayGroups = [],
  canDelete = false,
  onStartTask,
  onReviewTask,
  onDeleteTask
}) {
  return (
    <div className="flex flex-col gap-5">
      {dayGroups.map((group) => (
        <section key={group.id} className="flex flex-col gap-2.5">
          {/* Group Header */}
          <div className="flex items-center justify-between px-1">
            <h2 className="flex items-center gap-2 text-sm font-black text-[var(--color-text)]">
              <span>{group.emoji}</span>
              <span>{group.title}</span>
            </h2>
            <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${GROUP_BADGE_TONES[group.tone] || GROUP_BADGE_TONES.indigo}`}>
              {group.items.length} Ödev
            </span>
          </div>

          {/* Group Cards */}
          <div className="space-y-2.5">
            {group.items.map((task, idx) => {
              const theme = getSubjectTheme(task.subject, idx);
              const SubjectIcon = theme.icon || Target;

              let statusPill = null;
              if (task.isDone) {
                statusPill = { text: '✓ Tamamlandı', cls: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' };
              } else if (task.isOverdue) {
                const passed = Math.max(1, Math.abs(task.diffDays || 1));
                statusPill = {
                  text: passed === 1 ? '⚠ 1 gün geçti' : `⚠ ${passed} gün geçti`,
                  cls: 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                };
              } else if (task.isDueToday) {
                statusPill = { text: '⚡ Bugün Son', cls: 'bg-amber-500/15 text-amber-600 dark:text-amber-300' };
              } else if (task.diffDays > 0) {
                statusPill = {
                  text: task.diffDays === 1 ? '⏳ Yarın son' : `⏳ ${task.diffDays} gün kaldı`,
                  cls: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                };
              }

              return (
                <div
                  key={task.id}
                  className={`flex flex-col gap-3.5 rounded-3xl border bg-[var(--color-surface)]/95 p-4 shadow-xs backdrop-blur-md transition sm:flex-row sm:items-center sm:justify-between ${
                    group.isToday
                      ? 'border-amber-500/35 hover:border-amber-400'
                      : task.isOverdue && !task.isDone
                        ? 'border-rose-500/30 hover:border-rose-400'
                        : 'border-[var(--color-border)] hover:border-indigo-400/50'
                  }`}
                >
                  {/* Left: Subject Icon + Details */}
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm"
                      style={{
                        background: task.isDone
                          ? 'linear-gradient(135deg, #10b981, #059669)'
                          : task.isOverdue
                            ? 'linear-gradient(135deg, #f43f5e, #e11d48)'
                            : theme.gradient || 'linear-gradient(135deg, #6366f1, #4f46e5)'
                      }}
                    >
                      <SubjectIcon size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {statusPill && (
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${statusPill.cls}`}>
                            {statusPill.text}
                          </span>
                        )}
                        {task.subject && (
                          <span
                            className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold"
                            style={{
                              backgroundColor: theme.badgeBg || 'rgba(99,102,241,0.14)',
                              color: theme.color || theme.text || '#6366f1'
                            }}
                          >
                            {task.subject}
                          </span>
                        )}
                        <span className="rounded-full bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)]">
                          {task.isPhysical ? '📋 Deneme' : task.isBookAssignment ? '📖 Kitap' : '🎯 Dijital'}
                        </span>
                        {task.sectionCount > 1 && (
                          <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-extrabold text-violet-600 dark:text-violet-300">
                            {task.sectionCount} Bölüm
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1.5 text-sm font-black leading-snug text-[var(--color-text)] sm:text-base">
                        {task.displayTitle || task.title}
                      </h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-semibold text-[var(--color-text-muted)]">
                        {task.bookTitle && (
                          <span className="inline-flex items-center gap-1">
                            <BookOpen size={12} />
                            {task.bookTitle}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Target size={12} className="text-indigo-500" />
                          {task.questionCount || 20} Soru
                        </span>
                        {task.dueLabel && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={12} />
                            Son: {task.dueLabel}
                          </span>
                        )}
                        {task.isDone && task.submittedAt && (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-300">
                            <CheckCircle2 size={12} />
                            {new Date(task.submittedAt).toLocaleDateString('tr-TR')}
                          </span>
                        )}
                      </div>

                      {task.isDone && task.scorePct !== null && (
                        <div className="mt-2.5 max-w-sm">
                          <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                            <span className="text-[var(--color-text-muted)]">
                              {task.correctAnswers || 0} / {task.totalScoreQuestions || task.questionCount || 20} doğru
                            </span>
                            <span
                              className={`font-black ${
                                task.scorePct >= 80
                                  ? 'text-emerald-600 dark:text-emerald-300'
                                  : task.scorePct >= 50
                                    ? 'text-sky-600 dark:text-sky-300'
                                    : 'text-rose-600 dark:text-rose-300'
                              }`}
                            >
                              %{task.scorePct}
                            </span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-bg)]">
                            <div
                              className={`h-full rounded-full ${
                                task.scorePct >= 80
                                  ? 'bg-gradient-to-r from-emerald-400 to-teal-500'
                                  : task.scorePct >= 50
                                    ? 'bg-gradient-to-r from-sky-400 to-indigo-500'
                                    : 'bg-gradient-to-r from-rose-400 to-red-500'
                              }`}
                              style={{ width: `${task.scorePct}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="flex shrink-0 items-center gap-2 sm:pl-2">
                    {task.isDone ? (
                      <button
                        type="button"
                        onClick={() => onReviewTask(task)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2 text-xs font-extrabold text-sky-600 transition hover:bg-sky-500 hover:text-white sm:flex-initial dark:text-sky-300"
                      >
                        <Eye size={14} />
                        <span>İncele</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStartTask(task)}
                        className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-110 sm:flex-initial ${
                          task.isOverdue
                            ? 'bg-gradient-to-r from-rose-500 to-red-600 shadow-rose-500/25'
                            : task.isDueToday
                              ? 'bg-gradient-to-r from-amber-500 to-orange-500 shadow-amber-500/25'
                              : 'bg-gradient-to-r from-indigo-500 to-violet-600 shadow-indigo-500/25'
                        }`}
                      >
                        <Play size={13} fill="currentColor" />
                        <span>{task.isOverdue ? 'Hemen Çöz' : task.isDueToday ? 'Bugün Çöz' : 'Çöz'}</span>
                      </button>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task)}
                        title="Ödevi Tamamen Sil"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] transition hover:border-rose-400 hover:text-rose-500"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
