import React from 'react';
import { CheckCircle2, Circle, Clock, ListChecks, TreePine, ArrowRight, RotateCcw } from 'lucide-react';
import { formatSecToMinSec } from '../constants/studyRoomConstants';

function SummaryStat({ icon, label, value }) {
  return (
    <div className="focus-summary-stat">
      <span className="focus-summary-stat-icon" aria-hidden="true">
        {icon}
      </span>
      <span className="focus-summary-stat-label">{label}</span>
      <strong className="focus-summary-stat-value">{value}</strong>
    </div>
  );
}

export default React.memo(function StudySessionSummaryModal({
  summary,
  onNewGoal,
  onExit,
}) {
  if (!summary) return null;

  const goal = summary.goal || {};
  const progress = summary.progress || {};
  const goalMet = Boolean(summary.goalMet);
  const targetParts = [];
  if (goal.minutes > 0) targetParts.push(`${goal.minutes} dk`);
  if (goal.questions > 0) targetParts.push(`${goal.questions} soru`);
  if (goal.tests > 0) targetParts.push(`${goal.tests} test`);

  const doneParts = [];
  if (goal.minutes > 0) doneParts.push(`${progress.minutesDone ?? 0} dk`);
  if (goal.questions > 0) doneParts.push(`${progress.questionsDone ?? 0} soru`);
  if (goal.tests > 0) doneParts.push(`${progress.testsDone ?? 0} test`);

  return (
    <div className="focus-confirm-overlay focus-summary-overlay" role="presentation">
      <div
        className={`focus-summary-card${goalMet ? ' is-success' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="focus-summary-title"
      >
        <div className={`focus-summary-icon${goalMet ? ' is-success' : ''}`} aria-hidden="true">
          {goalMet ? <CheckCircle2 size={30} /> : <Clock size={30} />}
        </div>

        <h2 id="focus-summary-title" className="focus-summary-title">
          {goalMet ? 'Hedef tamamlandı! 🎉' : 'Seans bitti'}
        </h2>
        <p className="focus-summary-sub">
          {summary.taskTitle || 'Çalışma seansı'}
        </p>

        <div className="focus-summary-goal-result">
          <span className={`focus-summary-goal-mark${goalMet ? ' is-success' : ' is-pending'}`}>
            {goalMet ? <CheckCircle2 size={15} /> : <Circle size={15} />}
          </span>
          <div className="focus-summary-goal-text">
            <strong>{goalMet ? 'Günlük hedef tamamlandı' : 'Günlük hedef henüz tamamlanmadı'}</strong>
            <span>
              {targetParts.length ? `Hedef: ${targetParts.join(' • ')}` : 'Hedef yok'}
              {doneParts.length ? ` — Şimdi: ${doneParts.join(' • ')}` : ''}
            </span>
          </div>
        </div>

        <div className="focus-summary-stats">
          <SummaryStat
            icon={<Clock size={15} />}
            label="Süre"
            value={formatSecToMinSec(summary.elapsedSeconds || 0)}
          />
          <SummaryStat
            icon={<ListChecks size={15} />}
            label="Soru"
            value={summary.questionsSolved || 0}
          />
          <SummaryStat
            icon={<TreePine size={15} />}
            label="Ağaç"
            value={`${summary.tree?.icon || '🌲'} ${summary.tree?.name || 'Dikildi'}`}
          />
        </div>

        {summary.testResult && (
          <div className="focus-summary-test-result">
            <span>Test sonucu</span>
            <strong>
              {summary.testResult.correctCount ?? 0} doğru • {summary.testResult.wrongCount ?? 0} yanlış
            </strong>
            <small>
              Net {summary.testResult.netScore ?? 0} • %{summary.testResult.scorePct ?? 0} başarı
            </small>
          </div>
        )}

        <div className="focus-summary-actions">
          <button
            type="button"
            className="focus-summary-btn is-primary"
            onClick={onNewGoal}
          >
            <RotateCcw size={15} aria-hidden="true" />
            <span>Yeni Hedef</span>
          </button>
          <button
            type="button"
            className="focus-summary-btn is-ghost"
            onClick={onExit}
          >
            <span>Çıkış</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
});
