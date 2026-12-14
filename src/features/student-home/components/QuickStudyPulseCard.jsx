import React from 'react';
import { BookMarked, Compass, GraduationCap, Calendar, Plus, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Compact bento card combining Curriculum Mastery shortcuts and 1-tap Reading Tracker.
 */
export default function QuickStudyPulseCard({
  gradeLevel = 5,
  activeReadingBook = null,
  readingStats = {},
  onQuickLogReading
}) {
  const navigate = useNavigate();

  const readingPct =
    activeReadingBook && activeReadingBook.totalPages > 0
      ? Math.min(100, Math.round(((activeReadingBook.currentPage || 0) / activeReadingBook.totalPages) * 100))
      : 0;

  return (
    <section className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl sm:p-5">
      {/* Curriculum & Mastery Shortcuts */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-sm shadow-violet-500/20">
            <Compass size={15} />
          </span>
          <div>
            <h3 className="text-sm font-black text-[var(--color-text)]">Konu &amp; Okuma Nabzı</h3>
            <p className="text-[11px] font-medium text-[var(--color-text-muted)]">
              {gradeLevel}. Sınıf müfredat &amp; okuma takibin
            </p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => navigate('/student/konu-takibi')}
          className="group flex items-center gap-2 rounded-2xl border border-emerald-500/25 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 px-3 py-2.5 text-left transition hover:-translate-y-0.5 hover:border-emerald-400/60"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/18 text-emerald-600 dark:text-emerald-300">
            <GraduationCap size={14} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-black text-[var(--color-text)]">Konu &amp; Soru</div>
            <div className="truncate text-[10px] font-bold text-emerald-600 dark:text-emerald-300">
              {gradeLevel}. Sınıf Haritası
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/student/meb-curriculum')}
          className="group flex items-center gap-2 rounded-2xl border border-violet-500/25 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 px-3 py-2.5 text-left transition hover:-translate-y-0.5 hover:border-violet-400/60"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-violet-500/18 text-violet-600 dark:text-violet-300">
            <Calendar size={14} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-black text-[var(--color-text)]">MEB Takip</div>
            <div className="truncate text-[10px] font-bold text-violet-600 dark:text-violet-300">
              Haftalık Kazanımlar
            </div>
          </div>
        </button>
      </div>

      {/* Reading Quick Logger */}
      <div className="mt-3 rounded-2xl border border-fuchsia-500/20 bg-gradient-to-br from-fuchsia-500/8 via-pink-500/4 to-[var(--color-bg)] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <BookMarked size={14} className="shrink-0 text-fuchsia-500" />
            <span className="truncate text-xs font-black text-[var(--color-text)]">
              {activeReadingBook ? activeReadingBook.title : 'Kitap Okuma Rutini'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/reading')}
            className="inline-flex shrink-0 items-center gap-0.5 text-[11px] font-extrabold text-fuchsia-600 hover:underline dark:text-fuchsia-300"
          >
            <span>Okumam</span>
            <ChevronRight size={12} />
          </button>
        </div>

        {activeReadingBook ? (
          <>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 transition-all duration-500"
                  style={{ width: `${Math.max(5, readingPct)}%` }}
                />
              </div>
              <span className="shrink-0 text-[10px] font-extrabold tabular-nums text-[var(--color-text-muted)]">
                {activeReadingBook.currentPage || 0}/{activeReadingBook.totalPages || '?'} sf
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-[var(--color-text-muted)]">
                Bugün: {readingStats.todayPages || 0} sf · Seri: {readingStats.streak || 0} gün
              </span>
              <div className="flex items-center gap-1.5">
                {[10, 20].map((pages) => (
                  <button
                    key={pages}
                    type="button"
                    onClick={() => onQuickLogReading?.(activeReadingBook, pages)}
                    className="inline-flex items-center gap-0.5 rounded-lg border border-fuchsia-500/30 bg-[var(--color-surface)] px-2 py-1 text-[10px] font-black text-fuchsia-600 transition hover:bg-fuchsia-500 hover:text-white dark:text-fuchsia-300"
                  >
                    <Plus size={10} />
                    <span>{pages} sf</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-[var(--color-text-muted)]">
            <span>Bu ay {readingStats.monthPages || 0} sayfa okudun.</span>
            <button
              type="button"
              onClick={() => navigate('/student/reading')}
              className="font-extrabold text-fuchsia-600 hover:underline dark:text-fuchsia-300"
            >
              Kitap Seç →
            </button>
          </div>
        )}
      </div>
    </section>
  );
}