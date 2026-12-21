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
import { formatCleanDate } from '../domain/coachingSelectors';
import { CoachingCard, CoachingEmpty, CoachingStat } from './CoachingPrimitives';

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
    <div className="mcf-stack">
      <div className="mcf-section-head">
        <div className="mcf-section-copy">
          <h2>📊 Deneme Sınavı Karnem</h2>
          <p>Net değişim trendini takip et ve fiziksel kitapçık denemelerini buraya ekle.</p>
        </div>
        <button type="button" onClick={onOpenMockModal} className="mcf-btn is-primary">
          <Plus size={15} aria-hidden="true" /> Yeni Deneme Ekle
        </button>
      </div>

      <div className="mcf-stat-grid is-4">
        <CoachingStat label="Toplam Deneme" value={examsSortedDesc.length} icon="📝" tone="indigo" />
        <CoachingStat label="Ortalama Net" value={avgNet} icon="📈" tone="sky" />
        <CoachingStat label="En Yüksek Net" value={maxNet} icon="🏆" tone="emerald" />
        <CoachingStat label="Son Deneme" value={`${latestNet} Net`} icon="🎯" tone="amber" />
      </div>

      {chartData.length > 0 && (
        <CoachingCard emoji="📈" title="Net Gelişim Trendi">
          <div className="mcf-scroll-chips" role="group" aria-label="Grafik dersi">
            {CHART_SUBJECTS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setChartMetric(m)}
                aria-pressed={chartMetric === m}
                className={`mcf-chip is-small ${chartMetric === m ? 'is-active' : ''}`}
              >
                {m === 'totalNet' ? 'Toplam Net' : m}
              </button>
            ))}
          </div>
          <div className="mcf-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.25)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} tickMargin={6} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} width={38} />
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
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#6366f1', stroke: '#ffffff', strokeWidth: 2 }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CoachingCard>
      )}

      <CoachingCard emoji="📋" title="Katıldığım Denemeler">
        {examsSortedDesc.length > 0 ? (
          <div className="mcf-exam-list">
            {examsSortedDesc.map((ex) => {
              const isExpanded = expandedExamId === ex.id;
              return (
                <div key={ex.id} className={`mcf-exam-card ${isExpanded ? 'is-open' : ''}`}>
                  <div className="mcf-exam-head">
                    <button
                      type="button"
                      onClick={() => setExpandedExamId(isExpanded ? null : ex.id)}
                      aria-expanded={isExpanded}
                      className="mcf-exam-toggle"
                    >
                      <div className="mcf-exam-main">
                        <div className="mcf-chip-row">
                          <strong>{ex.title || 'Deneme Sınavı'}</strong>
                          <span className="mcf-badge is-indigo">{ex.examType || 'Deneme'}</span>
                        </div>
                        <div className="mcf-muted-line">
                          {formatCleanDate(ex.examDate || ex.createdAt)} • {ex.totalCorrect || 0}D /{' '}
                          {ex.totalWrong || 0}Y / {ex.totalEmpty || 0}B
                        </div>
                      </div>
                      <div className="mcf-exam-side">
                        <span className="mcf-net-pill">{ex.totalNet ?? 0} Net</span>
                        {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </div>
                    </button>
                    {ex.source === 'manual' && (
                      <button
                        type="button"
                        onClick={() => onDeleteMock(ex.id)}
                        title="Denemeyi sil"
                        aria-label="Denemeyi sil"
                        className="mcf-icon-btn is-xs is-danger mcf-exam-delete"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>

                  {isExpanded && Array.isArray(ex.subjectStats) && ex.subjectStats.length > 0 && (
                    <div className="mcf-exam-body">
                      {ex.subjectStats.map((st, sIdx) => (
                        <div key={`${ex.id}_${sIdx}`} className="mcf-exam-subject-row">
                          <strong>{st.subject}</strong>
                          <div className="mcf-exam-subject-stats">
                            <span className="is-emerald">{st.correct} D</span>
                            <span className="is-rose">{st.wrong} Y</span>
                            <span className="is-slate">{st.empty} B</span>
                            <span className="is-indigo">{st.net} Net</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <CoachingEmpty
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
