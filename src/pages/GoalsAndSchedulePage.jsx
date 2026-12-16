import React from 'react';
import { ArrowLeft, BookOpen, Brain, Calendar, Flame, GraduationCap, Plus, Target, Timer } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useGoalsAndSchedule } from '../features/goals/hooks/useGoalsAndSchedule';
import { DailyHabitsCard } from '../features/goals/components/DailyHabitsCard';
import { WeeklyHabitsCard } from '../features/goals/components/WeeklyHabitsCard';
import { MonthlyChecklistCard } from '../features/goals/components/MonthlyChecklistCard';
import { NumericGoalsGrid } from '../features/goals/components/NumericGoalsGrid';
import { AcademicTargetCard } from '../features/goals/components/AcademicTargetCard';
import { AddGoalModal } from '../features/goals/components/AddGoalModal';

const TABS = [
  { id: 'visual', label: 'Hedeflerim', short: 'Hedefler', icon: Target },
  { id: 'habits', label: 'Alışkanlık ve seri', short: 'Seri', icon: Flame },
  { id: 'academic', label: 'Akademik ve sınav', short: 'Akademik', icon: GraduationCap }
];

const formatMinutes = (m = 0) => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h > 0 ? `${h} sa ${r} dk` : `${r} dk`;
};

/**
 * GoalsAndSchedulePage
 * Mobil öncelikli hedefler sayfası: sade başlık, renkli özet ölçüleri,
 * bölümlü sekmeler ve telefonda yüzen "Yeni hedef" düğmesi.
 */
