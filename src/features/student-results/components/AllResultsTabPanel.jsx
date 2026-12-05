import React from 'react';
import {
  Search,
  Table,
  LayoutGrid,
  X,
  Eye,
  Trash2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight
} from 'lucide-react';
import { formatTurkishDate } from '../../../utils/dateHelpers';
import { SUBJECTS, TYPE_CONFIG, getSubjectTheme } from '../domain/resultsSelectors';
import { ScoreBadge } from './ResultsBadges';
import { EmptyState } from '../../../components/v2';

const DATE_PRESETS = [
  { key: 'all', label: 'Tümü' },
  { key: 'today', label: 'Bugün' },
  { key: 'yesterday', label: 'Dün' },
  { key: 'week', label: 'Bu Hafta' },
  { key: 'month', label: 'Bu Ay' }
];

const SORT_OPTIONS = [
  { value: 'date_desc', label: 'Tarih (En Yeni)' },
  { value: 'date_asc', label: 'Tarih (En Eski)' },
  { value: 'score_desc', label: 'Başarı (Yüksek → Düşük)' },
  { value: 'score_asc', label: 'Başarı (Düşük → Yüksek)' },
  { value: 'questions_desc', label: 'Soru Sayısı (En Çok)' },
  { value: 'name_asc', label: 'Test Adı (A → Z)' }
];

const TABLE_COLUMNS = [
  { key: 'name', label: 'TEST ADI', sortable: true },
  { key: 'type', label: 'TÜR', sortable: false },
  { key: 'date', label: 'TARİH', sortable: true },
  { key: 'questions', label: 'SORU', sortable: true },
  { key: 'stats', label: 'D / Y / B', sortable: false },
  { key: 'score', label: 'BAŞARI', sortable: true },
  { key: 'action', label: 'İŞLEM', sortable: false }
];

