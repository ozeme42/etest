import React, { useEffect, useState } from 'react';
import { Target, Pencil, Minus, Plus, Check, X, Flame } from 'lucide-react';
import {
  DAILY_GOAL_LIMITS,
  clampGoalValue,
  normalizeDailyGoal,
} from '../domain/dailyGoal';

const GOAL_ROWS = [
  { key: 'minutes', label: 'Süre', icon: '⏱️' },
  { key: 'questions', label: 'Soru', icon: '🎯' },
  { key: 'tests', label: 'Test', icon: '📝' },
];

function GoalBar({ label, done, target, unit }) {
  const hasTarget = target > 0;
  const pct = hasTarget ? Math.min(100, Math.max(0, Math.round((done / target) * 100))) : 0;
  const shownDone = hasTarget ? Math.min(done, target) : done;

  return (
    <div className="focus-goal-bar">
      <div className="focus-goal-bar-top">
        <span className="focus-goal-bar-label">{label}</span>
        <span className="focus-goal-bar-value">
          {hasTarget ? `${shownDone}/${target}` : `${done}`}
          <small> {hasTarget ? unit : ''}</small>
        </span>
      </div>
      <div
        className={`focus-goal-progress-track${hasTarget ? '' : ' is-untracked'}`}
        role="progressbar"
        aria-label={`${label} hedefi`}
        aria-valuemin={0}
        aria-valuemax={hasTarget ? target : Math.max(done, 1)}
        aria-valuenow={hasTarget ? shownDone : done}
      >
        <div className="focus-goal-progress-fill" style={{ width: `${hasTarget ? pct : 0}%` }} />
      </div>
    </div>
  );
}

