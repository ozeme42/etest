import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Play,
  ChevronRight,
  Compass,
  Flame,
  Plus,
  BookMarked,
  GraduationCap,
  Layers
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../../config/subjectThemes';

/**
 * Tek çerçeveli, ince ayraçlı ve renkli Kütüphanem ve Yol Haritası sekmesi.
 */
export default function BooksTabPanel({
  studentId,
  booksSummary = [],
  activeReadingBook = null,
  readingStats = {},
  onQuickLogReading,
  personalRoadmap = null,
  myRoadmaps = []
}) {
  const navigate = useNavigate();
  const [selectedSubject, setSelectedSubject] = useState('Tümü');
  const [searchQuery, setSearchQuery] = useState('');

  const { totalSolved, totalTests, avgProgress, subjects } = useMemo(() => {
    let solved = 0;
    let total = 0;
    const subjSet = new Set(['Tümü']);
    booksSummary.forEach((b) => {
      solved += b.solvedTests || 0;
      total += b.totalTests || 0;
      if (b.subject) subjSet.add(b.subject);
    });
    return {
      totalSolved: solved,
      totalTests: total,
      avgProgress: total > 0 ? Math.round((solved / total) * 100) : 0,
      subjects: Array.from(subjSet)
    };
  }, [booksSummary]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return booksSummary.filter((b) => {
      const matchSubj = selectedSubject === 'Tümü' || b.subject === selectedSubject;
      const matchQuery = !q || b.title.toLowerCase().includes(q) || (b.publisher || '').toLowerCase().includes(q);
      return matchSubj && matchQuery;
    });
  }, [booksSummary, selectedSubject, searchQuery]);

  const readingPct =
    activeReadingBook && activeReadingBook.totalPages > 0
      ? Math.min(100, Math.round(((activeReadingBook.currentPage || 0) / activeReadingBook.totalPages) * 100))
      : 0;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
      <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] lg:grid-cols-3 lg:divide-y-0 lg:divide-x">
        <div className="flex flex-col gap-1.5 bg-sky-500/[0.06] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-sky-700 dark:text-sky-300">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-500/18">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Soru bankalarım</span>
            </span>
            <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-xs font-semibold tabular-nums text-sky-700 dark:text-sky-300">
              %{avgProgress}
            </span>
          </div>
          <p className="text-lg font-semibold tabular-nums text-[var(--color-text)]">{booksSummary.length} kitap</p>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-sky-500/20">
            <div className="h-full rounded-full bg-sky-500" style={{ width: `${avgProgress}%` }} />
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">{totalSolved} / {totalTests} test tamamlandı</p>
        </div>

        <div className="flex flex-col gap-1.5 bg-fuchsia-500/[0.06] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-fuchsia-700 dark:text-fuchsia-300">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-fuchsia-500/18">
                <BookMarked className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Bugün okuma</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {readingStats.streak || 0} gün seri
            </span>
          </div>
          <p className="text-lg font-semibold tabular-nums text-[var(--color-text)]">{readingStats.todayPages || 0} sayfa</p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Bu ay: {readingStats.monthPages || 0} sf · {readingStats.monthFinishedBooks || 0} kitap
          </p>
        </div>

        <div className="flex flex-col justify-between gap-1.5 bg-violet-500/[0.06] p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-violet-700 dark:text-violet-300">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/18">
                <Compass className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Yol haritası ve konular</span>
            </span>
            <button
              type="button"
              onClick={() => navigate('/student/konu-takibi')}
              className="min-h-[44px] cursor-pointer rounded-lg bg-violet-500/15 px-2.5 text-xs font-medium text-violet-700 transition hover:bg-violet-600 hover:text-white dark:text-violet-300 sm:min-h-[28px]"
            >
              Haritayı aç
            </button>
          </div>
          <p className="text-lg font-semibold tabular-nums text-[var(--color-text)]">
            {myRoadmaps.length + (personalRoadmap ? 1 : 0)} plan
          </p>
          <p className="text-xs text-[var(--color-text-muted)]">
            {personalRoadmap
              ? `Kişisel havuzda ${personalRoadmap.doneTopics}/${personalRoadmap.totalTopics} konu`
              : 'Müfredat konu ilerlemeni takip et'}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label="Kitap ders filtresi">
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
                    ? 'border-sky-600 bg-sky-600 text-white'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-sky-400 hover:text-[var(--color-text)]'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-60 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-sky-500" aria-hidden="true" />
            <input
              type="text"
              aria-label="Kitap veya yayınevi ara"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kitap veya yayınevi ara..."
              className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-2 pr-3 pl-9 text-base text-[var(--color-text)] outline-none focus:border-sky-500 sm:min-h-[36px] sm:text-sm"
            />
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/books')}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/[0.08] px-3.5 text-sm font-medium text-sky-700 transition hover:bg-sky-500/15 dark:text-sky-300 sm:min-h-[36px]"
          >
            <span>Tam kütüphane</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {filteredBooks.length === 0 ? (
        <div className="bg-sky-500/[0.03] px-4 py-10 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-600 dark:text-sky-300">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-semibold text-[var(--color-text)]">Gösterilecek kitap bulunamadı</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--color-text-muted)]">
            Filtreyi değiştirebilir veya Kitaplarım sayfasından yeni soru bankası ekleyebilirsin.
          </p>
          <button
            type="button"
            onClick={() => navigate('/student/books')}
            className="mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-sky-600 px-4 text-sm font-semibold text-white transition hover:bg-sky-700 sm:min-h-[38px]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Kitaplarım sayfasını aç</span>
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--color-border)]">
          {filteredBooks.map((book, idx) => {
            const theme = getSubjectTheme(book.subject || book.title, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const nextTestTitle = book.nextTest?.name || book.nextTest?.title;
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

            return (
              <div
                key={book.id}
                style={{ borderLeftWidth: '4px', borderLeftColor: theme.accent || theme.color || '#0ea5e9' }}
                className="flex flex-col gap-3 p-3.5 transition hover:bg-sky-500/[0.04] sm:flex-row sm:items-center sm:justify-between sm:p-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <div
                    className="flex h-11 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                    style={{ background: theme.gradient || theme.accent || '#0ea5e9' }}
                  >
                    <SubjectIcon className="h-4 w-4" aria-hidden="true" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: theme.badgeBg || 'rgba(14,165,233,0.12)',
                          color: theme.color || theme.text || '#0284c7'
                        }}
                      >
                        <span>{book.subject || 'Genel'}</span>
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-xs ${statusClass}`}>{statusText}</span>
                      {book.publisher && (
                        <span className="truncate text-xs text-[var(--color-text-muted)]">· {book.publisher}</span>
                      )}
                    </div>

                    <h4 className="mt-1 text-sm font-semibold text-[var(--color-text)] break-words">
                      {book.title}
                    </h4>
                    {nextTestTitle && (
                      <p className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">
                        Sıradaki test: {nextTestTitle}
                      </p>
                    )}

                    <div className="mt-2 flex items-center gap-2.5">
                      <div className="h-1.5 max-w-xs flex-1 overflow-hidden rounded-full bg-[var(--color-border)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max(4, book.progressPct)}%`,
                            background: theme.gradient || theme.accent || '#0ea5e9'
                          }}
                        />
                      </div>
                      <span className="text-xs tabular-nums text-[var(--color-text-muted)]">
                        {book.solvedTests}/{book.totalTests} (%{book.progressPct})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (book.nextTest?.id) {
                        navigate(`/book-quiz/${book.nextTest.id}?studentId=${studentId}`, { state: { from: '/student-v2' } });
                      } else {
                        navigate(`/student/books/${book.id}`);
                      }
                    }}
                    className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-sky-600 px-3.5 text-sm font-semibold text-white transition hover:bg-sky-700 sm:min-h-[36px]"
                  >
                    <Play className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
                    <span className="truncate">Devam et</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(`/student/books/${book.id}`)}
                    className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-medium text-[var(--color-text)] transition hover:bg-[var(--color-surface-hover)] sm:min-h-[36px]"
                  >
                    <span>Detay</span>
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] lg:grid-cols-12 lg:divide-y-0 lg:divide-x">
        <section className="flex flex-col gap-3 bg-fuchsia-500/[0.04] p-3.5 sm:p-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-fuchsia-500/18 text-fuchsia-600 dark:text-fuchsia-300">
                <BookMarked className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Şu an okuduğun kitap</span>
            </span>
            <button
              type="button"
              onClick={() => navigate('/student/reading')}
              className="min-h-[44px] cursor-pointer text-xs font-medium text-fuchsia-700 hover:underline dark:text-fuchsia-300 sm:min-h-[28px]"
            >
              Okuma takibi
            </button>
          </div>

          {activeReadingBook ? (
            <div className="space-y-2.5">
              <p className="text-sm font-semibold text-[var(--color-text)] break-words">{activeReadingBook.title}</p>
              <p className="text-xs text-[var(--color-text-muted)]">
                {activeReadingBook.author || 'Kitap okuma'} · {activeReadingBook.currentPage || 0} / {activeReadingBook.totalPages || '?'} sayfa
              </p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-fuchsia-500/20">
                <div className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500" style={{ width: `${Math.max(4, readingPct)}%` }} />
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {[10, 20, 30].map((pages) => (
                  <button
                    key={pages}
                    type="button"
                    onClick={() => onQuickLogReading?.(activeReadingBook, pages)}
                    aria-label={`${pages} sayfa ekle`}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-fuchsia-500/30 bg-[var(--color-surface)] px-3 text-sm font-medium text-fuchsia-700 transition hover:bg-fuchsia-600 hover:text-white dark:text-fuchsia-300 sm:min-h-[34px] sm:text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{pages} sf</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-2">
              <p className="text-xs text-[var(--color-text-muted)]">Şu an aktif okuduğun kitap seçilmemiş.</p>
              <button
                type="button"
                onClick={() => navigate('/student/reading')}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/12 px-3 text-sm font-medium text-fuchsia-700 transition hover:bg-fuchsia-600 hover:text-white dark:text-fuchsia-300 sm:min-h-[34px] sm:text-xs"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kitap ekle</span>
              </button>
            </div>
          )}
        </section>

        <section className="flex flex-col gap-3 bg-indigo-500/[0.03] p-3.5 sm:p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/18 text-indigo-600 dark:text-indigo-300">
                <Layers className="h-4 w-4" aria-hidden="true" />
              </span>
              <span>Yol haritam ve konu takibi</span>
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/student/konu-takibi')}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg bg-emerald-500/12 px-2.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:text-emerald-300 sm:min-h-[28px]"
              >
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Konu takibi</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/student/roadmap')}
                className="min-h-[44px] cursor-pointer text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300 sm:min-h-[28px]"
              >
                Yol haritaları
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] divide-y divide-[var(--color-border)]">
            {personalRoadmap && (
              <button
                type="button"
                onClick={() => navigate('/my-program?tab=konular')}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 border-l-4 border-l-violet-500 p-3 text-left transition hover:bg-violet-500/[0.06]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--color-text)] break-words">
                    Kişisel konu havuzum ({personalRoadmap.subjectCount} ders)
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-violet-500/20">
                      <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" style={{ width: `${Math.max(4, personalRoadmap.pct)}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-[var(--color-text-muted)]">
                      {personalRoadmap.doneTopics}/{personalRoadmap.totalTopics}
                    </span>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
              </button>
            )}

            {myRoadmaps.slice(0, 3).map(({ assignment, plan, totalTopics, doneTopics, pct }) => (
              <button
                key={assignment.id}
                type="button"
                onClick={() => navigate(`/student/study-plan/${assignment.id}`)}
                className="flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 border-l-4 border-l-indigo-500 p-3 text-left transition hover:bg-indigo-500/[0.06]"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--color-text)] break-words">{plan.title}</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-indigo-500/20">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500" style={{ width: `${Math.max(4, pct)}%` }} />
                    </div>
                    <span className="text-xs tabular-nums text-[var(--color-text-muted)]">
                      {doneTopics}/{totalTopics} (%{pct})
                    </span>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
              </button>
            ))}

            {!personalRoadmap && myRoadmaps.length === 0 && (
              <p className="p-4 text-xs text-[var(--color-text-muted)]">
                Atanmış yol haritası bulunmuyor. Konu takibi ekranından kendi haritanı açabilirsin.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}