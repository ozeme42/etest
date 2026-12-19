import React from 'react';
import { BarChart3, ChevronDown, ChevronRight } from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid
} from 'recharts';
import { StatCard, EmptyState } from '../../../components/v2';

export function AnalyticsTabPanel({
  overallMistakeStats,
  showClassifiedQuestions,
  setShowClassifiedQuestions
}) {
  const {
    totalWrongAndBlank = 0,
    totalClassified = 0,
    unclassifiedCount = 0,
    topReason = null,
    sortedReasons = [],
    questionsList = [],
    chartData = []
  } = overallMistakeStats || {};

  const activeReasons = chartData.filter((d) => d.count > 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="spg-kpi-grid is-three">
        <StatCard
          label="En Sık Hata Nedeni"
          value={topReason ? topReason.key : 'Henüz Yok'}
          subtext={topReason ? `${topReason.count} soruda tespit edildi` : 'Hata etiketledikçe dolacak'}
          icon="🔬"
          tone="amber"
        />
        <StatCard
          label="Sınıflandırılan Hata"
          value={totalClassified}
          subtext={`Toplam ${totalWrongAndBlank} yanlış/boş`}
          icon="📌"
          tone="indigo"
        />
        <StatCard
          label="Etiketlenmemiş Hata"
          value={unclassifiedCount}
          subtext="Neden eklenmeyi bekleyen"
          icon="🏷️"
          tone="rose"
        />
      </div>

      {totalClassified === 0 ? (
        <EmptyState
          icon={<BarChart3 size={28} className="text-indigo-500" />}
          title="Henüz Hata Sebebi Analizi Verisi Yok"
          description="Sınav incelemelerinde veya görsel hata defterinde yanlışlarınıza neden etiketi ekledikçe burada detaylı teşhis grafikleri oluşacaktır."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm">
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] mb-3">
              Hata Nedenleri Dağılımı
            </h3>
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activeReasons}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={86}
                    paddingAngle={4}
                  >
                    {activeReasons.map((entry, idx) => (
                      <Cell
                        key={idx}
                        fill={entry.color}
                        stroke="var(--color-surface)"
                        strokeWidth={2}
                      />
                    ))}
                  </Pie>
                  <RechartsTooltip
                    contentStyle={{
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 12,
                      boxShadow: '0 14px 28px -16px rgba(15, 23, 42, 0.55)',
                      fontSize: '0.7rem',
                      fontWeight: 700
                    }}
                    labelStyle={{ color: 'var(--color-text)', fontWeight: 900 }}
                    itemStyle={{ color: 'var(--color-text)', fontWeight: 800 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm">
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] mb-3">
              Sıklık Karşılaştırması
            </h3>
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--color-border)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fill: 'var(--color-text-muted)', fontSize: 10, fontWeight: 700 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <RechartsTooltip
                    contentStyle={{
                      background: 'var(--color-surface)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 12,
                      boxShadow: '0 14px 28px -16px rgba(15, 23, 42, 0.55)',
                      fontSize: '0.7rem',
                      fontWeight: 700
                    }}
                    labelStyle={{ color: 'var(--color-text)', fontWeight: 900 }}
                    itemStyle={{ color: 'var(--color-text)', fontWeight: 800 }}
                  />
                  <Bar dataKey="count" name="Hata Sayısı" radius={[8, 8, 0, 0]}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Breakdown list + toggleable detailed question list */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <h4 className="m-0 text-sm font-extrabold text-[var(--color-text)]">
            Teşhis Özeti &amp; Detaylar
          </h4>
          {questionsList.length > 0 && (
            <button
              type="button"
              onClick={() => setShowClassifiedQuestions((v) => !v)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 text-xs font-extrabold cursor-pointer"
            >
              {showClassifiedQuestions ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              Etiketli Soruları {showClassifiedQuestions ? 'Gizle' : `Göster (${questionsList.length})`}
            </button>
          )}
        </div>

        <div className="spg-reason-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {sortedReasons.map((r) => (
            <div
              key={r.key}
              className="flex items-center justify-between p-3 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)]"
            >
              <span className="text-xs font-extrabold text-[var(--color-text)] truncate">
                {r.key}
              </span>
              <span
                className="px-2.5 py-0.5 rounded-full text-xs font-extrabold text-white shrink-0"
                style={{ background: r.color }}
              >
                {r.count}
              </span>
            </div>
          ))}
        </div>

        {showClassifiedQuestions && questionsList.length > 0 && (
          <div className="pt-3 border-t border-[var(--color-border)] grid grid-cols-1 md:grid-cols-2 gap-2">
            {questionsList.map((q) => (
              <div
                key={q.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs"
              >
                <div className="min-w-0">
                  <div className="font-extrabold text-[var(--color-text)] truncate">
                    {q.testTitle} · Soru {q.qNo}
                  </div>
                  <div className="text-[11px] font-bold text-[var(--color-text-muted)]">
                    {q.subject}
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-[var(--color-surface)] border border-[var(--color-border)] text-[11px] font-extrabold shrink-0">
                  {q.reason}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
