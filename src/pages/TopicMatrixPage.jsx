import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Plus,
  Repeat,
  Search,
  Sparkles,
  Target,
  AlertTriangle,
  TrendingUp,
  UserCheck,
  Award,
  SlidersHorizontal,
  Pencil,
  FolderPlus,
  Map as MapIcon,
  ArrowUp,
  ArrowDown,
  RotateCcw,
  BookMarked
} from 'lucide-react';
import { PageHeader, PageShell, StatCard, EmptyState } from '../components/v2';
import { showToast } from '../components/ui/Toast';
import { useUser } from '../context/UserContext';
import { useCoaching } from '../context/CoachingContext';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { normalizeWeeklyProgram, DAYS } from '../utils/programHelpers';
import { getTurkeyToday } from '../utils/dateHelpers';
import { toUUID, dbGetTopicMatrixConfig, dbSaveTopicMatrixConfig } from '../services/supabaseService';
import {
  buildTopicMatrix,
  getTodayDayKey,
  MATRIX_MIN_QUESTIONS,
  loadTopicMatrixConfigLocal,
  saveTopicMatrixConfigLocal
} from '../features/topic-matrix/domain/topicMatrixSelectors';
import AssignSourceModal from '../features/topic-matrix/components/AssignSourceModal';
import EditMappingsModal from '../features/topic-matrix/components/EditMappingsModal';
import StudySourceModal from '../features/student-adventure/components/StudySourceModal';
import { getStudySourceTypeMeta } from '../features/student-adventure/domain/studySourceTypes';

const LEVEL_BADGE_STYLE = {
  weak: 'bg-rose-500/12 text-rose-600 dark:text-rose-300 border-rose-500/25',
  developing: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25',
  mastered: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  starting: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25'
};

const LEVEL_DOT = {
  weak: 'bg-rose-500',
  developing: 'bg-amber-500',
  mastered: 'bg-emerald-500',
  starting: 'bg-sky-500'
};

const BAR_COLOR = {
  weak: 'bg-rose-500',
  developing: 'bg-amber-500',
  mastered: 'bg-emerald-500',
  starting: 'bg-sky-500'
};

