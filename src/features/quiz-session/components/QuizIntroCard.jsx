import React from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock3,
  Eye,
  Layers,
  Moon,
  Play,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';

export default function QuizIntroCard({
  testTitle,
  testSubject,
  formatLabel,
  hasHomework,
  displayQuestionCount,
  totalMinutes,
  timePerQ,
  dueDateStr,
  hasExistingDraft,
  completedSub,
  isDark,
  toggleTheme,
  onStart,
  onReviewPrevious,
  onBack,
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50/40 to-violet-50/50 dark:from-slate-950 dark:via-indigo-950/20 dark:to-slate-950 p-4 sm:p-6">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200/80 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur p-6 sm:p-8 shadow-2xl shadow-indigo-500/10 text-center space-y-6">
        {/* Hero Icon + Theme Toggle */}
        <div className="flex flex-col items-center gap-3">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30">
            <Sparkles size={34} />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="px-3 py-1 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[11px] font-black uppercase tracking-wider">
              {testSubject}
            </span>
            <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-black">
              {formatLabel}
            </span>
            {hasHomework && (
              <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-black">
                Ödev Görevi
              </span>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Açık Temaya Geç' : 'Koyu Temaya Geç'}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-black cursor-pointer"
            >
              {isDark ? <Sun size={12} className="text-amber-400" /> : <Moon size={12} className="text-indigo-500" />}
              <span>{isDark ? 'Açık' : 'Koyu'}</span>
            </button>
          </div>
        </div>

        {/* Title & Prompt */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50 leading-tight">
            {testTitle}
          </h1>
          <p className="text-xs sm:text-sm font-medium text-slate-500 dark:text-slate-400 mt-2">
            Sınavın hazırlandı. Hazır olduğunda{' '}
            <strong className="text-slate-800 dark:text-slate-200">
              “{hasExistingDraft ? 'Kaldığın Yerden Devam Et' : 'Sınava Başla'}”
            </strong>{' '}
            butonuna dokunabilirsin.
          </p>
        </div>

        {/* Stat Strip */}
        <div
          className={`grid grid-cols-2 ${
            dueDateStr ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
          } gap-2.5`}
        >
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3">
            <Layers size={16} className="mx-auto text-indigo-500 mb-1" />
            <div className="text-base sm:text-lg font-black text-slate-800 dark:text-slate-100">
              {displayQuestionCount} Soru
            </div>
            <div className="text-[11px] font-bold text-slate-400">Toplam Soru</div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3">
            <Clock3 size={16} className="mx-auto text-emerald-500 mb-1" />
            <div className="text-base sm:text-lg font-black text-emerald-600 dark:text-emerald-400">
              {totalMinutes} Dk
            </div>
            <div className="text-[11px] font-bold text-slate-400">{timePerQ} dk / soru</div>
          </div>

          {dueDateStr && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3">
              <Calendar size={16} className="mx-auto text-amber-500 mb-1" />
              <div className="text-xs sm:text-sm font-black text-amber-600 dark:text-amber-400 mt-0.5 truncate">
                {dueDateStr}
              </div>
              <div className="text-[11px] font-bold text-slate-400">Son Teslim</div>
            </div>
          )}

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 p-3">
            <ShieldCheck size={16} className="mx-auto text-sky-500 mb-1" />
            <div className="text-base sm:text-lg font-black text-sky-600 dark:text-sky-400">
              Aktif
            </div>
            <div className="text-[11px] font-bold text-slate-400">Sınav Durumu</div>
          </div>
        </div>

        {/* Guidelines Box */}
        <div className="rounded-2xl border border-indigo-100 dark:border-indigo-900/50 bg-indigo-50/60 dark:bg-indigo-950/30 p-4 text-left">
          <div className="text-xs font-black text-indigo-700 dark:text-indigo-300 mb-1.5">
            💡 Sınav Bilgilendirmesi
          </div>
          <ul className="space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300 list-disc pl-4">
            <li>İşaretlediğin cevaplar anlık olarak otomatik kaydedilir.</li>
            <li>Sorular arasında özgürce gezinebilir ve cevabını güncelleyebilirsin.</li>
            <li>
              Bitirdiğinde sağ üstteki <strong>“Sınavı Tamamla”</strong> butonuna basarak teslim et.
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onStart}
            className="flex-[2] min-w-[180px] inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white font-black text-sm sm:text-base shadow-lg shadow-indigo-500/30 hover:opacity-95 transition-opacity cursor-pointer"
          >
            <Play size={18} fill="white" />
            {hasExistingDraft
              ? 'Kaldığın Yerden Devam Et'
              : completedSub
              ? 'Sınavı Tekrar Çöz'
              : 'Sınava Başla'}
          </button>

          {completedSub && (
            <button
              type="button"
              onClick={onReviewPrevious}
              className="flex-1 min-w-[150px] inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-300 font-black text-xs sm:text-sm cursor-pointer"
            >
              <Eye size={17} /> Önceki Sonucu İncele
            </button>
          )}

          <button
            type="button"
            onClick={onBack}
            className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-4 py-3.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-xs sm:text-sm cursor-pointer"
          >
            <ArrowLeft size={16} /> Geri Dön
          </button>
        </div>
      </div>
    </div>
  );
}
