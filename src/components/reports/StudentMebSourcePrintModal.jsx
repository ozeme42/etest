import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Download, FileSpreadsheet, Filter, Printer, Sparkles, User, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUser } from '../../context/UserContext';
import { useCurriculum } from '../../context/CurriculumContext';
import { useQuestionBank } from '../../context/QuestionBankContext';
import { useTrackedBooks, getDeletedBookIds } from '../../context/TrackedBookContext';
import { useEvaluation } from '../../context/EvaluationContext';
import { useHomework } from '../../context/HomeworkContext';
import { useCoaching } from '../../context/CoachingContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  buildStudentMebSourceReport,
  downloadMebSourceExcelWorkbook,
  findLatestActiveStudent
} from '../../utils/studentMebSourceReportBuilder';

function ReportPrintableSheet({
  report,
  filteredTopics,
  sectionMode,
  subjectFilterLabel,
  rowFilterLabel,
  isPrintMode = false
}) {
  if (!report) return null;
  const { studentInfo, totals, sourceRows, subjectRows } = report;
  const generatedStr = new Date().toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' });

  const showSummaries = sectionMode === 'all' || sectionMode === 'summary';
  const showTopics = sectionMode === 'all' || sectionMode === 'topics';

  return (
    <div className={`bg-white text-slate-900 ${isPrintMode ? 'p-0 text-[8.5pt]' : 'p-4 sm:p-5 text-xs'}`}>
      {/* Sheet Banner Header */}
      <div className="mb-3 overflow-hidden rounded-md border border-slate-300">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-2 text-white">
          <div className="text-sm font-black tracking-tight sm:text-base">
            E-TEST · {studentInfo.gradeLevel}. SINIF MEB KONU ÇALIŞMA, KAYNAK ÇÖZÜM &amp; BAŞARI ÇİZELGESİ
          </div>
          <div className="text-[11px] font-bold text-slate-300">Rapor Tarihi: {generatedStr}</div>
        </div>

        <div className="grid grid-cols-2 gap-px bg-slate-300 text-[11px] sm:grid-cols-4">
          <div className="bg-slate-50 px-2.5 py-1.5">
            <span className="font-bold text-slate-500">Öğrenci: </span>
            <span className="font-black text-slate-900">
              {studentInfo.name} {studentInfo.className ? `(${studentInfo.className})` : ''}
            </span>
          </div>
          <div className="bg-slate-50 px-2.5 py-1.5">
            <span className="font-bold text-slate-500">Son Çözüm Aktivitesi: </span>
            <span className="font-black text-slate-900">{studentInfo.lastActivityStr}</span>
          </div>
          <div className="bg-slate-50 px-2.5 py-1.5">
            <span className="font-bold text-slate-500">Ders Kapsamı: </span>
            <span className="font-black text-slate-900">{subjectFilterLabel}</span>
          </div>
          <div className="bg-slate-50 px-2.5 py-1.5">
            <span className="font-bold text-slate-500">Satır Filtresi: </span>
            <span className="font-black text-slate-900">{rowFilterLabel}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-px border-t border-slate-300 bg-slate-300 text-[11px] sm:grid-cols-5">
          <div className="bg-indigo-50 px-2.5 py-1.5 font-bold text-indigo-950">
            MEB Konu Çalışma:{' '}
            <span className="font-black">
              {totals.mebStudiedCount}/{totals.mebTotalTopics} (%{totals.mebPct})
            </span>
          </div>
          <div className="bg-sky-50 px-2.5 py-1.5 font-bold text-sky-950">
            Çözülen Kaynak:{' '}
            <span className="font-black">
              {totals.activeSources}/{totals.totalSources} Kaynak
            </span>
          </div>
          <div className="bg-emerald-50 px-2.5 py-1.5 font-bold text-emerald-950">
            Çözülen Test &amp; Soru:{' '}
            <span className="font-black">
              {totals.totalTestsSolved} Test · {totals.totalQuestions} Soru
            </span>
          </div>
          <div className="bg-slate-50 px-2.5 py-1.5 font-bold text-slate-900">
            Net Dağılımı:{' '}
            <span className="font-black text-emerald-700">{totals.correct}D</span> /{' '}
            <span className="font-black text-rose-600">{totals.wrong}Y</span>
            {totals.blank > 0 && <span className="text-slate-600"> / {totals.blank}B</span>}
          </div>
          <div className="bg-slate-50 px-2.5 py-1.5 font-bold text-slate-900">
            Genel Başarı:{' '}
            <span className="font-black">
              {totals.successPct !== null ? `%${totals.successPct} (${totals.successMeta.label})` : 'Henüz veri yok'}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {/* SECTION 1: KAYNAĞA GÖRE SORU ÇÖZME & BAŞARI ÇİZELGESİ */}
        {showSummaries && (
          <div>
            <div className="rounded-t-md border border-b-0 border-slate-300 bg-slate-800 px-3 py-1.5 text-xs font-black text-white">
              1. KAYNAĞA GÖRE SORU ÇÖZME &amp; BAŞARI DURUMU ({sourceRows.length} Kaynak)
            </div>
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="bg-slate-100 text-[10px] font-black text-slate-700">
                  <th className="w-8 border border-slate-300 px-1.5 py-1 text-center">#</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Kaynak / Soru Bankası</th>
                  <th className="border border-slate-300 px-2 py-1 text-left">Yayınevi</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Çözülen / Toplam Test</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Kapsam %</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Çözülen Soru</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Doğru</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Yanlış</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Başarı Durumu</th>
                </tr>
              </thead>
              <tbody>
                {sourceRows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="border border-slate-300 px-3 py-4 text-center font-bold text-slate-400">
                      Bu öğrenci için tanımlı kaynak kitap veya soru bankası çözümü bulunamadı.
                    </td>
                  </tr>
                ) : (
                  sourceRows.map((src, idx) => (
                    <tr key={src.sourceId} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                      <td className="border border-slate-300 px-1.5 py-1 text-center font-bold text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 font-extrabold text-slate-900">
                        {src.sourceName}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-slate-600">
                        {src.publisher || '—'}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-center font-bold">
                        {src.totalPoolTests > 0 ? `${src.solvedPoolTests} / ${src.totalPoolTests}` : `${src.solvedCount} Test`}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-center font-bold text-indigo-700">
                        %{src.completionPct}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-center font-black">
                        {src.totalQuestions}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-center font-black text-emerald-700">
                        {src.correct}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-center font-black text-rose-600">
                        {src.wrong}{src.blank > 0 ? `+${src.blank}B` : ''}
                      </td>
                      <td className="border border-slate-300 px-2 py-1 text-center font-bold">
                        {src.successPct !== null ? `%${src.successPct} (${src.successMeta.label})` : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* SECTION 2: DERS BAZLI MEB KONU ÇALIŞMA & BAŞARI ÖZETİ */}
        {showSummaries && (
          <div>
            <div className="rounded-t-md border border-b-0 border-slate-300 bg-indigo-950 px-3 py-1.5 text-xs font-black text-white">
              2. DERS BAZLI MEB KONU ÇALIŞMA, TEST ÇÖZÜM &amp; BAŞARI ÖZETİ
            </div>
            <table className="w-full border-collapse text-[10.5px]">
              <thead>
                <tr className="bg-slate-100 text-[10px] font-black text-slate-700">
                  <th className="border border-slate-300 px-2 py-1 text-left">Ders</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">MEB Çalışılan Konu</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">MEB Tamamlama</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Çözülen Test</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Toplam Soru</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Doğru</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Yanlış</th>
                  <th className="border border-slate-300 px-2 py-1 text-center">Başarı Durumu</th>
                </tr>
              </thead>
              <tbody>
                {subjectRows.map((sub, idx) => (
                  <tr key={sub.subjectId} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                    <td className="border border-slate-300 px-2 py-1 font-extrabold text-slate-900">
                      {sub.subjectName}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center font-bold">
                      {sub.mebStudiedCount} / {sub.mebTotalTopics}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center font-black text-indigo-700">
                      %{sub.mebPct}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center font-bold">
                      {sub.solvedCount}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center font-black">
                      {sub.totalQuestions}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center font-black text-emerald-700">
                      {sub.correct}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center font-black text-rose-600">
                      {sub.wrong}{sub.blank > 0 ? `+${sub.blank}B` : ''}
                    </td>
                    <td className="border border-slate-300 px-2 py-1 text-center font-bold">
                      {sub.successPct !== null ? `%${sub.successPct} (${sub.successMeta.label})` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* SECTION 3: DETAYLI MEB KONU + KAYNAK ÇÖZÜM + BAŞARI ÇİZELGESİ */}
        {showTopics && (
          <div>
            <div className="rounded-t-md border border-b-0 border-slate-300 bg-slate-900 px-3 py-1.5 text-xs font-black text-white">
              3. MEB KONU ÇALIŞMA, KAYNAĞA GÖRE SORU ÇÖZME &amp; BAŞARI ÇİZELGESİ ({filteredTopics.length} Satır)
            </div>
            <table className="w-full border-collapse text-[10px]">
              <thead>
                <tr className="bg-slate-100 text-[9.5px] font-black text-slate-700">
                  <th className="w-7 border border-slate-300 px-1 py-1 text-center">#</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-left">Ders</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-center">MEB Haftası</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-left">Konu / Kazanım &amp; Ünite</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-center">MEB Çalışma</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-left">Kaynağa Göre Çözülen Test/Soru</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-left">Kalan Kaynaklar</th>
                  <th className="w-10 border border-slate-300 px-1 py-1 text-center">Soru</th>
                  <th className="w-9 border border-slate-300 px-1 py-1 text-center">D</th>
                  <th className="w-10 border border-slate-300 px-1 py-1 text-center">Y</th>
                  <th className="border border-slate-300 px-1.5 py-1 text-center">Başarı</th>
                </tr>
              </thead>
              <tbody>
                {filteredTopics.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="border border-slate-300 px-3 py-5 text-center font-bold text-slate-400">
                      Seçili filtreye uygun MEB konu satırı bulunamadı.
                    </td>
                  </tr>
                ) : (
                  filteredTopics.map((r, idx) => (
                    <tr key={r.mebKey} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/75'}>
                      <td className="border border-slate-300 px-1 py-1 text-center font-bold text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1 font-bold text-slate-800 whitespace-nowrap">
                        {r.subjectName}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1 text-center whitespace-nowrap">
                        <div className="font-bold text-indigo-800">{r.mebWeekLabel}</div>
                        {r.mebDateRange && <div className="text-[8.5px] text-slate-500">{r.mebDateRange}</div>}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1">
                        <div className="font-extrabold text-slate-900">{r.topicName}</div>
                        <div className="text-[8.5px] text-slate-500">{r.unitName}</div>
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1 text-center whitespace-nowrap">
                        <span
                          className={`inline-block rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                            r.mebStudied
                              ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                              : 'border-slate-300 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {r.mebStudied ? '✓ Çalışıldı' : '○ Bekliyor'}
                        </span>
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1 text-slate-800">
                        {r.solvedSourcesText}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1 text-slate-600">
                        {r.remainingSourcesText}
                      </td>
                      <td className="border border-slate-300 px-1 py-1 text-center font-black text-slate-900">
                        {r.totalQuestions > 0 ? r.totalQuestions : '—'}
                      </td>
                      <td className="border border-slate-300 px-1 py-1 text-center font-black text-emerald-700">
                        {r.totalQuestions > 0 ? r.correct : '—'}
                      </td>
                      <td className="border border-slate-300 px-1 py-1 text-center font-black text-rose-600">
                        {r.totalQuestions > 0 ? `${r.wrong}${r.blank > 0 ? `+${r.blank}B` : ''}` : '—'}
                      </td>
                      <td className="border border-slate-300 px-1.5 py-1 text-center font-bold whitespace-nowrap">
                        {r.successPct !== null ? `%${r.successPct} (${r.successMeta.label})` : '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Interactive A4 Landscape Print + Excel Report Modal combining:
 * - MEB Konu Çalışma Durumu
 * - Kaynağa Göre Soru Çözme Durumu
 * - Başarı Durumu
 */
export default function StudentMebSourcePrintModal({
  isOpen,
  onClose,
  initialStudentId = null,
  preferLatestActiveStudent = false
}) {
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const { data: curData } = useCurriculum();
  const { questions: allQuestions = [] } = useQuestionBank();
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation();
  const { homeworks = [] } = useHomework();
  const { coachingProfiles = [] } = useCoaching();
  const { selectedStudentId: wsStudentId } = useWorkspace();

  const studentMembers = useMemo(
    () => (users || []).filter((u) => u && u.role === 'student').sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'tr')),
    [users]
  );

  const latestActiveStudent = useMemo(
    () => findLatestActiveStudent(studentMembers, submissions),
    [studentMembers, submissions]
  );

  const [targetStudentId, setTargetStudentId] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [rowMode, setRowMode] = useState('all'); // 'all' | 'activity' | 'incomplete'
  const [sectionMode, setSectionMode] = useState('all'); // 'all' | 'summary' | 'topics'

  useEffect(() => {
    if (!isOpen) return;
    if (currentUser?.role === 'student') {
      setTargetStudentId(String(currentUser.id));
      return;
    }
    if (initialStudentId) {
      setTargetStudentId(String(initialStudentId));
      return;
    }
    if (preferLatestActiveStudent && latestActiveStudent?.id) {
      setTargetStudentId(String(latestActiveStudent.id));
      return;
    }
    setTargetStudentId(String(wsStudentId || latestActiveStudent?.id || studentMembers[0]?.id || ''));
  }, [isOpen, currentUser, initialStudentId, preferLatestActiveStudent, latestActiveStudent, wsStudentId, studentMembers]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;
    document.body.classList.add('derslig-print-open');
    return () => document.body.classList.remove('derslig-print-open');
  }, [isOpen]);

  const targetStudent = useMemo(() => {
    if (currentUser?.role === 'student') return currentUser;
    return studentMembers.find((s) => String(s.id) === String(targetStudentId)) || latestActiveStudent || studentMembers[0] || null;
  }, [currentUser, studentMembers, targetStudentId, latestActiveStudent]);

  const report = useMemo(() => {
    if (!isOpen || !targetStudent) return null;
    return buildStudentMebSourceReport({
      student: targetStudent,
      curData,
      allQuestions,
      books,
      bookTests,
      submissions,
      homeworks,
      coachingProfiles,
      users,
      deletedBookIds: getDeletedBookIds ? getDeletedBookIds() : new Set()
    });
  }, [isOpen, targetStudent, curData, allQuestions, books, bookTests, submissions, homeworks, coachingProfiles, users]);

  const filteredTopics = useMemo(() => {
    if (!report) return [];
    return report.topicRows.filter((r) => {
      if (subjectFilter !== 'all' && r.subjectId !== subjectFilter) return false;
      const hasAct = r.mebStudied || r.hasTopicSolved;
      const isIncomplete = !r.mebStudied || (r.totalPoolTests > 0 && !r.completionInfo.isAllSolved);
      if (rowMode === 'activity' && !hasAct) return false;
      if (rowMode === 'incomplete' && !isIncomplete) return false;
      return true;
    });
  }, [report, subjectFilter, rowMode]);

  if (!isOpen || !report) return null;

  const isLatest = latestActiveStudent && String(targetStudent?.id) === String(latestActiveStudent.id);
  const subjectFilterLabel =
    subjectFilter === 'all'
      ? 'Tüm Dersler'
      : report.subjectRows.find((s) => s.subjectId === subjectFilter)?.subjectName || 'Seçili Ders';
  const rowFilterLabel =
    rowMode === 'all'
      ? 'Tüm MEB Konuları'
      : rowMode === 'activity'
      ? 'Çalışılan veya Çözülenler'
      : 'Eksik / Tamamlanmayanlar';

  return typeof document !== 'undefined'
    ? createPortal(
        <>
          <div
            className="fixed inset-0 z-[99999] flex flex-col bg-slate-950/75 p-2 backdrop-blur-sm sm:p-4 print:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="MEB Kaynak ve Başarı Çizelgesi"
            onClick={(e) => {
              if (e.target === e.currentTarget) onClose?.();
            }}
          >
            <div className="mx-auto flex h-full w-full max-w-[1440px] flex-col overflow-hidden rounded-2xl border border-slate-300 bg-white shadow-2xl">
              {/* Modal Controls Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-100 px-4 py-3 text-slate-900">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-emerald-600 text-white shadow-xs">
                    <FileSpreadsheet size={18} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="m-0 truncate text-sm font-black text-slate-900 sm:text-base">
                        MEB · Kaynak · Başarı Çizelgesi
                      </h2>
                      {isLatest && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                          <Sparkles size={10} /> En Son Aktif Öğrenci
                        </span>
                      )}
                    </div>
                    <p className="m-0 text-[11px] font-semibold text-slate-600">
                      {report.studentInfo.name} · Son çözüm: {report.studentInfo.lastActivityStr}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {currentUser?.role !== 'student' && studentMembers.length > 0 && (
                    <div className="flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs">
                      <User size={13} className="shrink-0 text-indigo-600" />
                      <select
                        value={String(targetStudent?.id || '')}
                        onChange={(e) => setTargetStudentId(e.target.value)}
                        aria-label="Öğrenci Seç"
                        className="cursor-pointer bg-transparent text-xs font-extrabold text-slate-900 outline-none"
                      >
                        {studentMembers.map((s) => (
                          <option key={s.id} value={String(s.id)}>
                            {s.name} ({s.grade || 5}. Sınıf){latestActiveStudent?.id === s.id ? ' · En Son Aktif' : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs">
                    <BookOpen size={12} className="shrink-0 text-slate-500" />
                    <select
                      value={subjectFilter}
                      onChange={(e) => setSubjectFilter(e.target.value)}
                      className="cursor-pointer bg-transparent text-xs font-extrabold text-slate-800 outline-none"
                    >
                      <option value="all">Tüm Dersler ({report.subjectRows.length})</option>
                      {report.subjectRows.map((sub) => (
                        <option key={sub.subjectId} value={sub.subjectId}>
                          {sub.subjectName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs">
                    <Filter size={12} className="shrink-0 text-slate-500" />
                    <select
                      value={rowMode}
                      onChange={(e) => setRowMode(e.target.value)}
                      className="cursor-pointer bg-transparent text-xs font-extrabold text-slate-800 outline-none"
                    >
                      <option value="all">Tüm Konular</option>
                      <option value="activity">Çalışılan / Çözülenler</option>
                      <option value="incomplete">Eksik / Tamamlanmayanlar</option>
                    </select>
                  </div>

                  <div className="flex rounded-xl border border-slate-300 bg-white p-0.5 text-xs font-extrabold">
                    {[
                      { id: 'all', label: 'Tümü' },
                      { id: 'summary', label: 'Özet' },
                      { id: 'topics', label: 'MEB Detay' }
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSectionMode(m.id)}
                        className={`cursor-pointer rounded-lg px-2 py-1 transition ${
                          sectionMode === m.id ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => downloadMebSourceExcelWorkbook(report, filteredTopics)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700"
                  >
                    <Download size={14} /> Excel (.xls)
                  </button>

                  <button
                    type="button"
                    onClick={() => setTimeout(() => window.print(), 80)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-indigo-700"
                  >
                    <Printer size={14} /> Yazdır / PDF
                  </button>

                  <button
                    type="button"
                    onClick={onClose}
                    className="inline-flex cursor-pointer items-center rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-200"
                    title="Kapat"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              {/* Scrollable Sheet Preview */}
              <div className="flex-1 overflow-auto bg-slate-200/70 p-2 sm:p-4">
                <div className="mx-auto max-w-[1380px] overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm">
                  <ReportPrintableSheet
                    report={report}
                    filteredTopics={filteredTopics}
                    sectionMode={sectionMode}
                    subjectFilterLabel={subjectFilterLabel}
                    rowFilterLabel={rowFilterLabel}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Print-only A4 Landscape Portal */}
          <div id="derslig-excel-print-portal">
            <ReportPrintableSheet
              report={report}
              filteredTopics={filteredTopics}
              sectionMode={sectionMode}
              subjectFilterLabel={subjectFilterLabel}
              rowFilterLabel={rowFilterLabel}
              isPrintMode
            />
          </div>
        </>,
        document.body
      )
    : null;
}
