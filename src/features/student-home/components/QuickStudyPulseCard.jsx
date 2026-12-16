import React from 'react';
import { BookMarked, Compass, GraduationCap, Calendar, Plus, ChevronRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Renk vurgulu müfredat kısayolları ve tek dokunuşlu kitap okuma takibi.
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
    <section aria-label="Konu ve okuma özeti" className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-600 dark:text-violet-300">
          <Compass className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <h3 className="text-sm font-semibold text-[var(--color-text)]">Konu ve okuma</h3>
          <p className="text-xs text-[var(--color-text-muted)]">
            {gradeLevel}. sınıf müfredat ve okuma takibin
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => navigate('/student/konu-takibi')}
          className="flex min-h-[44px] min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.07] px-3 py-2 text-left transition hover:bg-emerald-500/[0.13]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-500/18 text-emerald-600 dark:text-emerald-300">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-[var(--color-text)]">Konu ve soru</div>
            <div className="truncate text-xs text-emerald-700 dark:text-emerald-300">{gradeLevel}. sınıf haritası</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/student/meb-curriculum')}
          className="flex min-h-[44px] min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.07] px-3 py-2 text-left transition hover:bg-indigo-500/[0.13]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/18 text-indigo-600 dark:text-indigo-300">
            <Calendar className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-[var(--color-text)]">MEB takip</div>
            <div className="truncate text-xs text-indigo-700 dark:text-indigo-300">Haftalık kazanımlar</div>
          </div>
        </button>
      </div>

      <div className="rounded-xl border border-fuchsia-500/25 bg-fuchsia-500/[0.06] p-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <BookMarked className="h-4 w-4 shrink-0 text-fuchsia-600 dark:text-fuchsia-300" aria-hidden="true" />
            <span className="truncate text-sm font-medium text-[var(--color-text)]">
              {activeReadingBook ? activeReadingBook.title : 'Kitap okuma rutini'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/reading')}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-0.5 text-xs font-medium text-fuchsia-700 hover:underline dark:text-fuchsia-300 sm:min-h-[30px]"
          >
            <span>Okumam</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {activeReadingBook ? (
          <>
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-fuchsia-500/20">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 transition-[width] duration-300"
                  style={{ width: `${Math.max(4, readingPct)}%` }}
                />
              </div>
              <span className="shrink-0 text-xs tabular-nums text-[var(--color-text-muted)]">
                {activeReadingBook.currentPage || 0}/{activeReadingBook.totalPages || '?'} sf
              </span>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[var(--color-text-muted)]">
                Bugün: {readingStats.todayPages || 0} sf · Seri: {readingStats.streak || 0} gün
              </span>
              <div className="flex items-center gap-1.5">
                {[10, 20].map((pages) => (
                  <button
                    key={pages}
                    type="button"
                    onClick={() => onQuickLogReading?.(activeReadingBook, pages)}
                    aria-label={`${pages} sayfa okuma ekle`}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-fuchsia-500/30 bg-[var(--color-surface)] px-3 text-xs font-medium text-fuchsia-700 transition hover:bg-fuchsia-600 hover:text-white dark:text-fuchsia-300 sm:min-h-[32px]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{pages} sf</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
            <span>Bu ay {readingStats.monthPages || 0} sayfa okudun.</span>
            <button
              type="button"
              onClick={() => navigate('/student/reading')}
              className="min-h-[44px] cursor-pointer font-medium text-fuchsia-700 hover:underline dark:text-fuchsia-300 sm:min-h-[30px]"
            >
              Kitap seç
            </button>
          </div>
        )}
      </div>
    </section>
  );
}