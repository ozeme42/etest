import React from 'react';
import { Check, Trash2 } from 'lucide-react';

export const inputCls = 'mcf-input';

export const labelCls = 'mcf-label';

export function CoachingCard({ emoji, title, subtitle, actions = null, children, className = '' }) {
  return (
    <section className={`mcf-card ${className}`.trim()}>
      {(title || actions) && (
        <div className="mcf-card-head">
          <div className="mcf-card-head-main">
            {emoji && (
              <span className="mcf-card-emoji" aria-hidden="true">
                {emoji}
              </span>
            )}
            <div className="mcf-card-head-copy">
              {title && <h3>{title}</h3>}
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="mcf-card-actions">{actions}</div>}
        </div>
      )}
      <div className="mcf-card-body">{children}</div>
    </section>
  );
}

export function CoachingTip({ children }) {
  return (
    <div className="mcf-tip">
      <span className="mcf-tip-ico" aria-hidden="true">
        💡
      </span>
      <span>{children}</span>
    </div>
  );
}

export function CoachingStat({ label, value, icon, tone = 'indigo', subtext, className = '' }) {
  return (
    <div className={`mcf-stat is-${tone} ${className}`.trim()}>
      <span className="mcf-stat-ico" aria-hidden="true">
        {icon}
      </span>
      <div className="mcf-stat-copy">
        <span className="mcf-stat-label">{label}</span>
        <strong className="mcf-stat-value">{value}</strong>
        {subtext && <span className="mcf-stat-sub">{subtext}</span>}
      </div>
    </div>
  );
}

export function CoachingEmpty({ icon = '✨', title, description, actionLabel, onAction }) {
  return (
    <div className="mcf-empty">
      <span className="mcf-empty-ico" aria-hidden="true">
        {icon}
      </span>
      {title && <h4>{title}</h4>}
      {description && <p>{description}</p>}
      {actionLabel && onAction && (
        <button type="button" className="mcf-btn is-primary" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function CoachingCheckItem({ label, checked, onChange, onDelete }) {
  return (
    <div
      onClick={onChange}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onChange?.();
        }
      }}
      className={`mcf-check-item ${checked ? 'is-done' : ''}`}
    >
      <div className="mcf-check-main">
        <span className="mcf-check-box" aria-hidden="true">
          {checked && <Check size={12} strokeWidth={3} />}
        </span>
        <span className="mcf-check-label">{label}</span>
      </div>
      {onDelete && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          aria-label="Hedefi sil"
          className="mcf-icon-btn is-danger is-xs"
        >
          <Trash2 size={13} />
        </button>
      )}
    </div>
  );
}

export function CoachingProgress({ value, max, barColor = 'bg-indigo-500', label }) {
  const pct = Math.min(100, max > 0 ? Math.round((value / max) * 100) : 0);
  return (
    <div className="mcf-progress">
      {label && (
        <div className="mcf-progress-head">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <div className="mcf-progress-track">
        <div
          className={`mcf-progress-fill ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
