import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { renderV2Icon } from './iconUtils';
import { useIsEmbeddedHub } from './PageShell';

/**
 * Shared v2 Command-Center page header with back button, gradient icon badge,
 * ambient corner glow, title, subtitle, and actions slot.
 */
export default function PageHeader({
  title,
  subtitle,
  icon,
  iconGradient = 'from-indigo-500 via-violet-500 to-fuchsia-500',
  backTo = '/student-v2',
  backLabel = 'Ana Sayfa',
  onBack = null,
  actions = null,
  embeddedVariant = 'default'
}) {
  const navigate = useNavigate();
  const isEmbedded = useIsEmbeddedHub();

  const handleBackClick = () => {
    if (typeof onBack === 'function') {
      onBack();
    } else if (backTo) {
      navigate(backTo);
    }
  };

  if (isEmbedded) {
    if (!actions) return null;
    if (embeddedVariant === 'progress') {
      const iconTone = iconGradient.includes('rose')
        ? ' is-rose'
        : iconGradient.includes('emerald')
        ? ' is-emerald'
        : '';
      return (
        <div className="spg-subhead">
          <div className="spg-subhead-top">
            {icon && (
              <span className={`spg-subhead-ico${iconTone}`} aria-hidden="true">
                {renderV2Icon(icon, 16)}
              </span>
            )}
            <div className="spg-subhead-copy">
              <h2>{title}</h2>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          <div className="spg-action-strip">{actions}</div>
        </div>
      );
    }
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-[var(--color-border)] bg-[var(--color-surface)]/85 px-4 py-2.5 shadow-2xs backdrop-blur-lg">
        <div className="flex min-w-0 items-center gap-2">
          {icon && (
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-2xs ${iconGradient}`}>
              {renderV2Icon(icon, 14)}
            </span>
          )}
          <span className="truncate text-xs font-black text-[var(--color-text-secondary)]">
            {title}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">{actions}</div>
      </div>
    );
  }

  return (
    <header className="relative overflow-hidden rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl sm:p-5">
      {/* Subtle decorative corner glow */}
      <div
        className="pointer-events-none absolute -top-20 -right-12 h-44 w-44 rounded-full bg-gradient-to-br from-indigo-500/14 via-violet-500/10 to-fuchsia-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          {!isEmbedded && (onBack || backTo) && (
            <button
              type="button"
              onClick={handleBackClick}
              title={backLabel}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/90 text-[var(--color-text)] shadow-2xs transition hover:-translate-x-0.5 hover:border-indigo-400 hover:text-indigo-500"
            >
              <ArrowLeft size={18} />
            </button>
          )}

          {icon && (
            <div
              className={`flex shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${isEmbedded ? 'h-10 w-10' : 'h-11 w-11'} ${iconGradient}`}
            >
              {renderV2Icon(icon, isEmbedded ? 18 : 20)}
            </div>
          )}

          <div className="min-w-0">
            <h1 className={`truncate font-black tracking-tight text-[var(--color-text)] ${isEmbedded ? 'text-base sm:text-lg' : 'text-lg sm:text-[1.45rem]'}`}>
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 line-clamp-2 text-xs sm:text-sm font-semibold text-[var(--color-text-muted)]">
                {subtitle}
              </p>
            )}
          </div>
        </div>

        {actions && (
          <div className="flex flex-wrap items-center gap-2.5">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}
