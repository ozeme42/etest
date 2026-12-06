import React, { useState } from 'react';
import { BarChart2, ChevronLeft, Zap, X } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend
} from 'recharts';
import { BOOK_REASON_DEFS } from '../domain/bookDetailsSelectors';
import { EmptyState } from '../../../components/v2';

export function BookAnalyticsTabView({
  subjectProgress = [],
  subjectChartData = [],
  selectedChartSubject,
  setSelectedChartSubject,
  selectedChartTopic,
  setSelectedChartTopic,
  currentChartSubjectObj,
  currentChartTopicObj,
  bookChartMetric,
  setBookChartMetric,
  bookMistakeStats,
  onOpenMistakeModal
}) {
  const [reasonFilter, setReasonFilter] = useState('all');

  const {
    reasonDefs = {},
    totalWrongInBook = 0,
    totalClassified = 0,
    unclassifiedCount = 0,
    testsWithMistakesList = []
  } = bookMistakeStats || {};

  const filteredMistakeTests =
    reasonFilter === 'all'
      ? testsWithMistakesList
      : testsWithMistakesList.filter((tItem) =>
          (tItem.wrongQuestions || []).some((wq) => wq.reason === reasonFilter)
        );

  return (
    <div className="flex flex-col gap-5">
      {/* Interactive 3-level Chart */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)] flex items-center gap-2">
              <BarChart2 size={18} className="text-indigo-500" />
              {selectedChartSubject === 'all'
                ? 'Ders Bazlı Başarı Dağılımı'
                : currentChartTopicObj
                ? `${currentChartTopicObj.name} — Testler`
                : `${currentChartSubjectObj?.name || 'Ders'} — Konular`}
            </h3>

            {selectedChartSubject !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  if (selectedChartTopic !== 'all') setSelectedChartTopic('all');
                  else setSelectedChartSubject('all');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 text-xs font-extrabold cursor-pointer"
              >
                <ChevronLeft size={13} /> Geri Dön
              </button>
            )}
          </div>

          <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl self-start">
            <button
              type="button"
              onClick={() => setBookChartMetric('grouped')}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                bookChartMetric === 'grouped'
                  ? 'bg-indigo-600 text-white'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              D / Y / B
            </button>
            <button
              type="button"
              onClick={() => setBookChartMetric('rate')}
              className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                bookChartMetric === 'rate'
                  ? 'bg-indigo-600 text-white'
                  : 'text-[var(--color-text-muted)]'
              }`}
            >
              Başarı %
            </button>
          </div>
        </div>

        {/* Quick subject filter chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedChartSubject('all');
              setSelectedChartTopic('all');
            }}
            className={`px-3 py-1 rounded-lg border text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              selectedChartSubject === 'all'
                ? 'bg-indigo-600 border-indigo-600 text-white'
                : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text-muted)]'
            }`}
          >
            Tüm Bölümler
          </button>
          {subjectProgress.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setSelectedChartSubject(s.id);
                setSelectedChartTopic('all');
              }}
              className={`px-3 py-1 rounded-lg border text-xs font-extrabold whitespace-nowrap cursor-pointer ${
                String(selectedChartSubject) === String(s.id)
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] text-[var(--color-text-muted)]'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>

        {subjectChartData.length === 0 ? (
          <div className="py-10 text-center text-sm font-bold text-[var(--color-text-muted)]">
            Grafik için yeterli test verisi bulunmuyor.
          </div>
        ) : (
          <div className="w-full h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subjectChartData}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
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
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    borderRadius: '0.85rem',
                    color: 'var(--color-text)',
                    fontSize: '12px',
                    fontWeight: 700
                  }}
                />
                <Legend />
                {bookChartMetric === 'grouped' ? (
                  <>
                    <Bar
                      dataKey="Doğru"
                      fill="#10b981"
                      radius={[6, 6, 0, 0]}
                      onClick={(entry) => {
                        if (entry?.type === 'subject') setSelectedChartSubject(entry.id);
                        else if (entry?.type === 'topic') setSelectedChartTopic(entry.id);
                      }}
                    />
                    <Bar dataKey="Yanlış" fill="#ef4444" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="Boş" fill="#94a3b8" radius={[6, 6, 0, 0]} />
                  </>
                ) : (
                  <Bar
                    dataKey="rate"
                    name="Başarı %"
                    fill="#6366f1"
                    radius={[8, 8, 0, 0]}
                    onClick={(entry) => {
                      if (entry?.type === 'subject') setSelectedChartSubject(entry.id);
                      else if (entry?.type === 'topic') setSelectedChartTopic(entry.id);
                    }}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Book Mistake Reasons Summary */}
      <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--color-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center">
              <Zap size={18} />
            </div>
            <div>
              <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)]">
                Kitap İçi Hata Sebepleri Teşhisi
              </h3>
              <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
                Toplam {totalWrongInBook} yanlış · {totalClassified} etiketli · {unclassifiedCount}{' '}
                bekleyen · Kartlara tıklayarak filtreleyebilirsiniz
              </p>
            </div>
          </div>

          {reasonFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setReasonFilter('all')}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-500/12 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 text-xs font-extrabold cursor-pointer"
            >
              <X size={13} /> Filtre: {reasonFilter} (Temizle)
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {BOOK_REASON_DEFS.map((def) => {
            const count = reasonDefs[def.key]?.count || 0;
            const isSelected = reasonFilter === def.key;
            return (
              <button
                key={def.key}
                type="button"
                onClick={() => setReasonFilter((prev) => (prev === def.key ? 'all' : def.key))}
                className={`text-left border rounded-xl p-3 flex flex-col gap-1 cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-indigo-500/12 border-indigo-500 ring-2 ring-indigo-500/20'
                    : 'bg-[var(--color-surface-hover)] border-[var(--color-border)] hover:border-indigo-400/50'
                }`}
              >
                <span className="text-[11px] font-extrabold text-[var(--color-text)] truncate">
                  {def.key}
                </span>
                <span className="text-lg font-black" style={{ color: def.color }}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {filteredMistakeTests.length === 0 ? (
          <EmptyState
            icon="✨"
            title={
              reasonFilter !== 'all'
                ? `"${reasonFilter}" Sebebine Ait Test Yok`
                : 'Bu Kitapta Yanlış Kaydı Bulunmuyor'
            }
            description={
              reasonFilter !== 'all'
                ? 'Filtreyi temizleyerek diğer yanlış kayıtlarını görüntüleyebilirsiniz.'
                : 'Çözdüğünüz testlerde yanlış çıktığında buradan soru bazlı hata nedeni etiketleyebilirsiniz.'
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredMistakeTests.map((tItem) => (
              <div
                key={tItem.testId}
                onClick={() => onOpenMistakeModal(tItem)}
                className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] hover:border-indigo-400/60 rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[var(--color-text)] truncate">
                    {tItem.testName}
                  </div>
                  <div className="text-xs font-semibold text-[var(--color-text-muted)] truncate">
                    {tItem.subjectName}
                    {tItem.topicName ? ` › ${tItem.topicName}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 text-xs font-extrabold">
                  <span className="px-2 py-0.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400">
                    {tItem.wrongCount} Y
                  </span>
                  {tItem.pendingCount > 0 ? (
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      {tItem.pendingCount} Bekleyen
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      Etiketli
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
