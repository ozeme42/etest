import React from 'react';
import { BookOpen, Play, ChevronRight, Sparkles, Clock, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { FilterBar, EmptyState } from '../../../components/v2';
import { getSubjectTheme } from '../../../config/subjectThemes';
import { getBookRank } from '../domain/booksSelectors';

/**
 * Searchable, filterable v2 book cards grid.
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

  const statusTabs = [
    { id: 'all', label: 'Tümü', gradient: 'from-indigo-500 to-violet-600' },
    { id: 'in_progress', label: 'Devam Edenler', gradient: 'from-sky-500 to-blue-600' },
    { id: 'urgent', label: 'Acil', gradient: 'from-rose-500 to-orange-500' },
    { id: 'completed', label: 'Tamamlananlar', gradient: 'from-emerald-500 to-teal-500' }
  ];

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <FilterBar
          tabs={statusTabs}
          activeTab={statusFilter}
          onTabChange={onStatusFilterChange}
          searchQuery={searchQuery}
          onSearchChange={onSearchChange}
          searchPlaceholder="Kitap veya yayınevi ara..."
          chips={subjectChips.length > 2 ? subjectChips : []}
          activeChip={subjectFilter}
          onChipChange={onSubjectFilterChange}
          chipLabel="Ders:"
        />

        {/* Sort row */}
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-[var(--color-text-muted)]">
            {displayedBooks.length} kitap listeleniyor
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[var(--color-text-muted)]">Sırala:</span>
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value)}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            >
              <option value="progress">İlerlemeye Göre</option>
              <option value="success">Başarı Oranına Göre</option>
              <option value="title">İsme Göre (A-Z)</option>
            </select>
          </div>
        </div>
      </div>

      {displayedBooks.length === 0 ? (
        <EmptyState
          icon="📚"
          title="Bu kriterde kitap bulunamadı"
          description="Filtreleri sıfırlayabilir veya kendi soru bankanı ekleyebilirsin."
          action={
            <button
              type="button"
              onClick={onOpenAddModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm"
            >
              <Plus size={14} />
              <span>Kitap Ekle</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
          {displayedBooks.map((book, idx) => {
            const theme = getSubjectTheme(book.primarySubject || book.title, idx);
            const SubjectIcon = theme.icon || BookOpen;
            const rank = getBookRank(book.progressPct);
            const nextTest = book.nextIncompleteTest;
            const isUrgent = book.remainingDays !== undefined && book.remainingDays <= 5 && book.progressPct < 100;

            return (
              <div
                key={book.id}
                className="flex flex-col justify-between rounded-2xl sm:rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-3 sm:p-4 shadow-xs backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400/50 hover:shadow-md"
              >
                <div>
                  {/* Header */}
                  <div className="flex items-start gap-2 sm:gap-3">
                    <div
                      className="flex h-10 w-8 sm:h-12 sm:w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                      style={{ background: theme.gradient || 'linear-gradient(135deg, #6366f1, #4f46e5)' }}
                    >
                      <SubjectIcon size={16} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span
                          className="truncate rounded-full px-1.5 sm:px-2 py-0.5 text-[9px] sm:text-[10px] font-extrabold"
                          style={{
                            backgroundColor: theme.badgeBg || 'rgba(99,102,241,0.14)',
                            color: theme.color || theme.text || '#6366f1'
                          }}
                        >
                          {rank.label}
                        </span>
                        {isUrgent && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500/15 px-1.5 py-0.5 text-[9px] sm:text-[10px] font-extrabold text-rose-600 dark:text-rose-300">
                            <Clock size={9} />
                            {book.remainingDays}g
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1 line-clamp-2 text-xs sm:text-sm font-black leading-snug text-[var(--color-text)]">
                        {book.title}
                      </h3>
                      {book.publisher && (
                        <p className="mt-0.5 truncate text-[10px] sm:text-[11px] font-semibold text-[var(--color-text-muted)]">
                          {book.publisher}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Progress & Stats */}
                  <div className="mt-3 sm:mt-4">
                    <div className="mb-1 flex items-center justify-between text-[10px] sm:text-[11px] font-bold">
                      <span className="text-[var(--color-text-muted)]">
                        {book.totalSolvedTests}/{book.totalAssignedTests}
                      </span>
                      <span className="font-black text-[var(--color-text)]">%{book.progressPct}</span>
                    </div>
                    <div className="h-1.5 sm:h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg)]">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(4, book.progressPct)}%`,
                          background: theme.gradient || theme.accent || '#6366f1'
                        }}
                      />
                    </div>
                  </div>

                  {/* D/Y/B Mini Strip */}
                  <div className="mt-2.5 sm:mt-3 flex items-center justify-between rounded-xl bg-[var(--color-bg)] px-2 sm:px-3 py-1.5 sm:py-2 text-[10px] sm:text-[11px] font-bold">
                    <span className="text-emerald-600 dark:text-emerald-300">{book.totalCorrect || 0}D</span>
                    <span className="text-rose-600 dark:text-rose-300">{book.totalWrong || 0}Y</span>
                    <span className="text-[var(--color-text-muted)]">{book.totalBlank || 0}B</span>
                    <span className="font-black text-indigo-600 dark:text-indigo-300">%{book.successRate || 0}</span>
                  </div>

                  {nextTest && (
                    <p className="mt-2 truncate text-[10px] sm:text-[11px] font-semibold text-[var(--color-text-muted)]">
                      <Sparkles size={10} className="mr-1 inline text-indigo-500" />
                      <span className="font-bold text-[var(--color-text)]">{nextTest.name || nextTest.title}</span>
                    </p>
                  )}
                </div>

                {/* Actions */}
                <div className="mt-3 sm:mt-4 flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (nextTest?.id) {
                        navigate(`/book-quiz/${nextTest.id}?studentId=${studentId}`, { state: { from: '/student/books' } });
                      } else {
                        navigate(`/student/books/${book.id}`);
                      }
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
                  >
                    <Play size={11} fill="currentColor" />
                    <span>{nextTest ? 'Çöz' : 'Tekrar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate(`/student/books/${book.id}`)}
                    className="inline-flex items-center gap-0.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-bold text-[var(--color-text)] transition hover:border-indigo-400 hover:text-indigo-500"
                  >
                    <span>Detay</span>
                    <ChevronRight size={12} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
