import React, { useState } from 'react';
import { Target, CheckCircle2, Edit3, Trash2, Plus } from 'lucide-react';
import { GOAL_TYPE_CONFIG, PERIOD_CONFIG } from '../domain/goalsSelectors';

function ProgressRing({ value, size = 52, stroke = 5, color }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (circ * Math.min(100, Math.max(0, value))) / 100;

  return (
    <svg width={size} height={size} className="-rotate-90 shrink-0" aria-hidden="true">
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


  return (
    <div
      className={`flex flex-col gap-3 border-l-4 p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between ${
        done ? 'border-l-emerald-500 bg-emerald-500/[0.04]' : 'border-l-indigo-500'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div className="relative shrink-0">
          <ProgressRing value={pct} color={done ? '#10b981' : typeCfg.color} />
          <span
            className={`absolute inset-0 flex items-center justify-center text-xs font-semibold tabular-nums ${
              done ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--color-text)]'
            }`}
          >
            %{pct}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="min-w-0 break-words text-sm font-semibold text-[var(--color-text)] m-0">
              {goal.title}
            </h3>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${periodCfg.badgeClass}`}
            >
              <PeriodIcon className="h-3 w-3" aria-hidden="true" />
              {goal.period}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${typeCfg.bgClass}`}
            >
              <TypeIcon className="h-3 w-3" aria-hidden="true" />
              {goal.type}
            </span>
            {goal.isAutoTracked && (
              <span className="inline-flex items-center rounded-full bg-indigo-500/12 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                Otomatik hesaplanır
              </span>
            )}
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                done
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
              }`}
            >
              {done && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
              {done ? 'Tamamlandı' : 'Devam ediyor'}
            </span>
          </div>

          <div className="mt-2 flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--color-text-muted)]">
              <span className="tabular-nums">
                İlerleme: <strong className="text-[var(--color-text)]">{goal.current || 0}</strong> /{' '}
                {goal.target} {typeCfg.unit}
              </span>
              {done && (
                <span className="font-medium text-emerald-600 dark:text-emerald-400">
                  Hedef tamamlandı
                </span>
              )}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
              <div
                className="h-full rounded-full transition-[width] duration-300"
                style={{
                  width: `${pct > 0 ? Math.max(4, pct) : 0}%`,
                  background: done ? '#10b981' : typeCfg.color
                }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 lg:shrink-0 lg:justify-end">
        {!done && !goal.isAutoTracked && (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 lg:flex-initial">
            <button
              type="button"
              onClick={() => onAddProgress(goal.id, typeCfg.quickStep)}
              className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition active:scale-95 sm:min-h-[34px] ${typeCfg.bgClass}`}
            >
              +{typeCfg.quickStep} {typeCfg.unit}
            </button>

            <form onSubmit={handleAdd} className="flex min-w-0 flex-1 items-center gap-1.5 lg:w-36 lg:flex-initial">
              <input
                type="number"
                min="1"
                placeholder="Miktar"
                value={adding}
                onChange={(e) => setAdding(e.target.value)}
                aria-label={`${goal.title} için miktar ekle`}
                className="min-h-[44px] w-full min-w-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-base text-[var(--color-text)] outline-none focus:border-indigo-500 sm:min-h-[34px] sm:text-sm"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 sm:min-h-[34px]"
              >
                Ekle
              </button>
            </form>
          </div>
        )}

        <div className="flex shrink-0 items-center gap-1">
          {onEdit && (
            <button
              type="button"
              onClick={() => onEdit(goal)}
              aria-label={`${goal.title} hedefini düzenle`}
              title="Hedefi düzenle"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300 sm:min-h-[34px] sm:min-w-[34px]"
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onDelete(goal.id)}
            aria-label={`${goal.title} hedefini sil`}
            title="Hedefi sil"
            className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition hover:border-rose-400 hover:text-rose-600 dark:hover:text-rose-300 sm:min-h-[34px] sm:min-w-[34px]"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

const PERIODS = ['Tümü', 'Günlük', 'Haftalık', 'Aylık'];
const TYPES = ['Tümü', 'Soru', 'Sayfa', 'Konu', 'Dakika', 'Puan'];

export function NumericGoalsGrid({
  goals = [],
  periodFilter,
  onPeriodChange,
  typeFilter,
  onTypeChange,
  onEditGoal,
  onDeleteGoal,
  onAddProgress,
  onOpenNewGoal
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:p-3.5">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <span className="w-14 shrink-0 text-xs font-medium text-[var(--color-text-muted)]">
            Periyot
          </span>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {PERIODS.map((p) => {
              const active = periodFilter === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPeriodChange(p)}
                  className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-xs font-medium transition sm:min-h-[32px] ${
                    active
                      ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400/50 hover:text-[var(--color-text)]'
                  }`}
                >
                  {p}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
          <span className="w-14 shrink-0 text-xs font-medium text-[var(--color-text-muted)]">
            Tür
          </span>
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {TYPES.map((t) => {
              const active = typeFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onTypeChange(t)}
                  className={`inline-flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-full border px-3.5 text-xs font-medium transition sm:min-h-[32px] ${
                    active
                      ? 'border-rose-500 bg-rose-600 text-white shadow-sm'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-rose-400/50 hover:text-[var(--color-text)]'
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {goals.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] px-4 py-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-600 dark:text-rose-300">
            <Target className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="max-w-md space-y-1">
            <h3 className="text-sm font-semibold text-[var(--color-text)] m-0">
              Seçilen kriterlere uygun hedef bulunmuyor
            </h3>
            <p className="text-xs leading-relaxed text-[var(--color-text-muted)] m-0">
              Günlük soru çözme, kitap okuma, konu tamamlama veya XP puan hedefleri ekleyerek ilerlemeni takip edebilirsin.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenNewGoal}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 sm:text-sm"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Yeni hedef tanımla</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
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