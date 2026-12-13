import React, { useState, useMemo } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarPlus,
  CheckCircle2,
  PlayCircle,
  Scissors,
  Sparkles,
  Target
} from 'lucide-react';
import { EmptyState, StatCard } from '../v2';
import { getSuccessMeta } from '../../utils/dersligPoolHelpers';
import { buildRemedialCandidates } from '../../utils/curriculumCenterHelpers';

const REASON_META = {
  low_score: {
    label: 'Düşük Başarı',
    emoji: '🔴',
    badgeClass: 'border-rose-500/35 bg-rose-500/12 text-rose-600 dark:text-rose-300'
  },
  studied_untested: {
    label: 'Çalışıldı · Test Bekliyor',
    emoji: '🟠',
    badgeClass: 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-300'
  },
  unstudied_with_tests: {
    label: 'Hazır Testi Bekleyen',
    emoji: '🟡',
    badgeClass: 'border-indigo-500/35 bg-indigo-500/12 text-indigo-600 dark:text-indigo-300'
  }
};

export default function RemedialLoopTab({
  enrichedSubjects = [],
  topicStudyMetaMap = {},
  isTeacherPreview = false,
  onOpenStudyModal,
  onOpenPracticeModal,
  onOpenRemedialPlanModal,
  onGoToTeacherRemedials
}) {
  const [thresholdPct, setThresholdPct] = useState(70);
  const [reasonFilter, setReasonFilter] = useState('all'); // 'all' | 'low_score' | 'studied_untested' | 'unstudied_with_tests'
  const [subjectFilter, setSubjectFilter] = useState('all');

  const analysis = useMemo(
    () =>
      buildRemedialCandidates({
        enrichedSubjects,
        topicStudyMetaMap,
        thresholdPct
      }),
    [enrichedSubjects, topicStudyMetaMap, thresholdPct]
  );

  const visibleItems = useMemo(() => {
    return analysis.items.filter((item) => {
      if (reasonFilter !== 'all' && item.reasonType !== reasonFilter) return false;
      if (subjectFilter !== 'all' && item.subject.id !== subjectFilter) return false;
      return true;
    });
  }, [analysis.items, reasonFilter, subjectFilter]);

  return (
    <div className="flex flex-col gap-5">
      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          label={`Düşük Başarı (<%${thresholdPct})`}
          value={analysis.counts.lowScore}
          subtext="Ek konu + telafi testi önerilir"
          icon={<AlertTriangle size={16} />}
          tone="rose"
        />
        <StatCard
          label="Çalışıldı · Test Bekliyor"
          value={analysis.counts.studiedUntested}
          subtext="Soru bankasından pekiştirme"
          icon={<Target size={16} />}
          tone="amber"
        />
        <StatCard
          label="Hazır Testi Olan"
          value={analysis.counts.unstudiedWithTests}
          subtext="Çözülmemiş eşleşen konu"
          icon={<BookOpen size={16} />}
          tone="indigo"
        />
        <StatCard
          label="Toplam Aksiyon"
          value={analysis.counts.total}
          subtext="Tek tıkla telafi planına ekle"
          icon={<Sparkles size={16} />}
          tone="emerald"
        />
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `Tümü (${analysis.counts.total})` },
            { id: 'low_score', label: `🔴 Düşük Başarı (${analysis.counts.lowScore})` },
            { id: 'studied_untested', label: `🟠 Test Bekleyen (${analysis.counts.studiedUntested})` },
            { id: 'unstudied_with_tests', label: `🟡 Hazır Testli (${analysis.counts.unstudiedWithTests})` }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setReasonFilter(f.id)}
              className={`cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                reasonFilter === f.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-1 text-[11px] font-extrabold">
            <span className="px-1.5 text-[var(--color-text-muted)]">Baraj:</span>
            {[60, 70, 80].map((val) => (
              <button
                key={val}
                type="button"
                onClick={() => setThresholdPct(val)}
                className={`cursor-pointer rounded-lg px-2 py-1 ${
                  thresholdPct === val ? 'bg-rose-600 text-white' : 'text-[var(--color-text-muted)]'
                }`}
              >
                %{val}
              </button>
            ))}
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
          >
            <option value="all">Tüm Dersler</option>
            {enrichedSubjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.emoji} {s.name}
              </option>
            ))}
          </select>

          {isTeacherPreview && onGoToTeacherRemedials && (
            <button
              type="button"
              onClick={onGoToTeacherRemedials}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-extrabold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
            >
              <Scissors size={13} /> Yanlış Havuzu &amp; PDF Kırpıcı
            </button>
          )}
        </div>
      </div>

      {/* Gap Cards List */}
      {visibleItems.length === 0 ? (
        <EmptyState
          icon={<CheckCircle2 size={32} className="text-emerald-500" />}
          title="Harika! Eksik veya Telafi Bekleyen Konu Yok"
          description="Seçili barajın altında kalan veya çözülmemiş bekleyen konu bulunmadı. Çalışma durumunuz güncel."
        />
      ) : (
        <div className="flex flex-col gap-2.5">
          {visibleItems.map((item) => {
            const rMeta = REASON_META[item.reasonType] || REASON_META.low_score;
            const tm = item.topicMetrics || {};
            const hasSolved = (tm.solvedCount || 0) > 0;
            const sMeta = getSuccessMeta(tm.successPct);

            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 shadow-xs hover:border-indigo-400/50 transition"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-black ${rMeta.badgeClass}`}>
                      {rMeta.emoji} {rMeta.label}
                    </span>
                    <span className={`inline-flex items-center gap-1 rounded-lg bg-gradient-to-r ${item.subject.gradient} px-2 py-0.5 text-[10px] font-black text-white`}>
                      {item.subject.emoji} {item.subject.name}
                    </span>
                    <span className="text-[11px] font-bold text-[var(--color-text-muted)]">
                      {item.unit.name}
                    </span>
                  </div>

                  <div className="mt-1.5 text-sm font-black text-[var(--color-text)]">
                    {item.topicName}
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    <span className="text-[var(--color-text-muted)]">{item.actionHint}</span>
                    {hasSolved && (
                      <span className={`rounded-md px-2 py-0.5 font-black ${sMeta.badgeClass}`}>
                        {tm.totalQuestions} Soru · {tm.correct}D/{tm.wrong}Y · %{tm.successPct ?? 0}
                      </span>
                    )}
                    {item.studyMeta?.sourceLabel && (
                      <span className="rounded-md bg-emerald-500/12 px-2 py-0.5 text-emerald-700 dark:text-emerald-300">
                        ✓ Çalışılan Kaynak: {item.studyMeta.sourceLabel}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0 justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenStudyModal?.(item.subject, item.theme, item.unit, item.topicName, item.topicKey, item.status)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-sky-500/35 bg-sky-500/10 px-2.5 py-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                  >
                    <BookOpen size={12} /> Ek Konu Çalış
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenPracticeModal?.(item.subject, item.theme, item.unit, item.topicName, item.topicKey)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
                  >
                    <PlayCircle size={13} /> Soru Çöz
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenRemedialPlanModal?.(item)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/12 px-2.5 py-1.5 text-xs font-extrabold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
                  >
                    <CalendarPlus size={12} /> Telafi Planına Ekle
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