export default function TopicMatrixPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { users = [] } = useUser() || {};
  const { coachingProfiles = [], saveCoachingProfile, refreshCoaching } = useCoaching() || {};
  const { books = [], bookTests = [], refreshTrackedBooks } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation() || {};

  const students = useMemo(
    () =>
      (users || [])
        .filter((u) => u && u.role === 'student')
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'tr')),
    [users]
  );

  const [selectedStudentId, setSelectedStudentId] = useState(searchParams.get('studentId') || '');
  const [selectedSubjectId, setSelectedSubjectId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedThemes, setExpandedThemes] = useState({});
  const [assigningKey, setAssigningKey] = useState(null);
  const [matrixConfig, setMatrixConfig] = useState(() => loadTopicMatrixConfigLocal());
  const [assignModal, setAssignModal] = useState({ isOpen: false, theme: null });
  const [editModal, setEditModal] = useState({ isOpen: false, theme: null, tab: 'topics' });
  const [studySourceModal, setStudySourceModal] = useState({ isOpen: false, stage: null });

  useEffect(() => {
    if (!selectedStudentId && students.length > 0) setSelectedStudentId(String(students[0].id));
  }, [selectedStudentId, students]);

  useEffect(() => {
    if (selectedStudentId && searchParams.get('studentId') !== selectedStudentId) {
      const next = new URLSearchParams(searchParams);
      next.set('studentId', selectedStudentId);
      setSearchParams(next, { replace: true });
    }
  }, [selectedStudentId, searchParams, setSearchParams]);

  const didRefreshBooksRef = useRef(false);
  useEffect(() => {
    if (didRefreshBooksRef.current) return;
    didRefreshBooksRef.current = true;
    if (typeof refreshTrackedBooks === 'function') refreshTrackedBooks(false);
    dbGetTopicMatrixConfig().then((remote) => {
      if (remote) setMatrixConfig(saveTopicMatrixConfigLocal(remote));
    });
  }, [refreshTrackedBooks]);

  const selectedStudent = useMemo(
    () =>
      students.find(
        (s) =>
          String(s.id) === String(selectedStudentId) ||
          (toUUID(s.id) && toUUID(s.id) === toUUID(selectedStudentId))
      ) || null,
    [students, selectedStudentId]
  );

  const activeProfile = useMemo(() => {
    if (!selectedStudent) return null;
    const sId = String(selectedStudent.id);
    const sUuid = toUUID(sId);
    return (
      (coachingProfiles || []).find((p) => {
        if (!p) return false;
        const pSid = String(p.studentId || p.student_id || '');
        return pSid === sId || (sUuid && toUUID(pSid) === sUuid);
      }) || null
    );
  }, [coachingProfiles, selectedStudent]);

  const matrix = useMemo(
    () =>
      buildTopicMatrix({
        student: selectedStudent,
        coachingProfile: activeProfile,
        books,
        bookTests,
        submissions,
        users,
        matrixConfig
      }),
    [selectedStudent, activeProfile, books, bookTests, submissions, users, matrixConfig]
  );

  const todayKey = useMemo(() => getTodayDayKey(), []);
  const todayLabel = useMemo(() => DAYS.find((d) => d.key === todayKey)?.long || 'Bugün', [todayKey]);

  const toggleTheme = useCallback((themeId) => {
    setExpandedThemes((prev) => ({ ...prev, [themeId]: !prev[themeId] }));
  }, []);

  const handleSaveConfig = useCallback(async (nextConfig) => {
    const savedLocal = saveTopicMatrixConfigLocal(nextConfig);
    setMatrixConfig(savedLocal);
    const ok = await dbSaveTopicMatrixConfig(savedLocal);
    showToast(ok ? 'Değişiklikler kaydedildi ve tüm öğrencilerde/haritada güncellendi!' : 'Yerel olarak kaydedildi (sunucu eşitlemesi başarısız).', ok ? 'success' : 'warning');
  }, []);

  const handleMoveThemeInSubject = useCallback(
    async (subj, themeIdx, dir) => {
      const targetIdx = themeIdx + dir;
      if (targetIdx < 0 || targetIdx >= subj.themes.length) return;
      const orderedIds = subj.themes.map((t) => String(t.id));
      const [moved] = orderedIds.splice(themeIdx, 1);
      orderedIds.splice(targetIdx, 0, moved);
      await handleSaveConfig({
        ...matrixConfig,
        stageOrderBySubject: {
          ...(matrixConfig.stageOrderBySubject || {}),
          [subj.canon]: orderedIds
        }
      });
    },
    [matrixConfig, handleSaveConfig]
  );

  const handleResetSubjectOrder = useCallback(
    async (subjCanon) => {
      const nextOrders = { ...(matrixConfig.stageOrderBySubject || {}) };
      delete nextOrders[subjCanon];
      await handleSaveConfig({
        ...matrixConfig,
        stageOrderBySubject: nextOrders
      });
    },
    [matrixConfig, handleSaveConfig]
  );

  const handleAssignMultipleTests = useCallback(
    async ({ book, tests, assignments, targetDayKey, theme, alsoPinToTheme }) => {
      if (!selectedStudent || typeof saveCoachingProfile !== 'function') {
        showToast('Önce bir öğrenci seçin.', 'warning');
        return;
      }
      const todayYMD = getTurkeyToday();
      const effectiveAssignments = Array.isArray(assignments) && assignments.length > 0
        ? assignments
        : (tests || []).map((tt) => ({
            test: tt,
            scheduledDate: todayYMD,
            dayKey: targetDayKey || todayKey,
            dueDate: todayYMD
          }));

      const now = Date.now();
      const itemsByDayKey = new Map();
      const distinctDates = new Set();

      effectiveAssignments.forEach((a, idx) => {
        const tt = a.test;
        const dk = a.dayKey || targetDayKey || todayKey;
        const sDate = a.scheduledDate || todayYMD;
        const dDate = a.dueDate || sDate;
        distinctDates.add(sDate);

        const item = {
          id: `tm_${now}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
          title: `${tt.name} (${book.title})`,
          subject: theme?.subjectName || book.subjectNames?.[0] || 'Genel',
          topic: tt.topicName || theme?.name || '',
          ...(theme?.id ? { themeId: theme.id } : {}),
          duration: Math.max(10, Math.round((tt.questionCount || 15) * 1.5)),
          type: 'test',
          source: 'topic-matrix',
          done: false,
          repeatType: 'none',
          isRecurring: false,
          scheduledDate: sDate,
          specificDate: sDate,
          singleDate: sDate,
          targetDate: sDate,
          date: sDate,
          dueDate: dDate,
          bookId: book.id,
          bookTitle: book.title,
          testId: tt.id,
          bookTestId: tt.id,
          createdAt: new Date().toISOString()
        };

        if (!itemsByDayKey.has(dk)) itemsByDayKey.set(dk, []);
        itemsByDayKey.get(dk).push(item);
      });

      const rawWeekly = normalizeWeeklyProgram(activeProfile?.weeklyProgram);
      const updatedWeeklyProgram = rawWeekly.map((dayRow) => {
        const toAdd = itemsByDayKey.get(dayRow.day);
        return toAdd && toAdd.length > 0
          ? { ...dayRow, items: [...(dayRow.items || []), ...toAdd] }
          : dayRow;
      });
      await saveCoachingProfile({
        ...(activeProfile || {}),
        studentId: selectedStudent.id,
        weeklyProgram: updatedWeeklyProgram
      });
      if (typeof refreshCoaching === 'function') await refreshCoaching(true);

      if (alsoPinToTheme && theme?.id) {
        const prevPinned = Array.isArray(matrixConfig.pinnedTestsByTheme?.[theme.id])
          ? matrixConfig.pinnedTestsByTheme[theme.id]
          : [];
        const testIdsToPin = effectiveAssignments.map((a) => String(a.test.id));
        const mergedPinned = Array.from(new Set([...prevPinned, ...testIdsToPin]));
        const nextCfg = {
          ...matrixConfig,
          pinnedTestsByTheme: {
            ...(matrixConfig.pinnedTestsByTheme || {}),
            [theme.id]: mergedPinned
          }
        };
        setMatrixConfig(saveTopicMatrixConfigLocal(nextCfg));
        await dbSaveTopicMatrixConfig(nextCfg);
      }

      const count = effectiveAssignments.length;
      if (distinctDates.size === 1) {
        const onlyDate = Array.from(distinctDates)[0];
        showToast(`${count} test ${onlyDate} tarihine planlandı!`, 'success');
      } else {
        showToast(`${count} test ${distinctDates.size} farklı güne planlandı!`, 'success');
      }
    },
    [selectedStudent, activeProfile, saveCoachingProfile, refreshCoaching, todayKey, matrixConfig]
  );

  const handleAssignToToday = useCallback(
    async ({ theme, mode, specificTest = null }) => {
      if (!selectedStudent || typeof saveCoachingProfile !== 'function') {
        showToast('Önce bir öğrenci seçin.', 'warning');
        return;
      }
      const busyId = specificTest ? `${theme.id}::${specificTest.id}` : `${theme.id}::${mode}`;
      setAssigningKey(busyId);
      try {
        let title = '';
        let duration = 20;
        let taskType = 'study';
        let bookId = null;
        let testId = null;
        let bookTitle = '';
        let targetTopicName = theme.name;

        if (specificTest) {
          title = `${specificTest.name} (${specificTest.bookTitle})`;
          duration = Math.max(10, Math.round((specificTest.questionCount || 15) * 1.5));
          taskType = 'test';
          bookId = specificTest.bookId;
          testId = specificTest.id;
          bookTitle = specificTest.bookTitle;
          targetTopicName = specificTest.topicName || theme.name;
        } else if (mode === 'study') {
          title = theme.nextTopicToStudy ? `Konu Çalış: ${theme.nextTopicToStudy.title}` : `Konu Çalış: ${theme.name}`;
          duration = 20;
          taskType = 'study';
        } else if (mode === 'remedial') {
          const test = theme.nextUnsolvedTest;
          title = test ? `Telafi & Ek Test: ${theme.name} — ${test.name}` : `Konu Tekrarı & Yanlış Kapatma: ${theme.name}`;
          duration = 25;
          taskType = test ? 'test' : 'remedial';
          if (test) {
            bookId = test.bookId;
            testId = test.id;
            bookTitle = test.bookTitle;
          }
        } else {
          const test = theme.nextUnsolvedTest;
          if (!test) {
            title = `Kısa Tekrar: ${theme.name}`;
            duration = 15;
            taskType = 'review';
          } else {
            title = `${test.name} (${test.bookTitle})`;
            duration = Math.max(10, Math.round((test.questionCount || 15) * 1.5));
            taskType = 'test';
            bookId = test.bookId;
            testId = test.id;
            bookTitle = test.bookTitle;
            targetTopicName = test.topicName || theme.name;
          }
        }

        const todayYMD = getTurkeyToday();
        const newItem = {
          id: `tm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          title,
          subject: theme.subjectName,
          topic: targetTopicName,
          themeId: theme.id,
          duration,
          type: taskType,
          source: 'topic-matrix',
          done: false,
          repeatType: 'none',
          isRecurring: false,
          scheduledDate: todayYMD,
          specificDate: todayYMD,
          singleDate: todayYMD,
          targetDate: todayYMD,
          date: todayYMD,
          dueDate: todayYMD,
          ...(bookId ? { bookId, bookTitle } : {}),
          ...(testId ? { testId, bookTestId: testId } : {}),
          createdAt: new Date().toISOString()
        };

        const rawWeekly = normalizeWeeklyProgram(activeProfile?.weeklyProgram);
        const updatedWeeklyProgram = rawWeekly.map((dayRow) =>
          dayRow.day === todayKey ? { ...dayRow, items: [...(dayRow.items || []), newItem] } : dayRow
        );

        await saveCoachingProfile({
          ...(activeProfile || {}),
          studentId: selectedStudent.id,
          weeklyProgram: updatedWeeklyProgram
        });
        if (typeof refreshCoaching === 'function') await refreshCoaching(true);
        showToast(`"${title}" bugüne (${todayLabel}) eklendi!`, 'success');
      } catch (err) {
        console.error('Topic matrix assign error:', err);
        showToast('Görev eklenirken bir hata oluştu.', 'error');
      } finally {
        setAssigningKey(null);
      }
    },
    [selectedStudent, activeProfile, saveCoachingProfile, refreshCoaching, todayKey, todayLabel]
  );

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matrix.subjects
      .filter((s) => selectedSubjectId === 'all' || s.id === selectedSubjectId)
      .map((s) => ({
        ...s,
        themes: s.themes.filter((t) => {
          if (statusFilter === 'weak' && t.level.key !== 'weak') return false;
          if (statusFilter === 'developing' && t.level.key !== 'developing') return false;
          if (statusFilter === 'starting' && t.level.key !== 'starting') return false;
          if (statusFilter === 'mastered' && t.level.key !== 'mastered') return false;
          if (statusFilter === 'unstudied' && t.studyStatus === 'completed') return false;
          if (q) {
            return (
              t.name.toLowerCase().includes(q) ||
              t.subTopics.some((st) => st.title.toLowerCase().includes(q)) ||
              t.tests.some((tt) => tt.name.toLowerCase().includes(q) || tt.bookTitle.toLowerCase().includes(q))
            );
          }
          return true;
        })
      }))
      .filter((s) => s.themes.length > 0);
  }, [matrix.subjects, selectedSubjectId, statusFilter, searchQuery]);

  const { stats } = matrix;

  return (
    <PageShell>
      <PageHeader
        title="Tema Takip Matrisi"
        subtitle="Her dersin temalarını sırayla takip et: çalışıldı mı, kaç soru çözüldü, başarı % kaç ve tek tıkla bugüne görev ata."
        icon={Target}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 shadow-sm">
              <UserCheck size={16} className="text-indigo-500" />
              <select
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
                className="bg-transparent text-sm font-semibold text-[var(--color-text-primary)] outline-none"
                aria-label="Öğrenci seçin"
              >
                {students.length === 0 ? (
                  <option value="">Öğrenci bulunamadı</option>
                ) : (
                  students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name || s.email}
                    </option>
                  ))
                )}
              </select>
            </div>
            <button
              type="button"
              onClick={() => setAssignModal({ isOpen: true, theme: null })}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <FolderPlus size={14} /> Kitap &amp; Test Seç
            </button>
            <button
              type="button"
              onClick={() => setEditModal({ isOpen: true, theme: null, tab: 'books' })}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-bold text-[var(--color-text-primary)] shadow-sm transition hover:border-indigo-400"
            >
              <SlidersHorizontal size={14} /> Kaynak Sırası
            </button>
            <button
              type="button"
              onClick={() => navigate(selectedStudentId ? `/student/macera?studentId=${encodeURIComponent(selectedStudentId)}` : '/student/macera')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/12 px-3 py-1.5 text-xs font-bold text-amber-700 shadow-sm transition hover:bg-amber-500 hover:text-white dark:text-amber-300"
            >
              <MapIcon size={14} /> Harita Önizle
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <Clock size={14} /> Bugün: {todayLabel}
            </span>
          </div>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <button type="button" onClick={() => setStatusFilter('all')} className="text-left">
          <StatCard
            label="Çalışılan Konu"
            value={`${stats.studiedSubTopics}/${stats.totalSubTopics}`}
            sub={`${stats.studiedThemes}/${stats.totalThemes} tema · %${stats.studyPct}`}
            icon={BookOpen}
            tone="indigo"
          />
        </button>
        <button type="button" onClick={() => setStatusFilter(statusFilter === 'weak' ? 'all' : 'weak')} className="text-left">
          <StatCard label="Zayıf (<%60)" value={String(stats.weakThemes)} sub="Öncelikli tekrar & ek test" icon={AlertTriangle} tone="rose" />
        </button>
        <button type="button" onClick={() => setStatusFilter(statusFilter === 'developing' ? 'all' : 'developing')} className="text-left">
          <StatCard label="Gelişiyor (%60–84)" value={String(stats.developingThemes)} sub="Pekiştirme aşamasında" icon={TrendingUp} tone="amber" />
        </button>
        <button type="button" onClick={() => setStatusFilter(statusFilter === 'mastered' ? 'all' : 'mastered')} className="text-left">
          <StatCard label="Ustalık (≥%85)" value={String(stats.masteredThemes)} sub="30 günde kısa tekrar" icon={Award} tone="emerald" />
        </button>
        <button type="button" onClick={() => setStatusFilter('all')} className="col-span-2 text-left lg:col-span-1">
          <StatCard
            label="Çözülen Soru"
            value={String(stats.totalQuestions)}
            sub={stats.overallAccuracyPct !== null ? `${stats.solvedTests}/${stats.totalTests} test · %${stats.overallAccuracyPct} başarı` : `${stats.solvedTests}/${stats.totalTests} test`}
            icon={Sparkles}
            tone="sky"
          />
        </button>
      </div>

      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSubjectId('all')}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${selectedSubjectId === 'all' ? 'bg-indigo-600 text-white shadow-sm' : 'bg-[var(--color-surface-2,rgba(148,163,184,0.12))] text-[var(--color-text-secondary)] hover:bg-indigo-500/10'}`}
          >
            Tüm Dersler
          </button>
          {matrix.subjects.map((subj) => (
            <button
              key={subj.id}
              type="button"
              onClick={() => setSelectedSubjectId(subj.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${selectedSubjectId === subj.id ? 'bg-indigo-600 text-white shadow-sm' : 'bg-[var(--color-surface-2,rgba(148,163,184,0.12))] text-[var(--color-text-secondary)] hover:bg-indigo-500/10'}`}
            >
              <span>{subj.emoji}</span>
              <span>{subj.name}</span>
              {subj.weakCount > 0 && <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-black text-white">{subj.weakCount}</span>}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: 'all', label: 'Tümü' },
              { key: 'weak', label: 'Zayıf (<%60)' },
              { key: 'developing', label: 'Gelişiyor (%60–84)' },
              { key: 'starting', label: `Başlangıç (<${MATRIX_MIN_QUESTIONS} soru)` },
              { key: 'mastered', label: 'Ustalık (≥%85)' },
              { key: 'unstudied', label: 'Çalışılmayanlar' }
            ].map((chip) => (
              <button
                key={chip.key}
                type="button"
                onClick={() => setStatusFilter(chip.key)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${statusFilter === chip.key ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200' : 'border-[var(--color-border)] bg-transparent text-[var(--color-text-secondary)] hover:border-indigo-400/50'}`}
              >
                {chip.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tema, alt konu veya test ara..."
              className="w-full rounded-xl border border-[var(--color-border)] bg-transparent py-1.5 pl-8 pr-3 text-xs text-[var(--color-text-primary)] outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {!selectedStudent ? (
        <EmptyState icon={UserCheck} title="Öğrenci seçilmedi" description="Tema takip matrisini görmek için yukarıdan bir öğrenci seçin." />
      ) : filteredSubjects.length === 0 ? (
        <EmptyState icon={Search} title="Filtreye uyan tema bulunamadı" description="Arama metnini temizleyin veya başka bir durum/ders filtresi seçin." />
      ) : (
        <div className="flex flex-col gap-5">
          {filteredSubjects.map((subj) => (
            <section key={subj.id} className="overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] bg-[var(--color-surface-2,rgba(148,163,184,0.08))] px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{subj.emoji}</span>
                  <h2 className="text-sm font-black text-[var(--color-text-primary)]">{subj.name}</h2>
                  <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300">{subj.themes.length} tema</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-[var(--color-text-secondary)]">
                  {Array.isArray(matrixConfig.stageOrderBySubject?.[subj.canon]) && matrixConfig.stageOrderBySubject[subj.canon].length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleResetSubjectOrder(subj.canon)}
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-bold text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                    >
                      <RotateCcw size={10} /> Sırayı Sıfırla
                    </button>
                  )}
                  <span>Çalışma: <strong className="text-[var(--color-text-primary)]">{subj.studiedSubTopics}/{subj.totalSubTopics}</strong> (%{subj.studyPct})</span>
                  <span>Soru: <strong className="text-[var(--color-text-primary)]">{subj.totalQuestions}</strong></span>
                  {subj.accuracyPct !== null && <span>Başarı: <strong className="text-[var(--color-text-primary)]">%{subj.accuracyPct}</strong></span>}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--color-border)] text-[11px] font-bold uppercase tracking-wide text-[var(--color-text-secondary)]">
                      <th className="px-4 py-2.5">Tema</th>
                      <th className="px-3 py-2.5">Konu Çalışma</th>
                      <th className="px-3 py-2.5">Çözülen Test / Soru</th>
                      <th className="px-3 py-2.5">Başarı %</th>
                      <th className="px-3 py-2.5">Durum</th>
                      <th className="px-4 py-2.5 text-right">Bugüne Tek Tık Görev</th>
                    </tr>
                  </thead>
                  <tbody>
                    {subj.themes.map((theme, themeIdx) => {
                      const isOpen = Boolean(expandedThemes[theme.id]);
                      const lvlKey = theme.level.key;
                      return (
                        <React.Fragment key={theme.id}>
                          <tr className={`border-b border-[var(--color-border)]/70 transition hover:bg-indigo-500/[0.04] ${isOpen ? 'bg-indigo-500/[0.03]' : ''}`}>
                            <td className="px-4 py-3">
                              <button type="button" onClick={() => toggleTheme(theme.id)} className="flex w-full items-center gap-2 text-left">
                                <span className="text-[var(--color-text-secondary)]">{isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</span>
                                <div>
                                  <div className="font-bold text-[var(--color-text-primary)]">{theme.name}</div>
                                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--color-text-secondary)]">
                                    <span>{theme.totalSubTopics} alt konu · {theme.booksGrouped.length} kitap</span>
                                    {Array.isArray(theme.studySources) && theme.studySources.slice(0, 2).map((src) => {
                                      const sm = getStudySourceTypeMeta(src.type);
                                      return (
                                        <span key={src.id} className={`inline-flex items-center rounded border px-1 py-0 text-[9px] font-black ${sm.badgeClass}`}>
                                          {sm.shortLabel}
                                        </span>
                                      );
                                    })}
                                    {Array.isArray(theme.studySources) && theme.studySources.length > 2 && (
                                      <span className="text-[9px] font-bold">+{theme.studySources.length - 2}</span>
                                    )}
                                  </div>
                                </div>
                              </button>
                            </td>
                            <td className="px-3 py-3">
                              <div className="flex items-center gap-2">
                                {theme.studyStatus === 'completed' ? <CheckCircle2 size={14} className="shrink-0 text-emerald-500" /> : <Clock size={14} className="shrink-0 text-[var(--color-text-secondary)]" />}
                                <div className="w-24">
                                  <div className="flex justify-between text-[11px] font-semibold">
                                    <span>{theme.studiedCount}/{theme.totalSubTopics}</span>
                                    <span>%{theme.studyPct}</span>
                                  </div>
                                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                                    <div className="h-full rounded-full bg-indigo-500 transition-all" style={{ width: `${theme.studyPct}%` }} />
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              <div className="font-bold text-[var(--color-text-primary)]">{theme.totalQuestions} soru</div>
                              <div className="text-[11px] text-[var(--color-text-secondary)]">
                                {theme.solvedTests}/{theme.totalTests} test
                                {theme.totalQuestions > 0 && ` · ${theme.correct}D ${theme.wrong}Y ${theme.blank}B`}
                              </div>
                            </td>
                            <td className="px-3 py-3">
                              {theme.totalQuestions >= MATRIX_MIN_QUESTIONS && theme.accuracyPct !== null ? (
                                <div className="w-20">
                                  <span className="text-sm font-black text-[var(--color-text-primary)]">%{theme.accuracyPct}</span>
                                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                                    <div className={`h-full rounded-full ${BAR_COLOR[lvlKey]}`} style={{ width: `${theme.accuracyPct}%` }} />
                                  </div>
                                </div>
                              ) : (
                                <span className="text-[11px] font-semibold text-[var(--color-text-secondary)]">{theme.remainingForEval} soru kaldı</span>
                              )}
                            </td>
                            <td className="px-3 py-3">
                              <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${LEVEL_BADGE_STYLE[lvlKey]}`} title={theme.level.hint}>
                                <span className={`h-1.5 w-1.5 rounded-full ${LEVEL_DOT[lvlKey]}`} />
                                {theme.level.label}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                {theme.studyStatus !== 'completed' && (
                                  <button
                                    type="button"
                                    disabled={assigningKey === `${theme.id}::study`}
                                    onClick={() => handleAssignToToday({ theme, mode: 'study' })}
                                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-bold text-indigo-700 transition hover:bg-indigo-500/20 disabled:opacity-50 dark:text-indigo-200"
                                  >
                                    <BookOpen size={12} /> Çalış
                                  </button>
                                )}
                                {lvlKey === 'weak' ? (
                                  <button
                                    type="button"
                                    disabled={assigningKey === `${theme.id}::remedial`}
                                    onClick={() => handleAssignToToday({ theme, mode: 'remedial' })}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-700 transition hover:bg-rose-500/25 disabled:opacity-50 dark:text-rose-200"
                                  >
                                    <Repeat size={12} /> Telafi Ata
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={assigningKey === `${theme.id}::solve`}
                                    onClick={() => handleAssignToToday({ theme, mode: 'solve' })}
                                    className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-200"
                                  >
                                    <Plus size={12} /> {theme.nextUnsolvedTest ? 'Test Ata' : 'Tekrar Ata'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setAssignModal({ isOpen: true, theme })}
                                  title="Kitap ve test seçerek ata"
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-transparent px-2 py-1 text-[11px] font-bold text-[var(--color-text-secondary)] transition hover:border-indigo-400 hover:text-indigo-600"
                                >
                                  <FolderPlus size={12} /> Seç
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditModal({ isOpen: true, theme, tab: 'topics' })}
                                  title="Konu başlıklarını, alt konuları ve konu çalışma kaynaklarını düzenle"
                                  className="inline-flex items-center gap-1 rounded-lg border border-violet-500/30 bg-violet-500/10 px-2 py-1 text-[11px] font-bold text-violet-700 transition hover:bg-violet-500/20 dark:text-violet-300"
                                >
                                  <BookMarked size={12} /> Konu
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditModal({ isOpen: true, theme, tab: 'tests' })}
                                  title="Soru bankası bölümlerini ve testleri bağla / düzenle"
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-bold text-amber-700 transition hover:bg-amber-500/20 dark:text-amber-300"
                                >
                                  <Pencil size={12} /> Test
                                </button>
                                <div className="inline-flex items-center rounded-lg border border-[var(--color-border)] overflow-hidden">
                                  <button
                                    type="button"
                                    disabled={themeIdx === 0 || Boolean(searchQuery.trim()) || statusFilter !== 'all'}
                                    onClick={() => handleMoveThemeInSubject(subj, themeIdx, -1)}
                                    title="Temayı yukarı taşı"
                                    className="px-1 py-1 text-[var(--color-text-secondary)] hover:bg-slate-500/10 disabled:opacity-30"
                                  >
                                    <ArrowUp size={11} />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={themeIdx === subj.themes.length - 1 || Boolean(searchQuery.trim()) || statusFilter !== 'all'}
                                    onClick={() => handleMoveThemeInSubject(subj, themeIdx, 1)}
                                    title="Temayı aşağı taşı"
                                    className="border-l border-[var(--color-border)] px-1 py-1 text-[var(--color-text-secondary)] hover:bg-slate-500/10 disabled:opacity-30"
                                  >
                                    <ArrowDown size={11} />
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>

                          {isOpen && (
                            <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-2,rgba(148,163,184,0.05))]">
                              <td colSpan={6} className="px-5 py-4">
                                <div className="mb-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-[11px] font-semibold text-[var(--color-text-secondary)]">
                                  <strong className="text-[var(--color-text-primary)]">Öneri:</strong> {theme.level.hint}
                                  {theme.nextUnsolvedTest && (
                                    <span> · Sıradaki test: <strong className="text-[var(--color-text-primary)]">{theme.nextUnsolvedTest.name}</strong> ({theme.nextUnsolvedTest.bookTitle})</span>
                                  )}
                                </div>
                                <div className="grid gap-4 lg:grid-cols-2">
                                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
                                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                      <h3 className="text-xs font-black text-[var(--color-text-primary)]">Alt Konular ({theme.studiedCount}/{theme.totalSubTopics})</h3>
                                      <div className="flex items-center gap-2">
                                        <button type="button" onClick={() => setEditModal({ isOpen: true, theme, tab: 'topics' })} className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-600 hover:underline dark:text-violet-300">
                                          <Pencil size={11} /> Konu Ekle / Düzenle
                                        </button>
                                        <button type="button" onClick={() => setStudySourceModal({ isOpen: true, stage: { ...theme, stepNumber: themeIdx + 1, shortTitle: theme.name } })} className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:underline dark:text-emerald-300">
                                          <BookMarked size={11} /> + Konu Kaynağı
                                        </button>
                                        <button type="button" onClick={() => navigate(`/konu-takibi?studentId=${selectedStudent.id}`)} className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline dark:text-indigo-300">
                                          Aç <ExternalLink size={11} />
                                        </button>
                                      </div>
                                    </div>
                                    {Array.isArray(theme.studySources) && theme.studySources.length > 0 && (
                                      <div className="mb-2.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-violet-500/20 bg-violet-500/[0.04] p-2">
                                        {theme.studySources.map((src) => {
                                          const sm = getStudySourceTypeMeta(src.type);
                                          const SIcon = sm.icon;
                                          return (
                                            <span key={src.id} className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold ${sm.badgeClass}`}>
                                              <SIcon size={10} /> {src.title}
                                              {src.url && (
                                                <a href={src.url} target="_blank" rel="noopener noreferrer" className="ml-0.5 underline">↗</a>
                                              )}
                                            </span>
                                          );
                                        })}
                                      </div>
                                    )}
                                    <ul className="max-h-60 space-y-1 overflow-y-auto pr-1">
                                      {theme.subTopics.map((st) => (
                                        <li key={`${st.unitId}_${st.index}`} className="flex items-start gap-2 rounded-lg px-2 py-1 text-[11px] hover:bg-slate-500/5">
                                          {st.status === 'studied' ? <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-500" /> : <Clock size={13} className="mt-0.5 shrink-0 text-[var(--color-text-secondary)]" />}
                                          <span className={st.status === 'studied' ? 'font-semibold text-[var(--color-text-primary)]' : 'text-[var(--color-text-secondary)]'}>{st.title}{st.isCustom ? ' (özel)' : ''}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>

                                  <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3">
                                    <div className="mb-2 flex items-center justify-between gap-2">
                                      <h3 className="text-xs font-black text-[var(--color-text-primary)]">Eşleşen Kaynak Testleri ({theme.solvedTests}/{theme.totalTests})</h3>
                                      <div className="flex items-center gap-2">
                                        <button type="button" onClick={() => setEditModal({ isOpen: true, theme, tab: 'tests' })} className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 hover:underline dark:text-amber-300">
                                          <Pencil size={11} /> Test Bağla / Düzenle
                                        </button>
                                        <button type="button" onClick={() => setAssignModal({ isOpen: true, theme })} className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 hover:underline dark:text-emerald-300">
                                          <FolderPlus size={11} /> Ödev Ata
                                        </button>
                                      </div>
                                    </div>
                                    {theme.booksGrouped.length === 0 ? (
                                      <p className="text-[11px] text-[var(--color-text-secondary)]">Bu tema ile eşleşen kaynak kitap testi bulunamadı.</p>
                                    ) : (
                                      <div className="max-h-60 space-y-3 overflow-y-auto pr-1">
                                        {theme.booksGrouped.map((bg) => (
                                          <div key={bg.bookId}>
                                            <div className="mb-1 flex items-center justify-between gap-2">
                                              <span className="text-[11px] font-extrabold text-indigo-700 dark:text-indigo-300">{bg.bookTitle}</span>
                                              <button type="button" onClick={() => navigate(`/student/books/${bg.bookId}?studentId=${selectedStudent.id}&fromTeacher=true`)} className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--color-text-secondary)] hover:text-indigo-600">
                                                Kitabı Aç <ExternalLink size={10} />
                                              </button>
                                            </div>
                                            <ul className="space-y-1">
                                              {bg.tests.map((tt) => (
                                                <li key={tt.id} className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border)]/60 px-2 py-1 text-[11px]">
                                                  <div className="min-w-0 flex-1">
                                                    <div className="truncate font-semibold text-[var(--color-text-primary)]">{tt.isCompleted ? '✓ ' : '• '}{tt.name}</div>
                                                    <div className="text-[10px] text-[var(--color-text-secondary)]">
                                                      {tt.isCompleted ? `${tt.correct}D ${tt.wrong}Y ${tt.blank}B${tt.accuracyPct !== null ? ` · %${tt.accuracyPct}` : ''}` : `${tt.questionCount} soru${tt.isOpenEnded ? ' · Açık uçlu' : ''}`}
                                                    </div>
                                                  </div>
                                                  {!tt.isCompleted && (
                                                    <button
                                                      type="button"
                                                      disabled={assigningKey === `${theme.id}::${tt.id}`}
                                                      onClick={() => handleAssignToToday({ theme, specificTest: tt })}
                                                      className="shrink-0 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-50 dark:text-emerald-200"
                                                    >
                                                      + Bugüne
                                                    </button>
                                                  )}
                                                </li>
                                              ))}
                                            </ul>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
      <AssignSourceModal
        isOpen={assignModal.isOpen}
        onClose={() => setAssignModal({ isOpen: false, theme: null })}
        theme={assignModal.theme}
        availableBooks={matrix.availableBooksCatalog}
        todayKey={todayKey}
        onAssignTests={handleAssignMultipleTests}
      />

      <EditMappingsModal
        isOpen={editModal.isOpen}
        onClose={() => setEditModal({ isOpen: false, theme: null, tab: 'topics' })}
        initialTab={editModal.tab}
        theme={editModal.theme}
        availableBooks={matrix.availableBooksCatalog}
        defaultBookSubject={selectedSubjectId !== 'all' ? (matrix.subjects.find((s) => s.id === selectedSubjectId)?.canon || null) : null}
        allBookTopics={matrix.allBookTopics}
        config={matrixConfig}
        onSaveConfig={handleSaveConfig}
      />

      <StudySourceModal
        isOpen={studySourceModal.isOpen}
        onClose={() => setStudySourceModal({ isOpen: false, stage: null })}
        stage={studySourceModal.stage}
        config={matrixConfig}
        onSaveConfig={handleSaveConfig}
      />
    </PageShell>
  );
}
