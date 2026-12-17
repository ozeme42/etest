import React from 'react';
import { BookMarked, ChevronRight, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Kompakt okuma kartı: aktif kitap ilerlemesi ve tek dokunuşlu sayfa ekleme.
 */
export default function QuickStudyPulseCard({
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
    <section aria-label="Okuma özeti" className="sh-card">
      <div className="sh-card-head">
        <div className="sh-sec-title">
          <span className="sh-sec-ico is-fuchsia" aria-hidden="true">
            <BookMarked className="h-4 w-4" />
          </span>
          <div className="sh-sec-text">
            <h3 className="sh-title">Okuma</h3>
            <p className="sh-sub">
              Bugün {readingStats.todayPages || 0} sayfa · {readingStats.streak || 0} gün seri
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/student/reading')}
          className="sh-linkbtn is-fuchsia"
        >
          <span>Okumam</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="sh-reading">
        {activeReadingBook ? (
          <>
            <p className="sh-reading-book">{activeReadingBook.title}</p>

            <div className="sh-reading-progress">
              <div className="sh-progress">
                <div style={{ width: `${Math.max(4, readingPct)}%` }} />
              </div>
              <span className="sh-reading-pages">
                {activeReadingBook.currentPage || 0}/{activeReadingBook.totalPages || '?'} sf
              </span>
            </div>

            <div className="sh-reading-foot">
              <span className="sh-reading-stats">
                Bu ay {readingStats.monthPages || 0} sayfa
              </span>
              <div className="sh-reading-actions">
                {[10, 20].map((pages) => (
                  <button
                    key={pages}
                    type="button"
                    onClick={() => onQuickLogReading?.(activeReadingBook, pages)}
                    aria-label={`${pages} sayfa okuma ekle`}
                    className="sh-read-btn"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{pages} sf</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="sh-reading-empty">
            <span>Bu ay {readingStats.monthPages || 0} sayfa okudun.</span>
            <button
              type="button"
              onClick={() => navigate('/student/reading')}
              className="sh-linkbtn is-fuchsia"
            >
              <span>Kitap seç</span>
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
