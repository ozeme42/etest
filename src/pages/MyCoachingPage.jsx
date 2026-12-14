import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Check, FileText, Lock, MessageCircle, Save, Sparkles } from 'lucide-react';
import { PageHeader, PageShell, StatCard } from '../components/v2';
import ProgramCenter from '../components/ProgramCenter';
import PeriodicQuestionAnalytics from '../components/PeriodicQuestionAnalytics';
import CoachingReportModal from '../components/CoachingReportModal';
import { COACHING_TABS, getGreetingName } from '../features/coaching-file/domain/coachingSelectors';
import { useMyCoaching } from '../features/coaching-file/hooks/useMyCoaching';
import CoachingSummaryTab from '../features/coaching-file/components/CoachingSummaryTab';
import CoachingProfileTab from '../features/coaching-file/components/CoachingProfileTab';
import CoachingGoalsTab from '../features/coaching-file/components/CoachingGoalsTab';
import CoachingHabitsTab from '../features/coaching-file/components/CoachingHabitsTab';
import CoachingStudyLogsTab from '../features/coaching-file/components/CoachingStudyLogsTab';
import CoachingMotivationTab from '../features/coaching-file/components/CoachingMotivationTab';
import CoachingSchoolGradesTab from '../features/coaching-file/components/CoachingSchoolGradesTab';
import CoachingExamsTab from '../features/coaching-file/components/CoachingExamsTab';
import CoachingTestsTab from '../features/coaching-file/components/CoachingTestsTab';
import {
  HabitMonthlyModal,
  ManualMockExamModal,
} from '../features/coaching-file/components/CoachingModals';

