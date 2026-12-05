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
    <section className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--color-border)] flex-wrap">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shadow-emerald-500/25 shrink-0">
            <GraduationCap size={18} />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-[var(--color-text)] m-0 leading-tight">
              Sınav & Okul Hedefleri
            </h2>
            <p className="text-[11px] font-semibold text-[var(--color-text-muted)] m-0">
              Uzun vadeli hedefin ve puan rotasın
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isEditingAcademic ? (
            <button
              type="button"
              onClick={() => setIsEditingAcademic(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-extrabold text-[var(--color-text)] hover:border-emerald-500/50 transition-colors cursor-pointer"
            >
              <Pencil size={12} /> Düzenle
            </button>
          ) : (
            <span className="px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/25 text-[11px] font-extrabold">
              Düzenleme
            </span>
          )}
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25 text-[11px] font-extrabold">
            Akademik
          </span>
        </div>
      </div>

      {!isEditingAcademic ? (
        <div className="flex flex-col gap-3">
          <div className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-xl p-3 sm:p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-3">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] block mb-1">
                Sınav / Hedef Türü
              </span>
              <span className="text-sm font-extrabold text-[var(--color-text)]">
                {getExamTypeLabel(examGoalType, customExamName)}
              </span>
            </div>

            {isGradeTracking ? (
              <>
                <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] block mb-1">
                    Sınıf & Dönem
                  </span>
                  <span className="text-sm font-extrabold text-[var(--color-text)]">
                    {gradeClass || '5. Sınıf'} · {gradeTerm ? `${gradeTerm}. Dönem` : '1. Dönem'}
                  </span>
                </div>

                <div className="sm:col-span-2 bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-3.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1">
                    Hedef Belgem
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-emerald-700 dark:text-emerald-300">
                    {getGradeTargetLabel(gradeTarget)}
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] block mb-1">
                    Hedef Okul / Bölüm
                  </span>
                  <span className="text-sm font-extrabold text-[var(--color-text)]">
                    {targetSchool || 'Belirtilmedi'}
                  </span>
                </div>

                <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] block mb-1">
                    Hedef Puan
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-sky-600 dark:text-sky-400">
                    {targetScore ? `${targetScore} Puan` : '—'}
                  </span>
                </div>

                <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-3">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] block mb-1">
                    Toplam Net
                  </span>
                  <span className="text-sm sm:text-base font-extrabold text-violet-600 dark:text-violet-400">
                    {targetNet ? `${targetNet} Net` : '—'}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setIsEditingAcademic(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)] text-xs font-extrabold text-[var(--color-text)] hover:border-emerald-500/50 transition-colors cursor-pointer"
            >
              <Pencil size={13} /> Bilgileri Güncelle
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div>
            <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
              Sınav / Hedef Türü
            </label>
            <select
              value={isStandardExam ? examGoalType : 'Özel Sınav'}
              onChange={(e) => setExamGoalType(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none focus:border-emerald-500 cursor-pointer"
            >
              <option value="LGS 2026">🎓 LGS (Liselere Geçiş Sınavı)</option>
              <option value="YKS (TYT/AYT) 2026">🏛️ YKS (TYT & AYT Sınavı)</option>
              <option value="KPSS">💼 KPSS (Kamu Personeli Seçme Sınavı)</option>
              <option value="Ara Sınıf Takip & Takdir Hedefi">
                📊 Ara Sınıf Takip & Takdir Hedefi
              </option>
              <option value="Özel Sınav">✏️ Özel Sınav (DGS, ALES, BİLSEM...)</option>
            </select>
          </div>

          {(!isStandardExam || examGoalType === 'Özel Sınav') && (
            <div>
              <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                Özel Sınav Adı
              </label>
              <input
                type="text"
                placeholder="Örn: DGS, ALES, BİLSEM..."
                value={customExamName || (examGoalType !== 'Özel Sınav' ? examGoalType : '')}
                onChange={(e) => setCustomExamName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-violet-400/60 bg-violet-500/10 text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none focus:border-violet-500"
              />
            </div>
          )}

          {isGradeTracking ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                    Sınıf
                  </label>
                  <select
                    value={gradeClass}
                    onChange={(e) => setGradeClass(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none"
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
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                    Dönem
                  </label>
                  <select
                    value={gradeTerm}
                    onChange={(e) => setGradeTerm(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none"
                  >
                    <option value="1">1. Dönem</option>
                    <option value="2">2. Dönem</option>
                    <option value="yıllık">Yıllık</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                  Hedef Belgem
                </label>
                <select
                  value={gradeTarget}
                  onChange={(e) => setGradeTarget(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-extrabold outline-none"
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
                <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                  İstenen Okul & Bölüm
                </label>
                <input
                  type="text"
                  placeholder="Örn: Kabataş Erkek Lisesi / Boğaziçi Müh."
                  value={targetSchool}
                  onChange={(e) => setTargetSchool(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                    Hedef Puan
                  </label>
                  <input
                    type="text"
                    placeholder="Örn: 485"
                    value={targetScore}
                    onChange={(e) => setTargetScore(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-[var(--color-text-muted)] mb-1">
                    Toplam Net Hedefi
                  </label>
                  <input
                    type="number"
                    placeholder="Örn: 90"
                    value={targetNet}
                    onChange={(e) => setTargetNet(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsEditingAcademic(false)}
              className="px-4 py-2 rounded-xl bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] text-xs font-extrabold cursor-pointer hover:text-[var(--color-text)]"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={saveAcademicTargets}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold shadow-sm shadow-emerald-500/25 cursor-pointer"
            >
              <Save size={14} /> Bilgileri Kaydet
            </button>
          </div>
        </div>
      )}

      {isSavedNotice && (
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 size={15} /> Hedef Başarıyla Kaydedildi!
        </div>
      )}
    </section>
  );
}
