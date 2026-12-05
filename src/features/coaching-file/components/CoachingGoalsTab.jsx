import React from 'react';
import { Plus, RotateCcw, Target, Trash2 } from 'lucide-react';
import StatCard from '../../../components/v2/StatCard';
import { SUBJECTS } from '../domain/coachingSelectors';
import {
  CoachingCard,
  CoachingCheckItem,
  CoachingProgress,
  CoachingTip,
  inputCls,
  labelCls,
} from './CoachingPrimitives';

const PERIOD_STYLES = {
  Günlük: { badge: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300', bar: 'bg-emerald-500' },
  Haftalık: { badge: 'bg-sky-500/15 text-sky-700 dark:text-sky-300', bar: 'bg-sky-500' },
  Aylık: { badge: 'bg-violet-500/15 text-violet-700 dark:text-violet-300', bar: 'bg-violet-500' },
  Özel: { badge: 'bg-amber-500/15 text-amber-700 dark:text-amber-300', bar: 'bg-amber-500' },
};

export default function CoachingGoalsTab({
  goals,
  addKind,
  setAddKind,
  newGoalText,
  setNewGoalText,
  newGoalType,
  setNewGoalType,
  newCounterTitle,
  setNewCounterTitle,
  newCounterTarget,
  setNewCounterTarget,
  newCounterUnit,
  setNewCounterUnit,
  newCounterSubject,
  setNewCounterSubject,
  groupDeltaInputs,
  setGroupDeltaInputs,
  handleAddGoalItem,
  handleToggleGoalItem,
  handleDeleteGoalItem,
  handleAddCounterGoal,
  handleGroupProgressSubmit,
  handleResetSingleCounterGoal,
  handleDeleteCounterGoal,
}) {
  const daily = goals.daily || [];
  const weekly = goals.weekly || [];
  const monthly = goals.monthly || [];
  const custom = goals.custom || [];
  const counterGoals = goals.counterGoals || [];

  const checklistSections = [
    { key: 'daily', title: 'Günlük Rutinler', emoji: '⚡', items: daily, typeLabel: 'Günlük' },
    { key: 'weekly', title: 'Haftalık Görevler', emoji: '🗓️', items: weekly, typeLabel: 'Haftalık' },
    { key: 'monthly', title: 'Aylık Büyük Hedefler', emoji: '📅', items: monthly, typeLabel: 'Aylık' },
    { key: 'custom', title: 'Özel Hedefler', emoji: '✨', items: custom, typeLabel: 'Özel' },
  ];

  return (
    <div className="space-y-4">
      <CoachingTip>
        Günlük eklediğin ilerlemeler (Soru/Saat/Sayfa) otomatik olarak aynı dersin Haftalık ve Aylık sayaçlarına da işlenir.
      </CoachingTip>

      {/* 4 Summary KPI StatCards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label="Günlük Rutinler"
          value={`${daily.filter((i) => i.done).length}/${daily.length}`}
          icon="⚡"
          tone="emerald"
        />
        <StatCard
          label="Haftalık Görevler"
          value={`${weekly.filter((i) => i.done).length}/${weekly.length}`}
          icon="🗓️"
          tone="sky"
        />
        <StatCard
          label="Aylık Hedefler"
          value={`${monthly.filter((i) => i.done).length}/${monthly.length}`}
          icon="📅"
          tone="violet"
        />
        <StatCard
          label="Sayısal Sayaçlar"
          value={counterGoals.length}
          subtext="Aktif canlı sayaç"
          icon="🎯"
          tone="amber"
        />
      </div>

      {/* Unified Goal Creator */}
      <CoachingCard emoji="➕" title="Yeni Hedef veya Sayaç Ekle">
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            type="button"
            onClick={() => setAddKind('gorev')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              addKind === 'gorev'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            ✅ Tikli Görev / Alışkanlık Hedefi
          </button>
          <button
            type="button"
            onClick={() => setAddKind('sayisal')}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              addKind === 'sayisal'
                ? 'bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            🔢 Sayısal Sayaç Hedefi (Soru / Saat / Sayfa)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-3">
          <div>
            <label className={labelCls}>Periyot</label>
            <select
              className={inputCls}
              value={newGoalType}
              onChange={(e) => setNewGoalType(e.target.value)}
            >
              <option value="Günlük">Günlük</option>
              <option value="Haftalık">Haftalık</option>
              <option value="Aylık">Aylık</option>
              <option value="Özel">Özel (Kalıcı)</option>
            </select>
          </div>

          {addKind === 'gorev' ? (
            <div className="sm:col-span-3 flex items-end gap-2">
              <div className="flex-1">
                <label className={labelCls}>Görev Başlığı</label>
                <input
                  className={inputCls}
                  value={newGoalText}
                  onChange={(e) => setNewGoalText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddGoalItem()}
                  placeholder="Örn: Her akşam 30 dk paragraf çöz..."
                />
              </div>
              <button
                type="button"
                onClick={handleAddGoalItem}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Plus size={15} /> Ekle
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className={labelCls}>Ders</label>
                <select
                  className={inputCls}
                  value={newCounterSubject}
                  onChange={(e) => setNewCounterSubject(e.target.value)}
                >
                  <option value="Genel">Genel</option>
                  {SUBJECTS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Birim</label>
                <select
                  className={inputCls}
                  value={newCounterUnit}
                  onChange={(e) => setNewCounterUnit(e.target.value)}
                >
                  <option value="Soru">Soru</option>
                  <option value="Saat">Saat</option>
                  <option value="Sayfa">Sayfa</option>
                  <option value="Test">Test</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Hedef Miktar</label>
                <input
                  type="number"
                  min="1"
                  className={inputCls}
                  value={newCounterTarget}
                  onChange={(e) => setNewCounterTarget(e.target.value)}
                />
              </div>
              <div className="sm:col-span-4 flex items-end gap-2">
                <div className="flex-1">
                  <label className={labelCls}>Sayaç Başlığı (İsteğe Bağlı)</label>
                  <input
                    className={inputCls}
                    value={newCounterTitle}
                    onChange={(e) => setNewCounterTitle(e.target.value)}
                    placeholder="Örn: Haftalık Matematik Soru Maratonu"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddCounterGoal}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white font-black text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                >
                  <Target size={15} /> Sayaç Oluştur
                </button>
              </div>
            </>
          )}
        </div>
      </CoachingCard>

      {/* Numeric Counter Goals */}
      {counterGoals.length > 0 && (
        <CoachingCard emoji="🔢" title="Canlı Sayısal Sayaçların">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {counterGoals.map((cg) => {
              const style = PERIOD_STYLES[cg.type] || PERIOD_STYLES.Özel;
              const customVal = groupDeltaInputs[cg.id] ?? '';
              const isDone = Number(cg.current || 0) >= Number(cg.target || 1);
              return (
                <div
                  key={cg.id}
                  className={`rounded-2xl border p-4 transition-all ${
                    isDone
                      ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${style.badge}`}>
                          {cg.type}
                        </span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-extrabold">
                          {cg.subject || 'Genel'}
                        </span>
                      </div>
                      <h4 className="font-black text-sm text-slate-800 dark:text-slate-100">{cg.title}</h4>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleResetSingleCounterGoal(cg.id)}
                        title="Sıfırla"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
                      >
                        <RotateCcw size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCounterGoal(cg.id)}
                        title="Sil"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-lg font-black text-indigo-600 dark:text-indigo-400">
                      {cg.current || 0} / {cg.target} {cg.unit}
                    </span>
                    {isDone && <span className="text-xs font-black text-emerald-600 dark:text-emerald-400">🎉 Hedef Tamam!</span>}
                  </div>

                  <CoachingProgress value={cg.current || 0} max={cg.target || 1} barColor={style.bar} />

                  <div className="flex flex-wrap items-center gap-1.5 mt-3">
                    {(cg.unit === 'Saat' ? [0.5, 1, 2] : cg.unit === 'Test' ? [1, 2, 5] : [10, 20, 50]).map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => handleGroupProgressSubmit(cg.unit, step, cg.type, cg.subject)}
                        className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-black text-indigo-600 dark:text-indigo-400 hover:border-indigo-400 cursor-pointer"
                      >
                        +{step}
                      </button>
                    ))}
                    <div className="flex items-center gap-1 ml-auto">
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={customVal}
                        onChange={(e) => setGroupDeltaInputs((p) => ({ ...p, [cg.id]: e.target.value }))}
                        placeholder="+"
                        className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-800 dark:text-slate-100"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          handleGroupProgressSubmit(cg.unit, customVal, cg.type, cg.subject);
                          setGroupDeltaInputs((p) => ({ ...p, [cg.id]: '' }));
                        }}
                        className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-xs font-black cursor-pointer"
                      >
                        Ekle
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CoachingCard>
      )}

      {/* Checklist Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {checklistSections.map((sec) => (
          <CoachingCard key={sec.key} emoji={sec.emoji} title={sec.title}>
            {sec.items.length > 0 ? (
              <div>
                {sec.items.map((item) => (
                  <CoachingCheckItem
                    key={item.id}
                    label={item.text}
                    checked={Boolean(item.done)}
                    onChange={() => handleToggleGoalItem(sec.key, item.id)}
                    onDelete={() => handleDeleteGoalItem(sec.key, item.id)}
                  />
                ))}
              </div>
            ) : (
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 py-3">
                Henüz {sec.typeLabel.toLowerCase()} görev eklenmemiş. Yukarıdaki formdan hızlıca oluşturabilirsin.
              </p>
            )}
          </CoachingCard>
        ))}
      </div>
    </div>
  );
}
