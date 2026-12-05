import React from 'react';
import { TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine
} from 'recharts';
import { ChartTooltip } from './ResultsBadges';

export function TrendTabPanel({ trendData = [] }) {
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
        <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] flex items-center gap-2">
          <TrendingUp size={18} className="text-indigo-500" /> Zaman İçinde Başarı Değişimi
        </h3>
        <span className="text-xs font-bold text-[var(--color-text-muted)]">
          Son {trendData.length} Test & Deneme
        </span>
      </div>

      {trendData.length > 0 ? (
        <div className="w-full h-64 sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="scoreTrendGradV2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--color-border)"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: 'var(--color-text-muted)', fontSize: 10.5, fontWeight: 700 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: 'var(--color-text-muted)', fontSize: 10.5 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `%${v}`}
              />
              <Tooltip content={<ChartTooltip />} />
              <ReferenceLine
                y={70}
                stroke="#10b981"
                strokeDasharray="3 3"
                label={{ value: 'Hedef %70', fill: '#10b981', fontSize: 10, position: 'right' }}
              />
              <Area
                type="monotone"
                dataKey="Başarı %"
                stroke="#6366f1"
                strokeWidth={3}
                fill="url(#scoreTrendGradV2)"
                dot={{ r: 3.5, fill: '#6366f1' }}
                activeDot={{
                  r: 6,
                  fill: '#4f46e5',
                  stroke: 'var(--color-surface)',
                  strokeWidth: 2
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="py-12 text-center text-sm font-bold text-[var(--color-text-muted)]">
          Trend analizi için yeterli veri yok.
        </div>
      )}
    </div>
  );
}
