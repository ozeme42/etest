import React from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  FolderPlus,
  Layers,
  Navigation,
  Play,
  Sparkles,
  Target
} from 'lucide-react';
import ProgressRing from './ProgressRing';

export default function AdventureSideCockpit({
  island,
  badges = [],
  isTeacherOrAdmin = false,
  onOpenStage,
  onScrollToStage,
  onOpenBadges,
  onAssignFirstEmpty
}) {
  if (!island) return null;

  const stages = island.stages || [];
  const total = stages.length || 1;
  const mastered = stages.filter((s) => s.level?.key === 'mastered').length;
  const developing = stages.filter((s) => s.level?.key === 'developing').length;
  const weak = stages.filter((s) => s.level?.key === 'weak').length;
  const starting = stages.length - mastered - developing - weak;
  const linkedCount = stages.filter((s) => s.totalTests > 0).length;
  const missingStages = stages.filter((s) => s.totalTests === 0);
  const linkedPct = Math.round((linkedCount / total) * 100);

  const focusStage = island.weakestStage || island.recommendedStage || null;
  const isWeakFocus = Boolean(island.weakestStage);
  const focusPct = focusStage
    ? focusStage.totalTests > 0
      ? Math.round((focusStage.solvedTests / focusStage.totalTests) * 100)
      : focusStage.studyPct || 0
    : 0;

  const unlockedBadges = badges.filter((b) => b.unlocked);
  const previewBadges = [
    ...unlockedBadges,
    ...badges.filter((b) => !b.unlocked)
  ].slice(0, 4);

  return (
    <aside className="space-y-4 lg:sticky lg:top-20">
      {/* Focus Mission Card */}
      {focusStage && (
        <div
          className={`relative overflow-hidden rounded-3xl border p-4 shadow-sm backdrop-blur-sm ${
            isWeakFocus
              ? 'border-rose-500/35 bg-gradient-to-br from-rose-500/12 via-[var(--color-surface)] to-[var(--color-surface)]'
              : `${island.theme.border} bg-gradient-to-br from-[var(--color-surface)] to-[var(--color-surface)]`
          }`}
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                isWeakFocus
                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                  : `${island.theme.softBg} ${island.theme.accentText}`
              }`}
            >
              <Target size={11} />
              {isWeakFocus ? 'Öncelikli Telafi' : 'Sıradaki Görev'}
            </span>
            <span className="text-[11px] font-black text-[var(--color-text-muted)]">
              Adım {focusStage.stepNumber}
            </span>
          </div>

          <div className="flex items-center gap-3.5">
            <ProgressRing
              size={62}
              strokeWidth={6}
              percent={focusPct}
              color={isWeakFocus ? '#f43f5e' : island.theme.trailColor}
            >
              <span className="text-xs font-black text-[var(--color-text)]">%{focusPct}</span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <h3 className="m-0 line-clamp-2 text-sm font-black leading-snug text-[var(--color-text)]">
                {focusStage.shortTitle}
              </h3>
              <p className="m-0 mt-1 text-[11px] font-semibold text-[var(--color-text-muted)]">
                {isWeakFocus
                  ? `Başarı %${focusStage.accuracyPct ?? 0} · Yanlışları kapat + ek test çöz`
                  : focusStage.totalTests > 0
                    ? `${focusStage.solvedTests}/${focusStage.totalTests} test · ${focusStage.studiedCount}/${focusStage.totalSubTopics} konu`
                    : `${focusStage.studiedCount}/${focusStage.totalSubTopics} konu çalışıldı`}
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenStage?.(focusStage.id)}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r px-3.5 py-2 text-xs font-black text-white shadow-sm transition hover:opacity-95 ${
                isWeakFocus ? 'from-rose-500 to-orange-500' : island.theme.gradient
              }`}
            >
              <Play size={12} fill="currentColor" />
              {isWeakFocus ? 'Telafiye Başla' : 'Adımı Aç'}
            </button>
            <button
              type="button"
              onClick={() => onScrollToStage?.(focusStage.id)}
              title="Haritada bul"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] transition hover:border-indigo-400 hover:text-[var(--color-text)]"
            >
              <Navigation size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Mastery Distribution Card */}
      <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${island.theme.softBg} ${island.theme.accentText}`}>
              <Layers size={14} />
            </span>
            <div>
              <h4 className="m-0 text-xs font-black text-[var(--color-text)]">Ustalık Dağılımı</h4>
              <p className="m-0 text-[10px] font-semibold text-[var(--color-text-muted)]">
                {island.name} · {stages.length} adım
              </p>
            </div>
          </div>
          {island.accuracyPct !== null && (
            <span className="rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-black text-indigo-700 dark:text-indigo-300">
              %{island.accuracyPct} ort.
            </span>
          )}
        </div>

        <div className="flex h-2.5 overflow-hidden rounded-full bg-[var(--color-border)]/70">
          {mastered > 0 && (
            <div className="bg-emerald-500 transition-all duration-500" style={{ width: `${(mastered / total) * 100}%` }} />
          )}
          {developing > 0 && (
            <div className="bg-amber-400 transition-all duration-500" style={{ width: `${(developing / total) * 100}%` }} />
          )}
          {weak > 0 && (
            <div className="bg-rose-500 transition-all duration-500" style={{ width: `${(weak / total) * 100}%` }} />
          )}
          {starting > 0 && (
            <div className="bg-sky-400/50 transition-all duration-500" style={{ width: `${(starting / total) * 100}%` }} />
          )}
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
          <div className="flex items-center justify-between rounded-xl bg-emerald-500/[0.08] px-2.5 py-1.5 font-bold">
            <span className="text-emerald-700 dark:text-emerald-300">Ustalık</span>
            <span className="font-black text-[var(--color-text)]">{mastered}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-amber-500/[0.08] px-2.5 py-1.5 font-bold">
            <span className="text-amber-700 dark:text-amber-300">Gelişiyor</span>
            <span className="font-black text-[var(--color-text)]">{developing}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-rose-500/[0.08] px-2.5 py-1.5 font-bold">
            <span className="text-rose-600 dark:text-rose-300">Zayıf</span>
            <span className="font-black text-[var(--color-text)]">{weak}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-sky-500/[0.08] px-2.5 py-1.5 font-bold">
            <span className="text-sky-700 dark:text-sky-300">Başlangıç</span>
            <span className="font-black text-[var(--color-text)]">{starting}</span>
          </div>
        </div>
      </div>

      {/* Badges Preview Card */}
      <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <Award size={14} />
            </span>
            <div>
              <h4 className="m-0 text-xs font-black text-[var(--color-text)]">Rozetler</h4>
              <p className="m-0 text-[10px] font-semibold text-[var(--color-text-muted)]">
                {unlockedBadges.length}/{badges.length} açıldı
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenBadges}
            className="inline-flex items-center gap-0.5 text-[11px] font-black text-indigo-600 hover:underline dark:text-indigo-300"
          >
            Tümü
            <ArrowRight size={12} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {previewBadges.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={onOpenBadges}
              title={`${b.title} — ${b.progressLabel}`}
              className={`flex flex-col items-center gap-1 rounded-2xl border p-2 transition hover:-translate-y-0.5 ${
                b.unlocked
                  ? 'border-amber-400/40 bg-amber-500/10'
                  : 'border-[var(--color-border)] bg-[var(--color-bg)]/50 opacity-60 grayscale'
              }`}
            >
              <span className="text-xl leading-none">{b.icon}</span>
              <span className="w-full truncate text-center text-[9px] font-black text-[var(--color-text)]">
                {b.title.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Teacher Source Health Card */}
      {isTeacherOrAdmin && (
        <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                  missingStages.length === 0
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                }`}
              >
                {missingStages.length === 0 ? <CheckCircle2 size={14} /> : <Sparkles size={14} />}
              </span>
              <h4 className="m-0 text-xs font-black text-[var(--color-text)]">Kaynak Sağlığı</h4>
            </div>
            <span className="text-[11px] font-black text-[var(--color-text)]">%{linkedPct}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--color-border)]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                missingStages.length === 0 ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              style={{ width: `${linkedPct}%` }}
            />
          </div>
          <p className="m-0 mt-2 text-[11px] font-semibold text-[var(--color-text-muted)]">
            {missingStages.length === 0
              ? 'Bu dersteki tüm adımlarda en az 1 kaynak testi bağlı.'
              : `${missingStages.length} adımda henüz kaynak testi yok.`}
          </p>
          {missingStages.length > 0 && (
            <button
              type="button"
              onClick={() => onAssignFirstEmpty?.(missingStages[0])}
              className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-black text-white shadow-xs transition hover:bg-amber-600"
            >
              <FolderPlus size={13} />
              İlk Eksik Adıma Bağla
            </button>
          )}
        </div>
      )}
    </aside>
  );
}