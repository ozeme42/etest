import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CalendarDays,
  Plus,
  Layers,
  BookOpen,
  Printer,
  CheckCircle2,
  Target,
  Flame,
  Sparkles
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

import { useStudentWeeklySchedule } from '../features/dashboard/hooks/useStudentWeeklySchedule';
import ProgramWeekBoard from '../features/dashboard/components/ProgramWeekBoard';
import AddTaskModal from '../components/program/AddTaskModal';
import ProgramTemplatesModal from '../components/program/ProgramTemplatesModal';
import BookDistributorWizardModal from '../components/program/BookDistributorWizardModal';
import CurriculumRoadmapView from '../components/roadmap/CurriculumRoadmapView';
import PrintableWeeklyDocument from '../components/program/PrintableWeeklyDocument';
import { MonthlyListPanel } from '../components/ProgramCenter';
import { parseWeeklyHabitList } from '../features/goals/domain/goalsSelectors';
import { normalizeWeeklyProgram } from '../utils/programHelpers';
import './StudentProgramPage.css';

const PROGRAM_TABS = [
  { id: 'haftalik', label: 'Haftalık', longLabel: 'Haftalık Program', icon: CalendarDays },
  { id: 'aylik', label: 'Aylık', longLabel: 'Aylık Takvim', icon: Calendar },
  { id: 'konular', label: 'Konular', longLabel: 'Konu Havuzu', icon: Layers }
];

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

  const handleSelectStudent = useCallback((newId) => {
    if (!newId) return;
    localStorage.setItem('etest_selected_student_id', newId);
    window.dispatchEvent(new CustomEvent('etest_selected_student_changed', { detail: { studentId: newId } }));
    setSearchParams({ studentId: newId });
  }, [setSearchParams]);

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
    if (typeof document !== 'undefined') {
      document.body.classList.add('weekly-print-ready');
    }
    setTimeout(() => window.print(), 150);
  }, []);

  const weekRange = useMemo(() => getWeekDateRange(), []);

  const weeklyHabits = useMemo(
    () => parseWeeklyHabitList(coachingProfile?.weeklyGoals || coachingProfile?.goals?.weeklyGoals, []),
    [coachingProfile?.weeklyGoals, coachingProfile?.goals?.weeklyGoals]
  );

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

  const routineItems = dayItems.filter(
    (item) => item && (item.isDailyHabit || item.isRoutine || item.taskType === 'rutin')
  );
  const routineTotal = routineItems.length;
  const routineDone = routineItems.filter((item) => item.done).length;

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
  const isStudent = currentUser?.role === 'student';
  const todayLabel = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
  const weekLabel = weekInfo?.weekRangeLabel || weekRange;
  const selectedDayName = activeDayConfig?.name || (dayProgramInfo?.isToday ? 'Bugün' : 'Seçili gün');

  const stats = [
    {
      key: 'week',
      label: 'Haftalık ilerleme',
      value: `%${weekPct}`,
      sub: `${doneWeekTasks}/${totalWeekTasks} görev tamamlandı`,
      Icon: CalendarDays,
      tone: 'is-indigo'
    },
    {
      key: 'day',
      label: selectedDayName,
      value: `%${dayPct}`,
      sub: `${dayDone}/${dayTotal} günlük görev`,
      Icon: CheckCircle2,
      tone: 'is-emerald'
    },
    {
      key: 'routine',
      label: 'Günlük rutin',
      value: `${routineDone}/${routineTotal}`,
      sub: routineTotal > 0 ? `${selectedDayName} rutinleri` : 'Bu gün için rutin yok',
      Icon: Flame,
      tone: 'is-rose'
    },
    {
      key: 'topic',
      label: 'Konu havuzu',
      value: `${doneTopics}`,
      unit: `/ ${totalTopics}`,
      sub: 'Tamamlanan konu',
      Icon: Target,
      tone: 'is-amber'
    }
  ];

  const tabBadge = (tabId) => {
    if (tabId === 'haftalik') return totalWeekTasks;
    if (tabId === 'konular') return totalTopics;
    return 0;
  };

  if (!currentUser) return null;

  return (
    <div className="sp-page">
      <div className="sp-shell">
        {/* Kompakt üst bar */}
        <header className="sp-topbar">
          <button type="button" onClick={() => navigate('/student-v2')} className="sp-back">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Ana sayfa</span>
          </button>
          <span className="sp-date">
            <Calendar size={14} aria-hidden="true" />
            <span>{todayLabel}</span>
          </span>
        </header>

        {/* Öğretmen / koç öğrenci seçici */}
        {!isStudent && studentMembers.length > 1 && (
          <div className="sp-students" role="group" aria-label="Görüntülenecek öğrenci">
            {studentMembers.map((s) => {
              const on = String(s.id) === String(effectiveStudent?.id);
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => handleSelectStudent(s.id)}
                  className={`sp-student-pill${on ? ' is-on' : ''}`}
                >
                  {s.name || s.username || s.email}
                </button>
              );
            })}
          </div>
        )}

        {/* Hero */}
        <section className="sp-hero" aria-label="Çalışma programı özeti">
          <div className="sp-hero-main">
            <span className="sp-hero-eyebrow">
              <Sparkles size={11} aria-hidden="true" />
              Haftalık çalışma planı
            </span>
            <h1 className="sp-hero-title">Çalışma programım</h1>
            <p className="sp-hero-sub">
              {studentDisplayName} · Günlük görevler, rutinler ve haftalık planın tek ekranda
            </p>
            <div className="sp-hero-chips">
              <span className="sp-hero-chip">
                <CalendarDays size={12} aria-hidden="true" />
                {weekLabel}
              </span>
              <span className="sp-hero-chip">
                <CheckCircle2 size={12} aria-hidden="true" />
                {doneWeekTasks}/{totalWeekTasks} görev
              </span>
              <span className="sp-hero-chip">
                <Flame size={12} aria-hidden="true" />
                {routineDone}/{routineTotal} rutin
              </span>
            </div>
          </div>

          <div className="sp-hero-side">
            <div className="sp-hero-progress" title="Haftalık tamamlanma yüzdesi">
              <span className="sp-hero-progress-ico" aria-hidden="true">
                <CheckCircle2 size={19} />
              </span>
              <strong>%{weekPct}</strong>
              <span>haftalık</span>
            </div>
            <button
              type="button"
              onClick={() => openAddTaskModal()}
              className="sp-hero-btn"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Görev Ekle</span>
            </button>
          </div>
        </section>

        {/* Hızlı işlemler */}
        <div className="sp-tools" role="group" aria-label="Hızlı işlemler">
          <button
            type="button"
            onClick={() => openAddTaskModal('rutin')}
            className="sp-tool is-rose"
          >
            <Flame size={13} aria-hidden="true" />
            <span>Rutin Ekle</span>
          </button>
          <button
            type="button"
            onClick={() => setShowTemplatesModal(true)}
            className="sp-tool is-violet"
          >
            <Layers size={13} aria-hidden="true" />
            <span>Şablonlar</span>
          </button>
          <button
            type="button"
            onClick={() => setShowBookDistributorModal(true)}
            className="sp-tool is-sky"
          >
            <BookOpen size={13} aria-hidden="true" />
            <span>Kitap Dağıt</span>
          </button>
          <button
            type="button"
            onClick={() => handlePrintWeekly('standard')}
            className="sp-tool is-neutral"
          >
            <Printer size={13} aria-hidden="true" />
            <span>Yazdır</span>
          </button>
        </div>

        {/* Özet ölçüler */}
        <section aria-label="Program özeti">
          <dl className="sp-stats">
            {stats.map(({ key, label, value, unit, sub, Icon, tone }) => (
              <div key={key} className="sp-stat">
                <span className={`sp-stat-ico ${tone}`} aria-hidden="true">
                  <Icon size={17} />
                </span>
                <div className="sp-stat-body">
                  <dd className="sp-stat-val">
                    {value}
                    {unit && <span>{unit}</span>}
                  </dd>
                  <dt className="sp-stat-label">{label}</dt>
                  <dd className="sp-stat-sub">{sub}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        {/* Sekmeler */}
        <nav className="sp-tabs-wrap" aria-label="Program sekmeleri">
          <div className="sp-tabs" role="tablist" aria-label="Program görünümü">
            {PROGRAM_TABS.map((tab) => {
              const Icon = tab.icon;
              const on = activeTab === tab.id;
              const badge = tabBadge(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`program-tab-${tab.id}`}
                  aria-selected={on}
                  aria-controls={`program-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`sp-tab ${on ? 'is-on' : ''}`}
                  title={tab.longLabel}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span className="sp-tab-label">{tab.label}</span>
                  {badge > 0 && <span className="sp-tab-badge">{badge}</span>}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Panel */}
        <section className="sp-panel" aria-label="Program içeriği">
          {activeTab === 'haftalik' && (
            <div
              role="tabpanel"
              id="program-panel-haftalik"
              aria-labelledby="program-tab-haftalik"
              className="sp-weekly"
            >
              <ProgramWeekBoard
                isMobile={isMobile}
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
                activeDayConfig={activeDayConfig}
                dayProgramInfo={dayProgramInfo}
                showAllDayTasks={showAllDayTasks}
                setShowAllDayTasks={setShowAllDayTasks}
                onToggleTask={handleToggleTask}
                onTaskClick={handleTaskAction}
                onAddTask={() => openAddTaskModal()}
                onAddRoutine={() => openAddTaskModal('rutin')}
                onEditTask={openEditTaskModal}
                onDeleteTask={(task) => handleDeleteScheduleTask(task)}
                onNavigateBooks={() => navigate('/student/books')}
              />
            </div>
          )}

          {activeTab === 'aylik' && (
            <div
              role="tabpanel"
              id="program-panel-aylik"
              aria-labelledby="program-tab-aylik"
              className="sp-panel-pad"
            >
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
            <div
              role="tabpanel"
              id="program-panel-konular"
              aria-labelledby="program-tab-konular"
              className="sp-panel-pad"
            >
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
        </section>
      </div>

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
        weekRange={weekLabel}
        fullProcessedWeekMap={fullProcessedWeekMap}
        weekInfo={weekInfo}
        catchUpTasks={catchUpTasks}
        weeklyHabits={weeklyHabits}
        books={books}
        bookTests={bookTests}
        totalItems={totalWeekTasks}
        doneItems={doneWeekTasks}
        pct={weekPct}
        printMode={printMode}
      />
    </div>
  );
}
