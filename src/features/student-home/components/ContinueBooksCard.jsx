import React from 'react';
import { BookOpen, ChevronRight, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * İnce ayraçlı, renkli kitap sırtı ve ilerleme vurgulu soru bankaları listesi.
 */
export default function ContinueBooksCard({ booksSummary = [], studentId }) {
  const navigate = useNavigate();
  const visibleBooks = booksSummary.slice(0, 3);

  return (
    <section aria-label="Kitaplarından devam et" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
            <BookOpen className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--color-text)]">Kitaplarından devam et</h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              {booksSummary.length > 0 ? `${booksSummary.length} aktif kaynak` : 'Takip edilen kitaplar'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/student/books')}
          className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-0.5 rounded-xl bg-sky-500/[0.08] px-2.5 text-sm font-medium text-sky-700 transition hover:bg-sky-500/15 dark:text-sky-300 sm:min-h-[34px] sm:text-xs"
        >
          <span>Tümü ({booksSummary.length})</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {visibleBooks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-sky-500/30 bg-sky-500/[0.04] px-4 py-5 text-center">
          <p className="text-xs text-[var(--color-text-muted)]">
            Henüz atanmış veya eklenmiş kitabın yok.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
          {visibleBooks.map((book, idx) => {
            const theme = getSubjectTheme(book.subject || book.title, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const nextTitle = book.nextTest?.name || book.nextTest?.title;
            const statusText =
              book.progressPct >= 100
                ? 'Tamamlandı'
                : book.solvedTests > 0
                ? 'Devam ediyor'
                : 'Başlanmadı';
            const statusClass =
              book.progressPct >= 100
                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                : book.solvedTests > 0
                ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
                : 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300';

            const handleResume = () => {
              if (book.nextTest?.id) {
                navigate(`/book-quiz/${book.nextTest.id}?studentId=${studentId}`, { state: { from: '/student-v2' } });
              } else {
                navigate(`/student/books/${book.id}`);
              }
            };

            return (
              <div
                key={book.id}
                style={{ borderLeftWidth: '4px', borderLeftColor: theme.accent || theme.color || '#0ea5e9' }}
                className="flex items-center gap-3 p-3 transition hover:bg-sky-500/[0.04]"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/student/books/${book.id}`)}
                  aria-label={`${book.title} detayını aç`}
                  className="flex h-10 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white"
                  style={{ background: theme.gradient || theme.accent || '#0ea5e9' }}
                >
                  <SubjectIcon className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/student/books/${book.id}`)}
                      className="min-w-0 truncate text-left text-sm font-semibold text-[var(--color-text)] hover:text-sky-600 dark:hover:text-sky-300 cursor-pointer"
                    >
                      {book.title}
                    </button>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs ${statusClass}`}>{statusText}</span>
                  </div>

                  {nextTitle && (
                    <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                      Sıradaki: {nextTitle}
                    </p>
                  )}

                  <div className="mt-2 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-border)]">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{
                          width: `${Math.max(4, book.progressPct)}%`,
                          background: theme.gradient || theme.accent || '#0ea5e9'
                        }}
                      />
                    </div>
                    <span className="shrink-0 text-xs tabular-nums text-[var(--color-text-muted)]">
                      {book.solvedTests}/{book.totalTests}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResume}
                  aria-label={`${book.title} kitabını çöz`}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 text-sm font-medium text-sky-700 transition hover:bg-sky-600 hover:text-white dark:text-sky-300 sm:min-h-[34px] sm:text-xs"
                >
                  <Play className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                  <span>Çöz</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}