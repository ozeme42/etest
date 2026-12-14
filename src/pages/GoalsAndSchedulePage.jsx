import React from 'react';
import {
  Target,
  Plus,
  BookOpen,
  Brain,
  Timer,
  Flame,
  GraduationCap
} from 'lucide-react';
import { PageShell, PageHeader, StatCard } from '../components/v2';
import { useGoalsAndSchedule } from '../features/goals/hooks/useGoalsAndSchedule';
import { DailyHabitsCard } from '../features/goals/components/DailyHabitsCard';
import { WeeklyHabitsCard } from '../features/goals/components/WeeklyHabitsCard';
import { MonthlyChecklistCard } from '../features/goals/components/MonthlyChecklistCard';
import { NumericGoalsGrid } from '../features/goals/components/NumericGoalsGrid';
import { AcademicTargetCard } from '../features/goals/components/AcademicTargetCard';
import { AddGoalModal } from '../features/goals/components/AddGoalModal';

const TABS = [
  {
    id: 'habits',
    label: 'Alışkanlık & Seri',
    desc: 'Günlük & haftalık rutinler',
    icon: Flame
  },
  {
    id: 'visual',
    label: 'Hedeflerim',
    desc: 'Soru, kitap ve süre göstergeleri',
    icon: Target
  },
  {
    id: 'academic',
    label: 'Akademik & Sınav',
    desc: 'LGS/YKS, puan & aylık kazanımlar',
    icon: GraduationCap
  }
];

export default function GoalsAndSchedulePage() {
  const {
    currentUser,
    students,
    selectedStudent,
    setSelectedStudentId,
    activeTab,
    setActiveTab,
    solvedQuestionsStats,
    totals,
    filteredVisualGoals,
    dailyHabitItems,
    weeklyHabitItems,
    monthlyItems,
    handleToggleDailyMatrixDay,
    handleAddDailyHabitItem,
    handleDeleteDailyHabitItem,
    handleToggleWeeklyMatrixDay,
    handleAddWeeklyHabitItem,
    handleDeleteWeeklyHabitItem,
    handleToggleMonthlyItem,
    handleAddMonthlyItem,
    handleDeleteMonthlyItem,
    periodFilter,
    setPeriodFilter,
    typeFilter,
    setTypeFilter,
    deleteGoal,
    updateGoalProgress,
    showGoalModal,
    setShowGoalModal,
    newGoal,
    setNewGoal,
    handleSaveGoal,
    academic
  } = useGoalsAndSchedule();

  return (
    <PageShell>
      <div className="flex flex-col gap-5">
        <PageHeader
          title="Hedeflerim & Rutinler"
          subtitle={`${selectedStudent?.name ? `${selectedStudent.name} · ` : ''}Seri takibi, haftalık rutinler ve akademik hedefler`}
          icon="🎯"
          iconGradient="from-rose-500 via-fuchsia-500 to-indigo-500"
          backTo={currentUser?.role === 'student' ? '/student-v2' : '/teacher'}
          backLabel={currentUser?.role === 'student' ? 'Ana Sayfa' : 'Panel'}
          actions={
            <button
              type="button"
              onClick={() => setShowGoalModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-rose-500 to-pink-600 hover:from-rose-600 hover:to-pink-700 text-white text-xs sm:text-sm font-extrabold shadow-sm shadow-rose-500/25 cursor-pointer transition-all"
            >
              <Plus size={15} /> Yeni Hedef
            </button>
          }
        />

        {/* Teacher student selector */}
        {students.length > 1 && currentUser?.role !== 'student' && (
          <div className="flex items-center gap-1.5 bg-[var(--color-surface)] border border-[var(--color-border)] p-1.5 rounded-2xl overflow-x-auto">
            {students.map((s) => {
              const selected = s.id === selectedStudent?.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStudentId(s.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer transition-all shrink-0 ${
                    selected
                      ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                      : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Top 4 KPI StatCards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            label="Çözülen Soru"
            value={`${solvedQuestionsStats.today} Soru`}
            subtext={`Bu Hafta: ${solvedQuestionsStats.thisWeek}`}
            icon={<Target size={18} />}
            tone="rose"
          />
          <StatCard
            label="Kitap Okuma"
            value={`${totals.totalPagesRead} Sayfa`}
            subtext="Hedefe doğru"
            icon={<BookOpen size={18} />}
            tone="sky"
          />
          <StatCard
            label="Tamamlanan Konu"
            value={`${totals.totalTopicsCompleted} Konu`}
            subtext="Aktif Müfredat"
            icon={<Brain size={18} />}
            tone="violet"
          />
          <StatCard
            label="Çalışma Süresi"
            value={`${totals.totalMinutesStudied} Dk`}
            subtext="Zaman takibi"
            icon={<Timer size={18} />}
            tone="emerald"
          />
        </div>

        {/* 3-Tab Segmented Navigation */}
        <div className="grid grid-cols-3 gap-1.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-1.5 shadow-sm backdrop-blur-xl sm:p-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex flex-col items-center justify-center py-2.5 px-2 sm:px-4 rounded-xl text-center transition-all cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25'
                    : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold leading-tight">
                  <Icon size={15} />
                  <span>{tab.label}</span>
                </span>
                <span
                  className={`hidden sm:block text-[11px] font-semibold mt-0.5 ${
                    isActive ? 'text-white/85' : 'text-[var(--color-text-muted)]'
                  }`}
                >
                  {tab.desc}
                </span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Habits & Streaks */}
        {activeTab === 'habits' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <DailyHabitsCard
              items={dailyHabitItems}
              onToggleDay={handleToggleDailyMatrixDay}
              onAddItem={handleAddDailyHabitItem}
              onDeleteItem={handleDeleteDailyHabitItem}
            />
            <WeeklyHabitsCard
              items={weeklyHabitItems}
              onToggleWeek={handleToggleWeeklyMatrixDay}
              onAddItem={handleAddWeeklyHabitItem}
              onDeleteItem={handleDeleteWeeklyHabitItem}
            />
          </div>
        )}

        {/* Tab 2: Visual Numeric Goals */}
        {activeTab === 'visual' && (
          <NumericGoalsGrid
            goals={filteredVisualGoals}
            periodFilter={periodFilter}
            onPeriodChange={setPeriodFilter}
            typeFilter={typeFilter}
            onTypeChange={setTypeFilter}
            onDeleteGoal={deleteGoal}
            onAddProgress={updateGoalProgress}
            onOpenNewGoal={() => setShowGoalModal(true)}
          />
        )}

        {/* Tab 3: Academic & School Targets */}
        {activeTab === 'academic' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
            <AcademicTargetCard academic={academic} />
            <MonthlyChecklistCard
              items={monthlyItems}
              onToggleItem={handleToggleMonthlyItem}
              onAddItem={handleAddMonthlyItem}
              onDeleteItem={handleDeleteMonthlyItem}
            />
          </div>
        )}
      </div>

      <AddGoalModal
        open={showGoalModal}
        onClose={() => setShowGoalModal(false)}
        newGoal={newGoal}
        setNewGoal={setNewGoal}
        onSubmit={handleSaveGoal}
      />
    </PageShell>
  );
}
