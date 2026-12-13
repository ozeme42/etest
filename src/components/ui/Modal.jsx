import React, { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { triggerHaptic } from '../../services/feedbackService';
import { renderV2Icon } from '../v2/iconUtils';

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  icon: Icon,
  iconGradient = 'from-indigo-500 to-violet-600',
  children,
  footer,
  maxWidth = 'max-w-lg',
  closeOnEsc = true,
  closeOnBackdrop = true,
  className = ''
}) {
  const handleKeyDown = useCallback((e) => {
    if (closeOnEsc && e.key === 'Escape') {
      onClose();
    }
  }, [closeOnEsc, onClose]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
      try {
        triggerHaptic('light');
      } catch {}
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[99999] flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={closeOnBackdrop ? onClose : undefined}
          />

          {/* Modal Container */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 16 }}
            transition={{ type: 'spring', damping: 25, stiffness: 350 }}
            className={`relative w-full ${maxWidth} bg-[var(--color-surface)] text-[var(--color-text)] border border-[var(--color-border)] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden z-10 max-h-[90vh] flex flex-col ${className}`}
          >
            {/* Header */}
            {(title || Icon || subtitle) && (
              <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[var(--color-border)] shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  {Icon && (
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${iconGradient} text-white flex items-center justify-center shadow-md shadow-indigo-500/20 shrink-0`}>
                      {renderV2Icon(Icon, 20, 'w-5 h-5')}
                    </div>
                  )}
                  <div className="min-w-0">
                    {title && (
                      <h3 className="text-base sm:text-lg font-black text-[var(--color-text)] truncate m-0">
                        {title}
                      </h3>
                    )}
                    {subtitle && (
                      <p className="text-xs font-medium text-[var(--color-text-muted)] truncate mt-0.5 m-0">
                        {subtitle}
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Kapat"
                  className="w-8 h-8 rounded-full bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Content body */}
            <div className="p-5 sm:p-6 overflow-y-auto flex-1">
              {children}
            </div>

            {/* Footer */}
            {footer && (
              <div className="px-5 py-4 bg-[var(--color-surface-hover)] border-t border-[var(--color-border)] flex items-center justify-end gap-2.5 shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(modalContent, document.body);
  }
  return modalContent;
}

