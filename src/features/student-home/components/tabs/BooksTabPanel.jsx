import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Play,
  ChevronRight,
  Compass,
  Flame,
  Plus,
  Sparkles,
  BookMarked,
  GraduationCap,
  Layers
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../../config/subjectThemes';

/**
 * Command-center Library tab showing tracked books, reading habit, and roadmaps.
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
    <div className="flex flex-col gap-5">
      {/* Top 3 Bento Library KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <div className="relative overflow-hidden rounded-[24px] border border-sky-500/25 bg-gradient-to-br from-sky-500/12 via-blue-500/6 to-[var(--color-surface)] p-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-sm shadow-sky-500/25">
              <BookOpen size={16} />
            </span>
            <span className="shrink-0 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-black tabular-nums text-sky-600 dark:text-sky-300">
              %{avgProgress}
            </span>
          </div>
          <p className="mt-3 text-xs font-bold text-[var(--color-text-muted)]">Soru Bankalarım</p>
          <p className="mt-0.5 text-xl font-black tabular-nums text-[var(--color-text)] sm:text-2xl">
            {booksSummary.length} Kitap
          </p>
          <p className="mt-0.5 truncate text-[11px] font-semibold text-[var(--color-text-muted)]">
            {totalSolved} / {totalTests} test tamamlandı
          </p>
        </div>

        <div className="relative overflow-hidden rounded-[24px] border border-fuchsia-500/25 bg-gradient-to-br from-fuchsia-500/12 via-pink-500/6 to-[var(--color-surface)] p-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-pink-600 text-white shadow-sm shadow-fuchsia-500/25">
              <BookMarked size={16} />
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-black text-amber-600 dark:text-amber-300">
              <Flame size={11} />
              {readingStats.streak || 0} gün
            </span>
          </div>
          <p className="mt-3 text-xs font-bold text-[var(--color-text-muted)]">Bugün Okuma</p>
          <p className="mt-0.5 text-xl font-black tabular-nums text-[var(--color-text)] sm:text-2xl">
            {readingStats.todayPages || 0} <span className="text-xs font-bold text-[var(--color-text-muted)]">sf</span>
          </p>
          <p className="mt-0.5 truncate text-[11px] font-semibold text-[var(--color-text-muted)]">
            Bu ay: {readingStats.monthPages || 0} sf · {readingStats.monthFinishedBooks || 0} kitap
          </p>
        </div>

        <div className="col-span-2 relative overflow-hidden rounded-[24px] border border-violet-500/25 bg-gradient-to-br from-violet-500/12 via-indigo-500/6 to-[var(--color-surface)] p-4 shadow-sm backdrop-blur-xl sm:col-span-1">
          <div className="flex items-center justify-between gap-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-sm shadow-violet-500/25">
              <Compass size={16} />
            </span>
            <button
              type="button"
              onClick={() => navigate('/student/konu-takibi')}
              className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-violet-600 transition hover:bg-violet-500 hover:text-white dark:text-violet-300"
            >
              Haritayı Aç →
            </button>
          </div>
          <p className="mt-3 text-xs font-bold text-[var(--color-text-muted)]">Yol Haritası &amp; Konular</p>
          <p className="mt-0.5 text-xl font-black tabular-nums text-[var(--color-text)] sm:text-2xl">
            {myRoadmaps.length + (personalRoadmap ? 1 : 0)} Plan
          </p>
          <p className="mt-0.5 truncate text-[11px] font-semibold text-[var(--color-text-muted)]">
            {personalRoadmap
              ? `Kişisel havuzda ${personalRoadmap.doneTopics}/${personalRoadmap.totalTopics} konu`
              : 'Müfredat konu ilerlemeni takip et'}
          </p>
        </div>
      </div>

      {/* Filter & Search Bar + Quick Library Link */}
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
                    ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-sm shadow-sky-500/25'
                    : 'bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {subj}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search size={15} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kitap veya yayınevi ara..."
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 pr-3 pl-9 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={() => navigate('/student/books')}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-extrabold text-[var(--color-text)] transition hover:border-indigo-400 hover:text-indigo-500"
          >
            <span>Tam Kütüphane</span>
            <ChevronRight size={13} />
          </button>
        </div>
      </div>

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <div className="rounded-[26px] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/85 px-6 py-12 text-center backdrop-blur-xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-500/12 text-sky-500">
            <BookOpen size={24} />
          </div>
          <p className="mt-3 text-sm font-black text-[var(--color-text)]">Gösterilecek kitap bulunamadı</p>
          <p className="mx-auto mt-1 max-w-sm text-xs text-[var(--color-text-muted)]">
            Filtreyi değiştirebilir veya Kitaplarım sayfasından yeni soru bankası ekleyebilirsin.
          </p>
          <button
            type="button"
            onClick={() => navigate('/student/books')}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:brightness-110"
          >
            <Plus size={14} />
            <span>Kitaplarım Sayfasını Aç</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBooks.map((book, idx) => {
            const theme = getSubjectTheme(book.subject || book.title, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const nextTestTitle = book.nextTest?.name || book.nextTest?.title;

            return (
              <div
                key={book.id}
                className="group flex flex-col justify-between rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400/50 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <div
                      className="flex h-13 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-md transition-transform duration-200 group-hover:scale-105"
                      style={{ background: theme.gradient || 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
                    >
                      <SubjectIcon size={18} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <span
                          className="truncate rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                          style={{
                            backgroundColor: theme.badgeBg || 'rgba(99,102,241,0.14)',
                            color: theme.color || theme.text || '#6366f1'
                          }}
                        >
                          {book.subject || 'Genel'}
                        </span>
                        <span className="shrink-0 rounded-full bg-[var(--color-bg)] px-2 py-0.5 text-[11px] font-black tabular-nums text-[var(--color-text)]">
                          %{book.progressPct}
                        </span>
                      </div>

                      <h4 className="mt-1.5 line-clamp-2 text-sm font-black leading-snug text-[var(--color-text)]">
                        {book.title}
                      </h4>
                      {book.publisher && (
                        <p className="mt-0.5 truncate text-[11px] font-semibold text-[var(--color-text-muted)]">
                          {book.publisher}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-4">
                    <div className="mb-1 flex items-center justify-between text-[11px] font-bold text-[var(--color-text-muted)]">
                      <span>İlerleme</span>
                      <span className="tabular-nums">
                        {book.solvedTests} / {book.totalTests} test
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg)]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(4, book.progressPct)}%`,
                          background: theme.gradient || theme.accent || '#6366f1'
                        }}
                      />
                    </div>
                  </div>

                  {nextTestTitle && (
                    <div className="mt-3 flex items-center gap-1.5 truncate rounded-xl bg-[var(--color-bg)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
                      <Sparkles size={12} className="shrink-0 text-indigo-500" />
                      <span className="truncate font-bold text-[var(--color-text)]">{nextTestTitle}</span>
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (book.nextTest?.id) {
                        navigate(`/book-quiz/${book.nextTest.id}?studentId=${studentId}`, { state: { from: '/student-v2' } });
                      } else {
                        navigate(`/student/books/${book.id}`);
                      }
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-3 py-2 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
                  >
                    <Play size={12} fill="currentColor" />
                    <span>Devam Et</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(`/student/books/${book.id}`)}
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] transition hover:border-indigo-400 hover:text-indigo-500"
                  >
                    <span>Detay</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reading & Roadmaps Clean Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Reading Habit Card */}
        <section className="flex flex-col justify-between rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-pink-600 text-white shadow-xs">
                  <BookMarked size={15} />
                </span>
                <h3 className="text-sm font-black text-[var(--color-text)]">Şu An Okuduğun Kitap</h3>
              </div>
              <button
                type="button"
                onClick={() => navigate('/student/reading')}
                className="text-xs font-extrabold text-fuchsia-600 hover:underline dark:text-fuchsia-300"
              >
                Okuma Takibi →
              </button>
            </div>

            {activeReadingBook ? (
              <div className="mt-4 rounded-2xl border border-fuchsia-500/20 bg-gradient-to-br from-fuchsia-500/8 to-violet-500/5 p-4">
                <p className="truncate text-sm font-black text-[var(--color-text)]">{activeReadingBook.title}</p>
                <p className="mt-0.5 text-xs font-medium text-[var(--color-text-muted)]">
                  {activeReadingBook.author || 'Kitap Okuma'} · {activeReadingBook.currentPage || 0} / {activeReadingBook.totalPages || '?'} sf
                </p>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-600 transition-all duration-500"
                    style={{ width: `${Math.max(4, readingPct)}%` }}
                  />
                </div>

                <div className="mt-3.5 flex flex-wrap gap-2">
                  {[10, 20, 30].map((pages) => (
                    <button
                      key={pages}
                      type="button"
                      onClick={() => onQuickLogReading?.(activeReadingBook, pages)}
                      className="inline-flex items-center gap-1 rounded-xl border border-fuchsia-500/25 bg-[var(--color-surface)] px-3 py-1.5 text-xs font-extrabold text-fuchsia-600 transition hover:bg-fuchsia-500 hover:text-white dark:text-fuchsia-300"
                    >
                      <Plus size={12} />
                      <span>{pages} sf</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-center">
                <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                  Şu an aktif okuduğun kitap seçilmemiş.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/student/reading')}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-xl bg-fuchsia-500/12 px-3 py-1.5 text-xs font-extrabold text-fuchsia-600 transition hover:bg-fuchsia-500 hover:text-white dark:text-fuchsia-300"
                >
                  <Plus size={12} />
                  <span>Kitap Ekle</span>
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Roadmaps & Subject Map Card */}
        <section className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-xs">
                <Layers size={15} />
              </span>
              <h3 className="text-sm font-black text-[var(--color-text)]">Yol Haritam &amp; Konu Takibi</h3>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate('/student/konu-takibi')}
                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/12 px-2.5 py-1 text-[11px] font-extrabold text-emerald-600 transition hover:bg-emerald-500 hover:text-white dark:text-emerald-300"
              >
                <GraduationCap size={12} />
                <span>Konu &amp; Soru Takibi</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/student/roadmap')}
                className="text-xs font-extrabold text-indigo-600 hover:underline dark:text-indigo-300"
              >
                Yol Haritaları →
              </button>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {personalRoadmap && (
              <button
                type="button"
                onClick={() => navigate('/my-program?tab=konular')}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-violet-500/25 bg-gradient-to-r from-violet-500/10 to-indigo-500/5 p-3.5 text-left transition hover:border-violet-400"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-[var(--color-text)]">
                    Kişisel Konu Havuzum ({personalRoadmap.subjectCount} Ders)
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-bg)]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                        style={{ width: `${Math.max(4, personalRoadmap.pct)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-extrabold tabular-nums text-[var(--color-text-muted)]">
                      {personalRoadmap.doneTopics}/{personalRoadmap.totalTopics}
                    </span>
                  </div>
                </div>
                <ChevronRight size={16} className="shrink-0 text-[var(--color-text-muted)]" />
              </button>
            )}

            {myRoadmaps.slice(0, 3).map(({ assignment, plan, totalTopics, doneTopics, pct }) => (
              <button
                key={assignment.id}
                type="button"
                onClick={() => navigate(`/student/study-plan/${assignment.id}`)}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5 text-left transition hover:border-indigo-400"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-500">
                    <Compass size={16} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-black text-[var(--color-text)]">{plan.title}</p>
                    <div className="mt-1 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--color-surface)]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <span className="text-[11px] font-extrabold tabular-nums text-[var(--color-text-muted)]">
                        {doneTopics}/{totalTopics} (%{pct})
                      </span>
                    </div>
                  </div>
                </div>
                <ChevronRight size={16} className="shrink-0 text-[var(--color-text-muted)]" />
              </button>
            ))}

            {!personalRoadmap && myRoadmaps.length === 0 && (
              <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-center">
                <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                  Atanmış yol haritası bulunmuyor. Yukarıdan Konu &amp; Soru Takibi haritanı açabilirsin.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}