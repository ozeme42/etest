import React, { useState } from 'react';
import { Target, CheckCircle2, Trash2, Plus } from 'lucide-react';
import { EmptyState } from '../../../components/v2';
import { GOAL_TYPE_CONFIG, PERIOD_CONFIG } from '../domain/goalsSelectors';

function ProgressRing({ value, size = 56, stroke = 5, color }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (circ * Math.min(100, Math.max(0, value))) / 100;

  return (
    <svg width={size} height={size} className="-rotate-90 shrink-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="currentColor"
        className="text-[var(--color-border)]"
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
  );
}

function GoalCard({ goal, onDelete, onAddProgress }) {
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

  const remaining = Math.max(0, (goal.target || 0) - (goal.current || 0));

  return (
    <div
      className={`relative rounded-2xl p-4 border transition-all flex flex-col gap-3 ${
        done
          ? 'bg-emerald-500/5 border-emerald-500/35'
          : 'bg-[var(--color-surface)] border-[var(--color-border)] hover:border-indigo-400/50'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="relative shrink-0">
            <ProgressRing value={pct} color={done ? '#10b981' : typeCfg.color} />
            <span
              className={`absolute inset-0 flex items-center justify-center text-xs font-extrabold ${
                done ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--color-text)]'
              }`}
            >
              %{pct}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${periodCfg.badgeClass}`}
              >
                <PeriodIcon size={10} /> {goal.period}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${typeCfg.bgClass}`}
              >
                <TypeIcon size={10} /> {goal.type}
              </span>
            </div>
            <h3 className="text-sm font-extrabold text-[var(--color-text)] truncate m-0">
              {goal.title}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {done && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-extrabold">
              <CheckCircle2 size={10} /> Tamam
            </span>
          )}
          <button
            type="button"
            onClick={() => onDelete(goal.id)}
            className="p-1.5 rounded-lg text-[var(--color-text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
            title="Hedefi Sil"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between text-xs font-bold text-[var(--color-text-muted)]">
          <span>
            İlerleme: <strong className="text-[var(--color-text)]">{goal.current || 0}</strong> /{' '}
            {goal.target} {typeCfg.unit}
          </span>
          <span className={done ? 'text-emerald-600 dark:text-emerald-400 font-extrabold' : ''}>
            {remaining > 0 ? `${remaining} ${typeCfg.unit} kaldı` : 'Tebrikler!'}
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-[var(--color-surface-hover)] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${pct}%`,
              background: done ? '#10b981' : typeCfg.color
            }}
          />
        </div>
      </div>

      {!done && (
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onAddProgress(goal.id, typeCfg.quickStep)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-extrabold whitespace-nowrap cursor-pointer transition-transform active:scale-95 ${typeCfg.bgClass}`}
          >
            +{typeCfg.quickStep} {typeCfg.unit}
          </button>

          <form onSubmit={handleAdd} className="flex-1 flex gap-1.5 min-w-0">
            <input
              type="number"
              min="1"
              placeholder="Miktar"
              value={adding}
              onChange={(e) => setAdding(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer shrink-0 transition-colors"
            >
              Ekle
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

const PERIODS = ['Tümü', 'Günlük', 'Haftalık', 'Aylık'];
const TYPES = ['Tümü', 'Soru', 'Sayfa', 'Konu', 'Dakika'];

export function NumericGoalsGrid({
  goals = [],
  periodFilter,
  onPeriodChange,
  typeFilter,
  onTypeChange,
  onDeleteGoal,
  onAddProgress,
  onOpenNewGoal
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-3 sm:p-4 flex flex-col gap-2.5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] w-16 shrink-0">
            Periyot
          </span>
          <div className="grid grid-cols-4 gap-1 bg-[var(--color-surface-hover)] p-1 rounded-xl flex-1">
            {PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPeriodChange(p)}
                className={`py-1.5 px-2 rounded-lg text-xs font-extrabold transition-all cursor-pointer truncate ${
                  periodFilter === p
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] w-16 shrink-0">
            Tür
          </span>
          <div className="grid grid-cols-5 gap-1 bg-[var(--color-surface-hover)] p-1 rounded-xl flex-1">
            {TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onTypeChange(t)}
                className={`py-1.5 px-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer truncate ${
                  typeFilter === t
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {goals.length === 0 ? (
        <EmptyState
          icon={<Target size={28} className="text-rose-500" />}
          title="Seçilen Kriterlere Uygun Hedef Bulunmuyor"
          description="Günlük soru çözme, kitap okuma veya konu tamamlama hedefleri ekleyerek ilerlemenizi takip edin."
          action={
            <button
              type="button"
              onClick={onOpenNewGoal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-rose-600 text-white text-xs sm:text-sm font-extrabold shadow-sm shadow-rose-500/25 cursor-pointer"
            >
              <Plus size={15} /> Yeni Hedef Tanımla
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {goals.map((goal) => (
            <GoalCard
              key={goal.id}
              goal={goal}
              onDelete={onDeleteGoal}
              onAddProgress={onAddProgress}
            />
          ))}
        </div>
      )}
    </div>
  );
}
