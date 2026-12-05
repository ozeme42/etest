import React, { useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { EmptyState } from '../../../components/v2';

/**
 * Clean Recharts performance charts for StudentBooksPage (Kitaplar / Dersler).
 */
export default function BooksChartsView({ bookChartData = [], subjectChartData = [] }) {
  const [viewMode, setViewMode] = useState('books'); // 'books' | 'subjects'
  const [metric, setMetric] = useState('grouped'); // 'grouped' | 'rate'

  const activeData = viewMode === 'books' ? bookChartData : subjectChartData;

  if (activeData.length === 0) {
    return (
      <EmptyState
        icon="📊"
        title="Grafik için henüz yeterli veri yok"
        description="Kitaplarından birkaç test çözdüğünde başarı ve ilerleme grafiklerin burada görünecek."
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 p-4 shadow-sm backdrop-blur-md">
        <div className="inline-flex rounded-2xl bg-[var(--color-bg)] p-1">
          {[
            { id: 'books', label: '📚 Kitaplara Göre' },
            { id: 'subjects', label: '🎯 Derslere Göre' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                viewMode === m.id
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-2xl bg-[var(--color-bg)] p-1">
          {[
            { id: 'grouped', label: 'Doğru / Yanlış / Boş' },
            { id: 'rate', label: 'Başarı % & İlerleme %' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMetric(m.id)}
              className={`rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                metric === m.id
                  ? 'bg-gradient-to-r from-sky-500 to-indigo-600 text-white shadow-xs'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-5 shadow-sm backdrop-blur-md">
        <h3 className="text-sm font-black text-[var(--color-text)]">
          {viewMode === 'books' ? 'Kitap Bazlı Performans Grafiği' : 'Ders Bazlı Performans Grafiği'}
        </h3>
        <div className="mt-4 h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={activeData} margin={{ top: 10, right: 12, left: -16, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  borderRadius: 14,
                  border: '1px solid rgba(148,163,184,0.2)',
                  background: 'rgba(15, 23, 42, 0.94)',
                  color: '#f8fafc',
                  fontSize: 12,
                  fontWeight: 700
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12, fontWeight: 700 }} />
              {metric === 'grouped' ? (
                <>
                  <Bar dataKey="Doğru" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="Yanlış" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="Boş" fill="#94a3b8" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </>
              ) : (
                <>
                  <Bar dataKey="rate" name="Başarı %" fill="#6366f1" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="progress" name="Tamamlama %" fill="#0ea5e9" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
