import React, { useMemo, useState } from 'react';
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
import { Activity, BarChart3, Flame, Maximize2, Target, TrendingUp } from 'lucide-react';
import { buildQuestionActivitySeries } from '../domain/questionActivitySelectors';
import QuestionProgressModal from './QuestionProgressModal';

const RANGE_OPTIONS = [
  { key: 'week', label: 'Haftalık' },
  { key: 'month', label: 'Aylık' },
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
          <span className="text-emerald-600 dark:text-emerald-300">{pt.correct}D</span> ·{' '}
          <span className="text-rose-600 dark:text-rose-300">{pt.wrong}Y</span> · {pt.blank}B
          {pt.accuracyPct !== null ? ` · %${pt.accuracyPct} başarı` : ''}
        </div>
      )}
    </div>
  );
}

function renderTopLabel(props, compact = false) {
  const { x, y, width, value, index } = props;
  if (!value || value <= 0) return null;
  const cx = Number(x) + Number(width) / 2;
  return (
    <text
      key={`lbl-${index}`}
      x={cx}
      y={Number(y) - 5}
      textAnchor="middle"
      fill="var(--color-text)"
      fontSize={compact ? 8 : 10}
      fontWeight={800}
    >
      {value}
    </text>
  );
}

/**
 * Gelişim sekmesi için etkileşimli Çözülen Soru Grafiği kartı.
 * Tıklamadan/üzerine gelmeden Doğru (yeşil), Yanlış (kırmızı), Boş/Diğer (gri) ve % başarıyı gösterir.
 */
