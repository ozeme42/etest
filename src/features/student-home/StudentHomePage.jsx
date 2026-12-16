import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Eye,
  Flame,
  ListChecks,
  Trophy
} from 'lucide-react';
import SmartPullToRefresh from '../../components/common/SmartPullToRefresh';
import AddTaskModal from '../../components/program/AddTaskModal';
import ManualTestModal from '../../components/ManualTestModal';
import { useStudentHomeData } from './hooks/useStudentHomeData';
import StudentPreviewBar from './components/StudentPreviewBar';
import StatusHeader from './components/StatusHeader';
import DashboardTabBar from './components/DashboardTabBar';
import NextActionCard from './components/NextActionCard';
import TodayTaskList from './components/TodayTaskList';
import WeeklyMiniProgress from './components/WeeklyMiniProgress';
import ContinueBooksCard from './components/ContinueBooksCard';
import QuickStudyPulseCard from './components/QuickStudyPulseCard';
import HomeGoalsCard from './components/HomeGoalsCard';
import StudentAreasGrid from './components/StudentAreasGrid';
import { AddGoalModal } from '../goals/components/AddGoalModal';

const GamificationModal = lazy(() => import('../../components/gamification/GamificationModal'));
const BooksTabPanel = lazy(() => import('./components/tabs/BooksTabPanel'));
const RemedialTabPanel = lazy(() => import('./components/tabs/RemedialTabPanel'));
const AnalyticsTabPanel = lazy(() => import('./components/tabs/AnalyticsTabPanel'));

function TabLoadingState({ icon: Icon = ListChecks, label = 'Yükleniyor...' }) {
  return (
    <div className="flex flex-col gap-3 p-4 sm:p-5" role="status" aria-live="polite">
      <div className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-muted)]">
        <Icon className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <div className="divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]">
        <div className="h-16 animate-pulse bg-[var(--color-surface-hover)]" />
        <div className="h-24 animate-pulse bg-[var(--color-surface-hover)]/70" />
        <div className="h-20 animate-pulse bg-[var(--color-surface-hover)]/50" />
      </div>
    </div>
  );
}

/**
 * StudentHomePage
 * Mobil öncelikli, tek çerçeve içinde ince ayraçlı ve renkli öğrenci çalışma merkezi.
 */
