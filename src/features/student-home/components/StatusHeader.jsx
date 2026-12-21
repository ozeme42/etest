import React, { useState } from 'react';
import {
  Bell,
  Calendar,
  ClipboardCheck,
  Flame,
  GraduationCap,
  Search,
  Timer,
  Trophy,
  Zap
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
 * Öğrenci ana sayfası kompakt karşılama kartı: kimlik, seviye, 3 istatistik ve hızlı eylemler.
 */
export default function StatusHeader({
  studentName,
  greeting,
  todayLabel,
  gradeLabel,
  status = {},
  onOpenGamification,
  onOpenAnalytics,
  onOpenQuickAdd,
  onOpenManualTest,
  onOpenReminder,
  reminderEnabled = false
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
  const actionCount = 2 + (onOpenQuickAdd ? 1 : 0) + (onOpenManualTest ? 1 : 0);

  return (
    <section aria-label="Öğrenci karşılama ve durum özeti" className="sh-hero">
      <div className="sh-hero-top">
        <div className="sh-hero-id">
          <button
            type="button"
            onClick={() => onOpenGamification?.('levels')}
            aria-label={`Rütbe: ${levelTitle}, seviye ${level}. Rütbeleri aç`}
            className="sh-avatar"
          >
            <span aria-hidden="true">{levelIcon}</span>
            <span className="sh-avatar-chip">SV {level}</span>
          </button>

          <div style={{ minWidth: 0 }}>
            <h1 className="sh-hero-name">
              {greeting}, {cleanName} 👋
            </h1>
            <div className="sh-hero-meta">
              <span>
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {todayLabel}
              </span>
              {gradeLabel && (
                <span>
                  <GraduationCap className="h-3 w-3" aria-hidden="true" />
                  {gradeLabel}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="sh-hero-tools">
          {onOpenReminder && (
            <button
              type="button"
              onClick={onOpenReminder}
              aria-label={
                reminderEnabled
                  ? 'Çalışma hatırlatıcısı açık, ayarları düzenle'
                  : 'Çalışma hatırlatıcısını ayarla'
              }
              title="Çalışma hatırlatıcısı"
              className="sh-hero-search sh-hero-bell"
            >
              <Bell className="h-[17px] w-[17px]" aria-hidden="true" />
              {reminderEnabled && <span className="sh-hero-bell-dot" aria-hidden="true" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }))}
            aria-label="Hızlı arama ve kısayolları aç"
            title="Hızlı ara"
            className="sh-hero-search"
          >
            <Search className="h-[17px] w-[17px]" aria-hidden="true" />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onOpenGamification?.('levels')}
        aria-label={`Seviye ${level} ${levelTitle}. Sonraki rütbe: ${status.nextTierTitle || 'yok'}. Rütbeleri aç`}
        className="sh-xp-row"
      >
        <span className="sh-xp-rank">
          <span aria-hidden="true">🌟</span>
          <span>{levelTitle}</span>
        </span>
        <span
          className="sh-xp-bar"
          role="progressbar"
          aria-valuenow={levelProgress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Seviye ilerlemesi"
        >
          <span
            className="sh-xp-fill"
            style={{ width: `${Math.max(4, levelProgress)}%`, display: 'block' }}
          />
        </span>
        <span className="sh-xp-text">
          {inTierXp}/{tierSpan} XP
        </span>
      </button>

      <div className="sh-stats">
        <button
          type="button"
          onClick={() => onOpenGamification?.('streaks')}
          title="Seri detaylarını gör"
          className="sh-stat"
        >
          <span className="sh-stat-ico" aria-hidden="true">
            <Flame className="h-4 w-4 text-orange-300" />
          </span>
          <span className="sh-stat-body">
            <span className="sh-stat-value">{streakDays} gün</span>
            <span className="sh-stat-label">Seri</span>
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenGamification?.('xp_breakdown')}
          title="Puan dökümünü ve kuralları gör"
          className="sh-stat"
        >
          <span className="sh-stat-ico" aria-hidden="true">🪙</span>
          <span className="sh-stat-body">
            <span className="sh-stat-value">{totalXp.toLocaleString('tr-TR')}</span>
            <span className="sh-stat-label">Puan</span>
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAnalytics}
          title="Başarı analizini aç"
          className="sh-stat"
        >
          <span className="sh-stat-ico" aria-hidden="true">⭐</span>
          <span className="sh-stat-body">
            <span className="sh-stat-value">%{overallSuccessRate}</span>
            <span className="sh-stat-label">Başarı</span>
          </span>
        </button>
      </div>

      <div
        className="sh-actions"
        style={{ gridTemplateColumns: `repeat(${actionCount}, minmax(0, 1fr))` }}
      >
        {onOpenQuickAdd && (
          <button type="button" onClick={onOpenQuickAdd} className="sh-action is-primary">
            <Zap className="h-[17px] w-[17px]" strokeWidth={2.6} aria-hidden="true" />
            <span className="sh-action-label">Hızlı ekle</span>
          </button>
        )}
        {onOpenManualTest && (
          <button type="button" onClick={onOpenManualTest} className="sh-action">
            <ClipboardCheck className="h-[17px] w-[17px] text-sky-300" aria-hidden="true" />
            <span className="sh-action-label">Soru gir</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => navigate('/study-room')}
          className="sh-action"
        >
          <Timer className="h-[17px] w-[17px] text-emerald-300" aria-hidden="true" />
          <span className="sh-action-label">Çalışma odası</span>
        </button>
        <button
          type="button"
          onClick={() => onOpenGamification?.('badges')}
          className="sh-action"
        >
          <Trophy className="h-[17px] w-[17px] text-amber-300" aria-hidden="true" />
          <span className="sh-action-label">Rozetler</span>
        </button>
      </div>

      <button
        type="button"
        onClick={() => setQuoteIdx((prev) => (prev + 1) % DASHBOARD_QUOTES.length)}
        title="Başka bir söz göster"
        className="sh-quote"
      >
        <span aria-hidden="true">{activeQuote.emoji}</span>
        <span className="sh-quote-text">&ldquo;{activeQuote.quote}&rdquo;</span>
        <span className="sh-quote-author">— {activeQuote.author}</span>
      </button>
    </section>
  );
}
