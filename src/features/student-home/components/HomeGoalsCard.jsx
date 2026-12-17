import React from 'react';
import { CheckCircle2, ChevronRight, Plus, Target } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GOAL_TYPE_CONFIG } from '../../goals/domain/goalsSelectors';

const QUICK_PRESETS = [
  { title: 'Günlük 100 Puan', type: 'Puan', period: 'Günlük', target: 100 },
  { title: 'Günlük 30 Soru', type: 'Soru', period: 'Günlük', target: 30 },
  { title: 'Günlük 20 Sayfa Okuma', type: 'Sayfa', period: 'Günlük', target: 20 }
];

function CircularGoalRing({ pct, color, done }) {
  const size = 42;
  const stroke = 4.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, pct));
  const offset = circumference - (circumference * clamped) / 100;
  const activeColor = done ? '#10b981' : color;

  return (
    <span className="sh-goal-ring" aria-hidden="true">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--sh-track)"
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
      <span className="sh-goal-ring-label" style={{ color: done ? '#10b981' : undefined }}>
        %{clamped}
      </span>
    </span>
  );
}

/**
 * Ana sayfa Hedeflerim kartı: kompakt hedef satırları; düzenlemek için hedefe dokunulur.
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
    <section aria-label="Hedeflerim" className="sh-card">
      <div className="sh-card-head">
        <div className="sh-sec-title">
          <span className="sh-sec-ico is-emerald" aria-hidden="true">
            <Target className="h-4 w-4" />
          </span>
          <div className="sh-sec-text">
            <div className="sh-title-row">
              <h3 className="sh-title">Hedeflerim</h3>
              {visualGoals.length > 0 && (
                <span className="sh-chip is-emerald">{visualGoals.length}</span>
              )}
            </div>
            <p className="sh-sub">Düzenlemek için dokun</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
          <button type="button" onClick={onAddGoal} className="sh-linkbtn is-emerald">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hedef ekle</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/goals')}
            aria-label="Tüm hedefleri aç"
            className="sh-linkbtn"
            style={{ padding: '0 0.4rem' }}
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {visualGoals.length === 0 ? (
        <div className="sh-empty" style={{ borderColor: 'rgba(16,185,129,0.32)', background: 'rgba(16,185,129,0.04)' }}>
          <p className="sh-empty-text" style={{ marginTop: 0 }}>
            Henüz eklenmiş bir hedefin yok. Hızlı başlatmak için bir şablon seçebilir veya kendi hedefini oluşturabilirsin.
          </p>
          <div className="sh-presets" style={{ justifyContent: 'center' }}>
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.title}
                type="button"
                onClick={() => onQuickPresetGoal?.(preset)}
                className="sh-preset"
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                <span>{preset.title}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="sh-goal-list">
          {visualGoals.map((goal) => {
            const current = goal.effectiveCurrent ?? goal.current ?? 0;
            const target = Math.max(1, Number(goal.target) || 1);
            const pct = Math.min(100, Math.round((current / target) * 100));
            const done = pct >= 100;
            const cfg = GOAL_TYPE_CONFIG[goal.type] || GOAL_TYPE_CONFIG.Soru;
            const step = cfg.quickStep || 5;

            return (
              <div key={goal.id} className={`sh-goal ${done ? 'is-done' : ''}`}>
                <button
                  type="button"
                  onClick={() => onEditGoal?.(goal)}
                  aria-label={`${goal.title} hedefini düzenle veya sil`}
                  title="Düzenlemek veya silmek için tıkla"
                  className="sh-goal-main"
                >
                  <CircularGoalRing pct={pct} color={cfg.color} done={done} />
                  <span className="sh-goal-info">
                    <span className="sh-goal-title" style={{ display: 'block' }}>{goal.title}</span>
                    <span className="sh-goal-meta" style={{ display: 'block' }}>
                      {goal.period} · {goal.type} · <strong>{current}</strong>/{target} {cfg.unit}
                    </span>
                  </span>
                </button>

                {done ? (
                  <span className="sh-goal-done">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bitti</span>
                  </span>
                ) : !goal.isAutoTracked && onUpdateGoalProgress ? (
                  <button
                    type="button"
                    onClick={() => onUpdateGoalProgress(goal.id, step)}
                    aria-label={`${goal.title} hedefine ${step} ${cfg.unit} ekle`}
                    className="sh-goal-step"
                  >
                    +{step}
                  </button>
                ) : goal.isAutoTracked ? (
                  <span className="sh-chip is-indigo">Otomatik</span>
                ) : null}
              </div>
            );
          })}
        </div>
      )}

      {textGoals.map((txtGoal, idx) => (
        <div key={txtGoal.id || idx} className="sh-goal-text">
          {txtGoal.text}
        </div>
      ))}
    </section>
  );
}
