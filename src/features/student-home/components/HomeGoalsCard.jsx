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
 * Ana sayfa Hedeflerim kartı: hedef özeti + plan uyumu.
 * Hedef ekleme, düzenleme ve ilerletme işlemleri tek merkez olan /student/goals üzerinden yapılır.
 */
export default function HomeGoalsCard({ goalTrackingData = {}, planAdherence = null }) {
  const navigate = useNavigate();
  const visualGoals = goalTrackingData?.visualGoals || [];
  const textGoals = [...(goalTrackingData?.daily || []), ...(goalTrackingData?.weekly || [])].slice(0, 2);

  const openGoalCenter = () => navigate('/student/goals');
  const openNewGoal = (preset = null) =>
    navigate('/student/goals', { state: preset ? { openNewGoal: true, preset } : { openNewGoal: true } });
  const openEditGoal = (goal) => {
    if (!goal?.id) {
      openGoalCenter();
      return;
    }
    navigate('/student/goals', { state: { editGoalId: goal.id } });
  };

  const hasPlan = Boolean(planAdherence?.hasPlan);
  const planHasDue = Boolean(planAdherence && planAdherence.dueTotal > 0);
  const planPct = planHasDue ? planAdherence.duePct ?? 0 : null;
  const planOverdue = planAdherence?.overdue || 0;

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
            <p className="sh-sub">Hedef merkezinden yönet</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => openNewGoal()}
            className="sh-linkbtn is-emerald"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hedef ekle</span>
          </button>
          <button
            type="button"
            onClick={openGoalCenter}
            aria-label="Hedef merkezini aç"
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
                onClick={() => openNewGoal(preset)}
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

            return (
              <div key={goal.id} className={`sh-goal ${done ? 'is-done' : ''}`}>
                <button
                  type="button"
                  onClick={() => openEditGoal(goal)}
                  aria-label={`${goal.title} hedefini hedef merkezinde düzenle`}
                  title="Hedef merkezinde düzenle"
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
                ) : (
                  <span className="sh-goal-go" aria-hidden="true">
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {hasPlan && (
        <button
          type="button"
          onClick={openGoalCenter}
          className="sh-goal-plan"
          aria-label="Plan uyumunu hedef merkezinde aç"
        >
          <span className="sh-goal-plan-head">
            <span className="sh-goal-plan-label">Plan uyumu</span>
            <strong className={`sh-goal-plan-pct is-${planHasDue ? (planOverdue > 0 ? 'warn' : 'ok') : 'idle'}`}>
              {planHasDue ? `%${planPct}` : 'Planlandı'}
            </strong>
          </span>
          <span className="sh-progress" aria-hidden="true">
            <div
              style={{
                width: `${planHasDue ? Math.max(0, Math.min(100, planPct)) : 0}%`,
                background: planOverdue > 0
                  ? 'linear-gradient(90deg, #f59e0b, #f97316)'
                  : 'linear-gradient(90deg, #6366f1, #8b5cf6)'
              }}
            />
          </span>
          <span className="sh-goal-plan-sub">
            {planHasDue
              ? `${planAdherence.dueCompleted}/${planAdherence.dueTotal} görev tamamlandı · ${
                  planOverdue > 0 ? `${planOverdue} geciken` : 'zamanında'
                }`
              : `${planAdherence.total} görev bu hafta planlandı`}
          </span>
        </button>
      )}

      {textGoals.map((txtGoal, idx) => (
        <div key={txtGoal.id || idx} className="sh-goal-text">
          {txtGoal.text}
        </div>
      ))}
    </section>
  );
}
