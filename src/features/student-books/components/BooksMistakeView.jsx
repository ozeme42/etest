import React, { useState } from 'react';
import { StatCard, EmptyState } from '../../../components/v2';

/**
 * Mistake reason analysis tab view for StudentBooksPage.
 */
export default function BooksMistakeView({ mistakeStats = {} }) {
  const [showList, setShowList] = useState(false);
  const { sortedReasons = [], totalWrongAndBlank = 0, totalClassified = 0, unclassifiedCount = 0, topReason, questionsList = [] } =
    mistakeStats;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard
          label="Toplam Yanlış & Boş"
          value={totalWrongAndBlank}
          subtext="Kitap testlerindeki toplam"
          tone="rose"
        />
        <StatCard
          label="Etiketlenen Hata"
          value={totalClassified}
          subtext={`${unclassifiedCount} etiketlenmemiş soru`}
          tone="indigo"
        />
        <StatCard
          label="En Sık Hata Nedeni"
          value={topReason ? `${topReason.count} Soru` : '—'}
          subtext={topReason ? topReason.key : 'Henüz analiz verisi yok'}
          tone="amber"
        />
      </div>

      {/* 5 Reason Breakdown Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {sortedReasons.map((r) => {
          const pct = totalClassified > 0 ? Math.round((r.count / totalClassified) * 100) : 0;
          return (
            <StatCard
              key={r.key}
              label={r.key}
              value={r.count}
              badge={`%${pct}`}
              tone={r.tone || 'indigo'}
              progressPct={pct}
            />
          );
        })}
      </div>

      {questionsList.length === 0 ? (
        <EmptyState
          icon="🧠"
          title="Henüz sınıflandırılmış hata nedeni yok"
          description="Yanlış Defterim veya test inceleme ekranında yanlışlarının nedenini seçtiğinde analiz burada oluşur."
        />
      ) : (
        <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-5 shadow-sm backdrop-blur-md">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[var(--color-text)]">
              Sınıflandırılan Sorular ({questionsList.length})
            </h3>
            <button
              type="button"
              onClick={() => setShowList((prev) => !prev)}
              className="text-xs font-extrabold text-indigo-600 hover:underline dark:text-indigo-300"
            >
              {showList ? 'Gizle' : 'Listeyi Göster'}
            </button>
          </div>

          {showList && (
            <div className="mt-3.5 space-y-2">
              {questionsList.slice(0, 20).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-extrabold text-[var(--color-text)]">
                      {item.bookTitle} · Soru {item.qNo}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">{item.subject}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-600 dark:text-indigo-300">
                    {item.reason}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
