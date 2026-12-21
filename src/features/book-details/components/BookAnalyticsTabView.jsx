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

  const chartTitle =
    selectedChartSubject === 'all'
      ? 'Ders Bazlı Başarı Dağılımı'
      : currentChartTopicObj
      ? `${currentChartTopicObj.name} — Testler`
      : `${currentChartSubjectObj?.name || 'Ders'} — Konular`;

  return (
    <div className="sbd-analytics">
      {/* ── Etkileşimli 3 seviyeli grafik ── */}
      <section className="sbd-card">
        <div className="sbd-chart-head">
          <div className="sbd-chart-heading">
            <h3 className="sbd-card-title">
              <span className="sbd-card-ico is-indigo" aria-hidden="true">
                <BarChart2 size={15} />
              </span>
              <span>{chartTitle}</span>
            </h3>

            {selectedChartSubject !== 'all' && (
              <button
                type="button"
                onClick={() => {
                  if (selectedChartTopic !== 'all') setSelectedChartTopic('all');
                  else setSelectedChartSubject('all');
                }}
                className="sbd-chipbtn is-indigo"
              >
                <ChevronLeft size={13} aria-hidden="true" /> Geri Dön
              </button>
            )}
          </div>

          <div className="sbd-segment" role="tablist" aria-label="Grafik ölçüsü">
            <button
              type="button"
              role="tab"
              aria-selected={bookChartMetric === 'grouped'}
              onClick={() => setBookChartMetric('grouped')}
              className={bookChartMetric === 'grouped' ? 'is-on' : ''}
            >
              D / Y / B
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={bookChartMetric === 'rate'}
              onClick={() => setBookChartMetric('rate')}
              className={bookChartMetric === 'rate' ? 'is-on' : ''}
            >
              Başarı %
            </button>
          </div>
        </div>

        {/* Ders / bölüm filtre çipleri */}
        <div className="sbd-subjects" role="group" aria-label="Bölüm filtresi">
          <button
            type="button"
            onClick={() => {
              setSelectedChartSubject('all');
              setSelectedChartTopic('all');
            }}
            className={`sbd-subject-chip${selectedChartSubject === 'all' ? ' is-on' : ''}`}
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
              className={`sbd-subject-chip${String(selectedChartSubject) === String(s.id) ? ' is-on' : ''}`}
            >
              {s.name}
            </button>
          ))}
        </div>

        {subjectChartData.length === 0 ? (
          <div className="sbd-chart-empty">Grafik için yeterli test verisi bulunmuyor.</div>
        ) : (
          <div className="sbd-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={subjectChartData}
                margin={{ top: 10, right: 8, left: -22, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border)"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 10, fontWeight: 700 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: 'var(--color-text-muted)', fontSize: 10 }}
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
                <Legend wrapperStyle={{ fontSize: '11px', fontWeight: 700 }} />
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
      </section>

      {/* ── Kitap içi hata sebepleri teşhisi ── */}
      <section className="sbd-card">
        <div className="sbd-card-head">
          <div className="sbd-card-heading">
            <span className="sbd-card-ico is-amber" aria-hidden="true">
              <Zap size={15} />
            </span>
            <div className="sbd-card-titles">
              <h3>Kitap İçi Hata Sebepleri Teşhisi</h3>
              <p>
                Toplam {totalWrongInBook} yanlış · {totalClassified} etiketli · {unclassifiedCount}{' '}
                bekleyen
              </p>
            </div>
          </div>

          {reasonFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setReasonFilter('all')}
              className="sbd-chipbtn is-indigo is-clear"
              title={`Filtre: ${reasonFilter} — Temizle`}
            >
              <X size={12} aria-hidden="true" />
              <span className="sbd-chipbtn-txt">Filtre: {reasonFilter} · Temizle</span>
            </button>
          )}
        </div>

        <p className="sbd-card-hint">Kartlara dokunarak filtreleyebilirsiniz.</p>

        <div className="sbd-reasons">
          {BOOK_REASON_DEFS.map((def) => {
            const count = reasonDefs[def.key]?.count || 0;
            const isSelected = reasonFilter === def.key;
            return (
              <button
                key={def.key}
                type="button"
                onClick={() => setReasonFilter((prev) => (prev === def.key ? 'all' : def.key))}
                className={`sbd-reason${isSelected ? ' is-on' : ''}`}
                style={{ '--sbd-reason-color': def.color }}
                aria-pressed={isSelected}
                title={def.label || def.key}
              >
                <span className="sbd-reason-name">{def.label || def.key}</span>
                <span className="sbd-reason-val">{count}</span>
              </button>
            );
          })}
        </div>

        {filteredMistakeTests.length === 0 ? (
          <div className="sbd-empty">
            <div className="sbd-empty-emoji" aria-hidden="true">✨</div>
            <h3 className="sbd-empty-title">
              {reasonFilter !== 'all'
                ? `"${reasonFilter}" Sebebine Ait Test Yok`
                : 'Bu Kitapta Yanlış Kaydı Bulunmuyor'}
            </h3>
            <p className="sbd-empty-sub">
              {reasonFilter !== 'all'
                ? 'Filtreyi temizleyerek diğer yanlış kayıtlarını görüntüleyebilirsiniz.'
                : 'Çözdüğünüz testlerde yanlış çıktığında buradan soru bazlı hata nedeni etiketleyebilirsiniz.'}
            </p>
          </div>
        ) : (
          <div className="sbd-mlist">
            {filteredMistakeTests.map((tItem) => (
              <button
                key={tItem.testId}
                type="button"
                onClick={() => onOpenMistakeModal(tItem)}
                className="sbd-mtest"
              >
                <span className="sbd-mtest-copy">
                  <span className="sbd-mtest-name">{tItem.testName}</span>
                  <span className="sbd-mtest-sub">
                    {tItem.subjectName}
                    {tItem.topicName ? ` › ${tItem.topicName}` : ''}
                  </span>
                </span>
                <span className="sbd-mtest-tags">
                  <span className="sbd-tag is-rose">{tItem.wrongCount} Y</span>
                  {tItem.pendingCount > 0 ? (
                    <span className="sbd-tag is-amber">{tItem.pendingCount} Bekleyen</span>
                  ) : (
                    <span className="sbd-tag is-emerald">Etiketli</span>
                  )}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
