import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

let toastListener = null;

export const showToast = (message, type = 'success', duration = 3500) => {
  if (toastListener) {
    toastListener({ message, type, duration, id: Date.now() + Math.random() });
  }
};

export default function ToastContainer() {
  const [toasts, setToasts] = useState([]);
  const { isDark } = useTheme();

  useEffect(() => {
    toastListener = (newToast) => {
      setToasts((prev) => [...prev, newToast]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== newToast.id));
      }, newToast.duration || 3500);
    };

    return () => {
      toastListener = null;
    };
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  if (toasts.length === 0) return null;

  return (
    <div className="etest-toast-stack">
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';

        const borderColor = isSuccess
          ? isDark ? 'rgba(52, 211, 153, 0.4)' : '#86efac'
          : isError
          ? isDark ? 'rgba(248, 113, 113, 0.45)' : '#fca5a5'
          : isDark ? 'rgba(129, 140, 248, 0.38)' : '#cbd5e1';

        return (
          <div
            key={toast.id}
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '10px',
              padding: '0.78rem 1rem',
              borderRadius: '16px',
              background: isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)',
              backdropFilter: 'blur(18px) saturate(160%)',
              WebkitBackdropFilter: 'blur(18px) saturate(160%)',
              border: `1.5px solid ${borderColor}`,
              boxShadow: isDark
                ? '0 14px 32px -6px rgba(0, 0, 0, 0.65)'
                : '0 12px 28px -6px rgba(15, 23, 42, 0.14)',
              color: isDark ? '#f8fafc' : '#0f172a',
              fontSize: '0.85rem',
              fontWeight: 700,
              animation: 'slideInRight 0.25s ease forwards',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
              {isSuccess ? (
                <CheckCircle2 size={18} color={isDark ? '#34d399' : '#16a34a'} style={{ flexShrink: 0 }} />
              ) : isError ? (
                <AlertCircle size={18} color={isDark ? '#f87171' : '#dc2626'} style={{ flexShrink: 0 }} />
              ) : (
                <Info size={18} color={isDark ? '#818cf8' : '#2563eb'} style={{ flexShrink: 0 }} />
              )}
              <span style={{ lineHeight: 1.35 }}>{toast.message}</span>
            </div>

            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              style={{
                background: 'transparent',
                border: 'none',
                color: isDark ? '#94a3b8' : '#64748b',
                cursor: 'pointer',
                padding: '2px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '6px',
              }}
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
