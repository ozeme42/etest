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
  const safeQuote = filteredQuotes[quoteIdx % Math.max(1, filteredQuotes.length)] || MOTIVATION_QUOTES[0];

  return (
    <div className="space-y-4">
      {/* Level & XP Hero */}
      <div className="rounded-2xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-5 sm:p-6 text-white shadow-lg shadow-amber-500/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-2xl">
              🏆
            </div>
            <div>
              <div className="text-xs font-black uppercase tracking-wider text-amber-100">
                SEVİYE {xpData.level} • KOÇLUK DENEYİMİ
              </div>
              <h2 className="text-xl sm:text-2xl font-black">{xpData.title}</h2>
            </div>
          </div>
          <div className="rounded-xl bg-white/20 backdrop-blur px-4 py-2 text-right">
            <div className="text-[11px] font-bold text-amber-100">Toplam XP</div>
            <div className="text-lg font-black">{xpData.score} XP</div>
          </div>
        </div>
        <div className="mt-4">
          <div className="flex justify-between text-xs font-black text-amber-100 mb-1">
            <span>Sonraki seviyeye ilerleme</span>
            <span>{xpData.xpInLevel} / 250 XP (%{xpData.nextLevelPct})</span>
          </div>
          <div className="h-2.5 rounded-full bg-white/25 overflow-hidden">
            <div className="h-full rounded-full bg-white transition-all" style={{ width: `${xpData.nextLevelPct}%` }} />
          </div>
        </div>
      </div>

      {/* Daily Mini Victory Quest + Smart Coach */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CoachingCard emoji="⚡" title="Günün Mini Zafer Görevi">
          <p className="text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 mb-3">
            Bugün en zorlandığın konudan sadece 15 dakika odaklanıp 10 soru çözerek irade kasını güçlendir!
          </p>
          <button
            type="button"
            onClick={toggleDailyQuest}
            className={`w-full py-3 rounded-xl font-black text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
              dailyQuestDone
                ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100'
            }`}
          >
            <CheckCircle2 size={18} />
            {dailyQuestDone ? 'Bugünün Mini Görevi Tamamlandı! (+50 Moral)' : 'Görevi Tamamlandı Olarak İşaretle'}
          </button>
        </CoachingCard>

        <CoachingCard emoji="✨" title="İlham & Motto İstasyonu">
          <div className="flex flex-wrap gap-1.5 mb-3">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedQuoteCategory(cat);
                  setQuoteIdx(0);
                }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer ${
                  selectedQuoteCategory === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/50 dark:to-violet-950/50 border border-indigo-100 dark:border-indigo-900/60 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="font-black text-sm text-slate-800 dark:text-slate-100">“{safeQuote.quote}”</p>
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 mt-1">— {safeQuote.author}</p>
            </div>
            <button
              type="button"
              onClick={() => setQuoteIdx((p) => p + 1)}
              title="Sonraki söz"
              className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 shrink-0 cursor-pointer"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </CoachingCard>
      </div>

      {/* Study Strategies */}
      <CoachingCard emoji="🧠" title="Bilimsel Çalışma Stratejileri">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {STUDY_STRATEGIES.map((st) => (
            <div
              key={st.title}
              className="rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 p-3.5"
            >
              <div className="font-black text-sm text-slate-800 dark:text-slate-100 mb-1">{st.title}</div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400 leading-relaxed">{st.desc}</p>
            </div>
          ))}
        </div>
      </CoachingCard>

      {/* Personal Reflection Fields */}
      <CoachingCard emoji="✍️" title="Kişisel Motivasyon Defterim">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className={labelCls}>Bu Haftanın Kişisel Mottosu</label>
            <textarea
              rows={2}
              className={inputCls}
              value={motivation.weekQuote || ''}
              onChange={(e) => setMotivation((p) => ({ ...p, weekQuote: e.target.value }))}
              placeholder="Kendime hatırlatmam gereken güç cümlesi..."
            />
          </div>
          <div>
            <label className={labelCls}>Gurur Duyduğum Başarılarım</label>
            <textarea
              rows={2}
              className={inputCls}
              value={motivation.achievements || ''}
              onChange={(e) => setMotivation((p) => ({ ...p, achievements: e.target.value }))}
              placeholder="Son zamanlarda aştığım engeller..."
            />
          </div>
          <div>
            <label className={labelCls}>Kendime / Koçuma Notum</label>
            <textarea
              rows={2}
              className={inputCls}
              value={motivation.selfNote || ''}
              onChange={(e) => setMotivation((p) => ({ ...p, selfNote: e.target.value }))}
              placeholder="Duygularım, hedeflerim, beklentilerim..."
            />
          </div>
          <div>
            <label className={labelCls}>Hafta Sonu Ödül Sistemim</label>
            <textarea
              rows={2}
              className={inputCls}
              value={motivation.rewardSystem || ''}
              onChange={(e) => setMotivation((p) => ({ ...p, rewardSystem: e.target.value }))}
              placeholder="Hedefime ulaşınca kendime vereceğim ödül..."
            />
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            disabled={isSaving}
            onClick={onSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-black shadow-md shadow-amber-500/20 cursor-pointer disabled:opacity-60"
          >
            <Save size={15} /> {isSaving ? 'Kaydediliyor...' : 'Motivasyon Notlarını Kaydet'}
          </button>
        </div>
      </CoachingCard>
    </div>
  );
}
