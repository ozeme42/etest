import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  BookOpen,
  ListChecks,
  Trophy,
  AlertTriangle,
  CalendarDays,
  ChevronRight,
  Headphones,
  Map as MapIcon
} from 'lucide-react';
import { useNavBadges } from '../../hooks/useNavBadges';
import SmartPullToRefresh from '../../components/common/SmartPullToRefresh';
import AddTaskModal from '../../components/program/AddTaskModal';
import ManualTestModal from '../../components/ManualTestModal';
import { useStudentHomeData } from './hooks/useStudentHomeData';
import StudentPreviewBar from './components/StudentPreviewBar';
import StatusHeader from './components/StatusHeader';
import DashboardTabBar from './components/DashboardTabBar';
import TodayTaskList from './components/TodayTaskList';
import MebSyncFocusCard from './components/MebSyncFocusCard';
import DailyThreeStepCard from './components/DailyThreeStepCard';
import WeeklyGapsCard from './components/WeeklyGapsCard';
import WeeklyMiniProgress from './components/WeeklyMiniProgress';
import QuickAddSheet from './components/QuickAddSheet';
import StudyReminderSheet from './components/StudyReminderSheet';
import useStudyReminder from './hooks/useStudyReminder';
import { buildTodayFocusSummary } from './domain/todayFocus';
import { syncTaskReminders } from '../../utils/taskReminders';
import './StudentHomePage.css';
import './components/tabs/StudentHomeTabs.css';

const GamificationModal = lazy(() => import('../../components/gamification/GamificationModal'));
const BooksTabPanel = lazy(() => import('./components/tabs/BooksTabPanel'));
const AnalyticsTabPanel = lazy(() => import('./components/tabs/AnalyticsTabPanel'));

function TabLoadingState({ icon: Icon = ListChecks, label = 'Yükleniyor...' }) {
  return (
    <div className="sh-card sh-loading" role="status" aria-live="polite">
      <div className="sh-loading-label">
        <Icon className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <div className="sh-loading-skeleton" aria-hidden="true">
        <div />
        <div />
        <div />
      </div>
    </div>
  );
}

/**
 * StudentHomePage
 * Mobil öncelikli, kompakt ve premium öğrenci çalışma merkezi.
 */
