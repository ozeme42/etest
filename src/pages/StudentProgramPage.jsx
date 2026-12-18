import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  Calendar,
  CalendarDays,
  Plus,
  Layers,
  BookOpen,
  Printer,
  Headphones,
  CheckCircle2,
  Target,
  Eye
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCoaching } from '../context/CoachingContext';
import { useTheme } from '../context/ThemeContext';
import { useHomework } from '../context/HomeworkContext';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { useStudyPlan } from '../context/StudyPlanContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { toUUID } from '../services/supabaseService';

import { PageShell, PageHeader, StatCard } from '../components/v2';
import { useStudentWeeklySchedule } from '../features/dashboard/hooks/useStudentWeeklySchedule';
import DashboardTodayTasks from '../features/dashboard/components/DashboardTodayTasks';
import AddTaskModal from '../components/program/AddTaskModal';
import ProgramTemplatesModal from '../components/program/ProgramTemplatesModal';
import BookDistributorWizardModal from '../components/program/BookDistributorWizardModal';
import CurriculumRoadmapView from '../components/roadmap/CurriculumRoadmapView';
import PrintableWeeklyDocument from '../components/program/PrintableWeeklyDocument';
import { MonthlyListPanel } from '../components/ProgramCenter';
import { normalizeWeeklyProgram } from '../utils/programHelpers';

function getWeekDateRange() {
  const d = new Date();
  const day = d.getDay();
  const diff = d.getDate() - (day === 0 ? 6 : day - 1);
  const mon = new Date(d.setDate(diff));
  const sun = new Date(mon);
  sun.setDate(mon.getDate() + 6);
  const months = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
  const fmt = (dt) => `${dt.getDate()} ${months[dt.getMonth()]}`;
  return `${fmt(mon)} – ${fmt(sun)} ${sun.getFullYear()}`;
}

