import React, { useEffect } from 'react';

export default React.memo(function StudyConfirmModal({
  open,
  title,
  message,
  confirmLabel = 'Tamam',
  cancelLabel = 'Vazgeç',
  tone = 'primary',
  dismissible = true,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open || !dismissible) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCancel?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel, dismissible]);

  if (!open) return null;

  return (
    <div
      className="focus-confirm-overlay"
      role="presentation"
      onClick={dismissible ? onCancel : undefined}
    >
      <div
        className="focus-confirm-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="focus-confirm-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="focus-confirm-title" className="focus-confirm-title">
          {title}
        </h2>
        {message && <p className="focus-confirm-message">{message}</p>}

        <div className="focus-confirm-actions">
          <button type="button" className="focus-confirm-btn is-ghost" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`focus-confirm-btn ${tone === 'danger' ? 'is-danger' : 'is-primary'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
});
