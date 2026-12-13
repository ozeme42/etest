import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight, Library, Check, BookOpen, Sparkles } from 'lucide-react';
import { getSubjectTheme } from '../../config/subjectThemes';

const FALLBACK_BOOK_GRADIENTS = [
  'linear-gradient(145deg, #4f46e5 0%, #7c3aed 100%)',
  'linear-gradient(145deg, #0284c7 0%, #1d4ed8 100%)',
  'linear-gradient(145deg, #059669 0%, #0f766e 100%)',
  'linear-gradient(145deg, #ea580c 0%, #be123c 100%)',
  'linear-gradient(145deg, #9333ea 0%, #db2777 100%)',
  'linear-gradient(145deg, #0d9488 0%, #0369a1 100%)'
];

function resolveBookCoverStyle(sourceName, idx) {
  const theme = getSubjectTheme(sourceName, idx);
  const nameLower = String(sourceName || '').toLowerCase();
  const hasSpecificSubject =
    nameLower.includes('matematik') ||
    nameLower.includes('türkçe') ||
    nameLower.includes('turkce') ||
    nameLower.includes('fen') ||
    nameLower.includes('sosyal') ||
    nameLower.includes('ingilizce') ||
    nameLower.includes('din');

  return {
    gradient: hasSpecificSubject && theme?.gradient
      ? theme.gradient
      : FALLBACK_BOOK_GRADIENTS[idx % FALLBACK_BOOK_GRADIENTS.length],
    Icon: theme?.icon || BookOpen
  };
}

/**
 * Horizontal scrollable 3D-feel bookshelf showcasing Soru Bankası / Kitap sources
 * with book titles printed directly on each cover and per-book solved stats.
 */
