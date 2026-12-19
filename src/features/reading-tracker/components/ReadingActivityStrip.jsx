import React from 'react';
import { BarChart3 } from 'lucide-react';
import './ReadingActivityStrip.css';

export default function ReadingActivityStrip({ last7Days = [], max7DayPages = 30 }) {
  const weeklyTotal = (last7Days || []).reduce((acc, d) => acc + (d.pages || 0), 0);

  return (
    <section className="sb-activity" aria-label="Son 7 günlük sayfa grafiği">
      <div className="sb-activity-head">
        <div className="sb-activity-title">
          <span className="sb-activity-ico" aria-hidden="true">
            <BarChart3 size={14} />
          </span>
          <span>Son 7 Günlük Sayfa Grafiği</span>
        </div>
        <span className="sb-activity-total">
          Haftalık Toplam: <strong>{weeklyTotal}</strong> Sayfa
        </span>
      </div>

      <div className="sb-activity-chart">
        {(last7Days || []).map((day, idx) => {
          const pages = day.pages || 0;
          const heightPct = Math.max(10, Math.min(100, Math.round((pages / Math.max(1, max7DayPages)) * 100)));
          return (
            <div
              key={idx}
              className={`sb-activity-col${day.isToday ? ' is-today' : ''}`}
              title={`${day.dayName}: ${pages} sayfa`}
            >
              <span className="sb-activity-val">{pages > 0 ? pages : ''}</span>
              <span className="sb-activity-bar-wrap">
                <span
                  className={`sb-activity-bar${pages > 0 ? ' has-value' : ''}`}
                  style={{ height: `${heightPct}%` }}
                />
              </span>
              <span className="sb-activity-day">{day.dayName}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
