import React from 'react';
import { Zap, ChevronDown, ChevronRight } from 'lucide-react';
import { EmptyState } from '../../../components/v2';

export function ExamMistakesTabPanel({
  examMistakeStats,
  showClassifiedQuestions,
  setShowClassifiedQuestions
}) {
  const {
    reasonDefs = {},
    totalWrongAndBlank = 0,
    totalClassified = 0,
    unclassifiedCount = 0,
    questionsList = []
  } = examMistakeStats || {};

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <Zap size={18} />
          </div>
          <div>
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)]">
              Deneme Hata &amp; Yanlış Sebepleri Analizi
            </h3>
            <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
              Denemelerde işaretlediğiniz yanlış ve boş soruların teşhis özeti
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-extrabold flex-wrap">
          <span className="px-2.5 py-1 rounded-lg bg-[var(--color-surface-hover)] border border-[var(--color-border)]">
            Toplam Y+B: {totalWrongAndBlank}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            Sınıflandırılan: {totalClassified}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
            Bekleyen: {unclassifiedCount}
          </span>
        </div>
      </div>

      {totalClassified > 0 && (
        <div className="w-full h-3 rounded-full bg-[var(--color-surface-hover)] border border-[var(--color-border)] overflow-hidden flex">
          {Object.values(reasonDefs).map((r) => {
            if (r.count <= 0) return null;
            const pct = (r.count / totalClassified) * 100;
            return (
              <div
                key={r.key}
                style={{ width: `${pct}%`, background: r.color }}
                title={`${r.key}: ${r.count} soru (%${Math.round(pct)})`}
              />
            );
          })}
        </div>
      )}

      <div className="spg-reason-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {Object.values(reasonDefs).map((r) => {
          const pct = totalClassified > 0 ? Math.round((r.count / totalClassified) * 100) : 0;
          return (
            <div
              key={r.key}
              className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-2xl p-3.5 flex flex-col gap-1.5"
            >
              <span className="text-xs font-extrabold text-[var(--color-text)] truncate">
                {r.key}
              </span>
              <div className="flex items-baseline justify-between">
                <span className="text-xl font-black" style={{ color: r.color }}>
                  {r.count}
                </span>
                <span className="text-xs font-bold text-[var(--color-text-muted)]">%{pct}</span>
              </div>
            </div>
          );
        })}
      </div>

      {questionsList.length === 0 ? (
        <EmptyState
          icon="🔬"
          title="Henüz İşaretlenmiş Hata Nedeni Yok"
          description="Deneme karnenizi incelerken yanlış yaptığınız sorulara neden etiketi ekledikçe burada özetlenir."
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setShowClassifiedQuestions((v) => !v)}
            className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 text-xs font-extrabold cursor-pointer"
          >
            {showClassifiedQuestions ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            Soru Detaylarını {showClassifiedQuestions ? 'Gizle' : `Göster (${questionsList.length})`}
          </button>

          {showClassifiedQuestions && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {questionsList.map((q) => (
                <div
                  key={q.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-extrabold text-[var(--color-text)] truncate">
                      {q.examTitle || q.subject} · Soru {q.qNo}
                    </div>
                    <div className="text-[11px] font-bold text-[var(--color-text-muted)]">
                      {q.subject}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-[var(--color-surface)] border border-[var(--color-border)] font-extrabold shrink-0">
                    {q.reason}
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
