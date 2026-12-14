import React, { useState, useMemo } from 'react';
import { Flame, Check, Play, Trash2, Search, Sparkles, BookOpen, Calendar, Headphones, AlertTriangle, GraduationCap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../../config/subjectThemes';

/**
 * Command-center Remedial & Catch-up Pool tab.
 */
export default function RemedialTabPanel({
  catchUpTasks = [],
  onToggleTask,
  onTaskClick,
  onDeleteTask,
  onGoToTasks,
  onGoToBooks
}) {
  const navigate = useNavigate();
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
      <div className="relative overflow-hidden rounded-[26px] border border-emerald-500/25 bg-gradient-to-br from-emerald-500/12 via-teal-500/6 to-[var(--color-surface)] p-8 text-center shadow-sm backdrop-blur-xl sm:p-10">
        <div className="pointer-events-none absolute -top-16 -right-16 h-48 w-48 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="relative">
          <div className="mx-auto flex h-15 w-15 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-2xl text-white shadow-lg shadow-emerald-500/25">
            🎉
          </div>
          <h3 className="mt-4 text-xl font-black text-[var(--color-text)]">
            Telafi Havuzun Tertemiz!
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--color-text-muted)] sm:text-[13px]">
            Bu haftanın geçmiş günlerinden kalan eksik ya da ertelenmiş hiçbir görevin yok. Hatalı sorularını pekiştirmek için Yanlış Defterine de göz atabilirsin.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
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
            <button
              type="button"
              onClick={() => navigate('/wrong-answers')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-xs font-extrabold text-rose-600 transition hover:bg-rose-500 hover:text-white dark:text-rose-300"
            >
              <AlertTriangle size={14} />
              <span>Yanlış Defterim</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/student/konu-takibi')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs font-extrabold text-emerald-600 transition hover:bg-emerald-500 hover:text-white dark:text-emerald-300"
            >
              <GraduationCap size={14} />
              <span>Konu &amp; Soru Takibi</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Remedial Hero Strip */}
      <section className="relative overflow-hidden rounded-[26px] bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-5 text-white shadow-lg shadow-orange-500/25 sm:p-6">
        <div className="pointer-events-none absolute -top-14 -right-10 h-48 w-48 rounded-full bg-white/18 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 left-1/3 h-36 w-36 rounded-full bg-black/15 blur-2xl" />

        <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/22 px-3 py-1 text-[11px] font-extrabold backdrop-blur-sm">
              <Flame size={13} />
              Akıllı Telafi Havuzu
            </span>
            <h2 className="mt-2.5 text-xl font-black sm:text-2xl">
              {catchUpTasks.length} telafi görevi seni bekliyor
            </h2>
            <p className="mt-0.5 text-xs font-medium text-white/90">
              Yaklaşık {totalQuestions} soruluk eksik çalışmanı adım adım kapatarak serini güçlendir.
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/study-room')}
              className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-white/18 px-4 py-3 text-xs font-extrabold text-white backdrop-blur-sm transition hover:bg-white/28"
            >
              <Headphones size={15} />
              <span>Odak Odası</span>
            </button>
            <button
              type="button"
              onClick={() => onTaskClick(catchUpTasks[0])}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-black text-slate-900 shadow-lg shadow-black/15 transition hover:-translate-y-0.5"
            >
              <Play size={15} fill="currentColor" className="text-orange-500" />
              <span>İlkini Başlat</span>
            </button>
          </div>
        </div>
      </section>

      {/* Filter + Search */}
      <div className="flex flex-col gap-3 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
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

        <div className="relative w-full sm:w-64">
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
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filteredTasks.map((task, idx) => {
          const subject = task.subject || 'Genel';
          const theme = getSubjectTheme(subject, idx);
          const SubjectIcon = theme.icon || BookOpen;
          const title = task.title || task.topic || subject;
          const accentColor = theme.accent || theme.color || '#f59e0b';

          return (
            <div
              key={task.id || task.uniqueKey || idx}
              className="group relative flex flex-col justify-between gap-3 overflow-hidden rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-xs backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-amber-400/50 hover:shadow-md sm:flex-row sm:items-center"
            >
              <span
                className="absolute top-2.5 bottom-2.5 left-0 w-1 rounded-r-full"
                style={{ backgroundColor: accentColor }}
              />

              <div className="min-w-0 flex-1 pl-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                    style={{
                      backgroundColor: theme.badgeBg || 'rgba(245,158,11,0.15)',
                      color: theme.color || theme.text || '#f59e0b'
                    }}
                  >
                    <SubjectIcon size={10} />
                    <span>{subject}</span>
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

              <div className="flex shrink-0 items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleTask(task)}
                  title="Tamamlandı işaretle"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 transition hover:bg-emerald-500 hover:text-white dark:text-emerald-300"
                >
                  <Check size={14} strokeWidth={2.5} />
                </button>

                <button
                  type="button"
                  onClick={() => onTaskClick(task)}
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110 sm:flex-none"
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