import React from 'react';
import { renderV2Icon } from './iconUtils';

/**
 * Shared v2 calm empty-state card.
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
    <div className="rounded-3xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)]/85 px-6 py-12 text-center shadow-xs backdrop-blur-md">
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
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-xs font-extrabold shadow-sm cursor-pointer hover:brightness-105"
            >
              {actionLabel}
            </button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <button
              type="button"
              onClick={onSecondaryAction}
              className="px-4 py-2 rounded-xl border border-indigo-400/35 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 text-xs font-extrabold cursor-pointer hover:bg-indigo-500/20"
            >
              {secondaryActionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
