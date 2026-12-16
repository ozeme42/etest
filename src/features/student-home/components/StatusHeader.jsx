import React, { useState } from 'react';
import {
  Calendar,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Plus,
  Search,
  Sparkles,
  Timer,
  Trophy
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const DASHBOARD_QUOTES = [
  { quote: 'Başarı, her gün tekrarlanan küçük çabaların toplamıdır.', author: 'Robert Collier', emoji: '🔥' },
  { quote: 'Disiplin, ne istediğin ile en çok ne istediğin arasındaki seçimdir.', author: 'Abraham Lincoln', emoji: '🎯' },
  { quote: 'Zorluklar, başarının değerini artıran süslerdir.', author: 'Molière', emoji: '💪' },
  { quote: "Zafer, 'vazgeçmeyenlerindir'.", author: 'Mustafa Kemal Atatürk', emoji: '⭐' },
  { quote: 'Gelecek, bugün ne yaptığına bağlıdır.', author: 'Mahatma Gandhi', emoji: '⚡' },
  { quote: 'Zirveye tırmanmak yorucudur ama oradaki manzara her şeye değer.', author: 'Anonim', emoji: '🏆' },
  { quote: 'Başarı, her gün biraz daha iyi olmakla gelir.', author: 'Günün Mottosu', emoji: '🌱' },
  { quote: 'Kendine inan. Dünya, kendine inanan insanların peşinden gider.', author: 'Oprah Winfrey', emoji: '✨' }
];

/**
 * Eski öğrenci sayfasının koyu indigo/mor oyuncu karşılama üst bölümü.
 */
export default function StatusHeader({
  studentName,
  greeting,
  todayLabel,
  gradeLabel,
  status = {},
  coachSummary,
  onOpenGamification,
  onOpenAnalytics,
  onOpenAddTask,
  onOpenManualTest
}) {
  const navigate = useNavigate();
  const [quoteIdx, setQuoteIdx] = useState(0);

  const cleanName = String(studentName || 'Öğrenci').trim();
  const level = Number(status.level || 1);
  const levelTitle = status.levelTitle || 'Acemi';
  const levelIcon = status.levelIcon || '🛡️';
  const levelProgress = Math.max(0, Math.min(100, Number(status.levelProgress || 0)));
  const inTierXp = Number(status.inTierXp || 0);
  const tierSpan = Number(status.tierSpan || 150);
  const totalXp = Number(status.totalXp || 0);
  const streakDays = Number(status.streakDays || 0);
  const overallSuccessRate = Number(status.overallSuccessRate || 0);
  const activeQuote = DASHBOARD_QUOTES[quoteIdx % DASHBOARD_QUOTES.length];

  return (
    <section
      aria-label="Öğrenci karşılama ve durum özeti"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-violet-900 p-4 text-white shadow-md sm:p-5"
    >
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-500/25 blur-3xl" aria-hidden="true" />

      <div className="relative flex flex-col gap-4">
        {/* Üst bilgi çipleri */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-medium text-white/90">
            <Calendar className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            <span>{todayLabel}</span>
          </span>

          {gradeLabel && (
            <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 font-medium text-white/90">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{gradeLabel}</span>
            </span>
          )}

          {(coachSummary?.hasNote || coachSummary?.meetingCount > 0) && (
            <button
              type="button"
              onClick={() => navigate('/my-coaching')}
              className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-1 font-medium text-amber-200 transition hover:bg-amber-400/30"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{coachSummary.meetingCount > 0 ? `${coachSummary.meetingCount} koç görüşmesi` : 'Koç notu var'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))}
            aria-label="Hızlı arama ve kısayolları aç"
            className="ml-auto inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 font-medium text-white/90 transition hover:bg-white/20"
          >
            <Search className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hızlı ara</span>
          </button>
        </div>

        {/* Oyuncu kimliği + XP bar + 3 gösterge kutusu */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-3.5 sm:gap-4 lg:max-w-xl">
            <button
              type="button"
              onClick={() => onOpenGamification?.('levels')}
              aria-label={`Rütbe: ${levelTitle}, seviye ${level}. Rütbeleri aç`}
              className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-white/10 text-3xl ring-2 ring-white/25 transition hover:bg-white/15 sm:h-20 sm:w-20 sm:text-4xl"
            >
              <span>{levelIcon}</span>
              <span className="absolute -right-2 -bottom-2 rounded-lg bg-amber-400 px-1.5 py-0.5 text-xs font-bold text-slate-900 shadow">
                SV {level}
              </span>
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="m-0 break-words text-xl font-bold leading-snug text-white sm:text-2xl">
                {greeting}, {cleanName} 👋
              </h1>

              <button
                type="button"
                onClick={() => onOpenGamification?.('levels')}
                className="mt-0.5 flex max-w-full cursor-pointer flex-wrap items-center gap-x-2 text-left text-sm text-white/85 hover:text-white"
              >
                <span className="font-semibold">🌟 {levelTitle}</span>
                {status.nextTierTitle && (
                  <span className="hidden text-white/65 sm:inline">· sonraki rütbe: {status.nextTierTitle}</span>
                )}
              </button>

              <div className="mt-2.5 flex items-center gap-2.5">
                <div
                  className="h-2 flex-1 overflow-hidden rounded-full bg-white/15"
                  role="progressbar"
                  aria-valuenow={levelProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Seviye ilerlemesi"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400 transition-all duration-500"
                    style={{ width: `${Math.max(4, levelProgress)}%` }}
                  />
                </div>
                <span className="shrink-0 text-xs font-semibold tabular-nums text-white/85">
                  {inTierXp}/{tierSpan} XP
                </span>
              </div>
            </div>
          </div>

          {/* Seri, Puan, Başarı */}
          <div className="grid grid-cols-3 gap-2 lg:w-[340px]">
            <button
              type="button"
              onClick={() => onOpenGamification?.('streaks')}
              title="Seri detaylarını gör"
              className="flex min-h-[68px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/10 px-2 py-2 transition hover:bg-white/15"
            >
              <Flame className="h-4 w-4 text-orange-400" aria-hidden="true" />
              <span className="text-base font-bold tabular-nums leading-tight text-white">{streakDays} gün</span>
              <span className="text-xs text-white/75">Seri</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenGamification?.('xp_breakdown')}
              title="Puan dökümünü ve kuralları gör"
              className="flex min-h-[68px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/10 px-2 py-2 ring-1 ring-white/15 transition hover:bg-white/20"
            >
              <span className="text-base leading-none" aria-hidden="true">🪙</span>
              <span className="text-base font-bold tabular-nums leading-tight text-white">
                {totalXp.toLocaleString('tr-TR')}
              </span>
              <span className="text-xs text-white/75">Puan</span>
            </button>

            <button
              type="button"
              onClick={onOpenAnalytics}
              className="flex min-h-[68px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl bg-white/10 px-2 py-2 transition hover:bg-white/15"
            >
              <span className="text-base leading-none" aria-hidden="true">⭐</span>
              <span className="text-base font-bold tabular-nums leading-tight text-white">%{overallSuccessRate}</span>
              <span className="text-xs text-white/75">Başarı</span>
            </button>
          </div>
        </div>

        {/* Hızlı eylemler */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          {onOpenAddTask && (
            <button
              type="button"
              onClick={onOpenAddTask}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white px-4 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-white/90 sm:min-h-[40px]"
            >
              <Plus className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
              <span>Görev ekle</span>
            </button>
          )}
          {onOpenManualTest && (
            <button
              type="button"
              onClick={onOpenManualTest}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 text-sm font-semibold text-white transition hover:bg-white/25 sm:min-h-[40px]"
            >
              <ClipboardCheck className="h-4 w-4 text-sky-300" aria-hidden="true" />
              <span>Soru gir</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('/study-room')}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 text-sm font-semibold text-white transition hover:bg-white/25 sm:min-h-[40px]"
          >
            <Timer className="h-4 w-4 text-emerald-300" aria-hidden="true" />
            <span>Çalışma odası</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenGamification?.('badges')}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 text-sm font-semibold text-white transition hover:bg-white/25 sm:min-h-[40px]"
          >
            <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
            <span>Rozetler</span>
          </button>
        </div>

        {/* Günün sözü */}
        <button
          type="button"
          onClick={() => setQuoteIdx((prev) => (prev + 1) % DASHBOARD_QUOTES.length)}
          title="Başka bir söz göster"
          className="hidden min-w-0 cursor-pointer items-center gap-2 rounded-xl bg-white/5 px-3.5 py-2 text-left text-sm text-white/85 transition hover:bg-white/10 sm:flex"
        >
          <span>{activeQuote.emoji}</span>
          <span className="min-w-0 flex-1 truncate">&ldquo;{activeQuote.quote}&rdquo;</span>
          <span className="shrink-0 text-xs font-medium text-indigo-200">— {activeQuote.author}</span>
        </button>
      </div>
    </section>
  );
}