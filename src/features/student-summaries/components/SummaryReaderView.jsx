import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Maximize2,
  Minimize2,
  Printer,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import SummaryHtmlViewer from '../../../components/summary/SummaryHtmlViewer';

const TOOL =
  'inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm font-semibold text-[var(--color-text)] transition hover:border-indigo-400 sm:min-h-10';

export default function SummaryReaderView({
  activeReadingTarget,
  currentGrade,
  currentSubject,
  activeUnitTheme,
  activeSubjectTheme,
  currentSummary,
  isCurrentTargetRead,
  fontSize,
  setFontSize,
  isPageFullscreen,
  togglePageFullscreen,
  prevItem,
  nextItem,
  onBackToCatalog,
  onToggleCurrentRead,
  onSelectTarget,
  onNavigateExams
}) {
  const rootRef = useRef(null);
  const [progress, setProgress] = useState(0);

  // Konu değişince en üste dön (önceki/sonraki gezinmesinde)
  useEffect(() => {
    rootRef.current?.scrollIntoView({ block: 'start' });
    if (rootRef.current?.scrollTo) rootRef.current.scrollTo({ top: 0 });
  }, [activeReadingTarget?.id, activeReadingTarget?.type]);

  // Okuma ilerlemesi: pencere, iç kaydırma alanı veya tam ekran okuyucu fark etmez
  useEffect(() => {
    const el = rootRef.current;
    const calc = (e) => {
      const t = e?.target;
      let scroller;
      if (isPageFullscreen) scroller = el;
      else if (!t || t === document || t === document.documentElement) scroller = document.scrollingElement || document.documentElement;
      else if (t.contains && el && t.contains(el)) scroller = t;
      else return;
      if (!scroller) return;
      const max = scroller.scrollHeight - scroller.clientHeight;
      setProgress(max > 0 ? Math.min(100, Math.round((scroller.scrollTop / max) * 100)) : 0);
    };
    calc();
    document.addEventListener('scroll', calc, true);
    window.addEventListener('resize', calc);
    return () => {
      document.removeEventListener('scroll', calc, true);
      window.removeEventListener('resize', calc);
    };
  }, [isPageFullscreen, activeReadingTarget?.id]);

  const isUnit = activeReadingTarget.type === 'unit';

  return (
    <div ref={rootRef} className={`ssp-reader${isPageFullscreen ? ' is-fullscreen' : ''}`}>
      {/* Üst çubuk */}
      <header className="no-print sticky top-0 z-50 border-b border-[var(--color-border)] bg-[var(--color-surface)]/92 pt-[env(safe-area-inset-top,0px)] backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-2 px-3 py-2 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={onBackToCatalog}
              className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 text-sm font-semibold text-[var(--color-text)] transition hover:border-indigo-400 sm:min-h-10"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span className="hidden min-[420px]:inline">Konu listesi</span>
            </button>

            {/* Masaüstünde yol, telefonda ünite ve konu adı */}
            <nav aria-label="Konum" className="hidden min-w-0 flex-1 items-center gap-1.5 whitespace-nowrap text-sm text-[var(--color-text-muted)] md:flex">
              <span>{currentGrade?.name}</span>
              <ChevronRight size={12} aria-hidden="true" />
              <span className="font-semibold">{currentSubject?.name}</span>
              <ChevronRight size={12} aria-hidden="true" />
              <span className="truncate font-semibold" style={{ color: activeUnitTheme.color }}>
                {activeReadingTarget.unitName}
              </span>
              {activeReadingTarget.type === 'topic' && (
                <>
                  <ChevronRight size={12} aria-hidden="true" />
                  <span className="truncate font-bold text-[var(--color-text)]">{activeReadingTarget.name}</span>
                </>
              )}
            </nav>
            <div className="min-w-0 flex-1 md:hidden">
              <div className="truncate text-xs font-semibold" style={{ color: activeUnitTheme.color }}>
                {activeReadingTarget.unitName}
              </div>
              <div className="truncate text-sm font-bold text-[var(--color-text)]">{activeReadingTarget.name}</div>
            </div>
          </div>

          <div className="flex w-full items-center gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] md:w-auto md:pb-0">
            <button
              type="button"
              onClick={onToggleCurrentRead}
              aria-pressed={isCurrentTargetRead}
              className={`${TOOL} ${
                isCurrentTargetRead
                  ? '!border-emerald-500/40 !bg-emerald-500/15 !text-emerald-700 dark:!text-emerald-300'
                  : '!border-transparent !bg-indigo-600 !text-white hover:brightness-110'
              }`}
            >
              <CheckCircle2 size={16} aria-hidden="true" /> {isCurrentTargetRead ? 'Okundu' : 'Okudum'}
            </button>

            <div className="inline-flex shrink-0 items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5" role="group" aria-label="Yazı boyutu">
              <button
                type="button"
                onClick={() => setFontSize((p) => Math.max(13, p - 1))}
                aria-label="Yazıyı küçült"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] sm:h-9 sm:w-9"
              >
                <ZoomOut size={16} />
              </button>
              <span className="min-w-[44px] text-center text-xs font-semibold tabular-nums text-[var(--color-text-muted)]">{fontSize}px</span>
              <button
                type="button"
                onClick={() => setFontSize((p) => Math.min(24, p + 1))}
                aria-label="Yazıyı büyüt"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)] sm:h-9 sm:w-9"
              >
                <ZoomIn size={16} />
              </button>
            </div>

            <button
              type="button"
              onClick={togglePageFullscreen}
              aria-pressed={isPageFullscreen}
              title={isPageFullscreen ? 'Tam ekrandan çık (Esc)' : 'Tam ekran yap'}
              className={`${TOOL} ${isPageFullscreen ? '!border-transparent !bg-violet-600 !text-white' : ''}`}
            >
              {isPageFullscreen ? <Minimize2 size={16} aria-hidden="true" /> : <Maximize2 size={16} aria-hidden="true" />}
              <span className="hidden sm:inline">{isPageFullscreen ? 'Küçült' : 'Tam ekran'}</span>
            </button>
            <button type="button" onClick={() => window.print()} className={TOOL}>
              <Printer size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Yazdır</span>
            </button>
          </div>
        </div>

        {/* Okuma ilerlemesi */}
        <div className="h-[3px] w-full bg-[var(--color-border)]/60" role="progressbar" aria-label="Okuma ilerlemesi" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full transition-[width] duration-150" style={{ width: `${progress}%`, background: activeUnitTheme.color }} />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-3 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] pt-5 sm:px-6">
        {/* Başlık kartı */}
        <section
          className="ssp-anim relative overflow-hidden rounded-3xl border p-5 sm:p-7"
          style={{ borderColor: activeUnitTheme.border, background: `linear-gradient(135deg, ${activeUnitTheme.bg}, transparent 75%)` }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded-full border px-3 py-1 text-xs font-semibold"
              style={{ background: activeUnitTheme.bg, color: activeUnitTheme.color, borderColor: activeUnitTheme.border }}
            >
              {isUnit ? 'Ünite genel özeti' : 'Konu anlatımı ve özet'}
            </span>
            {isCurrentTargetRead && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 size={12} aria-hidden="true" /> Okundu
              </span>
            )}
            {currentSummary?.updatedAt && (
              <span className="ml-auto text-xs text-[var(--color-text-muted)]">
                Güncellendi: {new Date(currentSummary.updatedAt).toLocaleDateString('tr-TR')}
              </span>
            )}
          </div>
          <h1 className="m-0 mt-3 break-words text-2xl font-bold leading-tight tracking-tight text-[var(--color-text)] sm:text-3xl">
            {activeReadingTarget.name}
          </h1>
          {!isUnit && (
            <p className="m-0 mt-2 text-sm text-[var(--color-text-muted)]">
              {currentSubject?.name} · {activeReadingTarget.unitName}
            </p>
          )}
        </section>

        {/* İçerik */}
        <article className="ssp-anim min-w-0 overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm [overflow-wrap:anywhere] sm:p-7">
          <SummaryHtmlViewer
            htmlContent={currentSummary ? currentSummary.contentHtml || '' : ''}
            fontSize={fontSize}
            title={activeReadingTarget.name}
            targetType={activeReadingTarget.type}
            emptyMessage="Bu konu için henüz özet veya ders notu eklenmemiş. Çok yakında öğretmenin tarafından eklenecektir."
            isRead={isCurrentTargetRead}
            onToggleRead={onToggleCurrentRead}
            showControls={true}
          />
        </article>

        {/* Pekiştirme kartı */}
        <section className="no-print flex flex-col gap-4 rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/10 to-teal-500/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/15 text-2xl">
              {activeSubjectTheme.icon}
            </span>
            <div className="min-w-0">
              <h2 className="m-0 text-base font-bold text-emerald-700 dark:text-emerald-300">Konuyu pekiştir ve test çöz</h2>
              <p className="m-0 mt-1 text-sm leading-relaxed text-emerald-700/85 dark:text-emerald-300/85">
                {isCurrentTargetRead
                  ? 'Harika! Bu konunun özetini okudun. Şimdi soru bankasında ilgili soruları çöz.'
                  : 'Özeti tamamladıktan sonra Okudum düğmesine dokunabilir, ilgili soruları çözebilirsin.'}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0">
            <button
              type="button"
              onClick={onToggleCurrentRead}
              aria-pressed={isCurrentTargetRead}
              className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition ${
                isCurrentTargetRead
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-emerald-500'
              }`}
            >
              <CheckCircle2 size={16} aria-hidden="true" /> {isCurrentTargetRead ? 'Okundu' : 'Okudum'}
            </button>
            <button
              type="button"
              onClick={onNavigateExams}
              className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:brightness-105"
            >
              Testlere git <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Önceki / sonraki */}
        <nav aria-label="Konu gezinmesi" className="no-print grid grid-cols-1 gap-3 sm:grid-cols-2">
          {prevItem ? (
            <button
              type="button"
              onClick={() => onSelectTarget(prevItem)}
              className="flex min-h-16 min-w-0 cursor-pointer items-center gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-left transition hover:border-indigo-400"
            >
              <ChevronLeft size={20} className="shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block text-xs text-[var(--color-text-muted)]">Önceki konu</span>
                <span className="block truncate text-sm font-semibold text-[var(--color-text)]">{prevItem.name}</span>
              </span>
            </button>
          ) : (
            <span className="hidden sm:block" />
          )}
          {nextItem ? (
            <button
              type="button"
              onClick={() => onSelectTarget(nextItem)}
              className="flex min-h-16 min-w-0 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-3 text-left transition hover:border-indigo-400 sm:text-right"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-[var(--color-text-muted)]">Sonraki konu</span>
                <span className="block truncate text-sm font-semibold text-[var(--color-text)]">{nextItem.name}</span>
              </span>
              <ChevronRight size={20} className="shrink-0 text-[var(--color-text-muted)]" aria-hidden="true" />
            </button>
          ) : (
            <span className="hidden sm:block" />
          )}
        </nav>
      </main>
    </div>
  );
}