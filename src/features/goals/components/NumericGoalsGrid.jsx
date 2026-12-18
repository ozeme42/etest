import React, { useState } from 'react';
import {
  Target,
  CheckCircle2,
  Edit3,
  Trash2,
  Plus,
  RotateCcw,
  Zap
} from 'lucide-react';
import { GOAL_TYPE_CONFIG, PERIOD_CONFIG } from '../domain/goalsSelectors';
import './NumericGoalsGrid.css';

function ProgressRing({ value, size = 42, stroke = 4.5, color, done = false }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (circ * Math.min(100, Math.max(0, value))) / 100;

  return (
    <span className={`gp-goal-ring ${done ? 'is-done' : ''}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="gp-goal-ring-svg" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          className="gp-goal-ring-track"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.55s ease' }}
        />
      </svg>
      <span className="gp-goal-ring-val">%{Math.min(100, Math.max(0, value))}</span>
    </span>
  );
}

function GoalRow({ goal, onEdit, onDelete, onAddProgress }) {
  const pct = Math.min(100, Math.round(((goal.current || 0) / (goal.target || 1)) * 100));
  const done = pct >= 100;
  const typeCfg = GOAL_TYPE_CONFIG[goal.type] || GOAL_TYPE_CONFIG.Soru;
  const periodCfg = PERIOD_CONFIG[goal.period] || PERIOD_CONFIG.Günlük;
  const PeriodIcon = periodCfg.icon;
  const TypeIcon = typeCfg.icon;
  const [adding, setAdding] = useState('');

  const handleAdd = (e) => {
    e.preventDefault();
    const n = Number(adding);
    if (n > 0) {
      onAddProgress(goal.id, n);
      setAdding('');
    }
  };

  const barPct = pct > 0 ? Math.max(4, pct) : 0;

  return (
    <article
      className={`gp-goal-card ${done ? 'is-done' : ''}`}
      aria-label={`${goal.title} hedefi`}
    >
      <div className="gp-goal-head">
        <ProgressRing value={pct} color={done ? '#10b981' : typeCfg.color} done={done} />

        <div className="gp-goal-main">
          <div className="gp-goal-title-row">
            <h3 className="gp-goal-title">{goal.title}</h3>
            {done && (
              <span className="gp-goal-done-tag">
                <CheckCircle2 size={11} strokeWidth={2.6} aria-hidden="true" />
                Tamamlandı
              </span>
            )}
          </div>
          <div className="gp-goal-tags">
            <span className={`gp-goal-tag ${periodCfg.badgeClass}`}>
              <PeriodIcon aria-hidden="true" />
              {goal.period}
            </span>
            <span className={`gp-goal-tag ${typeCfg.bgClass}`}>
              <TypeIcon aria-hidden="true" />
              {goal.type}
            </span>
            {goal.isAutoTracked && (
              <span className="gp-goal-tag is-auto">
                <Zap aria-hidden="true" />
                Otomatik
              </span>
            )}
          </div>
        </div>

        <div className="gp-goal-actions">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(goal)}
              aria-label={`${goal.title} hedefini düzenle`}
              title="Hedefi düzenle"
              className="gp-goal-icon-btn is-edit"
            >
              <Edit3 size={14} aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(goal.id)}
            aria-label={`${goal.title} hedefini sil`}
            title="Hedefi sil"
            className="gp-goal-icon-btn is-delete"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="gp-goal-progress">
        <div className="gp-goal-progress-meta">
          <span className={`gp-goal-progress-label ${done ? 'is-done' : ''}`}>
            {done ? 'Hedef tamamlandı' : 'İlerleme'}
          </span>
          <strong className="gp-goal-progress-val">
            {goal.current || 0}
            <em> / {goal.target} {typeCfg.unit}</em>
          </strong>
        </div>
        <div className="gp-goal-bar" aria-hidden="true">
          <span
            style={{
              width: `${barPct}%`,
              background: done ? '#10b981' : typeCfg.color
            }}
          />
        </div>
      </div>

      {!done && !goal.isAutoTracked && (
        <div className="gp-goal-quick">
          <button
            type="button"
            onClick={() => onAddProgress(goal.id, typeCfg.quickStep)}
            className={`gp-goal-quick-btn ${typeCfg.bgClass}`}
          >
            +{typeCfg.quickStep} {typeCfg.unit}
          </button>
          <form onSubmit={handleAdd} className="gp-goal-form">
            <input
              type="number"
              min="1"
              placeholder="Miktar"
              value={adding}
              onChange={(e) => setAdding(e.target.value)}
              aria-label={`${goal.title} için miktar ekle`}
              className="gp-goal-input"
            />
            <button type="submit" className="gp-goal-submit">
              Ekle
            </button>
          </form>
        </div>
      )}
    </article>
  );
}

const PERIODS = ['Tümü', 'Günlük', 'Haftalık', 'Aylık'];
const TYPES = ['Tümü', 'Soru', 'Sayfa', 'Konu', 'Dakika', 'Puan'];

export function NumericGoalsGrid({
  goals = [],
  periodFilter = 'Tümü',
  onPeriodChange,
  typeFilter = 'Tümü',
  onTypeChange,
  onEditGoal,
  onDeleteGoal,
  onAddProgress,
  onOpenNewGoal
}) {
  const hasActiveFilters = periodFilter !== 'Tümü' || typeFilter !== 'Tümü';

  const handleResetFilters = () => {
    onPeriodChange?.('Tümü');
    onTypeChange?.('Tümü');
  };

  return (
    <div className="gp-goals-wrap">
      <div className="gp-goals-toolbar">
        <div className="gp-goals-toolbar-head">
          <span className="gp-goals-toolbar-title">
            <Target size={14} aria-hidden="true" />
            <span>Hedef listesi</span>
            <em className="gp-goals-toolbar-count">{goals.length}</em>
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="gp-goals-reset"
            >
              <RotateCcw size={11} aria-hidden="true" />
              <span>Filtreyi temizle</span>
            </button>
          )}
        </div>

        <div className="gp-goals-filters" role="group" aria-label="Hedef filtreleri">
          <div className="gp-goals-filter-row">
            <span className="gp-goals-filter-label">Periyot</span>
            <div className="gp-goals-chips" role="group" aria-label="Periyot filtresi">
              {PERIODS.map((p) => {
                const active = periodFilter === p;
                return (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onPeriodChange(p)}
                    className={`gp-goal-chip ${active ? 'is-on is-period' : ''}`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="gp-goals-filter-row">
            <span className="gp-goals-filter-label">Tür</span>
            <div className="gp-goals-chips" role="group" aria-label="Tür filtresi">
              {TYPES.map((t) => {
                const active = typeFilter === t;
                return (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onTypeChange(t)}
                    className={`gp-goal-chip ${active ? 'is-on is-type' : ''}`}
                  >
                    {t}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {goals.length === 0 ? (
        <div className="gp-goal-empty">
          <span className="gp-goal-empty-ico" aria-hidden="true">
            <Target size={20} />
          </span>
          <h3 className="gp-goal-empty-title">
            {hasActiveFilters ? 'Bu filtreye uygun hedef yok' : 'Henüz hedefin yok'}
          </h3>
          <p className="gp-goal-empty-sub">
            {hasActiveFilters
              ? 'Farklı bir periyot veya tür seçerek diğer hedeflerini görebilirsin.'
              : 'Günlük soru çözme, kitap okuma, konu tamamlama veya puan hedefleri ekleyerek ilerlemeni takip edebilirsin.'}
          </p>
          <div className="gp-goal-empty-actions">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="gp-btn is-ghost"
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Filtreyi temizle</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenNewGoal}
              className="gp-btn is-rose"
            >
              <Plus size={14} aria-hidden="true" />
              <span>Yeni hedef tanımla</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="gp-goal-list">
          {goals.map((goal) => (
            <GoalRow
              key={goal.id}
              goal={goal}
              onEdit={onEditGoal}
              onDelete={onDeleteGoal}
              onAddProgress={onAddProgress}
            />
          ))}
        </div>
      )}
    </div>
  );
}
