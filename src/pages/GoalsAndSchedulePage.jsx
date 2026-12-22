import React, { useEffect, useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Brain,
  Calendar,
  CheckCircle2,
  Flame,
  GraduationCap,
  Plus,
  Sparkles,
  Target,
  Timer
} from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useGoalsAndSchedule } from '../features/goals/hooks/useGoalsAndSchedule';
import { WEEK_DAYS } from '../features/goals/domain/goalsSelectors';
import { DailyHabitsCard } from '../features/goals/components/DailyHabitsCard';
import { WeeklyHabitsCard } from '../features/goals/components/WeeklyHabitsCard';
import { MonthlyChecklistCard } from '../features/goals/components/MonthlyChecklistCard';
import { NumericGoalsGrid } from '../features/goals/components/NumericGoalsGrid';
import { AcademicTargetCard } from '../features/goals/components/AcademicTargetCard';
import PlanAdherenceCard from '../features/goals/components/PlanAdherenceCard';
import CounterGoalsCard from '../features/goals/components/CounterGoalsCard';
import { AddGoalModal } from '../features/goals/components/AddGoalModal';
import './GoalsAndSchedulePage.css';

const TABS = [
  { id: 'visual', label: 'Hedeflerim', short: 'Hedefler', icon: Target },
  { id: 'habits', label: 'Rutin & Seri', short: 'Rutin', icon: Flame },
  { id: 'academic', label: 'Akademik', short: 'Akademik', icon: GraduationCap }
];

const formatMinutes = (m = 0) => {
  const h = Math.floor(m / 60);
  const r = m % 60;
  return h > 0 ? `${h} sa ${r} dk` : `${r} dk`;
};

const getTodayKey = () => {
  const map = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];
  return map[new Date().getDay()] || 'Pzt';
};

/**
 * GoalsAndSchedulePage (/goals)
 * Mobil öncelikli hedef & rutin merkezi: kompakt başlık, gradyan hero kartı,
 * özet ölçüler, yapışkan segmentli sekmeler ve kart yığını panelleri.
 */
