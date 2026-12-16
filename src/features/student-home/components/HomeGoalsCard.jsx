import React from 'react';
import { CheckCircle2, ChevronRight, Plus, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GOAL_TYPE_CONFIG } from '../../goals/domain/goalsSelectors';

const QUICK_PRESETS = [
  { title: 'Günlük 100 Puan', type: 'Puan', period: 'Günlük', target: 100 },
  { title: 'Günlük 30 Soru', type: 'Soru', period: 'Günlük', target: 30 },
  { title: 'Günlük 20 Sayfa Okuma', type: 'Sayfa', period: 'Günlük', target: 20 }
];

function CircularGoalRing({ pct, color, done, TypeIcon }) {
  const size = 82;
  const stroke = 6.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, pct));
  const offset = circumference - (circumference * clamped) / 100;
  const activeColor = done ? '#10b981' : color;

  return (
    <div className="relative flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <div
        className="absolute inset-2 rounded-full"
        style={{ backgroundColor: `${activeColor}14` }}
        aria-hidden="true"
      />
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-[var(--color-border)]"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={activeColor}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.55s ease' }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        {done ? (
          <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
        ) : (
          TypeIcon && <TypeIcon className="h-4 w-4" style={{ color: activeColor }} aria-hidden="true" />
        )}
        <span
          className="mt-0.5 text-sm font-bold leading-none tabular-nums"
          style={{ color: done ? '#10b981' : 'var(--color-text)' }}
        >
          %{clamped}
        </span>
      </div>
    </div>
  );
}

/**
 * Ana sayfa Hedeflerim kartı: hedefleri dairesel gösterir; hedefin üzerine dokunarak düzenleme ve silme açılır.
 */
export default function HomeGoalsCard({
  goalTrackingData = {},
  onAddGoal,
  onEditGoal,
  onUpdateGoalProgress,
  onQuickPresetGoal
}) {
  const navigate = useNavigate();
  const visualGoals = goalTrackingData?.visualGoals || [];
  const textGoals = [...(goalTrackingData?.daily || []), ...(goalTrackingData?.weekly || [])].slice(0, 2);

  return (
    <section aria-label="Hedeflerim" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            <Target className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-sm font-semibold text-[var(--color-text)]">Hedeflerim</h3>
              {visualGoals.length > 0 && (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {visualGoals.length}
                </span>
              )}
            </div>
            <p className="truncate text-xs text-[var(--color-text-muted)]">
              Düzenlemek veya silmek için hedefine dokun
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onAddGoal}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:text-emerald-300 sm:min-h-[34px]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hedef ekle</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/goals')}
            aria-label="Tüm hedefleri aç"
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-0.5 rounded-xl px-2 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300 sm:min-h-[34px]"
          >
            <span>Tümü</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {visualGoals.length === 0 ? (
        <div className="rounded-xl border border-dashed border-emerald-500/35 bg-emerald-500/[0.04] p-3">
          <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
            Henüz eklenmiş bir hedefin yok. Hızlı başlatmak için bir şablon seçebilir veya kendi hedefini oluşturabilirsin.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                onClick={() => onQuickPresetGoal?.(preset)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--color-text)] transition hover:border-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 sm:min-h-[32px]"
              >
                <Plus className="h-3 w-3 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
                <span>{preset.title}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div
          className={`grid overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] ${
            visualGoals.length === 1 ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          {visualGoals.map((goal, idx) => {
            const current = goal.effectiveCurrent ?? goal.current ?? 0;
            const target = Math.max(1, Number(goal.target) || 1);
            const pct = Math.min(100, Math.round((current / target) * 100));
            const done = pct >= 100;
            const cfg = GOAL_TYPE_CONFIG[goal.type] || GOAL_TYPE_CONFIG.Soru;
            const step = cfg.quickStep || 5;
            const TypeIcon = cfg.icon;
            const isOddSingleLast =
              visualGoals.length > 1 && visualGoals.length % 2 === 1 && idx === visualGoals.length - 1;

            return (
              <div
                key={goal.id}
                className={`flex min-w-0 flex-col justify-between border-b border-r border-[var(--color-border)] last:border-b-0 [&:nth-child(2n)]:border-r-0 ${
                  isOddSingleLast ? 'col-span-2 border-r-0' : ''
                } ${done ? 'bg-emerald-500/[0.04]' : ''}`}
              >
                <button
                  type="button"
                  onClick={() => onEditGoal?.(goal)}
                  aria-label={`${goal.title} hedefini düzenle veya sil`}
                  title="Düzenlemek veya silmek için tıkla"
                  className="flex w-full min-w-0 flex-1 cursor-pointer flex-col items-center gap-2 p-3 text-center transition hover:bg-indigo-500/[0.04]"
                >
                  <div className="flex w-full items-center justify-between gap-1 text-[11px]">
                    <span className="truncate rounded-full bg-[var(--color-bg)] px-2 py-0.5 font-medium text-[var(--color-text-muted)]">
                      {goal.period} · {goal.type}
                    </span>
                    {done ? (
                      <span className="shrink-0 rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                        Bitti
                      </span>
                    ) : goal.isAutoTracked ? (
                      <span className="shrink-0 rounded-full bg-indigo-500/12 px-1.5 py-0.5 font-medium text-indigo-700 dark:text-indigo-300">
                        Otomatik
                      </span>
                    ) : null}
                  </div>

                  <CircularGoalRing pct={pct} color={cfg.color} done={done} TypeIcon={TypeIcon} />

                  <div className="min-w-0 w-full">
                    <div className="truncate text-xs font-semibold text-[var(--color-text)] sm:text-sm" title={goal.title}>
                      {goal.title}
                    </div>
                    <div className="mt-0.5 text-xs font-medium tabular-nums text-[var(--color-text-muted)]">
                      <span className="font-semibold text-[var(--color-text)]">{current}</span> / {target} {cfg.unit}
                    </div>
                    {done && (
                      <div className="mt-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        Tamamlandı
                      </div>
                    )}
                  </div>
                </button>

                {!goal.isAutoTracked && !done && onUpdateGoalProgress && (
                  <div className="px-3 pb-3">
                    <button
                      type="button"
                      onClick={() => onUpdateGoalProgress(goal.id, step)}
                      aria-label={`${goal.title} hedefine ${step} ${cfg.unit} ekle`}
                      className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white dark:text-emerald-300 sm:min-h-[32px]"
                    >
                      +{step} {cfg.unit} ekle
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {textGoals.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
          {textGoals.map((txtGoal, idx) => (
            <div key={txtGoal.id || idx} className="px-3 py-2 text-xs text-[var(--color-text-muted)] break-words">
              {txtGoal.text}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
