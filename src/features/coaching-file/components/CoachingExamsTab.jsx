import React, { useMemo } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import StatCard from '../../../components/v2/StatCard';
import EmptyState from '../../../components/v2/EmptyState';
import { formatCleanDate } from '../domain/coachingSelectors';
import { CoachingCard } from './CoachingPrimitives';

const CHART_SUBJECTS = [
  'totalNet',
  'Türkçe',
  'Matematik',
  'Fen Bilimleri',
  'İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü',
];

export default function CoachingExamsTab({
  mockExams,
  chartMetric,
  setChartMetric,
  expandedExamId,
  setExpandedExamId,
  onOpenMockModal,
  onDeleteMock,
}) {
  const examsSortedAsc = useMemo(
    () =>
      [...(mockExams || [])].sort(
        (a, b) => new Date(a.examDate || a.createdAt || 0) - new Date(b.examDate || b.createdAt || 0)
      ),
    [mockExams]
  );

  const examsSortedDesc = useMemo(() => [...examsSortedAsc].reverse(), [examsSortedAsc]);

  const chartData = useMemo(
    () =>
      examsSortedAsc.map((ex, idx) => {
        let val = Number(ex.totalNet || 0);
        if (chartMetric !== 'totalNet') {
          const found = (ex.subjectStats || []).find(
            (s) => s.subject?.toLowerCase() === chartMetric.toLowerCase()
          );
          val = found ? Number(found.net || 0) : 0;
        }
        return {
          name: ex.title ? ex.title.slice(0, 14) : `Deneme ${idx + 1}`,
          net: val,
          date: formatCleanDate(ex.examDate || ex.createdAt),
        };
      }),
    [examsSortedAsc, chartMetric]
  );

  const avgNet =
    examsSortedDesc.length > 0
      ? (
          examsSortedDesc.reduce((s, e) => s + Number(e.totalNet || 0), 0) / examsSortedDesc.length
        ).toFixed(2)
      : '0';
  const maxNet =
    examsSortedDesc.length > 0
      ? Math.max(...examsSortedDesc.map((e) => Number(e.totalNet || 0))).toFixed(2)
      : '0';
  const latestNet = examsSortedDesc[0]?.totalNet ?? '0';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black text-slate-800 dark:text-slate-100">📊 Deneme Sınavı Karnem</h2>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Net değişim trendini takip et ve fiziksel kitapçık denemelerini buraya ekle.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenMockModal}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-black shadow-md shadow-indigo-500/20 hover:opacity-95 cursor-pointer"
        >
          <Plus size={15} /> Yeni Deneme Sonucu Ekle
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Toplam Deneme" value={examsSortedDesc.length} icon="📝" tone="indigo" />
        <StatCard label="Ortalama Net" value={avgNet} icon="📈" tone="sky" />
        <StatCard label="En Yüksek Net" value={maxNet} icon="🏆" tone="emerald" />
        <StatCard label="Son Deneme" value={`${latestNet} Net`} icon="🎯" tone="amber" />
      </div>

      {chartData.length > 0 && (
        <CoachingCard emoji="📈" title="Net Gelişim Trendi">
          <div className="flex flex-wrap gap-1.5 mb-4">
            {CHART_SUBJECTS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setChartMetric(m)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                  chartMetric === m
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {m === 'totalNet' ? 'Toplam Net' : m}
              </button>
            ))}
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #334155',
                    borderRadius: '0.75rem',
                    color: '#f8fafc',
                    fontSize: '12px',
                    fontWeight: 700,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="net"
                  name="Net"
                  stroke="#6366f1"
                  strokeWidth={3}
                  dot={{ r: 5, fill: '#6366f1', stroke: '#ffffff', strokeWidth: 2 }}
                  activeDot={{ r: 7 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CoachingCard>
      )}

      <CoachingCard emoji="📋" title="Katıldığım Denemeler">
        {examsSortedDesc.length > 0 ? (
          <div className="space-y-3">
            {examsSortedDesc.map((ex) => {
              const isExpanded = expandedExamId === ex.id;
              return (
                <div
                  key={ex.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 overflow-hidden"
                >
                  <div
                    onClick={() => setExpandedExamId(isExpanded ? null : ex.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setExpandedExamId(isExpanded ? null : ex.id);
                      }
                    }}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 cursor-pointer hover:bg-slate-100/60 dark:hover:bg-slate-800 transition-colors"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-black text-sm text-slate-800 dark:text-slate-100">
                          {ex.title || 'Deneme Sınavı'}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[11px] font-extrabold">
                          {ex.examType || 'Deneme'}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                        {formatCleanDate(ex.examDate || ex.createdAt)} • {ex.totalCorrect || 0}D / {ex.totalWrong || 0}Y / {ex.totalEmpty || 0}B
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="px-3 py-1 rounded-xl bg-amber-500 text-white text-xs font-black">
                        {ex.totalNet ?? 0} Net
                      </span>
                      {ex.source === 'manual' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteMock(ex.id);
                          }}
                          title="Denemeyi sil"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                  </div>

                  {isExpanded && Array.isArray(ex.subjectStats) && ex.subjectStats.length > 0 && (
                    <div className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[400px]">
                        <thead>
                          <tr className="text-slate-400 font-black uppercase border-b border-slate-100 dark:border-slate-800">
                            <th className="py-1.5">Ders</th>
                            <th className="py-1.5 text-center">Doğru</th>
                            <th className="py-1.5 text-center">Yanlış</th>
                            <th className="py-1.5 text-center">Boş</th>
                            <th className="py-1.5 text-right">Net</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {ex.subjectStats.map((st, sIdx) => (
                            <tr key={`${ex.id}_${sIdx}`}>
                              <td className="py-2 font-bold text-slate-700 dark:text-slate-200">{st.subject}</td>
                              <td className="py-2 text-center font-black text-emerald-600">{st.correct}</td>
                              <td className="py-2 text-center font-black text-rose-500">{st.wrong}</td>
                              <td className="py-2 text-center font-bold text-slate-400">{st.empty}</td>
                              <td className="py-2 text-right font-black text-indigo-600 dark:text-indigo-400">{st.net}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon="📊"
            title="Henüz deneme kaydın bulunmuyor"
            description="Fiziksel deneme kitapçığının sonuçlarını sağ üstteki butonla ekleyebilirsin."
            actionLabel="İlk Denemeyi Ekle"
            onAction={onOpenMockModal}
          />
        )}
      </CoachingCard>
    </div>
  );
}
