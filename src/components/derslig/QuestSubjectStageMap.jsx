import React, { useState } from 'react';
import { BookOpen, CalendarPlus, Check, ChevronDown, Clock, PlayCircle, Star } from 'lucide-react';
import { getSuccessMeta } from '../../utils/dersligPoolHelpers';
import { getStudySourceTypeMeta } from '../../utils/curriculumCenterHelpers';
import { computeTopicQuestMeta } from '../../utils/questProgressionHelpers';

/* Küçük yardımcılar ------------------------------------------------------- */

function Stars({ n = 0 }) {
  return (
    <span className="inline-flex items-center gap-0.5" title={`${n}/3 yıldız`} aria-label={`${n}/3 yıldız`}>
      {[1, 2, 3].map((i) => (
        <Star key={i} size={12} className={i <= n ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'} />
      ))}
    </span>
  );
}

function UnitRing({ pct, mastered, active, children }) {
  const size = 46;
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} style={{ stroke: 'var(--color-border)' }} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          className={mastered ? 'stroke-emerald-500' : active ? 'stroke-indigo-500' : 'stroke-slate-400'}
          style={{ transition: 'stroke-dashoffset .5s ease' }}
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center text-sm font-bold tabular-nums ${
          mastered ? 'text-emerald-600 dark:text-emerald-300' : 'text-[var(--color-text)]'
        }`}
      >
        {children}
      </span>
    </span>
  );
}

// Mobilde 44px dokunma alanı, geniş ekranda kompakt
const ACTION =
  'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition sm:min-h-9';

/* Ana bileşen -------------------------------------------------------------- */

export default function QuestSubjectStageMap({
  visibleThemes = [],
  currentSubject,
  expandedUnits = {},
  searchNorm = '',
  topicStudyMetaMap = {},
  onToggleUnit,
  onToggleTopicStudied,
  onOpenStudyModal,
  onOpenPracticeModal,
  onOpenAddToPlanModal
}) {
  // Konu satırlarının açık/kapalı durumu. Değer yoksa sadece "sıradaki adım" açık gelir.
  const [openRows, setOpenRows] = useState({});

  // İlk tamamlanmamış üniteyi bul (aktif aşama) ve aşamaları ardışık numarala
  let stageCounter = 0;
  let activeUnitId = null;
  visibleThemes.forEach((theme) =>
    (theme.units || []).forEach((unit) => {
      if (activeUnitId) return;
      const list = unit.enrichedTopics || [];
      if (list.length > 0 && list.some((t) => !computeTopicQuestMeta(t).isCompleted)) activeUnitId = unit.id;
    })
  );

  return (
    <div className="flex min-w-0 flex-col gap-8">
      {visibleThemes.map((theme) => {
        const themeTopics = (theme.units || []).flatMap((u) => u.enrichedTopics || []);
        const themeDone = themeTopics.filter((t) => computeTopicQuestMeta(t).isCompleted).length;
        const themePct = themeTopics.length ? Math.round((themeDone / themeTopics.length) * 100) : 0;

        return (
          <section key={theme.id} className="flex min-w-0 flex-col gap-3">
            {/* Tema başlığı */}
            <header className="px-1">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="m-0 min-w-0 break-words text-lg font-bold leading-snug tracking-tight text-[var(--color-text)]">
                  {theme.name}
                </h2>
                <span className="shrink-0 text-sm tabular-nums text-[var(--color-text-muted)]">
                  {themeDone}/{themeTopics.length}
                </span>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${currentSubject.gradient} transition-all duration-500`}
                  style={{ width: `${themePct}%` }}
                />
              </div>
            </header>

            {/* Üniteler: tek çerçeve, ince ayraçlarla */}
            <div className="overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
              {theme.units.map((unit) => {
                stageCounter += 1;
                const stageNo = stageCounter;
                const topics = unit.enrichedTopics || [];
                const isOpen = Boolean(searchNorm) || expandedUnits[unit.id] === true;
                const done = topics.filter((t) => computeTopicQuestMeta(t).isCompleted).length;
                const pct = topics.length ? Math.round((done / topics.length) * 100) : 0;
                const mastered = topics.length > 0 && done === topics.length;
                const active = !mastered && unit.id === activeUnitId;
                const nextIdx = topics.findIndex((t) => !computeTopicQuestMeta(t).isCompleted);
                const stars = topics.reduce((a, t) => a + computeTopicQuestMeta(t).stars, 0);
                const sum = unit.unitSummary || { totalQuestions: 0, successPct: null };
                const testCount =
                  topics.reduce((a, t) => a + (t.matches?.exactTests?.length || 0), 0) + (unit.unitTestPoolCount || 0);

                return (
                  <div key={unit.id} id={`derslig-unit-${unit.id}`} className="scroll-mt-4 border-t border-[var(--color-border)] first:border-t-0">
                    {/* Ünite başlığı: tamamı dokunulabilir */}
                    <button
                      type="button"
                      onClick={() => onToggleUnit(unit.id)}
                      aria-expanded={isOpen}
                      className={`flex w-full cursor-pointer items-center gap-3.5 px-3.5 py-3.5 text-left transition hover:bg-[var(--color-surface-hover)]/60 sm:px-5 ${
                        active ? 'bg-indigo-500/[0.06]' : ''
                      }`}
                    >
                      <UnitRing pct={pct} mastered={mastered} active={active}>
                        {mastered ? <Check size={18} strokeWidth={3} /> : stageNo}
                      </UnitRing>

                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-[15px] font-semibold leading-snug text-[var(--color-text)] sm:text-base">
                          {unit.name}
                        </span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--color-text-muted)]">
                          <span className="tabular-nums">
                            {done}/{topics.length} adım
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock size={12} /> {unit.hours} saat
                          </span>
                          {stars > 0 && <span className="tabular-nums">⭐ {stars}/{topics.length * 3}</span>}
                          {sum.totalQuestions > 0 && (
                            <span className={`rounded-md px-1.5 py-0.5 font-semibold ${getSuccessMeta(sum.successPct).badgeClass}`}>
                              %{sum.successPct ?? 0} başarı
                            </span>
                          )}
                          {active && <span className="font-semibold text-indigo-600 dark:text-indigo-300">Şu an burada</span>}
                        </span>
                      </span>

                      <ChevronDown
                        size={20}
                        className={`shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                      />
                    </button>

                    {isOpen && (
                      <div className="border-t border-[var(--color-border)] bg-[var(--color-bg)]/40">
                        {/* Ünite araçları */}
                        <div className="flex flex-wrap gap-2 px-3.5 py-3 sm:px-5">
                          <button
                            type="button"
                            onClick={() => onOpenStudyModal(currentSubject, theme, unit, '', null, 'pending')}
                            className={`${ACTION} border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-sky-500`}
                          >
                            <BookOpen size={15} className="text-sky-500" /> Ünite kaynakları
                          </button>
                          {testCount > 0 && (
                            <button
                              type="button"
                              onClick={() => onOpenPracticeModal(currentSubject, theme, unit, '', null)}
                              className={`${ACTION} border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-500`}
                            >
                              <PlayCircle size={15} className="text-indigo-500" /> Ünite testleri ({testCount})
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenAddToPlanModal(currentSubject, theme, unit, '', null)}
                            className={`${ACTION} border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-violet-500`}
                          >
                            <CalendarPlus size={15} className="text-violet-500" /> Plana ekle
                          </button>
                        </div>

                        {/* Konular */}
                        <ul className="m-0 list-none p-0">
                          {topics.map((item, idx) => {
                            const studied = item.status === 'studied';
                            const studying = item.status === 'studying';
                            const tm = item.topicMetrics || { solvedCount: 0, successPct: null };
                            const qm = computeTopicQuestMeta(item);
                            const isNext = idx === nextIdx;
                            const meta = topicStudyMetaMap[item.topicKey];
                            const rowOpen = openRows[item.topicKey] ?? isNext;
                            const toggleStudied = () =>
                              onToggleTopicStudied(item.topicKey, studied ? null : 'studied', item.topicName);

                            const accent = qm.needsRemedial
                              ? 'bg-rose-500'
                              : studied
                              ? 'bg-emerald-500'
                              : isNext
                              ? 'bg-indigo-500'
                              : 'bg-transparent';

                            return (
                              <li
                                key={item.topicKey}
                                id={`topic-row-${item.topicKey}`}
                                className="relative scroll-mt-4 border-t border-[var(--color-border)]/70"
                              >
                                <span className={`absolute inset-y-0 left-0 w-1 ${accent}`} aria-hidden="true" />

                                <div className="flex items-start gap-1 pl-2 pr-2 sm:pl-4">
                                  {/* Tamamlandı işareti: görünen daire küçük, dokunma alanı 44px */}
                                  <button
                                    type="button"
                                    onClick={toggleStudied}
                                    aria-pressed={studied}
                                    aria-label={studied ? 'Tamamlandı işaretini kaldır' : 'Tamamlandı olarak işaretle'}
                                    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center"
                                  >
                                    <span
                                      className={`flex h-6 w-6 items-center justify-center rounded-full border-2 transition ${
                                        studied
                                          ? 'border-emerald-500 bg-emerald-500 text-white'
                                          : studying
                                          ? 'border-amber-500 bg-amber-500/15 text-amber-600'
                                          : 'border-slate-300 text-transparent hover:border-emerald-500 dark:border-slate-600'
                                      }`}
                                    >
                                      {studying && !studied ? <Clock size={12} /> : <Check size={13} strokeWidth={3} />}
                                    </span>
                                  </button>

                                  {/* Satırın geri kalanı: açıp kapatır */}
                                  <button
                                    type="button"
                                    onClick={() => setOpenRows((p) => ({ ...p, [item.topicKey]: !rowOpen }))}
                                    aria-expanded={rowOpen}
                                    className="flex min-w-0 flex-1 cursor-pointer items-start gap-2 py-2.5 text-left"
                                  >
                                    <span className="min-w-0 flex-1">
                                      <span
                                        className={`block break-words text-sm font-medium leading-snug ${
                                          studied ? 'text-[var(--color-text-muted)]' : 'text-[var(--color-text)]'
                                        }`}
                                      >
                                        {item.topicName}
                                      </span>
                                      <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--color-text-muted)]">
                                        {isNext && !studied && <span className="font-semibold text-indigo-600 dark:text-indigo-300">Sıradaki adım</span>}
                                        {qm.needsRemedial && <span className="font-semibold text-rose-600 dark:text-rose-300">Telafi gerekli</span>}
                                        <span>
                                          {studied
                                            ? `Çalışıldı${
                                                meta?.sourceType
                                                  ? ` · ${getStudySourceTypeMeta(meta.sourceType).emoji} ${
                                                      meta.sourceLabel || getStudySourceTypeMeta(meta.sourceType).label
                                                    }`
                                                  : ''
                                              }`
                                            : studying
                                            ? 'Çalışılıyor'
                                            : 'Henüz çalışılmadı'}
                                        </span>
                                        {tm.solvedCount > 0 ? (
                                          <span className={`rounded-md px-1.5 py-0.5 font-semibold tabular-nums ${getSuccessMeta(tm.successPct).badgeClass}`}>
                                            {tm.totalQuestions} soru · %{tm.successPct ?? 0}
                                          </span>
                                        ) : item.matches.exactTests.length > 0 ? (
                                          <span>{item.matches.exactTests.length} hazır test</span>
                                        ) : item.matches.unitTests.length > 0 ? (
                                          <span>{item.matches.unitTests.length} bölüm testi</span>
                                        ) : null}
                                        <Stars n={qm.stars} />
                                        {qm.xp > 0 && <span className="tabular-nums">+{qm.xp} XP</span>}
                                      </span>
                                    </span>
                                    <ChevronDown
                                      size={16}
                                      className={`mt-1 shrink-0 text-[var(--color-text-muted)] transition-transform duration-200 ${rowOpen ? 'rotate-180' : ''}`}
                                    />
                                  </button>
                                </div>

                                {rowOpen && (
                                  <div className="pb-3.5 pl-[3.25rem] pr-3.5 sm:pl-[4.5rem]">
                                    {tm.bySource?.length > 0 && (
                                      <div className="mb-2.5 flex flex-wrap gap-1.5">
                                        {tm.bySource.map((src) => (
                                          <span
                                            key={src.sourceId}
                                            className="max-w-full truncate rounded-md border border-[var(--color-border)] px-2 py-0.5 text-xs text-[var(--color-text-muted)]"
                                          >
                                            📘 {src.sourceName} · {src.correct}D/{src.wrong}Y
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                    <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                                      <button
                                        type="button"
                                        onClick={() => onOpenPracticeModal(currentSubject, theme, unit, item.topicName, item.topicKey)}
                                        className={`${ACTION} bg-indigo-600 text-white shadow-sm hover:brightness-110`}
                                      >
                                        <PlayCircle size={15} /> Test çöz{item.readyCount > 0 ? ` (${item.readyCount})` : ''}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => onOpenStudyModal(currentSubject, theme, unit, item.topicName, item.topicKey, item.status)}
                                        className={`${ACTION} border border-sky-500/35 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300`}
                                      >
                                        <BookOpen size={15} /> Kaynak
                                      </button>
                                      <button
                                        type="button"
                                        onClick={toggleStudied}
                                        className={`${ACTION} border ${
                                          studied
                                            ? 'border-emerald-500 bg-emerald-500 text-white'
                                            : 'border-[var(--color-border)] text-[var(--color-text)] hover:border-emerald-500'
                                        }`}
                                      >
                                        <Check size={15} /> {studied ? 'Tamamlandı' : 'Çalıştım'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onOpenAddToPlanModal(currentSubject, theme, unit, item.topicName, item.topicKey, qm.needsRemedial)
                                        }
                                        className={`${ACTION} border ${
                                          qm.needsRemedial
                                            ? 'border-rose-500/40 bg-rose-500/10 text-rose-700 hover:bg-rose-500/20 dark:text-rose-300'
                                            : 'border-[var(--color-border)] text-[var(--color-text)] hover:border-violet-500'
                                        }`}
                                      >
                                        <CalendarPlus size={15} /> {qm.needsRemedial ? 'Telafiye ekle' : 'Plana ekle'}
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}