export function AllResultsTabPanel({
  searchQuery,
  setSearchQuery,
  subjectFilter,
  setSubjectFilter,
  typeFilter,
  setTypeFilter,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  datePreset,
  onDatePreset,
  tableSortBy,
  onSort,
  viewMode,
  setViewMode,
  tableTotals,
  filteredSubs,
  paginatedSubs,
  currentPage,
  setCurrentPage,
  totalPages,
  pageSize,
  setPageSize,
  isStudentRole,
  onOpenReview,
  onDeleteResult
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Filter Toolbar */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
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

          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold outline-none cursor-pointer"
            >
              <option value="all">Tüm Dersler</option>
              {SUBJECTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold outline-none cursor-pointer"
            >
              <option value="all">Tüm Türler</option>
              <option value="homework">📝 Ödev</option>
              <option value="book">📚 Kitap Testi</option>
              <option value="physicalExam">📊 Deneme</option>
              <option value="individual">⚡ Bireysel</option>
            </select>

            {viewMode === 'cards' && (
              <select
                value={tableSortBy}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val.startsWith('score')) onSort('score');
                  else if (val.startsWith('questions')) onSort('questions');
                  else if (val.startsWith('name')) onSort('name');
                  else onSort('date');
                }}
                className="px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold outline-none cursor-pointer"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            )}

            <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                title="Tablo Görünümü"
                className={`p-1.5 rounded-lg cursor-pointer transition-all ${
                  viewMode === 'table'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                <Table size={15} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                title="Kart Görünümü"
                className={`p-1.5 rounded-lg cursor-pointer transition-all ${
                  viewMode === 'cards'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                <LayoutGrid size={15} />
              </button>
            </div>
          </div>
        </div>

        {/* Date presets + custom range */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_PRESETS.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => onDatePreset(p.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border cursor-pointer transition-all ${
                  datePreset === p.key
                    ? 'bg-indigo-600 border-indigo-600 text-white'
                    : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {p.label}
              </button>
            ))}
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => onDatePreset('all')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-[11px] font-extrabold cursor-pointer"
              >
                <X size={12} /> Temizle
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
              }}
              className="px-2 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold outline-none"
            />
            <span className="text-xs font-extrabold text-[var(--color-text-muted)]">-</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
              }}
              className="px-2 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold outline-none"
            />
          </div>
        </div>
      </div>

      {/* Totals Banner */}
      {filteredSubs.length > 0 && (
        <div className="bg-[var(--color-surface)] border border-indigo-500/25 rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
          <div>
            <div className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              📊 Filtrelenmiş Genel Toplam
            </div>
            <div className="text-xs font-bold text-[var(--color-text-muted)] mt-0.5">
              Listelenen {tableTotals.count} testin özet performansı
            </div>
          </div>

          <div className="grid grid-cols-3 sm:flex items-center gap-2 sm:gap-3">
            <div className="px-2.5 py-1.5 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-center">
              <div className="text-[10px] font-bold text-[var(--color-text-muted)]">Soru</div>
              <div className="text-sm font-extrabold text-[var(--color-text)]">
                {tableTotals.totalQ}
              </div>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-center">
              <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                Doğru
              </div>
              <div className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                {tableTotals.totalC}
              </div>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-center">
              <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400">Yanlış</div>
              <div className="text-sm font-extrabold text-rose-600 dark:text-rose-400">
                {tableTotals.totalW}
              </div>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-center">
              <div className="text-[10px] font-bold text-[var(--color-text-muted)]">Boş</div>
              <div className="text-sm font-extrabold text-[var(--color-text)]">
                {tableTotals.totalB}
              </div>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-center">
              <div className="text-[10px] font-bold text-sky-600 dark:text-sky-400">Net</div>
              <div className="text-sm font-extrabold text-sky-600 dark:text-sky-400">
                {tableTotals.totalNet}
              </div>
            </div>
            <div className="px-2.5 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-center">
              <div className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                Başarı
              </div>
              <div className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                %{tableTotals.overallSuccess}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Table or Cards */}
      {filteredSubs.length === 0 ? (
        <EmptyState
          icon="📋"
          title="Kayıtlı Sonuç Bulunamadı"
          description="Seçtiğiniz arama veya tarih filtresine uygun çözülmüş test bulunmuyor."
        />
      ) : viewMode === 'table' ? (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[680px] text-xs">
              <thead>
                <tr className="bg-[var(--color-surface-hover)] border-b border-[var(--color-border)]">
                  {TABLE_COLUMNS.map((col) => {
                    const isSorted =
                      (col.key === 'score' && tableSortBy.startsWith('score_')) ||
                      (col.key === 'date' && tableSortBy.startsWith('date_')) ||
                      (col.key === 'questions' && tableSortBy.startsWith('questions_')) ||
                      (col.key === 'name' && tableSortBy.startsWith('name_'));
                    const isAsc =
                      tableSortBy === 'score_asc' ||
                      tableSortBy === 'date_asc' ||
                      tableSortBy === 'questions_asc' ||
                      tableSortBy === 'name_asc';

                    return (
                      <th
                        key={col.key}
                        onClick={() => col.sortable && onSort(col.key)}
                        className={`text-left px-3.5 py-3 text-[11px] font-extrabold uppercase tracking-wider select-none whitespace-nowrap ${
                          col.sortable ? 'cursor-pointer hover:text-indigo-500' : ''
                        } ${isSorted ? 'text-indigo-600 dark:text-indigo-400' : 'text-[var(--color-text-muted)]'}`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {col.label}
                          {col.sortable &&
                            (isSorted ? (
                              isAsc ? (
                                <ArrowUp size={12} />
                              ) : (
                                <ArrowDown size={12} />
                              )
                            ) : (
                              <ArrowUpDown size={11} className="opacity-40" />
                            ))}
                        </span>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {paginatedSubs.map((s, i) => {
                  const th = getSubjectTheme(s.subjectKey);
                  const SubIcon = th.icon;
                  const tCfg = TYPE_CONFIG[s.typeKey] || TYPE_CONFIG.individual;
                  return (
                    <tr
                      key={`${s.id || s.submissionId || s.testId}_${i}`}
                      className="border-b border-[var(--color-border)] hover:bg-[var(--color-surface-hover)] transition-colors"
                    >
                      <td className="px-3.5 py-3 max-w-[340px]">
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${th.pillClass}`}
                          >
                            <SubIcon size={15} />
                          </span>
                          <div className="min-w-0">
                            {s.bookTitle ? (
                              <>
                                <div className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 leading-snug">
                                  📖 {s.bookTitle}
                                </div>
                                <div className="flex flex-wrap items-center gap-1 mt-0.5 text-[11px]">
                                  <span className="px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-600 dark:text-sky-400 font-extrabold">
                                    {s.subjectName || s.subjectKey}
                                  </span>
                                  {s.topicName && (
                                    <span className="text-[var(--color-text-muted)] font-bold">
                                      › {s.topicName}
                                    </span>
                                  )}
                                  <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface-hover)] border border-[var(--color-border)] font-extrabold text-[var(--color-text)]">
                                    › {s.testName || 'Test'}
                                  </span>
                                </div>
                              </>
                            ) : (
                              <div className="font-extrabold text-[var(--color-text)] text-xs sm:text-sm">
                                {s.testTitle || s.title || s.fullTitle}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${tCfg.badgeClass}`}
                        >
                          {tCfg.label}
                        </span>
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap font-bold text-[var(--color-text-muted)]">
                        {formatTurkishDate(s.date || s.submittedAt || s.createdAt, 'dd.MM.yyyy')}
                      </td>

                      <td className="px-3.5 py-3 font-extrabold text-[var(--color-text)]">
                        {s.totalQuestions}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {s.isPendingEval ? (
                          <span className="px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/25 text-[11px] font-extrabold">
                            ⏳ Değerlendirmede
                          </span>
                        ) : (
                          <div className="flex items-center gap-1">
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 font-extrabold">
                              ✓{s.correctCount}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 font-extrabold">
                              ✗{s.wrongCount}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface)] text-[var(--color-text-muted)] border border-[var(--color-border)] font-extrabold">
                              —{s.blankCount}
                            </span>
                          </div>
                        )}
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <ScoreBadge
                          score={s.computedScore}
                          net={s.netScore ?? s.totalNet ?? s.net}
                          type={s.type}
                          isPendingEval={s.isPendingEval}
                          isPendingApproval={s.isPendingApproval}
                          isRejected={s.isRejected}
                          size="sm"
                        />
                      </td>

                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenReview(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer shadow-sm"
                          >
                            <Eye size={12} /> {s.type === 'physicalExam' ? 'Karne' : 'İncele'}
                          </button>
                          {!isStudentRole && (
                            <button
                              type="button"
                              onClick={(e) => onDeleteResult(s, e)}
                              title="Bu Sınavı Kalıcı Olarak Sil"
                              className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 cursor-pointer hover:bg-rose-500/20"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[var(--color-surface-hover)] border-t-2 border-[var(--color-border)] font-extrabold">
                  <td colSpan={3} className="px-3.5 py-3 text-indigo-600 dark:text-indigo-400">
                    TOPLAM ({tableTotals.count} Test)
                  </td>
                  <td className="px-3.5 py-3 text-[var(--color-text)]">{tableTotals.totalQ}</td>
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                        ✓{tableTotals.totalC}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400">
                        ✗{tableTotals.totalW}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface)] text-[var(--color-text-muted)]">
                        —{tableTotals.totalB}
                      </span>
                    </div>
                  </td>
                  <td className="px-3.5 py-3 whitespace-nowrap">
                    <ScoreBadge score={tableTotals.overallSuccess} size="sm" />
                  </td>
                  <td className="px-3.5 py-3 text-sky-600 dark:text-sky-400 whitespace-nowrap">
                    {tableTotals.totalNet} Net
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {paginatedSubs.map((s, i) => {
            const th = getSubjectTheme(s.subjectKey);
            const SubIcon = th.icon;
            const tCfg = TYPE_CONFIG[s.typeKey] || TYPE_CONFIG.individual;
            return (
              <div
                key={`${s.id || s.submissionId || s.testId}_${i}`}
                className="relative bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 flex flex-col gap-2.5 overflow-hidden shadow-sm hover:border-indigo-400/50 transition-colors"
              >
                <div
                  className="absolute top-0 inset-x-0 h-1"
                  style={{ background: th.color }}
                />
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[11px] font-extrabold ${th.pillClass}`}
                  >
                    <SubIcon size={12} /> {s.subjectKey}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-lg border text-[10px] font-extrabold ${tCfg.badgeClass}`}
                  >
                    {tCfg.label}
                  </span>
                </div>

                <div className="text-sm font-extrabold text-[var(--color-text)] break-words">
                  {s.bookTitle ? (
                    <>
                      <span className="text-indigo-600 dark:text-indigo-400">{s.bookTitle}</span>
                      <span className="text-[var(--color-text-muted)] mx-1">—</span>
                      <span>{s.subjectName || s.subjectKey}</span>
                      {s.topicName && (
                        <span className="text-[var(--color-text-muted)] font-bold">
                          {' '}
                          › {s.topicName}
                        </span>
                      )}
                      <span> ({s.testName})</span>
                    </>
                  ) : (
                    s.testTitle
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {s.isPendingEval ? (
                    <span className="px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/25 text-[11px] font-extrabold">
                      ⏳ Değerlendirmede
                    </span>
                  ) : (
                    <>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[11px] font-extrabold">
                        ✓ {s.correctCount}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 text-[11px] font-extrabold">
                        ✗ {s.wrongCount}
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] border border-[var(--color-border)] text-[11px] font-extrabold">
                        — {s.blankCount}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--color-border)] mt-auto">
                  <div>
                    <ScoreBadge
                      score={s.computedScore}
                      net={s.netScore ?? s.totalNet ?? s.net}
                      type={s.type}
                      isPendingEval={s.isPendingEval}
                      isPendingApproval={s.isPendingApproval}
                      isRejected={s.isRejected}
                      size="sm"
                    />
                    <div className="text-[11px] font-bold text-[var(--color-text-muted)] mt-1">
                      {s.submittedAt
                        ? new Date(s.submittedAt).toLocaleDateString('tr-TR')
                        : 'Bugün'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onOpenReview(s)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer"
                    >
                      <Eye size={12} /> {s.type === 'physicalExam' ? 'Karne' : 'İncele'}
                    </button>
                    {!isStudentRole && (
                      <button
                        type="button"
                        onClick={(e) => onDeleteResult(s, e)}
                        title="Bu Sınavı Kalıcı Olarak Sil"
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Bar */}
      {filteredSubs.length > 0 && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-bold text-[var(--color-text-muted)]">
            Toplam <strong className="text-[var(--color-text)]">{filteredSubs.length}</strong>{' '}
            sonuçtan{' '}
            <strong className="text-indigo-600 dark:text-indigo-400">
              {(currentPage - 1) * pageSize + 1}-
              {Math.min(currentPage * pageSize, filteredSubs.length)}
            </strong>{' '}
            gösteriliyor
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage(1)}
              className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] disabled:opacity-40 cursor-pointer"
              aria-label="İlk sayfa"
            >
              <ChevronsLeft size={14} />
            </button>
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] disabled:opacity-40 cursor-pointer"
              aria-label="Önceki sayfa"
            >
              <ChevronLeft size={14} />
            </button>
            <span className="px-2.5 text-xs font-extrabold text-[var(--color-text)]">
              {currentPage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] disabled:opacity-40 cursor-pointer"
              aria-label="Sonraki sayfa"
            >
              <ChevronRight size={14} />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage(totalPages)}
              className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] disabled:opacity-40 cursor-pointer"
              aria-label="Son sayfa"
            >
              <ChevronsRight size={14} />
            </button>

            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="ml-2 px-2 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-extrabold outline-none cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={9999}>Tümü</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
