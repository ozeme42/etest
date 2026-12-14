import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Award, BookMarked, BookOpen, Calendar, Eye, LayoutGrid, Map as MapIcon, Printer, Scissors, UserCheck } from 'lucide-react';
import StudentMebSourcePrintModal from '../../components/reports/StudentMebSourcePrintModal';
import { EmptyState, PageHeader, PageShell, StatCard } from '../../components/v2';
import { EmbeddedHubProvider } from '../../components/v2/PageShell';
import ActiveStudentBar from '../../components/workspace/ActiveStudentBar';
import { showToast } from '../../components/ui/Toast';
import { useWorkspace } from '../../context/WorkspaceContext';
import { useAuth } from '../../context/AuthContext';
import { useEvaluation } from '../../context/EvaluationContext';
import { useHomework } from '../../context/HomeworkContext';
import { useCoaching } from '../../context/CoachingContext';
import { useQuestionBank } from '../../context/QuestionBankContext';
import { useCurriculum } from '../../context/CurriculumContext';
import { useTrackedBooks } from '../../context/TrackedBookContext';
import { useTheme } from '../../context/ThemeContext';
import { toUUID } from '../../services/supabaseService';
import { getSubmissionScorePct } from '../../utils/scoreHelpers';
import { isHomeworkForStudent } from '../../utils/testResolver';
import WorkspaceOverviewTab from './components/WorkspaceOverviewTab';
import WorkspaceHomeworksTab from './components/WorkspaceHomeworksTab';
import WorkspaceCoachingTab from './components/WorkspaceCoachingTab';

const TeacherRemedialTracker = lazy(() => import('../../components/teacher/TeacherRemedialTracker'));
const TeacherStudentMistakesPool = lazy(() => import('../../components/teacher/TeacherStudentMistakesPool'));
const StudentResultsPage = lazy(() => import('../../pages/StudentResultsPage'));
const StudentDersligPage = lazy(() => import('../../pages/StudentDersligPage'));
const MebWeeklyCurriculumPage = lazy(() => import('../../pages/MebWeeklyCurriculumPage'));

const WORKSPACE_TABS = [
  { id: 'overview', label: 'Genel Bakış & Koçluk', icon: LayoutGrid },
  { id: 'homeworks', label: 'Ödev Dağıtımı & Takip', icon: BookMarked },
  { id: 'coaching', label: 'Program & Görüşmeler', icon: Calendar },
  { id: 'tracking', label: 'MEB & Kaynak Takibi', icon: BookOpen },
  { id: 'remedials', label: 'Telafi & Hata Havuzu', icon: Scissors },
  { id: 'results', label: 'Tüm Sonuçlar & Karne', icon: Award }
];

function TabFallback() {
  return (
    <div className="flex min-h-[260px] items-center justify-center rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/80 text-sm font-bold text-[var(--color-text-muted)]">
      Modül yükleniyor...
    </div>
  );
}