export default function BookshelfCarousel({
  sources = [],
  selectedSourceId = 'all',
  onSelectSource,
  overallSummary = { solvedCount: 0, totalQuestions: 0, correct: 0, wrong: 0, successPct: null }
}) {
  const shelfRef = useRef(null);

  if (!sources.length) {
    return (
      <section
        aria-label="Atanan Soru Bankası Kitaplığı"
        className="rounded-3xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/75 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 dark:text-violet-300">
            <Library size={16} />
          </span>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-black text-[var(--color-text)]">
              Soru Bankası Kitaplığım (0 Atanan Kaynak)
            </div>
            <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
              Size atanmış bir soru bankası henüz yok. Öğretmeniniz kitap atadığında testleriniz burada otomatik listelenir.
            </div>
          </div>
        </div>
      </section>
    );
  }

  const scrollShelf = (direction) => {
    const el = shelfRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 340, behavior: 'smooth' });
  };

  const activeSource = sources.find((s) => s.sourceId === selectedSourceId) || null;

  return (
    <section
      aria-label="Soru Bankası Kitaplığı"
      className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-3.5 sm:p-4 shadow-sm"
    >
      {/* Bookshelf Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-xs">
            <Library size={16} />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="m-0 text-xs sm:text-sm font-black text-[var(--color-text)]">
                Soru Bankası Kitaplığım
              </h2>
              <span className="rounded-md bg-[var(--color-surface-hover)] border border-[var(--color-border)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--color-text-muted)]">
                {sources.length} Kaynak
              </span>
              {activeSource && (
                <button
                  type="button"
                  onClick={() => onSelectSource('all')}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-violet-600/15 border border-violet-500/35 px-2 py-0.5 text-[10px] font-extrabold text-violet-600 dark:text-violet-300 hover:bg-violet-600/25"
                >
                  Seçili: <span className="max-w-[140px] truncate">{activeSource.sourceName}</span> ✕
                </button>
              )}
            </div>
            <p className="m-0 text-[11px] font-semibold text-[var(--color-text-muted)]">
              Kitaba tıklayarak sadece o soru bankasındaki konu ve başarıları filtreleyebilirsiniz
            </p>
          </div>
        </div>

        {/* Left / Right Scroll Arrows */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollShelf(-1)}
            aria-label="Kitaplığı sola kaydır"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-indigo-400 hover:text-indigo-500 transition"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            onClick={() => scrollShelf(1)}
            aria-label="Kitaplığı sağa kaydır"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-indigo-400 hover:text-indigo-500 transition"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Horizontal Standing Books Row */}
      <div
        ref={shelfRef}
        className="flex items-end gap-3 overflow-x-auto pt-3 pb-3 px-1 scroll-smooth snap-x snap-mandatory"
      >
        {/* Master 'Tüm Kitaplar' Binder Card */}
        <button
          type="button"
          onClick={() => onSelectSource('all')}
          className={`group relative flex h-[182px] w-[132px] sm:h-[192px] sm:w-[144px] shrink-0 snap-start cursor-pointer flex-col justify-between overflow-hidden rounded-r-2xl rounded-l-md text-left text-white transition-all duration-200 ${
            selectedSourceId === 'all'
              ? '-translate-y-2 shadow-xl ring-2 ring-indigo-400 dark:ring-white/90'
              : 'opacity-90 hover:-translate-y-1 hover:opacity-100 shadow-md'
          }`}
          style={{
            background: 'linear-gradient(145deg, #1e1b4b 0%, #312e81 55%, #4338ca 100%)'
          }}
        >
          {/* Left Spine */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-white/15 border-r border-white/20" />
          {/* Gloss Highlight */}
          <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-white/10 blur-xl" />

          <div className="relative pl-4 pr-2.5 pt-2.5 flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider">
              <Sparkles size={10} /> Tümü
            </span>
            {selectedSourceId === 'all' && (
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400 text-slate-950 shadow-xs">
                <Check size={12} strokeWidth={3} />
              </span>
            )}
          </div>

          <div className="relative pl-4 pr-2.5 my-auto">
            <div className="text-[13px] sm:text-sm font-black leading-snug tracking-tight drop-shadow-xs">
              Tüm Soru Bankaları
            </div>
            <div className="mt-1 text-[10px] font-bold text-indigo-200">
              {sources.length} Kaynak Birlikte
            </div>
          </div>

          <div className="relative bg-black/30 backdrop-blur-xs pl-4 pr-2.5 py-2 border-t border-white/15">
            <div className="text-[10px] font-extrabold text-white">
              {overallSummary.totalQuestions > 0
                ? `${overallSummary.totalQuestions} Soru Çözüldü`
                : 'Filtresiz Görünüm'}
            </div>
            {overallSummary.totalQuestions > 0 && (
              <div className="mt-0.5 text-[10px] font-bold text-emerald-300">
                {overallSummary.correct}D · {overallSummary.wrong}Y · %{overallSummary.successPct ?? 0}
              </div>
            )}
          </div>
        </button>

        {/* Individual Books on Shelf */}
        {sources.map((src, idx) => {
          const isSel = selectedSourceId === src.sourceId;
          const { gradient, Icon } = resolveBookCoverStyle(src.sourceName, idx);
          const hasSolved = src.solvedCount > 0;
          const pct = src.successPct;

          return (
            <button
              key={src.sourceId}
              type="button"
              onClick={() => onSelectSource(isSel ? 'all' : src.sourceId)}
              title={src.publisher ? `${src.sourceName} (${src.publisher})` : src.sourceName}
              className={`group relative flex h-[182px] w-[140px] sm:h-[192px] sm:w-[154px] shrink-0 snap-start cursor-pointer flex-col justify-between overflow-hidden rounded-r-2xl rounded-l-md text-left text-white transition-all duration-200 ${
                isSel
                  ? '-translate-y-2 shadow-xl ring-2 ring-indigo-400 dark:ring-white/95'
                  : 'hover:-translate-y-1 shadow-md hover:shadow-lg'
              }`}
              style={{ background: gradient }}
            >
              {/* Left 3D Book Spine */}
              <div className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/35 via-white/15 to-transparent border-r border-white/20" />
              {/* Subtle Cover Gloss */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/12 via-transparent to-black/35" />

              {/* Top Cover Header: Publisher / Badge + Icon */}
              <div className="relative pl-4.5 pr-2.5 pt-2.5 flex items-center justify-between gap-1">
                <span className="truncate rounded-md bg-black/25 backdrop-blur-xs px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-white/95 max-w-[92px]">
                  {src.publisher || (hasSolved ? 'Çözüldü' : 'Soru Bankası')}
                </span>
                {isSel ? (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-slate-950 shadow-xs">
                    <Check size={12} strokeWidth={3} />
                  </span>
                ) : (
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/18 text-white">
                    <Icon size={13} />
                  </span>
                )}
              </div>

              {/* Book Title Written Prominently Directly ON The Book Cover */}
              <div className="relative pl-4.5 pr-2.5 my-auto">
                <div className="line-clamp-4 text-[12px] sm:text-[13px] font-black leading-snug text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
                  {src.sourceName}
                </div>
              </div>

              {/* Bottom Cover Footer Strip: Solved Stats or Test Count */}
              <div className="relative bg-black/35 backdrop-blur-xs pl-4.5 pr-2.5 py-2 border-t border-white/15">
                {hasSolved ? (
                  <>
                    <div className="flex items-center justify-between gap-1 text-[10px] font-extrabold text-white">
                      <span>{src.solvedCount} Test · {src.totalQuestions}S</span>
                      {pct !== null && (
                        <span className="rounded bg-white/20 px-1 py-0.2 text-[9px] font-black">
                          %{pct}
                        </span>
                      )}
                    </div>
                    <div className="mt-1 h-1 w-full rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-300"
                        style={{ width: `${Math.min(100, Math.max(6, pct ?? 0))}%` }}
                      />
                    </div>
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-1 text-[10px] font-bold text-white/90">
                    <span>{src.testCount} Hazır Test</span>
                    <span className="text-[9px] opacity-80">Çözülmedi</span>
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Physical Bookshelf Plank Edge */}
      <div className="h-2 w-full rounded-full bg-gradient-to-r from-amber-700/30 via-amber-500/45 to-amber-700/30 dark:from-indigo-500/20 dark:via-violet-400/35 dark:to-indigo-500/20 shadow-inner" />
    </section>
  );
}
