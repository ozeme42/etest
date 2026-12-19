import React from 'react';
import { BookOpen, Play, ChevronRight, Sparkles, Clock, Plus, Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';
import { getBookRank } from '../domain/booksSelectors';

const STATUS_TABS = [
  { id: 'all', label: 'Tümü' },
  { id: 'in_progress', label: 'Devam Edenler' },
  { id: 'urgent', label: 'Acil' },
  { id: 'completed', label: 'Tamamlananlar' }
];

/**
 * Searchable, filterable book cards grid for StudentBooksPage.
 */
export default function BooksGridView({
  studentId,
  displayedBooks = [],
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  subjectChips = [],
  subjectFilter,
  onSubjectFilterChange,
  sortBy,
  onSortChange,
  onOpenAddModal
}) {
  const navigate = useNavigate();
  const hasActiveFilters = Boolean(searchQuery) || statusFilter !== 'all' || subjectFilter !== 'all';

  const handleResetFilters = () => {
    onSearchChange?.('');
    onStatusFilterChange?.('all');
    onSubjectFilterChange?.('all');
  };

  const openDetail = (bookId) => navigate(`/student/books/${bookId}`);

  return (
    <div className="sb-grid-wrap">
      <div className="sb-filter">
        <div className="sb-status" role="tablist" aria-label="Kitap durumu">
          {STATUS_TABS.map((tab) => {
            const on = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => onStatusFilterChange?.(tab.id)}
                className={`sb-status-chip${on ? ' is-on' : ''}`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="sb-search" role="search">
          <Search size={14} aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange?.(e.target.value)}
            placeholder="Kitap veya yayınevi ara..."
            aria-label="Kitap veya yayınevi ara"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange?.('')}
              className="sb-search-clear"
              aria-label="Aramayı temizle"
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        {subjectChips.length > 2 && (
          <div className="sb-subjects" role="group" aria-label="Ders filtresi">
            {subjectChips.map((chip) => {
              const value = typeof chip === 'string' ? chip : chip.value;
              const label = typeof chip === 'string' ? chip : chip.label || chip.value;
              const on = subjectFilter === value;
              const theme = value !== 'all' ? getSubjectTheme(label) : null;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => onSubjectFilterChange?.(value)}
                  className={`sb-subject-chip${on ? ' is-on' : ''}`}
                  style={on && theme?.gradient ? { background: theme.gradient } : undefined}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="sb-grid-meta">
        <span className="sb-count">{displayedBooks.length} kitap listeleniyor</span>
        <label className="sb-sort">
          <span>Sırala:</span>
          <select
            value={sortBy}
            onChange={(e) => onSortChange?.(e.target.value)}
            aria-label="Kitapları sırala"
          >
            <option value="progress">İlerlemeye Göre</option>
            <option value="success">Başarı Oranına Göre</option>
            <option value="title">İsme Göre (A-Z)</option>
          </select>
        </label>
      </div>

      {displayedBooks.length === 0 ? (
        <div className="sb-empty">
          <span className="sb-empty-emoji" aria-hidden="true">📚</span>
          <h3 className="sb-empty-title">Bu kriterde kitap bulunamadı</h3>
          <p className="sb-empty-sub">
            {hasActiveFilters
              ? 'Filtreleri sıfırlayabilir veya kendi soru bankanı ekleyebilirsin.'
              : 'Henüz takip edilen bir kitabın yok. Kendi soru bankanı ekleyerek başlayabilirsin.'}
          </p>
          <div className="sb-empty-actions">
            {hasActiveFilters && (
              <button type="button" onClick={handleResetFilters} className="sb-btn is-ghost">
                Filtreleri Sıfırla
              </button>
            )}
            <button type="button" onClick={onOpenAddModal} className="sb-btn is-indigo">
              <Plus size={14} aria-hidden="true" />
              <span>Kitap Ekle</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="sb-book-grid">
          {displayedBooks.map((book, idx) => {
            const theme = getSubjectTheme(book.primarySubject || book.title, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const rank = getBookRank(book.progressPct);
            const nextTest = book.nextIncompleteTest;
            const isUrgent = book.remainingDays !== undefined && book.remainingDays <= 5 && book.progressPct < 100;
            const progressPct = Math.min(100, Math.max(0, Number(book.progressPct) || 0));

            return (
              <article key={book.id} className={`sb-book${isUrgent ? ' is-urgent' : ''}`}>
                <div className="sb-book-head">
                  <span
                    className="sb-book-cover"
                    style={{ background: theme.gradient || 'linear-gradient(135deg, #0ea5e9, #4f46e5)' }}
                    aria-hidden="true"
                  >
                    <SubjectIcon size={17} />
                  </span>

                  <div className="sb-book-info">
                    <div className="sb-book-tags">
                      <span
                        className="sb-book-rank"
                        style={{
                          backgroundColor: theme.badgeBg || 'rgba(14, 165, 233, 0.14)',
                          color: theme.color || theme.text || '#0369a1'
                        }}
                      >
                        {rank.label}
                      </span>
                      {isUrgent && (
                        <span className="sb-book-urgent">
                          <Clock size={10} aria-hidden="true" />
                          <span>{book.remainingDays}g</span>
                        </span>
                      )}
                    </div>
                    <h3 className="sb-book-title">{book.title}</h3>
                    {book.publisher && <p className="sb-book-pub">{book.publisher}</p>}
                  </div>
                </div>

                <div className="sb-book-progress">
                  <div className="sb-book-progress-top">
                    <span>{book.totalSolvedTests}/{book.totalAssignedTests} test</span>
                    <strong>%{progressPct}</strong>
                  </div>
                  <div className="sb-book-bar">
                    <span
                      style={{
                        width: `${Math.max(3, progressPct)}%`,
                        background: theme.gradient || theme.accent || '#0ea5e9'
                      }}
                    />
                  </div>
                </div>

                <div className="sb-book-strip" aria-label="Doğru, yanlış, boş ve başarı oranı">
                  <span className="is-d">{book.totalCorrect || 0} D</span>
                  <span className="is-y">{book.totalWrong || 0} Y</span>
                  <span className="is-b">{book.totalBlank || 0} B</span>
                  <strong className="is-rate">%{book.successRate || 0}</strong>
                </div>

                {nextTest && (
                  <p className="sb-book-next">
                    <Sparkles size={11} aria-hidden="true" />
                    <span>Sıradaki: {nextTest.name || nextTest.title}</span>
                  </p>
                )}

                <div className="sb-book-actions">
                  <button
                    type="button"
                    onClick={() => {
                      if (nextTest?.id) {
                        navigate(`/book-quiz/${nextTest.id}?studentId=${studentId}`, { state: { from: '/student/books' } });
                      } else {
                        openDetail(book.id);
                      }
                    }}
                    className="sb-btn is-indigo sb-book-play"
                  >
                    <Play size={12} fill="currentColor" aria-hidden="true" />
                    <span>{nextTest ? 'Çöz' : 'Tekrar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openDetail(book.id)}
                    className="sb-btn is-ghost sb-book-detail"
                  >
                    <span>Detay</span>
                    <ChevronRight size={13} aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