export default function StudentHomePage() {
  const navigate = useNavigate();
  const data = useStudentHomeData();
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [isGamificationOpen, setIsGamificationOpen] = useState(false);
  const [gamificationInitialTab, setGamificationInitialTab] = useState('xp_breakdown');

  const openGamificationTab = (tab = 'xp_breakdown') => {
    setGamificationInitialTab(tab);
    setIsGamificationOpen(true);
  };
  const [isManualTestOpen, setIsManualTestOpen] = useState(false);
  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [goalForm, setGoalForm] = useState({ title: '', type: 'Soru', period: 'Günlük', target: 50 });

  const handleOpenAddGoalModal = () => {
    setEditingGoalId(null);
    setGoalForm({ title: '', type: 'Soru', period: 'Günlük', target: 50 });
    setIsGoalModalOpen(true);
  };

  const handleOpenEditGoalModal = (goal) => {
    if (!goal) return;
    setEditingGoalId(goal.id);
    setGoalForm({
      title: goal.title || '',
      type: goal.type || 'Soru',
      period: goal.period || 'Günlük',
      target: Number(goal.target) || 1
    });
    setIsGoalModalOpen(true);
  };

  const handleSubmitGoalForm = (e) => {
    e.preventDefault();
    if (data.handleSaveGoal?.(goalForm, editingGoalId)) {
      setIsGoalModalOpen(false);
      setEditingGoalId(null);
    }
  };

  const hideStorageKey = `etest_hide_next_action_${data.selectedStudent?.id || 'default'}`;
  const [isNextActionHidden, setIsNextActionHidden] = useState(() => {
    try {
      return localStorage.getItem(hideStorageKey) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      setIsNextActionHidden(localStorage.getItem(hideStorageKey) === '1');
    } catch {
      setIsNextActionHidden(false);
    }
  }, [hideStorageKey]);

  const handleToggleNextActionHidden = (nextHidden) => {
    setIsNextActionHidden(nextHidden);
    try {
      if (nextHidden) {
        localStorage.setItem(hideStorageKey, '1');
      } else {
        localStorage.removeItem(hideStorageKey);
      }
    } catch {}
  };

  const { weeklySchedule, activeTab, setActiveTab } = data;

  return (
    <SmartPullToRefresh onRefresh={data.handleRefresh}>
      <div className="min-h-screen overflow-x-hidden bg-[var(--color-bg)] text-[var(--color-text)] pb-[calc(6rem+env(safe-area-inset-bottom,0px))]">
        <header className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-3 pt-3 sm:px-6 sm:pt-5">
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
            coachSummary={data.coachSummary}
            onOpenGamification={(tab) => openGamificationTab(tab || "badges")}
            onOpenAnalytics={() => setActiveTab('analytics')}
            onOpenAddTask={() => setIsAddTaskOpen(true)}
            onOpenManualTest={data.isCoachedStudent ? () => setIsManualTestOpen(true) : undefined}
          />
        </header>

        <nav
          aria-label="Öğrenci bölümleri"
          className="sticky top-0 z-20 mt-3 border-y border-[var(--color-border)] bg-[var(--color-bg)]/95 backdrop-blur-md"
        >
          <div className="mx-auto w-full max-w-6xl overflow-x-auto px-3 py-2 sm:px-6">
            <DashboardTabBar activeTab={activeTab} onSelectTab={setActiveTab} counts={data.tabCounts} />
          </div>
        </nav>

        <div className="mx-auto w-full max-w-6xl px-0 pt-3 sm:px-6 sm:pt-4">
          <main className="overflow-hidden border-y border-[var(--color-border)] bg-[var(--color-surface)] divide-y divide-[var(--color-border)] sm:rounded-2xl sm:border">
            {activeTab === 'tasks' && (
              <>
                {isNextActionHidden ? (
                  <div className="flex items-center justify-between gap-2 bg-indigo-500/[0.03] px-3.5 py-2 sm:px-4">
                    <span className="text-xs text-[var(--color-text-muted)]">
                      Sıradaki adım önerisi gizlendi
                    </span>
                    <button
                      type="button"
                      aria-expanded={false}
                      onClick={() => handleToggleNextActionHidden(false)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-indigo-500/25 bg-indigo-500/[0.08] px-3 text-xs font-medium text-indigo-700 transition hover:bg-indigo-500/15 dark:text-indigo-300 sm:min-h-[30px]"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Öneriyi göster</span>
                    </button>
                  </div>
                ) : (
                  <section aria-label="Sıradaki adım" className="min-w-0 break-words p-3.5 sm:p-4">
                    <NextActionCard
                      nextAction={data.nextAction}
                      onStart={data.handlePrimaryAction}
                      onOpenBooksTab={() => setActiveTab('books')}
                      onHide={() => handleToggleNextActionHidden(true)}
                    />
                  </section>
                )}

                <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] lg:grid-cols-12 lg:divide-y-0 lg:divide-x">
                  <section aria-label="Günlük görev listesi" className="min-w-0 break-words p-3.5 sm:p-4 lg:col-span-7">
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
                      onOpenAddTask={() => setIsAddTaskOpen(true)}
                    />
                  </section>

                  <aside aria-label="Haftalık ilerleme ve okuma" className="flex min-w-0 flex-col divide-y divide-[var(--color-border)] break-words lg:col-span-5">
                    <div className="min-w-0 p-3.5 sm:p-4">
                      <WeeklyMiniProgress
                        weeklyBars={data.weeklyBars}
                        weeklySolvedQuestions={data.status.weeklySolvedQuestions}
                      />
                    </div>
                    <div className="min-w-0 p-3.5 sm:p-4">
                      <HomeGoalsCard
                        goalTrackingData={data.goalTrackingData}
                        onAddGoal={handleOpenAddGoalModal}
                        onEditGoal={handleOpenEditGoalModal}
                        onDeleteGoal={data.handleDeleteGoal}
                        onUpdateGoalProgress={data.handleUpdateGoalProgress}
                        onQuickPresetGoal={(preset) => data.handleSaveGoal?.(preset, null)}
                      />
                    </div>
                    <div className="min-w-0 p-3.5 sm:p-4">
                      <ContinueBooksCard booksSummary={data.booksSummary} studentId={data.selectedStudent?.id} />
                    </div>
                    <div className="min-w-0 p-3.5 sm:p-4">
                      <QuickStudyPulseCard
                        gradeLevel={data.gradeLevel}
                        activeReadingBook={data.activeReadingBook}
                        readingStats={data.readingStats}
                        onQuickLogReading={data.onQuickLogReading}
                      />
                    </div>
                  </aside>
                </div>

                <section aria-label="Diğer çalışma alanları" className="min-w-0 break-words p-3.5 sm:p-4">
                  <StudentAreasGrid
                    pendingHomeworksCount={data.pendingHomeworks.length}
                    goalsCount={data.studentGoalsCount}
                    readingBooksCount={data.readingBooksCount}
                    gradeLevel={data.gradeLevel}
                    isCoachedStudent={data.isCoachedStudent}
                  />
                </section>
              </>
            )}

            {activeTab === 'books' && (
              <div className="min-w-0 break-words p-3.5 sm:p-5">
                <Suspense fallback={<TabLoadingState icon={BookOpen} label="Kütüphane yükleniyor..." />}>
                  <BooksTabPanel {...data.booksTabProps} />
                </Suspense>
              </div>
            )}

            {activeTab === 'remedial' && (
              <div className="min-w-0 break-words p-3.5 sm:p-5">
                <Suspense fallback={<TabLoadingState icon={Flame} label="Telafi havuzu yükleniyor..." />}>
                  <RemedialTabPanel {...data.remedialTabProps} />
                </Suspense>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="min-w-0 break-words p-3.5 sm:p-5">
                <Suspense fallback={<TabLoadingState icon={Trophy} label="Arena ve analiz yükleniyor..." />}>
                  <AnalyticsTabPanel
                    {...data.analyticsTabProps}
                    onOpenGamificationModal={() => openGamificationTab("badges")}
                    onOpenManualModal={data.isCoachedStudent ? () => setIsManualTestOpen(true) : undefined}
                    onOpenAddGoal={handleOpenAddGoalModal}
                    onEditGoal={handleOpenEditGoalModal}
                  />
                </Suspense>
              </div>
            )}
          </main>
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
            dayKey={weeklySchedule.activeDayKey}
            onAdd={weeklySchedule.handleAddScheduleTask}
            onClose={() => setIsAddTaskOpen(false)}
            topicPool={weeklySchedule.topicPool}
            student={data.selectedStudent}
            isDark={data.isDark}
          />
        )}

        <AddGoalModal
          open={isGoalModalOpen}
          onClose={() => {
            setIsGoalModalOpen(false);
            setEditingGoalId(null);
          }}
          newGoal={goalForm}
          setNewGoal={setGoalForm}
          onSubmit={handleSubmitGoalForm}
          onDelete={
            editingGoalId
              ? () => {
                  data.handleDeleteGoal?.(editingGoalId);
                  setIsGoalModalOpen(false);
                  setEditingGoalId(null);
                }
              : null
          }
          isEdit={Boolean(editingGoalId)}
        />

        {isGamificationOpen && (
          <Suspense fallback={null}>
            <GamificationModal {...data.gamificationModalProps} initialTab={gamificationInitialTab} onClose={() => setIsGamificationOpen(false)} />
          </Suspense>
        )}
      </div>
    </SmartPullToRefresh>
  );
}