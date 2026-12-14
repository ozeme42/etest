import React from 'react';
import { renderV2Icon } from './iconUtils';

/**
 * Shared v2 glassmorphic empty-state card.
 */
export default function EmptyState({
  icon = '✨',
  title,
  description,
  action = null,
  actionLabel = null,
  onAction = null,
  secondaryActionLabel = null,
  onSecondaryAction = null
}) {
  const hasActionButtons = Boolean(action || (actionLabel && onAction) || (secondaryActionLabel && onSecondaryAction));

  return (
    <div className="rounded-[26px] border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/88 px-6 py-12 text-center shadow-sm backdrop-blur-xl">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/15 to-fuchsia-500/15 text-2xl">
        {renderV2Icon(icon, 24)}
      </div>
      <h3 className="mt-3.5 text-base font-black text-[var(--color-text)]">{title}</h3>
      {description && (
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[var(--color-text-muted)]">
          {description}
        </p>
      )}
      {hasActionButtons && (
        <div className="mt-4 flex flex-wrap justify-center gap-2.5">
          {action}
          {!action && actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:brightness-105"
            >
              {actionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="cursor-pointer rounded-xl border border-indigo-400/35 bg-indigo-500/10 px-4 py-2 text-xs font-extrabold text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}