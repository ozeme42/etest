import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Compass,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Trophy,
  Wand2
} from 'lucide-react';
import ManualTestModal from '../components/ManualTestModal';
import Modal from '../components/ui/Modal';
import { PageShell, PageHeader, StatCard } from '../components/v2';
import { useStudentRoadmap } from '../features/student-roadmap/hooks/useStudentRoadmap';
import {
  applyScheduleDatesToSubjects,
  buildPresetStepPlanPayload,
  toLocalYMD
} from '../features/student-roadmap/domain/stepPlanBuilder';
import RoadmapSubjectsGrid from '../features/student-roadmap/components/RoadmapSubjectsGrid';
import RoadmapSubjectDetail from '../features/student-roadmap/components/RoadmapSubjectDetail';
import StepPlanCreatorModal from '../features/student-roadmap/components/StepPlanCreatorModal';
import StepPlanBulkToolsModal from '../features/student-roadmap/components/StepPlanBulkToolsModal';

export default function StudentStudyPlanView() {
  const navigate = useNavigate();
  const rm = useStudentRoadmap();

  const [creatorOpen, setCreatorOpen] = useState(false);
  const [bulkToolsState, setBulkToolsState] = useState({
    open: false,
    tab: 'schedule',
    subjectName: null,
    unitId: 'all'
  });
  const [deletePlanConfirm, setDeletePlanConfirm] = useState(false);

  const openBulkTools = (tab = 'schedule', subjectName = null, unitId = 'all') => {
    setBulkToolsState({ open: true, tab, subjectName, unitId });
  };

  const handleQuickStartMeb5 = async () => {
    const payload = buildPresetStepPlanPayload('meb5_all');
    const dated = applyScheduleDatesToSubjects(payload.subjects, {
      cadence: 'daily',
      startYMD: toLocalYMD(),
      onlyPending: false,
      onlyUndated: false
    });
    payload.subjects = dated.subjects;
    await rm.createPersonalPlan(payload);
  };

  const handlePushSingleStep = async (topic, dersName) => {
    await rm.pushToWeeklyProgram({
      steps: [{ ...topic, subjectName: dersName }],
      useStepDates: true,
      fallbackStartYMD: rm.todayYMD,
      defaultGoalQuestions: topic.targetQuestions || 20
    });
  };

  const renderPlanModals = () => (
    <>
      <StepPlanCreatorModal
        isOpen={creatorOpen}
        onClose={() => setCreatorOpen(false)}
        onCreatePlan={rm.createPersonalPlan}
      />

      <StepPlanBulkToolsModal
        isOpen={bulkToolsState.open}
        onClose={() => setBulkToolsState((p) => ({ ...p, open: false }))}
        initialTab={bulkToolsState.tab}
        plan={rm.plan}
        dersGroups={rm.dersGroups}
        defaultSubjectName={bulkToolsState.subjectName || rm.selectedDersName}
        defaultUnitId={bulkToolsState.unitId}
        completedTopics={rm.completedTopics}
        onApplyAutoDates={rm.schedulePlanDates}
        onBulkAddSteps={rm.addStepsToActivePlan}
        onPushToWeeklyProgram={rm.pushToWeeklyProgram}
      />

      <Modal
        isOpen={deletePlanConfirm}
        onClose={() => setDeletePlanConfirm(false)}
        title="Adım Planını Sil"
        icon={Trash2}
        iconGradient="from-rose-500 to-red-600"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeletePlanConfirm(false)}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={async () => {
                await rm.deleteMyPlan(rm.assignment?.id, rm.plan?.id);
                setDeletePlanConfirm(false);
              }}
              className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white"
            >
              Evet, Sil
            </button>
          </>
        }
      >
        <p className="text-sm font-semibold text-[var(--color-text)]">
          <strong>{rm.plan?.title}</strong> adlı adım planını silmek istediğinize emin misiniz?
        </p>
      </Modal>
    </>
  );

  if (!rm.plan) {
    return (
      <PageShell maxWidth="max-w-5xl">
        <PageHeader
          title="Adım Planım — Kişisel Çalışma Zinciri"
          subtitle="Koçun veya öğretmenin olmasa bile kendi programını kur, adımları tarihle ve çalışma takvimine aktar"
          icon="🧭"
          iconGradient="from-indigo-500 to-violet-600 shadow-indigo-500/30"
          backLabel="Ana Sayfa"
          onBack={() => navigate('/student-v2')}
        />

        <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 sm:p-10 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500/15 to-violet-500/15 text-indigo-500">
            <Compass size={34} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl font-black text-[var(--color-text)] m-0">
              Henüz Aktif Bir Adım Planın Yok
            </h2>
            <p className="mx-auto max-w-xl text-xs sm:text-sm font-semibold text-[var(--color-text-muted)]">
              İster 1 tıkla hazır 5. sınıf müfredatından başla, ister toplu konu yapıştırarak kendi tarihli çalışma zincirini saniyeler içinde oluştur.
            </p>
          </div>

          <div className="mx-auto grid max-w-2xl grid-cols-1 gap-2.5 text-left sm:grid-cols-3">
            {[
              { n: '1', t: 'Planını Oluştur', d: 'Hazır şablon seç ya da konuları yapıştır' },
              { n: '2', t: 'Kolayca Tarihle', d: 'Her gün veya 2 günde 1 günlere dağıt' },
              { n: '3', t: 'Takip Et & Aktar', d: 'Bitirdiklerini işaretle, takvime aktar' }
            ].map((step) => (
              <div key={step.n} className="flex items-start gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/80 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-black text-white">
                  {step.n}
                </span>
                <div>
                  <div className="text-sm font-black text-[var(--color-text)]">{step.t}</div>
                  <div className="text-xs font-medium text-[var(--color-text-muted)]">{step.d}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreatorOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm sm:text-base font-black text-white shadow-md hover:brightness-110"
            >
              <Plus size={18} /> Kendi Planımı Oluştur / Toplu Ekle
            </button>

            <button
              type="button"
              onClick={handleQuickStartMeb5}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-emerald-500/35 bg-emerald-500/12 px-6 py-3.5 text-sm sm:text-base font-black text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <Sparkles size={18} /> 5. Sınıf MEB TYMM İle Hemen Başla
            </button>

            <button
              type="button"
              onClick={() => navigate('/my-program')}
              className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] px-5 py-3.5 text-sm font-extrabold text-[var(--color-text)] hover:border-indigo-400"
            >
              <Calendar size={17} /> Çalışma Planımı Aç
            </button>
          </div>
        </div>

        {renderPlanModals()}
      </PageShell>
    );
  }

  const { overdueSteps, todaySteps, upcomingSteps, undatedCount } = rm.stepAgendaSummary;

  return (
    <PageShell maxWidth="max-w-7xl">
      <PageHeader
        title={rm.selectedDersName ? `${rm.selectedDersName} — Adım Planım` : rm.plan.title || 'Adım Planım'}
        subtitle={
          rm.selectedDersName
            ? 'Konu adımlarını tamamla, kolayca tarihle veya Çalışma Planına aktar'
            : 'Kendi kurduğun ya da atanan adım planlarını yönet, tarihlere dağıt ve takip et'
        }
        icon="🧭"
        iconGradient="from-indigo-500 to-purple-600 shadow-indigo-500/30"
        backLabel={rm.selectedDersName ? 'Tüm Derslere Dön' : 'Ana Sayfa'}
        onBack={() =>
          rm.selectedDersName ? rm.setSelectedDersName(null) : navigate('/student-v2')
        }
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCreatorOpen(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 whitespace-nowrap px-3.5 py-2 text-sm font-black text-white shadow-sm hover:brightness-110"
            >
              <Plus size={16} /> Yeni Plan
            </button>
            <button
              type="button"
              onClick={() => openBulkTools('schedule', rm.selectedDersName, 'all')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/12 whitespace-nowrap px-3.5 py-2 text-sm font-extrabold text-indigo-600 dark:text-indigo-300"
            >
              <Wand2 size={16} /> Tarihle &amp; Ekle
            </button>
            <button
              type="button"
              onClick={() => openBulkTools('weekly_push', rm.selectedDersName, 'all')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 whitespace-nowrap px-3.5 py-2 text-sm font-extrabold text-emerald-700 dark:text-emerald-300"
            >
              <CalendarPlus size={16} /> Takvime Aktar
            </button>
            {rm.isOwnPlan && (
              <button
                type="button"
                onClick={() => setDeletePlanConfirm(true)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 p-2.5 text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                title="Bu Planı Sil"
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        }
      />

      {!rm.selectedDersName ? (
        <div className="space-y-6">
          {rm.myAssignments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {rm.myAssignments.map((asgn) => {
                const p = (rm.studyPlans || []).find(
                  (sp) => String(sp.id) === String(asgn.planId || asgn.studyPlanId)
                );
                const isSel = String(asgn.id) === String(rm.assignment?.id);
                return (
                  <button
                    key={asgn.id}
                    type="button"
                    onClick={() => rm.setActiveAssignmentId(asgn.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                      isSel
                        ? 'border-indigo-500 bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-sm'
                        : 'border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    🧭 {p?.title || 'Adım Planı'}
                    {(p?.isSelfCreated || p?.raw_data?.isSelfCreated) && (
                      <span className={`ml-1.5 rounded px-1.5 py-0.2 text-[9px] font-black ${isSel ? 'bg-white/20 text-white' : 'bg-emerald-500/15 text-emerald-600'}`}>
                        Kişisel
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <StatCard
              label="Genel İlerleme"
              value={`%${rm.overallPct}`}
              subtext="Adım tamamlama"
              icon={<Target size={16} />}
              tone="indigo"
              progressPct={rm.overallPct}
            />
            <StatCard
              label="Tamamlanan Adım"
              value={`${rm.completedPlanTopics} / ${rm.totalPlanTopics}`}
              subtext={undatedCount > 0 ? `${undatedCount} adım tarihsiz` : 'Tümü tarihlendi'}
              icon={<CheckCircle2 size={16} />}
              tone="emerald"
            />
            <StatCard
              label="Bugün & Geciken"
              value={`${todaySteps.length + overdueSteps.length} Adım`}
              subtext={`${todaySteps.length} bugün • ${overdueSteps.length} geciken`}
              icon={<Clock size={16} />}
              tone={overdueSteps.length > 0 ? 'rose' : 'amber'}
            />
            <StatCard
              label="Kazanılan XP"
              value={`+${rm.completedPlanTopics * 25} XP`}
              subtext={`${rm.dersGroups.length} ders · adım başı +25 XP`}
              icon={<Trophy size={16} />}
              tone="violet"
            />
          </div>

          {/* Bugün / Geciken / Yaklaşan Ajanda Şeridi */}
          {(todaySteps.length > 0 || overdueSteps.length > 0 || upcomingSteps.length > 0 || undatedCount > 0) && (
            <div className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar size={16} className="text-indigo-500" />
                  <h3 className="m-0 text-sm font-black text-[var(--color-text)]">
                    Gündem &amp; Hedef Tarihler
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {undatedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => openBulkTools('schedule', 'all', 'all')}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-amber-500/35 bg-amber-500/12 px-2.5 py-1 text-[11px] font-black text-amber-700 dark:text-amber-300"
                    >
                      <Wand2 size={12} /> {undatedCount} Tarihsiz Adımı Otomatik Tarihle
                    </button>
                  )}
                  {(todaySteps.length > 0 || overdueSteps.length > 0) && (
                    <button
                      type="button"
                      onClick={() =>
                        rm.pushToWeeklyProgram({
                          steps: [...overdueSteps, ...todaySteps],
                          useStepDates: true,
                          fallbackStartYMD: rm.todayYMD
                        })
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-600 px-2.5 py-1 text-[11px] font-black text-white hover:bg-emerald-700"
                    >
                      <CalendarPlus size={12} /> Bugün &amp; Gecikenleri Çalışma Planına Ekle
                    </button>
                  )}
                </div>
              </div>

              {(todaySteps.length > 0 || overdueSteps.length > 0 || upcomingSteps.length > 0) ? (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {[...overdueSteps.slice(0, 3).map((s) => ({ ...s, _kind: 'overdue' })), ...todaySteps.slice(0, 3).map((s) => ({ ...s, _kind: 'today' })), ...upcomingSteps.slice(0, 3).map((s) => ({ ...s, _kind: 'upcoming' }))]
                    .slice(0, 6)
                    .map((st) => (
                      <div
                        key={st.id}
                        className={`flex items-center justify-between gap-2 rounded-2xl border p-2.5 ${
                          st._kind === 'overdue'
                            ? 'border-rose-500/35 bg-rose-500/[0.06]'
                            : st._kind === 'today'
                            ? 'border-emerald-500/35 bg-emerald-500/[0.06]'
                            : 'border-[var(--color-border)] bg-[var(--color-bg)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[10px] font-black">
                            {st._kind === 'overdue' ? (
                              <span className="text-rose-600 dark:text-rose-400 inline-flex items-center gap-0.5"><AlertCircle size={10} /> Geciken · {st.resolvedDueDate}</span>
                            ) : st._kind === 'today' ? (
                              <span className="text-emerald-600 dark:text-emerald-300">📍 Bugün</span>
                            ) : (
                              <span className="text-indigo-500">📅 {st.resolvedDueDate}</span>
                            )}
                            <span className="text-[var(--color-text-muted)]">· {st.dersName}</span>
                          </div>
                          <div className="truncate text-xs font-black text-[var(--color-text)]">{st.name}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => rm.handleMarkCompleted(st.id)}
                          className="shrink-0 cursor-pointer rounded-xl bg-emerald-600 px-2.5 py-1 text-[10px] font-black text-white hover:bg-emerald-700"
                        >
                          Bitirdim
                        </button>
                      </div>
                    ))}
                </div>
              ) : (
                <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
                  Henüz adımlara tarih atanmamış. Sağ üstten <strong>"Tarihle &amp; Toplu Ekle"</strong> ile tek tıkla günlere dağıtabilirsin.
                </p>
              )}
            </div>
          )}

          {rm.dersGroups.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-8 text-center space-y-3">
              <BookOpen size={28} className="mx-auto text-indigo-500" />
              <div className="text-sm font-black text-[var(--color-text)]">Bu planda henüz adım yok</div>
              <button
                type="button"
                onClick={() => openBulkTools('bulk_add', 'Matematik', 'all')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white"
              >
                <Plus size={14} /> Hemen Toplu Konu / Adım Ekle
              </button>
            </div>
          ) : (
            <RoadmapSubjectsGrid
              dersGroups={rm.dersGroups}
              onSelectSubject={rm.selectSubject}
            />
          )}
        </div>
      ) : (
        <RoadmapSubjectDetail
          plan={rm.plan}
          isOwnPlan={rm.isOwnPlan}
          studentId={rm.studentId}
          currentDers={rm.currentDers}
          unitsToDisplay={rm.unitsToDisplay}
          activeUnitFilter={rm.activeUnitFilter}
          setActiveUnitFilter={rm.setActiveUnitFilter}
          activeStatusFilter={rm.activeStatusFilter}
          setActiveStatusFilter={rm.setActiveStatusFilter}
          expandedUnits={rm.expandedUnits}
          toggleUnit={rm.toggleUnit}
          handleToggleAllUnits={rm.handleToggleAllUnits}
          lookupTopicResult={rm.lookupTopicResult}
          onMarkCompleted={rm.handleMarkCompleted}
          onUnmarkCompleted={rm.handleUnmarkCompleted}
          onOpenManualTestModal={rm.setManualTestModalData}
          onOpenBulkTools={openBulkTools}
          onSetSingleStepDate={rm.setSingleStepDate}
          onDeleteSingleStep={rm.deleteSingleStep}
          onPushSingleStep={handlePushSingleStep}
        />
      )}

      <ManualTestModal
        isOpen={rm.manualTestModalData.isOpen}
        initialData={rm.manualTestModalData.data}
        onClose={() =>
          rm.setManualTestModalData({ isOpen: false, data: null, topicId: null })
        }
        onSaved={() => {
          if (rm.manualTestModalData.topicId) {
            rm.handleMarkCompleted(rm.manualTestModalData.topicId);
          }
        }}
      />

      {renderPlanModals()}
    </PageShell>
  );
}