import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

export function PaginationBar({
  current,
  total,
  totalCount,
  pageSize,
  onPageSizeChange,
  onPageChange,
  label = 'kayıt'
}) {
  const safeTotalCount = Number(totalCount) || 0;
  if (safeTotalCount === 0) return null;

  const safeTotal = Math.max(1, Number(total) || 1);
  const safeCurrent = Math.min(Math.max(1, Number(current) || 1), safeTotal);
  const numSize = pageSize === 'all' ? safeTotalCount : Number(pageSize) || 10;
  const startIdx = (safeCurrent - 1) * numSize + 1;
  const endIdx = Math.min(safeCurrent * numSize, safeTotalCount);

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      <div className="text-xs font-bold text-[var(--color-text-muted)]">
        Toplam <strong className="text-[var(--color-text)]">{safeTotalCount}</strong> {label} içinden{' '}
        <strong className="text-indigo-600 dark:text-indigo-400">
          {startIdx}-{endIdx}
        </strong>{' '}
        gösteriliyor
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          disabled={safeCurrent <= 1}
          onClick={() => onPageChange(1)}
          className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] disabled:opacity-40 cursor-pointer"
          aria-label="İlk sayfa"
        >
          <ChevronsLeft size={14} />
        </button>
        <button
          type="button"
          disabled={safeCurrent <= 1}
          onClick={() => onPageChange(Math.max(1, safeCurrent - 1))}
          className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] disabled:opacity-40 cursor-pointer"
          aria-label="Önceki sayfa"
        >
          <ChevronLeft size={14} />
        </button>
        <span className="px-2.5 text-xs font-extrabold text-[var(--color-text)]">
          {safeCurrent} / {safeTotal}
        </span>
        <button
          type="button"
          disabled={safeCurrent >= safeTotal}
          onClick={() => onPageChange(Math.min(safeTotal, safeCurrent + 1))}
          className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] disabled:opacity-40 cursor-pointer"
          aria-label="Sonraki sayfa"
        >
          <ChevronRight size={14} />
        </button>
        <button
          type="button"
          disabled={safeCurrent >= safeTotal}
          onClick={() => onPageChange(safeTotal)}
          className="p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] disabled:opacity-40 cursor-pointer"
          aria-label="Son sayfa"
        >
          <ChevronsRight size={14} />
        </button>

        <select
          value={pageSize}
          onChange={(e) => onPageSizeChange(e.target.value === 'all' ? 'all' : Number(e.target.value))}
          className="ml-1.5 px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-extrabold outline-none cursor-pointer"
        >
          <option value={10}>10</option>
          <option value={12}>12</option>
          <option value={20}>20</option>
          <option value={50}>50</option>
          <option value="all">Tümü</option>
        </select>
      </div>
    </div>
  );
}
