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
  BarChart3,
  AlertTriangle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Cell } from 'recharts';
import { getSubjectTheme } from '../../../../config/subjectThemes';

/**
 * Tek çerçeveli, ince ayraçlı ve renk vurgulu Arena ve Analiz sekmesi.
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
  onOpenAddGoal,
  onEditGoal,
  onOpenGamificationModal,
  onOpenManualModal
}) {
  const navigate = useNavigate();

  const recentList = recentSolvedTests.slice(0, 6);
  const badgePreview = unlockedBadges.slice(0, 4);

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
      <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] lg:grid-cols-4 lg:divide-y-0 lg:divide-x">
        <div className="flex items-center justify-between gap-2 bg-indigo-500/[0.06] p-3.5 sm:p-4 lg:flex-col lg:items-start">
          <div className="flex items-center gap-2 text-xs font-medium text-indigo-700 dark:text-indigo-300">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-500/18">
              <Target className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Toplam soru</span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-lg font-semibold tabular-nums text-[var(--color-text)]">
              {totalQuestionsSolved.toLocaleString('tr-TR')}
            </p>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
              +{solvedQuestionsStats.today || 0} bugün
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 bg-emerald-500/[0.06] p-3.5 sm:p-4 lg:flex-col lg:items-start">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/18">
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Genel başarı</span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-lg font-semibold tabular-nums text-[var(--color-text)]">%{overallSuccessRate}</p>
            <span className="text-xs text-[var(--color-text-muted)]">
              {totalCorrect} D · {totalWrong} Y
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 bg-amber-500/[0.06] p-3.5 sm:p-4 lg:flex-col lg:items-start">
          <div className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-300">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/18">
              <Flame className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>Çalışma serin</span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-lg font-semibold tabular-nums text-[var(--color-text)]">{streakDays} gün</p>
            <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300">
              {streakDays > 0 ? `${streakMultiplier}x XP` : 'Seri başlamadı'}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenGamificationModal}
          className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 bg-fuchsia-500/[0.06] p-3.5 text-left transition hover:bg-fuchsia-500/[0.11] sm:p-4 lg:flex-col lg:items-start"
        >
          <div className="flex items-center gap-2 text-xs font-medium text-fuchsia-700 dark:text-fuchsia-300">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-fuchsia-500/18">
              <Trophy className="h-4 w-4" aria-hidden="true" />
            </span>
            <span>
              Seviye {levelInfo.level || 1} · {levelInfo.title || 'Acemi'}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <p className="text-lg font-semibold tabular-nums text-[var(--color-text)]">
              {(levelInfo.totalXp || 0).toLocaleString('tr-TR')} XP
            </p>
            <span className="rounded-full bg-fuchsia-500/15 px-2 py-0.5 text-xs font-medium text-fuchsia-700 dark:text-fuchsia-300">
              {unlockedBadges.length} rozet
            </span>
          </div>
        </button>
      </div>

      <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] lg:grid-cols-12 lg:divide-y-0 lg:divide-x">
        <div className="flex flex-col divide-y divide-[var(--color-border)] lg:col-span-7">
          <section className="p-3.5 sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                  <BarChart3 className="h-4 w-4" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[var(--color-text)]">Son 7 gün soru tempon</h3>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Bu hafta: {solvedQuestionsStats.thisWeek || 0} soru · Bu ay: {solvedQuestionsStats.thisMonth || 0} soru
                  </p>
                </div>
              </div>
              {onOpenManualModal && (
                <button
                  type="button"
                  onClick={onOpenManualModal}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 text-sm font-medium text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300 sm:min-h-[34px] sm:text-xs"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Manuel sonuç ekle</span>
                </button>
              )}
            </div>

            <div className="mt-4 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={last7DaysChart} margin={{ top: 8, right: 6, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 500 }}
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
                      borderRadius: 12,
                      border: '1px solid rgba(148,163,184,0.2)',
                      background: 'rgba(15, 23, 42, 0.94)',
                      color: '#f8fafc',
                      fontSize: 12,
                      fontWeight: 500
                    }}
                    formatter={(value) => [`${value} soru`, 'Çözülen']}
                  />
                  <Bar dataKey="questions" radius={[6, 6, 2, 2]} maxBarSize={36}>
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

          <section className="p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--color-text)]">Derslerin başarı yetkinliği</h3>
              <button
                type="button"
                onClick={() => navigate('/wrong-answers')}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg bg-rose-500/10 px-2.5 text-xs font-medium text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-300 sm:min-h-[28px]"
              >
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Yanlış defteri</span>
              </button>
            </div>

            {subjectPerformance.length === 0 ? (
              <p className="mt-2.5 text-xs text-[var(--color-text-muted)]">
                Test çözdükçe ders bazlı başarı yetkinliğin burada listelenecek.
              </p>
            ) : (
              <div className="mt-3 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] divide-y divide-[var(--color-border)]">
                {subjectPerformance.map((item, idx) => {
                  const theme = getSubjectTheme(item.subject, idx);
                  const SubjectIcon = theme.icon || TrendingUp;
                  const levelLabel =
                    item.total === 0
                      ? 'Veri yok'
                      : item.accuracyPct >= 80
                      ? 'İyi düzey'
                      : item.accuracyPct >= 50
                      ? 'Gelişiyor'
                      : 'Tekrar gerekli';
                  const levelBadge =
                    item.total === 0
                      ? 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'
                      : item.accuracyPct >= 80
                      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                      : item.accuracyPct >= 50
                      ? 'bg-amber-500/12 text-amber-700 dark:text-amber-300'
                      : 'bg-rose-500/12 text-rose-700 dark:text-rose-300';

                  return (
                    <div
                      key={item.subject}
                      style={{ borderLeftWidth: '4px', borderLeftColor: theme.accent || theme.color || '#6366f1' }}
                      className="flex flex-col gap-1.5 p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex min-w-0 items-center gap-2 text-sm font-semibold text-[var(--color-text)]">
                          <span
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white"
                            style={{ background: theme.gradient || theme.accent || '#6366f1' }}
                          >
                            <SubjectIcon className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <span className="truncate">{item.subject}</span>
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className={`rounded-full px-2 py-0.5 text-xs ${levelBadge}`}>{levelLabel}</span>
                          <span className="text-sm font-semibold tabular-nums text-[var(--color-text)]">
                            %{item.accuracyPct}
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${item.total > 0 ? Math.max(6, item.accuracyPct) : 0}%`,
                            background: theme.gradient || theme.accent || '#6366f1'
                          }}
                        />
                      </div>
                      <p className="text-xs text-[var(--color-text-muted)]">
                        {item.correct} doğru · {item.wrong} yanlış ({item.total} soru)
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        <div className="flex flex-col divide-y divide-[var(--color-border)] lg:col-span-5">
          <section className="bg-emerald-500/[0.03] p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--color-text)]">Hedeflerim</h3>
              <div className="flex items-center gap-2">
                {onOpenAddGoal && (
                  <button
                    type="button"
                    onClick={onOpenAddGoal}
                    className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/12 px-2 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-300 sm:min-h-[28px]"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Ekle</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/goals')}
                  className="min-h-[44px] cursor-pointer text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300 sm:min-h-[28px]"
                >
                  Tüm hedefler
                </button>
              </div>
            </div>

            {!goalTrackingData.hasAnyGoals ? (
              <p className="mt-2.5 text-xs text-[var(--color-text-muted)]">
                Henüz eklenmiş bir hedefin yok. Hedefler sayfasından günlük veya haftalık hedef ekleyebilirsin.
              </p>
            ) : (
              <div className="mt-3 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] divide-y divide-[var(--color-border)]">
                {(goalTrackingData.visualGoals || []).slice(0, 4).map((g) => {
                  const pct = g.target > 0 ? Math.min(100, Math.round(((g.effectiveCurrent || 0) / g.target) * 100)) : 0;
                  return (
                    <div
                      key={g.id}
                      onClick={() => onEditGoal?.(g)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onEditGoal?.(g);
                        }
                      }}
                      aria-label={`${g.title} hedefini düzenle veya sil`}
                      className="cursor-pointer border-l-4 border-l-emerald-500 p-3 transition hover:bg-indigo-500/[0.04]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="min-w-0 truncate text-sm font-medium text-[var(--color-text)]">{g.title}</span>
                        <div className="flex shrink-0 items-center gap-2">
                          <span className="text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                            {g.effectiveCurrent}/{g.target}
                          </span>
                          {!g.isAutoTracked && onUpdateGoalProgress && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onUpdateGoalProgress(g.id, 1);
                              }}
                              aria-label={`${g.title} hedefine 1 ekle`}
                              className="inline-flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/12 px-2 text-xs font-medium text-indigo-700 hover:bg-indigo-600 hover:text-white dark:text-indigo-300"
                            >
                              +1
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-emerald-500/15">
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
                    <div key={txtGoal.id || idx} className="px-3 py-2.5 text-xs text-[var(--color-text)] break-words">
                      {txtGoal.text}
                    </div>
                  ))}
              </div>
            )}
          </section>

          <section className="bg-amber-500/[0.03] p-3.5 sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[var(--color-text)]">Rozet vitrini</h3>
              <button
                type="button"
                onClick={onOpenGamificationModal}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-0.5 text-xs font-medium text-fuchsia-700 hover:underline dark:text-fuchsia-300 sm:min-h-[28px]"
              >
                <span>Tümü ({unlockedBadges.length})</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {badgePreview.length === 0 ? (
              <div className="mt-2.5 flex flex-col items-start gap-2">
                <p className="text-xs text-[var(--color-text-muted)]">
                  Test çözdükçe ilk rozetlerin burada görünecek.
                </p>
                <button
                  type="button"
                  onClick={onOpenGamificationModal}
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1 text-xs font-medium text-fuchsia-700 hover:underline dark:text-fuchsia-300 sm:min-h-[28px]"
                >
                  <span>Rozet hedeflerini gör</span>
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {badgePreview.map((badge) => (
                  <button
                    key={badge.id}
                    type="button"
                    onClick={onOpenGamificationModal}
                    className="flex min-h-[44px] min-w-0 cursor-pointer items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.08] p-2.5 text-left transition hover:bg-amber-500/15"
                  >
                    <Trophy className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--color-text)]">{badge.title}</p>
                      <p className="text-xs text-amber-700 dark:text-amber-300">+{badge.xpReward || 0} XP</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      <section className="p-3.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--color-text)]">Son çözülen çalışmalar</h3>
          <button
            type="button"
            onClick={() => navigate('/student/results')}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-0.5 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-300 sm:min-h-[28px]"
          >
            <span>Tüm sonuçlarım</span>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        {recentList.length === 0 ? (
          <div className="mt-3 flex flex-col items-center gap-2 py-4 text-center">
            <Award className="h-6 w-6 text-[var(--color-text-muted)]" aria-hidden="true" />
            <p className="text-xs text-[var(--color-text-muted)]">Henüz değerlendirilmiş test kaydın yok.</p>
          </div>
        ) : (
          <div className="mt-3 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] divide-y divide-[var(--color-border)]">
            {recentList.map((test, idx) => {
              const subject = test.subjectName || test.subject || 'Genel';
              const theme = getSubjectTheme(subject, idx);
              const c = Number(test.correctCount ?? test.totalCorrect ?? 0);
              const w = Number(test.wrongCount ?? test.totalWrong ?? 0);
              const e = Number(test.emptyCount ?? test.totalEmpty ?? 0);
              const tot = c + w + e;
              const pct = tot > 0 ? Math.round((c / tot) * 100) : Number(test.score || 0);
              const scoreStatus = pct >= 80 ? 'Başarılı' : pct >= 50 ? 'Orta' : 'Geliştirilmeli';
              const pctBadge =
                pct >= 80
                  ? 'border-emerald-500/30 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                  : pct >= 50
                  ? 'border-amber-500/30 bg-amber-500/12 text-amber-700 dark:text-amber-300'
                  : 'border-rose-500/30 bg-rose-500/12 text-rose-700 dark:text-rose-300';

              return (
                <div
                  key={test.submissionId || test.id || idx}
                  style={{ borderLeftWidth: '4px', borderLeftColor: theme.accent || theme.color || '#6366f1' }}
                  className="flex flex-col gap-2.5 p-3 transition hover:bg-indigo-500/[0.03] sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className="rounded-full px-2 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: theme.badgeBg || 'rgba(99,102,241,0.14)',
                          color: theme.color || theme.text || '#6366f1'
                        }}
                      >
                        {subject}
                      </span>
                      <span className="text-xs tabular-nums text-[var(--color-text-muted)]">
                        {c} D · {w} Y · {e} B
                      </span>
                      <span className="text-xs text-[var(--color-text-muted)]">· {scoreStatus}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[var(--color-text)] break-words">
                      {test.title || test.testTitle || 'Test çalışması'}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-end">
                    <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold tabular-nums ${pctBadge}`}>
                      %{pct}
                    </span>
                    <button
                      type="button"
                      onClick={() => onReviewRecentTest(test)}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/25 bg-indigo-500/[0.08] px-3 text-sm font-medium text-indigo-700 transition hover:bg-indigo-600 hover:text-white dark:text-indigo-300 sm:min-h-[34px] sm:text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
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