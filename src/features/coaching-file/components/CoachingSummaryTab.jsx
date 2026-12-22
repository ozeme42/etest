import React from 'react';
import { BarChart3, Edit3, Target } from 'lucide-react';
import { formatCleanDate } from '../domain/coachingSelectors';
import { CoachingCard, CoachingProgress, inputCls } from './CoachingPrimitives';

export default function CoachingSummaryTab({
  goals,
  setGoals,
  isEditingLongTermGoal,
  setIsEditingLongTermGoal,
  analytics,
  studentTests,
  totalSolvedQuestions,
  successRate,
  weeklyProgram,
  topicPool,
  dailyLogs,
  mockExams,
  onNavigateTab,
  onOpenRoute,
  onSave,
}) {
  const dailyDone = (goals.daily || []).filter((g) => g.done).length;
  const dailyTotal = (goals.daily || []).length;
  const monthlyDone = (goals.monthly || []).filter((g) => g.done).length;
  const monthlyTotal = (goals.monthly || []).length;

  let weeklyTotalTasks = 0;
  let weeklyDoneTasks = 0;
  const programList = Array.isArray(weeklyProgram)
    ? weeklyProgram
    : weeklyProgram && typeof weeklyProgram === 'object'
    ? Object.values(weeklyProgram).map((arr) => ({ items: Array.isArray(arr) ? arr : [] }))
    : [];
  programList.forEach((dayObj) => {
    const dayTasks = Array.isArray(dayObj?.items) ? dayObj.items : Array.isArray(dayObj) ? dayObj : [];
    weeklyTotalTasks += dayTasks.length;
    weeklyDoneTasks += dayTasks.filter((t) => t?.done).length;
  });

  const topicsDone = (topicPool || []).filter(
    (t) => t.status === 'Tamamlandı' || t.status === 'Öğrenildi'
  ).length;
  const topicsTotal = (topicPool || []).length;

  const topSubjects = (analytics?.subjects || []).slice(0, 5);
  const latestExam = (mockExams || [])[0] || null;
  const recentLogs = (dailyLogs || []).slice(0, 4);

  return (
    <div className="mcf-stack">
      {/* Long-Term Target Hero Card */}
      <section className="mcf-target-hero">
        <div className="mcf-target-top">
          <div className="mcf-target-title-wrap">
            <span className="mcf-target-ico" aria-hidden="true">
              <Target size={19} />
            </span>
            <div className="mcf-target-copy">
              <span className="mcf-target-eyebrow">UZUN VADELİ HEDEF PUSULASI</span>
              <h2>
                {goals.examGoalType || 'LGS 2026'}
                {goals.targetSchool ? ` • ${goals.targetSchool}` : ''}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingLongTermGoal((v) => !v)}
            className="mcf-target-edit-btn"
          >
            <Edit3 size={13} aria-hidden="true" />
            {isEditingLongTermGoal ? 'Kapat' : 'Hedefi Düzenle'}
          </button>
        </div>

        <div className="mcf-target-grid">
          <div className="mcf-target-item">
            <span>Hedef Okul</span>
            <strong>{goals.targetSchool || 'Belirlenmedi'}</strong>
          </div>
          <div className="mcf-target-item">
            <span>Hedef Puan</span>
            <strong>{goals.targetScore || '—'}</strong>
          </div>
          <div className="mcf-target-item">
            <span>Hedef Net</span>
            <strong>{goals.targetNet || '—'}</strong>
          </div>
          <div className="mcf-target-item">
            <span>Sınıf / Dönem</span>
            <strong>
              {goals.gradeClass || '8. Sınıf'} • {goals.gradeTerm || '2025-2026'}
            </strong>
          </div>
        </div>

        {isEditingLongTermGoal && (
          <div className="mcf-target-edit">
            <div className="mcf-fields">
              <div className="mcf-field">
                <label className="mcf-label">Sınav / Amaç</label>
                <input
                  className={inputCls}
                  value={goals.examGoalType || ''}
                  onChange={(e) => setGoals((p) => ({ ...p, examGoalType: e.target.value }))}
                  placeholder="LGS 2026 / YKS"
                />
              </div>
              <div className="mcf-field">
                <label className="mcf-label">Hedef Okul / Bölüm</label>
                <input
                  className={inputCls}
                  value={goals.targetSchool || ''}
                  onChange={(e) => setGoals((p) => ({ ...p, targetSchool: e.target.value }))}
                  placeholder="Fen Lisesi..."
                />
              </div>
              <div className="mcf-field">
                <label className="mcf-label">Hedef Puan</label>
                <input
                  className={inputCls}
                  value={goals.targetScore || ''}
                  onChange={(e) => setGoals((p) => ({ ...p, targetScore: e.target.value }))}
                  placeholder="480"
                />
              </div>
              <div className="mcf-field">
                <label className="mcf-label">Hedef Net</label>
                <input
                  className={inputCls}
                  value={goals.targetNet || ''}
                  onChange={(e) => setGoals((p) => ({ ...p, targetNet: e.target.value }))}
                  placeholder="82"
                />
              </div>
            </div>
            <div className="mcf-target-edit-actions">
              <button
                type="button"
                onClick={() => {
                  onSave();
                  setIsEditingLongTermGoal(false);
                }}
                className="mcf-target-save"
              >
                Hedefi Kaydet
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Question & Test Performance Card */}
      <CoachingCard
        emoji="🎯"
        title="Soru & Test Çözme Performansım"
        subtitle="Canlı platform testleri, denemeler ve günlük çalışma verilerinin özeti"
        actions={
          <div className="mcf-mini-actions">
            <button
              type="button"
              onClick={() => onOpenRoute('/student/gelisim?tab=sonuclar')}
              className="mcf-mini-btn is-indigo"
            >
              Soru Analizi →
            </button>
            <button
              type="button"
              onClick={() => onOpenRoute('/student/gelisim?tab=denemeler')}
              className="mcf-mini-btn is-emerald"
            >
              Denemeler →
            </button>
          </div>
        }
      >
        <div className="mcf-mini-stats">
          <div className="mcf-mini-stat is-indigo">
            <span>Toplam Çözülen</span>
            <strong>{totalSolvedQuestions} Soru</strong>
          </div>
          <div className="mcf-mini-stat is-emerald">
            <span>Genel Başarı</span>
            <strong>%{successRate}</strong>
          </div>
          <div className="mcf-mini-stat is-sky">
            <span>Tamamlanan Test</span>
            <strong>{studentTests.length} Test</strong>
          </div>
          <div className="mcf-mini-stat is-amber">
            <span>Deneme Sayısı</span>
            <strong>{(mockExams || []).length} Deneme</strong>
          </div>
        </div>

        {topSubjects.length > 0 ? (
          <div className="mcf-subject-list">
            {topSubjects.map((subj) => (
              <div key={subj.name} className="mcf-subject-row">
                <div className="mcf-subject-head">
                  <span className="mcf-subject-name">{subj.name}</span>
                  <span className="mcf-subject-meta">
                    %{subj.avg || subj.score || 0} • {subj.total || 0} Soru
                  </span>
                </div>
                <CoachingProgress
                  value={subj.avg || subj.score || 0}
                  max={100}
                  barColor="is-indigo"
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="mcf-empty-note">
            Henüz ders bazlı test çözümü görünmüyor. İlk testini çözdüğünde ders başarı çubukların burada
            canlanacak!
          </p>
        )}
      </CoachingCard>

      {/* 4 Goal Progress Cards */}
      <div className="mcf-goal-cards">
        <div className="mcf-goal-card is-violet">
          <div className="mcf-goal-card-head">
            <span className="mcf-goal-ico" aria-hidden="true">
              📅
            </span>
            <span>Aylık Hedefler</span>
          </div>
          <strong className="mcf-goal-value">
            {monthlyDone} / {monthlyTotal} Tamam
          </strong>
          <CoachingProgress
            value={monthlyDone}
            max={Math.max(1, monthlyTotal)}
            barColor="is-violet"
            label="İlerleme"
          />
        </div>

        <div className="mcf-goal-card is-sky">
          <div className="mcf-goal-card-head">
            <span className="mcf-goal-ico" aria-hidden="true">
              🗓️
            </span>
            <span>Haftalık Program</span>
          </div>
          <strong className="mcf-goal-value">
            {weeklyDoneTasks} / {weeklyTotalTasks} Görev
          </strong>
          <CoachingProgress
            value={weeklyDoneTasks}
            max={Math.max(1, weeklyTotalTasks)}
            barColor="is-sky"
            label="Haftalık"
          />
        </div>

        <div className="mcf-goal-card is-emerald">
          <div className="mcf-goal-card-head">
            <span className="mcf-goal-ico" aria-hidden="true">
              ⚡
            </span>
            <span>Günlük Rutinler</span>
          </div>
          <strong className="mcf-goal-value">
            {dailyDone} / {dailyTotal} Rutin
          </strong>
          <CoachingProgress
            value={dailyDone}
            max={Math.max(1, dailyTotal)}
            barColor="is-emerald"
            label="Bugün"
          />
        </div>

        <div className="mcf-goal-card is-amber">
          <div className="mcf-goal-card-head">
            <span className="mcf-goal-ico" aria-hidden="true">
              📚
            </span>
            <span>Konu Tamamlama</span>
          </div>
          <strong className="mcf-goal-value">
            {topicsDone} / {topicsTotal} Konu
          </strong>
          <CoachingProgress
            value={topicsDone}
            max={Math.max(1, topicsTotal)}
            barColor="is-amber"
            label="Müfredat"
          />
        </div>
      </div>

      {/* Bottom 2-column summary: Recent Logs & Latest Exam */}
      <div className="mcf-two-col">
        <CoachingCard
          emoji="⏱️"
          title="Son Çalışma Kayıtların"
          actions={
            <button
              type="button"
              onClick={() => onNavigateTab('calisma')}
              className="mcf-link-btn"
            >
              Tümünü Gör →
            </button>
          }
        >
          {recentLogs.length > 0 ? (
            <div className="mcf-log-mini-list">
              {recentLogs.map((log) => (
                <div key={log.id} className="mcf-log-mini">
                  <div className="mcf-log-mini-main">
                    <strong>
                      {log.subject} • {log.activity}
                    </strong>
                    <span>{formatCleanDate(log.date)}</span>
                  </div>
                  <div className="mcf-log-mini-right">
                    <strong>{log.durationHours || 0} sa</strong>
                    <span>{log.questions || 0} soru</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mcf-empty-note">
              Henüz çalışma kaydı girilmedi. Çalışmalar sekmesinden hızlıca ekleyebilirsin.
            </p>
          )}
        </CoachingCard>

        <CoachingCard
          emoji="📊"
          title="Son Deneme Özeti"
          actions={
            <button
              type="button"
              onClick={() => onNavigateTab('denemeler')}
              className="mcf-link-btn is-amber"
            >
              Deneme Grafiği →
            </button>
          }
        >
          {latestExam ? (
            <div className="mcf-exam-brief">
              <div className="mcf-exam-brief-top">
                <strong>{latestExam.title || 'Deneme Sınavı'}</strong>
                <span className="mcf-pill is-amber">{latestExam.totalNet ?? 0} Net</span>
              </div>
              <p className="mcf-muted-line">
                {formatCleanDate(latestExam.examDate || latestExam.createdAt)} •{' '}
                {latestExam.examType || 'Deneme'}
              </p>
              <div className="mcf-exam-brief-stats">
                <span className="is-green">{latestExam.totalCorrect || 0} Doğru</span>
                <span className="is-rose">{latestExam.totalWrong || 0} Yanlış</span>
                <span className="is-slate">{latestExam.totalEmpty || 0} Boş</span>
              </div>
            </div>
          ) : (
            <div className="mcf-empty-inline">
              <BarChart3 size={18} aria-hidden="true" />
              <span>Henüz deneme kaydın yok. Denemeler sekmesinden sonuç girebilirsin.</span>
            </div>
          )}
        </CoachingCard>
      </div>
    </div>
  );
}
