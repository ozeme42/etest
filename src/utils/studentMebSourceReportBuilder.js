import { DERSLIG_5_SUBJECTS } from '../data/derslig5Curriculum';
import { MEB_6_WEEKLY_HOURS, buildGrade6SubjectsFromDb } from '../data/derslig6Curriculum';
import { MEB_5_WEEKLY_HOURS, getMebWeeklyScheduleForSubjects } from '../data/meb5WeeklyPlan';
import { toUUID } from '../services/supabaseService';
import {
  buildActivePracticePool,
  buildSolvedSubmissionMap,
  canonicalSubjectKey,
  cleanTestId,
  computeTopicCompletionInfo,
  detectStudentGradeLevel,
  extractSubStats,
  filterActiveStudentSubmissions,
  getSubTimestamp,
  getSuccessMeta,
  makeSourceId,
  resolveSubmissionSourceFromPool,
  resolveTestsInPool,
  summarizeSubmissionsList
} from './dersligPoolHelpers';

function loadLocalJsonMap(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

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

/**
 * Picks the student with the most recent test/homework submission, falling back cleanly to the first student.
 */
export function findLatestActiveStudent(students = [], submissions = []) {
  if (!Array.isArray(students) || students.length === 0) return null;
  const latestTimeByStudent = new Map();

  (submissions || []).forEach((sub) => {
    if (!sub || sub.status === 'in_progress' || sub.status === 'draft') return;
    const rawSid = String(sub.studentId || sub.userId || sub.student_id || '');
    if (!rawSid) return;
    const ts = getSubTimestamp(sub);
    if (!ts) return;
    const uuid = String(toUUID(rawSid) || rawSid);
    const prevRaw = latestTimeByStudent.get(rawSid) || 0;
    if (ts > prevRaw) latestTimeByStudent.set(rawSid, ts);
    const prevUuid = latestTimeByStudent.get(uuid) || 0;
    if (ts > prevUuid) latestTimeByStudent.set(uuid, ts);
  });

  let bestStudent = null;
  let bestTs = -1;
  students.forEach((st) => {
    const sid = String(st.id || '');
    const sUuid = String(toUUID(sid) || '');
    const ts = Math.max(latestTimeByStudent.get(sid) || 0, latestTimeByStudent.get(sUuid) || 0);
    if (ts > bestTs) {
      bestTs = ts;
      bestStudent = st;
    }
  });

  return bestStudent || students[0];
}

/**
 * Builds a complete unified report combining:
 * 1) MEB weekly topic study status
 * 2) Source-book / question-bank solving status
 * 3) Correct/Wrong/Blank & Success % metrics per source, subject, and topic
 */
export function buildStudentMebSourceReport({
  student,
  curData,
  allQuestions = [],
  books = [],
  bookTests = [],
  submissions = [],
  homeworks = [],
  coachingProfiles = [],
  users = [],
  deletedBookIds = new Set(),
  gradeOverride = null
}) {
  if (!student) return null;

  const studentId = student.id;
  const sidStr = String(studentId || '');
  const sidUuid = String(toUUID(sidStr) || '');

  const autoGrade = detectStudentGradeLevel(student, curData?.grades);
  const gradeLevel = gradeOverride || autoGrade || 5;

  const gradeSubjects =
    gradeLevel === 6 ? buildGrade6SubjectsFromDb(curData) : DERSLIG_5_SUBJECTS;
  const weeklyHours = gradeLevel === 6 ? MEB_6_WEEKLY_HOURS : MEB_5_WEEKLY_HOURS;
  const mebSchedule = getMebWeeklyScheduleForSubjects(gradeSubjects, weeklyHours);

  // Build topicKey -> MEB week badge lookup
  const topicWeekMap = new Map();
  (mebSchedule.rows || []).forEach((wRow) => {
    if (wRow.isBreak || !wRow.subjects) return;
    Object.values(wRow.subjects).forEach((assign) => {
      (assign?.topicEntriesThisWeek || []).forEach((entry) => {
        if (entry?.key && !topicWeekMap.has(entry.key)) {
          topicWeekMap.set(entry.key, {
            weekNo: wRow.weekNo,
            dateRangeLabel: wRow.dateRangeLabel || '',
            term: wRow.term || 1
          });
        }
      });
    });
  });

  // Merge MEB studied state (coachingProfile.mebStudiedMap + localStorage meb + localStorage derslig5 fallback)
  const targetProfile =
    (coachingProfiles || []).find((p) => {
      if (!p) return false;
      const pSid = String(p.studentId || p.userId || p.id || '');
      return pSid === sidStr || (sidUuid && (pSid === sidUuid || toUUID(pSid) === sidUuid));
    }) || null;

  const remoteMebMap =
    targetProfile?.mebStudiedMap && typeof targetProfile.mebStudiedMap === 'object'
      ? targetProfile.mebStudiedMap
      : {};
  const localMebMap = loadLocalJsonMap(`etest_meb_studied_${studentId}`);
  const mergedMebMap = { ...remoteMebMap, ...localMebMap };

  const localTopicProgress = loadLocalJsonMap(`etest_derslig5_progress_${studentId}`);
  const remoteTopicProgress =
    targetProfile?.dersligTopicStatusMap && typeof targetProfile.dersligTopicStatusMap === 'object'
      ? targetProfile.dersligTopicStatusMap
      : {};
  const mergedTopicStatus = { ...remoteTopicProgress, ...localTopicProgress };

  // Build Curriculum Name Maps for pool matching
  const curMaps = {
    gradeMap: new Map((curData?.grades || []).map((g) => [String(g.id), g.name])),
    subjectMap: new Map((curData?.subjects || []).map((s) => [String(s.id), s.name])),
    unitMap: new Map((curData?.units || []).map((u) => [String(u.id), u.name])),
    topicMap: new Map((curData?.topics || []).map((t) => [String(t.id), t.name]))
  };

  const {
    allPracticePool,
    practicePoolById,
    booksById,
    activeBookSourceIds,
    deletedBookKeys
  } = buildActivePracticePool({
    allQuestions,
    curMaps,
    books,
    bookTests,
    studentId,
    activeStudent: student,
    users,
    homeworks,
    grades: curData?.grades || [],
    coachingProfile: targetProfile,
    deletedBookIds,
    targetGrade: gradeLevel
  });

  const studentSubmissions = filterActiveStudentSubmissions({
    submissions,
    studentId,
    practicePoolById,
    booksById,
    activeBookSourceIds,
    deletedBookKeys,
    targetGrade: gradeLevel
  });

  const latestTs = studentSubmissions.reduce((mx, s) => Math.max(mx, getSubTimestamp(s) || 0), 0);
  const lastActivityStr =
    latestTs > 0
      ? new Date(latestTs).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' })
      : 'Henüz çözüm yok';

  const solvedMap = buildSolvedSubmissionMap(studentSubmissions);
  const getSolvedForTest = (testId) => {
    if (!testId) return null;
    const raw = String(testId);
    const clean = cleanTestId(raw);
    return solvedMap.get(raw) || solvedMap.get(clean) || solvedMap.get(toUUID(clean || raw)) || null;
  };

  const resolveSource = (sub) => {
    if (!sub) return null;
    const fromPool = resolveSubmissionSourceFromPool(sub, practicePoolById, booksById);
    if (fromPool) return fromPool;
    if (sub.bookId) {
      const b = booksById.get(String(sub.bookId)) || booksById.get(toUUID(String(sub.bookId)));
      if (b) return { sourceId: makeSourceId(b.title), sourceName: String(b.title || '').trim(), publisher: b.publisher || '' };
    }
    const explicit = String(sub.bookTitle || '').trim();
    if (explicit && explicit !== 'Kitap') {
      return { sourceId: makeSourceId(explicit), sourceName: explicit, publisher: sub.publisher || '' };
    }
    return { sourceId: makeSourceId('Dijital Soru Bankası'), sourceName: 'Dijital Soru Bankası', publisher: '' };
  };

  // Group non-exam submissions by canonical subject key
  const allSubsBySubject = new Map();
  studentSubmissions.forEach((sub) => {
    if (sub.isExam || sub.isPhysicalExam) return;
    const src = resolveSource(sub);
    const rawSubj = sub.subjectName || sub.subject || src?.sourceName || '';
    const sk = canonicalSubjectKey(rawSubj || sub.testTitle || sub.fullTitle || sub.title || '');
    if (!sk) return;
    if (!allSubsBySubject.has(sk)) allSubsBySubject.set(sk, []);
    allSubsBySubject.get(sk).push(sub);
  });

  // 1. Source Book Breakdown Matrix
  const sourceMap = new Map();
  const seenSubPerSource = new Set();
  allPracticePool.forEach((it) => {
    if (!it?.sourceId || !it?.sourceName) return;
    const cur = sourceMap.get(it.sourceId) || {
      sourceId: it.sourceId,
      sourceName: it.sourceName,
      publisher: it.publisher || '',
      totalPoolTests: 0,
      solvedPoolTests: 0,
      solvedTestIds: new Set(),
      solvedCount: 0,
      totalQuestions: 0,
      correct: 0,
      wrong: 0,
      blank: 0
    };
    cur.totalPoolTests += 1;
    const poolKey = it.id || it.testId;
    if (getSolvedForTest(poolKey) && !cur.solvedTestIds.has(String(poolKey))) {
      cur.solvedTestIds.add(String(poolKey));
      cur.solvedPoolTests += 1;
    }
    sourceMap.set(it.sourceId, cur);
  });

  studentSubmissions.forEach((sub) => {
    if (sub.isExam || sub.isPhysicalExam) return;
    const src = resolveSource(sub);
    if (!src?.sourceId) return;
    const uid = `${src.sourceId}__${sub.id || sub.supabaseId || Math.random()}`;
    if (seenSubPerSource.has(uid)) return;
    seenSubPerSource.add(uid);

    const cur = sourceMap.get(src.sourceId) || {
      sourceId: src.sourceId,
      sourceName: src.sourceName,
      publisher: src.publisher || '',
      totalPoolTests: 0,
      solvedPoolTests: 0,
      solvedTestIds: new Set(),
      solvedCount: 0,
      totalQuestions: 0,
      correct: 0,
      wrong: 0,
      blank: 0
    };
    cur.solvedCount += 1;
    const st = extractSubStats(sub);
    if (st) {
      cur.totalQuestions += st.totalQuestions;
      cur.correct += st.correct;
      cur.wrong += st.wrong;
      cur.blank += st.blank;
    }
    sourceMap.set(src.sourceId, cur);
  });

  const sourceRows = Array.from(sourceMap.values())
    .map((entry) => {
      const successPct = entry.totalQuestions > 0 ? Math.round((entry.correct / entry.totalQuestions) * 100) : null;
      const completionPct =
        entry.totalPoolTests > 0
          ? Math.min(100, Math.round((entry.solvedPoolTests / entry.totalPoolTests) * 100))
          : entry.solvedCount > 0
          ? 100
          : 0;
      return {
        ...entry,
        remainingTests: Math.max(0, entry.totalPoolTests - entry.solvedPoolTests),
        completionPct,
        successPct,
        successMeta: getSuccessMeta(successPct)
      };
    })
    .sort((a, b) => b.solvedCount - a.solvedCount || b.totalPoolTests - a.totalPoolTests || a.sourceName.localeCompare(b.sourceName, 'tr'));

  // 2 & 3. Subject Summary Rows & Detailed MEB Topic Rows
  const subjectRows = [];
  const topicRows = [];
  let rowCounter = 1;
  let mebTotalTopics = 0;
  let mebStudiedCount = 0;

  gradeSubjects.forEach((subj) => {
    const subjKey = canonicalSubjectKey(subj.id || subj.name);
    const subjSubs = allSubsBySubject.get(subjKey) || [];
    const subjSummary = summarizeSubmissionsList(subjSubs, resolveSource);

    let subjTopics = 0;
    let subjStudied = 0;
    let subjSolvedTopics = 0;

    (subj.themes || []).forEach((theme) => {
      (theme.units || []).forEach((unit) => {
        (unit.topics || []).forEach((topicName, idx) => {
          subjTopics += 1;
          mebTotalTopics += 1;

          const mebKey = `${unit.id}__${idx}`;
          const dersligKey = `${subj.id}::${unit.id}::${topicName}`;
          const isMebDone =
            mergedMebMap[mebKey] === true ||
            mergedMebMap[mebKey] === 'studied' ||
            mergedTopicStatus[dersligKey] === 'studied';

          if (isMebDone) {
            subjStudied += 1;
            mebStudiedCount += 1;
          }

          const poolMatches = resolveTestsInPool(allPracticePool, subj.id, unit.name, topicName);
          const exactMatches = poolMatches?.exactTests || [];
          const solvedTopicSubs = [];
          const seenTid = new Set();
          exactMatches.forEach((m) => {
            const tid = m.id || m.testId;
            const s = getSolvedForTest(tid);
            if (s && !seenTid.has(String(s.id || tid))) {
              seenTid.add(String(s.id || tid));
              solvedTopicSubs.push(s);
            }
          });

          const topicMetrics = summarizeSubmissionsList(solvedTopicSubs, resolveSource);
          const completionInfo = computeTopicCompletionInfo(poolMatches, topicMetrics, null, getSolvedForTest);
          if (topicMetrics.solvedCount > 0) subjSolvedTopics += 1;

          const wkMeta = topicWeekMap.get(mebKey);
          const mebWeekLabel = wkMeta ? `${wkMeta.weekNo}. Hafta` : '—';
          const mebDateRange = wkMeta?.dateRangeLabel || '';

          const solvedSourcesText =
            topicMetrics.bySource?.length > 0
              ? topicMetrics.bySource
                  .map((s) => `${s.sourceName} (${s.solvedCount}T · ${s.totalQuestions}S · ${s.correct}D/${s.wrong}Y · %${s.successPct ?? 0})`)
                  .join(' | ')
              : '—';

          const remainingSourcesText =
            completionInfo.remainingSources?.length > 0
              ? completionInfo.remainingSources.map((s) => `${s.sourceName} (${s.count}T)`).join(' | ')
              : completionInfo.isAllSolved
              ? 'Tümü Bitti'
              : '—';

          const sMeta = getSuccessMeta(topicMetrics.successPct);

          topicRows.push({
            rowNumber: rowCounter++,
            subjectId: subj.id,
            subjectName: subj.name,
            themeName: theme.name,
            unitName: unit.name,
            mebKey,
            mebWeekLabel,
            mebDateRange,
            topicName,
            mebStudied: isMebDone,
            hasTopicSolved: topicMetrics.solvedCount > 0,
            solvedCount: topicMetrics.solvedCount,
            totalPoolTests: completionInfo.totalPoolTests,
            solvedPoolTests: completionInfo.solvedPoolTests,
            completionInfo,
            solvedSourcesText,
            remainingSourcesText,
            totalQuestions: topicMetrics.totalQuestions,
            correct: topicMetrics.correct,
            wrong: topicMetrics.wrong,
            blank: topicMetrics.blank,
            successPct: topicMetrics.successPct,
            successMeta: sMeta
          });
        });
      });
    });

    subjectRows.push({
      subjectId: subj.id,
      subjectName: subj.name,
      mebTotalTopics: subjTopics,
      mebStudiedCount: subjStudied,
      mebPct: subjTopics > 0 ? Math.round((subjStudied / subjTopics) * 100) : 0,
      solvedTopicsCount: subjSolvedTopics,
      solvedCount: subjSummary.solvedCount || 0,
      totalQuestions: subjSummary.totalQuestions || 0,
      correct: subjSummary.correct || 0,
      wrong: subjSummary.wrong || 0,
      blank: subjSummary.blank || 0,
      successPct: subjSummary.successPct,
      successMeta: getSuccessMeta(subjSummary.successPct),
      bySource: subjSummary.bySource || []
    });
  });

  const grandSolved = subjectRows.reduce((a, r) => a + r.solvedCount, 0);
  const grandQuestions = subjectRows.reduce((a, r) => a + r.totalQuestions, 0);
  const grandCorrect = subjectRows.reduce((a, r) => a + r.correct, 0);
  const grandWrong = subjectRows.reduce((a, r) => a + r.wrong, 0);
  const grandBlank = subjectRows.reduce((a, r) => a + r.blank, 0);
  const grandSuccessPct = grandQuestions > 0 ? Math.round((grandCorrect / grandQuestions) * 100) : null;

  return {
    studentInfo: {
      id: student.id,
      name: student.name || 'Öğrenci',
      className: student.className || '',
      gradeLevel,
      lastActivityStr
    },
    totals: {
      mebTotalTopics,
      mebStudiedCount,
      mebPct: mebTotalTopics > 0 ? Math.round((mebStudiedCount / mebTotalTopics) * 100) : 0,
      totalSources: sourceRows.length,
      activeSources: sourceRows.filter((s) => s.solvedCount > 0).length,
      totalTestsSolved: grandSolved,
      totalQuestions: grandQuestions,
      correct: grandCorrect,
      wrong: grandWrong,
      blank: grandBlank,
      successPct: grandSuccessPct,
      successMeta: getSuccessMeta(grandSuccessPct)
    },
    sourceRows,
    subjectRows,
    topicRows
  };
}

/**
 * Exports the unified MEB + Source Book + Success report as a styled Excel (.xls) workbook.
 */
export function downloadMebSourceExcelWorkbook(report, filteredTopicRows = null) {
  if (!report) return;
  const rowsToPrint = filteredTopicRows || report.topicRows;
  const { studentInfo, totals, sourceRows, subjectRows } = report;

  const sourceRowsHtml = sourceRows
    .map(
      (s, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td><strong>${escHtml(s.sourceName)}</strong></td>
        <td>${escHtml(s.publisher || '—')}</td>
        <td style="text-align:center;">${s.totalPoolTests > 0 ? `${s.solvedPoolTests} / ${s.totalPoolTests}` : `${s.solvedCount}`}</td>
        <td style="text-align:center;">%${s.completionPct}</td>
        <td style="text-align:center;">${s.totalQuestions}</td>
        <td style="text-align:center;color:#047857;font-weight:700;">${s.correct}</td>
        <td style="text-align:center;color:#be123c;font-weight:700;">${s.wrong}${s.blank > 0 ? `+${s.blank}B` : ''}</td>
        <td style="text-align:center;font-weight:700;">${s.successPct !== null ? `%${s.successPct} (${escHtml(s.successMeta.label)})` : '—'}</td>
      </tr>`
    )
    .join('');

  const subjectRowsHtml = subjectRows
    .map(
      (sub, i) => `
      <tr>
        <td style="text-align:center;">${i + 1}</td>
        <td><strong>${escHtml(sub.subjectName)}</strong></td>
        <td style="text-align:center;">${sub.mebStudiedCount} / ${sub.mebTotalTopics} (%${sub.mebPct})</td>
        <td style="text-align:center;">${sub.solvedCount} Test</td>
        <td style="text-align:center;">${sub.totalQuestions}</td>
        <td style="text-align:center;color:#047857;font-weight:700;">${sub.correct}</td>
        <td style="text-align:center;color:#be123c;font-weight:700;">${sub.wrong}${sub.blank > 0 ? `+${sub.blank}B` : ''}</td>
        <td style="text-align:center;font-weight:700;">${sub.successPct !== null ? `%${sub.successPct} (${escHtml(sub.successMeta.label)})` : '—'}</td>
      </tr>`
    )
    .join('');

  const topicRowsHtml = rowsToPrint
    .map(
      (r, i) => `
      <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="text-align:center;">${i + 1}</td>
        <td>${escHtml(r.subjectName)}</td>
        <td style="text-align:center;">${escHtml(r.mebWeekLabel)}${r.mebDateRange ? `<br/><span style="font-size:9px;color:#64748b;">${escHtml(r.mebDateRange)}</span>` : ''}</td>
        <td>${escHtml(r.unitName)}</td>
        <td><strong>${escHtml(r.topicName)}</strong></td>
        <td style="text-align:center;font-weight:700;color:${r.mebStudied ? '#047857' : '#64748b'};">${r.mebStudied ? '✓ Çalışıldı' : '○ Bekliyor'}</td>
        <td>${escHtml(r.solvedSourcesText)}</td>
        <td>${escHtml(r.remainingSourcesText)}</td>
        <td style="text-align:center;">${r.totalQuestions > 0 ? r.totalQuestions : '—'}</td>
        <td style="text-align:center;color:#047857;">${r.totalQuestions > 0 ? r.correct : '—'}</td>
        <td style="text-align:center;color:#be123c;">${r.totalQuestions > 0 ? `${r.wrong}${r.blank > 0 ? `+${r.blank}B` : ''}` : '—'}</td>
        <td style="text-align:center;font-weight:700;">${r.successPct !== null ? `%${r.successPct} (${escHtml(r.successMeta.label)})` : '—'}</td>
      </tr>`
    )
    .join('');

  const html = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" lang="tr">
<head>
<meta charset="UTF-8" />
<style>
  body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #0f172a; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 16px; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 8px; vertical-align: middle; }
  th { background: #1e293b; color: #ffffff; font-weight: bold; }
</style>
</head>
<body>
  <table>
    <tr><th colspan="9" style="font-size:13pt;text-align:left;">E-TEST · ${studentInfo.gradeLevel}. SINIF MEB KONU, KAYNAK ÇÖZÜM & BAŞARI ÇİZELGESİ</th></tr>
    <tr>
      <td><strong>Öğrenci:</strong> ${escHtml(studentInfo.name)}</td>
      <td><strong>Son Aktivite:</strong> ${escHtml(studentInfo.lastActivityStr)}</td>
      <td><strong>MEB Çalışma:</strong> ${totals.mebStudiedCount}/${totals.mebTotalTopics} (%${totals.mebPct})</td>
      <td><strong>Çözülen Test:</strong> ${totals.totalTestsSolved}</td>
      <td><strong>Toplam Soru:</strong> ${totals.totalQuestions}</td>
      <td colspan="4"><strong>Genel Başarı:</strong> ${totals.totalQuestions > 0 ? `${totals.correct}D / ${totals.wrong}Y · %${totals.successPct ?? 0} (${escHtml(totals.successMeta.label)})` : 'Henüz yok'}</td>
    </tr>
  </table>
  <table>
    <thead>
      <tr><th colspan="9" style="background:#334155;text-align:left;">1. KAYNAĞA GÖRE SORU ÇÖZME & BAŞARI DURUMU</th></tr>
      <tr><th>#</th><th>Kaynak / Kitap</th><th>Yayınevi</th><th>Çözülen / Toplam Test</th><th>Tamamlama</th><th>Soru</th><th>Doğru</th><th>Yanlış</th><th>Başarı</th></tr>
    </thead>
    <tbody>${sourceRowsHtml}</tbody>
  </table>
  <table>
    <thead>
      <tr><th colspan="8" style="background:#312e81;text-align:left;">2. DERS BAZLI MEB KONU ÇALIŞMA & BAŞARI ÖZETİ</th></tr>
      <tr><th>#</th><th>Ders</th><th>MEB Konu Çalışma</th><th>Çözülen Test</th><th>Soru</th><th>Doğru</th><th>Yanlış</th><th>Başarı</th></tr>
    </thead>
    <tbody>${subjectRowsHtml}</tbody>
  </table>
  <table>
    <thead>
      <tr><th colspan="12" style="background:#0f172a;text-align:left;">3. MEB KONU BAZLI ÇALIŞMA, KAYNAK ÇÖZÜM & BAŞARI ÇİZELGESİ</th></tr>
      <tr><th>#</th><th>Ders</th><th>MEB Haftası</th><th>Ünite</th><th>Konu / Kazanım</th><th>MEB Durumu</th><th>Kaynağa Göre Çözüm</th><th>Kalan Kaynaklar</th><th>Soru</th><th>Doğru</th><th>Yanlış</th><th>Başarı</th></tr>
    </thead>
    <tbody>${topicRowsHtml}</tbody>
  </table>
</body>
</html>`;

  const blob = new Blob(['\uFEFF' + html], { type: 'application/vnd.ms-excel;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `MEB_Kaynak_Basari_${sanitizeFileSegment(studentInfo.name)}_${studentInfo.gradeLevel}Sinif.xls`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 1500);
}
