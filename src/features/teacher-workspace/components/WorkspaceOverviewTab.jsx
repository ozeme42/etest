import React from 'react';
import {
  Activity,
  AlertCircle,
  Check,
  Plus,
  Save,
  Scissors,
  Sparkles,
  TrendingUp,
  X
} from 'lucide-react';
import { getSubmissionScorePct } from '../../../utils/scoreHelpers';

export default function WorkspaceOverviewTab({
  selectedStudent,
  pendingStudentSubs,
  subjectStats,
  studentSubs,
  noteText,
  setNoteText,
  isSavingNote,
  onSaveNote,
  onApproveSub,
  onRejectSub,
  onGoResults,
  onGoOperationsApprovals,
  onQuickAssignHomework,
  onGoRemedials
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <div className="flex flex-col gap-4 lg:col-span-2">
        {pendingStudentSubs.length > 0 && (
          <div className="rounded-[24px] border border-amber-500/35 bg-gradient-to-r from-amber-500/10 via-rose-500/8 to-transparent p-4 shadow-sm backdrop-blur-xl">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-black text-amber-600 dark:text-amber-300">
                <AlertCircle size={17} />
                Onay Bekleyen Testler ({pendingStudentSubs.length})
              </div>
              <button
                type="button"
                onClick={onGoOperationsApprovals}
                className="cursor-pointer text-xs font-extrabold text-indigo-500 hover:underline"
              >
                Tüm Onay Merkezi →
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {pendingStudentSubs.slice(0, 4).map((sub) => (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-black text-[var(--color-text)]">
                      {sub.testTitle || sub.title || 'Manuel Sınav'}
                    </div>
                    <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                      {sub.correctCount ?? sub.correct ?? 0}D · {sub.wrongCount ?? sub.wrong ?? 0}Y
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onApproveSub(sub.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-black text-emerald-600 hover:bg-emerald-500 hover:text-white dark:text-emerald-300"
                    >
                      <Check size={12} /> Onayla
                    </button>
                    <button
                      type="button"
                      onClick={() => onRejectSub(sub.id)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-rose-500/12 px-2.5 py-1 text-[11px] font-black text-rose-600 hover:bg-rose-500 hover:text-white dark:text-rose-300"
                    >
                      <X size={12} /> Reddet
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp size={18} className="text-indigo-500" />
              <h2 className="text-base font-black text-[var(--color-text)]">Ders Bazlı Performans Özeti</h2>
            </div>
            <button
              type="button"
              onClick={onGoResults}
              className="cursor-pointer text-xs font-extrabold text-indigo-500 hover:underline"
            >
              Tüm Sonuçlar →
            </button>
          </div>

          {subjectStats.length === 0 ? (
            <p className="py-6 text-center text-sm font-semibold text-[var(--color-text-muted)]">
              Bu öğrenci için henüz ders bazlı değerlendirme verisi oluşmamış.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {subjectStats.map((st) => (
                <div key={st.name} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-[var(--color-text)]">{st.name}</span>
                    <span className="text-[var(--color-text-muted)]">
                      {st.count} test ·{' '}
                      <strong className={st.avg >= 70 ? 'text-emerald-500' : st.avg >= 45 ? 'text-amber-500' : 'text-rose-500'}>
                        %{st.avg}
                      </strong>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-surface-hover)]">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${
                        st.avg >= 70 ? 'from-emerald-500 to-teal-500' : st.avg >= 45 ? 'from-amber-400 to-orange-500' : 'from-rose-500 to-pink-600'
                      }`}
                      style={{ width: `${Math.max(4, st.avg)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-violet-500" />
              <h2 className="text-sm font-black text-[var(--color-text)]">Öğrenciye Koçluk Notu</h2>
            </div>
            <button
              type="button"
              onClick={onSaveNote}
              disabled={isSavingNote}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-[11px] font-black text-white shadow-xs hover:opacity-95 disabled:opacity-60"
            >
              <Save size={12} /> {isSavingNote ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
          <textarea
            rows={4}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder={`${selectedStudent.name} için haftalık koçluk notu veya motivasyon mesajı yazın...`}
            className="w-full resize-y rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/85 p-3 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-col gap-2.5 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
          <div className="flex items-center gap-2 text-sm font-black text-[var(--color-text)]">
            <Activity size={16} className="text-indigo-500" /> Son Çözümler &amp; Kısayollar
          </div>

          {studentSubs.slice(0, 4).map((sub) => {
            const pct = getSubmissionScorePct(sub);
            return (
              <div key={sub.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/60 px-3 py-2 text-xs">
                <span className="truncate font-bold text-[var(--color-text)]">
                  {sub.testTitle || sub.title || 'Değerlendirme'}
                </span>
                <span className="shrink-0 rounded-md bg-emerald-500/12 px-2 py-0.5 font-black text-emerald-600 dark:text-emerald-300">
                  {pct !== null ? `%${pct}` : 'Tamamlandı'}
                </span>
              </div>
            );
          })}

          <div className="mt-1 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onQuickAssignHomework}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 py-2 text-xs font-black text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300"
            >
              <Plus size={14} /> Hızlı Ödev Ata
            </button>
            <button
              type="button"
              onClick={onGoRemedials}
              className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2 text-xs font-black text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
            >
              <Scissors size={14} /> Telafi Aç
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