export default function MyCoachingPage({ studentId = null }) {
  const navigate = useNavigate();
  const c = useMyCoaching(studentId);
  const firstName = getGreetingName(c.studentName);

  if (!c.isTeacherViewing && !c.isCoached) {
    return (
      <PageShell>
        <PageHeader
          title="Koçluk Dosyam"
          subtitle="Kişisel akademik takip ve hedef yönetimi"
          icon="🎓"
          backTo="/student-v2"
          backLabel="Ana Sayfa"
        />
        <div className="rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-8 sm:p-12 text-center shadow-sm max-w-xl mx-auto mt-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto mb-4">
            <Lock size={30} />
          </div>
          <h2 className="text-xl font-black text-slate-800 dark:text-slate-100 mb-2">
            Koçluk Modülü Henüz Aktif Değil
          </h2>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
            Bu alan rehber öğretmenin veya koçun tarafından öğrenci dosyan aktif edildiğinde açılır.
            Dilersen çalışma odası ve ödevlerini kullanmaya devam edebilirsin.
          </p>
          <button
            type="button"
            onClick={() => navigate('/student-v2')}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-black shadow-md shadow-indigo-500/20 cursor-pointer"
          >
            Ana Sayfaya Dön
          </button>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
      {/* Floating Toast */}
      {c.toast && (
        <div
          className={`fixed top-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl font-black text-xs sm:text-sm text-white flex items-center gap-2 ${
            c.toast.type === 'error'
              ? 'bg-rose-600'
              : 'bg-gradient-to-r from-emerald-500 to-teal-600'
          }`}
        >
          <Sparkles size={16} />
          <span>{c.toast.msg}</span>
        </div>
      )}

      {/* Header */}
      <PageHeader
        title={`Merhaba, ${firstName}!`}
        subtitle={`${c.goals.examGoalType || 'LGS 2026'} Koçluk Dosyası • ${c.personalInfo.grade || c.goals.gradeClass || '8. Sınıf'}`}
        icon="🎓"
        iconGradient="from-indigo-500 via-violet-500 to-fuchsia-500"
        backTo={c.isTeacherViewing ? '/teacher' : '/student-v2'}
        backLabel={c.isTeacherViewing ? 'Öğretmen Paneli' : 'Ana Sayfa'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => c.setShowReportModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold hover:border-indigo-400 transition-colors cursor-pointer"
            >
              <FileText size={14} className="text-indigo-500" />
              Veli Karnesi (PDF)
            </button>
            <button
              type="button"
              onClick={c.handleQuickWhatsAppParentShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-sm transition-colors cursor-pointer"
            >
              <MessageCircle size={14} />
              WhatsApp Veli
            </button>
            <button
              type="button"
              onClick={() => navigate('/study-room')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 text-violet-700 dark:text-violet-300 text-xs font-black hover:bg-violet-100 transition-colors cursor-pointer"
            >
              🎧 Çalışma Odası
            </button>
            <button
              type="button"
              disabled={c.isSaving}
              onClick={c.handleSave}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-black shadow-md shadow-indigo-500/20 hover:opacity-95 transition-opacity cursor-pointer disabled:opacity-60"
            >
              {c.saved ? <Check size={14} /> : <Save size={14} />}
              {c.saved ? 'Kaydedildi!' : c.isSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        }
      />

      {/* 6-KPI Stat Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
        <StatCard label="Çözülen Soru" value={c.totalSolvedQuestions} icon="✏️" tone="indigo" />
        <StatCard label="Test" value={c.studentTests.length} icon="📝" tone="sky" />
        <StatCard label="Deneme" value={c.mockExams.length} icon="📊" tone="amber" />
        <StatCard label="Başarı Oranı" value={`%${c.successRate}`} icon="🎯" tone="emerald" />
        <StatCard label="Çalışma (s)" value={`${c.totalStudyHours} sa`} icon="⏱️" tone="violet" />
        <StatCard label="Konu Bitti" value={c.topicsCompleted} icon="📚" tone="rose" />
      </div>

      {/* 11-Tab Navigation Pill Strip */}
      <div className="mb-5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-2 shadow-sm backdrop-blur-xl">
        <div className="flex flex-wrap gap-1.5">
          {COACHING_TABS.map((tab) => {
            const active = c.activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => c.setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <div className="pb-20">
        {c.activeTab === 'ozet' && (
          <CoachingSummaryTab
            goals={c.goals}
            setGoals={c.setGoals}
            isEditingLongTermGoal={c.isEditingLongTermGoal}
            setIsEditingLongTermGoal={c.setIsEditingLongTermGoal}
            analytics={c.analytics}
            studentTests={c.studentTests}
            totalSolvedQuestions={c.totalSolvedQuestions}
            successRate={c.successRate}
            weeklyProgram={c.weeklyProgram}
            topicPool={c.topicPool}
            dailyLogs={c.dailyLogs}
            mockExams={c.mockExams}
            onNavigateTab={c.setActiveTab}
            onSave={c.handleSave}
          />
        )}

        {c.activeTab === 'soruanaliz' && (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 p-4 sm:p-5 shadow-sm">
            <PeriodicQuestionAnalytics
              homeworkSubmissions={c.studentTests}
              mockExams={c.mockExams}
              studentName={c.studentName}
            />
          </div>
        )}

        {c.activeTab === 'kisiselbilgiler' && (
          <CoachingProfileTab
            personalInfo={c.personalInfo}
            updatePersonalInfo={c.updatePersonalInfo}
            toggleStudyChallenge={c.toggleStudyChallenge}
            onSave={c.handleSave}
            isSaving={c.isSaving}
          />
        )}

        {c.activeTab === 'hedefler' && (
          <CoachingGoalsTab
            goals={c.goals}
            addKind={c.addKind}
            setAddKind={c.setAddKind}
            newGoalText={c.newGoalText}
            setNewGoalText={c.setNewGoalText}
            newGoalType={c.newGoalType}
            setNewGoalType={c.setNewGoalType}
            newCounterTitle={c.newCounterTitle}
            setNewCounterTitle={c.setNewCounterTitle}
            newCounterTarget={c.newCounterTarget}
            setNewCounterTarget={c.setNewCounterTarget}
            newCounterUnit={c.newCounterUnit}
            setNewCounterUnit={c.setNewCounterUnit}
            newCounterSubject={c.newCounterSubject}
            setNewCounterSubject={c.setNewCounterSubject}
            groupDeltaInputs={c.groupDeltaInputs}
            setGroupDeltaInputs={c.setGroupDeltaInputs}
            handleAddGoalItem={c.handleAddGoalItem}
            handleToggleGoalItem={c.handleToggleGoalItem}
            handleDeleteGoalItem={c.handleDeleteGoalItem}
            handleAddCounterGoal={c.handleAddCounterGoal}
            handleGroupProgressSubmit={c.handleGroupProgressSubmit}
            handleResetSingleCounterGoal={c.handleResetSingleCounterGoal}
            handleDeleteCounterGoal={c.handleDeleteCounterGoal}
          />
        )}

        {c.activeTab === 'aliskanlik' && (
          <CoachingHabitsTab
            habits={c.habits}
            habitSummary={c.habitSummary}
            newHabitName={c.newHabitName}
            setNewHabitName={c.setNewHabitName}
            newHabitEmoji={c.newHabitEmoji}
            setNewHabitEmoji={c.setNewHabitEmoji}
            handleAddHabit={c.handleAddHabit}
            handleToggleHabitDay={c.handleToggleHabitDay}
            handleDeleteHabit={c.handleDeleteHabit}
            onSelectMonthlyHabit={c.setSelectedMonthlyHabit}
          />
        )}

        {c.activeTab === 'konumerkezi' && (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 p-3 sm:p-5 shadow-sm">
            <ProgramCenter
              weeklyProgram={c.weeklyProgram}
              setWeeklyProgram={c.setWeeklyProgram}
              topicPool={c.topicPool}
              setTopicPool={c.setTopicPool}
              studentId={c.effectiveStudentId}
              targetStudent={c.targetStudent}
              isDark={c.isDark}
            />
          </div>
        )}

        {c.activeTab === 'calisma' && (
          <CoachingStudyLogsTab
            dailyLogs={c.dailyLogs}
            totalStudyHours={c.totalStudyHours}
            newLog={c.newLog}
            setNewLog={c.setNewLog}
            handleAddDailyLog={c.handleAddDailyLog}
            handleDeleteDailyLog={c.handleDeleteDailyLog}
          />
        )}

        {c.activeTab === 'motivasyon' && (
          <CoachingMotivationTab
            xpData={c.xpData}
            dailyQuestDone={c.dailyQuestDone}
            toggleDailyQuest={c.toggleDailyQuest}
            filteredQuotes={c.filteredQuotes}
            selectedQuoteCategory={c.selectedQuoteCategory}
            setSelectedQuoteCategory={c.setSelectedQuoteCategory}
            quoteIdx={c.quoteIdx}
            setQuoteIdx={c.setQuoteIdx}
            motivation={c.motivation}
            setMotivation={c.setMotivation}
            onSave={c.handleSave}
            isSaving={c.isSaving}
          />
        )}

        {c.activeTab === 'yazilinotlari' && (
          <CoachingSchoolGradesTab
            schoolLevel={c.schoolLevel}
            handleSwitchSchoolLevel={c.handleSwitchSchoolLevel}
            schoolSubjectsList={c.schoolSubjectsList}
            schoolGrades={c.schoolGrades}
            handleGradeChange={c.handleGradeChange}
            customSubjects={c.customSubjects}
            newCustomSubjectName={c.newCustomSubjectName}
            setNewCustomSubjectName={c.setNewCustomSubjectName}
            handleAddCustomSubject={c.handleAddCustomSubject}
            handleDeleteCustomSubject={c.handleDeleteCustomSubject}
            onSave={c.handleSave}
            isSaving={c.isSaving}
          />
        )}

        {c.activeTab === 'denemeler' && (
          <CoachingExamsTab
            mockExams={c.mockExams}
            chartMetric={c.chartMetric}
            setChartMetric={c.setChartMetric}
            expandedExamId={c.expandedExamId}
            setExpandedExamId={c.setExpandedExamId}
            onOpenMockModal={() => c.setShowMockModal(true)}
            onDeleteMock={c.handleDeleteMock}
          />
        )}

        {c.activeTab === 'testlerim' && (
          <CoachingTestsTab
            studentTests={c.studentTests}
            hwGroupByMode={c.hwGroupByMode}
            setHwGroupByMode={c.setHwGroupByMode}
            hwSearchQuery={c.hwSearchQuery}
            setHwSearchQuery={c.setHwSearchQuery}
            hwSubjectFilter={c.hwSubjectFilter}
            setHwSubjectFilter={c.setHwSubjectFilter}
            hwDateFilter={c.hwDateFilter}
            setHwDateFilter={c.setHwDateFilter}
            expandedHwGroup={c.expandedHwGroup}
            setExpandedHwGroup={c.setExpandedHwGroup}
          />
        )}
      </div>

      {/* Sticky Floating Save Pill */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          type="button"
          disabled={c.isSaving}
          onClick={c.handleSave}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white text-xs sm:text-sm font-black shadow-xl shadow-indigo-500/30 hover:scale-105 transition-transform cursor-pointer disabled:opacity-60"
        >
          {c.saved ? <Award size={16} /> : <Save size={16} />}
          {c.saved ? 'Kaydedildi!' : c.isSaving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
        </button>
      </div>

      {/* Modals */}
      <ManualMockExamModal
        isOpen={c.showMockModal}
        onClose={() => c.setShowMockModal(false)}
        manualMock={c.manualMock}
        setManualMock={c.setManualMock}
        updateManualMockSubject={c.updateManualMockSubject}
        onSubmit={c.handleSaveManualMock}
      />

      <HabitMonthlyModal
        habit={c.selectedMonthlyHabit}
        onClose={() => c.setSelectedMonthlyHabit(null)}
        onToggleDate={c.handleToggleHabitHistoryDate}
      />

      <CoachingReportModal
        isOpen={c.showReportModal}
        onClose={() => c.setShowReportModal(false)}
        studentName={c.studentName}
        gradeClass={c.personalInfo.grade || c.goals.gradeClass}
        targetExam={c.goals.examGoalType}
        targetSchool={c.goals.targetSchool}
        targetNet={c.goals.targetNet}
        targetScore={c.goals.targetScore}
        weeklyProgram={c.weeklyProgram}
        mockExams={c.mockExams}
        counterGoals={c.goals.counterGoals}
        teacherNote={c.personalInfo.coachNotes}
        submissions={c.studentTests}
        homeworkSubmissions={c.studentTests}
      />
    </PageShell>
  );
}
