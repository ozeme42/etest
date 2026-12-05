import React from 'react';
import { BarChart2, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';

function ExamChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload || {};
  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)] px-3.5 py-2.5 rounded-xl shadow-xl min-w-[165px] text-xs">
      <div className="font-extrabold text-indigo-600 dark:text-indigo-400 mb-0.5">
        {d.fullName || label}
      </div>
      {d.date && <div className="text-[11px] text-[var(--color-text-muted)] mb-1.5">{d.date}</div>}
      {payload.map((p, i) => (
        <div key={i} className="flex justify-between gap-3 mt-0.5">
          <span className="font-bold" style={{ color: p.color }}>
            {p.name}
          </span>
          <span className="font-extrabold">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

export function ExamChartsTabPanel({
  examChartData,
  examSubjectChartData,
  trendData,
  overallStats,
  examChartViewMode,
  setExamChartViewMode,
  examChartMetric,
  setExamChartMetric,
  chartMetric,
  setChartMetric
}) {
  const activeData = examChartViewMode === 'exams' ? examChartData : examSubjectChartData;

  return (
    <div className="flex flex-col gap-5">
      {/* Main Interactive BarChart */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] flex items-center gap-2">
              <BarChart2 size={18} className="text-indigo-500" />
              {examChartViewMode === 'exams'
                ? 'Denemelere Göre Soru & Net Dağılımı'
                : 'Derslere Göre Soru & Net Dağılımı'}
            </h3>

            <div className="flex bg-[var(--color-surface-hover)] p-1 rounded-xl border border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => setExamChartViewMode('exams')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  examChartViewMode === 'exams'
                    ? 'bg-indigo-600 text-white'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                🏆 Denemelere Göre
              </button>
              <button
                type="button"
                onClick={() => setExamChartViewMode('subjects')}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  examChartViewMode === 'subjects'
                    ? 'bg-indigo-600 text-white'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                🎓 Derslere Göre
              </button>
            </div>
          </div>

          <div className="flex bg-[var(--color-surface-hover)] p-1 rounded-xl border border-[var(--color-border)] self-start lg:self-auto flex-wrap gap-1">
            {[
              { id: 'grouped', label: '📊 D / Y / B' },
              { id: 'net', label: '📈 Net Sayıları' },
              { id: 'rate', label: '🎯 Başarı %' }
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setExamChartMetric(m.id)}
                className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  examChartMetric === m.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-[var(--color-text-muted)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="w-full h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={activeData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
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
                tick={{ fill: 'var(--color-text-muted)', fontSize: 10.5 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ExamChartTooltip />} />
              <Legend />
              {examChartMetric === 'grouped' && (
                <>
                  <Bar dataKey="Doğru" fill="#10b981" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Yanlış" fill="#ef4444" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Boş" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                </>
              )}
              {examChartMetric === 'net' && (
                <Bar dataKey="net" name="Net" fill="#6366f1" radius={[8, 8, 0, 0]} />
              )}
              {examChartMetric === 'rate' && (
                <Bar dataKey="rate" name="Başarı %" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Net Trend AreaChart */}
      {trendData.length > 0 && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] flex items-center gap-2">
              <TrendingUp size={18} className="text-emerald-500" /> Deneme Net Gelişim Trendi
            </h3>
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
              {['Toplam Net', ...overallStats.subjects.map((s) => s.name)].map((metric) => (
                <button
                  key={metric}
                  type="button"
                  onClick={() => setChartMetric(metric)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold whitespace-nowrap cursor-pointer ${
                    chartMetric === metric
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {metric}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="examTrendFill" x1="0" y1="0" x2="0" y2="1">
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
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 10.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<ExamChartTooltip />} />
                <Area
                  type="monotone"
                  dataKey="Net"
                  stroke="#6366f1"
                  strokeWidth={3}
                  fill="url(#examTrendFill)"
                  dot={{ r: 3.5, fill: '#6366f1' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
