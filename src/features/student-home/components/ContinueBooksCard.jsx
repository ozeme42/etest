import React from 'react';
import { BookOpen, ChevronRight, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * Sleek mini-book cards for resuming tracked books in one tap.
 */
export default function ContinueBooksCard({ booksSummary = [], studentId }) {
  const navigate = useNavigate();
  const visibleBooks = booksSummary.slice(0, 3);

  return (
    <section className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-sm shadow-sky-500/20">
            <BookOpen size={15} />
          </span>
          <div>
            <h3 className="text-sm font-black text-[var(--color-text)]">Kitaplarından Devam Et</h3>
            <p className="text-[11px] font-medium text-[var(--color-text-muted)]">
              {booksSummary.length > 0 ? `${booksSummary.length} aktif kaynak` : 'Takip edilen kitaplar'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/student/books')}
          className="inline-flex items-center gap-0.5 rounded-xl bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-extrabold text-indigo-600 transition hover:bg-indigo-500/10 dark:text-indigo-400"
        >
          <span>Tümü ({booksSummary.length})</span>
          <ChevronRight size={14} />
        </button>
      </div>

      {visibleBooks.length === 0 ? (
        <div className="mt-3.5 rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-5 text-center">
          <BookOpen size={20} className="mx-auto text-[var(--color-text-muted)]" />
          <p className="mt-1.5 text-xs font-semibold text-[var(--color-text-muted)]">
            Henüz atanmış veya eklenmiş kitabın yok.
          </p>
        </div>
      ) : (
        <div className="mt-3.5 space-y-2.5">
          {visibleBooks.map((book, idx) => {
            const theme = getSubjectTheme(book.subject || book.title, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const nextTitle = book.nextTest?.name || book.nextTest?.title;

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
                className="group flex items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/80 p-3 transition hover:-translate-y-0.5 hover:border-indigo-400/50 hover:bg-[var(--color-surface)]"
              >
                <button
                  type="button"
                  onClick={() => navigate(`/student/books/${book.id}`)}
                  className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition group-hover:scale-105"
                  style={{ background: theme.gradient || 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
                  title={book.title}
                >
                  <SubjectIcon size={17} />
                </button>

                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => navigate(`/student/books/${book.id}`)}
                    className="block w-full truncate text-left text-[13px] font-black text-[var(--color-text)] hover:text-indigo-500"
                  >
                    {book.title}
                  </button>
                  {nextTitle && (
                    <p className="truncate text-[10px] font-semibold text-[var(--color-text-muted)]">
                      Sıradaki: {nextTitle}
                    </p>
                  )}
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-border)]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(4, book.progressPct)}%`,
                          background: theme.gradient || theme.accent || '#6366f1'
                        }}
                      />
                    </div>
                    <span className="shrink-0 text-[11px] font-extrabold tabular-nums text-[var(--color-text-muted)]">
                      {book.solvedTests}/{book.totalTests}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResume}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)] shadow-xs transition hover:border-indigo-500 hover:bg-indigo-500 hover:text-white"
                >
                  <Play size={11} fill="currentColor" />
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