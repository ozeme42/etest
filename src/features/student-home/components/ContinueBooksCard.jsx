import React from 'react';
import { BookOpen, ChevronRight, Play } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * Kitaplarından devam et: kompakt kitap satırları, ilerleme çubuğu ve tek dokunuşla çözme.
 */
export default function ContinueBooksCard({ booksSummary = [], studentId }) {
  const navigate = useNavigate();
  const visibleBooks = booksSummary.slice(0, 3);

  return (
    <section aria-label="Kitaplarından devam et" className="sh-card">
      <div className="sh-card-head">
        <div className="sh-sec-title">
          <span className="sh-sec-ico is-sky" aria-hidden="true">
            <BookOpen className="h-4 w-4" />
          </span>
          <div className="sh-sec-text">
            <h3 className="sh-title">Kitaplarından devam et</h3>
            <p className="sh-sub">
              {booksSummary.length > 0 ? `${booksSummary.length} aktif kaynak` : 'Takip edilen kitaplar'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/student/books')}
          className="sh-linkbtn is-sky"
        >
          <span>Tümü ({booksSummary.length})</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {visibleBooks.length === 0 ? (
        <div className="sh-empty-plain">
          Henüz atanmış veya eklenmiş kitabın yok.
        </div>
      ) : (
        <div className="sh-book-list">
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
                ? 'is-done'
                : book.solvedTests > 0
                ? 'is-progress'
                : 'is-idle';

            const handleResume = () => {
              if (book.nextTest?.id) {
                navigate(`/book-quiz/${book.nextTest.id}?studentId=${studentId}`, { state: { from: '/student-v2' } });
              } else {
                navigate(`/student/books/${book.id}`);
              }
            };

            return (
              <div key={book.id} className="sh-book">
                <button
                  type="button"
                  onClick={() => navigate(`/student/books/${book.id}`)}
                  aria-label={`${book.title} detayını aç`}
                  className="sh-book-cover"
                  style={{ background: theme.gradient || theme.accent || '#0ea5e9' }}
                >
                  <SubjectIcon className="h-4 w-4" aria-hidden="true" />
                </button>

                <div className="sh-book-info">
                  <div className="sh-book-top">
                    <button
                      type="button"
                      onClick={() => navigate(`/student/books/${book.id}`)}
                      className="sh-book-title"
                      title={book.title}
                    >
                      {book.title}
                    </button>
                    <span className={`sh-book-status ${statusClass}`}>{statusText}</span>
                  </div>

                  {nextTitle && (
                    <p className="sh-book-next">Sıradaki: {nextTitle}</p>
                  )}

                  <div className="sh-book-progress">
                    <div className="sh-progress">
                      <div
                        style={{
                          width: `${Math.max(4, book.progressPct)}%`,
                          background: theme.gradient || theme.accent || '#0ea5e9'
                        }}
                      />
                    </div>
                    <span className="sh-book-count">
                      {book.solvedTests}/{book.totalTests}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleResume}
                  aria-label={`${book.title} kitabını çöz`}
                  className="sh-book-play"
                >
                  <Play className="h-4 w-4" fill="currentColor" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
