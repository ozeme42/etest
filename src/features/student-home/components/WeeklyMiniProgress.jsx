import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis
} from 'recharts';
import { BarChart3, ChevronRight, Maximize2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { buildQuestionActivitySeries } from '../domain/questionActivitySelectors';
import QuestionProgressModal from './QuestionProgressModal';

const RANGE_TABS = [
  { key: 'week', label: 'Haftalık' },
  { key: 'month', label: 'Aylık' },
  { key: 'all', label: 'Tümü' }
];

function MiniTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const pt = payload[0].payload;
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[11px] shadow-md">
      <div className="font-black text-[var(--color-text)]">{pt.fullLabel || pt.label}</div>
      <div className="font-extrabold text-indigo-600 dark:text-indigo-300">
        {pt.questions.toLocaleString('tr-TR')} soru
      </div>
      {pt.accuracyPct !== null && (
        <div className="text-[10px] font-semibold text-[var(--color-text-muted)]">
          {pt.correct}D · {pt.wrong}Y · %{pt.accuracyPct}
        </div>
      )}
    </div>
  );
}

/**
 * Haftalık / Aylık / Tümü çözülen soru grafiği + ortalama + görev ritmi kartı.
 */
export default function WeeklyMiniProgress({
  weeklyBars = [],
  weeklySolvedQuestions = 0,
  studentSubmissions = [],
  mockExams = [],
  coachingProfile = null
}) {
  const navigate = useNavigate();
  const [range, setRange] = useState('week');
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
  const totalTasks = weeklyBars.reduce((acc, d) => acc + (d.totalCount || 0), 0);
  const completedTasks = weeklyBars.reduce((acc, d) => acc + (d.completedCount || 0), 0);
  const weeklyTaskPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <>
      <section aria-label="Soru grafiği ve haftalık ilerleme" className="sh-card p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
              <BarChart3 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h3 className="m-0 text-sm font-black text-[var(--color-text)]">Soru Grafiği</h3>
              <p className="m-0 text-[11px] font-medium text-[var(--color-text-muted)]">
                Ort: {stats.avgPerPeriodDay}/gün · {stats.activeDaysCount} aktif gün
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDetailOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-1 text-[10px] font-black text-[var(--color-text)] transition hover:border-indigo-400 hover:text-indigo-600"
          >
            <Maximize2 size={11} />
            Detay
          </button>
        </div>

        {/* Range Switcher: Haftalık / Aylık / Tümü */}
        <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
          {RANGE_TABS.map((tab) => {
            const active = range === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setRange(tab.key)}
                className={`rounded-lg py-1 text-[11px] font-black transition ${
                  active
                    ? 'bg-[var(--color-surface)] text-indigo-600 shadow-xs dark:text-indigo-300'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* 3 Live Mini KPIs */}
        <div className="mb-3 grid grid-cols-3 gap-1.5 text-center">
          <div className="rounded-xl bg-indigo-500/[0.07] px-1.5 py-1.5">
            <div className="text-[9px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">
              Toplam
            </div>
            <div className="text-sm font-black text-indigo-700 dark:text-indigo-300">
              {(range === 'week' && stats.totalQuestions === 0
                ? weeklySolvedQuestions
                : stats.totalQuestions
              ).toLocaleString('tr-TR')}
            </div>
          </div>
          <div className="rounded-xl bg-amber-500/[0.08] px-1.5 py-1.5">
            <div className="text-[9px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">
              Ort./Gün
            </div>
            <div className="text-sm font-black text-amber-700 dark:text-amber-300">
              {stats.avgPerPeriodDay}
            </div>
          </div>
          <div className="rounded-xl bg-emerald-500/[0.08] px-1.5 py-1.5">
            <div className="text-[9px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">
              Başarı
            </div>
            <div className="text-sm font-black text-emerald-700 dark:text-emerald-300">
              {stats.accuracyPct !== null ? `%${stats.accuracyPct}` : '—'}
            </div>
          </div>
        </div>

        {/* Interactive Recharts Bar Chart */}
        {points.length === 0 ? (
          <div className="flex h-32 items-center justify-center rounded-xl border border-dashed border-[var(--color-border)] text-[11px] font-semibold text-[var(--color-text-muted)]">
            Henüz çözülen soru kaydı yok.
          </div>
        ) : (
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={points} margin={{ top: 6, right: 2, left: 2, bottom: 0 }}>
                <XAxis
                  dataKey={range === 'month' ? 'shortLabel' : 'label'}
                  tick={{ fontSize: 9, fill: 'var(--color-text-muted)', fontWeight: 700 }}
                  axisLine={false}
                  tickLine={false}
                  interval={range === 'month' ? 4 : 0}
                />
                <Tooltip content={<MiniTooltip />} cursor={{ fill: 'rgba(99,102,241,0.08)' }} />
                {stats.avgPerBucket > 0 && (
                  <ReferenceLine
                    y={stats.avgPerBucket}
                    stroke="#f59e0b"
                    strokeDasharray="3 3"
                    strokeWidth={1.2}
                  />
                )}
                <Bar
                  dataKey="questions"
                  radius={[5, 5, 2, 2]}
                  maxBarSize={range === 'month' ? 8 : 26}
                  onClick={() => setDetailOpen(true)}
                  className="cursor-pointer"
                >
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
                              : 'rgba(148,163,184,0.2)'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {stats.bestDay && (
          <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-[var(--color-text-muted)]">
            <span className="truncate">
              🔥 Rekor: <strong className="text-[var(--color-text)]">{stats.bestDay.questions} soru</strong> ({stats.bestDay.label})
            </span>
            {stats.avgPerBucket > 0 && (
              <span className="shrink-0 text-amber-600 dark:text-amber-300">--- ort. {stats.avgPerBucket}</span>
            )}
          </div>
        )}

        {/* Compact Task Progress Footer */}
        <div className="mt-3 border-t border-[var(--color-border)] pt-2.5">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
            <span className="text-[var(--color-text-muted)]">
              Haftalık görev: <strong className="text-[var(--color-text)]">{completedTasks}/{totalTasks}</strong> (%{weeklyTaskPct})
            </span>
            <button
              type="button"
              onClick={() => navigate('/my-program')}
              className="inline-flex items-center gap-0.5 text-[11px] font-black text-emerald-600 hover:underline dark:text-emerald-300"
            >
              Program
              <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[var(--color-border)]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
              style={{ width: `${weeklyTaskPct}%` }}
            />
          </div>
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