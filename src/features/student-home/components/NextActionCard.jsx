import React from 'react';
import {
  Play,
  Sparkles,
  Clock,
  AlertCircle,
  Rocket,
  Headphones,
  BookOpen,
  AlertTriangle,
  CheckCircle2,
  EyeOff
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getSubjectTheme } from '../../../config/subjectThemes';

/**
 * Sıradaki önerilen çalışma adımı; renk vurgulu, gizlenebilir ve tek birincil eylemli bölüm.
 */
export default function NextActionCard({ nextAction, onStart, onOpenBooksTab, onHide }) {
  const navigate = useNavigate();

  if (!nextAction) {
    return (
      <section
        aria-label="Sıradaki adım"
        className="flex flex-col gap-3 rounded-xl border border-emerald-500/25 border-l-4 border-l-emerald-500 bg-gradient-to-r from-emerald-500/[0.09] via-teal-500/[0.05] to-transparent p-3.5 md:flex-row md:items-center md:justify-between sm:p-4"
      >
        <div className="flex min-w-0 flex-1 items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/18 text-emerald-600 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                Durum: Zorunlu görev kalmadı
              </span>
              {onHide && (
                <button
                  type="button"
                  onClick={onHide}
                  aria-label="Öneri kutusunu gizle"
                  className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]/80 px-2.5 text-xs font-medium text-[var(--color-text-muted)] transition hover:text-[var(--color-text)] sm:min-h-[30px]"
                >
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Gizle</span>
                </button>
              )}
            </div>
            <h2 className="mt-1.5 text-base font-semibold text-[var(--color-text)] break-words sm:text-lg">
              Bugün için bekleyen zorunlu görevin yok.
            </h2>
            <p className="mt-0.5 text-xs text-[var(--color-text-muted)] break-words sm:text-sm">
              İstersen kitaplarından ekstra test çözebilir veya yanlış defterini gözden geçirebilirsin.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
          <button
            type="button"
            onClick={onOpenBooksTab || (() => navigate('/student/books'))}
            className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition hover:bg-emerald-700 sm:min-h-[38px]"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Ekstra test çöz</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/wrong-answers')}
            className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] px-3.5 text-sm font-medium text-amber-800 transition hover:bg-amber-500/15 dark:text-amber-300 sm:min-h-[38px]"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
            <span className="truncate">Yanlış defteri</span>
          </button>
        </div>
      </section>
    );
  }

  const theme = getSubjectTheme(nextAction.subtitle);
  const isUrgent = nextAction.badge.toLowerCase().includes('geciken') || nextAction.source === 'catchup';

  return (
    <section
      aria-label="Sıradaki adım"
      className={`flex flex-col gap-3 rounded-xl border border-l-4 p-3.5 md:flex-row md:items-center md:justify-between sm:p-4 ${
        isUrgent
          ? 'border-rose-500/25 border-l-rose-500 bg-gradient-to-r from-rose-500/[0.09] via-orange-500/[0.05] to-transparent'
          : 'border-indigo-500/25 border-l-indigo-500 bg-gradient-to-r from-indigo-500/[0.09] via-violet-500/[0.05] to-transparent'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                isUrgent
                  ? 'border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300'
                  : 'border-indigo-500/30 bg-indigo-500/12 text-indigo-700 dark:text-indigo-300'
              }`}
            >
              {isUrgent ? <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" /> : <Rocket className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{isUrgent ? `Öncelikli: ${nextAction.badge}` : nextAction.badge}</span>
            </span>

            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
              style={{
                backgroundColor: theme.badgeBg || 'var(--color-surface)',
                color: theme.color || theme.text || 'var(--color-text)'
              }}
            >
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{nextAction.subtitle}</span>
            </span>

            {nextAction.meta && (
              <span className="inline-flex items-center gap-1 text-xs text-[var(--color-text-muted)]">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{nextAction.meta}</span>
              </span>
            )}
          </div>

          {onHide && (
            <button
              type="button"
              onClick={onHide}
              aria-label="Sıradaki adım önerisini gizle"
              className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)]/80 px-2.5 text-xs font-medium text-[var(--color-text-muted)] transition hover:text-[var(--color-text)] sm:min-h-[30px]"
            >
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gizle</span>
            </button>
          )}
        </div>

        <h2 className="mt-1.5 text-base font-semibold text-[var(--color-text)] break-words sm:text-lg">
          {nextAction.title}
        </h2>
        <p className="mt-0.5 text-xs text-[var(--color-text-muted)] break-words">
          Sıradaki en öncelikli adımın; tek dokunuşla başlayabilirsin.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
        <button
          type="button"
          onClick={() => navigate('/study-room')}
          className="inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-violet-500/25 bg-violet-500/[0.08] px-3.5 text-sm font-medium text-violet-700 transition hover:bg-violet-500/15 dark:text-violet-300 sm:min-h-[38px]"
        >
          <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">Odak odası</span>
        </button>

        <button
          type="button"
          onClick={onStart}
          className={`inline-flex min-h-[44px] min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-white transition sm:min-h-[38px] ${
            isUrgent ? 'bg-rose-600 hover:bg-rose-700' : 'bg-indigo-600 hover:bg-indigo-700'
          }`}
        >
          <Play className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true" />
          <span className="truncate">{nextAction.ctaLabel}</span>
        </button>
      </div>
    </section>
  );
}