export default function GoalsAndSchedulePage() {
  const navigate = useNavigate();
  const location = useLocation();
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
    planAdherence,
    dailyHabitItems,
    weeklyHabitItems,
    monthlyItems,
    handleToggleDailyMatrixDay,
    handleToggleWeeklyMatrixDay,
    handleAddWeeklyHabitItem,
    handleDeleteWeeklyHabitItem,
    handleToggleMonthlyItem,
    handleAddMonthlyItem,
    handleDeleteMonthlyItem,
    counterGoals,
    handleAddCounterGoal,
    handleCounterGoalProgress,
    handleResetCounterGoal,
    handleDeleteCounterGoal,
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

  const todayKey = useMemo(() => getTodayKey(), []);

  // Ana sayfadaki kısayollardan gelen hedef ekleme / düzenleme isteklerini karşıla
  useEffect(() => {
    const state = location.state;
    if (!state) return;
    if (state.openNewGoal) {
      openNewGoalModal(state.preset || null);
      navigate(location.pathname, { replace: true, state: null });
      return;
    }
    if (state.tab && TABS.some((tab) => tab.id === state.tab)) {
      setActiveTab(state.tab);
      navigate(location.pathname, { replace: true, state: null });
      return;
    }
    if (state.editGoalId) {
      const targetGoal = (studentGoals || []).find(
        (g) => String(g.id) === String(state.editGoalId)
      );
      if (!targetGoal) return;
      openEditGoalModal(targetGoal);
      navigate(location.pathname, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state, location.pathname, navigate, studentGoals]);

  const routineSummary = useMemo(() => {
    let doneDays = 0;
    WEEK_DAYS.forEach((day) => {
      const scheduled = dailyHabitItems.filter((item) => {
        const activeDays =
          Array.isArray(item.targetDays) && item.targetDays.length > 0 ? item.targetDays : WEEK_DAYS;
        return activeDays.includes(day);
      });
      if (scheduled.length > 0 && scheduled.every((i) => i.days?.[day])) doneDays++;
    });

    let todayTotal = 0;
    let todayDone = 0;
    dailyHabitItems.forEach((item) => {
      const activeDays =
        Array.isArray(item.targetDays) && item.targetDays.length > 0 ? item.targetDays : WEEK_DAYS;
      if (!activeDays.includes(todayKey)) return;
      todayTotal++;
      if (item.days?.[todayKey]) todayDone++;
    });

    return { doneDays, todayTotal, todayDone };
  }, [dailyHabitItems, todayKey]);

  const taskFlowPath = isStudent
    ? '/student-v2'
    : selectedStudent?.id
      ? `/student/program?studentId=${encodeURIComponent(selectedStudent.id)}`
      : '/student/program';

  const goManageRoutines = () => navigate(taskFlowPath);
  const goAddRoutineInTasks = () => navigate(taskFlowPath, { state: { openAddTask: 'rutin' } });

  const stats = [
    {
      key: 'q',
      label: 'Çözülen soru',
      value: `${solvedQuestionsStats.today}`,
      unit: 'bugün',
      sub: `Bu hafta ${solvedQuestionsStats.thisWeek}`,
      Icon: Target,
      tone: 'is-rose'
    },
    {
      key: 'p',
      label: 'Kitap okuma',
      value: `${totals.totalPagesRead}`,
      unit: 'sayfa',
      sub: 'Okuma hedefi',
      Icon: BookOpen,
      tone: 'is-sky'
    },
    {
      key: 't',
      label: 'Tamamlanan konu',
      value: `${totals.totalTopicsCompleted}`,
      unit: 'konu',
      sub: 'Aktif müfredat',
      Icon: Brain,
      tone: 'is-violet'
    },
    {
      key: 'm',
      label: 'Çalışma süresi',
      value: formatMinutes(totals.totalMinutesStudied),
      unit: '',
      sub: 'Zaman takibi',
      Icon: Timer,
      tone: 'is-emerald'
    }
  ];

  const tabBadge = (tabId) => {
    if (tabId === 'visual') return (studentGoals || []).length;
    if (tabId === 'habits') return (dailyHabitItems || []).length;
    return 0;
  };

  return (
    <div className="goals-page">
      <div className="gp-shell">
        {/* Kompakt üst bar */}
        <header className="gp-topbar">
          <button type="button" onClick={() => navigate(backTo)} className="gp-back">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
          <span className="gp-date">
            <Calendar size={14} aria-hidden="true" />
            <span>{todayLabel}</span>
          </span>
        </header>

        {/* Hero */}
        <section className="gp-hero" aria-label="Hedefler ve rutinler özeti">
          <div className="gp-hero-main">
            <span className="gp-hero-eyebrow">
              <Sparkles size={11} aria-hidden="true" />
              Hedef &amp; Rutin Merkezi
            </span>
            <h1 className="gp-hero-title">Hedeflerim ve rutinler</h1>
            <p className="gp-hero-sub">
              {selectedStudent?.name ? `${selectedStudent.name} · ` : ''}
              Günlük seriler, soru hedefleri ve haftalık planın tek ekranda
            </p>
            <div className="gp-hero-chips">
              <span className="gp-hero-chip">
                <Target size={12} aria-hidden="true" />
                {(studentGoals || []).length} hedef
              </span>
              <span className="gp-hero-chip">
                <Flame size={12} aria-hidden="true" />
                {(dailyHabitItems || []).length} rutin
              </span>
              <span className="gp-hero-chip">
                <CheckCircle2 size={12} aria-hidden="true" />
                Bugün {routineSummary.todayDone}/{routineSummary.todayTotal} rutin
              </span>
            </div>
          </div>

          <div className="gp-hero-side">
            <div className="gp-hero-streak" title="Bu hafta tüm rutinlerini tamamladığın gün sayısı">
              <span className="gp-hero-streak-ico" aria-hidden="true">
                <Flame size={19} />
              </span>
              <strong>{routineSummary.doneDays}</strong>
              <span>günlük seri</span>
            </div>
            <button type="button" onClick={openNewGoalModal} className="gp-hero-btn">
              <Plus size={15} aria-hidden="true" />
              <span>Yeni hedef</span>
            </button>
          </div>
        </section>

        {/* Öğrenci seçici */}
        {students.length > 1 && !isStudent && (
          <div className="gp-students" role="group" aria-label="Öğrenci seç">
            {students.map((s) => {
              const on = s.id === selectedStudent?.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelectedStudentId(s.id)}
                  className={`gp-student-pill ${on ? 'is-on' : ''}`}
                >
                  {s.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Özet ölçüler */}
        <section aria-label="Hedefler özeti">
          <dl className="gp-stats">
            {stats.map(({ key, label, value, unit, sub, Icon, tone }) => (
              <div key={key} className="gp-stat">
                <span className={`gp-stat-ico ${tone}`} aria-hidden="true">
                  <Icon size={17} />
                </span>
                <div className="gp-stat-body">
                  <dd className="gp-stat-val">
                    {value}
                    {unit && <span>{unit}</span>}
                  </dd>
                  <dt className="gp-stat-label">{label}</dt>
                  <dd className="gp-stat-sub">{sub}</dd>
                </div>
              </div>
            ))}
          </dl>
        </section>

        {/* Haftalık plan uyumu */}
        <PlanAdherenceCard planAdherence={planAdherence} onOpenPlan={goManageRoutines} />

        {/* Sekmeler */}
        <nav className="gp-tabs-wrap" aria-label="Hedefler sekmeleri">
          <div className="gp-tabs" role="tablist">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const on = activeTab === tab.id;
              const badge = tabBadge(tab.id);
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`goals-tab-${tab.id}`}
                  aria-selected={on}
                  aria-controls={`goals-panel-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`gp-tab ${on ? 'is-on' : ''}`}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span className="gp-tab-label">{tab.label}</span>
                  {badge > 0 && <span className="gp-tab-badge">{badge}</span>}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Panel */}
        <section className="gp-panel" aria-label="Hedefler içeriği">
          {activeTab === 'habits' && (
            <div
              role="tabpanel"
              id="goals-panel-habits"
              aria-labelledby="goals-tab-habits"
              className="gp-habits-grid"
            >
              <DailyHabitsCard
                items={dailyHabitItems}
                streakDays={routineSummary.doneDays}
                onToggleDay={handleToggleDailyMatrixDay}
                onManageInTasks={goManageRoutines}
                onAddRoutineInTasks={goAddRoutineInTasks}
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
            <div
              role="tabpanel"
              id="goals-panel-visual"
              aria-labelledby="goals-tab-visual"
              className="gp-panel-pad"
            >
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
              <CounterGoalsCard
                counterGoals={counterGoals}
                onAdd={handleAddCounterGoal}
                onProgress={handleCounterGoalProgress}
                onReset={handleResetCounterGoal}
                onDelete={handleDeleteCounterGoal}
              />
            </div>
          )}

          {activeTab === 'academic' && (
            <div
              role="tabpanel"
              id="goals-panel-academic"
              aria-labelledby="goals-tab-academic"
              className="gp-two-col"
            >
              <AcademicTargetCard academic={academic} />
              <MonthlyChecklistCard
                items={monthlyItems}
                onToggleItem={handleToggleMonthlyItem}
                onAddItem={handleAddMonthlyItem}
                onDeleteItem={handleDeleteMonthlyItem}
              />
            </div>
          )}
        </section>
      </div>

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
