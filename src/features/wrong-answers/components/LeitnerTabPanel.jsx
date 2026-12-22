import React from 'react';
import { BookOpen, Zap, RotateCcw, Eye, CheckCircle2 } from 'lucide-react';
import { LEITNER_BOX_CONFIG } from '../../../services/spacedRepetitionService';
import { getSubjectBadge } from '../domain/wrongAnswersSelectors';
import { EmptyState } from '../../../components/v2';

export function LeitnerTabPanel({
  remedialTestsLeitnerData,
  selectedLeitnerBoxLevel,
  setSelectedLeitnerBoxLevel,
  allFlatWrongQuestions = [],
  currentStudentId,
  onStartLeitnerModal,
  onNavigate
}) {
  const activeList =
    selectedLeitnerBoxLevel === 'all'
      ? remedialTestsLeitnerData.allEnrichedTests
      : remedialTestsLeitnerData.categorizedTests[selectedLeitnerBoxLevel] || [];

  return (
    <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--color-border)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-sm text-lg shrink-0">
            🧠
          </div>
          <div>
            <h3 className="m-0 text-sm sm:text-base font-extrabold text-[var(--color-text)]">
              Tekrar Zamanı
            </h3>
            <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
              Tekrar testlerindeki aşamalı başarı ve pekiştirme sonuçlarını takip edin
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {allFlatWrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => onStartLeitnerModal(allFlatWrongQuestions)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-violet-600 text-white text-xs font-extrabold shadow-sm cursor-pointer"
            >
              <Zap size={13} fill="currentColor" /> Hızlı Tekrar ({allFlatWrongQuestions.length} Soru)
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 text-xs font-extrabold">
            <BookOpen size={13} /> Toplam {remedialTestsLeitnerData.totalTests} Test
          </span>
        </div>
      </div>

      {/* 5 tekrar aşaması */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {LEITNER_BOX_CONFIG.map((box) => {
          const count = remedialTestsLeitnerData.boxCounts[box.level] || 0;
          const isSelected = selectedLeitnerBoxLevel === box.level;
          return (
            <button
              key={box.level}
              type="button"
              onClick={() => setSelectedLeitnerBoxLevel(isSelected ? 'all' : box.level)}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                isSelected
                  ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/30'
                  : 'border-[var(--color-border)] bg-[var(--color-surface-hover)] hover:border-indigo-400/50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] flex items-center justify-center text-base shrink-0">
                  {box.icon}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[var(--color-text)] truncate">
                    {box.title || box.label || `${box.level}. Aşama`}
                  </div>
                  <div className="text-[10px] font-semibold text-[var(--color-text-muted)] truncate">
                    {box.intervalLabel ||
                      box.subtitle ||
                      (box.level === 1
                        ? 'Her gün tekrar'
                        : box.level === 5
                        ? 'Ustalık aşaması'
                        : `${box.intervalDays} günde bir tekrar`)}
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-[var(--color-surface)] border border-[var(--color-border)] text-xs font-extrabold text-[var(--color-text)] shrink-0">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {activeList.length === 0 ? (
        <EmptyState
          icon="🧠"
          title="Bu Aşamada Tekrar Testi Yok"
          description="Tüm aşamaları görmek için seçili aşama filtresini kaldırabilirsiniz."
          action={
            selectedLeitnerBoxLevel !== 'all' ? (
              <button
                type="button"
                onClick={() => setSelectedLeitnerBoxLevel('all')}
                className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-extrabold cursor-pointer"
              >
                Tüm Aşamaları Göster
              </button>
            ) : null
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {activeList.map((test, idx) => {
            const badge = getSubjectBadge(test.subject);
            return (
              <div
                key={test.id || idx}
                className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-2xl p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${badge.pillClass}`}
                  >
                    {test.subject || 'Genel'} · {test.totalQuestions} Soru
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      test.isMastered
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400'
                    }`}
                  >
                    {test.isMastered ? '🏅 Uzmanlaşıldı' : `${test.activeBoxLevel}. Aşama`}
                  </span>
                </div>

                <h4 className="m-0 text-sm font-extrabold text-[var(--color-text)]">
                  {test.title || test.name || 'Özel Tekrar Testi'}
                </h4>

                {/* 5-Stage Progress Strip */}
                <div className="grid grid-cols-5 gap-1.5">
                  {test.stageResults.map((res, sIdx) => (
                    <div
                      key={sIdx}
                      className={`p-2 rounded-xl border text-center ${
                        res
                          ? res.scorePercentage >= 80
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                          : 'bg-[var(--color-surface)] border-[var(--color-border)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      <div className="text-[10px] font-extrabold">{sIdx + 1}. Tekrar</div>
                      <div className="text-xs font-extrabold mt-0.5">
                        {res ? `%${res.scorePercentage}` : '—'}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-[var(--color-border)] mt-auto">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        `/quiz/${test.id}?studentId=${currentStudentId}&retake=true&mode=solve`,
                        { state: { from: '/student/wrong-answers', retake: true, mode: 'solve' } }
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer"
                  >
                    <RotateCcw size={12} /> {test.isSolved ? 'Sonraki Tekrarı Çöz' : 'İlk Çözümü Başlat'}
                  </button>
                  {test.latestSub && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(
                          `/quiz-review/${test.id}?studentId=${currentStudentId}&submissionId=${test.latestSub.id}`,
                          { state: { from: '/student/wrong-answers' } }
                        )
                      }
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer"
                    >
                      {test.isMastered ? <CheckCircle2 size={12} /> : <Eye size={12} />} Sonuç
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
