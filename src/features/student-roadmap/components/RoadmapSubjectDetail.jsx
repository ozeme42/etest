import React from 'react';
import {
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  Lock,
  PlayCircle,
  RotateCcw,
  Zap,
  Calendar,
  CalendarPlus,
  Plus,
  Trash2
} from 'lucide-react';
import { isPast, parseISO } from 'date-fns';
import { EmptyState } from '../../../components/v2';
import { addDaysYMD, toLocalYMD } from '../domain/stepPlanBuilder';

export default function RoadmapSubjectDetail({
  plan,
  isOwnPlan = false,
  studentId,
  currentDers,
  unitsToDisplay = [],
  activeUnitFilter,
  setActiveUnitFilter,
  activeStatusFilter,
  setActiveStatusFilter,
  expandedUnits,
  toggleUnit,
  handleToggleAllUnits,
  lookupTopicResult,
  onMarkCompleted,
  onUnmarkCompleted,
  onOpenManualTestModal,
  onOpenBulkTools,
  onSetSingleStepDate,
  onDeleteSingleStep,
  onPushSingleStep
}) {
  const [dateEditingTopicId, setDateEditingTopicId] = React.useState(null);
  const todayYMD = toLocalYMD();
  if (!currentDers) return null;
  const anyExpanded = (currentDers.units || []).some((u) => Boolean(expandedUnits[u.id]));

  return (
    <div className="space-y-5">
      {/* Seçili Ders İlerleme ve Filtre Kartı */}
      <div
        className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/85 p-5 sm:p-6 shadow-sm space-y-4"
        style={{ borderTop: `5px solid ${currentDers.theme.color}` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-14 h-14 rounded-2xl border-2 flex items-center justify-center text-3xl shrink-0"
              style={{
                background: currentDers.theme.bg,
                borderColor: currentDers.theme.border,
              }}
            >
              {currentDers.theme.icon}
            </div>
            <div>
              <span
                className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase tracking-wider border mb-1"
                style={{
                  background: currentDers.theme.bg,
                  color: currentDers.theme.color,
                  borderColor: currentDers.theme.border,
                }}
              >
                Ders Yol Haritası
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white m-0">
                {currentDers.dersName}
              </h2>
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 m-0">
                {currentDers.totalUnits} Ünite · {currentDers.totalTopics} Konu Adımı
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-slate-100/80 dark:bg-white/5 border border-slate-200 dark:border-white/10">
            <div className="text-right">
              <div
                className="text-xl font-black leading-none"
                style={{ color: currentDers.theme.color }}
              >
                %{currentDers.progress}
              </div>
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-1">
                {currentDers.completedTopicsCount} / {currentDers.totalTopics} Tamamlandı
              </div>
            </div>
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: currentDers.theme.bg, color: currentDers.theme.color }}
            >
              <Award size={20} />
            </div>
          </div>
        </div>

        {onOpenBulkTools && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenBulkTools('bulk_add', currentDers.dersName, 'all')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-black text-white shadow-xs hover:bg-indigo-700"
            >
              <Plus size={13} /> Bu Derse Toplu Adım Ekle
            </button>
            <button
              type="button"
              onClick={() => onOpenBulkTools('schedule', currentDers.dersName, 'all')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/12 px-3 py-1.5 text-xs font-extrabold text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300"
            >
              <Calendar size={13} /> Dersi Tarihle
            </button>
            <button
              type="button"
              onClick={() => onOpenBulkTools('weekly_push', currentDers.dersName, 'all')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-extrabold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <CalendarPlus size={13} /> Çalışma Planıma Aktar
            </button>
          </div>
        )}

        <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${currentDers.progress}%`,
              background:
                currentDers.progress === 100
                  ? 'linear-gradient(90deg, #10b981, #059669)'
                  : `linear-gradient(90deg, ${currentDers.theme.color}, #ec4899)`,
            }}
          />
        </div>

        {/* Ünite & Durum Filtreleri */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-slate-100 dark:border-white/10">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveUnitFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                activeUnitFilter === 'all'
                  ? 'shadow-sm'
                  : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
              }`}
              style={
                activeUnitFilter === 'all'
                  ? {
                      borderColor: currentDers.theme.color,
                      background: currentDers.theme.bg,
                      color: currentDers.theme.color,
                    }
                  : undefined
              }
            >
              Tüm Üniteler ({currentDers.totalTopics})
            </button>

            {currentDers.units.map((u, idx) => {
              const active = String(activeUnitFilter) === String(u.id);
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => setActiveUnitFilter(u.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition ${
                    active ? '' : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                  style={
                    active
                      ? {
                          borderColor: currentDers.theme.color,
                          background: currentDers.theme.bg,
                          color: currentDers.theme.color,
                        }
                      : undefined
                  }
                >
                  {idx + 1}. Ünite ({u.topics?.length || 0})
                </button>
              );
            })}

            {activeUnitFilter === 'all' && (currentDers.units || []).length > 1 && (
              <button
                type="button"
                onClick={() => handleToggleAllUnits(!anyExpanded)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                {anyExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                <span>{anyExpanded ? 'Tümünü Kapat' : 'Tümünü Aç'}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5">
            {[
              { id: 'all', label: 'Tümü' },
              { id: 'pending', label: 'Devam Eden' },
              { id: 'completed', label: 'Tamamlanan' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setActiveStatusFilter(st.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                  activeStatusFilter === st.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Ünite Akordeonları & Zincir Kartları */}
      {unitsToDisplay.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="Seçilen filtrede konu bulunamadı"
          description="Filtreleri sıfırlayarak tüm müfredat zincirini görüntüleyebilirsiniz."
        />
      ) : (
        <div className="space-y-4">
          {unitsToDisplay.map((unitGroup) => {
            const isUnitOpen =
              activeUnitFilter !== 'all' ? true : Boolean(expandedUnits[unitGroup.id]);

            return (
              <div key={unitGroup.id} className="space-y-3">
                <div
                  onClick={() => toggleUnit(unitGroup.id)}
                  className="rounded-2xl border p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5 cursor-pointer select-none transition bg-white/90 dark:bg-slate-900/80"
                  style={{
                    borderColor: isUnitOpen ? currentDers.theme.color : undefined,
                    background: isUnitOpen ? currentDers.theme.bg : undefined,
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="px-2.5 py-1 rounded-lg text-[11px] font-black border"
                      style={{
                        background: currentDers.theme.bg,
                        color: currentDers.theme.color,
                        borderColor: currentDers.theme.border,
                      }}
                    >
                      {unitGroup.unitIdx}. ÜNİTE
                    </span>
                    <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white m-0">
                      {unitGroup.name}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-extrabold text-slate-500 dark:text-slate-400">
                    {onOpenBulkTools && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenBulkTools('schedule', currentDers.dersName, unitGroup.id);
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-[11px] font-black text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300"
                      >
                        <Calendar size={12} /> Üniteyi Tarihle
                      </button>
                    )}
                    <span>
                      {unitGroup.completedCount} / {unitGroup.totalCount} Tamamlandı (%
                      {unitGroup.unitPct})
                    </span>
                    {unitGroup.dueDate && (
                      <span className="text-sky-600 dark:text-sky-400">
                        📅 Hedef: {unitGroup.dueDate}
                      </span>
                    )}
                    <span className="w-7 h-7 rounded-full border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 flex items-center justify-center">
                      {isUnitOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </span>
                  </div>
                </div>

                {isUnitOpen && (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {unitGroup.topics.map((topic) => {
                      const testResult = lookupTopicResult(topic, currentDers.dersName);
                      const score = testResult?.score;
                      let isOverdue = false;
                      try {
                        isOverdue =
                          Boolean(topic.dueDate) &&
                          isPast(parseISO(topic.dueDate)) &&
                          !topic.isCompleted;
                      } catch {
                        // Invalid date
                      }

                      return (
                        <div
                          key={topic.id || topic.stepIdx}
                          className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                            topic.isCompleted
                              ? 'border-emerald-500/35 bg-emerald-500/[0.04]'
                              : topic.isCurrent
                              ? 'border-indigo-400 bg-indigo-500/[0.06] ring-2 ring-indigo-500/20 shadow-md'
                              : 'border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/85'
                          } ${topic.isLocked ? 'opacity-70' : ''}`}
                          style={{
                            borderTopWidth: '4px',
                            borderTopColor: topic.isCompleted
                              ? '#10b981'
                              : topic.isCurrent
                              ? '#6366f1'
                              : currentDers.theme.color,
                          }}
                        >
                          <div className="flex items-center justify-between gap-1.5 flex-wrap">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {onPushSingleStep && !topic.isCompleted && (
                                <button
                                  type="button"
                                  onClick={() => onPushSingleStep(topic, currentDers.dersName)}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-2 py-1.5 text-[11px] font-extrabold text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300"
                                  title="Bu adımı Çalışma Planım (/my-program) takvimine ekle"
                                >
                                  <CalendarPlus size={12} /> Plana Ekle
                                </button>
                              )}
                              {isOwnPlan && onDeleteSingleStep && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteSingleStep(topic.id)}
                                  className="inline-flex cursor-pointer items-center rounded-xl border border-rose-500/25 bg-rose-500/10 p-1.5 text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                                  title="Adımı Sil"
                                >
                                  <Trash2 size={12} />
                                </button>
                              )}
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 ${
                                  topic.isCompleted
                                    ? 'bg-emerald-500 text-white'
                                    : topic.isCurrent
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                                }`}
                              >
                                {topic.isCompleted ? (
                                  <Check size={12} strokeWidth={3} />
                                ) : topic.isCurrent ? (
                                  <Zap size={11} fill="white" />
                                ) : topic.isLocked ? (
                                  <Lock size={11} />
                                ) : (
                                  topic.stepIdx
                                )}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-[11px] font-black text-slate-700 dark:text-slate-200">
                                ADIM {topic.stepIdx}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10px] font-black">
                                +25 XP
                              </span>
                            </div>

                            {testResult && score !== null && score !== undefined ? (
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-black border ${
                                  score >= 80
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                    : score >= 60
                                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30'
                                    : 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30'
                                }`}
                              >
                                {score >= 80 ? '🏆' : score >= 60 ? '📈' : '⚠️'} %{score} •{' '}
                                {score >= 80 ? 'Güçlü' : score >= 60 ? 'Gelişiyor' : 'Tekrar'}
                              </span>
                            ) : topic.isCompleted ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[11px] font-black">
                                Tamamlandı
                              </span>
                            ) : topic.isCurrent ? (
                              <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-black shadow-sm">
                                ŞİMDİKİ HEDEF
                              </span>
                            ) : topic.isLocked ? (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-400 text-[10px] font-bold">
                                Kilitli
                              </span>
                            ) : null}
                          </div>

                          <h4
                            className={`text-sm font-black leading-snug m-0 ${
                              topic.isCompleted
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-white'
                            }`}
                          >
                            {topic.name}
                          </h4>

                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                            <span>📝 {testResult?.totalQuestions || 20} Soru</span>
                            {testResult &&
                              (testResult.correctCount > 0 || testResult.wrongCount > 0) && (
                                <>
                                  <span>•</span>
                                  <span className="text-emerald-600 dark:text-emerald-400 font-extrabold">
                                    ✅ {testResult.correctCount} D
                                  </span>
                                  <span className="text-rose-600 dark:text-rose-400 font-extrabold">
                                    ❌ {testResult.wrongCount} Y
                                  </span>
                                </>
                              )}
                            <span>•</span>
                            <button
                              type="button"
                              onClick={() =>
                                setDateEditingTopicId((prev) => (prev === topic.id ? null : topic.id))
                              }
                              className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold transition ${
                                isOverdue
                                  ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 font-black'
                                  : topic.dueDate === todayYMD
                                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-black'
                                  : 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-indigo-500/15 hover:text-indigo-600'
                              }`}
                              title="Tarihi hızlıca değiştir"
                            >
                              📅 {topic.dueDate || topic.unitDueDate || 'Tarih Ekle'}
                            </button>
                          </div>

                          {dateEditingTopicId === topic.id && onSetSingleStepDate && (
                            <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.06] p-2 space-y-1.5">
                              <div className="flex flex-wrap gap-1">
                                {[
                                  { label: 'Bugün', val: todayYMD },
                                  { label: 'Yarın', val: addDaysYMD(todayYMD, 1) },
                                  { label: '+3 Gün', val: addDaysYMD(todayYMD, 3) },
                                  { label: '+7 Gün', val: addDaysYMD(todayYMD, 7) }
                                ].map((preset) => (
                                  <button
                                    key={preset.label}
                                    type="button"
                                    onClick={async () => {
                                      await onSetSingleStepDate(topic.id, preset.val);
                                      setDateEditingTopicId(null);
                                    }}
                                    className="cursor-pointer rounded-lg border border-indigo-500/30 bg-white dark:bg-slate-900 px-2 py-0.5 text-[10px] font-black text-indigo-600 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white"
                                  >
                                    {preset.label}
                                  </button>
                                ))}
                                {topic.dueDate && (
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await onSetSingleStepDate(topic.id, '');
                                      setDateEditingTopicId(null);
                                    }}
                                    className="cursor-pointer rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[10px] font-black text-rose-600"
                                  >
                                    Temizle
                                  </button>
                                )}
                              </div>
                              <input
                                type="date"
                                value={topic.dueDate || ''}
                                onChange={async (e) => {
                                  await onSetSingleStepDate(topic.id, e.target.value);
                                  setDateEditingTopicId(null);
                                }}
                                className="w-full rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-900 px-2 py-1 text-[11px] font-bold text-slate-800 dark:text-white"
                              />
                            </div>
                          )}

                          <div className="pt-2.5 border-t border-slate-100 dark:border-white/10 flex flex-wrap items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                onOpenManualTestModal({
                                  isOpen: true,
                                  data: {
                                    studentId,
                                    bookTitle: plan.title,
                                    subject: currentDers.dersName,
                                    unitTopic: `${topic.unitName} - ${topic.name}`,
                                    testName: `${topic.name} Testi`,
                                    totalQuestions: testResult?.totalQuestions || 20,
                                  },
                                  topicId: topic.id,
                                })
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer transition ${
                                topic.isCompleted
                                  ? 'border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-200'
                                  : 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              }`}
                            >
                              <Edit3 size={12} />
                              <span>{topic.isCompleted ? 'D/Y Düzenle' : '⚡ Sonuç Gir'}</span>
                            </button>

                            <div className="flex items-center gap-1.5">
                              {(topic.resourceUrl || topic.unitResourceUrl) && (
                                <a
                                  href={topic.resourceUrl || topic.unitResourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-slate-700 dark:text-slate-200 text-xs font-bold no-underline"
                                >
                                  <PlayCircle size={12} /> Kaynak
                                </a>
                              )}

                              {topic.isCompleted ? (
                                <button
                                  type="button"
                                  onClick={() => onUnmarkCompleted(topic.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/15 text-slate-500 dark:text-slate-400 text-xs font-bold cursor-pointer"
                                >
                                  <RotateCcw size={11} /> Geri Al
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onMarkCompleted(topic.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-black shadow-sm cursor-pointer hover:brightness-105"
                                >
                                  <CheckCircle2 size={13} /> Bitirdim
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