export default function GoalsAndSchedulePage() {
  const navigate = useNavigate();
  const {
    currentUser,
    students,
    selectedStudent,
    setSelectedStudentId,
    activeTab,
    setActiveTab,
    solvedQuestionsStats,
    totals,
    studentGoals,
    filteredVisualGoals,
    dailyHabitItems,
    weeklyHabitItems,
    monthlyItems,
    handleToggleDailyMatrixDay,
    handleAddDailyHabitItem,
    handleUpdateDailyHabitItem,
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
    editingGoalId,
    openNewGoalModal,
    openEditGoalModal,
    closeGoalModal,
    newGoal,
    setNewGoal,
    handleSaveGoal,
    academic
  } = useGoalsAndSchedule();

  const isStudent = currentUser?.role === 'student';
  const backTo = isStudent ? '/student-v2' : '/teacher';
  const backLabel = isStudent ? 'Ana sayfa' : 'Panel';
  const todayLabel = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });

  const stats = [
    { key: 'q', label: 'Çözülen soru', value: `${solvedQuestionsStats.today}`, unit: 'bugün', sub: `Bu hafta ${solvedQuestionsStats.thisWeek}`, Icon: Target, tone: 'bg-rose-500/12 text-rose-600 dark:text-rose-300' },
    { key: 'p', label: 'Kitap okuma', value: `${totals.totalPagesRead}`, unit: 'sayfa', sub: 'Okuma hedefi', Icon: BookOpen, tone: 'bg-sky-500/12 text-sky-600 dark:text-sky-300' },
    { key: 't', label: 'Tamamlanan konu', value: `${totals.totalTopicsCompleted}`, unit: 'konu', sub: 'Aktif müfredat', Icon: Brain, tone: 'bg-violet-500/12 text-violet-600 dark:text-violet-300' },
    { key: 'm', label: 'Çalışma süresi', value: formatMinutes(totals.totalMinutesStudied), unit: '', sub: 'Zaman takibi', Icon: Timer, tone: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300' }
  ];

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-text)]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-3 pb-[calc(7rem+env(safe-area-inset-bottom,0px))] pt-4 sm:px-6 sm:pt-6 lg:pb-10">
        {/* Başlık */}
        <header className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate(backTo)}
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-sm font-medium text-[var(--color-text)] transition hover:border-indigo-400 sm:min-h-10"
            >
              <ArrowLeft size={15} aria-hidden="true" /> {backLabel}
            </button>
            <span className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)]">
              <Calendar size={14} className="text-indigo-500" aria-hidden="true" /> {todayLabel}
            </span>
          </div>

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h1 className="m-0 text-2xl font-bold leading-tight tracking-tight">Hedeflerim ve rutinler</h1>
              <p className="m-0 mt-1 text-sm leading-relaxed text-[var(--color-text-muted)]">
                {selectedStudent?.name ? `${selectedStudent.name} · ` : ''}
                Günlük seriler, soru hedefleri ve akademik planın tek ekranda
              </p>
            </div>
            <button
              type="button"
              onClick={openNewGoalModal}
              className="hidden min-h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-rose-500 sm:inline-flex"
            >
              <Plus size={16} aria-hidden="true" /> Yeni hedef
            </button>
          </div>

          {students.length > 1 && !isStudent && (
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none]" role="group" aria-label="Öğrenci seç">
              {students.map((s) => {
                const on = s.id === selectedStudent?.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setSelectedStudentId(s.id)}
                    className={`min-h-11 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-4 text-sm font-medium transition sm:min-h-10 ${
                      on
                        ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-[var(--color-text)]'
                    }`}
                  >
                    {s.name}
                  </button>
                );
              })}
            </div>
          )}
        </header>

        {/* Özet ölçüleri */}
        <section aria-label="Hedefler özeti">
          <dl className="m-0 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-border)] shadow-sm sm:grid-cols-4">
            {stats.map(({ key, label, value, unit, sub, Icon, tone }) => (
              <div key={key} className="flex flex-col gap-2.5 bg-[var(--color-surface)] p-3.5 sm:p-4">
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dd className="m-0 flex items-baseline gap-1.5 text-xl font-bold leading-none tabular-nums">
                    {value}
                    {unit && <span className="text-xs font-medium text-[var(--color-text-muted)]">{unit}</span>}
                  </dd>
                  <dt className="mt-1.5 text-xs text-[var(--color-text-muted)]">{label}</dt>
                  <dd className="m-0 mt-0.5 text-xs text-[var(--color-text-muted)]/80">{sub}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        {/* Sekmeler ve içerik */}
        <section aria-label="Hedefler içeriği" className="flex flex-col gap-3">
          <nav
            aria-label="Hedefler sekmeleri"
            role="tablist"
            className="grid grid-cols-3 gap-1 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-1"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const on = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`goals-tab-${tab.id}`}
                  aria-selected={on}
                  aria-controls={`goals-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative flex min-h-14 min-w-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 text-xs font-semibold transition sm:min-h-12 sm:flex-row sm:gap-2 sm:text-sm ${
                    on ? 'bg-indigo-600 text-white shadow-sm' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                  }`}
                >
                  <Icon size={18} className="shrink-0" aria-hidden="true" />
                  <span className="max-w-full truncate">
                    <span className="sm:hidden">{tab.short}</span>
                    <span className="hidden sm:inline">{tab.label}</span>
                  </span>
                  {tab.id === 'visual' && (studentGoals || []).length > 0 && (
                    <span
                      className={`absolute right-1.5 top-1 min-w-[20px] rounded-full px-1.5 text-center text-[11px] font-bold leading-5 tabular-nums sm:static ${
                        on ? 'bg-white/25 text-white' : 'bg-[var(--color-border)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {studentGoals.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div
            role="tabpanel"
            id={`goals-panel-${activeTab}`}
            aria-labelledby={`goals-tab-${activeTab}`}
            className="overflow-hidden rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-sm"
          >
            {activeTab === 'habits' && (
              <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
                <DailyHabitsCard
                  items={dailyHabitItems}
                  onToggleDay={handleToggleDailyMatrixDay}
                  onAddItem={handleAddDailyHabitItem}
                  onUpdateItem={handleUpdateDailyHabitItem}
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

            {activeTab === 'visual' && (
              <div className="min-w-0 break-words p-3.5 sm:p-5">
                <NumericGoalsGrid
                  goals={filteredVisualGoals}
                  periodFilter={periodFilter}
                  onPeriodChange={setPeriodFilter}
                  typeFilter={typeFilter}
                  onTypeChange={setTypeFilter}
                  onEditGoal={openEditGoalModal}
                  onDeleteGoal={deleteGoal}
                  onAddProgress={updateGoalProgress}
                  onOpenNewGoal={openNewGoalModal}
                />
              </div>
            )}

            {activeTab === 'academic' && (
              <div className="grid grid-cols-1 divide-y divide-[var(--color-border)] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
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
        </section>
      </div>

      {/* Telefonda yüzen "Yeni hedef" düğmesi (alt gezinmenin üstünde) */}
      <button
        type="button"
        onClick={openNewGoalModal}
        aria-label="Yeni hedef ekle"
        className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] right-4 z-30 inline-flex h-14 cursor-pointer items-center gap-2 rounded-full bg-rose-600 px-5 text-sm font-semibold text-white shadow-lg transition hover:bg-rose-500 sm:hidden"
      >
        <Plus size={20} aria-hidden="true" /> Yeni hedef
      </button>

      <AddGoalModal
        open={showGoalModal}
        onClose={closeGoalModal}
        newGoal={newGoal}
        setNewGoal={setNewGoal}
        onSubmit={handleSaveGoal}
        onDelete={
          editingGoalId
            ? () => {
                deleteGoal?.(editingGoalId);
                closeGoalModal();
              }
            : null
        }
        isEdit={Boolean(editingGoalId)}
      />
    </div>
  );
}