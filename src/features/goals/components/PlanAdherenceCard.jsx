import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  ListChecks
} from 'lucide-react';
import { MIN_PLAN_ADHERENCE_SAMPLE } from '../../student-progress/domain/developmentReport';

/**
 * Hedefler & Rutinler sayfasındaki haftalık plan uyumu kartı.
 * Gelişim karnesindeki "Plan Uyumu" boyutuyla aynı hesabı kullanır.
 */
export default function PlanAdherenceCard({ planAdherence = null, onOpenPlan }) {
  const plan = planAdherence || {};
  const hasPlan = Boolean(plan.hasPlan);
  const days = Array.isArray(plan.days) ? plan.days : [];
  const hasDue = Number(plan.dueTotal) > 0;
  const scoreSufficient = Boolean(
    hasDue &&
      Number(plan.dueTotal) >= MIN_PLAN_ADHERENCE_SAMPLE &&
      plan.duePct != null
  );
  const score = scoreSufficient ? plan.duePct : null;
  const width = score != null ? Math.max(0, Math.min(100, score)) : 0;
  const statusKey = plan.status?.key || 'none';
  const statusLabel = plan.status?.label || 'Plan yok';
  const overdue = Number(plan.overdue) || 0;

  return (
    <section className={`gp-plan is-${statusKey}`} aria-label="Haftalık plan uyumu">
      <div className="gp-plan-head">
        <div className="gp-plan-title">
          <span className="gp-plan-ico" aria-hidden="true">
            <ListChecks size={16} />
          </span>
          <div>
            <h2>Plan Uyumu</h2>
            <p>Haftalık programındaki görevlerin tamamlanma durumu</p>
          </div>
        </div>
        <span className={`gp-plan-status is-${statusKey}`}>{statusLabel}</span>
      </div>

      {hasPlan ? (
        <>
          <div className="gp-plan-main">
            <div className="gp-plan-score">
              <strong className={hasDue && !scoreSufficient ? 'is-nodata' : undefined}>
                {scoreSufficient ? `%${score}` : hasDue ? 'Yeterli veri yok' : '-'}
              </strong>
              <span>
                {hasDue
                  ? scoreSufficient
                    ? `Zamanı gelen ${plan.dueTotal} görevden ${plan.dueCompleted} tanesi tamamlandı`
                    : `Zamanı gelen ${plan.dueTotal} görevden ${plan.dueCompleted} tanesi tamamlandı · Oran için en az ${MIN_PLAN_ADHERENCE_SAMPLE} görev gerekli`
                  : `Bu hafta ${plan.total} görev planlandı`}
              </span>
            </div>
            <button type="button" onClick={onOpenPlan} className="gp-plan-btn">
              <span>Planı yönet</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>

          {scoreSufficient && (
            <div
              className="gp-plan-bar"
              role="progressbar"
              aria-valuenow={score ?? 0}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Haftalık plan uyumu"
            >
              <span style={{ width: `${width}%` }} />
            </div>
          )}

          <div className="gp-plan-metrics">
            <div className="gp-plan-metric">
              <span className="gp-plan-metric-ico is-indigo" aria-hidden="true">
                <CheckCircle2 size={13} />
              </span>
              <strong>
                {plan.dueCompleted ?? 0}/{plan.dueTotal ?? 0}
              </strong>
              <em>Tamamlanan</em>
            </div>
            <div className="gp-plan-metric">
              <span className="gp-plan-metric-ico is-sky" aria-hidden="true">
                <Clock size={13} />
              </span>
              <strong>{plan.remaining ?? 0}</strong>
              <em>Kalan görev</em>
            </div>
            <div className={`gp-plan-metric ${overdue > 0 ? 'is-warn' : ''}`}>
              <span className="gp-plan-metric-ico is-rose" aria-hidden="true">
                <AlertTriangle size={13} />
              </span>
              <strong>{overdue}</strong>
              <em>Geciken</em>
            </div>
            <div className="gp-plan-metric">
              <span className="gp-plan-metric-ico is-amber" aria-hidden="true">
                <Flame size={13} />
              </span>
              <strong>
                {plan.todayTotal > 0 ? `${plan.todayCompleted}/${plan.todayTotal}` : '—'}
              </strong>
              <em>Bugün</em>
            </div>
          </div>

          {Number(plan.routineTotal) > 0 && (
            <div className="gp-plan-routine">
              <span>
                Bugün rutinler: <b>{plan.todayRoutineCompleted ?? 0}/{plan.todayRoutineTotal ?? 0}</b>
              </span>
              <span>
                Haftalık rutin: <b>{plan.routineCompleted ?? 0}/{plan.routineTotal}</b>
              </span>
            </div>
          )}

          <div className="gp-plan-days" aria-label="Günlük plan dağılımı">
            {days.map((day) => {
              const active = Number(day.total) > 0;
              const pct = day.pct != null ? Math.max(0, Math.min(100, day.pct)) : 0;
              return (
                <div
                  key={day.key || day.label}
                  className={`gp-plan-day is-${day.statusKey || 'empty'}${day.isToday ? ' is-today' : ''}`}
                  title={`${day.dayName || day.label}: ${
                    active ? `${day.completed}/${day.total} görev tamamlandı` : 'görev yok'
                  }`}
                >
                  <span className="gp-plan-day-pct">{active ? `${day.completed}/${day.total}` : '·'}</span>
                  <span className="gp-plan-day-track" aria-hidden="true">
                    <span style={{ height: `${active ? Math.max(10, pct) : 4}%` }} />
                  </span>
                  <span className="gp-plan-day-label">{day.label}</span>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="gp-plan-empty">
          <p>
            Bu hafta için henüz plan görevin yok. Görev ekleyince burada günlük plan uyumun ve
            geciken işlerin görünür.
          </p>
          <button type="button" onClick={onOpenPlan} className="gp-plan-btn">
            <span>Görev ekle</span>
            <ArrowRight size={13} aria-hidden="true" />
          </button>
        </div>
      )}
    </section>
  );
}
