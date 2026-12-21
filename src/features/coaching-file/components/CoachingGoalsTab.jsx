import React from 'react';
import { Plus, RotateCcw, Target, Trash2 } from 'lucide-react';
import { SUBJECTS } from '../domain/coachingSelectors';
import {
  CoachingCard,
  CoachingCheckItem,
  CoachingProgress,
  CoachingStat,
  CoachingTip,
  inputCls,
  labelCls,
} from './CoachingPrimitives';

const PERIOD_STYLES = {
  Günlük: { badge: 'is-emerald', bar: 'is-emerald' },
  Haftalık: { badge: 'is-sky', bar: 'is-sky' },
  Aylık: { badge: 'is-violet', bar: 'is-violet' },
  Özel: { badge: 'is-amber', bar: 'is-amber' },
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
    { key: 'daily', title: 'Günlük Rutinler', emoji: '⚡', items: daily, typeLabel: 'günlük' },
    { key: 'weekly', title: 'Haftalık Görevler', emoji: '🗓️', items: weekly, typeLabel: 'haftalık' },
    { key: 'monthly', title: 'Aylık Büyük Hedefler', emoji: '📅', items: monthly, typeLabel: 'aylık' },
    { key: 'custom', title: 'Özel Hedefler', emoji: '✨', items: custom, typeLabel: 'özel' },
  ];

  return (
    <div className="mcf-stack">
      <CoachingTip>
        Günlük eklediğin ilerlemeler (Soru/Saat/Sayfa) otomatik olarak aynı dersin Haftalık ve Aylık
        sayaçlarına da işlenir.
      </CoachingTip>

      <div className="mcf-stat-grid is-4">
        <CoachingStat
          label="Günlük Rutinler"
          value={`${daily.filter((i) => i.done).length}/${daily.length}`}
          icon="⚡"
          tone="emerald"
        />
        <CoachingStat
          label="Haftalık Görevler"
          value={`${weekly.filter((i) => i.done).length}/${weekly.length}`}
          icon="🗓️"
          tone="sky"
        />
        <CoachingStat
          label="Aylık Hedefler"
          value={`${monthly.filter((i) => i.done).length}/${monthly.length}`}
          icon="📅"
          tone="violet"
        />
        <CoachingStat
          label="Sayısal Sayaçlar"
          value={counterGoals.length}
          subtext="Aktif canlı sayaç"
          icon="🎯"
          tone="amber"
        />
      </div>

      <CoachingCard emoji="➕" title="Yeni Hedef veya Sayaç Ekle">
        <div className="mcf-segment mcf-goal-kind" role="group" aria-label="Hedef türü">
          <button
            type="button"
            onClick={() => setAddKind('gorev')}
            className={`mcf-segment-btn ${addKind === 'gorev' ? 'is-active' : ''}`}
          >
            ✅ Tikli Görev / Alışkanlık
          </button>
          <button
            type="button"
            onClick={() => setAddKind('sayisal')}
            className={`mcf-segment-btn is-violet ${addKind === 'sayisal' ? 'is-active' : ''}`}
          >
            🔢 Sayısal Sayaç (Soru / Saat / Sayfa)
          </button>
        </div>

        <div className="mcf-form-grid is-4">
          <div className="mcf-field">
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
            <div className="mcf-field mcf-span-3 mcf-inline-form">
              <div className="mcf-grow">
                <label className={labelCls}>Görev Başlığı</label>
                <input
                  className={inputCls}
                  value={newGoalText}
                  onChange={(e) => setNewGoalText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddGoalItem()}
                  placeholder="Örn: Her akşam 30 dk paragraf çöz..."
                />
              </div>
              <button type="button" onClick={handleAddGoalItem} className="mcf-btn is-primary">
                <Plus size={15} aria-hidden="true" /> Ekle
              </button>
            </div>
          ) : (
            <>
              <div className="mcf-field">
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
              <div className="mcf-field">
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
              <div className="mcf-field">
                <label className={labelCls}>Hedef Miktar</label>
                <input
                  type="number"
                  min="1"
                  className={inputCls}
                  value={newCounterTarget}
                  onChange={(e) => setNewCounterTarget(e.target.value)}
                />
              </div>
              <div className="mcf-field mcf-span-4 mcf-inline-form">
                <div className="mcf-grow">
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
                  className="mcf-btn is-violet"
                >
                  <Target size={15} aria-hidden="true" /> Sayaç Oluştur
                </button>
              </div>
            </>
          )}
        </div>
      </CoachingCard>

      {counterGoals.length > 0 && (
        <CoachingCard emoji="🔢" title="Canlı Sayısal Sayaçların">
          <div className="mcf-grid-2">
            {counterGoals.map((cg) => {
              const style = PERIOD_STYLES[cg.type] || PERIOD_STYLES.Özel;
              const customVal = groupDeltaInputs[cg.id] ?? '';
              const isDone = Number(cg.current || 0) >= Number(cg.target || 1);
              const steps =
                cg.unit === 'Saat' ? [0.5, 1, 2] : cg.unit === 'Test' ? [1, 2, 5] : [10, 20, 50];
              return (
                <div
                  key={cg.id}
                  className={`mcf-counter-card ${isDone ? 'is-done' : ''}`}
                >
                  <div className="mcf-counter-head">
                    <div className="mcf-counter-copy">
                      <div className="mcf-chip-row">
                        <span className={`mcf-badge ${style.badge}`}>{cg.type}</span>
                        <span className="mcf-badge is-slate">{cg.subject || 'Genel'}</span>
                      </div>
                      <h4>{cg.title}</h4>
                    </div>
                    <div className="mcf-icon-actions">
                      <button
                        type="button"
                        onClick={() => handleResetSingleCounterGoal(cg.id)}
                        title="Sıfırla"
                        aria-label="Sayacı sıfırla"
                        className="mcf-icon-btn is-xs"
                      >
                        <RotateCcw size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCounterGoal(cg.id)}
                        title="Sil"
                        aria-label="Sayacı sil"
                        className="mcf-icon-btn is-xs is-danger"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="mcf-counter-value-row">
                    <strong>
                      {cg.current || 0} <span>/ {cg.target} {cg.unit}</span>
                    </strong>
                    {isDone && <span className="mcf-counter-done">🎉 Hedef Tamam!</span>}
                  </div>

                  <CoachingProgress
                    value={cg.current || 0}
                    max={cg.target || 1}
                    barColor={style.bar}
                  />

                  <div className="mcf-counter-actions">
                    {steps.map((step) => (
                      <button
                        key={step}
                        type="button"
                        onClick={() => handleGroupProgressSubmit(cg.unit, step, cg.type, cg.subject)}
                        className="mcf-step-btn"
                      >
                        +{step}
                      </button>
                    ))}
                    <div className="mcf-counter-custom">
                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={customVal}
                        onChange={(e) =>
                          setGroupDeltaInputs((p) => ({ ...p, [cg.id]: e.target.value }))
                        }
                        placeholder="+"
                        aria-label="Eklenecek miktar"
                        className="mcf-input mcf-delta-input"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          handleGroupProgressSubmit(cg.unit, customVal, cg.type, cg.subject);
                          setGroupDeltaInputs((p) => ({ ...p, [cg.id]: '' }));
                        }}
                        className="mcf-btn is-primary is-xs"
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

      <div className="mcf-grid-2">
        {checklistSections.map((sec) => (
          <CoachingCard key={sec.key} emoji={sec.emoji} title={sec.title}>
            {sec.items.length > 0 ? (
              <div className="mcf-checklist">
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
              <p className="mcf-empty-note">
                Henüz {sec.typeLabel} görev eklenmemiş. Yukarıdaki formdan hızlıca oluşturabilirsin.
              </p>
            )}
          </CoachingCard>
        ))}
      </div>
    </div>
  );
}
