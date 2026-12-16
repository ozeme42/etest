import React from 'react';
import { GraduationCap, Pencil, Save, CheckCircle2 } from 'lucide-react';
import { getExamTypeLabel, getGradeTargetLabel } from '../domain/goalsSelectors';

const STANDARD_EXAMS = [
  'LGS 2026',
  'YKS (TYT/AYT) 2026',
  'KPSS',
  'Ara Sınıf Takip & Takdir Hedefi'
];

const GRADE_OPTIONS = Array.from({ length: 12 }, (_, idx) => `${idx + 1}. Sınıf`);

export function AcademicTargetCard({ academic }) {
  const {
    examGoalType,
    setExamGoalType,
    customExamName,
    setCustomExamName,
    targetSchool,
    setTargetSchool,
    targetScore,
    setTargetScore,
    targetNet,
    setTargetNet,
    gradeClass,
    setGradeClass,
    gradeTerm,
    setGradeTerm,
    gradeTarget,
    setGradeTarget,
    isEditingAcademic,
    setIsEditingAcademic,
    isSavedNotice,
    saveAcademicTargets
  } = academic;

  const isStandardExam = STANDARD_EXAMS.includes(examGoalType);
  const isGradeTracking = examGoalType === 'Ara Sınıf Takip & Takdir Hedefi';

  return (
    <section aria-label="Sınav ve okul hedefleri" className="flex min-w-0 flex-col gap-3.5 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-[var(--color-text)] m-0">
              Sınav ve okul hedefleri
            </h2>
            <p className="truncate text-xs text-[var(--color-text-muted)] m-0">
              Uzun vadeli hedefin ve puan rotan
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {!isEditingAcademic ? (
            <button
              type="button"
              onClick={() => setIsEditingAcademic(true)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-xs font-medium text-[var(--color-text)] transition hover:border-emerald-500/50 sm:min-h-[32px]"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Düzenle</span>
            </button>
          ) : (
            <span className="rounded-full bg-sky-500/12 px-2.5 py-1 text-xs font-medium text-sky-700 dark:text-sky-300">
              Düzenleme modu
            </span>
          )}
        </div>
      </div>

      {!isEditingAcademic ? (
        <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
          <div className="flex items-center justify-between gap-3 border-l-4 border-l-emerald-500 px-3.5 py-3">
            <span className="text-xs font-medium text-[var(--color-text-muted)]">Sınav / hedef türü</span>
            <span className="min-w-0 break-words text-right text-sm font-semibold text-[var(--color-text)]">
              {getExamTypeLabel(examGoalType, customExamName)}
            </span>
          </div>

          {isGradeTracking ? (
            <>
              <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                <span className="text-xs font-medium text-[var(--color-text-muted)]">Sınıf ve dönem</span>
                <span className="text-sm font-semibold text-[var(--color-text)]">
                  {gradeClass || '5. Sınıf'} · {gradeTerm ? `${gradeTerm}. Dönem` : '1. Dönem'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 bg-emerald-500/[0.06] px-3.5 py-3">
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">Hedef belgem</span>
                <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  {getGradeTargetLabel(gradeTarget)}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                <span className="text-xs font-medium text-[var(--color-text-muted)]">Hedef okul / bölüm</span>
                <span className="min-w-0 break-words text-right text-sm font-semibold text-[var(--color-text)]">
                  {targetSchool || 'Belirtilmedi'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                <span className="text-xs font-medium text-[var(--color-text-muted)]">Hedef puan</span>
                <span className="text-sm font-semibold tabular-nums text-sky-600 dark:text-sky-400">
                  {targetScore ? `${targetScore} puan` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 px-3.5 py-3">
                <span className="text-xs font-medium text-[var(--color-text-muted)]">Toplam net</span>
                <span className="text-sm font-semibold tabular-nums text-violet-600 dark:text-violet-400">
                  {targetNet ? `${targetNet} net` : '—'}
                </span>
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
              Sınav / hedef türü
            </label>
            <select
              value={isStandardExam ? examGoalType : 'Özel Sınav'}
              onChange={(e) => setExamGoalType(e.target.value)}
              className="min-h-[44px] w-full cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-base font-medium text-[var(--color-text)] outline-none focus:border-emerald-500 sm:min-h-[38px] sm:text-sm"
            >
              <option value="LGS 2026">🎓 LGS (Liselere Geçiş Sınavı)</option>
              <option value="YKS (TYT/AYT) 2026">🏛️ YKS (TYT & AYT Sınavı)</option>
              <option value="KPSS">💼 KPSS (Kamu Personeli Seçme Sınavı)</option>
              <option value="Ara Sınıf Takip & Takdir Hedefi">📊 Ara Sınıf Takip & Takdir Hedefi</option>
              <option value="Özel Sınav">✏️ Özel Sınav (DGS, ALES, BİLSEM...)</option>
            </select>
          </div>

          {(!isStandardExam || examGoalType === 'Özel Sınav') && (
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
                Özel sınav adı
              </label>
              <input
                type="text"
                placeholder="Örn: DGS, ALES, BİLSEM..."
                value={customExamName || (examGoalType !== 'Özel Sınav' ? examGoalType : '')}
                onChange={(e) => setCustomExamName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-violet-400/60 bg-violet-500/10 px-3 py-2 text-base font-medium text-[var(--color-text)] outline-none focus:border-violet-500 sm:min-h-[38px] sm:text-sm"
              />
            </div>
          )}

          {isGradeTracking ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Sınıf</label>
                  <select
                    value={gradeClass}
                    onChange={(e) => setGradeClass(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-base font-medium text-[var(--color-text)] outline-none sm:min-h-[38px] sm:text-sm"
                  >
                    <option value="">— Seçin —</option>
                    {GRADE_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Dönem</label>
                  <select
                    value={gradeTerm}
                    onChange={(e) => setGradeTerm(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-base font-medium text-[var(--color-text)] outline-none sm:min-h-[38px] sm:text-sm"
                  >
                    <option value="1">1. Dönem</option>
                    <option value="2">2. Dönem</option>
                    <option value="yıllık">Yıllık</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">Hedef belgem</label>
                <select
                  value={gradeTarget}
                  onChange={(e) => setGradeTarget(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-base font-semibold text-emerald-700 outline-none dark:text-emerald-300 sm:min-h-[38px] sm:text-sm"
                >
                  <option value="Takçek">🟢 Takçek (Temel Seviye)</option>
                  <option value="Teşekkür">🧡 Teşekkür Belgesi (70–84 Puan)</option>
                  <option value="Takdir">🏅 Takdir Belgesi (85+ Puan)</option>
                  <option value="Onur">⭐ Onur Belgesi (Tüm dersler yüksek)</option>
                </select>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
                  İstenen okul ve bölüm
                </label>
                <input
                  type="text"
                  placeholder="Örn: Kabataş Erkek Lisesi / Boğaziçi Müh."
                  value={targetSchool}
                  onChange={(e) => setTargetSchool(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-base font-medium text-[var(--color-text)] outline-none focus:border-emerald-500 sm:min-h-[38px] sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
                    Hedef puan
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: 485"
                    value={targetScore}
                    onChange={(e) => setTargetScore(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-base font-medium text-[var(--color-text)] outline-none focus:border-emerald-500 sm:min-h-[38px] sm:text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-[var(--color-text-muted)]">
                    Toplam net hedefi
                  </label>
                  <input
                    type="number"
                    placeholder="Örn: 90"
                    value={targetNet}
                    onChange={(e) => setTargetNet(e.target.value)}
                    className="min-h-[44px] w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-base font-medium text-[var(--color-text)] outline-none focus:border-emerald-500 sm:min-h-[38px] sm:text-sm"
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditingAcademic(false)}
              className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-xs font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] sm:min-h-[36px]"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={saveAcademicTargets}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-4 text-xs font-semibold text-white transition hover:bg-emerald-700 sm:min-h-[36px]"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bilgileri kaydet</span>
            </button>
          </div>
        </div>
      )}

      {isSavedNotice && (
        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>Hedef başarıyla kaydedildi.</span>
        </div>
      )}
    </section>
  );
}