import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart2,
  Layers,
  Minus,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp
} from 'lucide-react';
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
  Legend,
  ReferenceLine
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

function formatNetDelta(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  if (n === 0) return 'Değişim yok';
  return `${n > 0 ? '+' : ''}${n} net`;
}

const INSIGHT_TONES = {
  amber: {
    card: 'border-amber-500/25 bg-amber-500/10',
    icon: 'bg-amber-500/20 text-amber-700 dark:text-amber-300',
    value: 'text-amber-700 dark:text-amber-300'
  },
  emerald: {
    card: 'border-emerald-500/25 bg-emerald-500/10',
    icon: 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300',
    value: 'text-emerald-700 dark:text-emerald-300'
  },
  rose: {
    card: 'border-rose-500/25 bg-rose-500/10',
    icon: 'bg-rose-500/20 text-rose-700 dark:text-rose-300',
    value: 'text-rose-700 dark:text-rose-300'
  },
  indigo: {
    card: 'border-indigo-500/25 bg-indigo-500/10',
    icon: 'bg-indigo-500/20 text-indigo-700 dark:text-indigo-300',
    value: 'text-indigo-700 dark:text-indigo-300'
  },
  slate: {
    card: 'border-[var(--color-border)] bg-[var(--color-surface-hover)]',
    icon: 'bg-[var(--color-surface)] text-[var(--color-text-muted)]',
    value: 'text-[var(--color-text)]'
  }
};

function InsightCard({ tone = 'slate', icon, label, value, description, children }) {
  const t = INSIGHT_TONES[tone] || INSIGHT_TONES.slate;
  return (
    <div
      className={`min-w-0 rounded-2xl border p-3.5 flex flex-col gap-1.5 ${t.card}`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`grid place-items-center w-7 h-7 rounded-lg shrink-0 ${t.icon}`}
          aria-hidden="true"
        >
          {icon}
        </span>
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] truncate">
          {label}
        </span>
      </div>
      <strong
        className={`text-sm sm:text-[0.95rem] font-black leading-snug break-words ${t.value}`}
      >
        {value}
      </strong>
      {description && (
        <p className="m-0 text-[11px] font-semibold leading-relaxed text-[var(--color-text-muted)] break-words">
          {description}
        </p>
      )}
      {children}
    </div>
  );
}

