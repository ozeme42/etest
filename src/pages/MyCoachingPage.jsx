import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Check,
  FileText,
  Lock,
  MessageCircle,
  Save,
  Sparkles
} from 'lucide-react';
import { PageShell } from '../components/v2';
import CoachingReportModal from '../components/CoachingReportModal';
import { COACHING_TABS, getGreetingName } from '../features/coaching-file/domain/coachingSelectors';
import { useMyCoaching } from '../features/coaching-file/hooks/useMyCoaching';
import { CoachingCard } from '../features/coaching-file/components/CoachingPrimitives';
import CoachingSummaryTab from '../features/coaching-file/components/CoachingSummaryTab';
import CoachingProfileTab from '../features/coaching-file/components/CoachingProfileTab';
import CoachingGoalsTab from '../features/coaching-file/components/CoachingGoalsTab';
import CoachingHabitsTab from '../features/coaching-file/components/CoachingHabitsTab';
import CoachingStudyLogsTab from '../features/coaching-file/components/CoachingStudyLogsTab';
import CoachingMotivationTab from '../features/coaching-file/components/CoachingMotivationTab';
import CoachingSchoolGradesTab from '../features/coaching-file/components/CoachingSchoolGradesTab';
import CoachingExamsTab from '../features/coaching-file/components/CoachingExamsTab';
import {
  HabitMonthlyModal,
  ManualMockExamModal,
} from '../features/coaching-file/components/CoachingModals';
import '../features/coaching-file/CoachingFile.css';

function CoachingRouteCard({ emoji, title, subtitle, links }) {
  return (
    <CoachingCard emoji={emoji} title={title} subtitle={subtitle}>
      <div className="mcf-redirect-grid">
        {links.map((link) => (
          <button
            key={link.path}
            type="button"
            onClick={link.onClick}
            className="mcf-redirect-btn"
          >
            <span className="mcf-redirect-ico" aria-hidden="true">
              {link.icon}
            </span>
            <span className="mcf-redirect-copy">
              <strong>{link.label}</strong>
              <small>{link.hint}</small>
            </span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        ))}
      </div>
    </CoachingCard>
  );
}

const HERO_KPIS = [
  { key: 'solved', label: 'Çözülen Soru', icon: '✏️', tone: 'indigo' },
  { key: 'tests', label: 'Test', icon: '📝', tone: 'sky' },
  { key: 'exams', label: 'Deneme', icon: '📊', tone: 'amber' },
  { key: 'rate', label: 'Başarı Oranı', icon: '🎯', tone: 'emerald' },
  { key: 'study', label: 'Çalışma (s)', icon: '⏱️', tone: 'violet' },
  { key: 'topics', label: 'Konu Bitti', icon: '📚', tone: 'rose' },
];

