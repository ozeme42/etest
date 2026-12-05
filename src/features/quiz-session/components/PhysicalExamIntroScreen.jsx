import React from 'react';
import { ArrowLeft, Clock, Cloud, Flag, ListTree, Play, Sparkles } from 'lucide-react';
import { StatCard } from '../../../components/v2';

export default function PhysicalExamIntroScreen({
  homework,
  examTypeLabel,
  subjects,
  durationMinutes,
  hasPdf,
  totalAnsweredCount,
  progressPercent,
  onStart,
  onBack,
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-4 sm:px-8 py-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur border-b border-slate-200 dark:border-slate-800 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-extrabold text-slate-700 dark:text-slate-200 hover:border-indigo-400 transition-colors cursor-pointer"
        >
          <ArrowLeft size={16} /> Geri Dön
        </button>

        <span className="px-3 py-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-black tracking-wide shadow-sm">
          FİZİKİ DENEME
        </span>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:py-10">
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Hero Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-6 sm:p-8 text-white shadow-xl shadow-indigo-500/20">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur text-xs font-black uppercase tracking-wider">
                {examTypeLabel}
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-black">
                HAZIR
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight leading-snug">
              {homework.title}
            </h1>
            <p className="mt-2 text-xs sm:text-sm font-medium text-indigo-100 leading-relaxed max-w-2xl">
              Sınava başlamadan önce aşağıdaki bilgileri ve kuralları gözden geçirebilirsin.{' '}
              <strong>“Sınava Başla”</strong> butonuna dokunduğunda optik form ve süre başlatılır.
            </p>
          </div>

          {/* 4 KPI StatCards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard
              label="Toplam Soru"
              value={`${homework.totalQuestions} Soru`}
              subtext={`${subjects.length} Farklı Ders`}
              icon="📝"
              tone="indigo"
            />
            <StatCard
              label="Toplam Süre"
              value={`${durationMinutes} Dk`}
              subtext={`Soru başı ~${homework.timePerQuestion || 2} dk`}
              icon="⏱️"
              tone="emerald"
            />
            <StatCard
              label="Net Ceza Oranı"
              value={homework.penaltyRatio > 0 ? `${homework.penaltyRatio}Y = 1D` : 'Ceza Yok'}
              subtext={
                homework.penaltyRatio > 0
                  ? `${homework.penaltyRatio} yanlış 1 doğru götürür`
                  : 'Yanlışlar doğruyu götürmez'
              }
              icon="🎯"
              tone="amber"
            />
            <StatCard
              label="Doküman"
              value={hasPdf ? 'PDF Kitapçık' : 'Sadece Optik'}
              subtext={hasPdf ? 'Ekranda PDF Mevcut' : 'Fiziki Kitapçık'}
              icon="📄"
              tone="sky"
            />
          </div>

          {/* Subject Breakdown */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
            <h3 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 flex items-center gap-2 mb-3">
              <ListTree size={17} className="text-indigo-500" />
              Sınav Ders Dağılımı
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {subjects.map((sub, idx) => (
                <div
                  key={`${sub.name}_${idx}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5"
                >
                  <span className="text-xs sm:text-sm font-extrabold text-slate-700 dark:text-slate-200 truncate">
                    {sub.name}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-xs font-black shrink-0">
                    {sub.count} Soru
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Rules / Info Box */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm space-y-3">
            <h3 className="text-sm sm:text-base font-black text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Sparkles size={17} className="text-emerald-500" />
              Önemli Bilgiler & Yönergeler
            </h3>
            <div className="space-y-2.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Cloud size={13} />
                </span>
                <div>
                  <strong className="text-slate-800 dark:text-slate-100">Anlık Otomatik Kayıt:</strong>{' '}
                  İşaretlediğin her şık anında kaydedilir. Sayfayı yenilesen bile cevapların kaybolmaz.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Flag size={13} />
                </span>
                <div>
                  <strong className="text-slate-800 dark:text-slate-100">Şüpheli Soru İşareti:</strong>{' '}
                  Kararsız kaldığın soruları bayrakla işaretleyip daha sonra hızlıca kontrol edebilirsin.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="w-6 h-6 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Clock size={13} />
                </span>
                <div>
                  <strong className="text-slate-800 dark:text-slate-100">Süre Akışı:</strong>{' '}
                  “Sınava Başla” butonuna dokunduğunda süren başlar, süre dolduğunda sınavın otomatik teslim edilir.
                </div>
              </div>
            </div>
          </div>

          {/* CTA Action */}
          <div className="flex flex-col items-center gap-2.5 pt-2 pb-8">
            <button
              type="button"
              onClick={onStart}
              className="w-full max-w-md inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 text-white font-black text-base shadow-xl shadow-emerald-500/25 hover:scale-[1.01] transition-transform cursor-pointer"
            >
              <Play size={20} fill="white" />
              {totalAnsweredCount > 0 ? `Sınava Devam Et (%${progressPercent} Kodlandı)` : 'Sınava Başla'}
            </button>
            <span className="text-xs font-semibold text-slate-400">
              {totalAnsweredCount > 0
                ? 'Daha önce kaydettiğin cevaplarla devam edeceksin.'
                : 'Butona dokunduğunda sınav başlatılacak ve süre akmaya başlayacaktır.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
