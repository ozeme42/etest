import React, { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

/**
 * Clean Recharts performance charts for StudentBooksPage (Kitaplar / Dersler).
 */
export default function BooksChartsView({ bookChartData = [], subjectChartData = [] }) {
  const [viewMode, setViewMode] = useState('books'); // 'books' | 'subjects'
  const [metric, setMetric] = useState('grouped'); // 'grouped' | 'rate'

  const activeData = viewMode === 'books' ? bookChartData : subjectChartData;

  const modeButtons = [
    { id: 'books', label: 'Kitaplara Göre', icon: '📚' },
    { id: 'subjects', label: 'Derslere Göre', icon: '🎯' }
  ];

  const metricButtons = [
    { id: 'grouped', label: 'Doğru / Yanlış / Boş' },
    { id: 'rate', label: 'Başarı % & İlerleme %' }
  ];

  return (
    <div className="sb-chart-wrap">
      <div className="sb-chart-controls">
        <div className="sb-segment" role="group" aria-label="Grafik görünümü">
          {modeButtons.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={viewMode === m.id}
              onClick={() => setViewMode(m.id)}
              className={viewMode === m.id ? 'is-on' : ''}
            >
              <span aria-hidden="true">{m.icon}</span>
              <span>{m.label}</span>
            </button>
          ))}
        </div>

        <div className="sb-segment" role="group" aria-label="Grafik ölçüsü">
          {metricButtons.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={metric === m.id}
              onClick={() => setMetric(m.id)}
              className={metric === m.id ? 'is-on' : ''}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {activeData.length === 0 ? (
        <div className="sb-empty">
          <span className="sb-empty-emoji" aria-hidden="true">📊</span>
          <h3 className="sb-empty-title">
            {viewMode === 'books' ? 'Grafik için henüz yeterli veri yok' : 'Ders bazlı grafik için veri yok'}
          </h3>
          <p className="sb-empty-sub">
            Kitaplarından birkaç test çözdüğünde başarı ve ilerleme grafiklerin burada görünecek.
          </p>
        </div>
      ) : (
        <div className="sb-chart-card">
          <h3 className="sb-chart-title">
            <BarChart3 size={14} aria-hidden="true" />
            <span>
              {viewMode === 'books' ? 'Kitap Bazlı Performans Grafiği' : 'Ders Bazlı Performans Grafiği'}
            </span>
          </h3>
          <div className="sb-chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={activeData} margin={{ top: 8, right: 8, left: -22, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#94a3b8', fontSize: 9, fontWeight: 700 }}
                  tickFormatter={(value) => {
                    const text = String(value ?? '');
                    return text.length > 11 ? `${text.slice(0, 10)}…` : text;
                  }}
                  axisLine={false}
                  tickLine={false}
                  interval={0}
                  angle={-24}
                  textAnchor="end"
                  height={46}
                  tickMargin={5}
                />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 10, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.1)' }}
                  contentStyle={{
                    borderRadius: 14,
                    border: '1px solid rgba(148,163,184,0.22)',
                    background: 'rgba(15, 23, 42, 0.94)',
                    color: '#f8fafc',
                    fontSize: 12,
                    fontWeight: 700,
                    boxShadow: '0 12px 30px -12px rgba(15, 23, 42, 0.5)'
                  }}
                  labelStyle={{ color: '#e2e8f0', fontWeight: 800, marginBottom: 4 }}
                />
                <Legend wrapperStyle={{ fontSize: 11, fontWeight: 700 }} iconType="circle" iconSize={8} />
                {metric === 'grouped' ? (
                  <>
                    <Bar dataKey="Doğru" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={28} />
                    <Bar dataKey="Yanlış" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={28} />
                    <Bar dataKey="Boş" fill="#94a3b8" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  </>
                ) : (
                  <>
                    <Bar dataKey="rate" name="Başarı %" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={28} />
                    <Bar dataKey="progress" name="Tamamlama %" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  </>
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
