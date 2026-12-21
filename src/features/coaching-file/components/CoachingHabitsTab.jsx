import React from 'react';
import { Calendar, Check, Plus, Trash2 } from 'lucide-react';
import { DAYS, computeHabitStreak, normalizeHabitDays } from '../domain/coachingSelectors';
import {
  CoachingCard,
  CoachingEmpty,
  CoachingStat,
  CoachingTip,
  inputCls,
} from './CoachingPrimitives';

const HABIT_EMOJIS = ['📚', '💧', '🏃', '🧠', '📖', '🎯', '🌅', '✍️', '🧘', '⚡'];

export default function CoachingHabitsTab({
  habits,
  habitSummary,
  newHabitName,
  setNewHabitName,
  newHabitEmoji,
  setNewHabitEmoji,
  handleAddHabit,
  handleToggleHabitDay,
  handleDeleteHabit,
  onSelectMonthlyHabit,
}) {
  return (
    <div className="mcf-stack">
      <CoachingTip>
        Küçük alışkanlıkları 7 gün üst üste işaretleyerek zinciri kırma! Alışkanlık ismine tıklayıp
        aylık takvim görünümünü açabilirsin.
      </CoachingTip>

      <div className="mcf-stat-grid is-3">
        <CoachingStat
          label="En Uzun Seri"
          value={`${habitSummary.longestStreak} Gün`}
          icon="🔥"
          tone="rose"
        />
        <CoachingStat
          label="Toplam İşaret"
          value={habitSummary.totalChecks}
          icon="✅"
          tone="emerald"
        />
        <CoachingStat
          label="Zinciri Tamamlanan"
          value={habitSummary.fullWeekCount}
          icon="🏆"
          tone="amber"
        />
      </div>

      <CoachingCard emoji="✨" title="Yeni Alışkanlık Ekle">
        <div className="mcf-emoji-picker" role="group" aria-label="Alışkanlık simgesi">
          {HABIT_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setNewHabitEmoji(em)}
              aria-pressed={newHabitEmoji === em}
              aria-label={`Simge ${em}`}
              className={`mcf-emoji-btn ${newHabitEmoji === em ? 'is-active' : ''}`}
            >
              {em}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAddHabit();
          }}
          className="mcf-inline-form"
        >
          <input
            className={inputCls}
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
            placeholder="Örn: Günde 30 sayfa kitap oku, 20 soru paragraf çöz..."
          />
          <button type="submit" className="mcf-btn is-primary">
            <Plus size={15} aria-hidden="true" /> Ekle
          </button>
        </form>
      </CoachingCard>

      <CoachingCard emoji="🔥" title="Haftalık Alışkanlık Zincirim">
        {habits.length > 0 ? (
          <div className="mcf-habit-list">
            {habits.map((h) => {
              const streak = computeHabitStreak(h);
              const daysArr = normalizeHabitDays(h?.days);
              return (
                <div key={h.id} className="mcf-habit-card">
                  <div className="mcf-habit-head">
                    <button
                      type="button"
                      onClick={() => onSelectMonthlyHabit(h)}
                      className="mcf-habit-name"
                      title="Aylık takvimi aç"
                    >
                      <span className="mcf-habit-emoji" aria-hidden="true">
                        {h.emoji || '📚'}
                      </span>
                      <span>{h.name}</span>
                    </button>
                    <div className="mcf-habit-head-right">
                      <span className="mcf-badge is-rose">🔥 {streak}</span>
                      <button
                        type="button"
                        onClick={() => onSelectMonthlyHabit(h)}
                        title="Aylık Takvim"
                        aria-label={`${h.name} aylık takvim`}
                        className="mcf-icon-btn is-xs"
                      >
                        <Calendar size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteHabit(h.id)}
                        title="Sil"
                        aria-label={`${h.name} alışkanlığını sil`}
                        className="mcf-icon-btn is-xs is-danger"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="mcf-habit-days">
                    {DAYS.map((d, idx) => {
                      const done = Boolean(daysArr[idx]);
                      return (
                        <div key={d} className="mcf-habit-day">
                          <span className="mcf-habit-day-label">{d}</span>
                          <button
                            type="button"
                            onClick={() => handleToggleHabitDay(h.id, idx)}
                            aria-label={`${h.name} - ${d}`}
                            aria-pressed={done}
                            className={`mcf-habit-day-btn ${done ? 'is-done' : ''}`}
                          >
                            <Check size={14} strokeWidth={3} aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <CoachingEmpty
            icon="🔥"
            title="Henüz alışkanlık zinciri oluşturmadın"
            description="Yukarıdan günlük bir rutin ekleyerek zincirini başlatabilirsin."
          />
        )}
      </CoachingCard>
    </div>
  );
}
