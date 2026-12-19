import React from 'react';
import { Play, ChevronRight, Sparkles, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * Focal next-book banner highlighting the highest-priority book for the student.
 */
export default function BooksHeroBanner({ heroBook, studentId }) {
  const navigate = useNavigate();
  if (!heroBook) return null;

  const theme = getSubjectTheme(heroBook.primarySubject || heroBook.title);
  const nextTest = heroBook.nextIncompleteTest;
  const isUrgent = heroBook.remainingDays !== undefined && heroBook.remainingDays <= 3 && heroBook.progressPct < 100;

  return (
    <section
      className="sb-next"
      aria-label="Sıradaki kitap"
      style={{
        background: isUrgent
          ? 'linear-gradient(135deg, #e11d48 0%, #f97316 55%, #f59e0b 100%)'
          : theme.gradient || 'linear-gradient(135deg, #0284c7 0%, #4f46e5 55%, #7c3aed 100%)'
      }}
    >
      <span className="sb-next-glow" aria-hidden="true" />

      <div className="sb-next-main">
        <div className="sb-next-chips">
          <span className="sb-next-chip is-solid">
            <Sparkles size={11} aria-hidden="true" />
            <span>{isUrgent ? 'Acil Kitap Görevi' : 'Sıradaki Kitap'}</span>
          </span>
          <span className="sb-next-chip">
            %{heroBook.progressPct} tamamlandı · {heroBook.totalSolvedTests}/{heroBook.totalAssignedTests} test
          </span>
          {heroBook.remainingDays !== undefined && (
            <span className="sb-next-chip is-time">
              <Clock size={11} aria-hidden="true" />
              <span>{heroBook.remainingDays} gün kaldı</span>
            </span>
          )}
        </div>

        <h2 className="sb-next-title">{heroBook.title}</h2>

        {nextTest && (
          <p className="sb-next-sub">
            <span>Sıradaki test:</span>
            <strong>{nextTest.name || nextTest.title}</strong>
          </p>
        )}
      </div>

      <div className="sb-next-actions">
        {nextTest && (
          <button
            type="button"
            onClick={() => navigate(`/book-quiz/${nextTest.id}?studentId=${studentId}`, { state: { from: '/student/books' } })}
            className="sb-next-btn is-primary"
          >
            <Play size={13} fill="currentColor" aria-hidden="true" />
            <span>Testi Çöz</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate(`/student/books/${heroBook.id}`)}
          className="sb-next-btn is-glass"
        >
          <span>İçeriği Gör</span>
          <ChevronRight size={13} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}