export default function QuestionActivityChartCard({
  studentSubmissions = [],
  mockExams = [],
  coachingProfile = null
}) {
  const [range, setRange] = useState('week');
  const [chartType, setChartType] = useState('bar');
  const [detailOpen, setDetailOpen] = useState(false);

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
        const remainder = Math.max(0, (pt.questions || 0) - accounted);
        return {
          ...pt,
          otherCount: remainder,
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

  const showGridBreakdown = range !== 'month' && chartData.length > 0;
  const recentMonthActive = range === 'month' ? dailyRows.slice(0, 8) : [];

  return (
    <>
      <section aria-label="Çözülen soru grafiği" className="sh-card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 text-white shadow-sm">
              <BarChart3 size={18} aria-hidden="true" />
            </span>
            <div>
              <h3 className="m-0 text-sm font-black text-[var(--color-text)] sm:text-base">
                Çözülen Soru Grafiği
              </h3>
              <p className="m-0 text-[11px] font-medium text-[var(--color-text-muted)]">
                {range === 'week'
                  ? 'Bu haftanın günlük Doğru / Yanlış / Başarı dağılımı'
                  : range === 'month'
                    ? 'Son 30 günün Doğru / Yanlış / Başarı dağılımı'
                    : 'Tüm zamanların Doğru / Yanlış / Başarı trendi'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setRange(opt.key)}
                  className={`rounded-lg px-3 py-1 text-xs font-black transition ${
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
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-black transition ${
                  chartType === 'bar'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs'
                    : 'text-[var(--color-text-muted)]'
                }`}
                title="Sütun grafik"
              >
                <BarChart3 size={12} />
                <span className="hidden sm:inline">Sütun</span>
              </button>
              <button
                type="button"
                onClick={() => setChartType('area')}
                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-black transition ${
                  chartType === 'area'
                    ? 'bg-[var(--color-surface)] text-[var(--color-text)] shadow-xs'
                    : 'text-[var(--color-text-muted)]'
                }`}
                title="Trend çizgisi"
              >
                <Activity size={12} />
                <span className="hidden sm:inline">Trend</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setDetailOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[11px] font-black text-[var(--color-text)] transition hover:border-indigo-400 hover:text-indigo-600"
            >
              <Maximize2 size={12} />
              <span className="hidden sm:inline">Detay Tablo</span>
            </button>
          </div>
        </div>

        {/* 4 Summary KPIs */}
        <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl border border-indigo-500/20 bg-indigo-500/[0.06] px-3 py-2.5">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-indigo-700 dark:text-indigo-300">
              <BarChart3 size={11} /> Toplam Soru
            </div>
            <div className="mt-0.5 text-lg font-black text-[var(--color-text)]">
              {stats.totalQuestions.toLocaleString('tr-TR')}
            </div>
            <div className="text-[10px] font-semibold text-[var(--color-text-muted)]">
              {stats.activeDaysCount} aktif gün · {stats.totalTests} test
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2.5">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              <TrendingUp size={11} /> Günlük Ort.
            </div>
            <div className="mt-0.5 text-lg font-black text-[var(--color-text)]">
              {stats.avgPerPeriodDay}
              <span className="ml-0.5 text-xs font-bold text-[var(--color-text-muted)]">/gün</span>
            </div>
            <div className="text-[10px] font-semibold text-[var(--color-text-muted)]">
              Aktif gün ort.: {stats.avgPerActiveDay}
            </div>
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2.5">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-amber-700 dark:text-amber-300">
              <Flame size={11} /> Rekor Gün
            </div>
            <div className="mt-0.5 text-lg font-black text-[var(--color-text)]">
              {stats.bestDay ? stats.bestDay.questions.toLocaleString('tr-TR') : '—'}
            </div>
            <div className="truncate text-[10px] font-semibold text-[var(--color-text-muted)]">
              {stats.bestDay ? stats.bestDay.fullLabel : 'Henüz kayıt yok'}
            </div>
          </div>

          <div className="rounded-2xl border border-violet-500/20 bg-violet-500/[0.06] px-3 py-2.5">
            <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wide text-violet-700 dark:text-violet-300">
              <Target size={11} /> Başarı %
            </div>
            <div className="mt-0.5 text-lg font-black text-[var(--color-text)]">
              {stats.accuracyPct !== null ? `%${stats.accuracyPct}` : '—'}
            </div>
            <div className="text-[10px] font-semibold text-[var(--color-text-muted)]">
              <span className="text-emerald-600 dark:text-emerald-300">{stats.totalCorrect}D</span> ·{' '}
              <span className="text-rose-600 dark:text-rose-300">{stats.totalWrong}Y</span> · {stats.totalBlank}B
            </div>
          </div>
        </div>

        {/* Chart Area + Visible Legend */}
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40 p-3 sm:p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
            <div className="flex flex-wrap items-center gap-3 text-[var(--color-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Doğru ({stats.totalCorrect})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-rose-500" />
                Yanlış ({stats.totalWrong})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-400/70" />
                Boş / Diğer
              </span>
            </div>
            {stats.avgPerBucket > 0 && (
              <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-300">
                <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
                Ort: {stats.avgPerBucket} soru
              </span>
            )}
          </div>

          {chartData.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs font-semibold text-[var(--color-text-muted)]">
              Bu aralıkta henüz çözülen soru kaydı bulunmuyor.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'bar' ? (
                  <BarChart data={chartData} margin={{ top: 20, right: 8, left: -18, bottom: 0 }}>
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
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99,102,241,0.07)' }} />
                    {stats.avgPerBucket > 0 && (
                      <ReferenceLine
                        y={stats.avgPerBucket}
                        stroke="#f59e0b"
                        strokeDasharray="4 4"
                        strokeWidth={1.5}
                      />
                    )}
                    <Bar dataKey="correct" stackId="q" fill="#10b981" maxBarSize={range === 'month' ? 14 : 46} />
                    <Bar dataKey="wrong" stackId="q" fill="#f43f5e" maxBarSize={range === 'month' ? 14 : 46} />
                    <Bar
                      dataKey="otherCount"
                      stackId="q"
                      fill="#94a3b8"
                      fillOpacity={0.65}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={range === 'month' ? 14 : 46}
                    >
                      <LabelList
                        dataKey="topLabel"
                        position="top"
                        content={(p) => renderTopLabel(p, range === 'month')}
                      />
                    </Bar>
                  </BarChart>
                ) : (
                  <AreaChart data={chartData} margin={{ top: 20, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="devTabCorrectGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#10b981" stopOpacity={0.38} />
                        <stop offset="100%" stopColor="#10b981" stopOpacity={0.03} />
                      </linearGradient>
                      <linearGradient id="devTabWrongGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={0.32} />
                        <stop offset="100%" stopColor="#f43f5e" stopOpacity={0.03} />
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
                    <Area
                      type="monotone"
                      dataKey="correct"
                      stackId="t"
                      stroke="#10b981"
                      strokeWidth={2}
                      fill="url(#devTabCorrectGrad)"
                    />
                    <Area
                      type="monotone"
                      dataKey="wrong"
                      stackId="t"
                      stroke="#f43f5e"
                      strokeWidth={2}
                      fill="url(#devTabWrongGrad)"
                    >
                      <LabelList
                        dataKey="topLabel"
                        position="top"
                        content={(p) => renderTopLabel(p, range === 'month')}
                      />
                    </Area>
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          )}

          {/* Always-visible D / Y / % strip right below the chart (zero click needed!) */}
          {showGridBreakdown && (
            <div
              className="mt-3 grid gap-1.5 border-t border-[var(--color-border)] pt-3"
              style={{ gridTemplateColumns: `repeat(${Math.min(chartData.length, 7)}, minmax(0, 1fr))` }}
            >
              {chartData.map((pt) => {
                const hasData = pt.questions > 0;
                const accCls =
                  pt.accuracyPct === null
                    ? 'text-[var(--color-text-muted)]'
                    : pt.accuracyPct >= 85
                      ? 'text-emerald-600 dark:text-emerald-300'
                      : pt.accuracyPct >= 60
                        ? 'text-amber-600 dark:text-amber-300'
                        : 'text-rose-600 dark:text-rose-300';
                return (
                  <div
                    key={pt.key}
                    className={`flex flex-col items-center rounded-xl border px-1.5 py-1.5 text-center ${
                      pt.isToday
                        ? 'border-emerald-500/40 bg-emerald-500/[0.08]'
                        : 'border-[var(--color-border)]/70 bg-[var(--color-surface)]/75'
                    }`}
                  >
                    <span className="text-[10px] font-black text-[var(--color-text)]">{pt.label}</span>
                    {hasData ? (
                      <>
                        <span className="mt-0.5 text-[10px] font-bold leading-tight">
                          <span className="text-emerald-600 dark:text-emerald-300">{pt.correct}D</span>{' '}
                          <span className="text-rose-600 dark:text-rose-300">{pt.wrong}Y</span>
                        </span>
                        <span className={`mt-0.5 text-[10px] font-black ${accCls}`}>
                          {pt.accuracyPct !== null ? `%${pt.accuracyPct}` : `${pt.questions}s`}
                        </span>
                      </>
                    ) : (
                      <span className="mt-1 text-[10px] font-semibold text-[var(--color-text-muted)]">—</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {range === 'month' && recentMonthActive.length > 0 && (
            <div className="mt-3 border-t border-[var(--color-border)] pt-3">
              <div className="mb-1.5 text-[10px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">
                Aktif Günler — Doğru / Yanlış / Başarı
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentMonthActive.map((pt) => {
                  const accCls =
                    pt.accuracyPct === null
                      ? 'text-[var(--color-text-muted)]'
                      : pt.accuracyPct >= 85
                        ? 'text-emerald-600 dark:text-emerald-300'
                        : pt.accuracyPct >= 60
                          ? 'text-amber-600 dark:text-amber-300'
                          : 'text-rose-600 dark:text-rose-300';
                  return (
                    <div
                      key={pt.key}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1 text-[10px] font-bold"
                    >
                      <span className="font-black text-[var(--color-text)]">{pt.label}</span>
                      <span className="text-emerald-600 dark:text-emerald-300">{pt.correct}D</span>
                      <span className="text-rose-600 dark:text-rose-300">{pt.wrong}Y</span>
                      {pt.accuracyPct !== null && <span className={`font-black ${accCls}`}>%{pt.accuracyPct}</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      <QuestionProgressModal
        isOpen={detailOpen}
        onClose={() => setDetailOpen(false)}
        initialRange={range}
        studentSubmissions={studentSubmissions}
        mockExams={mockExams}
        coachingProfile={coachingProfile}
      />
    </>
  );
}