export function ExamChartsTabPanel({
  examChartData,
  examSubjectChartData,
  trendData,
  targetNet = null,
  examInsights = null,
  overallStats,
  examChartViewMode,
  setExamChartViewMode,
  examChartMetric,
  setExamChartMetric,
  chartMetric,
  setChartMetric,
  onSetTarget
}) {
  const activeData = examChartViewMode === 'exams' ? examChartData : examSubjectChartData;
  const insights = examInsights;
  const hasInsights = Boolean(insights?.hasData);
  const safeTargetNet = insights?.targetNet ?? targetNet ?? null;
  const showTargetLine = safeTargetNet != null && chartMetric === 'Toplam Net';
  const subjects = insights?.subjects || [];

  const targetTone = !safeTargetNet
    ? 'slate'
    : !hasInsights
      ? 'amber'
      : insights.targetReached
        ? 'emerald'
        : 'amber';

  const trendTone =
    !hasInsights || insights.trendDirection === 'flat'
      ? 'slate'
      : insights.trendDirection === 'up'
        ? 'emerald'
        : 'rose';

  const latestLoss = insights?.latestSubjectLoss;
  const latestLossClean = latestLoss && latestLoss.lost === 0;

  return (
    <div className="flex flex-col gap-5">
      {/* ---------- Akıllı İçgörüler ---------- */}
      {(hasInsights || !safeTargetNet) && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] flex items-center gap-2">
                <Sparkles size={17} className="text-violet-500 shrink-0" />
                Akıllı Deneme Analizi
              </h3>
              {hasInsights && insights.latestExam && (
                <p className="m-0 mt-1 text-[11px] font-semibold text-[var(--color-text-muted)] break-words">
                  Son deneme: {insights.latestExam.title || 'Deneme'}
                  {insights.latestExam.date ? ` · ${insights.latestExam.date}` : ''}
                </p>
              )}
            </div>
            {safeTargetNet != null && hasInsights && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-extrabold shrink-0 ${
                  insights.targetReached
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                }`}
              >
                <Target size={12} />
                Hedef {safeTargetNet} net
              </span>
            )}
          </div>

          {hasInsights ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {safeTargetNet != null && (
                <InsightCard
                  tone={targetTone}
                  icon={<Target size={15} />}
                  label="Hedef Net"
                  value={
                    insights.targetGap >= 0
                      ? `Hedefi ${Math.abs(insights.targetGap)} net aştın`
                      : `Hedefe ${Math.abs(insights.targetGap)} net kaldı`
                  }
                  description={`Son deneme ${insights.latestNet} net · Hedef ${safeTargetNet} net`}
                >
                  <div
                    className="w-full h-1.5 rounded-full bg-[var(--color-surface)]/70 border border-[var(--color-border)] overflow-hidden mt-0.5"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={insights.targetProgressPct ?? 0}
                    aria-label="Hedef nete ulaşma oranı"
                  >
                    <span
                      className={`block h-full rounded-full ${
                        insights.targetReached ? 'bg-emerald-500' : 'bg-amber-500'
                      }`}
                      style={{ width: `${insights.targetProgressPct ?? 0}%` }}
                    />
                  </div>
                </InsightCard>
              )}

              {!safeTargetNet && (
                <InsightCard
                  tone="slate"
                  icon={<Target size={15} />}
                  label="Hedef Net"
                  value="Henüz hedef net belirlenmedi"
                  description="Hedefini belirleyince trend grafiğinde hedef çizgisi ve hedefe kalan net burada görünür."
                >
                  {onSetTarget && (
                    <button
                      type="button"
                      onClick={onSetTarget}
                      className="self-start inline-flex items-center gap-1.5 mt-1 px-2.5 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-indigo-600 dark:text-indigo-300 text-[11px] font-extrabold cursor-pointer"
                    >
                      Hedef belirle <ArrowRight size={12} />
                    </button>
                  )}
                </InsightCard>
              )}

              <InsightCard
                tone={trendTone}
                icon={
                  insights.trendDirection === 'down' ? (
                    <TrendingDown size={15} />
                  ) : insights.trendDirection === 'up' ? (
                    <TrendingUp size={15} />
                  ) : (
                    <Minus size={15} />
                  )
                }
                label="Net Değişimi"
                value={
                  insights.trendDelta == null
                    ? 'İlk deneme'
                    : formatNetDelta(insights.trendDelta)
                }
                description={
                  insights.trendDelta == null
                    ? 'Karşılaştırma için en az 2 tamamlanmış deneme gerekir.'
                    : `Önceki deneme ${insights.prevNet} → Son deneme ${insights.latestNet}${
                        insights.recentCount >= 2 && insights.recentDelta != null
                          ? ` · Son ${insights.recentCount} deneme ${formatNetDelta(insights.recentDelta)}`
                          : ''
                      }`
                }
              />

              {insights.weakestSubject && (
                <InsightCard
                  tone="rose"
                  icon={<AlertTriangle size={15} />}
                  label="En Zorlayan Ders"
                  value={insights.weakestSubject.name}
                  description={`%${insights.weakestSubject.accuracy} başarı · deneme başına ort. ${insights.weakestSubject.avgWrong} yanlış, ${insights.weakestSubject.avgBlank} boş`}
                />
              )}

              {latestLoss && (
                <InsightCard
                  tone={latestLossClean ? 'emerald' : 'amber'}
                  icon={<Sparkles size={15} />}
                  label="Son Deneme Odağı"
                  value={latestLossClean ? 'Kayıp yok' : latestLoss.name}
                  description={
                    latestLossClean
                      ? 'Son denemede yanlışın veya boşun yok, harika!'
                      : `${latestLoss.y} yanlış · ${latestLoss.b} boş · %${latestLoss.accuracy} başarı`
                  }
                />
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <InsightCard
                tone="slate"
                icon={<Target size={15} />}
                label="Hedef Net"
                value={
                  safeTargetNet != null ? `Hedef ${safeTargetNet} net` : 'Henüz hedef net belirlenmedi'
                }
                description="Tamamlanmış deneme kaydı girdikçe hedefe kalan net, net trendi ve ders bazlı kayıplar burada özetlenir."
              >
                {!safeTargetNet && onSetTarget && (
                  <button
                    type="button"
                    onClick={onSetTarget}
                    className="self-start inline-flex items-center gap-1.5 mt-1 px-2.5 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/25 text-indigo-600 dark:text-indigo-300 text-[11px] font-extrabold cursor-pointer"
                  >
                    Hedef belirle <ArrowRight size={12} />
                  </button>
                )}
              </InsightCard>
            </div>
          )}
        </div>
      )}

      {/* ---------- Main Interactive BarChart ---------- */}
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

      {/* ---------- Net Trend AreaChart ---------- */}
      {trendData.length > 0 && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] flex items-center gap-2">
                <TrendingUp size={18} className="text-emerald-500 shrink-0" /> Deneme Net Gelişim
                Trendi
              </h3>
              {safeTargetNet != null && (
                <p className="m-0 mt-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
                  {chartMetric === 'Toplam Net'
                    ? `Kesikli çizgi: Hedef ${safeTargetNet} net`
                    : 'Hedef çizgisi yalnızca "Toplam Net" görünümünde gösterilir.'}
                </p>
              )}
            </div>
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
                {showTargetLine && (
                  <ReferenceLine
                    y={safeTargetNet}
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    ifOverflow="extendDomain"
                    label={{
                      value: `Hedef ${safeTargetNet}`,
                      position: 'insideTopRight',
                      fill: '#d97706',
                      fontSize: 10,
                      fontWeight: 800
                    }}
                  />
                )}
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

          {hasInsights && safeTargetNet != null && (
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-[11px] font-extrabold ${
                insights.targetReached
                  ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Target size={13} />
                {insights.targetReached
                  ? `Son deneme hedefini ${Math.abs(insights.targetGap)} net aştı.`
                  : `Son deneme hedefin ${Math.abs(insights.targetGap)} net altında.`}
              </span>
              <span className="text-[var(--color-text-muted)]">
                Hedefe ulaşma: %{insights.targetProgressPct ?? 0}
              </span>
            </div>
          )}
        </div>
      )}

      {/* ---------- Ders Bazlı Net & Kayıp Oranı ---------- */}
      {subjects.length > 0 && (
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-3.5">
          <div className="min-w-0">
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] flex items-center gap-2">
              <Layers size={18} className="text-sky-500 shrink-0" /> Ders Bazlı Net &amp; Kayıp
              Oranı
            </h3>
            <p className="m-0 mt-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
              Tüm denemelerin ders bazlı ortalama neti ile doğru / yanlış / boş dağılımı
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {subjects.map((sub) => (
              <div
                key={sub.name}
                className="min-w-0 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-3 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2 min-w-0">
                  <span className="text-xs font-extrabold text-[var(--color-text)] truncate">
                    {sub.name}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-1.5 py-0.5 rounded-md bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-[10px] font-extrabold">
                      {sub.avgNet} net ort.
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-extrabold">
                      %{sub.accuracy}
                    </span>
                  </div>
                </div>

                <div
                  className="w-full h-2 rounded-full overflow-hidden flex bg-[var(--color-surface)] border border-[var(--color-border)]"
                  role="img"
                  aria-label={`${sub.name}: %${sub.accuracy} doğru, %${sub.wrongPct} yanlış, %${sub.blankPct} boş`}
                >
                  <span
                    className="h-full bg-emerald-500"
                    style={{ width: `${sub.accuracy}%` }}
                  />
                  <span className="h-full bg-rose-500" style={{ width: `${sub.wrongPct}%` }} />
                  <span
                    className="h-full bg-slate-400/80"
                    style={{ width: `${sub.blankPct}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-bold text-[var(--color-text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    Doğru %{sub.accuracy}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" aria-hidden="true" />
                    Yanlış %{sub.wrongPct}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400" aria-hidden="true" />
                    Boş %{sub.blankPct}
                  </span>
                  <span className="ml-auto whitespace-nowrap">
                    Ort. {sub.avgWrong} Y · {sub.avgBlank} B
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
