import React, { useState, useMemo } from 'react';
import { Flame, Check, Play, Trash2, Search, Sparkles, BookOpen, Calendar } from 'lucide-react';
import { getSubjectTheme } from '../../../../config/subjectThemes';

/**
 * Clean, calm v2 Remedial & Catch-up Pool tab.
 */
export default function RemedialTabPanel({
  catchUpTasks = [],
  onToggleTask,
  onTaskClick,
  onDeleteTask,
  onGoToTasks,
  onGoToBooks
}) {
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

  if (catchUpTasks.length === 0) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/12 via-teal-500/8 to-[var(--color-surface)] p-8 text-center shadow-sm backdrop-blur-md">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-2xl text-white shadow-md shadow-emerald-500/25">
          🎉
        </div>
        <h3 className="mt-4 text-xl font-black text-[var(--color-text)]">
          Telafi Havuzun Tertemiz!
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--color-text-muted)]">
          Bu haftanın geçmiş günlerinden kalan eksik ya da ertelenmiş hiçbir görevin yok. Harika gidiyorsun!
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={onGoToTasks}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-110"
          >
            <Calendar size={14} />
            <span>Bugünkü Görevlere Dön</span>
          </button>
          <button
            type="button"
            onClick={onGoToBooks}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2.5 text-xs font-extrabold text-[var(--color-text)] transition hover:border-indigo-400"
          >
            <BookOpen size={14} />
            <span>Kütüphaneyi İncele</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Remedial Hero Strip */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-5 text-white shadow-lg shadow-orange-500/20 sm:p-6">
        <div className="pointer-events-none absolute -top-12 -right-12 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-extrabold backdrop-blur-sm">
              <Flame size={13} />
              Akıllı Telafi Havuzu
            </span>
            <h2 className="mt-2 text-xl font-black sm:text-2xl">
              {catchUpTasks.length} telafi görevi seni bekliyor
            </h2>
            <p className="mt-0.5 text-xs text-white/90">
              Yaklaşık {totalQuestions} soruluk eksik çalışmanı adım adım kapatarak serini güçlendir.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onTaskClick(catchUpTasks[0])}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-slate-900 shadow-md transition hover:-translate-y-0.5"
          >
            <Play size={15} fill="currentColor" className="text-orange-500" />
            <span>İlkini Başlat</span>
          </button>
        </div>
      </section>

      {/* Filter + Search */}
      <div className="flex flex-col gap-3 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 p-4 shadow-sm backdrop-blur-md sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {subjects.map((subj) => {
            const isActive = selectedSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setSelectedSubject(subj)}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-white shadow-sm'
                    : 'bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-60">
          <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Telafi görevi ara..."
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 pr-3 pl-9 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-amber-500"
          />
        </div>
      </div>

      {/* Remedial Task Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {filteredTasks.map((task, idx) => {
          const subject = task.subject || 'Genel';
          const theme = getSubjectTheme(subject, idx);
          const title = task.title || task.topic || subject;

          return (
            <div
              key={task.id || task.uniqueKey || idx}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-amber-400/50"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                    style={{
                      backgroundColor: theme.badgeBg || 'rgba(245,158,11,0.15)',
                      color: theme.color || theme.text || '#f59e0b'
                    }}
                  >
                    {subject}
                  </span>
                  {task.pastDayName && (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-600 dark:text-amber-300">
                      {task.pastDayName}
                    </span>
                  )}
                  {task.questionCount > 0 && (
                    <span className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                      · {task.questionCount} soru
                    </span>
                  )}
                </div>

                <h4 className="mt-1.5 truncate text-sm font-black text-[var(--color-text)]">{title}</h4>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleTask(task)}
                  title="Tamamlandı işaretle"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 transition hover:bg-emerald-500 hover:text-white dark:text-emerald-300"
                >
                  <Check size={15} strokeWidth={2.5} />
                </button>

                <button
                  type="button"
                  onClick={() => onTaskClick(task)}
                  className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
                >
                  <Sparkles size={12} />
                  <span>Çöz</span>
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteTask(task)}
                  title="Telafiden kaldır"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] transition hover:border-rose-400 hover:text-rose-500"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