export default React.memo(function DailyGoalCard({
  goal,
  progress,
  streak = 0,
  isComplete = false,
  editing = false,
  suggestedGoal = null,
  onEditingChange,
  onSaveGoal,
}) {
  const [draft, setDraft] = useState(() => normalizeDailyGoal(goal));

  useEffect(() => {
    if (editing) setDraft(normalizeDailyGoal(goal));
  }, [editing, goal]);

  const safeGoal = goal || normalizeDailyGoal({});
  const safeProgress = progress || {
    minutesDone: 0,
    questionsDone: 0,
    testsDone: 0,
    remainingMinutes: safeGoal.minutes,
    remainingQuestions: safeGoal.questions,
    remainingTests: safeGoal.tests,
  };

  const remainingQuestions = Math.max(0, safeGoal.questions - safeProgress.questionsDone);
  const estimatedRemainingMinutes =
    safeGoal.questions > 0
      ? Math.round((safeGoal.minutes * remainingQuestions) / safeGoal.questions)
      : Math.max(0, safeGoal.minutes - safeProgress.minutesDone);

  let statusText = '';
  if (safeGoal.questions > 0) {
    statusText = `${safeProgress.questionsDone}/${safeGoal.questions} soru • hedefe ${remainingQuestions} soru kaldı • tahmini ${estimatedRemainingMinutes} dk`;
  } else {
    statusText = `${safeProgress.minutesDone}/${safeGoal.minutes} dk • hedefe ${Math.max(0, safeGoal.minutes - safeProgress.minutesDone)} dk kaldı`;
  }
  if (safeGoal.tests > 0) {
    const remainingTests = Math.max(0, safeGoal.tests - safeProgress.testsDone);
    statusText += remainingTests > 0 ? ` • ${remainingTests} test` : ' • testler tamam';
  }

  const adjustDraft = (key, direction) => {
    const limits = DAILY_GOAL_LIMITS[key];
    setDraft((prev) => ({
      ...prev,
      [key]: clampGoalValue(key, Number(prev[key] || 0) + direction * limits.uiStep),
    }));
  };

  const handleSave = () => {
    onSaveGoal?.(normalizeDailyGoal(draft));
  };

  return (
    <section
      className={`focus-goal-card${isComplete ? ' is-complete' : ''}${editing ? ' is-editing' : ''}`}
      aria-label="Bugünün hedefi"
    >
      <div className="focus-goal-head">
        <div className="focus-goal-title-group">
          <span className="focus-goal-icon" aria-hidden="true">
            {isComplete ? <Check size={16} /> : <Target size={16} />}
          </span>
          <div className="focus-goal-head-text">
            <span className="focus-goal-kicker">Bugünün hedefi</span>
            <span className="focus-goal-title">
              {isComplete ? 'Hedef tamamlandı! 🎉' : `${safeGoal.minutes} dk • ${safeGoal.questions} soru${safeGoal.tests > 0 ? ` • ${safeGoal.tests} test` : ''}`}
            </span>
          </div>
        </div>

        <div className="focus-goal-head-right">
          {streak > 0 && (
            <span className="focus-goal-streak" title="Üst üste hedef tamamlanan gün">
              <Flame size={12} aria-hidden="true" />
              {streak} gün
            </span>
          )}
          {!editing && (
            <button
              type="button"
              className="focus-goal-edit-btn"
              onClick={() => onEditingChange?.(true)}
              aria-label="Günlük hedefi düzenle"
            >
              <Pencil size={12} aria-hidden="true" />
              <span>Düzenle</span>
            </button>
          )}
        </div>
      </div>

      {!editing ? (
        <>
          <div className="focus-goal-bars">
            <GoalBar
              label="Süre"
              done={safeProgress.minutesDone}
              target={safeGoal.minutes}
              unit="dk"
            />
            <GoalBar
              label="Soru"
              done={safeProgress.questionsDone}
              target={safeGoal.questions}
              unit="soru"
            />
            <GoalBar
              label="Test"
              done={safeProgress.testsDone}
              target={safeGoal.tests}
              unit="test"
            />
          </div>
          <p className="focus-goal-status" aria-live="polite">
            {statusText}
          </p>
        </>
      ) : (
        <div className="focus-goal-editor">
          {GOAL_ROWS.map((row) => {
            const limits = DAILY_GOAL_LIMITS[row.key];
            return (
              <div className="focus-goal-edit-row" key={row.key}>
                <span className="focus-goal-edit-label">
                  <span aria-hidden="true">{row.icon}</span>
                  {row.label}
                </span>
                <div className="focus-goal-stepper">
                  <button
                    type="button"
                    className="focus-goal-step-btn"
                    onClick={() => adjustDraft(row.key, -1)}
                    disabled={Number(draft[row.key]) <= limits.min}
                    aria-label={`${row.label} hedefini azalt`}
                  >
                    <Minus size={14} />
                  </button>
                  <span className="focus-goal-step-value">
                    {draft[row.key]}
                    <small> {limits.unit}</small>
                  </span>
                  <button
                    type="button"
                    className="focus-goal-step-btn"
                    onClick={() => adjustDraft(row.key, 1)}
                    disabled={Number(draft[row.key]) >= limits.max}
                    aria-label={`${row.label} hedefini artır`}
                  >
                    <Plus size={14} />
                  </button>
                </div>
              </div>
            );
          })}

          {suggestedGoal && (
            <button
              type="button"
              className="focus-goal-suggest"
              onClick={() => setDraft(normalizeDailyGoal(suggestedGoal))}
            >
              ✨ Öneriyi kullan: {suggestedGoal.minutes} dk • {suggestedGoal.questions} soru
              {suggestedGoal.tests > 0 ? ` • ${suggestedGoal.tests} test` : ''}
            </button>
          )}

          <div className="focus-goal-edit-actions">
            <button
              type="button"
              className="focus-goal-btn is-ghost"
              onClick={() => onEditingChange?.(false)}
            >
              <X size={14} aria-hidden="true" />
              <span>Vazgeç</span>
            </button>
            <button type="button" className="focus-goal-btn is-primary" onClick={handleSave}>
              <Check size={14} aria-hidden="true" />
              <span>Kaydet</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
});
