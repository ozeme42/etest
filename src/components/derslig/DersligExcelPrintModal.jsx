import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Printer, X, FileSpreadsheet, Filter } from 'lucide-react';
import { getSuccessMeta } from '../../utils/dersligPoolHelpers';
import {
  buildReportRowData,
  buildSubjectExcelStats,
  downloadDersligExcelWorkbook
} from '../../utils/dersligReportExporter';

const STATUS_BADGE_STYLES = {
  studied: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  studying: 'bg-amber-100 text-amber-800 border-amber-300',
  pending: 'bg-slate-100 text-slate-600 border-slate-300'
};

const COMPLETION_BADGE_STYLES = {
  all_solved: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  partial: 'bg-amber-100 text-amber-800 border-amber-300',
  direct_extra: 'bg-amber-100 text-amber-800 border-amber-300',
  unit_only: 'bg-sky-100 text-sky-800 border-sky-300',
  none: 'bg-slate-100 text-slate-600 border-slate-300',
  no_tests: 'bg-slate-50 text-slate-500 border-slate-200'
};

function ExcelSheetTable({
  studentName,
  className,
  gradeLevel = 5,
  sourceFilterLabel,
  reportFilterLabel,
  scopeLabel,
  reportSubjects,
  isPrintMode = false
}) {
  const nowStr = useMemo(
    () =>
      new Date().toLocaleString('tr-TR', {
        dateStyle: 'medium',
        timeStyle: 'short'
      }),
    []
  );

  const totals = useMemo(() => {
    let topics = 0;
    let studied = 0;
    let topicSolved = 0;
    let allSolved = 0;
    let withPool = 0;
    let tests = 0;
    let questions = 0;
    let correct = 0;
    let wrong = 0;
    let blank = 0;

    reportSubjects.forEach(({ subject, rows }) => {
      const st = buildSubjectExcelStats(subject, rows);
      topics += rows.length;
      studied += st.studiedCount;
      topicSolved += st.solvedTopicCount;
      allSolved += st.allSolvedTopicCount;
      withPool += st.topicsWithPoolTests;
      tests += st.subjSummary.solvedCount || 0;
      questions += st.subjSummary.totalQuestions || 0;
      correct += st.subjSummary.correct || 0;
      wrong += st.subjSummary.wrong || 0;
      blank += st.subjSummary.blank || 0;
    });

    const successPct = questions > 0 ? Math.round((correct / questions) * 100) : null;
    const successMeta = getSuccessMeta(successPct);
    return {
      topics,
      studied,
      topicSolved,
      allSolved,
      withPool,
      tests,
      questions,
      correct,
      wrong,
      blank,
      successPct,
      successMeta
    };
  }, [reportSubjects]);

  return (
    <div className={`bg-white text-slate-900 ${isPrintMode ? 'p-0 text-[8.5pt]' : 'p-4 sm:p-5 text-xs'}`}>
      {/* Spreadsheet Banner Header */}
      <div className="border border-slate-300 rounded-md overflow-hidden mb-3">
        <div className="bg-slate-900 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="font-black tracking-tight text-sm sm:text-base">
            E-TEST · {gradeLevel}. SINIF ÖĞRENCİ KONU, KAYNAK VE BAŞARI RAPORU
          </div>
          <div className="text-[11px] font-bold text-slate-200">{nowStr}</div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-px bg-slate-300 text-[11px]">
          <div className="bg-slate-50 px-2.5 py-1.5">
            <span className="font-bold text-slate-500">Öğrenci: </span>
            <span className="font-black text-slate-900">
              {studentName}
              {className ? ` (${className})` : ''}
            </span>
          </div>
          <div className="bg-slate-50 px-2.5 py-1.5">
            <span className="font-bold text-slate-500">Kapsam: </span>
            <span className="font-black text-slate-900">{scopeLabel}</span>
          </div>
          <div className="bg-slate-50 px-2.5 py-1.5">
            <span className="font-bold text-slate-500">Satır Filtresi: </span>
            <span className="font-black text-slate-900">{reportFilterLabel}</span>
          </div>
          <div className="bg-slate-50 px-2.5 py-1.5">
            <span className="font-bold text-slate-500">Kaynak Filtresi: </span>
            <span className="font-black text-slate-900">{sourceFilterLabel}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-px bg-slate-300 border-t border-slate-300 text-[11px]">
          <div className="bg-indigo-50 px-2.5 py-1.5 font-bold text-indigo-950">
            Konu Çalışma: <span className="font-black">{totals.studied}/{totals.topics}</span>
          </div>
          <div className="bg-indigo-50 px-2.5 py-1.5 font-bold text-indigo-950">
            Konu Testi Çözülen: <span className="font-black">{totals.topicSolved}/{totals.topics} Konu</span>
          </div>
          <div className="bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-950">
            Tüm Testleri Biten: <span className="font-black">{totals.allSolved}/{totals.withPool} Konu</span>
          </div>
          <div className="bg-sky-50 px-2.5 py-1.5 font-bold text-sky-950">
            Toplam Çözüm: <span className="font-black">{totals.tests} Test · {totals.questions} Soru</span>
          </div>
          <div className="bg-slate-50 px-2.5 py-1.5 font-bold text-slate-900">
            Genel Başarı:{' '}
            <span className="font-black">
              {totals.questions > 0
                ? `${totals.correct}D / ${totals.wrong}Y · %${totals.successPct ?? 0} (${totals.successMeta.label})`
                : 'Henüz yok'}
            </span>
          </div>
        </div>
      </div>

      {reportSubjects.length === 0 ? (
        <div className="border border-slate-300 rounded-md p-8 text-center text-slate-500 font-bold">
          Seçili filtreye uygun satır bulunamadı.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {reportSubjects.map(({ subject, rows, unitBanners = [], extraBookGroups = [] }) => {
            const st = buildSubjectExcelStats(subject, rows);
            const sMeta = getSuccessMeta(st.subjSummary.successPct);
            const sourceSummary =
              st.subjSummary.bySource?.length > 0
                ? st.subjSummary.bySource
                    .map((s) => `${s.sourceName} (${s.solvedCount}T · ${s.totalQuestions}S · %${s.successPct ?? 0})`)
                    .join(' · ')
                : 'Çözülmüş kaynak kaydı yok';

            let lastUnitId = null;
            const renderedUnitIds = new Set();

            const renderUnitBannerRow = (theme, unit) => {
              const us = unit.unitSummary || { solvedCount: 0, totalQuestions: 0, correct: 0, wrong: 0, blank: 0, successPct: null, bySource: [] };
              const uc = unit.unitCompletion || { total: 0, solved: 0, remaining: 0, remainingSources: [] };
              const uMeta = getSuccessMeta(us.successPct);
              return (
                <tr key={`banner_${unit.id}`} className="bg-sky-50 border-t-2 border-sky-300 text-[10.5px] font-bold">
                  <td className="border border-slate-300 px-1.5 py-1 text-center text-sky-700">📂</td>
                  <td className="border border-slate-300 px-2 py-1">
                    <div className="font-black text-sky-900">{unit.name} · Bölüm Havuzu Özeti</div>
                    <div className="text-[9.5px] text-sky-700">{theme.name} · Genel ünite testleri</div>
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center text-emerald-700 whitespace-nowrap">
                    {unit.unitStudiedCount}/{unit.topics.length} Konu
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center text-sky-800 whitespace-nowrap">
                    {us.solvedCount > 0 ? `📚 ${us.solvedCount} Bölüm Testi` : '○ Çözülmedi'}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 whitespace-nowrap text-sky-900">
                    {uc.total > 0
                      ? uc.remaining === 0
                        ? `✓ Tümü (${uc.solved}/${uc.total})`
                        : `${uc.solved}/${uc.total} Test (${uc.remaining} Kalan)`
                      : '—'}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-[10px] text-slate-800">
                    {us.bySource?.length > 0
                      ? us.bySource
                          .map((s) => `${s.sourceName} (${s.solvedCount}T · ${s.totalQuestions}S · %${s.successPct ?? 0})`)
                          .join(' | ')
                      : '—'}
                  </td>
                  <td className="border border-slate-300 px-2 py-1 text-[10px] text-slate-600">
                    {uc.remainingSources?.length > 0
                      ? uc.remainingSources.map((s) => `${s.sourceName} (${s.count} Test)`).join(' | ')
                      : uc.total > 0 && uc.remaining === 0
                      ? 'Tümü Tamamlandı'
                      : '—'}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center font-black text-sky-950">
                    {us.totalQuestions > 0 ? us.totalQuestions : '—'}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center font-black text-emerald-700">
                    {us.totalQuestions > 0 ? us.correct : '—'}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center font-black text-rose-600">
                    {us.totalQuestions > 0 ? `${us.wrong}${us.blank > 0 ? `+${us.blank}B` : ''}` : '—'}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center whitespace-nowrap text-sky-900">
                    {us.successPct !== null ? `Bölüm %${us.successPct} (${uMeta.label})` : '—'}
                  </td>
                </tr>
              );
            };

            return (
              <div key={subject.id} className="border border-slate-300 rounded-sm overflow-hidden">
                <div className="bg-indigo-950 text-white px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-black">
                  <span>
                    {subject.emoji} {subject.name} · {rows.length} Alt Başlık
                  </span>
                  <span className="font-bold text-indigo-100">
                    Çalışılan: {st.studiedCount}/{rows.length} · Test Çözülen Konu: {st.solvedTopicCount} · Tümü Biten:{' '}
                    {st.allSolvedTopicCount}/{st.topicsWithPoolTests} · Toplam: {st.subjSummary.solvedCount} Test (
                    {st.subjSummary.totalQuestions} Soru, {st.subjSummary.correct}D/{st.subjSummary.wrong}Y
                    {st.subjSummary.successPct !== null ? `, %${st.subjSummary.successPct}` : ''})
                  </span>
                </div>
                <div className="bg-indigo-50/90 border-b border-slate-300 px-3 py-1 text-[10px] font-bold text-indigo-950">
                  Çözülen Kaynak Dağılımı: <span className="font-extrabold">{sourceSummary}</span>
                </div>

                <div className={isPrintMode ? '' : 'overflow-x-auto'}>
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-slate-800 text-white text-[10px] font-black">
                        <th className="border border-slate-600 px-1.5 py-1.5 text-center w-7">#</th>
                        <th className="border border-slate-600 px-2 py-1.5 min-w-[140px]">Bölüm &amp; Alt Başlık</th>
                        <th className="border border-slate-600 px-1.5 py-1.5 text-center whitespace-nowrap">
                          Konu Çalıştı mı?
                        </th>
                        <th className="border border-slate-600 px-1.5 py-1.5 text-center whitespace-nowrap">
                          Soru Çözdü mü?
                        </th>
                        <th className="border border-slate-600 px-1.5 py-1.5 whitespace-nowrap">
                          Tüm Soruları Çözdü mü?
                        </th>
                        <th className="border border-slate-600 px-2 py-1.5 min-w-[140px]">
                          Hangi Kaynaktan Çözdü?
                        </th>
                        <th className="border border-slate-600 px-2 py-1.5 min-w-[110px]">
                          Kalan / Bekleyen Kaynak
                        </th>
                        <th className="border border-slate-600 px-1.5 py-1.5 text-center w-11">Soru</th>
                        <th className="border border-slate-600 px-1.5 py-1.5 text-center w-11">Doğru</th>
                        <th className="border border-slate-600 px-1.5 py-1.5 text-center w-11">Yanlış</th>
                        <th className="border border-slate-600 px-1.5 py-1.5 text-center whitespace-nowrap">
                          Başarı Durumu
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((entry, idx) => {
                        let bannerRow = null;
                        if (
                          entry.unit.id !== lastUnitId &&
                          ((entry.unit.unitTestPoolCount || 0) > 0 || (entry.unit.unitSummary?.solvedCount || 0) > 0)
                        ) {
                          bannerRow = renderUnitBannerRow(entry.theme, entry.unit);
                          renderedUnitIds.add(entry.unit.id);
                        }
                        lastUnitId = entry.unit.id;

                        const r = buildReportRowData({ subject, ...entry }, idx + 1);
                        const rowBg = idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/80';
                        return (
                          <React.Fragment key={entry.item.topicKey}>
                            {bannerRow}
                            <tr className={`${rowBg} text-[10.5px] leading-snug`}>
                              <td className="border border-slate-300 px-1.5 py-1 text-center font-bold text-slate-500">
                                {r.rowNumber}
                              </td>
                              <td className="border border-slate-300 px-2 py-1">
                                <div className="font-extrabold text-slate-900">{r.topicName}</div>
                                <div className="text-[9.5px] text-slate-500">{r.unitName}</div>
                              </td>
                              <td className="border border-slate-300 px-1.5 py-1 text-center whitespace-nowrap">
                                <span
                                  className={`inline-block rounded border px-1.5 py-0.5 text-[9.5px] font-bold ${
                                    STATUS_BADGE_STYLES[r.studyStatus] || STATUS_BADGE_STYLES.pending
                                  }`}
                                >
                                  {r.studyStatus === 'studied' ? '✓ Çalışıldı' : r.studyStatus === 'studying' ? '⏳ Sürüyor' : '○ Çalışılmadı'}
                                </span>
                              </td>
                              <td className="border border-slate-300 px-1.5 py-1 text-center whitespace-nowrap font-bold">
                                {r.hasTopicSolved ? (
                                  <span className="text-indigo-700">✓ {r.solvedText}</span>
                                ) : r.comp.totalPoolTests > 0 ? (
                                  <span className="text-slate-400">○ Hayır</span>
                                ) : (
                                  <span className="text-slate-400">— Konu Testi Yok</span>
                                )}
                              </td>
                              <td className="border border-slate-300 px-1.5 py-1 whitespace-nowrap">
                                <span
                                  className={`inline-block rounded border px-1.5 py-0.5 text-[9.5px] font-bold ${
                                    COMPLETION_BADGE_STYLES[r.comp.state] || COMPLETION_BADGE_STYLES.none
                                  }`}
                                >
                                  {r.comp.shortLabel}
                                </span>
                              </td>
                              <td className="border border-slate-300 px-2 py-1 text-[10px] text-slate-800">
                                {r.solvedSourcesText}
                              </td>
                              <td className="border border-slate-300 px-2 py-1 text-[10px] text-slate-600">
                                {r.remainingSourcesText}
                              </td>
                              <td className="border border-slate-300 px-1.5 py-1 text-center font-black text-slate-900">
                                {r.totalQuestions !== null ? r.totalQuestions : '—'}
                              </td>
                              <td className="border border-slate-300 px-1.5 py-1 text-center font-black text-emerald-700">
                                {r.correct !== null ? r.correct : '—'}
                              </td>
                              <td className="border border-slate-300 px-1.5 py-1 text-center font-black text-rose-600">
                                {r.wrong !== null ? `${r.wrong}${r.blank > 0 ? `+${r.blank}B` : ''}` : '—'}
                              </td>
                              <td className="border border-slate-300 px-1.5 py-1 text-center whitespace-nowrap font-bold">
                                {r.hasTopicSolved && r.successPct !== null ? (
                                  <span
                                    className={
                                      r.successPct >= 85
                                        ? 'text-emerald-700'
                                        : r.successPct >= 70
                                        ? 'text-sky-700'
                                        : r.successPct >= 50
                                        ? 'text-amber-700'
                                        : 'text-rose-700'
                                    }
                                  >
                                    %{r.successPct} ({r.successLabel})
                                  </span>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )}
                              </td>
                            </tr>
                          </React.Fragment>
                        );
                      })}
                      {(unitBanners || [])
                        .filter((ub) => !renderedUnitIds.has(ub.unit.id))
                        .map((ub) => renderUnitBannerRow(ub.theme, ub.unit))}
                      {extraBookGroups.length > 0 && (
                        <>
                          <tr className="bg-violet-100 text-violet-950 text-[10px] font-black">
                            <td className="border border-slate-300 px-2 py-1" colSpan={11}>
                              📘 Konu / Tema Başlıkları Dışındaki Fasikül &amp; Kitap Testleri ({extraBookGroups.length} Grup)
                            </td>
                          </tr>
                          {extraBookGroups.map((eg, eIdx) => {
                            const eMeta = getSuccessMeta(eg.metrics.successPct);
                            const isAll = eg.totalTests > 0 && eg.remainingTests === 0;
                            return (
                              <tr key={eg.id} className="bg-violet-50/40 text-[10.5px] leading-snug">
                                <td className="border border-slate-300 px-1.5 py-1 text-center font-bold text-violet-700">
                                  F{eIdx + 1}
                                </td>
                                <td className="border border-slate-300 px-2 py-1">
                                  <div className="font-extrabold text-slate-900">{eg.unitLabel}</div>
                                  <div className="text-[9.5px] text-violet-700">{eg.sourceName}</div>
                                </td>
                                <td className="border border-slate-300 px-1.5 py-1 text-center text-slate-500">—</td>
                                <td className="border border-slate-300 px-1.5 py-1 text-center font-bold">
                                  {eg.solvedTests > 0 ? (
                                    <span className="text-indigo-700">✓ Evet ({eg.solvedTests} Test)</span>
                                  ) : (
                                    <span className="text-slate-400">○ Hayır</span>
                                  )}
                                </td>
                                <td className="border border-slate-300 px-1.5 py-1 whitespace-nowrap">
                                  <span
                                    className={`inline-block rounded border px-1.5 py-0.5 text-[9.5px] font-bold ${
                                      isAll
                                        ? COMPLETION_BADGE_STYLES.all_solved
                                        : eg.solvedTests > 0
                                        ? COMPLETION_BADGE_STYLES.partial
                                        : COMPLETION_BADGE_STYLES.none
                                    }`}
                                  >
                                    {isAll
                                      ? `✓ Tümü (${eg.solvedTests}/${eg.totalTests})`
                                      : eg.solvedTests > 0
                                      ? `◐ ${eg.solvedTests}/${eg.totalTests} (${eg.remainingTests} Kalan)`
                                      : `○ 0/${eg.totalTests} Test`}
                                  </span>
                                </td>
                                <td className="border border-slate-300 px-2 py-1 text-[10px] text-slate-800">
                                  {eg.metrics.solvedCount > 0
                                    ? `${eg.sourceName} (${eg.metrics.solvedCount}T · ${eg.metrics.totalQuestions}S · ${eg.metrics.correct}D/${eg.metrics.wrong}Y · %${eg.metrics.successPct ?? 0})`
                                    : '—'}
                                </td>
                                <td className="border border-slate-300 px-2 py-1 text-[10px] text-slate-600">
                                  {eg.remainingTests > 0 ? `${eg.sourceName} (${eg.remainingTests} Test)` : 'Tümü Tamamlandı'}
                                </td>
                                <td className="border border-slate-300 px-1.5 py-1 text-center font-black text-slate-900">
                                  {eg.metrics.totalQuestions > 0 ? eg.metrics.totalQuestions : '—'}
                                </td>
                                <td className="border border-slate-300 px-1.5 py-1 text-center font-black text-emerald-700">
                                  {eg.metrics.totalQuestions > 0 ? eg.metrics.correct : '—'}
                                </td>
                                <td className="border border-slate-300 px-1.5 py-1 text-center font-black text-rose-600">
                                  {eg.metrics.totalQuestions > 0
                                    ? `${eg.metrics.wrong}${eg.metrics.blank > 0 ? `+${eg.metrics.blank}B` : ''}`
                                    : '—'}
                                </td>
                                <td className="border border-slate-300 px-1.5 py-1 text-center whitespace-nowrap font-bold">
                                  {eg.metrics.successPct !== null ? `%${eg.metrics.successPct} (${eMeta.label})` : '—'}
                                </td>
                              </tr>
                            );
                          })}
                        </>
                      )}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-200 text-slate-900 font-black text-[10.5px]">
                        <td className="border border-slate-400 px-2 py-1.5 text-right" colSpan={2}>
                          {subject.name} TOPLAM ({rows.length} Alt Başlık)
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1.5 text-center text-emerald-800">
                          {st.studiedCount}/{rows.length}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1.5 text-center text-indigo-800">
                          {st.subjSummary.solvedCount} Test
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1.5 text-center text-emerald-800">
                          {st.allSolvedTopicCount}/{st.topicsWithPoolTests} Tümü
                        </td>
                        <td className="border border-slate-400 px-2 py-1.5 text-[9.5px]" colSpan={2}>
                          {sourceSummary}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1.5 text-center">
                          {st.subjSummary.totalQuestions}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1.5 text-center text-emerald-800">
                          {st.subjSummary.correct}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1.5 text-center text-rose-700">
                          {st.subjSummary.wrong}
                          {st.subjSummary.blank > 0 ? `+${st.subjSummary.blank}B` : ''}
                        </td>
                        <td className="border border-slate-400 px-1.5 py-1.5 text-center">
                          {st.subjSummary.successPct !== null ? `%${st.subjSummary.successPct} (${sMeta.label})` : '—'}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function DersligExcelPrintModal({
  isOpen,
  onClose,
  studentName,
  className,
  gradeLevel = 5,
  enrichedSubjects,
  currentSubject,
  sourceFilterLabel
}) {
  const [scope, setScope] = useState('all'); // 'all' | 'selected'
  const [rowMode, setRowMode] = useState('all'); // 'all' | 'activity' | 'incomplete'

  const reportSubjects = useMemo(() => {
    const base = scope === 'all' ? enrichedSubjects : [currentSubject];
    return base
      .map((subject) => {
        const rows = [];
        const unitBanners = [];
        subject.themes.forEach((theme) => {
          theme.units.forEach((unit) => {
            const hasUnitActivity = (unit.unitSummary?.solvedCount || 0) > 0;
            const hasUnitIncomplete = (unit.unitCompletion?.remaining || 0) > 0;
            if (
              ((unit.unitTestPoolCount || 0) > 0 || hasUnitActivity) &&
              (rowMode === 'all' ||
                (rowMode === 'activity' && hasUnitActivity) ||
                (rowMode === 'incomplete' && hasUnitIncomplete))
            ) {
              unitBanners.push({ theme, unit });
            }
            unit.enrichedTopics.forEach((item) => {
              const hasActivity =
                item.status === 'studied' ||
                item.status === 'studying' ||
                (item.topicMetrics?.solvedCount || 0) > 0;
              const isIncomplete =
                item.status !== 'studied' ||
                ((item.completionInfo?.totalPoolTests || 0) > 0 && !item.completionInfo?.isAllSolved);
              if (rowMode === 'activity' && !hasActivity) return;
              if (rowMode === 'incomplete' && !isIncomplete) return;
              rows.push({ theme, unit, item });
            });
          });
        });

        const extraBookGroups = (subject.extraBookGroups || []).filter((eg) => {
          if (rowMode === 'activity') return eg.metrics.solvedCount > 0;
          if (rowMode === 'incomplete') return eg.remainingTests > 0 || eg.metrics.solvedCount === 0;
          return true;
        });

        return { subject, rows, unitBanners, extraBookGroups };
      })
      .filter(
        (entry) =>
          entry.rows.length > 0 ||
          entry.unitBanners.length > 0 ||
          entry.extraBookGroups.length > 0 ||
          rowMode === 'all'
      );
  }, [scope, rowMode, enrichedSubjects, currentSubject]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    document.body.classList.add('derslig-print-open');
    return () => document.body.classList.remove('derslig-print-open');
  }, [isOpen]);

  if (!isOpen) return null;

  const scopeLabel = scope === 'all' ? '6 Ders Tüm Müfredat' : `Sadece ${currentSubject?.name || ''}`;
  const reportFilterLabel =
    rowMode === 'all'
      ? 'Tüm Alt Başlıklar'
      : rowMode === 'activity'
      ? 'Çalışılan veya Soru Çözülenler'
      : 'Henüz Tamamlanmayanlar';

  const handleDownloadExcel = () => {
    downloadDersligExcelWorkbook({
      studentName,
      className,
      gradeLevel,
      sourceFilterLabel,
      statusFilterLabel: reportFilterLabel,
      scopeLabel,
      tableSubjects: reportSubjects
    });
  };

  const handleTriggerPrint = () => {
    setTimeout(() => window.print(), 80);
  };

  return typeof document !== 'undefined'
    ? createPortal(
        <>
          {/* On-screen Interactive Excel Preview & Controls (hidden during printing) */}
          <div
            className="fixed inset-0 z-[99999] flex flex-col bg-slate-950/75 backdrop-blur-sm p-2 sm:p-4 print:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Excel Tablosu Önizleme ve Yazdırma"
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose?.();
            }}
          >
            <div className="mx-auto flex h-full w-full max-w-[1440px] flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-2xl">
          {/* Modal Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-100 px-4 py-3 text-slate-900">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                <FileSpreadsheet size={18} />
              </span>
              <div className="min-w-0">
                <h2 className="m-0 text-sm sm:text-base font-black text-slate-900 truncate">
                  Excel Rapor Tablosu &amp; Yazdırma Önizlemesi — {studentName}
                </h2>
                <p className="m-0 text-[11px] font-semibold text-slate-600">
                  Konu çalışma, soru çözme, kaynak dağılımı, başarı ve tüm testlerin bitirilme durumu
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Scope switch */}
              <div className="flex rounded-xl border border-slate-300 bg-white p-0.5 text-xs font-extrabold">
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 transition ${
                    scope === 'all' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  6 Ders Tümü
                </button>
                <button
                  type="button"
                  onClick={() => setScope('selected')}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 transition ${
                    scope === 'selected' ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Sadece {currentSubject?.name}
                </button>
              </div>

              {/* Row mode filter */}
              <div className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2 py-1 text-xs">
                <Filter size={12} className="text-slate-500 shrink-0" />
                <select
                  value={rowMode}
                  onChange={(e) => setRowMode(e.target.value)}
                  className="bg-transparent text-xs font-extrabold text-slate-800 outline-none cursor-pointer"
                >
                  <option value="all">Tüm Alt Başlıklar</option>
                  <option value="activity">Çalışılan / Soru Çözülenler</option>
                  <option value="incomplete">Eksik / Tamamlanmayanlar</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleDownloadExcel}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700"
              >
                <Download size={14} /> Excel (.xls) İndir
              </button>

              <button
                type="button"
                onClick={handleTriggerPrint}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-indigo-700"
              >
                <Printer size={14} /> Yazdır / PDF
              </button>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-200"
                title="Kapat"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Scrollable White Excel Preview Canvas */}
          <div className="flex-1 overflow-auto bg-slate-200/70 p-2 sm:p-4">
            <div className="mx-auto max-w-[1380px] rounded-lg border border-slate-300 bg-white shadow-sm overflow-hidden">
              <ExcelSheetTable
                studentName={studentName}
                className={className}
                gradeLevel={gradeLevel}
                sourceFilterLabel={sourceFilterLabel}
                reportFilterLabel={reportFilterLabel}
                scopeLabel={scopeLabel}
                reportSubjects={reportSubjects}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Dedicated Print-Only Root directly inside document.body */}
      <div id="derslig-excel-print-portal">
        <ExcelSheetTable
          studentName={studentName}
          className={className}
          gradeLevel={gradeLevel}
          sourceFilterLabel={sourceFilterLabel}
          reportFilterLabel={reportFilterLabel}
          scopeLabel={scopeLabel}
          reportSubjects={reportSubjects}
          isPrintMode
        />
      </div>
    </>,
    document.body
  )
    : null;
}
