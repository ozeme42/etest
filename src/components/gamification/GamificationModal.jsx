import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Sparkles,
  CheckCircle2,
  Lock,
  Check,
  ChevronLeft,
  Flame,
  Star,
  Crown,
  Coins,
  Info
} from 'lucide-react';
import {
  computeStudentGamificationData,
  computeLeaderboard,
  LEVEL_TIERS,
  STREAK_TIERS,
  BADGE_DEFINITIONS,
  XP_RULES_SUMMARY
} from '../../services/gamificationService';

const BADGE_CATEGORIES = [
  { key: 'all', label: 'Tümü' },
  { key: 'subject', label: '📚 Dersler' },
  { key: 'milestone', label: '🏹 Soru Sayısı' },
  { key: 'test', label: '🎯 Test & Kitap' },
  { key: 'accuracy', label: '🎖️ İsabet' },
  { key: 'streak', label: '🔥 Seri' },
  { key: 'study', label: '⏱️ Odak & Harita' },
  { key: 'special', label: '✨ Özel' }
];

export default function GamificationModal({
  student,
  submissions = [],
  homeworks = [],
  books = [],
  bookTests = [],
  mockExams = [],
  studySessions = [],
  coachingProfile = null,
  users = [],
  initialTab = 'xp_breakdown',
  onClose
}) {
  const [activeTab, setActiveTab] = useState(initialTab || 'xp_breakdown');

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [selectedCategory, setSelectedCategory] = useState('all');

  const gamification = useMemo(() => {
    return computeStudentGamificationData({
      studentId: student?.id,
      submissions,
      homeworks,
      books,
      bookTests,
      mockExams,
      studySessions,
      coachingProfile
    });
  }, [student, submissions, homeworks, books, bookTests, mockExams, studySessions, coachingProfile]);

  const leaderboard = useMemo(() => {
    return computeLeaderboard({
      users,
      submissions,
      homeworks,
      books,
      bookTests,
      mockExams,
      studySessions
    });
  }, [users, submissions, homeworks, books, bookTests, mockExams, studySessions]);

  const { levelInfo, streakTierInfo, stats, unlockedBadges, lockedBadges, xp, todayXp = 0, weekXp = 0, xpBreakdown = [] } = gamification;

  const filteredUnlockedBadges = useMemo(() => {
    if (selectedCategory === 'all') return unlockedBadges;
    return unlockedBadges.filter((b) => b.category === selectedCategory);
  }, [unlockedBadges, selectedCategory]);

  const filteredLockedBadges = useMemo(() => {
    if (selectedCategory === 'all') return lockedBadges;
    return lockedBadges.filter((b) => b.category === selectedCategory);
  }, [lockedBadges, selectedCategory]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  const tabs = [
    { key: 'xp_breakdown', label: 'Puan Detayı', icon: '🪙', count: `${xp}`, grad: 'from-emerald-500 to-teal-600' },
    { key: 'badges', label: 'Rozetler', icon: '🏆', count: `${unlockedBadges.length}/${BADGE_DEFINITIONS.length}`, grad: 'from-amber-500 to-orange-500' },
    { key: 'streaks', label: 'Seri', icon: '🔥', count: `${stats.dailyStreak}g`, grad: 'from-rose-500 to-orange-500' },
    { key: 'leaderboard', label: 'Liderlik', icon: '🥇', count: `${leaderboard.length}`, grad: 'from-indigo-500 to-violet-600' },
    { key: 'levels', label: 'Rütbeler', icon: '⭐', count: `${LEVEL_TIERS.length}`, grad: 'from-fuchsia-500 to-purple-600' }
  ];

  return (
    <div
      className="fixed inset-0 z-[99999] flex items-end justify-center bg-slate-950/70 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative flex h-[92dvh] w-full flex-col overflow-hidden rounded-t-[28px] border-t border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] shadow-2xl sm:h-auto sm:max-h-[90vh] sm:max-w-[840px] sm:rounded-[28px] sm:border"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="flex justify-center bg-[var(--color-bg)]/60 pt-2.5 pb-1 sm:hidden">
          <div className="h-1 w-10 rounded-full bg-slate-400/40" />
        </div>

        {/* Hero Modal Header */}
        <div className="relative shrink-0 overflow-hidden border-b border-[var(--color-border)] bg-gradient-to-r from-indigo-500/10 via-violet-500/8 to-amber-500/10 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] sm:hidden"
                aria-label="Geri"
              >
                <ChevronLeft size={18} />
              </button>

              <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-2xl text-white shadow-md shadow-amber-500/25 sm:flex">
                {levelInfo.icon || '🏆'}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="m-0 truncate text-base font-black text-[var(--color-text)] sm:text-lg">
                    Başarılar &amp; Liderlik
                  </h2>
                  <span
                    className="rounded-full bg-[var(--color-surface)] px-2.5 py-0.5 text-[11px] font-black ring-1 ring-[var(--color-border)]"
                    style={{ color: levelInfo.color || '#6366f1' }}
                  >
                    Sv. {levelInfo.level} · {levelInfo.title}
                  </span>
                </div>

                <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs font-bold text-[var(--color-text-muted)]">
                  <span className="tabular-nums text-indigo-600 dark:text-indigo-300">
                    {xp.toLocaleString('tr-TR')} puan
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-300">
                    <Flame size={12} />
                    {stats.dailyStreak} Gün Seri ({streakTierInfo?.multiplier || 1}x)
                  </span>
                </div>

                <div className="mt-2 h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-[var(--color-bg)]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-amber-500 transition-all duration-500"
                    style={{ width: `${Math.max(8, levelInfo.progressPercent || 0)}%` }}
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Kapat"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition hover:border-rose-400 hover:text-rose-500"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Segmented Modal Tabs */}
        <div className="flex shrink-0 gap-1.5 overflow-x-auto border-b border-[var(--color-border)] bg-[var(--color-bg)]/70 p-2 sm:grid sm:grid-cols-5 sm:px-5">
          {tabs.map((t) => {
            const isActive = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition sm:px-2 ${
                  isActive
                    ? `bg-gradient-to-r ${t.grad} text-white shadow-sm`
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]'
                }`}
              >
                <span>{t.icon}</span>
                <span className="hidden truncate sm:inline">{t.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${
                    isActive ? 'bg-white/25 text-white' : 'bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          {/* ════ TAB 0: XP BREAKDOWN ════ */}
          {activeTab === 'xp_breakdown' && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.08] p-3.5">
                  <div className="text-xs font-medium text-[var(--color-text-muted)]">Toplam puan</div>
                  <div className="mt-1 text-lg font-extrabold tabular-nums text-indigo-600 dark:text-indigo-300">
                    {xp.toLocaleString('tr-TR')} puan
                  </div>
                </div>
                <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.08] p-3.5">
                  <div className="text-xs font-medium text-[var(--color-text-muted)]">Bugün kazanılan</div>
                  <div className="mt-1 text-lg font-extrabold tabular-nums text-emerald-600 dark:text-emerald-300">
                    +{todayXp.toLocaleString('tr-TR')} puan
                  </div>
                </div>
                <div className="rounded-2xl border border-sky-500/25 bg-sky-500/[0.08] p-3.5">
                  <div className="text-xs font-medium text-[var(--color-text-muted)]">Bu hafta</div>
                  <div className="mt-1 text-lg font-extrabold tabular-nums text-sky-600 dark:text-sky-300">
                    +{weekXp.toLocaleString('tr-TR')} puan
                  </div>
                </div>
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.08] p-3.5">
                  <div className="text-xs font-medium text-[var(--color-text-muted)]">Seri çarpanı</div>
                  <div className="mt-1 text-lg font-extrabold tabular-nums text-amber-600 dark:text-amber-300">
                    {streakTierInfo?.multiplier || 1}x puan
                  </div>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
                <div className="flex items-center justify-between gap-2 px-4 py-3">
                  <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--color-text)]">
                    <Coins size={16} className="text-amber-500" />
                    Puanın Nereden Geldi?
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-[var(--color-text-muted)]">
                    Toplam {xp.toLocaleString('tr-TR')} puan
                  </span>
                </div>

                {xpBreakdown.map((item) => {
                  const sharePct = xp > 0 ? Math.round((item.xp / xp) * 100) : 0;
                  const toneColors = {
                    indigo: '#6366f1',
                    sky: '#0284c7',
                    emerald: '#10b981',
                    violet: '#8b5cf6',
                    amber: '#f59e0b',
                    fuchsia: '#d946ef',
                    rose: '#f43f5e'
                  };
                  const barColor = toneColors[item.tone] || '#6366f1';

                  return (
                    <div key={item.key} className="flex flex-col gap-1.5 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-[var(--color-text)]">{item.label}</div>
                          <div className="text-xs text-[var(--color-text-muted)]">{item.detail}</div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="text-sm font-extrabold tabular-nums" style={{ color: barColor }}>
                            +{item.xp.toLocaleString('tr-TR')} puan
                          </div>
                          <div className="text-[11px] tabular-nums text-[var(--color-text-muted)]">
                            %{sharePct} pay
                          </div>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                        <div
                          className="h-full rounded-full transition-[width] duration-300"
                          style={{ width: `${item.xp > 0 ? Math.max(4, sharePct) : 0}%`, backgroundColor: barColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] divide-y divide-[var(--color-border)]">
                <div className="flex items-center gap-2 px-4 py-3">
                  <Info size={15} className="text-indigo-500" />
                  <span className="text-sm font-bold text-[var(--color-text)]">Adil Puanlama Kuralları</span>
                </div>
                <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  {XP_RULES_SUMMARY.map((rule) => (
                    <div key={rule.key} className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] px-4 py-2.5 last:border-b-0">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[var(--color-text)]">{rule.label}</div>
                        <div className="text-[11px] text-[var(--color-text-muted)]">{rule.detail}</div>
                      </div>
                      <span className="shrink-0 rounded-lg bg-indigo-500/12 px-2 py-0.5 text-xs font-bold text-indigo-600 dark:text-indigo-300">
                        {rule.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ════ TAB 1: BADGES ════ */}
          {activeTab === 'badges' && (
            <div className="flex flex-col gap-5">
              {/* Category Filter Chips */}
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {BADGE_CATEGORIES.map((cat) => {
                  const isSel = selectedCategory === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setSelectedCategory(cat.key)}
                      className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition ${
                        isSel
                          ? 'border-indigo-500 bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                          : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              {/* Unlocked Badges */}
              <div>
                <div className="mb-2.5 flex items-center gap-1.5">
                  <Sparkles size={15} className="text-amber-500" />
                  <h3 className="m-0 text-xs font-black uppercase tracking-wider text-[var(--color-text)]">
                    Kazanılan Rozetler ({filteredUnlockedBadges.length})
                  </h3>
                </div>

                {filteredUnlockedBadges.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)] p-6 text-center">
                    <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
                      Bu kategoride henüz kazanılmış rozetin yok. Test çözerek yeni rozetlerin kilidini açabilirsin! 🎯
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {filteredUnlockedBadges.map((b) => (
                      <div
                        key={b.id}
                        className="flex flex-col justify-between gap-2 rounded-2xl border border-amber-500/35 bg-gradient-to-br from-amber-500/12 via-orange-500/6 to-[var(--color-bg)] p-3.5 shadow-xs"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-2xl leading-none">{b.icon}</span>
                            <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-black text-amber-700 dark:text-amber-300">
                              +{b.xpReward} puan
                            </span>
                          </div>
                          <h4 className="mt-2 text-xs font-black text-[var(--color-text)] sm:text-sm">{b.title}</h4>
                          <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-text-muted)]">{b.desc}</p>
                        </div>
                        <div className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={12} />
                          <span>Tamamlandı</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Locked Badges */}
              <div>
                <div className="mb-2.5 flex items-center gap-1.5">
                  <Lock size={14} className="text-[var(--color-text-muted)]" />
                  <h3 className="m-0 text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                    Kilitli Rozetler ({filteredLockedBadges.length})
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {filteredLockedBadges.map((b) => {
                    const pct = Math.min(100, Math.round((b.progress.current / Math.max(1, b.progress.target)) * 100));
                    return (
                      <div
                        key={b.id}
                        className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/80 p-3.5 opacity-85"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-2xl leading-none grayscale">{b.icon}</span>
                            <span className="rounded-full bg-[var(--color-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)]">
                              +{b.xpReward} puan
                            </span>
                          </div>
                          <h4 className="mt-2 text-xs font-black text-[var(--color-text)] sm:text-sm">{b.title}</h4>
                          <p className="mt-0.5 text-[11px] leading-snug text-[var(--color-text-muted)]">{b.desc}</p>
                        </div>

                        <div>
                          <div className="mb-1 flex justify-between text-[10px] font-extrabold tabular-nums text-[var(--color-text-muted)]">
                            <span>İlerleme</span>
                            <span>{b.progress.current}/{b.progress.target}</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--color-surface)]">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ════ TAB 2: STREAKS ════ */}
          {activeTab === 'streaks' && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-rose-500/10 p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-2xl text-white shadow-md shadow-orange-500/25">
                    🔥
                  </span>
                  <div>
                    <div className="text-lg font-black text-[var(--color-text)]">{stats.dailyStreak} Günlük Seri</div>
                    <div className="text-xs font-semibold text-[var(--color-text-muted)]">
                      Çarpan: <strong className="text-amber-600 dark:text-amber-300">{streakTierInfo?.multiplier}x puan</strong> · Toplam Seri Bonusu: <strong>+{stats.cumulativeStreakBonus || 0} puan</strong>
                    </div>
                  </div>
                </div>

                <span
                  className={`rounded-xl px-3.5 py-2 text-xs font-black text-white shadow-xs ${
                    stats.isTodaySolved
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600'
                      : 'bg-gradient-to-r from-amber-500 to-orange-500'
                  }`}
                >
                  {stats.isTodaySolved ? '✅ Seri Güvende' : '⚡ Bugün Test Çöz!'}
                </span>
              </div>

              <div className="space-y-2.5">
                {STREAK_TIERS.filter((t) => t.minDays > 0).map((t) => {
                  const isReached = stats.dailyStreak >= t.minDays;
                  const isCurrent = streakTierInfo?.minDays === t.minDays;
                  return (
                    <div
                      key={t.minDays}
                      className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 sm:p-4 ${
                        isCurrent
                          ? 'border-amber-500 bg-amber-500/12'
                          : isReached
                            ? 'border-emerald-500/30 bg-emerald-500/8'
                            : 'border-[var(--color-border)] bg-[var(--color-bg)]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{t.icon}</span>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 text-sm font-black text-[var(--color-text)]">
                            <span>{t.title}</span>
                            <span className="rounded-md bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white">
                              {t.multiplier}x
                            </span>
                            <span className="text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
                              +{t.dailyBonusXp} puan/gün
                            </span>
                          </div>
                          <div className="text-xs font-semibold text-[var(--color-text-muted)]">{t.minDays} Gün Seri</div>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isCurrent ? (
                          <span className="rounded-full bg-amber-500/20 px-2.5 py-1 text-[11px] font-black text-amber-700 dark:text-amber-300">
                            Aktif
                          </span>
                        ) : isReached ? (
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                            <Check size={14} /> Açıldı
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-[var(--color-text-muted)]">
                            {t.minDays - stats.dailyStreak}g kaldı
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ════ TAB 3: LEADERBOARD ════ */}
          {activeTab === 'leaderboard' && (
            <div className="flex flex-col gap-4">
              {leaderboard.length >= 3 && (
                <div className="grid grid-cols-3 items-end gap-2.5 pt-2">
                  {/* 2nd */}
                  <div className="flex flex-col items-center rounded-2xl border border-slate-300/60 bg-slate-500/10 p-3 text-center">
                    <span className="text-2xl">🥈</span>
                    <div className="mt-1 w-full truncate text-xs font-black text-[var(--color-text)]">{leaderboard[1].name}</div>
                    <div className="text-[11px] font-extrabold tabular-nums text-[var(--color-text-muted)]">
                      {leaderboard[1].xp.toLocaleString('tr-TR')} puan
                    </div>
                  </div>

                  {/* 1st */}
                  <div className="flex flex-col items-center rounded-2xl border-2 border-amber-400 bg-gradient-to-b from-amber-400/20 to-orange-500/10 p-4 text-center shadow-lg shadow-amber-500/15">
                    <Crown size={24} className="text-amber-500" />
                    <div className="mt-1 w-full truncate text-sm font-black text-amber-600 dark:text-amber-300">
                      {leaderboard[0].name}
                    </div>
                    <div className="text-xs font-black tabular-nums text-amber-700 dark:text-amber-200">
                      {leaderboard[0].xp.toLocaleString('tr-TR')} puan
                    </div>
                  </div>

                  {/* 3rd */}
                  <div className="flex flex-col items-center rounded-2xl border border-orange-400/40 bg-orange-500/10 p-3 text-center">
                    <span className="text-2xl">🥉</span>
                    <div className="mt-1 w-full truncate text-xs font-black text-[var(--color-text)]">{leaderboard[2].name}</div>
                    <div className="text-[11px] font-extrabold tabular-nums text-orange-600 dark:text-orange-300">
                      {leaderboard[2].xp.toLocaleString('tr-TR')} puan
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {leaderboard.map((user, idx) => {
                  const isCurrent = String(user.id) === String(student?.id);
                  return (
                    <div
                      key={user.id}
                      className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 ${
                        isCurrent
                          ? 'border-indigo-500 bg-indigo-500/12'
                          : 'border-[var(--color-border)] bg-[var(--color-bg)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`w-6 shrink-0 text-center text-xs font-black ${
                            idx < 3 ? 'text-amber-500' : 'text-[var(--color-text-muted)]'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-[var(--color-text)] sm:text-sm">
                            {user.name}{' '}
                            {isCurrent && (
                              <span className="ml-1 rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-extrabold text-indigo-600 dark:text-indigo-300">
                                Sen
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-medium text-[var(--color-text-muted)]">
                            {user.levelInfo.icon} Sv.{user.levelInfo.level} · {user.solvedCount} soru
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-right">
                        <div className="text-xs font-black tabular-nums text-indigo-600 dark:text-indigo-300 sm:text-sm">
                          {user.xp.toLocaleString('tr-TR')} puan
                        </div>
                        {user.streak > 0 && (
                          <div className="text-[10px] font-extrabold text-amber-600 dark:text-amber-300">
                            🔥 {user.streak}g
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ════ TAB 4: LEVELS ROADMAP ════ */}
          {activeTab === 'levels' && (
            <div className="space-y-2.5">
              {LEVEL_TIERS.map((tier) => {
                const isCurrent = levelInfo.level === tier.level;
                const isPassed = levelInfo.level > tier.level;
                return (
                  <div
                    key={tier.level}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                      isCurrent
                        ? 'border-indigo-500 bg-indigo-500/12'
                        : 'border-[var(--color-border)] bg-[var(--color-bg)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl shadow-xs"
                        style={{ background: tier.bgGradient }}
                      >
                        {tier.icon}
                      </div>
                      <div>
                        <div className="text-sm font-black text-[var(--color-text)]">
                          {tier.title}{' '}
                          <span className="text-xs font-extrabold" style={{ color: tier.color }}>
                            (Sv. {tier.level})
                          </span>
                        </div>
                        <div className="text-xs font-medium text-[var(--color-text-muted)]">
                          Gereken: <strong className="tabular-nums">{tier.minXp.toLocaleString('tr-TR')} puan</strong>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isCurrent ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black"
                          style={{ color: tier.color, background: `${tier.color}20` }}
                        >
                          <Star size={11} /> Mevcut
                        </span>
                      ) : isPassed ? (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={13} /> Açıldı
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--color-text-muted)]">
                          <Lock size={12} /> Kilitli
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}