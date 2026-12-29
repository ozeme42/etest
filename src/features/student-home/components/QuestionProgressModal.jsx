import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { Activity, BarChart3, Flame, Target, TrendingUp } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import { buildQuestionActivitySeries } from '../domain/questionActivitySelectors';

const RANGE_OPTIONS = [
  { key: 'week', label: 'Haftalık' },
  { key: 'month', label: 'Aylık (30 Gün)' },
  { key: 'all', label: 'Tümü' }
];

function ChartTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs shadow-lg">
      <div className="font-black text-[var(--color-text)]">{pt.fullLabel || pt.label}</div>
      <div className="mt-1 font-extrabold text-indigo-600 dark:text-indigo-300">
        {pt.questions.toLocaleString('tr-TR')} soru
        {pt.testsCount > 0 ? ` · ${pt.testsCount} test` : ''}
      </div>
      {(pt.correct > 0 || pt.wrong > 0 || pt.blank > 0) && (
        <div className="mt-0.5 text-[11px] font-semibold text-[var(--color-text-muted)]">
          {pt.correct}D · {pt.wrong}Y · {pt.blank}B
          {pt.accuracyPct !== null ? ` · %${pt.accuracyPct} başarı` : ''}
        </div>
      )}
    </div>
  );
}

export default function QuestionProgressModal({
  isOpen,
  onClose,
  initialRange = 'week',
  studentSubmissions = [],
  mockExams = [],
  coachingProfile = null
}) {
  const [range, setRange] = useState(initialRange);
  const [chartType, setChartType] = useState('bar');

  useEffect(() => {
    if (isOpen) setRange(initialRange);
  }, [isOpen, initialRange]);

  const series = useMemo(
    () =>
      buildQuestionActivitySeries({
        studentSubmissions,
        mockExams,
        coachingProfile,
        range
      }),
    [studentSubmissions, mockExams, coachingProfile, range]
  );

  const { stats, points, dailyRows } = series;
  const chartData = useMemo(
    () =>
      points.map((pt) => {
        const accounted = (pt.correct || 0) + (pt.wrong || 0);
        return {
          ...pt,
          otherCount: Math.max(0, (pt.questions || 0) - accounted),
          topLabel:
            pt.questions > 0
              ? range === 'month'
                ? String(pt.questions)
                : pt.accuracyPct !== null
                  ? `${pt.questions} (%${pt.accuracyPct})`
                  : String(pt.questions)
              : ''
        };
      }),
    [points, range]
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Çözülen Soru Analizi"
      subtitle="Haftalık, aylık ve tüm zamanların günlük soru grafiği ve ortalamaları"
      icon={BarChart3}
      iconGradient="from-indigo-500 to-emerald-500"
      maxWidth="max-w-3xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-700"
        >
          Kapat
        </button>
      }
    >
      <div className="space-y-4">
        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setRange(opt.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-black transition ${
                  range === opt.key
                    ? 'bg-[var(--color-surface)] text-indigo-600 shadow-xs dark:text-indigo-300'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
            <button
              type="button"
              onClick={() => setChartType('bar')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                chartType === 'bar'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              <BarChart3 size={12} /> Sütun
            </button>
            <button
              type="button"
              onClick={() => setChartType('area')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-black transition ${
                chartType === 'area'
                  ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              <Activity size={12} /> Trend
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.06] p-3">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
              <BarChart3 size={12} /> Toplam Soru
            </div>
            <div className="mt-1 text-xl font-black text-[var(--color-text)]">
              {stats.totalQuestions.toLocaleString('tr-TR')}
            </div>
            <div className="text-[10px] font-semibold text-[var(--color-text-muted)]">
              {stats.activeDaysCount} aktif gün · {stats.totalTests} test
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              <TrendingUp size={12} /> Günlük Ort.
            </div>
            <div className="mt-1 text-xl font-black text-[var(--color-text)]">
              {stats.avgPerPeriodDay}
              <span className="ml-0.5 text-xs font-bold text-[var(--color-text-muted)]">/gün</span>
            </div>
            <div className="text-[10px] font-semibold text-[var(--color-text-muted)]">
              Aktif gün ort.: {stats.avgPerActiveDay}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] p-3">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-amber-700 dark:text-amber-300">
              <Flame size={12} /> Rekor Gün
            </div>
            <div className="mt-1 text-xl font-black text-[var(--color-text)]">
              {stats.bestDay ? stats.bestDay.questions.toLocaleString('tr-TR') : '—'}
            </div>
            <div className="truncate text-[10px] font-semibold text-[var(--color-text-muted)]">
              {stats.bestDay ? stats.bestDay.fullLabel : 'Henüz kayıt yok'}
            </div>
          </div>

          <div className="rounded-2xl border border-violet-500/25 bg-violet-500/[0.06] p-3">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-violet-700 dark:text-violet-300">
              <Target size={12} /> Başarı %
            </div>
            <div className="mt-1 text-xl font-black text-[var(--color-text)]">
              {stats.accuracyPct !== null ? `%${stats.accuracyPct}` : '—'}
            </div>
            <div className="text-[10px] font-semibold text-[var(--color-text-muted)]">
              {stats.totalCorrect}D · {stats.totalWrong}Y · {stats.totalBlank}B
            </div>
          </div>
        </div>

        {/* Main Chart */}
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/45 p-3 sm:p-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-[var(--color-text-muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />Doğru ({stats.totalCorrect})</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-rose-500" />Yanlış ({stats.totalWrong})</span>
              <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-slate-400/70" />Boş / Diğer</span>
            </div>
            {stats.avgPerBucket > 0 && (
              <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-300">
                <span className="inline-block h-0.5 w-3 border-t-2 border-dashed border-amber-500" />
                Ort: {stats.avgPerBucket} soru
              </span>
            )}
          </div>

          {points.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs font-semibold text-[var(--color-text-muted)]">
              Bu aralıkta henüz çözülen soru kaydı bulunmuyor.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'bar' ? (
                  <BarChart data={chartData} margin={{ top: 20, right: 8, left: -16, bottom: 2 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.22)" />
                    <XAxis
                      dataKey={range === 'month' ? 'shortLabel' : 'label'}
                      tick={{ fontSize: 10, fill: 'var(--color-text-muted)', fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                      interval={range === 'month' ? 2 : 0}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: 'var(--color-text-muted)', fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
                    {stats.avgPerBucket > 0 && (
                      <ReferenceLine
                        y={stats.avgPerBucket}
                        stroke="#f59e0b"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                      />
                    )}
                    <Bar dataKey="correct" stackId="q" fill="#10b981" maxBarSize={range === 'month' ? 14 : 42} />
                    <Bar dataKey="wrong" stackId="q" fill="#f43f5e" maxBarSize={range === 'month' ? 14 : 42} />
                    <Bar dataKey="otherCount" stackId="q" fill="#94a3b8" fillOpacity={0.65} radius={[6, 6, 0, 0]} maxBarSize={range === 'month' ? 14 : 42}>
                      <LabelList dataKey="topLabel" position="top" style={{ fill: 'var(--color-text)', fontSize: range === 'month' ? 8 : 10, fontWeight: 800 }} />
                    </Bar>
                  </BarChart>
                ) : (
                  <AreaChart data={chartData} margin={{ top: 20, right: 8, left: -16, bottom: 2 }}>
                    <defs>
                      <linearGradient id="qProgGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.42} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(148,163,184,0.22)" />
                    <XAxis
                      dataKey={range === 'month' ? 'shortLabel' : 'label'}
                      tick={{ fontSize: 10, fill: 'var(--color-text-muted)', fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                      interval={range === 'month' ? 2 : 0}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: 'var(--color-text-muted)', fontWeight: 700 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    {stats.avgPerBucket > 0 && (
                      <ReferenceLine
                        y={stats.avgPerBucket}
                        stroke="#f59e0b"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                      />
                    )}
                    <Area type="monotone" dataKey="correct" stackId="t" stroke="#10b981" strokeWidth={2} fill="#10b981" fillOpacity={0.28} />
                    <Area type="monotone" dataKey="wrong" stackId="t" stroke="#f43f5e" strokeWidth={2} fill="#f43f5e" fillOpacity={0.26}>
                      <LabelList dataKey="topLabel" position="top" style={{ fill: 'var(--color-text)', fontSize: range === 'month' ? 8 : 10, fontWeight: 800 }} />
                    </Area>
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Active Days Breakdown Table */}
        {dailyRows.length > 0 && (
          <div>
            <h4 className="m-0 mb-2 text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
              Günlük Kayıtlar (Son {Math.min(dailyRows.length, 15)} Aktif Gün)
            </h4>
            <div className="max-h-56 overflow-y-auto rounded-2xl border border-[var(--color-border)]">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="sticky top-0 bg-[var(--color-bg)] text-[10px] font-black uppercase text-[var(--color-text-muted)]">
                  <tr>
                    <th className="px-3 py-2">Tarih</th>
                    <th className="px-3 py-2">Soru</th>
                    <th className="px-3 py-2">D / Y / B</th>
                    <th className="px-3 py-2 text-right">Başarı</th>
                  </tr>
                </thead>
                <tbody>
                  {dailyRows.slice(0, 15).map((r) => (
                    <tr key={r.key} className="border-t border-[var(--color-border)]/70">
                      <td className="px-3 py-2 font-bold text-[var(--color-text)]">
                        {r.fullLabel}
                        {r.isToday && (
                          <span className="ml-1.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-black text-emerald-700 dark:text-emerald-300">
                            Bugün
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 font-black text-indigo-600 dark:text-indigo-300">
                        {r.questions}
                      </td>
                      <td className="px-3 py-2 text-[11px] font-semibold text-[var(--color-text-muted)]">
                        {r.correct}D · {r.wrong}Y · {r.blank}B
                      </td>
                      <td className="px-3 py-2 text-right">
                        {r.accuracyPct !== null ? (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                              r.accuracyPct >= 85
                                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : r.accuracyPct >= 60
                                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            }`}
                          >
                            %{r.accuracyPct}
                          </span>
                        ) : (
                          <span className="text-[11px] text-[var(--color-text-muted)]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}