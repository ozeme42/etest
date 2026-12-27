import React from 'react';
import {
  Play,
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
 * Sıradaki önerilen çalışma adımı; tek birincil eylemli, renk vurgulu odak kartı.
 */
export default function NextActionCard({ nextAction, onStart, onOpenBooksTab, onHide }) {
  const navigate = useNavigate();

  if (!nextAction) {
    return (
      <section aria-label="Sıradaki adım" className="sh-focus is-clear">
        <div className="sh-focus-top">
          <span className="sh-focus-badge">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Zorunlu görev kalmadı</span>
          </span>
          {onHide && (
            <span className="sh-focus-end">
              <button
                type="button"
                onClick={onHide}
                aria-label="Öneri kutusunu gizle"
                className="sh-focus-hide"
              >
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gizle</span>
              </button>
            </span>
          )}
        </div>

        <h2 className="sh-focus-title">Bugün için bekleyen zorunlu görevin yok.</h2>
        <p className="sh-focus-sub">
          İstersen kitaplarından ekstra test çözebilir veya yanlış defterini gözden geçirebilirsin.
        </p>

        <div className="sh-focus-actions">
          <button
            type="button"
            onClick={onOpenBooksTab || (() => navigate('/student/books'))}
            className="sh-focus-btn is-primary"
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ekstra test çöz</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/wrong-answers')}
            className="sh-focus-btn is-ghost"
          >
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
            <span>Yanlış defteri</span>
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
      className={`sh-focus ${isUrgent ? 'is-urgent' : ''}`}
    >
      <div className="sh-focus-top">
        <span className="sh-focus-badge">
          {isUrgent ? (
            <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Rocket className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{isUrgent ? `Öncelikli: ${nextAction.badge}` : nextAction.badge}</span>
        </span>

        <span
          className="sh-focus-tag is-soft"
          style={{ color: theme.color || theme.text || '#4338ca' }}
        >
          <span>{nextAction.subtitle}</span>
        </span>

        <span className="sh-focus-end">
          {nextAction.meta && (
            <span className="sh-focus-meta">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{nextAction.meta}</span>
            </span>
          )}
          {onHide && (
            <button
              type="button"
              onClick={onHide}
              aria-label="Sıradaki adım önerisini gizle"
              className="sh-focus-hide"
            >
              <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Gizle</span>
            </button>
          )}
        </span>
      </div>

      <h2 className="sh-focus-title">{nextAction.title}</h2>
      <p className="sh-focus-sub">Sıradaki en öncelikli adımın; tek dokunuşla başlayabilirsin.</p>

      <div className="sh-focus-actions">
        <button type="button" onClick={onStart} className="sh-focus-btn is-primary">
          <Play className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true" />
          <span>{nextAction.ctaLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/study-room')}
          className="sh-focus-btn is-ghost"
        >
          <Headphones className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Çalışma Odası</span>
        </button>
      </div>
    </section>
  );
}
