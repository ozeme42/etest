import { getSuccessMeta } from './dersligPoolHelpers';

function escHtml(val = '') {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFileSegment(str = '') {
  return String(str || 'ogrenci')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 60);
}

export function buildReportRowData({ subject, theme, unit, item }, rowNumber) {
  const tm = item.topicMetrics || { solvedCount: 0, totalQuestions: 0, correct: 0, wrong: 0, blank: 0, successPct: null, bySource: [] };
  const um = item.unitMetrics || { solvedCount: 0, totalQuestions: 0, correct: 0, wrong: 0, blank: 0, successPct: null, bySource: [] };
  const comp = item.completionInfo || {
    state: 'no_tests',
    label: '— Konu Testi Yok',
    shortLabel: '— Test Yok',
    excelLabel: 'Konuya Özel Test Yok',
    totalPoolTests: 0,
    solvedPoolTests: 0,
    remainingPoolTests: 0,
    remainingSources: []
  };

  const hasTopicSolved = tm.solvedCount > 0;
  const hasUnitOnlySolved = !hasTopicSolved && um.solvedCount > 0;
  const successMeta = getSuccessMeta(tm.successPct);

  const studyText =
    item.status === 'studied'
      ? 'Çalışıldı'
      : item.status === 'studying'
      ? 'Sürüyor'
      : 'Çalışılmadı';

  const solvedText = hasTopicSolved
    ? `Evet (${tm.solvedCount} Test)`
    : hasUnitOnlySolved
    ? `Sadece Bölüm Testi (${um.solvedCount})`
    : 'Hayır (Çözülmedi)';

  const solvedSourcesText =
    tm.bySource?.length > 0
      ? tm.bySource
          .map(
            (s) =>
              `${s.sourceName} (${s.solvedCount}T · ${s.totalQuestions}S · ${s.correct}D/${s.wrong}Y${
                s.blank > 0 ? `/${s.blank}B` : ''
              } · %${s.successPct ?? 0})`
          )
          .join(' | ')
      : hasUnitOnlySolved && um.bySource?.length > 0
      ? `Bölüm Testi: ${um.bySource
          .map((s) => `${s.sourceName} (${s.solvedCount}T · %${s.successPct ?? 0})`)
          .join(' | ')}`
      : '—';

  const remainingSourcesText =
    comp.remainingSources?.length > 0
      ? comp.remainingSources.map((s) => `${s.sourceName} (${s.count} Test)`).join(' | ')
      : comp.isAllSolved
      ? 'Tümü Tamamlandı'
      : '—';

  const testFractionText =
    comp.totalPoolTests > 0
      ? `${comp.solvedPoolTests} / ${comp.totalPoolTests}`
      : hasTopicSolved
      ? `${tm.solvedCount}`
      : '0';

  const successLabelText =
    hasTopicSolved && tm.successPct !== null
      ? `%${tm.successPct} (${successMeta.label})`
      : hasUnitOnlySolved && um.successPct !== null
      ? `Bölüm %${um.successPct}`
      : '—';

  return {
    rowNumber,
    subjectName: subject.name,
    themeName: theme.name,
    unitName: unit.name,
    topicName: item.topicName,
    studyStatus: item.status,
    studyText,
    hasTopicSolved,
    hasUnitOnlySolved,
    solvedText,
    comp,
    testFractionText,
    solvedSourcesText,
    remainingSourcesText,
    totalQuestions: hasTopicSolved ? tm.totalQuestions : null,
    correct: hasTopicSolved ? tm.correct : null,
    wrong: hasTopicSolved ? tm.wrong : null,
    blank: hasTopicSolved ? tm.blank : null,
    successPct: hasTopicSolved ? tm.successPct : hasUnitOnlySolved ? um.successPct : null,
    successLabel: hasTopicSolved ? successMeta.label : hasUnitOnlySolved ? 'Bölüm Testi' : '—',
    successLabelText
  };
}

export function buildSubjectExcelStats(subject, rows) {
  const subjSummary = subject.subjectQuizSummary || {
    solvedCount: 0,
    totalQuestions: 0,
    correct: 0,
    wrong: 0,
    blank: 0,
    successPct: null,
    bySource: []
  };
  let studiedCount = 0;
  let solvedTopicCount = 0;
  let allSolvedTopicCount = 0;
  let topicsWithPoolTests = 0;
  let partialTopicCount = 0;

  rows.forEach(({ item }) => {
    if (item.status === 'studied') studiedCount += 1;
    if ((item.topicMetrics?.solvedCount || 0) > 0) solvedTopicCount += 1;
    if ((item.completionInfo?.totalPoolTests || 0) > 0) {
      topicsWithPoolTests += 1;
      if (item.completionInfo.isAllSolved) allSolvedTopicCount += 1;
      else if (item.completionInfo.isPartialSolved) partialTopicCount += 1;
    }
  });

  return {
    subjSummary,
    studiedCount,
    solvedTopicCount,
    allSolvedTopicCount,
    topicsWithPoolTests,
    partialTopicCount
  };
}

