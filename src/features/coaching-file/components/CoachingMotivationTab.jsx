import React from 'react';
import { CheckCircle2, RefreshCw, Save } from 'lucide-react';
import { MOTIVATION_QUOTES } from '../../../components/coaching/CoachingQuoteCard';
import { STUDY_STRATEGIES } from '../domain/coachingSelectors';
import { CoachingCard, inputCls, labelCls } from './CoachingPrimitives';

export default function CoachingMotivationTab({
  xpData,
  dailyQuestDone,
  toggleDailyQuest,
  filteredQuotes,
  selectedQuoteCategory,
  setSelectedQuoteCategory,
  quoteIdx,
  setQuoteIdx,
  motivation,
  setMotivation,
  onSave,
  isSaving,
}) {
  const categories = ['Tümü', ...Array.from(new Set(MOTIVATION_QUOTES.map((q) => q.category)))];
  const safeQuote =
    filteredQuotes[quoteIdx % Math.max(1, filteredQuotes.length)] || MOTIVATION_QUOTES[0];

  return (
    <div className="mcf-stack">
      <section className="mcf-xp-hero">
        <div className="mcf-xp-top">
          <div className="mcf-xp-title-wrap">
            <span className="mcf-xp-ico" aria-hidden="true">
              🏆
            </span>
            <div className="mcf-xp-copy">
              <span className="mcf-xp-eyebrow">SEVİYE {xpData.level} • KOÇLUK DENEYİMİ</span>
              <h2>{xpData.title}</h2>
            </div>
          </div>
          <div className="mcf-xp-score">
            <span>Toplam XP</span>
            <strong>{xpData.score} XP</strong>
          </div>
        </div>
        <div className="mcf-xp-progress">
          <div className="mcf-xp-progress-head">
            <span>Sonraki seviyeye ilerleme</span>
            <span>
              {xpData.xpInLevel} / 250 XP (%{xpData.nextLevelPct})
            </span>
          </div>
          <div className="mcf-xp-track">
            <div className="mcf-xp-fill" style={{ width: `${xpData.nextLevelPct}%` }} />
          </div>
        </div>
      </section>

      <div className="mcf-grid-2">
        <CoachingCard emoji="⚡" title="Günün Mini Zafer Görevi">
          <p className="mcf-body-text">
            Bugün en zorlandığın konudan sadece 15 dakika odaklanıp 10 soru çözerek irade kasını
            güçlendir!
          </p>
          <button
            type="button"
            onClick={toggleDailyQuest}
            className={`mcf-quest-btn ${dailyQuestDone ? 'is-done' : ''}`}
          >
            <CheckCircle2 size={17} aria-hidden="true" />
            {dailyQuestDone
              ? 'Bugünün Mini Görevi Tamamlandı! (+50 Moral)'
              : 'Görevi Tamamlandı Olarak İşaretle'}
          </button>
        </CoachingCard>

        <CoachingCard emoji="✨" title="İlham & Motto İstasyonu">
          <div className="mcf-chip-wrap mcf-quote-cats">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedQuoteCategory(cat);
                  setQuoteIdx(0);
                }}
                aria-pressed={selectedQuoteCategory === cat}
                className={`mcf-chip is-small ${selectedQuoteCategory === cat ? 'is-active' : ''}`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="mcf-quote-box">
            <div className="mcf-quote-copy">
              <p>“{safeQuote.quote}”</p>
              <span>— {safeQuote.author}</span>
            </div>
            <button
              type="button"
              onClick={() => setQuoteIdx((p) => p + 1)}
              title="Sonraki söz"
              aria-label="Sonraki söz"
              className="mcf-quote-next"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </CoachingCard>
      </div>

      <CoachingCard emoji="🧠" title="Bilimsel Çalışma Stratejileri">
        <div className="mcf-strategy-grid">
          {STUDY_STRATEGIES.map((st) => (
            <div key={st.title} className={`mcf-strategy-card is-${st.tone || 'indigo'}`}>
              <strong>{st.title}</strong>
              <p>{st.desc}</p>
            </div>
          ))}
        </div>
      </CoachingCard>

      <CoachingCard emoji="✍️" title="Kişisel Motivasyon Defterim">
        <div className="mcf-form-grid is-2">
          <div className="mcf-field">
            <label className={labelCls}>Bu Haftanın Kişisel Mottosu</label>
            <textarea
              rows={2}
              className={`${inputCls} mcf-textarea`}
              value={motivation.weekQuote || ''}
              onChange={(e) => setMotivation((p) => ({ ...p, weekQuote: e.target.value }))}
              placeholder="Kendime hatırlatmam gereken güç cümlesi..."
            />
          </div>
          <div className="mcf-field">
            <label className={labelCls}>Gurur Duyduğum Başarılarım</label>
            <textarea
              rows={2}
              className={`${inputCls} mcf-textarea`}
              value={motivation.achievements || ''}
              onChange={(e) => setMotivation((p) => ({ ...p, achievements: e.target.value }))}
              placeholder="Son zamanlarda aştığım engeller..."
            />
          </div>
          <div className="mcf-field">
            <label className={labelCls}>Kendime / Koçuma Notum</label>
            <textarea
              rows={2}
              className={`${inputCls} mcf-textarea`}
              value={motivation.selfNote || ''}
              onChange={(e) => setMotivation((p) => ({ ...p, selfNote: e.target.value }))}
              placeholder="Duygularım, hedeflerim, beklentilerim..."
            />
          </div>
          <div className="mcf-field">
            <label className={labelCls}>Hafta Sonu Ödül Sistemim</label>
            <textarea
              rows={2}
              className={`${inputCls} mcf-textarea`}
              value={motivation.rewardSystem || ''}
              onChange={(e) => setMotivation((p) => ({ ...p, rewardSystem: e.target.value }))}
              placeholder="Hedefime ulaşınca kendime vereceğim ödül..."
            />
          </div>
        </div>

        <div className="mcf-form-actions">
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="mcf-btn is-amber"
          >
            <Save size={15} aria-hidden="true" />
            {isSaving ? 'Kaydediliyor...' : 'Motivasyon Notlarını Kaydet'}
          </button>
        </div>
      </CoachingCard>
    </div>
  );
}
