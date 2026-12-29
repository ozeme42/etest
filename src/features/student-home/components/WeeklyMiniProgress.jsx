import React from 'react';
import { ChevronRight, BarChart3 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Bugün sekmesindeki sade haftalık görev ritmi kartı.
 * Detaylı Haftalık / Aylık / Tümü soru grafiği "Gelişimim" sekmesinde yer alır.
 */
export default function WeeklyMiniProgress({
  weeklyBars = [],
  weeklySolvedQuestions = 0,
  onOpenAnalytics
}) {
  const navigate = useNavigate();

  const totalTasks = weeklyBars.reduce((acc, d) => acc + (d.totalCount || 0), 0);
  const completedTasks = weeklyBars.reduce((acc, d) => acc + (d.completedCount || 0), 0);
  const weeklyPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <section aria-label="Haftalık ilerleme" className="sh-card">
      <div className="sh-card-head">
        <div className="sh-sec-title">
          <span className="sh-sec-ico is-emerald" aria-hidden="true">
            <BarChart3 className="h-4 w-4" />
          </span>
          <div className="sh-sec-text">
            <div className="sh-title-row">
              <h3 className="sh-title">Haftalık ritim</h3>
              {totalTasks > 0 && <span className="sh-chip is-emerald">%{weeklyPct}</span>}
            </div>
            <p className="sh-sub">
              {completedTasks}/{totalTasks} görev · {weeklySolvedQuestions.toLocaleString('tr-TR')} soru
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => (onOpenAnalytics ? onOpenAnalytics() : navigate('/student/gelisim'))}
          className="sh-linkbtn is-emerald"
        >
          <span>Grafik</span>
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div
        className="sh-progress"
        style={{ marginTop: '0.6rem' }}
        role="progressbar"
        aria-valuenow={weeklyPct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label="Haftalık görev ilerlemesi"
      >
        <div
          style={{
            width: `${weeklyPct}%`,
            background: 'linear-gradient(90deg, #10b981, #14b8a6)'
          }}
        />
      </div>

      <div className="sh-week-bars">
        {weeklyBars.map((day) => {
          const barHeight = day.totalCount > 0 ? Math.max(18, day.pct) : 10;
          const isComplete = day.totalCount > 0 && day.pct >= 100;

          let fillClass = '';
          if (isComplete) fillClass = 'is-complete';
          else if (day.isToday) fillClass = 'is-today';
          else if (day.totalCount > 0) fillClass = 'is-active';

          return (
            <div key={day.key} className={`sh-week-day ${day.isToday ? 'is-today' : ''}`}>
              <span className="sh-week-pct">{day.totalCount > 0 ? `%${day.pct}` : '·'}</span>
              <div className="sh-week-track">
                <div
                  className={`sh-week-fill ${fillClass}`}
                  style={{ height: `${barHeight}%` }}
                />
              </div>
              <span className="sh-week-label">{day.short}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}