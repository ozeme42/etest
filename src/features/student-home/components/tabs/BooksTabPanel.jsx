import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Search,
  Play,
  ChevronRight,
  Compass,
  Flame,
  Plus,
  X,
  BookMarked,
  GraduationCap,
  Layers
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../../config/subjectThemes';

function buildSubjectStyle(theme, fallbackColor = '#0ea5e9') {
  return {
    '--subj-accent': theme?.accent || theme?.color || fallbackColor,
    '--subj-gradient': theme?.gradient || `linear-gradient(135deg, ${theme?.accent || fallbackColor}, ${theme?.color || fallbackColor})`,
    '--subj-badge-bg': theme?.badgeBg || 'rgba(14, 165, 233, 0.12)',
    '--subj-badge-text': theme?.text || theme?.color || '#0284c7',
    '--subj-dark-bg': theme?.darkBg || 'rgba(56, 189, 248, 0.15)'
  };
}

/**
 * Compact premium Kütüphanem ve Yol Haritası sekmesi.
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
    <div className="sht-panel sht-books">
      <section className="sht-books-summary" aria-label="Kütüphane özeti">
        <div className="sht-overview is-sky">
          <div className="sht-overview-head">
            <span className="sht-overview-title">
              <span className="sht-ico is-sky" aria-hidden="true">
                <BookOpen />
              </span>
              <span>Soru bankalarım</span>
            </span>
            <span className="sht-pct-pill">%{avgProgress}</span>
          </div>
          <div className="sht-overview-value">
            <strong>{booksSummary.length}</strong>
            <span>kitap</span>
          </div>
          <div
            className="sht-progress is-sky"
            role="progressbar"
            aria-valuenow={avgProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Kütüphane tamamlanma oranı"
          >
            <span style={{ width: `${avgProgress > 0 ? Math.max(4, avgProgress) : 0}%` }} />
          </div>
          <p className="sht-overview-note">{totalSolved} / {totalTests} test tamamlandı</p>
        </div>

        <div className="sht-overview-duo">
          <div className="sht-overview is-reading">
            <div className="sht-overview-head">
              <span className="sht-overview-title">
                <span className="sht-ico is-fuchsia" aria-hidden="true">
                  <BookMarked />
                </span>
                <span>Bugün okuma</span>
              </span>
              <span className="sht-mini-pill is-flame">
                <Flame aria-hidden="true" />
                {readingStats.streak || 0} gün
              </span>
            </div>
            <div className="sht-overview-value">
              <strong>{readingStats.todayPages || 0}</strong>
              <span>sayfa</span>
            </div>
            <p className="sht-overview-note">
              Bu ay: {readingStats.monthPages || 0} sf · {readingStats.monthFinishedBooks || 0} kitap
            </p>
          </div>

          <div className="sht-overview is-violet">
            <div className="sht-overview-head">
              <span className="sht-overview-title">
                <span className="sht-ico is-violet" aria-hidden="true">
                  <Compass />
                </span>
                <span>Yol haritası</span>
              </span>
              <button
                type="button"
                onClick={() => navigate('/student/konu-takibi')}
                className="sht-inline-btn is-violet"
              >
                Haritayı aç
              </button>
            </div>
            <div className="sht-overview-value">
              <strong>{myRoadmaps.length + (personalRoadmap ? 1 : 0)}</strong>
              <span>plan</span>
            </div>
            <p className="sht-overview-note">
              {personalRoadmap
                ? `Kişisel havuzda ${personalRoadmap.doneTopics}/${personalRoadmap.totalTopics} konu`
                : 'Müfredat konu ilerlemeni takip et'}
            </p>
          </div>
        </div>
      </section>

      <section className="sht-card sht-library" aria-label="Kitaplar">
        <div className="sht-toolbar">
          <div className="sht-filter-scroll" role="group" aria-label="Kitap ders filtresi">
            {subjects.map((subj) => {
              const isActive = selectedSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setSelectedSubject(subj)}
                  className={`sht-filter-chip${isActive ? ' is-active is-sky' : ''}`}
                >
                  {subj}
                </button>
              );
            })}
          </div>

          <div className="sht-toolbar-actions">
            <div className="sht-search">
              <Search aria-hidden="true" />
              <input
                type="text"
                aria-label="Kitap veya yayınevi ara"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Kitap veya yayınevi ara..."
              />
              {searchQuery && (
                <button
                  type="button"
                  className="sht-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label="Aramayı temizle"
                >
                  <X aria-hidden="true" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => navigate('/student/books')}
              className="sht-action-btn"
            >
              <span>Tam kütüphane</span>
              <ChevronRight aria-hidden="true" />
            </button>
          </div>
        </div>

        {filteredBooks.length === 0 ? (
          <div className="sht-empty">
            <span className="sht-empty-ico is-sky" aria-hidden="true">
              <BookOpen />
            </span>
            <p className="sht-empty-title">Gösterilecek kitap bulunamadı</p>
            <p className="sht-empty-text">
              Filtreyi değiştirebilir veya Kitaplarım sayfasından yeni soru bankası ekleyebilirsin.
            </p>
            <button
              type="button"
              onClick={() => navigate('/student/books')}
              className="sht-btn is-sky-solid"
            >
              <Plus aria-hidden="true" />
              <span>Kitaplarım sayfasını aç</span>
            </button>
          </div>
        ) : (
          <div className="sht-book-list">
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
              const statusTone =
                book.progressPct >= 100
                  ? 'is-done'
                  : book.solvedTests > 0
                  ? 'is-active'
                  : 'is-idle';

              return (
                <article
                  key={book.id}
                  className="sht-book"
                  style={buildSubjectStyle(theme, '#0ea5e9')}
                >
                  <div className="sht-book-main">
                    <span
                      className="sht-book-ico"
                      aria-hidden="true"
                      style={{ background: theme.gradient || theme.accent || '#0ea5e9' }}
                    >
                      <SubjectIcon />
                    </span>

                    <div className="sht-book-body">
                      <div className="sht-book-meta">
                        <span className="sht-subject-pill">{book.subject || 'Genel'}</span>
                        <span className={`sht-status-pill ${statusTone}`}>{statusText}</span>
                        {book.publisher && (
                          <span className="sht-book-publisher">· {book.publisher}</span>
                        )}
                      </div>

                      <h4 className="sht-book-title">{book.title}</h4>
                      {nextTestTitle && (
                        <p className="sht-book-next">
                          <span>Sıradaki test:</span> {nextTestTitle}
                        </p>
                      )}

                      <div className="sht-book-progress-row">
                        <div
                          className="sht-progress is-subject"
                          role="progressbar"
                          aria-valuenow={book.progressPct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${book.title} ilerlemesi`}
                        >
                          <span
                            style={{
                              width: `${book.progressPct > 0 ? Math.max(4, book.progressPct) : 0}%`,
                              background: theme.gradient || theme.accent || '#0ea5e9'
                            }}
                          />
                        </div>
                        <span className="sht-book-progress-text">
                          {book.solvedTests}/{book.totalTests} (%{book.progressPct})
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="sht-book-actions">
                    <button
                      type="button"
                      onClick={() => {
                        if (book.nextTest?.id) {
                          navigate(`/book-quiz/${book.nextTest.id}?studentId=${studentId}`, { state: { from: '/student-v2' } });
                        } else {
                          navigate(`/student/books/${book.id}`);
                        }
                      }}
                      className="sht-btn is-book-primary"
                    >
                      <Play aria-hidden="true" fill="currentColor" />
                      <span>Devam et</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/student/books/${book.id}`)}
                      className="sht-btn is-ghost"
                    >
                      <span>Detay</span>
                      <ChevronRight aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <div className="sht-two-col">
        <section className="sht-card sht-reading-card" aria-label="Okuma takibi">
          <div className="sht-card-head">
            <div className="sht-card-title">
              <span className="sht-ico is-fuchsia" aria-hidden="true">
                <BookMarked />
              </span>
              <div>
                <h3>Şu an okuduğun kitap</h3>
                <p>Okuma ritmini canlı tut</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate('/student/reading')}
              className="sht-link-btn is-fuchsia"
            >
              Okuma takibi
            </button>
          </div>

          {activeReadingBook ? (
            <div className="sht-reading-body">
              <div className="sht-reading-book">
                <p className="sht-reading-title">{activeReadingBook.title}</p>
                <p className="sht-reading-meta">
                  {activeReadingBook.author || 'Kitap okuma'} · {activeReadingBook.currentPage || 0} / {activeReadingBook.totalPages || '?'} sayfa
                </p>
              </div>
              <div
                className="sht-progress is-reading"
                role="progressbar"
                aria-valuenow={readingPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Okuma ilerlemesi"
              >
                <span style={{ width: `${readingPct > 0 ? Math.max(4, readingPct) : 0}%` }} />
              </div>
              <div className="sht-quick-log" aria-label="Hızlı okuma ekle">
                {[10, 20, 30].map((pages) => (
                  <button
                    key={pages}
                    type="button"
                    onClick={() => onQuickLogReading?.(activeReadingBook, pages)}
                    aria-label={`${pages} sayfa ekle`}
                    className="sht-quick-btn"
                  >
                    <Plus aria-hidden="true" />
                    <span>{pages} sf</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="sht-inline-empty">
              <span className="sht-inline-empty-ico is-fuchsia" aria-hidden="true">
                <BookOpen />
              </span>
              <div>
                <p>Şu an aktif okuduğun kitap seçilmemiş.</p>
                <span>Okuma takibinden yeni bir kitap başlatabilirsin.</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/student/reading')}
                className="sht-btn is-fuchsia-soft"
              >
                <Plus aria-hidden="true" />
                <span>Kitap ekle</span>
              </button>
            </div>
          )}
        </section>

        <section className="sht-card sht-roadmap-card" aria-label="Yol haritası ve konu takibi">
          <div className="sht-card-head">
            <div className="sht-card-title">
              <span className="sht-ico is-indigo" aria-hidden="true">
                <Layers />
              </span>
              <div>
                <h3>Yol haritam ve konu takibi</h3>
                <p>Konu ilerlemeni takip et</p>
              </div>
            </div>
            <div className="sht-head-actions">
              <button
                type="button"
                onClick={() => navigate('/student/konu-takibi')}
                className="sht-inline-btn is-emerald"
              >
                <GraduationCap aria-hidden="true" />
                <span>Konu takibi</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/student/roadmap')}
                className="sht-link-btn is-indigo"
              >
                Yol haritaları
              </button>
            </div>
          </div>

          <div className="sht-roadmap-list">
            {personalRoadmap && (
              <button
                type="button"
                onClick={() => navigate('/my-program?tab=konular')}
                className="sht-roadmap-item is-violet"
              >
                <span className="sht-roadmap-dot" aria-hidden="true">
                  <GraduationCap />
                </span>
                <span className="sht-roadmap-body">
                  <span className="sht-roadmap-top">
                    <strong>Kişisel konu havuzum</strong>
                    <em>{personalRoadmap.doneTopics}/{personalRoadmap.totalTopics}</em>
                  </span>
                  <span className="sht-roadmap-sub">
                    {personalRoadmap.subjectCount} ders · %{personalRoadmap.pct} tamamlandı
                  </span>
                  <span className="sht-progress is-reading">
                    <span style={{ width: `${personalRoadmap.pct > 0 ? Math.max(4, personalRoadmap.pct) : 0}%` }} />
                  </span>
                </span>
                <ChevronRight className="sht-roadmap-chev" aria-hidden="true" />
              </button>
            )}

            {myRoadmaps.slice(0, 3).map(({ assignment, plan, totalTopics, doneTopics, pct }) => (
              <button
                key={assignment.id}
                type="button"
                onClick={() => navigate(`/student/study-plan/${assignment.id}`)}
                className="sht-roadmap-item is-indigo"
              >
                <span className="sht-roadmap-dot" aria-hidden="true">
                  <Layers />
                </span>
                <span className="sht-roadmap-body">
                  <span className="sht-roadmap-top">
                    <strong>{plan.title}</strong>
                    <em>{doneTopics}/{totalTopics} · %{pct}</em>
                  </span>
                  <span className="sht-roadmap-sub">
                    Atanmış yol haritası · {totalTopics} konu
                  </span>
                  <span className="sht-progress is-indigo">
                    <span style={{ width: `${pct > 0 ? Math.max(4, pct) : 0}%` }} />
                  </span>
                </span>
                <ChevronRight className="sht-roadmap-chev" aria-hidden="true" />
              </button>
            ))}

            {!personalRoadmap && myRoadmaps.length === 0 && (
              <div className="sht-empty is-compact">
                <span className="sht-empty-ico is-indigo" aria-hidden="true">
                  <Layers />
                </span>
                <p className="sht-empty-text">
                  Atanmış yol haritası bulunmuyor. Konu takibi ekranından kendi haritanı açabilirsin.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
