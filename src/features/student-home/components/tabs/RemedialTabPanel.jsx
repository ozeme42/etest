import React, { useState, useMemo } from 'react';
import {
  Flame,
  Check,
  Play,
  Trash2,
  Search,
  BookOpen,
  Calendar,
  Headphones,
  AlertTriangle,
  GraduationCap,
  CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../../config/subjectThemes';

/**
 * Tek çerçeveli, ince ayraçlı ve renk vurgulu Telafi Havuzu sekmesi.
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
      <div className="rounded-xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/[0.08] via-teal-500/[0.04] to-transparent p-5 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/18 text-emerald-600 dark:text-emerald-300">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <span className="mt-3 inline-block rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          Durum: Eksik görev yok
        </span>
        <h3 className="mt-2 text-lg font-semibold text-[var(--color-text)]">
          Telafi havuzun temiz
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs text-[var(--color-text-muted)] sm:text-sm">
          Bu haftanın geçmiş günlerinden kalan ertelenmiş görevin bulunmuyor. İstersen yanlış defterine göz atabilirsin.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-center">
          <button
            type="button"
            onClick={onGoToTasks}
            className="col-span-2 inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white transition hover:bg-indigo-700 sm:min-h-[38px]"
          >
            <Calendar className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Bugünkü görevlere dön</span>
          </button>
          <button
            type="button"
            onClick={onGoToBooks}
            className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/[0.08] px-3.5 text-sm font-medium text-sky-700 transition hover:bg-sky-500/15 dark:text-sky-300 sm:min-h-[38px]"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Kütüphane</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/wrong-answers')}
            className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] px-3.5 text-sm font-medium text-amber-700 transition hover:bg-amber-500/15 dark:text-amber-300 sm:min-h-[38px]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Yanlış defteri</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/student/konu-takibi')}
            className="col-span-2 inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.08] px-3.5 text-sm font-medium text-emerald-700 transition hover:bg-emerald-500/15 dark:text-emerald-300 sm:min-h-[38px]"
          >
            <GraduationCap className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Konu ve soru takibi</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
      <section className="flex flex-col gap-3 border-l-4 border-l-amber-500 bg-gradient-to-r from-amber-500/[0.09] via-orange-500/[0.05] to-transparent p-3.5 md:flex-row md:items-center md:justify-between sm:p-4">
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/12 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
            <Flame className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Durum: Telafi bekliyor</span>
          </span>
          <h2 className="mt-1.5 text-lg font-semibold text-[var(--color-text)] break-words">
            {catchUpTasks.length} telafi görevi bekliyor
          </h2>
          <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
            Yaklaşık {totalQuestions} soruluk eksik çalışmayı sırayla tamamlayabilirsin.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
          <button
            type="button"
            onClick={() => navigate('/study-room')}
            className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-violet-500/25 bg-violet-500/[0.08] px-3.5 text-sm font-medium text-violet-700 transition hover:bg-violet-500/15 dark:text-violet-300 sm:min-h-[38px]"
          >
            <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Odak odası</span>
          </button>
          <button
            type="button"
            onClick={() => onTaskClick(catchUpTasks[0])}
            className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white transition hover:bg-amber-700 sm:min-h-[38px]"
          >
            <Play className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true" />
            <span className="truncate">İlkini başlat</span>
          </button>
        </div>
      </section>

      <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Ders filtresi">
          {subjects.map((subj) => {
            const isActive = selectedSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedSubject(subj)}
                className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-sm font-medium transition sm:min-h-[34px] sm:text-xs ${
                  isActive
                    ? 'border-amber-600 bg-amber-600 text-white'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-amber-400 hover:text-[var(--color-text)]'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-amber-500" aria-hidden="true" />
          <input
            type="text"
            aria-label="Telafi görevi ara"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Telafi görevi ara..."
            className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pr-3 pl-9 text-base text-[var(--color-text)] outline-none focus:border-amber-500 sm:min-h-[36px] sm:text-sm"
          />
        </div>
      </div>

      <div className="divide-y divide-[var(--color-border)]">
        {filteredTasks.length === 0 ? (
          <p className="p-6 text-center text-sm text-[var(--color-text-muted)]">
            Aramana uygun telafi görevi bulunamadı.
          </p>
        ) : (
          filteredTasks.map((task, idx) => {
            const subject = task.subject || 'Genel';
            const theme = getSubjectTheme(subject, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const title = task.title || task.topic || subject;

            return (
              <div
                key={task.id || task.uniqueKey || idx}
                style={{ borderLeftWidth: '4px', borderLeftColor: theme.accent || theme.color || '#f59e0b' }}
                className="flex flex-col gap-3 p-3.5 transition hover:bg-amber-500/[0.04] sm:flex-row sm:items-center sm:justify-between sm:px-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{
                        backgroundColor: theme.badgeBg || 'rgba(245,158,11,0.14)',
                        color: theme.color || theme.text || '#d97706'
                      }}
                    >
                      <SubjectIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{subject}</span>
                    </span>
                    {task.pastDayName && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs text-amber-700 dark:text-amber-300">
                        {task.pastDayName}
                      </span>
                    )}
                    {task.questionCount > 0 && (
                      <span className="text-xs text-[var(--color-text-muted)]">· {task.questionCount} soru</span>
                    )}
                  </div>
                  <h4 className="mt-1 text-sm font-semibold text-[var(--color-text)] break-words">{title}</h4>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task)}
                    aria-label={`${title} görevini tamamlandı işaretle`}
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 transition hover:bg-emerald-500 hover:text-white dark:text-emerald-300 sm:min-h-[36px] sm:min-w-[36px]"
                  >
                    <Check className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onTaskClick(task)}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-4 text-sm font-medium text-white transition hover:bg-amber-700 sm:min-h-[36px] sm:flex-initial"
                  >
                    <Play className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                    <span>Çöz</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteTask(task)}
                    aria-label={`${title} görevini telafiden kaldır`}
                    className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/[0.08] text-rose-600 transition hover:bg-rose-500 hover:text-white dark:text-rose-300 sm:min-h-[36px] sm:min-w-[36px]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}