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
    <div className="space-y-5">
      {/* Long-Term Target Hero Card */}
      <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 p-5 sm:p-6 text-white shadow-lg shadow-indigo-500/20">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
              <Target size={22} />
            </div>
            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-indigo-100">
                UZUN VADELİ HEDEF PUSULASI
              </span>
              <h2 className="text-xl sm:text-2xl font-black tracking-tight">
                {goals.examGoalType || 'LGS 2026'} {goals.targetSchool ? `• ${goals.targetSchool}` : ''}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsEditingLongTermGoal((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/20 hover:bg-white/30 text-xs font-extrabold backdrop-blur transition-colors cursor-pointer"
          >
            <Edit3 size={14} />
            {isEditingLongTermGoal ? 'Kapat' : 'Hedefi Düzenle'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-white/15 backdrop-blur px-3.5 py-2.5">
            <div className="text-[11px] font-bold text-indigo-100">Hedef Okul</div>
            <div className="text-sm font-black truncate">{goals.targetSchool || 'Belirlenmedi'}</div>
          </div>
          <div className="rounded-xl bg-white/15 backdrop-blur px-3.5 py-2.5">
            <div className="text-[11px] font-bold text-indigo-100">Hedef Puan</div>
            <div className="text-sm font-black">{goals.targetScore || '—'}</div>
          </div>
          <div className="rounded-xl bg-white/15 backdrop-blur px-3.5 py-2.5">
            <div className="text-[11px] font-bold text-indigo-100">Hedef Net</div>
            <div className="text-sm font-black">{goals.targetNet || '—'}</div>
          </div>
          <div className="rounded-xl bg-white/15 backdrop-blur px-3.5 py-2.5">
            <div className="text-[11px] font-bold text-indigo-100">Sınıf / Dönem</div>
            <div className="text-sm font-black truncate">
              {goals.gradeClass || '8. Sınıf'} • {goals.gradeTerm || '2025-2026'}
            </div>
          </div>
        </div>

        {isEditingLongTermGoal && (
          <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white/10 rounded-2xl p-4">
            <div>
              <label className="block text-[11px] font-extrabold text-indigo-100 mb-1">Sınav / Amaç</label>
              <input
                className={inputCls}
                value={goals.examGoalType || ''}
                onChange={(e) => setGoals((p) => ({ ...p, examGoalType: e.target.value }))}
                placeholder="LGS 2026 / YKS"
              />
            </div>
            <div>
              <label className="block text-[11px] font-extrabold text-indigo-100 mb-1">Hedef Okul / Bölüm</label>
              <input
                className={inputCls}
                value={goals.targetSchool || ''}
                onChange={(e) => setGoals((p) => ({ ...p, targetSchool: e.target.value }))}
                placeholder="Fen Lisesi..."
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-extrabold text-indigo-100 mb-1">Hedef Puan</label>
                <input
                  className={inputCls}
                  value={goals.targetScore || ''}
                  onChange={(e) => setGoals((p) => ({ ...p, targetScore: e.target.value }))}
                  placeholder="480"
                />
              </div>
              <div>
                <label className="block text-[11px] font-extrabold text-indigo-100 mb-1">Hedef Net</label>
                <input
                  className={inputCls}
                  value={goals.targetNet || ''}
                  onChange={(e) => setGoals((p) => ({ ...p, targetNet: e.target.value }))}
                  placeholder="82"
                />
              </div>
            </div>
            <div className="sm:col-span-3 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onSave();
                  setIsEditingLongTermGoal(false);
                }}
                className="px-4 py-2 rounded-xl bg-white text-indigo-700 font-black text-xs hover:bg-indigo-50 transition-colors cursor-pointer"
              >
                Hedefi Kaydet
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Question & Test Performance Card */}
      <CoachingCard
        emoji="🎯"
        title="Soru & Test Çözme Performansım"
        subtitle="Canlı platform testleri, denemeler ve günlük çalışma verilerinin özeti"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('soruanaliz')}
              className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 text-xs font-extrabold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors cursor-pointer"
            >
              Soru Analizi
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('testlerim')}
              className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 text-xs font-extrabold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors cursor-pointer"
            >
              Testlerim
            </button>
          </div>
        }
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/60 p-3">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Toplam Çözülen</div>
            <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">{totalSolvedQuestions} Soru</div>
          </div>
          <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/60 p-3">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Genel Başarı</div>
            <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">%{successRate}</div>
          </div>
          <div className="rounded-xl bg-sky-50/70 dark:bg-sky-950/40 border border-sky-100 dark:border-sky-900/60 p-3">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Tamamlanan Test</div>
            <div className="text-xl font-black text-sky-600 dark:text-sky-400">{studentTests.length} Test</div>
          </div>
          <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/60 p-3">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Deneme Sayısı</div>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400">{(mockExams || []).length} Deneme</div>
          </div>
        </div>

        {topSubjects.length > 0 ? (
          <div className="space-y-2.5">
            {topSubjects.map((subj) => (
              <div key={subj.name} className="rounded-xl bg-slate-50 dark:bg-slate-800/60 p-3">
                <div className="flex items-center justify-between text-xs font-extrabold mb-1">
                  <span className="text-slate-700 dark:text-slate-200">{subj.name}</span>
                  <span className="text-indigo-600 dark:text-indigo-400">
                    %{subj.avg || subj.score || 0} • {subj.total || 0} Soru
                  </span>
                </div>
                <CoachingProgress
                  value={subj.avg || subj.score || 0}
                  max={100}
                  barColor="bg-gradient-to-r from-indigo-500 to-violet-500"
                />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Henüz ders bazlı test çözümü görünmüyor. İlk testini çözdüğünde ders başarı çubukların burada canlanacak!
          </p>
        )}
      </CoachingCard>

      {/* 4 Goal Progress Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-extrabold text-violet-600 dark:text-violet-400 mb-1">📅 Aylık Hedefler</div>
          <div className="text-lg font-black text-slate-800 dark:text-slate-100">
            {monthlyDone} / {monthlyTotal} Tamam
          </div>
          <CoachingProgress value={monthlyDone} max={Math.max(1, monthlyTotal)} barColor="bg-violet-500" label="İlerleme" />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-extrabold text-sky-600 dark:text-sky-400 mb-1">🗓️ Haftalık Program</div>
          <div className="text-lg font-black text-slate-800 dark:text-slate-100">
            {weeklyDoneTasks} / {weeklyTotalTasks} Görev
          </div>
          <CoachingProgress value={weeklyDoneTasks} max={Math.max(1, weeklyTotalTasks)} barColor="bg-sky-500" label="Haftalık" />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 mb-1">⚡ Günlük Rutinler</div>
          <div className="text-lg font-black text-slate-800 dark:text-slate-100">
            {dailyDone} / {dailyTotal} Rutin
          </div>
          <CoachingProgress value={dailyDone} max={Math.max(1, dailyTotal)} barColor="bg-emerald-500" label="Bugün" />
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
          <div className="text-xs font-extrabold text-amber-600 dark:text-amber-400 mb-1">📚 Konu Tamamlama</div>
          <div className="text-lg font-black text-slate-800 dark:text-slate-100">
            {topicsDone} / {topicsTotal} Konu
          </div>
          <CoachingProgress value={topicsDone} max={Math.max(1, topicsTotal)} barColor="bg-amber-500" label="Müfredat" />
        </div>
      </div>

      {/* Bottom 2-column summary: Recent Logs & Latest Exam */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <CoachingCard
          emoji="⏱️"
          title="Son Çalışma Kayıtların"
          actions={
            <button
              type="button"
              onClick={() => onNavigateTab('calisma')}
              className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              Tümünü Gör →
            </button>
          }
        >
          {recentLogs.length > 0 ? (
            <div className="space-y-2">
              {recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-extrabold text-slate-800 dark:text-slate-100">
                      {log.subject} • {log.activity}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 font-semibold">
                      {formatCleanDate(log.date)}
                    </div>
                  </div>
                  <div className="text-right font-black text-indigo-600 dark:text-indigo-400">
                    <div>{log.durationHours || 0} sa</div>
                    <div className="text-emerald-600 dark:text-emerald-400">{log.questions || 0} soru</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Henüz çalışma kaydı girilmedi. Çalışmalarım sekmesinden hızlıca ekleyebilirsin.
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
              className="text-xs font-extrabold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
            >
              Deneme Grafiği →
            </button>
          }
        >
          {latestExam ? (
            <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-800/50 p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="font-black text-slate-800 dark:text-slate-100 text-sm">
                  {latestExam.title || 'Deneme Sınavı'}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-500 text-white text-xs font-black">
                  {latestExam.totalNet ?? 0} Net
                </span>
              </div>
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-3">
                {formatCleanDate(latestExam.examDate || latestExam.createdAt)} • {latestExam.examType || 'Deneme'}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs font-black">
                <div className="rounded-lg bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 py-1.5">
                  {latestExam.totalCorrect || 0} Doğru
                </div>
                <div className="rounded-lg bg-rose-500/15 text-rose-700 dark:text-rose-300 py-1.5">
                  {latestExam.totalWrong || 0} Yanlış
                </div>
                <div className="rounded-lg bg-slate-500/15 text-slate-700 dark:text-slate-300 py-1.5">
                  {latestExam.totalEmpty || 0} Boş
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <BarChart3 size={20} className="text-amber-500 shrink-0" />
              <span>Henüz deneme kaydın yok. Deneme Sonuçlarım sekmesinden sonuç girebilirsin.</span>
            </div>
          )}
        </CoachingCard>
      </div>
    </div>
  );
}
