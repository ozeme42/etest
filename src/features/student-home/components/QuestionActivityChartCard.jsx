import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
          {pt.correct}D · {pt.wrong}Y · {pt.blank}B
          {pt.accuracyPct !== null ? ` · %${pt.accuracyPct} başarı` : ''}
        </div>
      )}
    </div>
  );
}

/**
 * Gelişim sekmesi için geniş ve etkileşimli Çözülen Soru Grafiği kartı.
 * Haftalık / Aylık / Tümü + Sütun / Trend + Ortalama çizgisi + Rekor gün.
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

  const { stats, points } = series;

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
                  ? 'Bu haftanın günlük soru dağılımı'
                  : range === 'month'
                    ? 'Son 30 günün günlük soru dağılımı'
                    : 'Tüm zamanların soru trendi'}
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
              {stats.totalCorrect}D · {stats.totalWrong}Y · {stats.totalBlank}B
            </div>
          </div>
        </div>

        {/* Chart Area */}
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40 p-3 sm:p-4">
          {stats.avgPerBucket > 0 && (
            <div className="mb-2 flex justify-end text-[11px] font-bold text-amber-600 dark:text-amber-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-amber-500" />
                Ortalama: {stats.avgPerBucket} soru
              </span>
            </div>
          )}

          {points.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-xs font-semibold text-[var(--color-text-muted)]">
              Bu aralıkta henüz çözülen soru kaydı bulunmuyor.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                {chartType === 'bar' ? (
                  <BarChart data={points} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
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
                    <Bar dataKey="questions" radius={[6, 6, 2, 2]} maxBarSize={range === 'month' ? 14 : 42}>
                      {points.map((pt) => (
                        <Cell
                          key={pt.key}
                          fill={
                            pt.isToday
                              ? '#10b981'
                              : pt.questions >= stats.avgPerBucket && pt.questions > 0
                                ? '#6366f1'
                                : pt.questions > 0
                                  ? '#818cf8'
                                  : 'rgba(148,163,184,0.22)'
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                ) : (
                  <AreaChart data={points} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="devTabQGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6366f1" stopOpacity={0.4} />
                        <stop offset="100%" stopColor="#6366f1" stopOpacity={0.03} />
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
                      dataKey="questions"
                      stroke="#6366f1"
                      strokeWidth={2.5}
                      fill="url(#devTabQGrad)"
                      activeDot={{ r: 5, fill: '#10b981', stroke: '#fff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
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