export default function StudentHomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const data = useStudentHomeData();
  const { studentOverdueBadgeCount = 0 } = useNavBadges();
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [showWelcome, setShowWelcome] = useState(() => Boolean(location.state?.welcome));

  useEffect(() => {
    if (location.state?.welcome) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  const [editingTask, setEditingTask] = useState(null);
  const [addTaskModalType, setAddTaskModalType] = useState(null);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [isReminderOpen, setIsReminderOpen] = useState(false);
  const [isGamificationOpen, setIsGamificationOpen] = useState(false);
  const [gamificationInitialTab, setGamificationInitialTab] = useState('xp_breakdown');
  const reminder = useStudyReminder();

  const openAddTaskModal = (type = null) => {
    setEditingTask(null);
    setAddTaskModalType(type);
    setIsAddTaskOpen(true);
  };

  const openEditTaskModal = (task) => {
    if (!task) return;
    setAddTaskModalType(null);
    setEditingTask(task);
    setIsAddTaskOpen(true);
  };

  const closeAddTaskModal = () => {
    setIsAddTaskOpen(false);
    setEditingTask(null);
    setAddTaskModalType(null);
  };

  const openQuickAdd = () => {
    setIsReminderOpen(false);
    setIsQuickAddOpen(true);
  };

  const openReminderSettings = () => {
    setIsQuickAddOpen(false);
    setIsReminderOpen(true);
  };

  const handleQuickAddDetailed = (type) => {
    setIsQuickAddOpen(false);
    openAddTaskModal(type === 'rutin' ? 'rutin' : null);
  };

  const handleQuickAddTask = async (item, targetDayKey) => {
    await data.weeklySchedule.handleAddScheduleTask(item, targetDayKey);
    if (targetDayKey && data.weeklySchedule.setActiveDayKey) {
      data.weeklySchedule.setActiveDayKey(targetDayKey);
    }
  };

  // Deep link from /goals ("Rutin görevi ekle" / "Görevlerden yönet") opens the task flow
  useEffect(() => {
    const requestedType = location.state?.openAddTask;
    if (!requestedType) return;
    setEditingTask(null);
    setAddTaskModalType(requestedType === 'rutin' ? 'rutin' : null);
    setIsAddTaskOpen(true);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.state, location.pathname, navigate]);

  const openGamificationTab = (tab = 'xp_breakdown') => {
    setGamificationInitialTab(tab);
    setIsGamificationOpen(true);
  };
  const [isManualTestOpen, setIsManualTestOpen] = useState(false);

  const { weeklySchedule, activeTab, setActiveTab } = data;

  const todayFocusSummary = buildTodayFocusSummary({
    todaySolvedQuestions: data.status.todaySolvedQuestions,
    todayStudyMinutes: data.studyTimeStats?.today || 0,
    weekStudyMinutes: data.studyTimeStats?.thisWeek || 0,
    weeklySolvedQuestions: data.status.weeklySolvedQuestions,
    weeklyGoalPct: data.developmentReport?.metrics?.goalPct,
    planAdherence: data.planAdherence,
    weeklyQuestionTarget: data.developmentReport?.targets?.questionTarget || 150,
    completedToday: data.status.completedToday,
    totalToday: data.status.totalToday
  });

  const todayTaskItems = data.todaySchedule?.items || data.weeklySchedule?.dayProgramInfo?.items;
  useEffect(() => {
    syncTaskReminders(todayTaskItems || []);
  }, [todayTaskItems]);

  return (
    <SmartPullToRefresh onRefresh={data.handleRefresh}>
      <div className="student-home">
        <div className="sh-shell">
          <StudentPreviewBar
            isTeacherPreview={data.isTeacherPreview}
            studentMembers={data.studentMembers}
            selectedStudent={data.selectedStudent}
            onSelectStudent={data.handleSelectPreviewStudent}
            coachSummary={data.coachSummary}
          />

          <StatusHeader
            studentName={data.selectedStudent?.name}
            greeting={data.greeting}
            todayLabel={data.todayLabel}
            gradeLabel={data.gradeLabel}
            status={data.status}
            onOpenGamification={(tab) => openGamificationTab(tab || 'badges')}
            onOpenAnalytics={() => setActiveTab('analytics')}
            onOpenReminder={openReminderSettings}
            reminderEnabled={reminder.anyEnabled}
          />
        </div>

        <nav aria-label="Öğrenci bölümleri" className="sh-tabnav">
          <div className="sh-shell" style={{ paddingTop: 0, paddingBottom: 0 }}>
            <DashboardTabBar activeTab={activeTab} onSelectTab={setActiveTab} counts={data.tabCounts} />
          </div>
        </nav>

        <div className="sh-shell sh-content">
          {studentOverdueBadgeCount > 0 && (
            <section className="sh-overdue" role="alert" aria-label="Gecikmiş ödev uyarısı">
              <span className="sh-overdue-icon" aria-hidden="true">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div className="sh-overdue-body">
                <p className="sh-overdue-title">
                  {studentOverdueBadgeCount} gecikmiş ödevin var
                </p>
                <p className="sh-overdue-sub">
                  Tamamlamak için ödevlerine göz at.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/student/homeworks')}
                className="sh-overdue-btn"
              >
                <span>Ödevlerim</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </section>
          )}

          {activeTab === 'tasks' && (
            <>
              {showWelcome && (
                <div className="sh-welcome" role="status">
                  <span className="sh-welcome-text">
                    🎉 Hoş geldin! Hesabın hazır. Sol menüden derslerine ve testlerine ulaşabilirsin.
                  </span>
                  <button
                    type="button"
                    className="sh-welcome-ok"
                    onClick={() => setShowWelcome(false)}
                  >
                    Tamam
                  </button>
                </div>
              )}

              <MebSyncFocusCard
                student={data.selectedStudent}
                gradeLevel={data.gradeLevel}
                summary={todayFocusSummary}
                onNavigate={navigate}
                onOpenQuickAdd={openQuickAdd}
                onOpenManualTest={
                  data.isCoachedStudent ? () => setIsManualTestOpen(true) : undefined
                }
              />

              <DailyThreeStepCard
                student={data.selectedStudent}
                todayItems={todayTaskItems}
                onNavigate={navigate}
              />

              <div className="sh-layout">
                <div className="sh-main-col">
                  <TodayTaskList
                    daysOfWeek={weeklySchedule.daysOfWeek}
                    activeDayKey={weeklySchedule.activeDayKey}
                    todayDayKey={weeklySchedule.todayDayKey}
                    onSelectDay={weeklySchedule.setActiveDayKey}
                    dayProgramInfo={weeklySchedule.dayProgramInfo}
                    weekTasksCountMap={weeklySchedule.weekTasksCountMap}
                    pendingHomeworks={data.pendingHomeworks}
                    catchUpTasks={weeklySchedule.catchUpTasks}
                    onToggleTask={weeklySchedule.handleToggleTask}
                    onTaskAction={(task) => weeklySchedule.handleTaskAction(task, navigate)}
                    onOpenAddTask={() => openAddTaskModal()}
                    onOpenAddRoutine={() => openAddTaskModal('rutin')}
                    onEditTask={openEditTaskModal}
                    onDeleteTask={(task) => weeklySchedule.handleDeleteScheduleTask(task)}
                    streakDays={data.status?.streakDays || 0}
                  />
                </div>

                <aside aria-label="Eksik radarı ve haftalık ritim" className="sh-side-col">
                  <WeeklyGapsCard
                    student={data.selectedStudent}
                    gradeLevel={data.gradeLevel}
                    onNavigate={navigate}
                  />
                  <WeeklyMiniProgress
                    weeklyBars={data.weeklyBars}
                    weeklySolvedQuestions={data.status.weeklySolvedQuestions}
                    onOpenAnalytics={() => setActiveTab('analytics')}
                  />
                </aside>
              </div>

              <nav aria-label="Hızlı geçiş" className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => navigate('/student/macera')}
                  className="sh-card flex items-center gap-2.5 px-3 py-2.5 text-left transition hover:border-indigo-400"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-300">
                    <MapIcon size={15} />
                  </span>
                  <span className="min-w-0 truncate text-xs font-black text-[var(--color-text)]">Öğrenme Haritam</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/student/meb-curriculum')}
                  className="sh-card flex items-center gap-2.5 px-3 py-2.5 text-left transition hover:border-emerald-400"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-300">
                    <CalendarDays size={15} />
                  </span>
                  <span className="min-w-0 truncate text-xs font-black text-[var(--color-text)]">MEB Takvimi</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/student/wrong-answers')}
                  className="sh-card flex items-center gap-2.5 px-3 py-2.5 text-left transition hover:border-rose-400"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/12 text-rose-600 dark:text-rose-300">
                    <AlertTriangle size={15} />
                  </span>
                  <span className="min-w-0 truncate text-xs font-black text-[var(--color-text)]">Yanlışlarım</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/study-room')}
                  className="sh-card flex items-center gap-2.5 px-3 py-2.5 text-left transition hover:border-fuchsia-400"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-fuchsia-500/12 text-fuchsia-600 dark:text-fuchsia-300">
                    <Headphones size={15} />
                  </span>
                  <span className="min-w-0 truncate text-xs font-black text-[var(--color-text)]">Çalışma Odası</span>
                </button>
              </nav>
            </>
          )}

          {activeTab === 'books' && (
            <div className="sh-tabpanel">
              <Suspense fallback={<TabLoadingState icon={BookOpen} label="Kütüphane yükleniyor..." />}>
                <BooksTabPanel {...data.booksTabProps} />
              </Suspense>
            </div>
          )}

          {activeTab === 'analytics' && (
            <div className="sh-tabpanel">
              <Suspense fallback={<TabLoadingState icon={Trophy} label="Analiz yükleniyor..." />}>
                <AnalyticsTabPanel
                  {...data.analyticsTabProps}
                  student={data.selectedStudent}
                  studentSubmissions={data.gamificationModalProps?.submissions || []}
                  mockExams={data.gamificationModalProps?.mockExams || []}
                  coachingProfile={data.gamificationModalProps?.coachingProfile || null}
                />
              </Suspense>
            </div>
          )}
        </div>

        {data.isCoachedStudent && (
          <ManualTestModal
            isOpen={isManualTestOpen}
            studentId={data.selectedStudent?.id}
            onClose={() => setIsManualTestOpen(false)}
          />
        )}

        {isAddTaskOpen && (
          <AddTaskModal
            dayKey={editingTask?.routineDayKey || editingTask?.dayKey || weeklySchedule.activeDayKey}
            initialItem={editingTask}
            initialTaskType={addTaskModalType}
            onAdd={weeklySchedule.handleAddScheduleTask}
            onEdit={weeklySchedule.handleEditScheduleTask}
            onDelete={weeklySchedule.handleDeleteScheduleTask}
            onClose={closeAddTaskModal}
            topicPool={weeklySchedule.topicPool}
            student={data.selectedStudent}
            isDark={data.isDark}
          />
        )}

        {isGamificationOpen && (
          <Suspense fallback={null}>
            <GamificationModal {...data.gamificationModalProps} initialTab={gamificationInitialTab} onClose={() => setIsGamificationOpen(false)} />
          </Suspense>
        )}

        {isQuickAddOpen && (
          <QuickAddSheet
            onClose={() => setIsQuickAddOpen(false)}
            onAddTask={handleQuickAddTask}
            onOpenDetailed={handleQuickAddDetailed}
            defaultDayKey={weeklySchedule.todayDayKey || weeklySchedule.activeDayKey}
            todayDayKey={weeklySchedule.todayDayKey || weeklySchedule.activeDayKey}
            subjects={(weeklySchedule.topicPool || []).map((s) => s?.name).filter(Boolean)}
          />
        )}

        {isReminderOpen && (
          <StudyReminderSheet
            settings={reminder.settings}
            permission={reminder.permission}
            onSave={reminder.saveReminder}
            onClose={() => setIsReminderOpen(false)}
          />
        )}
      </div>
    </SmartPullToRefresh>
  );
}
