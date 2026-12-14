import React from 'react';
import { CheckCircle2, Eye, WifiOff } from 'lucide-react';

function getPerformanceMeta(pct) {
  if (pct >= 85) {
    return {
      label: 'Mükemmel 🌟',
      textCls: 'text-emerald-600 dark:text-emerald-400',
      badgeCls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    };
  }
  if (pct >= 70) {
    return {
      label: 'Çok İyi 🎯',
      textCls: 'text-sky-600 dark:text-sky-400',
      badgeCls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    };
  }
  if (pct >= 50) {
    return {
      label: 'Başarılı 👍',
      textCls: 'text-amber-600 dark:text-amber-400',
      badgeCls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    };
  }
  return {
    label: 'Geliştirilmeli 📈',
    textCls: 'text-rose-600 dark:text-rose-400',
    badgeCls: 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30',
  };
}

export default function QuizResultModal({
  submittedResult,
  isOnline,
  returnUrl,
  onReview,
  onDone,
}) {
  if (!submittedResult) return null;

  const cCount = submittedResult.correctCount || 0;
  const wCount = submittedResult.wrongCount || 0;
  const bCount = submittedResult.blankCount || 0;

  const answeredOECount = Array.isArray(submittedResult.answers)
    ? submittedResult.answers.filter((a) => {
        const txt = a.userAnswerText || a.textAns;
        return Boolean(
          (txt && String(txt).trim() !== '' && String(txt).trim() !== 'empty') ||
            (a.userAnswer && a.userAnswer !== 'empty' && a.isOpenEnded)
        );
      }).length
    : submittedResult.openEndedText
    ? Object.values(submittedResult.openEndedText).filter(
        (t) => t && String(t).trim() !== '' && String(t).trim() !== 'empty'
      ).length
    : 0;

  const isPendingEvaluation = Boolean(
    submittedResult.isOpenEnded &&
    (submittedResult.status === 'pending' || submittedResult.status === 'pending_approval' || (submittedResult.pendingCount || 0) > 0) &&
    cCount === 0 &&
    wCount === 0
  );
  const pCount = isPendingEvaluation ? Math.max(submittedResult.pendingCount || 0, answeredOECount) : (submittedResult.pendingCount || 0);
  const totQ = submittedResult.totalQuestions || cCount + wCount + bCount + pCount || 1;
  const scorePct =
    submittedResult.score !== undefined && submittedResult.score !== null
      ? submittedResult.score
      : Math.round((cCount / totQ) * 100);
  const net = Math.max(0, cCount - wCount * 0.25);
  const status = getPerformanceMeta(scorePct);

  const doneLabel = returnUrl
    ? returnUrl.includes('/program') || returnUrl.includes('/my-program')
      ? '📅 Programa Dön'
      : returnUrl.includes('/homeworks')
      ? '📝 Ödevlere Dön'
      : returnUrl.includes('/student')
      ? '🏠 Panoya Dön'
      : 'Geri Dön'
    : '🏠 Ana Sayfaya Dön';

  return (
    <div className="fixed inset-0 z-[999999] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-2xl space-y-5 my-auto">
        {/* Header */}
        <div className="text-center flex flex-col items-center gap-2">
          <div
            className={`w-16 h-16 rounded-full border-2 flex items-center justify-center text-3xl ${
              isPendingEvaluation
                ? 'bg-violet-500/15 border-violet-400/50'
                : status.badgeCls
            }`}
          >
            {isPendingEvaluation ? '⏳' : '🎉'}
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-50">
            {isPendingEvaluation ? 'Sınav Başarıyla Gönderildi!' : 'Sınav Sonuç Raporu'}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-xs font-black">
              🎓 {submittedResult.studentName || 'Öğrenci'}
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-500 dark:text-slate-400">
              {submittedResult.testTitle}
            </span>
          </div>
        </div>

        {!isOnline && (
          <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 flex items-center gap-3 text-amber-600 dark:text-amber-300 text-xs font-bold">
            <WifiOff size={18} className="shrink-0" />
            <span>
              Sınavın cihazına kaydedildi. İnternet bağlandığında sonuçların otomatik senkronize edilecek.
            </span>
          </div>
        )}

        {isPendingEvaluation && (
          <div className="rounded-2xl border border-violet-400/40 bg-violet-500/10 p-4 flex items-start gap-3">
            <span className="text-2xl">📝</span>
            <div>
              <h4 className="font-black text-sm text-violet-700 dark:text-violet-300">
                Yazılı Cevapların Öğretmen Değerlendirmesine İletildi
              </h4>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">
                Açık uçlu ({pCount || totQ} soru) yanıtın öğretmen incelemesinin ardından karnene yansıyacaktır.
              </p>
            </div>
          </div>
        )}

        {/* 3 Summary Stat Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {isPendingEvaluation ? (
            <>
              <div className="rounded-2xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/40 p-4 text-center">
                <div className="text-[11px] font-black uppercase text-violet-500">Durum</div>
                <div className="text-2xl my-1">⏳</div>
                <span className="px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-700 dark:text-violet-300 text-xs font-black">
                  Değerlendirmede
                </span>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 text-center">
                <div className="text-[11px] font-black uppercase text-slate-400">Açık Uçlu</div>
                <div className="text-xl font-black text-violet-600 dark:text-violet-400 mt-1">
                  {totQ} Soru
                </div>
                <div className="text-xs font-bold text-slate-400">İncelemede</div>
              </div>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 text-center">
                <div className="text-[11px] font-black uppercase text-slate-400">Yanıtlanan</div>
                <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
                  {pCount} / {totQ}
                </div>
                <div className="text-xs font-bold text-slate-400">Soru</div>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 text-center">
                <div className="text-[11px] font-black uppercase text-slate-400">Başarı Durumu</div>
                <div className={`text-2xl font-black mt-1 ${status.textCls}`}>%{scorePct}</div>
                <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full border text-[11px] font-black ${status.badgeCls}`}>
                  {status.label}
                </span>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 text-center">
                <div className="text-[11px] font-black uppercase text-slate-400">Doğru / Yanlış</div>
                <div className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
                  {cCount} <span className="text-sm text-rose-500">D / {wCount} Y</span>
                </div>
                <div className="text-xs font-bold text-slate-400 mt-1">
                  {bCount > 0 ? `${bCount} Boş` : 'Tümü Yanıtlandı'}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-4 text-center">
                <div className="text-[11px] font-black uppercase text-slate-400">Net Puan</div>
                <div className="text-2xl font-black text-sky-600 dark:text-sky-400 mt-1">
                  {net.toFixed(2)}
                </div>
                <div className="text-xs font-bold text-slate-400 mt-1">Net</div>
              </div>
            </>
          )}
        </div>

        {/* Section Breakdown Bar */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded-lg text-[11px] font-black text-white ${
                submittedResult.isOpenEnded ? 'bg-violet-600' : 'bg-sky-600'
              }`}
            >
              {submittedResult.isOpenEnded ? '✍️ Yazılı Bölüm' : '📝 Test Bölümü'}
            </span>
            <span className="text-xs sm:text-sm font-extrabold text-slate-800 dark:text-slate-100">
              {submittedResult.testTitle}
            </span>
          </div>

          {!submittedResult.isOpenEnded && (
            <div className="flex items-center gap-2 text-xs font-black">
              <span className="text-emerald-600">{cCount}D</span>
              <span className="text-rose-500">{wCount}Y</span>
              <span className="text-slate-400">{bCount}B</span>
              <span className={`px-2 py-0.5 rounded-lg border ${status.badgeCls}`}>%{scorePct}</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2.5 pt-1">
          <button
            type="button"
            onClick={onReview}
            className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-black text-sm cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700"
          >
            <Eye size={17} /> Cevapları İncele
          </button>
          <button
            type="button"
            onClick={onDone}
            className="flex-[1.3] min-w-[160px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-sm shadow-lg shadow-emerald-500/25 cursor-pointer hover:opacity-95"
          >
            <CheckCircle2 size={18} /> {doneLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
