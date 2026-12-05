import React from 'react';
import { Calendar, Check, Plus, Trash2 } from 'lucide-react';
import StatCard from '../../../components/v2/StatCard';
import EmptyState from '../../../components/v2/EmptyState';
import { DAYS, computeHabitStreak, normalizeHabitDays } from '../domain/coachingSelectors';
import { CoachingCard, CoachingTip, inputCls } from './CoachingPrimitives';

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
    <div className="space-y-4">
      <CoachingTip>
        Küçük alışkanlıkları 7 gün üst üste işaretleyerek zinciri kırma! Alışkanlık ismine tıklayıp aylık takvim görünümünü açabilirsin.
      </CoachingTip>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StatCard label="En Uzun Seri" value={`${habitSummary.longestStreak} Gün`} icon="🔥" tone="rose" />
        <StatCard label="Toplam İşaret" value={habitSummary.totalChecks} icon="✅" tone="emerald" />
        <StatCard label="Zinciri Tamamlanan" value={habitSummary.fullWeekCount} icon="🏆" tone="amber" />
      </div>

      <CoachingCard emoji="✨" title="Yeni Alışkanlık Ekle">
        <div className="flex flex-wrap gap-1.5 mb-3">
          {HABIT_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setNewHabitEmoji(em)}
              className={`w-9 h-9 rounded-xl text-base flex items-center justify-center border transition-all cursor-pointer ${
                newHabitEmoji === em
                  ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-950/60 scale-105 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800'
              }`}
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
          className="flex gap-2"
        >
          <input
            className={inputCls}
            value={newHabitName}
            onChange={(e) => setNewHabitName(e.target.value)}
            placeholder="Örn: Günde 30 sayfa kitap oku, 20 soru paragraf çöz..."
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-black inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus size={15} /> Ekle
          </button>
        </form>
      </CoachingCard>

      <CoachingCard emoji="🔥" title="Haftalık Alışkanlık Zincirim">
        {habits.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[11px] font-black uppercase text-slate-400">
                  <th className="py-2.5 pr-3">Alışkanlık</th>
                  {DAYS.map((d) => (
                    <th key={d} className="py-2.5 text-center w-11">
                      {d}
                    </th>
                  ))}
                  <th className="py-2.5 text-center w-16">Seri</th>
                  <th className="py-2.5 text-right w-20">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {habits.map((h) => {
                  const streak = computeHabitStreak(h);
                  const daysArr = normalizeHabitDays(h?.days);
                  return (
                    <tr key={h.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-3 pr-3">
                        <button
                          type="button"
                          onClick={() => onSelectMonthlyHabit(h)}
                          className="inline-flex items-center gap-2 text-left font-extrabold text-sm text-slate-800 dark:text-slate-100 hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer"
                        >
                          <span className="text-base">{h.emoji || '📚'}</span>
                          <span>{h.name}</span>
                        </button>
                      </td>
                      {DAYS.map((d, idx) => {
                        const done = Boolean(daysArr[idx]);
                        return (
                          <td key={d} className="py-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleHabitDay(h.id, idx)}
                              aria-label={`${h.name} - ${d}`}
                              className={`w-8 h-8 rounded-xl inline-flex items-center justify-center border transition-all cursor-pointer ${
                                done
                                  ? 'bg-emerald-500 border-emerald-500 text-white shadow-sm shadow-emerald-500/25'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-transparent hover:border-indigo-400'
                              }`}
                            >
                              <Check size={14} strokeWidth={3} />
                            </button>
                          </td>
                        );
                      })}
                      <td className="py-2 text-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-xs font-black">
                          🔥 {streak}
                        </span>
                      </td>
                      <td className="py-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onSelectMonthlyHabit(h)}
                            title="Aylık Takvim"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
                          >
                            <Calendar size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteHabit(h.id)}
                            title="Sil"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="🔥"
            title="Henüz alışkanlık zinciri oluşturmadın"
            description="Yukarıdan günlük bir rutin ekleyerek zincirini başlatabilirsin."
          />
        )}
      </CoachingCard>
    </div>
  );
}