export default function StudentProgramPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { currentUser, users } = useAuth();
  const { isDark } = useTheme();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const navigate = useNavigate();
  const location = useLocation();

  const studentMembers = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);

  const effectiveStudent = useMemo(() => {
    if (currentUser?.role === 'student') return currentUser;
    const queryStudentId = searchParams.get('studentId');
    if (queryStudentId) {
      const found = studentMembers.find((s) => String(s.id) === String(queryStudentId) || toUUID(s.id) === toUUID(queryStudentId));
      if (found) return found;
    }
    const savedStudentId = localStorage.getItem('etest_selected_student_id');
    if (savedStudentId) {
      const found = studentMembers.find((s) => String(s.id) === String(savedStudentId) || toUUID(s.id) === toUUID(savedStudentId));
      if (found) return found;
    }
    return studentMembers[0] || currentUser;
  }, [currentUser, searchParams, studentMembers]);

  const studentId = effectiveStudent?.id || currentUser?.id;

  const {
    daysOfWeek,
    weekInfo,
    weekOffset,
    handlePrevWeek,
    handleNextWeek,
    handleCurrentWeek,
    todayDayKey,
    activeDayKey,
    setActiveDayKey,
    activeDayConfig,
    fullProcessedWeekMap,
    dayProgramInfo,
    weekTasksCountMap,
    catchUpTasks,
    handleToggleTask,
    handleTaskAction,
    handleAddScheduleTask,
    handleEditScheduleTask,
    handleDeleteScheduleTask,
    getRowTheme,
    coachingProfile,
    topicPool,
    rawWeeklyProgram
  } = useStudentWeeklySchedule(studentId, effectiveStudent);

  const { homeworks = [] } = useHomework();
  const { books = [], bookTests = [] } = useTrackedBooks();
  const { submissions = [] } = useEvaluation();
  const { studyPlans = [], studyAssignments = [] } = useStudyPlan();
  const { curData } = useCurriculum();
  const { saveCoachingProfile, refreshCoaching } = useCoaching();

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    initialTab && ['haftalik', 'aylik', 'konular'].includes(initialTab) ? initialTab : 'haftalik'
  );
  const [isAddTaskModalOpen, setIsAddTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [addTaskModalType, setAddTaskModalType] = useState(null);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showBookDistributorModal, setShowBookDistributorModal] = useState(false);
  const [showAllDayTasks, setShowAllDayTasks] = useState(false);
  const [printMode, setPrintMode] = useState('standard');

  const openAddTaskModal = useCallback((type = null) => {
    setEditingTask(null);
    setAddTaskModalType(type);
    setIsAddTaskModalOpen(true);
  }, []);

  const openEditTaskModal = useCallback((task) => {
    if (!task) return;
    setAddTaskModalType(null);
    setEditingTask(task);
    setIsAddTaskModalOpen(true);
  }, []);

  const closeAddTaskModal = useCallback(() => {
    setIsAddTaskModalOpen(false);
    setEditingTask(null);
    setAddTaskModalType(null);
  }, []);

  useEffect(() => {
    const requestedType = location.state?.openAddTask;
    if (!requestedType) return;
    openAddTaskModal(requestedType === 'rutin' ? 'rutin' : null);
    navigate(location.pathname + location.search, { replace: true, state: null });
  }, [location.state, location.pathname, location.search, navigate, openAddTaskModal]);

  const handlePrintWeekly = useCallback((mode = 'standard') => {
    setPrintMode(mode);
    setTimeout(() => window.print(), 120);
  }, []);

  const weekRange = useMemo(() => getWeekDateRange(), []);

  const { totalWeekTasks, doneWeekTasks, weekPct } = useMemo(() => {
    let total = 0;
    let done = 0;
    const safeProgram = Array.isArray(rawWeeklyProgram) ? rawWeeklyProgram : normalizeWeeklyProgram(rawWeeklyProgram);
    safeProgram.forEach((dayRow) => {
      (dayRow?.items || []).forEach((it) => {
        if (!it) return;
        total++;
        if (it.done) done++;
      });
    });
    return { totalWeekTasks: total, doneWeekTasks: done, weekPct: total > 0 ? Math.round((done / total) * 100) : 0 };
  }, [rawWeeklyProgram]);

  const dayItems = Array.isArray(dayProgramInfo?.items) ? dayProgramInfo.items : [];
  const dayTotal = dayItems.length;
  const dayDone = dayItems.filter((i) => i?.done).length;
  const dayPct = dayTotal > 0 ? Math.round((dayDone / dayTotal) * 100) : 0;

  const { totalTopics, doneTopics } = useMemo(() => {
    if (!Array.isArray(topicPool)) return { totalTopics: 0, doneTopics: 0 };
    let total = 0;
    let done = 0;
    topicPool.forEach((sub) => {
      const list = Array.isArray(sub?.topics) ? sub.topics : [];
      total += list.length;
      done += list.filter((t) => t?.status === 'Tamamlandı').length;
    });
    return { totalTopics: total, doneTopics: done };
  }, [topicPool]);

  const handleSaveTopicPool = useCallback(
    async (newPoolOrFn) => {
      const nextPool = typeof newPoolOrFn === 'function' ? newPoolOrFn(topicPool) : newPoolOrFn;
      await saveCoachingProfile({ ...coachingProfile, studentId, weeklyProgram: rawWeeklyProgram, topicPool: nextPool });
      refreshCoaching?.(true);
    },
    [coachingProfile, studentId, rawWeeklyProgram, topicPool, saveCoachingProfile, refreshCoaching]
  );

  const handleSaveFullWeeklyProgram = useCallback(
    async (nextWeekly) => {
      await saveCoachingProfile({ ...coachingProfile, studentId, weeklyProgram: nextWeekly, topicPool });
      refreshCoaching?.(true);
    },
    [coachingProfile, studentId, topicPool, saveCoachingProfile, refreshCoaching]
  );

  const studentDisplayName = effectiveStudent?.name || effectiveStudent?.username || currentUser?.name || 'Öğrenci';

  if (!currentUser) return null;

  const tabs = [
    { id: 'haftalik', label: isMobile ? 'Haftalık' : 'Haftalık Odak Programı', icon: CalendarDays, gradient: 'from-indigo-500 to-violet-600' },
    { id: 'aylik', label: isMobile ? 'Aylık' : 'Aylık Takvim & Liste', icon: Calendar, gradient: 'from-sky-500 to-indigo-600' },
    { id: 'konular', label: isMobile ? 'Konular' : 'Konu & Hedef Havuzu', icon: Layers, gradient: 'from-fuchsia-500 to-violet-600' }
  ];

  return (
    <PageShell>
      {/* Teacher Student Switcher */}
      {currentUser?.role !== 'student' && studentMembers.length > 0 && (
        <div className="flex items-center gap-2.5 rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 px-3.5 py-2 shadow-2xs backdrop-blur-xl">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-indigo-500">
            <Eye size={14} />
            Öğrenci:
          </span>
          <select
            value={effectiveStudent?.id || ''}
            onChange={(e) => {
              const newId = e.target.value;
              localStorage.setItem('etest_selected_student_id', newId);
              window.dispatchEvent(new CustomEvent('etest_selected_student_changed', { detail: { studentId: newId } }));
              setSearchParams({ studentId: newId });
            }}
            className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
          >
            {studentMembers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name || s.username || s.email}
              </option>
            ))}
          </select>
        </div>
      )}

      <PageHeader
        title="Çalışma Programım"
        subtitle={`${studentDisplayName} · ${weekInfo?.weekRangeLabel || weekRange}`}
        icon={<CalendarDays size={20} />}
        iconGradient="from-indigo-500 via-violet-500 to-fuchsia-500"
        backTo="/student-v2"
        actions={
          <>
            <button
              type="button"
              onClick={() => handlePrintWeekly('standard')}
              title="Programı Yazdır"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-2.5 text-sm font-extrabold text-[var(--color-text)] shadow-xs transition hover:border-indigo-400"
            >
              <Printer size={16} />
              <span className="hidden sm:inline">Yazdır</span>
            </button>
            <button
              type="button"
              onClick={() => setShowTemplatesModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/10 px-3.5 py-2.5 text-sm font-extrabold text-violet-600 transition hover:bg-violet-500 hover:text-white dark:text-violet-300"
            >
              <Layers size={16} />
              <span>Şablonlar</span>
            </button>
            <button
              type="button"
              onClick={() => setShowBookDistributorModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2.5 text-sm font-extrabold text-cyan-600 transition hover:bg-cyan-500 hover:text-white dark:text-cyan-300"
            >
              <BookOpen size={16} />
              <span>Kitap Dağıt</span>
            </button>
            <button
              type="button"
              onClick={() => openAddTaskModal('rutin')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm font-black text-rose-600 transition hover:bg-rose-500 hover:text-white dark:text-rose-300"
            >
              <span aria-hidden="true">🔥</span>
              <span>Rutin Ekle</span>
            </button>
            <button
              type="button"
              onClick={() => openAddTaskModal()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2.5 text-sm font-black text-white shadow-sm transition hover:brightness-110"
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>Görev Ekle</span>
            </button>
          </>
        }
      />

      {/* 3 Clean KPI StatCards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3.5">
        <StatCard
          label="Haftalık İlerleme"
          value={`%${weekPct}`}
          subtext={`${doneWeekTasks} / ${totalWeekTasks} görev tamamlandı`}
          icon={<Calendar size={18} />}
          tone="indigo"
          progressPct={weekPct}
        />
        <StatCard
          label={activeDayConfig?.name || 'Seçili Gün'}
          value={`%${dayPct}`}
          subtext={`${dayDone} / ${dayTotal} günlük görev`}
          icon={<CheckCircle2 size={18} />}
          tone="emerald"
          progressPct={dayPct}
        />
        <div className="col-span-2 sm:col-span-1">
          <StatCard
            label="Konu Havuzu İlerlemesi"
            value={`${doneTopics}`}
            subtext={`${totalTopics} toplam konu içinde`}
            icon={<Target size={18} />}
            tone="amber"
            progressPct={totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0}
          />
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="grid grid-cols-3 gap-1.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-1.5 shadow-sm backdrop-blur-xl sm:p-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-xs font-extrabold transition sm:rounded-2xl sm:text-sm ${
                isActive
                  ? `bg-gradient-to-r ${tab.gradient} text-white shadow-sm`
                  : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
              }`}
            >
              <Icon size={15} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'haftalik' && (
        <DashboardTodayTasks
          isMobile={isMobile}
          isDark={isDark}
          daysOfWeek={daysOfWeek}
          activeDayKey={activeDayKey}
          todayDayKey={todayDayKey}
          weekTasksCountMap={weekTasksCountMap}
          weekInfo={weekInfo}
          weekOffset={weekOffset}
          onPrevWeek={handlePrevWeek}
          onNextWeek={handleNextWeek}
          onCurrentWeek={handleCurrentWeek}
          onSelectDay={setActiveDayKey}
          onPrint={() => handlePrintWeekly('standard')}
          showProgramButton={false}
          activeDayConfig={activeDayConfig}
          dayProgramInfo={dayProgramInfo}
          catchUpTasks={catchUpTasks}
          showAllDayTasks={showAllDayTasks}
          setShowAllDayTasks={setShowAllDayTasks}
          onToggleTask={handleToggleTask}
          onTaskClick={handleTaskAction}
          getRowTheme={getRowTheme}
          onAddTask={() => openAddTaskModal()}
          onAddRoutine={() => openAddTaskModal('rutin')}
          onEditTask={openEditTaskModal}
          onDeleteTask={(task) => handleDeleteScheduleTask(task)}
          onNavigateRemedial={() => navigate('/wrong-answers')}
          onNavigateBooks={() => navigate('/student/books')}
        />
      )}

      {activeTab === 'aylik' && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-2.5 shadow-sm backdrop-blur-md sm:rounded-3xl sm:p-6">
          <MonthlyListPanel
            weeklyProgram={rawWeeklyProgram}
            allHomeworks={homeworks}
            currentUser={currentUser}
            studentId={studentId}
            submissions={submissions}
            curData={curData}
            books={books}
            bookTests={bookTests}
            studyPlans={studyPlans}
            studyAssignments={studyAssignments}
            onToggle={handleToggleTask}
            onDelete={(taskId, dayKey) => handleDeleteScheduleTask(taskId, dayKey)}
            isDark={isDark}
          />
        </div>
      )}

      {activeTab === 'konular' && (
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/95 p-2.5 shadow-sm backdrop-blur-md sm:rounded-3xl sm:p-6">
          <CurriculumRoadmapView
            topicPool={topicPool}
            setTopicPool={handleSaveTopicPool}
            onAssignTopic={(topic, dayKey) => {
              handleAddScheduleTask({
                subject: topic.subject || 'Genel',
                topic: topic.name,
                targetQuestionCount: 20,
                type: 'soru',
                targetDayKey: dayKey || activeDayKey
              });
            }}
            isDark={isDark}
          />
        </div>
      )}

      {/* Modals & Printable Document */}
      {isAddTaskModalOpen && (
        <AddTaskModal
          dayKey={editingTask?.routineDayKey || editingTask?.dayKey || activeDayKey}
          initialItem={editingTask}
          initialTaskType={addTaskModalType}
          onAdd={handleAddScheduleTask}
          onEdit={handleEditScheduleTask}
          onDelete={handleDeleteScheduleTask}
          onClose={closeAddTaskModal}
          topicPool={topicPool}
          student={effectiveStudent}
          isDark={isDark}
        />
      )}

      <ProgramTemplatesModal
        isOpen={showTemplatesModal}
        onClose={() => setShowTemplatesModal(false)}
        currentWeeklyProgram={rawWeeklyProgram}
        studentId={studentId}
        studentName={studentDisplayName}
        onApplyProgram={handleSaveFullWeeklyProgram}
        isDark={isDark}
      />

      <BookDistributorWizardModal
        isOpen={showBookDistributorModal}
        onClose={() => setShowBookDistributorModal(false)}
        studentId={studentId}
        studentName={studentDisplayName}
        currentWeeklyProgram={rawWeeklyProgram}
        weekOffset={weekOffset}
        onApplyProgram={handleSaveFullWeeklyProgram}
        isDark={isDark}
      />

      <PrintableWeeklyDocument
        studentName={studentDisplayName}
        weekRange={weekInfo?.weekRangeLabel || weekRange}
        fullProcessedWeekMap={fullProcessedWeekMap}
        weekInfo={weekInfo}
        catchUpTasks={catchUpTasks}
        books={books}
        bookTests={bookTests}
        totalItems={totalWeekTasks}
        doneItems={doneWeekTasks}
        pct={weekPct}
        printMode={printMode}
      />
    </PageShell>
  );
}