export default function MyCoachingPage({ studentId = null }) {
  const navigate = useNavigate();
  const c = useMyCoaching(studentId);
  const firstName = getGreetingName(c.studentName);

  if (!c.isTeacherViewing && !c.isCoached) {
    return (
      <PageShell>
        <div className="mcf">
          <header className="mcf-hero is-locked">
            <div className="mcf-hero-top">
              <button
                type="button"
                onClick={() => navigate('/student-v2')}
                className="mcf-hero-back"
                aria-label="Ana Sayfaya Dön"
                title="Ana Sayfa"
              >
                <ArrowLeft size={17} />
              </button>
              <span className="mcf-hero-ico" aria-hidden="true">
                🎓
              </span>
              <div className="mcf-hero-copy">
                <h1>Koçluk Dosyam</h1>
                <p>Kişisel akademik takip ve hedef yönetimi</p>
              </div>
            </div>
          </header>

          <section className="mcf-locked-card">
            <span className="mcf-locked-ico" aria-hidden="true">
              <Lock size={24} />
            </span>
            <h2>Koçluk Modülü Henüz Aktif Değil</h2>
            <p>
              Bu alan rehber öğretmenin veya koçun tarafından öğrenci dosyan aktif edildiğinde açılır.
              Dilersen çalışma odası ve ödevlerini kullanmaya devam edebilirsin.
            </p>
            <button
              type="button"
              onClick={() => navigate('/student-v2')}
              className="mcf-btn is-primary"
            >
              Ana Sayfaya Dön
            </button>
          </section>
        </div>
      </PageShell>
    );
  }

  const kpiValues = {
    solved: c.totalSolvedQuestions,
    tests: c.studentTests.length,
    exams: c.mockExams.length,
    rate: `%${c.successRate}`,
    study: `${c.totalStudyHours} sa`,
    topics: c.topicsCompleted,
  };

  return (
    <PageShell>
      <div className="mcf">
        {/* Floating Toast */}
        {c.toast && (
          <div
            className={`mcf-toast ${c.toast.type === 'error' ? 'is-error' : ''}`}
            role="status"
            aria-live="polite"
          >
            <Sparkles size={15} aria-hidden="true" />
            <span>{c.toast.msg}</span>
          </div>
        )}

        {/* Hero Header */}
        <header className="mcf-hero">
          <div className="mcf-hero-top">
            <button
              type="button"
              onClick={() => navigate(c.isTeacherViewing ? '/teacher' : '/student-v2')}
              className="mcf-hero-back"
              aria-label={c.isTeacherViewing ? 'Öğretmen Paneline Dön' : 'Ana Sayfaya Dön'}
              title={c.isTeacherViewing ? 'Öğretmen Paneli' : 'Ana Sayfa'}
            >
              <ArrowLeft size={17} />
            </button>
            <span className="mcf-hero-ico" aria-hidden="true">
              🎓
            </span>
            <div className="mcf-hero-copy">
              <h1>Merhaba, {firstName}!</h1>
              <p>
                {c.goals.examGoalType || 'LGS 2026'} Koçluk Dosyası •{' '}
                {c.personalInfo.grade || c.goals.gradeClass || '8. Sınıf'}
              </p>
            </div>
          </div>

          <div className="mcf-hero-actions">
            <button
              type="button"
              onClick={() => c.setShowReportModal(true)}
              className="mcf-hero-btn is-glass"
            >
              <FileText size={14} aria-hidden="true" />
              Veli Karnesi (PDF)
            </button>
            <button
              type="button"
              onClick={c.handleQuickWhatsAppParentShare}
              className="mcf-hero-btn is-wa"
            >
              <MessageCircle size={14} aria-hidden="true" />
              WhatsApp Veli
            </button>
            <button
              type="button"
              onClick={() => navigate('/study-room')}
              className="mcf-hero-btn is-violet"
            >
              <span aria-hidden="true">🎧</span>
              Çalışma Odası
            </button>
            <button
              type="button"
              disabled={c.isSaving}
              onClick={c.handleSave}
              className="mcf-hero-btn is-primary"
            >
              {c.saved ? <Check size={14} aria-hidden="true" /> : <Save size={14} aria-hidden="true" />}
              {c.saved ? 'Kaydedildi!' : c.isSaving ? 'Kaydediliyor...' : 'Kaydet'}
            </button>
          </div>
        </header>

        {/* 6-KPI Strip */}
        <div className="mcf-kpi-grid" aria-label="Koçluk dosyası özet göstergeleri">
          {HERO_KPIS.map((item) => (
            <div key={item.key} className={`mcf-kpi is-${item.tone}`}>
              <span className="mcf-kpi-ico" aria-hidden="true">
                {item.icon}
              </span>
              <div className="mcf-kpi-copy">
                <span>{item.label}</span>
                <strong>{kpiValues[item.key]}</strong>
              </div>
            </div>
          ))}
        </div>

        {/* 6-Tab Navigation Strip */}
        <nav className="mcf-tabs" role="tablist" aria-label="Koçluk dosyası bölümleri">
          {COACHING_TABS.map((tab) => {
            const active = c.activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="mcf-tabpanel"
                onClick={() => c.setActiveTab(tab.id)}
                className={`mcf-tab ${active ? 'is-active' : ''}`}
              >
                <span className="mcf-tab-ico" aria-hidden="true">
                  {tab.icon}
                </span>
                <span className="mcf-tab-label">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Active Tab Content */}
        <div id="mcf-tabpanel" className="mcf-tabpanel" role="tabpanel">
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
              onOpenRoute={(path) => navigate(path)}
              onSave={c.handleSave}
            />
          )}

          {c.activeTab === 'hedefler' && (
            <div className="mcf-stack">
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
            </div>
          )}

          {c.activeTab === 'calisma' && (
            <div className="mcf-stack">
              <CoachingStudyLogsTab
                dailyLogs={c.dailyLogs}
                totalStudyHours={c.totalStudyHours}
                newLog={c.newLog}
                setNewLog={c.setNewLog}
                handleAddDailyLog={c.handleAddDailyLog}
                handleDeleteDailyLog={c.handleDeleteDailyLog}
              />
              <CoachingRouteCard
                emoji="🗺️"
                title="Haftalık Program & Konu Havuzu"
                subtitle="Program ve konu takibin artık kendi sayfasında; tüm düzenlemeler oradan yapılır."
                links={[
                  {
                    path: '/student/program?tab=haftalik',
                    icon: '🗓️',
                    label: 'Haftalık Program',
                    hint: 'Günlük görevleri ve çalışma planını düzenle',
                    onClick: () => navigate('/student/program?tab=haftalik'),
                  },
                  {
                    path: '/student/program?tab=konular',
                    icon: '🧠',
                    label: 'Konu Havuzu',
                    hint: 'Konularını ve tamamlanma durumlarını takip et',
                    onClick: () => navigate('/student/program?tab=konular'),
                  },
                ]}
              />
            </div>
          )}

          {c.activeTab === 'denemeler' && (
            <div className="mcf-stack">
              <CoachingExamsTab
                mockExams={c.mockExams}
                chartMetric={c.chartMetric}
                setChartMetric={c.setChartMetric}
                expandedExamId={c.expandedExamId}
                setExpandedExamId={c.setExpandedExamId}
                onOpenMockModal={() => c.setShowMockModal(true)}
                onDeleteMock={c.handleDeleteMock}
              />
              <CoachingRouteCard
                emoji="🧭"
                title="Gelişim Merkezi"
                subtitle="Test sonuçların, soru analizin ve deneme karnen tek ekranda."
                links={[
                  {
                    path: '/student/gelisim?tab=sonuclar',
                    icon: '📝',
                    label: 'Test Sonuçlarım',
                    hint: 'Çözdüğün testlerin sonuçlarını ve arşivini filtrele',
                    onClick: () => navigate('/student/gelisim?tab=sonuclar'),
                  },
                  {
                    path: '/student/gelisim?tab=denemeler',
                    icon: '📈',
                    label: 'Deneme Analizi',
                    hint: 'Net trendini ve ders bazlı kayıplarını incele',
                    onClick: () => navigate('/student/gelisim?tab=denemeler'),
                  },
                ]}
              />
            </div>
          )}

          {c.activeTab === 'notlar' && (
            <div className="mcf-stack">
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
            </div>
          )}

          {c.activeTab === 'profil' && (
            <CoachingProfileTab
              personalInfo={c.personalInfo}
              updatePersonalInfo={c.updatePersonalInfo}
              toggleStudyChallenge={c.toggleStudyChallenge}
              onSave={c.handleSave}
              isSaving={c.isSaving}
            />
          )}
        </div>

        {/* Sticky Floating Save Pill */}
        <div className="mcf-save-fab">
          <button
            type="button"
            disabled={c.isSaving}
            onClick={c.handleSave}
            className="mcf-fab-btn"
          >
            {c.saved ? <Award size={15} aria-hidden="true" /> : <Save size={15} aria-hidden="true" />}
            <span className="mcf-fab-long">
              {c.saved ? 'Kaydedildi!' : c.isSaving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
            </span>
            <span className="mcf-fab-short">
              {c.saved ? 'Kaydedildi' : c.isSaving ? '...' : 'Kaydet'}
            </span>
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
      </div>
    </PageShell>
  );
}