export default function TeacherStudentWorkspace() {
  const { studentId: routeStudentId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const { currentUser } = useAuth();
  const { selectedStudent, selectedStudentId, selectStudent, openStudentPreview, openOperations } = useWorkspace();

  const { submissions = [], approveSubmission, rejectSubmission } = useEvaluation();
  const { homeworks = [], addHomework, deleteHomework } = useHomework();
  const { tests = [] } = useQuestionBank();
  const { books = [] } = useTrackedBooks() || {};
  const {
    isStudentCoached,
    toggleCoachedStudent,
    getCoachingNoteForStudent,
    saveCoachingNote,
    getMeetingsForStudent,
    addCoachingMeeting
  } = useCoaching();
  const { data: curData } = useCurriculum();

  const activeTab = searchParams.get('tab') || 'overview';
  const [trackingSubTab, setTrackingSubTab] = useState('derslig');
  const [remedialSubTab, setRemedialSubTab] = useState('tracker');
  const [openComposerOnHw, setOpenComposerOnHw] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [isPrintChartOpen, setIsPrintChartOpen] = useState(false);
  const [isSavingNote, setIsSavingNote] = useState(false);

  useEffect(() => {
    if (routeStudentId && String(routeStudentId) !== String(selectedStudentId)) {
      selectStudent(routeStudentId);
    }
  }, [routeStudentId, selectedStudentId, selectStudent]);

  useEffect(() => {
    if (!selectedStudent || typeof getCoachingNoteForStudent !== 'function') {
      setNoteText('');
      return;
    }
    const existing = getCoachingNoteForStudent(selectedStudent.id);
    setNoteText(existing?.note || existing?.content || '');
  }, [selectedStudent, getCoachingNoteForStudent]);

  const setActiveTab = (tabId) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tabId);
    setSearchParams(next, { replace: true });
  };

  const studentSubs = useMemo(() => {
    if (!selectedStudent) return [];
    const uid = toUUID(selectedStudent.id);
    return (submissions || [])
      .filter((s) => toUUID(s.studentId) === uid || String(s.studentId) === String(selectedStudent.id))
      .sort((a, b) => new Date(b.submittedAt || b.createdAt || 0) - new Date(a.submittedAt || a.createdAt || 0));
  }, [submissions, selectedStudent]);

  const pendingStudentSubs = useMemo(
    () => studentSubs.filter((s) => s.approvalStatus === 'pending' || s.status === 'pending' || s.isApproved === false),
    [studentSubs]
  );

  const studentHomeworks = useMemo(() => {
    if (!selectedStudent) return [];
    return (homeworks || [])
      .filter((hw) => isHomeworkForStudent(hw, selectedStudent))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [homeworks, selectedStudent]);

  const { completedHwCount, overdueHwCount } = useMemo(() => {
    const now = Date.now();
    let done = 0;
    let over = 0;
    studentHomeworks.forEach((hw) => {
      const matched = studentSubs.some(
        (s) => String(s.homeworkId) === String(hw.id) || (hw.testId && String(s.testId) === String(hw.testId))
      );
      if (matched) done += 1;
      else if (hw.dueDate && new Date(hw.dueDate).getTime() < now) over += 1;
    });
    return { completedHwCount: done, overdueHwCount: over };
  }, [studentHomeworks, studentSubs]);

  const avgScore = useMemo(() => {
    const scores = studentSubs.map((s) => getSubmissionScorePct(s)).filter((v) => v !== null);
    if (!scores.length) return 0;
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }, [studentSubs]);

  const isCoached = useMemo(() => {
    if (!selectedStudent || typeof isStudentCoached !== 'function') return false;
    return isStudentCoached(selectedStudent.id);
  }, [isStudentCoached, selectedStudent]);

  const studentMeetings = useMemo(() => {
    if (!selectedStudent || typeof getMeetingsForStudent !== 'function') return [];
    return getMeetingsForStudent(selectedStudent.id) || [];
  }, [selectedStudent, getMeetingsForStudent]);

  const subjectStats = useMemo(() => {
    const map = {};
    const testMap = new globalThis.Map((tests || []).map((t) => [String(t.id), t]));
    const subMap = new globalThis.Map((curData?.subjects || []).map((sub) => [String(sub.id), sub.name]));

    studentSubs.forEach((s) => {
      const testObj = testMap.get(String(s.testId));
      const subjectName =
        s.subjectName ||
        (s.subjectId && subMap.get(String(s.subjectId))) ||
        (testObj?.subjectId && subMap.get(String(testObj.subjectId))) ||
        testObj?.subject ||
        'Genel';
      const pct = getSubmissionScorePct(s);
      if (pct === null) return;
      if (!map[subjectName]) map[subjectName] = { sum: 0, count: 0 };
      map[subjectName].sum += pct;
      map[subjectName].count += 1;
    });

    return Object.entries(map)
      .map(([name, d]) => ({ name, avg: Math.round(d.sum / d.count), count: d.count }))
      .sort((a, b) => b.count - a.count);
  }, [studentSubs, tests, curData]);

  const handleSaveNote = async () => {
    if (!selectedStudent || !currentUser) return;
    setIsSavingNote(true);
    try {
      await saveCoachingNote({
        teacherId: currentUser.id,
        studentId: selectedStudent.id,
        note: noteText.trim(),
        updatedAt: new Date().toISOString()
      });
      showToast('Koçluk notu güncellendi', 'success');
    } catch {
      showToast('Not kaydedilirken hata oluştu', 'error');
    } finally {
      setIsSavingNote(false);
    }
  };

  const handleToggleCoaching = async () => {
    if (!selectedStudent || !currentUser) return;
    await toggleCoachedStudent(currentUser.id, selectedStudent.id);
    showToast(isCoached ? 'Öğrenci koçluktan çıkarıldı' : 'Öğrenci koçluk kapsamına alındı', 'success');
  };

  return (
    <PageShell maxWidth="max-w-7xl">
      <PageHeader
        title="Öğrenci Yönetim Çalışma Alanı"
        subtitle={
          selectedStudent
            ? `${selectedStudent.name} · Ödev atama, koçluk notları, konu takibi, telafi ve sonuç yönetimi tek merkezde`
            : 'Bir öğrenci seçerek tüm akademik süreçlerini tek ekranda yönetin'
        }
        icon="🧭"
        iconGradient="from-indigo-500 via-violet-500 to-fuchsia-500"
        backTo="/teacher"
        backLabel="Öğretmen Masası"
        actions={
          selectedStudent && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleCoaching}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-extrabold transition ${
                  isCoached
                    ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400'
                }`}
              >
                <UserCheck size={14} /> {isCoached ? 'Koçlukta (Aktif)' : 'Koçluğa Al'}
              </button>
              <button
                type="button"
                onClick={() => setIsPrintChartOpen(true)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3.5 py-2 text-xs font-black text-emerald-600 transition hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Printer size={14} /> Çizelge Yazdır (MEB · Kaynak)
              </button>
              <button
                type="button"
                onClick={() => openStudentPreview(selectedStudent.id)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/12 px-3.5 py-2 text-xs font-black text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-300"
              >
                <Eye size={14} /> Öğrenci Gözünden Gör (v2)
              </button>
              <button
                type="button"
                onClick={() => navigate(`/coaching/${selectedStudent.id}`)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-black text-white shadow-md shadow-indigo-500/20 hover:opacity-95"
              >
                <MapIcon size={14} /> Haftalık Program Editörü
              </button>
            </div>
          )
        }
      />

      <ActiveStudentBar compact />

      {!selectedStudent ? (
        <EmptyState
          icon="👥"
          title="Henüz öğrenci bulunamadı"
          description="Sisteme öğrenci ekledikten sonra buradan tüm modüllerini tek çalışma alanında yönetebilirsiniz."
          actionLabel="Öğretmen Masasına Dön"
          onAction={() => navigate('/teacher')}
        />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard
              label="Çözülen Test & Sınav"
              value={studentSubs.length}
              subtext={pendingStudentSubs.length > 0 ? `${pendingStudentSubs.length} onay bekliyor` : 'Tüm kayıtlar işlendi'}
              icon="✅"
              tone="emerald"
              onClick={() => setActiveTab('results')}
            />
            <StatCard
              label="Genel Başarı Ortalaması"
              value={`%${avgScore}`}
              subtext="Onaylı testlerin ortalaması"
              icon="📈"
              tone="indigo"
              onClick={() => setActiveTab('overview')}
            />
            <StatCard
              label="Ödev Tamamlama"
              value={`${completedHwCount} / ${studentHomeworks.length}`}
              subtext={overdueHwCount > 0 ? `⚠️ ${overdueHwCount} gecikmiş görev` : 'Atanan görev durumu'}
              icon="📚"
              tone={overdueHwCount > 0 ? 'amber' : 'sky'}
              onClick={() => setActiveTab('homeworks')}
            />
            <StatCard
              label="Koçluk & Takip"
              value={isCoached ? 'Koçlukta' : 'Standart'}
              subtext={`${selectedStudent.grade || 5}. Sınıf Müfredatı`}
              icon="🎯"
              tone="sky"
              onClick={() => setActiveTab('coaching')}
            />
          </div>

          <nav
            aria-label="Öğrenci Çalışma Alanı Sekmeleri"
            className="flex flex-wrap items-center gap-1.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-2 shadow-sm backdrop-blur-xl"
          >
            {WORKSPACE_TABS.map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setOpenComposerOnHw(false);
                    setActiveTab(t.id);
                  }}
                  className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    active
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
                  }`}
                >
                  <Icon size={14} />
                  <span>{t.label}</span>
                  {t.id === 'homeworks' && overdueHwCount > 0 && (
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-black ${active ? 'bg-white/20 text-white' : 'bg-rose-500 text-white'}`}>
                      {overdueHwCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {activeTab === 'overview' && (
            <WorkspaceOverviewTab
              selectedStudent={selectedStudent}
              pendingStudentSubs={pendingStudentSubs}
              subjectStats={subjectStats}
              studentSubs={studentSubs}
              noteText={noteText}
              setNoteText={setNoteText}
              isSavingNote={isSavingNote}
              onSaveNote={handleSaveNote}
              onApproveSub={async (id) => {
                await approveSubmission(id);
                showToast('Sonuç onaylandı', 'success');
              }}
              onRejectSub={async (id) => {
                await rejectSubmission(id, 'Öğretmen çalışma alanından reddedildi');
                showToast('Sonuç reddedildi', 'info');
              }}
              onGoResults={() => setActiveTab('results')}
              onGoOperationsApprovals={() => openOperations('approvals')}
              onQuickAssignHomework={() => {
                setOpenComposerOnHw(true);
                setActiveTab('homeworks');
              }}
              onGoRemedials={() => setActiveTab('remedials')}
            />
          )}

          {activeTab === 'homeworks' && (
            <WorkspaceHomeworksTab
              selectedStudent={selectedStudent}
              currentUser={currentUser}
              studentHomeworks={studentHomeworks}
              studentSubs={studentSubs}
              tests={tests}
              books={books}
              addHomework={addHomework}
              deleteHomework={deleteHomework}
              onOpenOperationsHomeworks={() => openOperations('homeworks')}
              defaultOpenComposer={openComposerOnHw}
            />
          )}

          {activeTab === 'coaching' && (
            <WorkspaceCoachingTab
              selectedStudent={selectedStudent}
              currentUser={currentUser}
              studentMeetings={studentMeetings}
              addCoachingMeeting={addCoachingMeeting}
            />
          )}

          {activeTab === 'tracking' && (
            <div className="flex flex-col gap-3">
              <div className="flex w-fit items-center gap-1.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 p-1.5">
                <button
                  type="button"
                  onClick={() => setTrackingSubTab('derslig')}
                  className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                    trackingSubTab === 'derslig' ? 'bg-indigo-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  Konu &amp; Kaynak Kitap Takibi
                </button>
                <button
                  type="button"
                  onClick={() => setTrackingSubTab('meb')}
                  className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                    trackingSubTab === 'meb' ? 'bg-indigo-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  MEB Haftalık Kazanım Takvimi
                </button>
              </div>
              <EmbeddedHubProvider>
                <Suspense fallback={<TabFallback />}>
                  {trackingSubTab === 'derslig' ? (
                    <StudentDersligPage defaultTab="curriculum" />
                  ) : (
                    <MebWeeklyCurriculumPage />
                  )}
                </Suspense>
              </EmbeddedHubProvider>
            </div>
          )}

          {activeTab === 'remedials' && (
            <div className="flex flex-col gap-3">
              <div className="flex w-fit items-center gap-1.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 p-1.5">
                <button
                  type="button"
                  onClick={() => setRemedialSubTab('tracker')}
                  className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                    remedialSubTab === 'tracker' ? 'bg-rose-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  Atanan Telafiler &amp; Ustalık
                </button>
                <button
                  type="button"
                  onClick={() => setRemedialSubTab('mistakes')}
                  className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-extrabold transition ${
                    remedialSubTab === 'mistakes' ? 'bg-rose-600 text-white shadow-xs' : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  Öğrencinin Hata Havuzu
                </button>
              </div>
              <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl sm:p-5">
                <Suspense fallback={<TabFallback />}>
                  {remedialSubTab === 'tracker' ? (
                    <TeacherRemedialTracker isDark={isDark} targetStudentId={selectedStudent.id} />
                  ) : (
                    <TeacherStudentMistakesPool
                      student={selectedStudent}
                      isDark={isDark}
                      onLaunchSlicer={() => openOperations('remedials')}
                    />
                  )}
                </Suspense>
              </div>
            </div>
          )}

          {activeTab === 'results' && (
            <EmbeddedHubProvider>
              <Suspense fallback={<TabFallback />}>
                <StudentResultsPage studentId={selectedStudent.id} embedded />
              </Suspense>
            </EmbeddedHubProvider>
          )}
        </>
      )}

      <StudentMebSourcePrintModal
        isOpen={isPrintChartOpen}
        onClose={() => setIsPrintChartOpen(false)}
        initialStudentId={selectedStudent?.id || null}
      />
    </PageShell>
  );
}
