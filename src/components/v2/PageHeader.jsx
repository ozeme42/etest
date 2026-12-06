import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { renderV2Icon } from './iconUtils';

/**
 * Shared v2 page header with back button, gradient icon badge, title, subtitle, and actions slot.
 */
export default function PageHeader({
  title,
  subtitle,
  icon,
  iconGradient = 'from-indigo-500 via-violet-500 to-fuchsia-500',
  backTo = '/student-v2',
  backLabel = 'Ana Sayfa',
  onBack = null,
  actions = null
}) {
  const navigate = useNavigate();

  const handleBackClick = () => {
    if (typeof onBack === 'function') {
      onBack();
    } else if (backTo) {
      navigate(backTo);
    }
  };

  return (
    <header className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex min-w-0 items-center gap-3.5">
        {(onBack || backTo) && (
          <button
            type="button"
            onClick={handleBackClick}
            title={backLabel}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 text-[var(--color-text)] shadow-xs backdrop-blur-sm transition hover:-translate-x-0.5 hover:border-indigo-400 hover:text-indigo-500 cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
        )}

        {icon && (
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${iconGradient}`}
          >
            {renderV2Icon(icon, 20)}
          </div>
        )}

        <div className="min-w-0">
          <h1 className="truncate text-xl font-black tracking-tight text-[var(--color-text)] sm:text-2xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-0.5 truncate text-xs font-semibold text-[var(--color-text-muted)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </header>
  );
}
