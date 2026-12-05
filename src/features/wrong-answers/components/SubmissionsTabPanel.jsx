import React from 'react';
import {
  Search,
  Check,
  Eye,
  Printer,
  FileSpreadsheet,
  Table,
  List,
  LayoutGrid,
  BookOpen
} from 'lucide-react';
import { SUBJECT_CONFIG, getSubjectBadge } from '../domain/wrongAnswersSelectors';
import { PaginationBar } from './PaginationBar';
import { EmptyState } from '../../../components/v2';

export function SubmissionsTabPanel({
  reviewFilter,
  setReviewFilter,
  unreviewedCount,
  reviewedCount,
  currentTabBaseList,
  availableBooks,
  selectedBookId,
  setSelectedBookId,
  selectedBook,
  bookMistakesViewMode,
  setBookMistakesViewMode,
  selectedSubject,
  setSelectedSubject,
  searchQuery,
  setSearchQuery,
  wrongOnlyFilter,
  setWrongOnlyFilter,
  sortBy,
  setSortBy,
  viewMode,
  setViewMode,
  filteredTestSubmissions,
  paginatedSubmissions,
  bookSequentialMistakes,
  currentPage,
  setCurrentPage,
  totalSubmissionsPages,
  totalSubmissionsCount,
  pageSize,
  setPageSize,
  onToggleReviewed,
  onOpenReview,
  onOpenPrint,
  onExportCSV
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Unreviewed vs Reviewed Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] p-1 rounded-2xl flex items-center gap-1">
          <button
            type="button"
            onClick={() => setReviewFilter('unreviewed')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
              reviewFilter === 'unreviewed'
                ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-sm'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            ⏳ Kontrol Edilmeyenler ({unreviewedCount})
          </button>
          <button
            type="button"
            onClick={() => setReviewFilter('reviewed')}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
              reviewFilter === 'reviewed'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-sm'
                : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            ✅ Kontrol Edilenler ({reviewedCount})
          </button>
        </div>

        <button
          type="button"
          onClick={() => setWrongOnlyFilter((v) => !v)}
          className={`px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${
            wrongOnlyFilter
              ? 'bg-rose-500/15 border-rose-500 text-rose-600 dark:text-rose-400'
              : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)]'
          }`}
        >
          {wrongOnlyFilter ? '❌ Sadece Yanlışlı Testler Açık' : 'Tüm Hatalı & Boş Testler'}
        </button>
      </div>

      {/* Book Selector Card */}
      {availableBooks.length > 0 && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 shadow-sm flex flex-col gap-3">
          <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
            <BookOpen size={15} /> Kitaba Göre Sırala &amp; Çalışma Fasikülü Çıkar
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedBookId('all')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                selectedBookId === 'all'
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text)]'
              }`}
            >
              Tüm Kitaplar &amp; Ödevler ({currentTabBaseList.length})
            </button>

            {availableBooks.map((b) => {
              const isSel =
                String(selectedBookId) === String(b.id) ||
                String(selectedBookId).toLowerCase() === String(b.title).toLowerCase();
              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => {
                    setSelectedBookId(b.id);
                    setSortBy('book_order');
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                    isSel
                      ? 'bg-indigo-500/15 border-indigo-500 text-indigo-600 dark:text-indigo-300'
                      : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text)]'
                  }`}
                >
                  <span>{b.title}</span>
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[10px] font-extrabold">
                    {b.totalWrong} Y
                  </span>
                </button>
              );
            })}
          </div>

          {selectedBook && (
            <div className="pt-3 border-t border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-extrabold text-[var(--color-text)]">
                  📖 {selectedBook.title}
                </span>
                <span className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-extrabold">
                  {selectedBook.totalTests} Test
                </span>
                <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-extrabold">
                  ❌ {selectedBook.totalWrong} Yanlış
                </span>
                <span className="px-2 py-0.5 rounded-md bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] text-xs font-extrabold">
                  ⚪ {selectedBook.totalBlank} Boş
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenPrint}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer shadow-sm"
                >
                  <Printer size={13} /> Fasikülü Yazdır / PDF
                </button>
                <button
                  type="button"
                  onClick={() => onExportCSV(selectedBook.title, filteredTestSubmissions)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-extrabold cursor-pointer"
                >
                  <FileSpreadsheet size={13} /> Excel İndir
                </button>
                <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-0.5 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setBookMistakesViewMode('tests')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                      bookMistakesViewMode === 'tests'
                        ? 'bg-indigo-600 text-white'
                        : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    <Table size={12} /> Test Sıralı
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookMistakesViewMode('questions')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                      bookMistakesViewMode === 'questions'
                        ? 'bg-indigo-600 text-white'
                        : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    <List size={12} /> Soru Soru ({selectedBook.totalWrong + selectedBook.totalBlank})
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Subject Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {Object.entries(SUBJECT_CONFIG).map(([key, cfg]) => {
          const isSelected = selectedSubject === key;
          const Icon = cfg.icon;
          const count =
            key === 'Tümü'
              ? currentTabBaseList.length
              : currentTabBaseList.filter((s) => s.subject === key).length;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedSubject(key)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-extrabold whitespace-nowrap cursor-pointer shrink-0 transition-all ${
                isSelected
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white border-indigo-500 shadow-sm'
                  : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              <Icon size={14} />
              <span>{cfg.label}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  isSelected
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--color-surface-hover)] text-[var(--color-text)]'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search + Sort + View Mode */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-2.5 shadow-sm">
        <div className="relative flex-1 min-w-0">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]"
          />
          <input
            type="text"
            placeholder="Test adı, kitap veya konu ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold outline-none cursor-pointer"
          >
            <option value="date_desc">Tarih (En Yeni)</option>
            <option value="date_asc">Tarih (En Eski)</option>
            <option value="wrong_desc">En Çok Yanlış</option>
            <option value="book_order">Kitap Sayfa/Test Sırası</option>
          </select>

          <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-indigo-600 text-white'
                  : 'text-[var(--color-text-muted)]'
              }`}
              title="Tablo Görünümü"
            >
              <Table size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg cursor-pointer ${
                viewMode === 'cards'
                  ? 'bg-indigo-600 text-white'
                  : 'text-[var(--color-text-muted)]'
              }`}
              title="Kart Görünümü"
            >
              <LayoutGrid size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      {selectedBook && bookMistakesViewMode === 'questions' ? (
        bookSequentialMistakes.length === 0 ? (
          <EmptyState
            icon="🎉"
            title="Bu Kitapta Yanlış/Boş Soru Yok"
            description="Harika gidiyorsunuz!"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {bookSequentialMistakes.map((q, idx) => (
              <div
                key={`${q.subId}_${q.qNum}_${idx}`}
                className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">
                    {q.testName} · Soru {q.qNum}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                      q.isWrong
                        ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {q.isWrong ? `Yanlış (${q.userAnswer})` : 'Boş Bırakıldı'}
                  </span>
                </div>
                {q.questionText && (
                  <p className="m-0 text-xs text-[var(--color-text)] line-clamp-3">
                    {q.questionText}
                  </p>
                )}
                {q.imageUrl && (
                  <img
                    src={q.imageUrl}
                    alt={`Soru ${q.qNum}`}
                    className="max-h-44 object-contain rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)]"
                  />
                )}
                <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border)] text-xs">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    Doğru Cevap: {q.correctAnswer || '—'}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => onOpenReview(q.subId, e)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-extrabold cursor-pointer"
                  >
                    <Eye size={12} /> İncele
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      ) : paginatedSubmissions.length === 0 ? (
        <EmptyState
          icon="✨"
          title="Kriterlere Uygun Test Bulunamadı"
          description={
            reviewFilter === 'unreviewed'
              ? 'Tüm testlerini kontrol etmiş veya henüz hata kaydı oluşturmamışsın.'
              : 'Henüz kontrol edildi olarak işaretlenmiş test yok.'
          }
        />
      ) : viewMode === 'table' ? (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[700px] text-xs">
              <thead>
                <tr className="bg-[var(--color-surface-hover)] border-b border-[var(--color-border)] text-[11px] font-extrabold uppercase text-[var(--color-text-muted)]">
                  <th className="text-left px-4 py-3">Ders &amp; Test</th>
                  <th className="text-left px-4 py-3">Yanlış / Boş</th>
                  <th className="text-left px-4 py-3">Tarih</th>
                  <th className="text-right px-4 py-3">İşlemler</th>
                </tr>
              </thead>
              <tbody>
                {paginatedSubmissions.map((sub, idx) => {
                  const badge = getSubjectBadge(sub.subject);
                  const wCount = sub.wrongQuestions?.length || 0;
                  const bCount = sub.blankQuestions?.length || 0;
                  return (
                    <tr
                      key={sub.id || idx}
                      className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold ${badge.pillClass}`}
                          >
                            {sub.subject}
                          </span>
                          {sub.unit && (
                            <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                              {sub.unit}
                            </span>
                          )}
                        </div>
                        <div className="font-extrabold text-sm text-[var(--color-text)]">
                          {sub.testTitle}
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-extrabold">
                            ✓ {sub.correctCount}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 font-extrabold">
                            ✗ {wCount}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] font-extrabold">
                            — {bCount}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap font-bold text-[var(--color-text-muted)]">
                        {sub.submittedAt
                          ? new Date(sub.submittedAt).toLocaleDateString('tr-TR')
                          : '—'}
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => onOpenReview(sub.id, e)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-extrabold cursor-pointer"
                          >
                            <Eye size={12} /> İncele
                          </button>
                          <button
                            type="button"
                            onClick={(e) => onToggleReviewed(sub.id, e)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-extrabold cursor-pointer ${
                              sub.isReviewed
                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] border-[var(--color-border)] hover:text-emerald-600'
                            }`}
                          >
                            <Check size={12} /> {sub.isReviewed ? 'Edildi' : 'Kontrol Et'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {paginatedSubmissions.map((sub, idx) => {
            const badge = getSubjectBadge(sub.subject);
            const wCount = sub.wrongQuestions?.length || 0;
            const bCount = sub.blankQuestions?.length || 0;
            return (
              <div
                key={sub.id || idx}
                className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 flex flex-col gap-3 shadow-sm"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${badge.pillClass}`}
                  >
                    {sub.subject}
                  </span>
                  <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                    {sub.submittedAt
                      ? new Date(sub.submittedAt).toLocaleDateString('tr-TR')
                      : '—'}
                  </span>
                </div>

                <h4 className="m-0 text-sm font-extrabold text-[var(--color-text)]">
                  {sub.testTitle}
                </h4>

                <div className="flex items-center gap-1.5 text-xs font-extrabold">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    ✓ {sub.correctCount}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400">
                    ✗ {wCount}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]">
                    — {bCount}
                  </span>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[var(--color-border)] mt-auto">
                  <button
                    type="button"
                    onClick={(e) => onOpenReview(sub.id, e)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <Eye size={12} /> İncele
                  </button>
                  <button
                    type="button"
                    onClick={(e) => onToggleReviewed(sub.id, e)}
                    className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-extrabold cursor-pointer ${
                      sub.isReviewed
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] border-[var(--color-border)]'
                    }`}
                  >
                    <Check size={12} /> {sub.isReviewed ? 'Edildi' : 'Tamam'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <PaginationBar
        current={currentPage}
        total={totalSubmissionsPages}
        totalCount={totalSubmissionsCount}
        pageSize={pageSize}
        onPageSizeChange={setPageSize}
        onPageChange={setCurrentPage}
        label="test"
      />
    </div>
  );
}