/**
 * Generates and triggers download of an Excel-formatted (.xls) workbook
 * containing student summary, source breakdown, and per-subject topic rows.
 */
export function downloadDersligExcelWorkbook({
  studentName = 'Öğrenci',
  className = '',
  sourceFilterLabel = 'Tüm Soru Bankaları',
  statusFilterLabel = 'Tümü',
  scopeLabel = '6 Ders Tüm Müfredat',
  tableSubjects = []
}) {
  const nowStr = new Date().toLocaleString('tr-TR', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  let grandTopics = 0;
  let grandStudied = 0;
  let grandTopicSolved = 0;
  let grandAllSolved = 0;
  let grandWithPool = 0;
  let grandTests = 0;
  let grandQuestions = 0;
  let grandCorrect = 0;
  let grandWrong = 0;
  let grandBlank = 0;

  tableSubjects.forEach(({ subject, rows }) => {
    const st = buildSubjectExcelStats(subject, rows);
    grandTopics += rows.length;
    grandStudied += st.studiedCount;
    grandTopicSolved += st.solvedTopicCount;
    grandAllSolved += st.allSolvedTopicCount;
    grandWithPool += st.topicsWithPoolTests;
    grandTests += st.subjSummary.solvedCount || 0;
    grandQuestions += st.subjSummary.totalQuestions || 0;
    grandCorrect += st.subjSummary.correct || 0;
    grandWrong += st.subjSummary.wrong || 0;
    grandBlank += st.subjSummary.blank || 0;
  });

  const grandSuccessPct = grandQuestions > 0 ? Math.round((grandCorrect / grandQuestions) * 100) : null;
  const grandSuccessMeta = getSuccessMeta(grandSuccessPct);

  const studyCellStyle = (status) => {
    if (status === 'studied') return 'background:#dcfce7;color:#166534;font-weight:bold;';
    if (status === 'studying') return 'background:#fef3c7;color:#92400e;font-weight:bold;';
    return 'background:#f8fafc;color:#64748b;';
  };

  const solvedCellStyle = (hasTopic, hasUnitOnly) => {
    if (hasTopic) return 'background:#e0e7ff;color:#3730a3;font-weight:bold;';
    if (hasUnitOnly) return 'background:#e0f2fe;color:#075985;font-weight:bold;';
    return 'background:#f8fafc;color:#64748b;';
  };

  const completionCellStyle = (state) => {
    if (state === 'all_solved') return 'background:#dcfce7;color:#166534;font-weight:bold;';
    if (state === 'partial' || state === 'direct_extra') return 'background:#fef3c7;color:#92400e;font-weight:bold;';
    if (state === 'unit_only') return 'background:#e0f2fe;color:#075985;';
    return 'background:#f8fafc;color:#64748b;';
  };

  const successCellStyle = (pct, hasTopic) => {
    if (!hasTopic || pct === null) return 'background:#f8fafc;color:#64748b;';
    if (pct >= 85) return 'background:#dcfce7;color:#166534;font-weight:bold;';
    if (pct >= 70) return 'background:#e0f2fe;color:#075985;font-weight:bold;';
    if (pct >= 50) return 'background:#fef3c7;color:#92400e;font-weight:bold;';
    return 'background:#ffe4e6;color:#9f1239;font-weight:bold;';
  };

  const sectionsHtml = tableSubjects
    .map(({ subject, rows }) => {
      const st = buildSubjectExcelStats(subject, rows);
      const sMeta = getSuccessMeta(st.subjSummary.successPct);
      const sourceText =
        st.subjSummary.bySource?.length > 0
          ? st.subjSummary.bySource
              .map((src) => `${src.sourceName}: ${src.solvedCount} Test, ${src.totalQuestions} Soru, %${src.successPct ?? 0}`)
              .join(' | ')
          : 'Henüz çözülmüş test kaydı yok';

      const rowsHtml = rows
        .map((entry, idx) => {
          const r = buildReportRowData({ subject, ...entry }, idx + 1);
          const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
          return `
            <tr style="background:${bg};">
              <td style="text-align:center;font-weight:bold;color:#475569;">${r.rowNumber}</td>
              <td style="font-weight:bold;color:#1e293b;">${escHtml(r.subjectName)}</td>
              <td style="color:#475569;">${escHtml(r.themeName)}</td>
              <td style="color:#334155;">${escHtml(r.unitName)}</td>
              <td style="font-weight:bold;color:#0f172a;">${escHtml(r.topicName)}</td>
              <td style="${studyCellStyle(r.studyStatus)}text-align:center;">${escHtml(r.studyText)}</td>
              <td style="${solvedCellStyle(r.hasTopicSolved, r.hasUnitOnlySolved)}text-align:center;">${escHtml(r.solvedText)}</td>
              <td style="${completionCellStyle(r.comp.state)}">${escHtml(r.comp.excelLabel)}</td>
              <td style="text-align:center;mso-number-format:'\\@';font-weight:bold;">${escHtml(r.testFractionText)}</td>
              <td style="color:#1e293b;">${escHtml(r.solvedSourcesText)}</td>
              <td style="color:#475569;">${escHtml(r.remainingSourcesText)}</td>
              <td style="text-align:center;font-weight:bold;">${r.totalQuestions !== null ? r.totalQuestions : '—'}</td>
              <td style="text-align:center;color:#166534;font-weight:bold;">${r.correct !== null ? r.correct : '—'}</td>
              <td style="text-align:center;color:#be123c;font-weight:bold;">${r.wrong !== null ? r.wrong : '—'}</td>
              <td style="text-align:center;color:#64748b;">${r.blank !== null ? r.blank : '—'}</td>
              <td style="${successCellStyle(r.successPct, r.hasTopicSolved)}text-align:center;">${
                r.hasTopicSolved && r.successPct !== null ? `%${r.successPct}` : r.hasUnitOnlySolved && r.successPct !== null ? `Bölüm %${r.successPct}` : '—'
              }</td>
              <td style="${successCellStyle(r.successPct, r.hasTopicSolved)}text-align:center;">${escHtml(r.successLabel)}</td>
            </tr>
          `;
        })
        .join('');

      return `
        <tr><td colspan="17" style="height:10px;border:none;background:#ffffff;"></td></tr>
        <tr>
          <td colspan="17" style="background:#312e81;color:#ffffff;font-weight:bold;font-size:13pt;padding:8px;">
            ${escHtml(subject.name)} — Konu Çalışma, Kaynak &amp; Başarı Raporu
          </td>
        </tr>
        <tr>
          <td colspan="17" style="background:#eef2ff;color:#1e1b4b;font-weight:bold;font-size:9.5pt;padding:6px;">
            Çalışılan Konu: ${st.studiedCount}/${rows.length} &nbsp;|&nbsp;
            Doğrudan Konu Çözülen: ${st.solvedTopicCount}/${rows.length} &nbsp;|&nbsp;
            Tüm Havuz Testleri Tamamlanan Konu: ${st.allSolvedTopicCount}/${st.topicsWithPoolTests} &nbsp;|&nbsp;
            Ders Toplam Test: ${st.subjSummary.solvedCount} Test (${st.subjSummary.totalQuestions} Soru, ${st.subjSummary.correct}D / ${st.subjSummary.wrong}Y, ${
              st.subjSummary.successPct !== null ? `%${st.subjSummary.successPct} ${sMeta.label}` : '—'
            }) &nbsp;|&nbsp; Kaynaklar: ${escHtml(sourceText)}
          </td>
        </tr>
        <tr style="background:#1e293b;color:#ffffff;font-weight:bold;text-align:center;">
          <th>#</th>
          <th>Ders</th>
          <th>Tema / Ünite</th>
          <th>Bölüm</th>
          <th>Alt Başlık (Konu)</th>
          <th>Konu Çalıştı mı?</th>
          <th>Soru Çözdü mü?</th>
          <th>Konunun Tüm Sorularını Çözdü mü?</th>
          <th>Çözülen / Toplam Test</th>
          <th>Soruyu Hangi Kaynaktan Çözdü?</th>
          <th>Kalan / Bekleyen Kaynak</th>
          <th>Soru</th>
          <th>Doğru</th>
          <th>Yanlış</th>
          <th>Boş</th>
          <th>Başarı %</th>
          <th>Başarı Durumu</th>
        </tr>
        ${rowsHtml}
        <tr style="background:#e2e8f0;font-weight:bold;color:#0f172a;">
          <td colspan="5" style="text-align:right;">${escHtml(subject.name)} TOPLAM:</td>
          <td style="text-align:center;">${st.studiedCount} / ${rows.length} Çalışıldı</td>
          <td style="text-align:center;">${st.subjSummary.solvedCount} Test (${st.solvedTopicCount} Konu)</td>
          <td style="text-align:center;">${st.allSolvedTopicCount} / ${st.topicsWithPoolTests} Tümü Çözüldü</td>
          <td style="text-align:center;">—</td>
          <td colspan="2">${escHtml(sourceText)}</td>
          <td style="text-align:center;">${st.subjSummary.totalQuestions}</td>
          <td style="text-align:center;color:#166534;">${st.subjSummary.correct}</td>
          <td style="text-align:center;color:#be123c;">${st.subjSummary.wrong}</td>
          <td style="text-align:center;">${st.subjSummary.blank}</td>
          <td style="text-align:center;">${st.subjSummary.successPct !== null ? `%${st.subjSummary.successPct}` : '—'}</td>
          <td style="text-align:center;">${st.subjSummary.successPct !== null ? escHtml(sMeta.label) : '—'}</td>
        </tr>
      `;
    })
    .join('');

  const workbookHtml = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:x="urn:schemas-microsoft-com:office:excel"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8" />
      <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
      <!--[if gte mso 9]>
      <xml>
        <x:ExcelWorkbook>
          <x:ExcelWorksheets>
            <x:ExcelWorksheet>
              <x:Name>Öğrenci Konu & Soru Raporu</x:Name>
              <x:WorksheetOptions>
                <x:DisplayGridlines/>
                <x:Print>
                  <x:ValidPrinterInfo/>
                  <x:Landscape/>
                  <x:Scale>70</x:Scale>
                </x:Print>
              </x:WorksheetOptions>
            </x:ExcelWorksheet>
          </x:ExcelWorksheets>
        </x:ExcelWorkbook>
      </xml>
      <![endif]-->
      <style>
        body, table, td, th {
          font-family: Calibri, Arial, sans-serif;
          font-size: 10pt;
        }
        table {
          border-collapse: collapse;
          width: 100%;
        }
        td, th {
          border: 1px solid #cbd5e1;
          padding: 5px 7px;
          vertical-align: middle;
        }
        th {
          background: #1e293b;
          color: #ffffff;
          font-weight: bold;
        }
      </style>
    </head>
    <body>
      <table>
        <tr>
          <td colspan="17" style="background:#0f172a;color:#ffffff;font-size:14pt;font-weight:bold;padding:10px;">
            E-TEST · 5. SINIF DERSLİG ÖĞRENCİ KONU ÇALIŞMA VE SORU ÇÖZÜM RAPORU
          </td>
        </tr>
        <tr style="background:#f1f5f9;">
          <td colspan="4"><strong>Öğrenci:</strong> ${escHtml(studentName)}${className ? ` (${escHtml(className)})` : ''}</td>
          <td colspan="4"><strong>Rapor Tarihi:</strong> ${escHtml(nowStr)}</td>
          <td colspan="5"><strong>Kapsam / Filtre:</strong> ${escHtml(scopeLabel)} · ${escHtml(statusFilterLabel)}</td>
          <td colspan="4"><strong>Kaynak Filtresi:</strong> ${escHtml(sourceFilterLabel)}</td>
        </tr>
        <tr style="background:#e0e7ff;font-weight:bold;">
          <td colspan="3">Toplam Alt Başlık: ${grandTopics}</td>
          <td colspan="3">Konu Çalışılan: ${grandStudied} / ${grandTopics}</td>
          <td colspan="3">Konu Testi Çözülen: ${grandTopicSolved} Konu</td>
          <td colspan="3">Tüm Havuz Testleri Biten: ${grandAllSolved} / ${grandWithPool} Konu</td>
          <td colspan="2">Toplam Test / Soru: ${grandTests}T · ${grandQuestions}S</td>
          <td colspan="3">Doğru/Yanlış/Başarı: ${grandCorrect}D ${grandWrong}Y${grandBlank > 0 ? ` ${grandBlank}B` : ''} (${
            grandSuccessPct !== null ? `%${grandSuccessPct} ${grandSuccessMeta.label}` : '—'
          })</td>
        </tr>
        ${sectionsHtml}
      </table>
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff' + workbookHtml], {
    type: 'application/vnd.ms-excel;charset=utf-8;'
  });
  const url = URL.createObjectURL(blob);
  const datePart = new Date().toISOString().slice(0, 10);
  const safeStudent = sanitizeFileSegment(studentName);
  const a = document.createElement('a');
  a.href = url;
  a.download = `E-Test_Derslig_Raporu_${safeStudent}_${datePart}.xls`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
