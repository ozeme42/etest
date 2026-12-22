import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, CalendarPlus, CheckCircle2, Layers, Plus, Wand2 } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import {
  CADENCE_OPTIONS,
  SUBJECT_SUGGESTIONS,
  addDaysYMD,
  generateCadenceDates,
  parseQuickStepsInput,
  toLocalYMD
} from '../domain/stepPlanBuilder';

export default function StepPlanBulkToolsModal({
  isOpen,
  onClose,
  initialTab = 'schedule',
  plan,
  dersGroups = [],
  defaultSubjectName,
  defaultUnitId,
  completedTopics = new Set(),
  onApplyAutoDates,
  onBulkAddSteps,
  onPushToWeeklyProgram
}) {
  const [tab, setTab] = useState(initialTab);

  // Schedule tab state
  const [schedScopeSubject, setSchedScopeSubject] = useState('all');
  const [schedScopeUnitId, setSchedScopeUnitId] = useState('all');
  const [schedCadence, setSchedCadence] = useState('daily');
  const [schedStartYMD, setSchedStartYMD] = useState(() => toLocalYMD());
  const [schedEndYMD, setSchedEndYMD] = useState(() => addDaysYMD(toLocalYMD(), 21));
  const [schedOnlyUndated, setSchedOnlyUndated] = useState(false);
  const [schedOnlyPending, setSchedOnlyPending] = useState(true);

  // Bulk add tab state
  const [addSubject, setAddSubject] = useState(defaultSubjectName || 'Matematik');
  const [addUnitName, setAddUnitName] = useState('1. Ünite');
  const [addDefaultQ, setAddDefaultQ] = useState(20);
  const [addText, setAddText] = useState('');
  const [addAutoDate, setAddAutoDate] = useState(true);
  const [addStartYMD, setAddStartYMD] = useState(() => toLocalYMD());
  const [addCadence, setAddCadence] = useState('daily');

  // Weekly program push state
  const [pushScope, setPushScope] = useState('dated_or_pending'); // 'dated_only' | 'next_7_days' | 'dated_or_pending' | 'selected_subject'
  const [pushSubject, setPushSubject] = useState(defaultSubjectName || 'all');
  const [pushUseStepDates, setPushUseStepDates] = useState(true);
  const [pushStartYMD, setPushStartYMD] = useState(() => toLocalYMD());
  const [pushCadence, setPushCadence] = useState('daily');
  const [pushDefaultQ, setPushDefaultQ] = useState(20);

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab || 'schedule');
    if (defaultSubjectName) {
      setAddSubject(defaultSubjectName);
      setSchedScopeSubject(defaultSubjectName);
      setPushSubject(defaultSubjectName);
    } else {
      setSchedScopeSubject('all');
      setPushSubject('all');
    }
    setSchedScopeUnitId(defaultUnitId || 'all');
  }, [isOpen, initialTab, defaultSubjectName, defaultUnitId]);

  const unitOptionsForSched = useMemo(() => {
    return (plan?.subjects || []).filter(
      (u) => schedScopeSubject === 'all' || String(u.subject || '').toLowerCase() === schedScopeSubject.toLowerCase()
    );
  }, [plan?.subjects, schedScopeSubject]);

  const schedulePreviewCount = useMemo(() => {
    let count = 0;
    (plan?.subjects || []).forEach((u) => {
      if (schedScopeUnitId !== 'all' && String(u.id) !== String(schedScopeUnitId)) return;
      if (schedScopeSubject !== 'all' && String(u.subject || '').toLowerCase() !== schedScopeSubject.toLowerCase()) return;
      (u.topics || []).forEach((tp) => {
        if (schedOnlyPending && completedTopics.has(tp.id)) return;
        if (schedOnlyUndated && tp.dueDate) return;
        count += 1;
      });
    });
    const dates = generateCadenceDates({
      startYMD: schedStartYMD,
      endYMD: schedEndYMD,
      count,
      cadence: schedCadence
    });
    return { count, lastYMD: dates[dates.length - 1] || schedStartYMD };
  }, [plan?.subjects, schedScopeUnitId, schedScopeSubject, schedOnlyPending, schedOnlyUndated, completedTopics, schedStartYMD, schedEndYMD, schedCadence]);

  const parsedBulkAddUnits = useMemo(
    () =>
      parseQuickStepsInput(addText, {
        defaultSubject: addSubject,
        defaultUnitName: addUnitName,
        defaultGoalQuestions: addDefaultQ
      }),
    [addText, addSubject, addUnitName, addDefaultQ]
  );

  const bulkAddTopicCount = useMemo(
    () => parsedBulkAddUnits.reduce((a, u) => a + (u.topics?.length || 0), 0),
    [parsedBulkAddUnits]
  );

  const stepsForWeeklyPush = useMemo(() => {
    const today = toLocalYMD();
    const plus7 = addDaysYMD(today, 7);
    const list = [];
    (dersGroups || []).forEach((g) => {
      if (pushScope === 'selected_subject' && pushSubject !== 'all' && g.dersName !== pushSubject) return;
      (g.topics || []).forEach((t) => {
        if (t.isCompleted) return;
        const d = t.dueDate || t.unitDueDate || '';
        if (pushScope === 'dated_only' && !d) return;
        if (pushScope === 'next_7_days' && (!d || d > plus7)) return;
        list.push({ ...t, dueDate: d, subjectName: g.dersName });
      });
    });
    return list;
  }, [dersGroups, pushScope, pushSubject]);

  const handleAction = async () => {
    setBusy(true);
    try {
      if (tab === 'schedule') {
        await onApplyAutoDates?.({
          cadence: schedCadence,
          startYMD: schedStartYMD,
          endYMD: schedEndYMD,
          scopeUnitId: schedScopeUnitId,
          scopeSubjectName: schedScopeSubject,
          onlyUndated: schedOnlyUndated,
          onlyPending: schedOnlyPending
        });
        onClose?.();
      } else if (tab === 'bulk_add') {
        await onBulkAddSteps?.({
          units: parsedBulkAddUnits,
          autoDate: addAutoDate,
          startYMD: addStartYMD,
          cadence: addCadence
        });
        setAddText('');
        onClose?.();
      } else if (tab === 'weekly_push') {
        await onPushToWeeklyProgram?.({
          steps: stepsForWeeklyPush,
          useStepDates: pushUseStepDates,
          fallbackStartYMD: pushStartYMD,
          cadence: pushCadence,
          defaultGoalQuestions: pushDefaultQ
        });
        onClose?.();
      }
    } finally {
      setBusy(false);
    }
  };

  const subjectNamesInPlan = useMemo(() => {
    const set = new Set(SUBJECT_SUGGESTIONS);
    (dersGroups || []).forEach((g) => set.add(g.dersName));
    return Array.from(set);
  }, [dersGroups]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Kolay Tarihleme, Toplu Ekleme & Çalışma Planı"
      subtitle={plan?.title || 'Konu Planı Araçları'}
      icon={Wand2}
      iconGradient="from-indigo-500 to-cyan-600"
      maxWidth="max-w-2xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
          >
            Kapat
          </button>
          <button
            type="button"
            disabled={
              busy ||
              (tab === 'schedule' && schedulePreviewCount.count === 0) ||
              (tab === 'bulk_add' && bulkAddTopicCount === 0) ||
              (tab === 'weekly_push' && stepsForWeeklyPush.length === 0)
            }
            onClick={handleAction}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-cyan-600 px-5 py-2 text-xs font-black text-white shadow-sm disabled:opacity-50"
          >
            {tab === 'schedule' && (
              <>
                <Calendar size={14} /> {schedulePreviewCount.count} Adıma Tarih Dağıt
              </>
            )}
            {tab === 'bulk_add' && (
              <>
                <Plus size={14} /> {bulkAddTopicCount} Yeni Adımı Ekle
              </>
            )}
            {tab === 'weekly_push' && (
              <>
                <CalendarPlus size={14} /> {stepsForWeeklyPush.length} Adımı Çalışma Planıma Aktar
              </>
            )}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
          {[
            { id: 'schedule', label: '📅 Kolay Tarihleme' },
            { id: 'bulk_add', label: '⚡ Toplu Konu Ekle' },
            { id: 'weekly_push', label: '📆 Plana Aktar' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`cursor-pointer rounded-xl px-2 py-2 text-xs font-black transition ${
                tab === t.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* TAB 1: KOLAY TARİHLEME */}
        {tab === 'schedule' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Hangi Ders?</label>
                <select
                  value={schedScopeSubject}
                  onChange={(e) => {
                    setSchedScopeSubject(e.target.value);
                    setSchedScopeUnitId('all');
                  }}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                >
                  <option value="all">Planındaki Tüm Dersler</option>
                  {(dersGroups || []).map((g) => (
                    <option key={g.dersName} value={g.dersName}>{g.dersName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Hangi Ünite?</label>
                <select
                  value={schedScopeUnitId}
                  onChange={(e) => setSchedScopeUnitId(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                >
                  <option value="all">Tüm Üniteler ({unitOptionsForSched.length})</option>
                  {unitOptionsForSched.map((u) => (
                    <option key={u.id} value={u.id}>{u.name} ({u.topics?.length || 0})</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Başlangıç Tarihi</label>
                <input
                  type="date"
                  value={schedStartYMD}
                  onChange={(e) => setSchedStartYMD(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Tempo</label>
                <select
                  value={schedCadence}
                  onChange={(e) => setSchedCadence(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                >
                  {CADENCE_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
              {schedCadence === 'spread_range' && (
                <div>
                  <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Bitiş Tarihi</label>
                  <input
                    type="date"
                    value={schedEndYMD}
                    onChange={(e) => setSchedEndYMD(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-4 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--color-text)]">
                <input
                  type="checkbox"
                  checked={schedOnlyPending}
                  onChange={(e) => setSchedOnlyPending(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Sadece henüz bitmeyen adımları tarihle
              </label>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[var(--color-text)]">
                <input
                  type="checkbox"
                  checked={schedOnlyUndated}
                  onChange={(e) => setSchedOnlyUndated(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Sadece tarihi boş olanlara ata (mevcutları koru)
              </label>
            </div>

            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {schedulePreviewCount.count > 0
                ? `✓ ${schedulePreviewCount.count} adım ${schedStartYMD} → ${schedulePreviewCount.lastYMD} tarihleri arasına otomatik dağıtılacak.`
                : 'Seçili filtreye uygun tarihlenebilecek adım bulunamadı.'}
            </div>
          </div>
        )}

        {/* TAB 2: TOPLU KONU / ADIM EKLE */}
        {tab === 'bulk_add' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Varsayılan Ders</label>
                <select
                  value={addSubject}
                  onChange={(e) => setAddSubject(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                >
                  {subjectNamesInPlan.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Varsayılan Ünite</label>
                <input
                  type="text"
                  value={addUnitName}
                  onChange={(e) => setAddUnitName(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Varsayılan Soru</label>
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={addDefaultQ}
                  onChange={(e) => setAddDefaultQ(Math.max(1, Number(e.target.value) || 20))}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                />
              </div>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-[11px] font-black text-[var(--color-text-muted)]">
                  Adımları Alt Alta Yazın (# Ders, ## Ünite, - Konu | 25 soru destekli)
                </label>
                <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 px-2 py-0.5 text-[10px] font-black text-indigo-600 dark:text-indigo-300">
                  <Layers size={11} /> {parsedBulkAddUnits.length} Ünite · {bulkAddTopicCount} Adım
                </span>
              </div>
              <textarea
                rows={5}
                value={addText}
                onChange={(e) => setAddText(e.target.value)}
                placeholder={'## 2. Ünite: Kesirler\n- Birim Kesirler | 20 soru\n- Denk Kesirler ve Sıralama | 25 soru\n- Ondalık Gösterim'}
                className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 font-mono text-xs text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-[var(--color-text)]">
                <input
                  type="checkbox"
                  checked={addAutoDate}
                  onChange={(e) => setAddAutoDate(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Eklenen adımları otomatik tarihle
              </label>
              {addAutoDate && (
                <>
                  <input
                    type="date"
                    value={addStartYMD}
                    onChange={(e) => setAddStartYMD(e.target.value)}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs font-bold text-[var(--color-text)]"
                  />
                  <select
                    value={addCadence}
                    onChange={(e) => setAddCadence(e.target.value)}
                    className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-1 text-xs font-bold text-[var(--color-text)]"
                  >
                    {CADENCE_OPTIONS.filter((c) => c.id !== 'spread_range').map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ÇALIŞMA PLANIMA AKTAR */}
        {tab === 'weekly_push' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Hangi Adımlar Aktarılsın?</label>
                <select
                  value={pushScope}
                  onChange={(e) => setPushScope(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                >
                  <option value="dated_or_pending">Tamamlanmamış Tüm Adımlar</option>
                  <option value="dated_only">Sadece Tarih Atanmış Adımlar</option>
                  <option value="next_7_days">Bugün + Önümüzdeki 7 Günlük Adımlar</option>
                  <option value="selected_subject">Tek Bir Dersin Adımları</option>
                </select>
              </div>
              {pushScope === 'selected_subject' ? (
                <div>
                  <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Ders Seçin</label>
                  <select
                    value={pushSubject}
                    onChange={(e) => setPushSubject(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                  >
                    <option value="all">Tüm Dersler</option>
                    {(dersGroups || []).map((g) => (
                      <option key={g.dersName} value={g.dersName}>{g.dersName}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Varsayılan Hedef Soru</label>
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={pushDefaultQ}
                    onChange={(e) => setPushDefaultQ(Math.max(1, Number(e.target.value) || 20))}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)]"
                  />
                </div>
              )}
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 space-y-2.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-[var(--color-text)]">
                <input
                  type="checkbox"
                  checked={pushUseStepDates}
                  onChange={(e) => setPushUseStepDates(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Adımlardaki kayıtlı tarihleri koru (tarihsizleri aşağıdaki tarihten dağıt)
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Başlangıç Tarihi</label>
                  <input
                    type="date"
                    value={pushStartYMD}
                    onChange={(e) => setPushStartYMD(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Dağıtım Temposu</label>
                  <select
                    value={pushCadence}
                    onChange={(e) => setPushCadence(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)]"
                  >
                    {CADENCE_OPTIONS.filter((c) => c.id !== 'spread_range').map((c) => (
                      <option key={c.id} value={c.id}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2.5 text-xs font-bold text-cyan-700 dark:text-cyan-200">
              <CheckCircle2 size={15} className="shrink-0" />
              <span>
                <strong>{stepsForWeeklyPush.length}</strong> adım görev olarak doğrudan <strong>Çalışma Planım (/my-program)</strong> takvimine eklenecek (aynı gün için mükerrer kayıt oluşturulmaz).
              </span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}