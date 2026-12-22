import React, { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Plus, Sparkles, Wand2 } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import {
  CADENCE_OPTIONS,
  STEP_PLAN_PRESETS,
  SUBJECT_SUGGESTIONS,
  addDaysYMD,
  applyScheduleDatesToSubjects,
  buildPresetStepPlanPayload,
  parseQuickStepsInput,
  toLocalYMD
} from '../domain/stepPlanBuilder';

export default function StepPlanCreatorModal({ isOpen, onClose, onCreatePlan }) {
  const [tab, setTab] = useState('presets'); // 'presets' | 'bulk' | 'single'
  const [selectedPreset, setSelectedPreset] = useState('meb5_all');
  const [title, setTitle] = useState('');
  const [singleSubject, setSingleSubject] = useState('Matematik');
  const [singleUnitName, setSingleUnitName] = useState('1. Ünite');
  const [defaultQuestions, setDefaultQuestions] = useState(20);
  const [bulkText, setBulkText] = useState('');

  const [autoDate, setAutoDate] = useState(true);
  const [startYMD, setStartYMD] = useState(() => toLocalYMD());
  const [endYMD, setEndYMD] = useState(() => addDaysYMD(toLocalYMD(), 30));
  const [cadence, setCadence] = useState('daily');
  const [creating, setCreating] = useState(false);

  const parsedPreview = useMemo(() => {
    if (tab === 'presets') {
      const payload = buildPresetStepPlanPayload(selectedPreset);
      const count = (payload.subjects || []).reduce((a, u) => a + (u.topics?.length || 0), 0);
      return { units: payload.subjects, topicCount: count, subjectCount: payload.definedSubjects.length };
    }
    const units = parseQuickStepsInput(bulkText, {
      defaultSubject: tab === 'single' ? singleSubject : 'Matematik',
      defaultUnitName: tab === 'single' ? singleUnitName : '1. Ünite',
      defaultGoalQuestions: defaultQuestions
    });
    const topicCount = units.reduce((a, u) => a + (u.topics?.length || 0), 0);
    const subjCount = new Set(units.map((u) => u.subject)).size;
    return { units, topicCount, subjectCount: subjCount };
  }, [tab, selectedPreset, bulkText, singleSubject, singleUnitName, defaultQuestions]);

  const handleSubmit = async () => {
    setCreating(true);
    try {
      let basePayload;
      if (tab === 'presets') {
        basePayload = buildPresetStepPlanPayload(selectedPreset);
        if (title.trim()) basePayload.title = title.trim();
      } else {
        const units = parsedPreview.units;
        const definedSubjects = Array.from(new Set(units.map((u) => u.subject)));
        basePayload = {
          title:
            title.trim() ||
            (tab === 'single'
              ? `${singleSubject} · Kişisel Konu Planım`
              : `${definedSubjects[0] || 'Kişisel'} Çalışma Planım`),
          description: 'Kendi oluşturduğum adım adım çalışma ve takip planı.',
          category: 'Kişisel Plan',
          definedSubjects: definedSubjects.length > 0 ? definedSubjects : [singleSubject],
          subjects: units
        };
      }

      if (autoDate && (basePayload.subjects || []).length > 0) {
        const dated = applyScheduleDatesToSubjects(basePayload.subjects, {
          cadence,
          startYMD,
          endYMD,
          onlyPending: false,
          onlyUndated: false
        });
        basePayload.subjects = dated.subjects;
      }

      await onCreatePlan?.(basePayload);
      setTitle('');
      setBulkText('');
      onClose?.();
    } finally {
      setCreating(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Kendi Konu Planını Oluştur"
      subtitle="Koç veya öğretmen olmadan kendi kendine hazır şablondan ya da toplu konu yapıştırarak program kur."
      icon={Sparkles}
      iconGradient="from-indigo-500 to-violet-600"
      maxWidth="max-w-3xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
          >
            İptal
          </button>
          <button
            type="button"
            disabled={creating || (tab !== 'presets' && parsedPreview.topicCount === 0 && !title.trim())}
            onClick={handleSubmit}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-xs font-black text-white shadow-sm disabled:opacity-50"
          >
            <Plus size={14} />
            {creating
              ? 'Oluşturuluyor...'
              : `Planı Oluştur (${parsedPreview.topicCount} Adım)`}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
          {[
            { id: 'presets', label: '✨ Hazır Şablonlar' },
            { id: 'single', label: '⚡ Tek Ders Hızlı Kur' },
            { id: 'bulk', label: '📋 Toplu Metin Yapıştır' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`cursor-pointer rounded-xl px-2.5 py-2 text-xs font-black transition ${
                tab === t.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-black uppercase text-[var(--color-text-muted)]">
            Plan Başlığı {tab === 'presets' ? '(İsteğe Bağlı Özelleştir)' : ''}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              tab === 'presets'
                ? 'Boş bırakırsanız şablonun kendi adı kullanılır...'
                : 'Örn: Ara Tatil Matematik Tekrar Planım'
            }
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
          />
        </div>

        {tab === 'presets' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {STEP_PLAN_PRESETS.map((p) => {
              const active = selectedPreset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPreset(p.id)}
                  className={`flex cursor-pointer flex-col justify-between gap-1.5 rounded-2xl border p-3.5 text-left transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/20'
                      : 'border-[var(--color-border)] bg-[var(--color-bg)] hover:border-indigo-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-[var(--color-text)]">{p.title}</span>
                    <span className="rounded-lg bg-indigo-500/15 px-2 py-0.5 text-[10px] font-black text-indigo-600 dark:text-indigo-300">
                      {p.badge}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-[var(--color-text-muted)]">{p.desc}</p>
                </button>
              );
            })}
          </div>
        )}

        {tab === 'single' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-black text-[var(--color-text-muted)]">Ders Seçin</label>
              <select
                value={singleSubject}
                onChange={(e) => setSingleSubject(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              >
                {SUBJECT_SUGGESTIONS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-black text-[var(--color-text-muted)]">Ünite / Bölüm</label>
              <input
                type="text"
                value={singleUnitName}
                onChange={(e) => setSingleUnitName(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-black text-[var(--color-text-muted)]">Adım Başı Soru Hedefi</label>
              <input
                type="number"
                min={5}
                max={200}
                value={defaultQuestions}
                onChange={(e) => setDefaultQuestions(Math.max(1, Number(e.target.value) || 20))}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        )}

        {(tab === 'single' || tab === 'bulk') && (
          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <label className="text-[11px] font-black text-[var(--color-text-muted)]">
                {tab === 'single'
                  ? 'Konu Adımlarını Alt Alta Yazın (Her satır otomatik 1 adım olur)'
                  : 'Çoklu Ders / Ünite / Konu Yapıştır (# Ders, ## Ünite, - Konu | 25 soru)'}
              </label>
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-300">
                <CheckCircle2 size={11} /> {parsedPreview.subjectCount} Ders · {parsedPreview.units.length} Ünite · {parsedPreview.topicCount} Adım
              </span>
            </div>
            <textarea
              rows={6}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={
                tab === 'single'
                  ? 'Çok Basamaklı Doğal Sayılar | 20 soru\nDoğal Sayılarla İşlemler | 25 soru\nKesirler ve Sıralama'
                  : '# Matematik\n## 1. Ünite: Sayılar\n- Doğal Sayılar | 20 soru\n- Kesirler | 25 soru\n# Türkçe\n## 1. Tema: Sözcükte Anlam\n- Gerçek ve Mecaz Anlam'
              }
              className="w-full rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 font-mono text-xs text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
        )}

        <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/[0.05] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-black text-[var(--color-text)]">
              <input
                type="checkbox"
                checked={autoDate}
                onChange={(e) => setAutoDate(e.target.checked)}
                className="h-4 w-4 rounded accent-indigo-600"
              />
              <Wand2 size={14} className="text-indigo-500" />
              Adımlara Otomatik Hedef Tarih Ata
            </label>
            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
              İstersen sonradan tek tıkla değiştirebilirsin
            </span>
          </div>

          {autoDate && (
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Başlangıç Tarihi</label>
                <input
                  type="date"
                  value={startYMD}
                  onChange={(e) => setStartYMD(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Çalışma Temposu</label>
                <select
                  value={cadence}
                  onChange={(e) => setCadence(e.target.value)}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                >
                  {CADENCE_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
              {cadence === 'spread_range' ? (
                <div>
                  <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Bitiş Tarihi</label>
                  <input
                    type="date"
                    value={endYMD}
                    onChange={(e) => setEndYMD(e.target.value)}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                  />
                </div>
              ) : (
                <div className="flex items-end">
                  <div className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-text-muted)] flex items-center gap-1.5">
                    <Calendar size={13} className="text-indigo-500 shrink-0" />
                    <span className="truncate">{CADENCE_OPTIONS.find((c) => c.id === cadence)?.desc}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}