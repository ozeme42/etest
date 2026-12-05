import React from 'react';
import { BarChart3 } from 'lucide-react';

export default function ReadingActivityStrip({ last7Days = [], max7DayPages = 30 }) {
  const weeklyTotal = (last7Days || []).reduce((acc, d) => acc + (d.pages || 0), 0);

  return (
    <section className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/80 p-4 sm:p-5 shadow-sm mb-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-pink-500/15 text-pink-500 flex items-center justify-center">
            <BarChart3 size={15} />
          </div>
          <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
            Son 7 Günlük Sayfa Grafiği
          </span>
        </div>
        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
          Haftalık Toplam: <strong className="text-pink-600 dark:text-pink-400">{weeklyTotal}</strong> Sayfa
        </span>
      </div>

      <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-24 pt-2">
        {(last7Days || []).map((day, idx) => {
          const pages = day.pages || 0;
          const heightPct = Math.max(10, Math.round((pages / Math.max(1, max7DayPages)) * 100));
          return (
            <div key={idx} className="flex flex-col items-center justify-end h-full">
              <span
                className={`text-[11px] font-extrabold mb-1 ${
                  pages > 0
                    ? 'text-pink-600 dark:text-pink-400'
                    : 'text-slate-400 dark:text-slate-600'
                }`}
              >
                {pages > 0 ? pages : ''}
              </span>
              <div
                className={`w-full max-w-[36px] rounded-t-md rounded-b-sm transition-all duration-300 ${
                  day.isToday
                    ? 'bg-gradient-to-b from-pink-500 to-rose-500 ring-1 ring-rose-500/50 shadow-sm shadow-pink-500/30'
                    : pages > 0
                    ? 'bg-pink-500/35 dark:bg-pink-500/45'
                    : 'bg-slate-100 dark:bg-white/5'
                }`}
                style={{ height: `${heightPct}%` }}
                title={`${day.dayName}: ${pages} sayfa`}
              />
              <span
                className={`text-[11px] mt-1.5 ${
                  day.isToday
                    ? 'font-black text-rose-500'
                    : 'font-bold text-slate-500 dark:text-slate-400'
                }`}
              >
                {day.dayName}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
