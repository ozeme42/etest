import React from 'react';
import {
  Target,
  Award,
  Flame,
  Trophy,
  Plus,
  ChevronRight,
  Eye,
  TrendingUp,
  CheckCircle2,
  BarChart3,
  AlertTriangle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { getSubjectTheme } from '../../../../config/subjectThemes';

/**
 * Command-center Analytics & Arena tab panel.
 */
export default function AnalyticsTabPanel({
  overallSuccessRate = 0,
  solvedQuestionsStats = {},
  streakDays = 0,
  streakMultiplier = 1,
  levelInfo = {},
  totalQuestionsSolved = 0,
  totalCorrect = 0,
  totalWrong = 0,
  unlockedBadges = [],
  last7DaysChart = [],
  subjectPerformance = [],
  goalTrackingData = {},
  recentSolvedTests = [],
  onReviewRecentTest,
  onUpdateGoalProgress,
  onOpenGamificationModal,
  onOpenManualModal
}) {
  const navigate = useNavigate();

  const recentList = recentSolvedTests.slice(0, 6);
  const badgePreview = unlockedBadges.slice(0, 4);

  return (
    <div className="flex flex-col gap-5">
      {/* Top 4 Bento KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="rounded-[24px] border border-indigo-500/25 bg-gradient-to-br from-indigo-500/12 via-blue-500/6 to-[var(--color-surface)] p-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-sm shadow-indigo-500/25">
              <Target size={16} />
            </span>
            <span className="truncate rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-300">
              +{solvedQuestionsStats.today || 0} bugün
            </span>
          </div>
          <p className="mt-3 truncate text-xs font-bold text-[var(--color-text-muted)]">Toplam Soru</p>
          <p className="mt-0.5 text-xl font-black tabular-nums text-[var(--color-text)] sm:text-2xl">
            {totalQuestionsSolved.toLocaleString('tr-TR')}
          </p>
        </div>

        <div className="rounded-[24px] border border-emerald-500/25 bg-gradient-to-br from-emerald-500/12 via-teal-500/6 to-[var(--color-surface)] p-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-sm shadow-emerald-500/25">
              <TrendingUp size={16} />
            </span>
            <span className="truncate rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-300">
              {totalCorrect}D · {totalWrong}Y
            </span>
          </div>
          <p className="mt-3 truncate text-xs font-bold text-[var(--color-text-muted)]">Genel Başarı</p>
          <p className="mt-0.5 text-xl font-black tabular-nums text-[var(--color-text)] sm:text-2xl">
            %{overallSuccessRate}
          </p>
        </div>

        <div className="rounded-[24px] border border-amber-500/25 bg-gradient-to-br from-amber-500/12 via-orange-500/6 to-[var(--color-surface)] p-4 shadow-sm backdrop-blur-xl">
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-amber-500/25">
              <Flame size={16} />
            </span>
            <span className="truncate rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black text-amber-600 dark:text-amber-300">
              {streakMultiplier}x XP
            </span>
          </div>
          <p className="mt-3 truncate text-xs font-bold text-[var(--color-text-muted)]">Çalışma Serin</p>
          <p className="mt-0.5 text-xl font-black tabular-nums text-[var(--color-text)] sm:text-2xl">
            {streakDays} Gün
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenGamificationModal}
          className="rounded-[24px] border border-fuchsia-500/25 bg-gradient-to-br from-fuchsia-500/12 via-violet-500/8 to-[var(--color-surface)] p-4 text-left shadow-sm backdrop-blur-xl transition duration-200 hover:-translate-y-0.5 hover:border-fuchsia-400/60"
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-violet-600 text-white shadow-sm shadow-fuchsia-500/25">
              <Trophy size={16} />
            </span>
            <span className="truncate rounded-full bg-fuchsia-500/15 px-2.5 py-0.5 text-[10px] font-black text-fuchsia-600 dark:text-fuchsia-300">
              {unlockedBadges.length} Rozet
            </span>
          </div>
          <p className="mt-3 truncate text-xs font-bold text-[var(--color-text-muted)]">
            Sv. {levelInfo.level || 1} · {levelInfo.title || 'Acemi'}
          </p>
          <p className="mt-0.5 truncate text-xl font-black tabular-nums text-[var(--color-text)] sm:text-2xl">
            {(levelInfo.totalXp || 0).toLocaleString('tr-TR')} XP
          </p>
        </button>
      </div>

      {/* Main 2-column Analytics Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left 7 cols: Last 7 Days Chart + Subject Performance */}
        <div className="flex flex-col gap-5 lg:col-span-7">
          {/* 7-day question tempo chart */}
          <section className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-xs">
                  <BarChart3 size={15} />
                </span>
                <div>
                  <h3 className="text-sm font-black text-[var(--color-text)]">Son 7 Gün Soru Tempon</h3>
                  <p className="text-xs font-medium text-[var(--color-text-muted)]">
                    Bu hafta: {solvedQuestionsStats.thisWeek || 0} soru · Bu ay: {solvedQuestionsStats.thisMonth || 0} soru
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenManualModal}
                className="inline-flex items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-extrabold text-indigo-600 transition hover:bg-indigo-500 hover:text-white dark:text-indigo-300"
              >
                <Plus size={13} />
                <span>Manuel Sonuç Ekle</span>
              </button>
            </div>

            <div className="mt-4 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={last7DaysChart} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    allowDecimals={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }}
                    contentStyle={{
                      borderRadius: 14,
                      border: '1px solid rgba(148,163,184,0.2)',
                      background: 'rgba(15, 23, 42, 0.94)',
                      color: '#f8fafc',
                      fontSize: 12,
                      fontWeight: 700
                    }}
                    formatter={(value) => [`${value} soru`, 'Çözülen']}
                  />
                  <Bar dataKey="questions" radius={[8, 8, 4, 4]} maxBarSize={36}>
                    {last7DaysChart.map((entry) => (
                      <Cell
                        key={entry.ymd}
                        fill={entry.isToday ? '#8b5cf6' : entry.questions > 0 ? '#6366f1' : 'rgba(148, 163, 184, 0.25)'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Subject Competency Grid */}
          <section className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-[var(--color-text)]">🎯 Derslerin Başarı Yetkinliği</h3>
              <button
                type="button"
                onClick={() => navigate('/wrong-answers')}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-rose-600 hover:underline dark:text-rose-300"
              >
                <AlertTriangle size={12} />
                <span>Yanlış Defteri</span>
              </button>
            </div>

            {subjectPerformance.length === 0 ? (
              <p className="mt-3 text-xs text-[var(--color-text-muted)]">
                Test çözdükçe ders bazlı başarı yetkinliğin burada listelenecek.
              </p>
            ) : (
              <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3">
                {subjectPerformance.map((item, idx) => {
                  const theme = getSubjectTheme(item.subject, idx);
                  const SubjectIcon = theme.icon || CheckCircle2;
                  return (
                    <div
                      key={item.subject}
                      className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/85 p-3 transition hover:border-indigo-400/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                          style={{ background: theme.gradient || '#6366f1' }}
                        >
                          <SubjectIcon size={15} />
                        </span>
                        <span className="text-base font-black tabular-nums text-[var(--color-text)]">
                          %{item.accuracyPct}
                        </span>
                      </div>
                      <p className="mt-2 truncate text-xs font-black text-[var(--color-text)]">{item.subject}</p>
                      <p className="text-[11px] font-medium text-[var(--color-text-muted)]">
                        {item.correct} D · {item.wrong} Y ({item.total} s)
                      </p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${item.total > 0 ? Math.max(6, item.accuracyPct) : 0}%`,
                            background: theme.gradient || theme.accent || '#6366f1'
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right 5 cols: Goals + Badges */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Goals Widget */}
          <section className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[var(--color-text)]">🏁 Hedeflerim</h3>
              <button
                type="button"
                onClick={() => navigate('/goals')}
                className="text-xs font-extrabold text-indigo-600 hover:underline dark:text-indigo-300"
              >
                Tüm Hedefler →
              </button>
            </div>

            {!goalTrackingData.hasAnyGoals ? (
              <div className="mt-3.5 rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-center">
                <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                  Henüz eklenmiş bir hedefin yok. Hedefler sayfasından günlük veya haftalık hedef ekleyebilirsin.
                </p>
              </div>
            ) : (
              <div className="mt-3.5 space-y-2.5">
                {(goalTrackingData.visualGoals || []).slice(0, 4).map((g) => {
                  const pct = g.target > 0 ? Math.min(100, Math.round(((g.effectiveCurrent || 0) / g.target) * 100)) : 0;
                  return (
                    <div
                      key={g.id}
                      className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-black text-[var(--color-text)]">{g.title}</span>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="text-[11px] font-black tabular-nums text-indigo-600 dark:text-indigo-300">
                            {g.effectiveCurrent} / {g.target}
                          </span>
                          {!g.isAutoTracked && onUpdateGoalProgress && (
                            <button
                              type="button"
                              onClick={() => onUpdateGoalProgress(g.id, 1)}
                              className="rounded-lg bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-black text-indigo-600 hover:bg-indigo-500 hover:text-white dark:text-indigo-300"
                            >
                              +1
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}

                {[...(goalTrackingData.daily || []), ...(goalTrackingData.weekly || [])]
                  .slice(0, 2)
                  .map((txtGoal, idx) => (
                    <div
                      key={txtGoal.id || idx}
                      className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-semibold text-[var(--color-text)]"
                    >
                      ✨ {txtGoal.text}
                    </div>
                  ))}
              </div>
            )}
          </section>

          {/* Badges Showcase */}
          <section className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-[var(--color-text)]">🏅 Rozet Vitrini</h3>
              <button
                type="button"
                onClick={onOpenGamificationModal}
                className="inline-flex items-center gap-0.5 text-xs font-extrabold text-fuchsia-600 hover:underline dark:text-fuchsia-300"
              >
                <span>Tümü ({unlockedBadges.length})</span>
                <ChevronRight size={14} />
              </button>
            </div>

            {badgePreview.length === 0 ? (
              <div className="mt-3.5 rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] p-5 text-center">
                <p className="text-xs font-semibold text-[var(--color-text-muted)]">
                  Test çözdükçe ilk rozetlerin burada parlayacak!
                </p>
                <button
                  type="button"
                  onClick={onOpenGamificationModal}
                  className="mt-2.5 inline-flex items-center gap-1 text-xs font-extrabold text-fuchsia-600 hover:underline dark:text-fuchsia-300"
                >
                  <span>Rozet Hedeflerini Gör</span>
                  <ChevronRight size={13} />
                </button>
              </div>
            ) : (
              <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                {badgePreview.map((badge) => (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={onOpenGamificationModal}
                    className="flex items-center gap-2.5 rounded-2xl border border-amber-500/25 bg-gradient-to-br from-amber-500/12 to-fuchsia-500/6 p-3 text-left transition hover:-translate-y-0.5 hover:border-amber-400/60"
                  >
                    <span className="text-xl leading-none">{badge.icon || '🏆'}</span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-black text-[var(--color-text)]">{badge.title}</p>
                      <p className="text-[10px] font-extrabold text-amber-600 dark:text-amber-300">+{badge.xpReward || 0} XP</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Recent Solved Tests */}
      <section className="rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-black text-[var(--color-text)]">📝 Son Çözülen Çalışmalar</h3>
          <button
            type="button"
            onClick={() => navigate('/student/results')}
            className="inline-flex items-center gap-0.5 text-xs font-extrabold text-indigo-600 hover:underline dark:text-indigo-300"
          >
            <span>Tüm Sonuçlarım</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {recentList.length === 0 ? (
          <div className="mt-3.5 rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] p-6 text-center">
            <Award size={24} className="mx-auto text-[var(--color-text-muted)]" />
            <p className="mt-2 text-xs font-semibold text-[var(--color-text-muted)]">
              Henüz değerlendirilmiş test kaydın yok.
            </p>
          </div>
        ) : (
          <div className="mt-3.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {recentList.map((test, idx) => {
              const subject = test.subjectName || test.subject || 'Genel';
              const theme = getSubjectTheme(subject, idx);
              const c = Number(test.correctCount ?? test.totalCorrect ?? 0);
              const w = Number(test.wrongCount ?? test.totalWrong ?? 0);
              const e = Number(test.emptyCount ?? test.totalEmpty ?? 0);
              const tot = c + w + e;
              const pct = tot > 0 ? Math.round((c / tot) * 100) : Number(test.score || 0);

              return (
                <div
                  key={test.submissionId || test.id || idx}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/85 px-3.5 py-3 transition hover:border-indigo-400/50"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                        style={{
                          backgroundColor: theme.badgeBg || 'rgba(99,102,241,0.14)',
                          color: theme.color || theme.text || '#6366f1'
                        }}
                      >
                        {subject}
                      </span>
                      <span className="text-[11px] font-semibold tabular-nums text-[var(--color-text-muted)]">
                        {c} D · {w} Y · {e} B
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs font-black text-[var(--color-text)] sm:text-sm">
                      {test.title || test.testTitle || 'Test Çalışması'}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-black tabular-nums text-emerald-600 dark:text-emerald-300">
                      %{pct}
                    </span>
                    <button
                      type="button"
                      onClick={() => onReviewRecentTest(test)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)] transition hover:border-indigo-400 hover:text-indigo-500"
                    >
                      <Eye size={13} />
                      <span>İncele</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}