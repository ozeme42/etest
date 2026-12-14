import React, { useState, lazy, Suspense } from 'react';
import { useNavigate } from 'react-router-dom';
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
import StudentAreasGrid from './components/StudentAreasGrid';

const GamificationModal = lazy(() => import('../../components/gamification/GamificationModal'));
const BooksTabPanel = lazy(() => import('./components/tabs/BooksTabPanel'));
const RemedialTabPanel = lazy(() => import('./components/tabs/RemedialTabPanel'));
const AnalyticsTabPanel = lazy(() => import('./components/tabs/AnalyticsTabPanel'));

function TabLoadingState({ label = 'Yükleniyor...' }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 py-14 shadow-sm backdrop-blur-xl">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-indigo-500/25 border-t-indigo-500" />
      <span className="text-xs font-extrabold text-[var(--color-text-muted)]">{label}</span>
    </div>
  );
}

/**
 * StudentHomePage (v2 Redesign)
 * Modern bento-grid student command center with 4 cohesive tabs:
 * Bugün & Plan, Kütüphanem, Telafi Havuzu, and Arena & Analiz.
 */
export default function StudentHomePage() {
  const navigate = useNavigate();
  const data = useStudentHomeData();
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);
  const [isGamificationOpen, setIsGamificationOpen] = useState(false);
  const [isManualTestOpen, setIsManualTestOpen] = useState(false);

  const { weeklySchedule, activeTab, setActiveTab } = data;

  return (
    <SmartPullToRefresh onRefresh={data.handleRefresh}>
      <div className="relative min-h-screen overflow-hidden bg-[var(--color-bg)] pb-24">
        {/* Ambient soft mesh glows */}
        <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
          <div className="absolute -top-36 left-1/5 h-96 w-96 rounded-full bg-indigo-500/10 blur-3xl dark:bg-indigo-500/18" />
          <div className="absolute top-28 right-1/6 h-80 w-80 rounded-full bg-fuchsia-500/8 blur-3xl dark:bg-fuchsia-500/14" />
          <div className="absolute bottom-12 left-1/3 h-80 w-80 rounded-full bg-cyan-500/8 blur-3xl dark:bg-cyan-500/12" />
        </div>

        <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 pt-3 sm:gap-5 sm:px-6 sm:pt-6">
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
            onOpenGamification={() => setIsGamificationOpen(true)}
            onOpenAnalytics={() => setActiveTab('analytics')}
            onSwitchToClassic={() => navigate('/student')}
          />

          <DashboardTabBar
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            counts={data.tabCounts}
          />

          {/* ── TAB 1: BUGÜN & PLAN ── */}
          {activeTab === 'tasks' && (
            <>
              <NextActionCard
                nextAction={data.nextAction}
                onStart={data.handlePrimaryAction}
                onOpenBooksTab={() => setActiveTab('books')}
              />

              <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
                <div className="lg:col-span-7">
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
                </div>

                <div className="flex flex-col gap-4 sm:gap-5 lg:col-span-5">
                  <WeeklyMiniProgress
                    weeklyBars={data.weeklyBars}
                    weeklySolvedQuestions={data.status.weeklySolvedQuestions}
                  />
                  <ContinueBooksCard
                    booksSummary={data.booksSummary}
                    studentId={data.selectedStudent?.id}
                  />
                  <QuickStudyPulseCard
                    gradeLevel={data.gradeLevel}
                    activeReadingBook={data.activeReadingBook}
                    readingStats={data.readingStats}
                    onQuickLogReading={data.onQuickLogReading}
                  />
                </div>
              </div>

              <StudentAreasGrid
                pendingHomeworksCount={data.pendingHomeworks.length}
                goalsCount={data.studentGoalsCount}
                readingBooksCount={data.readingBooksCount}
                gradeLevel={data.gradeLevel}
              />
            </>
          )}

          {/* ── TAB 2: KÜTÜPHANEM ── */}
          {activeTab === 'books' && (
            <Suspense fallback={<TabLoadingState label="📚 Kütüphane yükleniyor..." />}>
              <BooksTabPanel {...data.booksTabProps} />
            </Suspense>
          )}

          {/* ── TAB 3: TELAFİ HAVUZU ── */}
          {activeTab === 'remedial' && (
            <Suspense fallback={<TabLoadingState label="🔥 Telafi Havuzu yükleniyor..." />}>
              <RemedialTabPanel {...data.remedialTabProps} />
            </Suspense>
          )}

          {/* ── TAB 4: ARENA & ANALİZ ── */}
          {activeTab === 'analytics' && (
            <Suspense fallback={<TabLoadingState label="🏆 Arena & Analiz yükleniyor..." />}>
              <AnalyticsTabPanel
                {...data.analyticsTabProps}
                onOpenGamificationModal={() => setIsGamificationOpen(true)}
                onOpenManualModal={() => setIsManualTestOpen(true)}
              />
            </Suspense>
          )}
        </div>

        <ManualTestModal
          isOpen={isManualTestOpen}
          studentId={data.selectedStudent?.id}
          onClose={() => setIsManualTestOpen(false)}
        />

        {isAddTaskOpen && (
          <AddTaskModal
            dayKey={weeklySchedule.activeDayKey}
            onAdd={weeklySchedule.handleAddScheduleTask}
            onClose={() => setIsAddTaskOpen(false)}
            topicPool={weeklySchedule.topicPool}
            isDark={data.isDark}
          />
        )}

        {isGamificationOpen && (
          <Suspense fallback={null}>
            <GamificationModal
              {...data.gamificationModalProps}
              onClose={() => setIsGamificationOpen(false)}
            />
          </Suspense>
        )}
      </div>
    </SmartPullToRefresh>
  );
}