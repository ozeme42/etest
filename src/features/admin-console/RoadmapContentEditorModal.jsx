import React, { useState, useEffect } from 'react';
import { BookOpen, FileText, Layers, Plus, Trash2, Compass } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { getSubjectVisual, normalizeRoadmap, slugifyRoadmapSegment } from '../../services/studyRoadmapService';

/**
 * Interactive Admin editor for a Study Roadmap template (metadata + Subject -> Unit/Theme -> Topic tree).
 */
export default function RoadmapContentEditorModal({ isOpen, onClose, roadmap, onSave }) {
  const [title, setTitle] = useState('');
  const [publisher, setPublisher] = useState('');
  const [grade, setGrade] = useState('5. Sınıf');
  const [description, setDescription] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [selectedSubjIdx, setSelectedSubjIdx] = useState(0);
  const [selectedThemeIdx, setSelectedThemeIdx] = useState(0);
  const [selectedUnitIdx, setSelectedUnitIdx] = useState(0);

  const [newSubjName, setNewSubjName] = useState('');
  const [newUnitName, setNewUnitName] = useState('');
  const [newTopicsText, setNewTopicsText] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !roadmap) return;
    setTitle(roadmap.title || '');
    setPublisher(roadmap.publisher || '');
    setGrade(roadmap.grade || '5. Sınıf');
    setDescription(roadmap.description || '');
    setSubjects(JSON.parse(JSON.stringify(roadmap.subjects || [])));
    setSelectedSubjIdx(0);
    setSelectedThemeIdx(0);
    setSelectedUnitIdx(0);
    setNewSubjName('');
    setNewUnitName('');
    setNewTopicsText('');
  }, [isOpen, roadmap]);

  const activeSubject = subjects[selectedSubjIdx] || null;
  const activeThemes = activeSubject?.themes || [];
  const activeTheme = activeThemes[selectedThemeIdx] || activeThemes[0] || null;
  const activeUnits = activeTheme?.units || [];
  const activeUnit = activeUnits[selectedUnitIdx] || activeUnits[0] || null;

  const handleAddSubject = () => {
    const clean = newSubjName.trim();
    if (!clean) return;
    const vis = getSubjectVisual(clean);
    const id = `${slugifyRoadmapSegment(clean, 'ders')}_${Date.now().toString(36).slice(-4)}`;
    const next = [
      ...subjects,
      {
        id,
        name: clean,
        emoji: vis.emoji,
        gradient: vis.gradient,
        tone: vis.tone,
        url: '',
        themes: []
      }
    ];
    setSubjects(next);
    setSelectedSubjIdx(next.length - 1);
    setSelectedThemeIdx(0);
    setSelectedUnitIdx(0);
    setNewSubjName('');
  };

  const handleDeleteSubject = (idx) => {
    const next = subjects.filter((_, i) => i !== idx);
    setSubjects(next);
    setSelectedSubjIdx(Math.max(0, idx - 1));
    setSelectedThemeIdx(0);
    setSelectedUnitIdx(0);
  };

  const handleAddUnit = () => {
    if (!activeSubject) return;
    const clean = newUnitName.trim();
    if (!clean) return;
    const uId = `${activeSubject.id}_u_${Date.now().toString(36).slice(-5)}`;
    const tId = `${activeSubject.id}_t_${Date.now().toString(36).slice(-5)}`;
    const next = subjects.map((s, si) => {
      if (si !== selectedSubjIdx) return s;
      const themes = [
        ...(s.themes || []),
        {
          id: tId,
          name: clean,
          units: [{ id: uId, name: clean, hours: 10, url: '', topics: [] }]
        }
      ];
      return { ...s, themes };
    });
    setSubjects(next);
    setSelectedThemeIdx((activeSubject.themes || []).length);
    setSelectedUnitIdx(0);
    setNewUnitName('');
  };

  const handleDeleteUnit = (tIdx, uIdx) => {
    const next = subjects.map((s, si) => {
      if (si !== selectedSubjIdx) return s;
      const nextThemes = (s.themes || [])
        .map((th, ti) => {
          if (ti !== tIdx) return th;
          const remainingUnits = (th.units || []).filter((_, ui) => ui !== uIdx);
          return remainingUnits.length > 0 ? { ...th, units: remainingUnits } : null;
        })
        .filter(Boolean);
      return { ...s, themes: nextThemes };
    });
    setSubjects(next);
    setSelectedThemeIdx(0);
    setSelectedUnitIdx(0);
  };

  const handleAddTopics = () => {
    if (!activeSubject || !activeTheme || !activeUnit) return;
    const lines = newTopicsText
      .split(/\r?\n/)
      .map((l) => l.replace(/^[-*•]\s*/, '').trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const next = subjects.map((s, si) => {
      if (si !== selectedSubjIdx) return s;
      return {
        ...s,
        themes: (s.themes || []).map((th, ti) => {
          if (ti !== selectedThemeIdx) return th;
          return {
            ...th,
            units: (th.units || []).map((u, ui) => {
              if (ui !== selectedUnitIdx) return u;
              return { ...u, topics: [...(u.topics || []), ...lines] };
            })
          };
        })
      };
    });
    setSubjects(next);
    setNewTopicsText('');
  };

  const handleDeleteTopic = (tpIdx) => {
    const next = subjects.map((s, si) => {
      if (si !== selectedSubjIdx) return s;
      return {
        ...s,
        themes: (s.themes || []).map((th, ti) => {
          if (ti !== selectedThemeIdx) return th;
          return {
            ...th,
            units: (th.units || []).map((u, ui) => {
              if (ui !== selectedUnitIdx) return u;
              return { ...u, topics: (u.topics || []).filter((_, k) => k !== tpIdx) };
            })
          };
        })
      };
    });
    setSubjects(next);
  };

  const handleUnitMetaChange = (field, val) => {
    const next = subjects.map((s, si) => {
      if (si !== selectedSubjIdx) return s;
      return {
        ...s,
        themes: (s.themes || []).map((th, ti) => {
          if (ti !== selectedThemeIdx) return th;
          return {
            ...th,
            units: (th.units || []).map((u, ui) => {
              if (ui !== selectedUnitIdx) return u;
              return { ...u, [field]: val };
            })
          };
        })
      };
    });
    setSubjects(next);
  };

  const handleSaveAll = async () => {
    if (!roadmap || !title.trim()) return;
    setSaving(true);
    try {
      const updated = normalizeRoadmap({
        ...roadmap,
        title: title.trim(),
        publisher: publisher.trim() || 'Özel Yol Haritası',
        grade,
        description: description.trim(),
        isCustomized: true,
        subjects
      });
      await onSave?.(roadmap.id, updated);
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={roadmap ? `Şablon Düzenle — ${roadmap.title}` : 'Yol Haritası Düzenleyici'}
      subtitle="Ders, ünite ve alt konu başlıklarını yönetin; kaydedildiğinde atanan öğrencilerde otomatik güncellenir."
      icon={Compass}
      iconGradient="from-emerald-500 to-teal-600"
      maxWidth="max-w-5xl"
      footer={
        <>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={saving || !title.trim()}
            onClick={handleSaveAll}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2 text-xs font-black text-white shadow-sm disabled:opacity-60"
          >
            {saving ? 'Kaydediliyor...' : 'Değişiklikleri Kaydet'}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Şablon Adı</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Kaynak / Yayınevi</label>
            <input
              type="text"
              value={publisher}
              onChange={(e) => setPublisher(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-black uppercase text-[var(--color-text-muted)]">Sınıf Düzeyi</label>
            <select
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            >
              {['4. Sınıf', '5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf', 'Genel'].map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
          {/* 1. Dersler */}
          <div className="flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-500">
                <BookOpen size={14} /> 1. Dersler ({subjects.length})
              </span>
            </div>
            <div className="mb-2 flex gap-1.5">
              <input
                type="text"
                value={newSubjName}
                onChange={(e) => setNewSubjName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddSubject(); }}
                placeholder="+ Ders adı (ör. Matematik)"
                className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={handleAddSubject}
                className="cursor-pointer rounded-xl bg-indigo-600 px-2.5 py-1.5 text-xs font-black text-white hover:bg-indigo-700"
              >
                <Plus size={14} />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-1">
              {subjects.map((s, idx) => (
                <div
                  key={s.id || idx}
                  className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                    idx === selectedSubjIdx ? 'bg-indigo-600 text-white' : 'bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubjIdx(idx);
                      setSelectedThemeIdx(0);
                      setSelectedUnitIdx(0);
                    }}
                    className="flex-1 truncate text-left cursor-pointer"
                  >
                    {s.emoji || '📚'} {s.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteSubject(idx)}
                    className={`cursor-pointer rounded-lg p-1 ${idx === selectedSubjIdx ? 'hover:bg-white/20 text-white' : 'text-rose-500 hover:bg-rose-500/10'}`}
                    title="Dersi Sil"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 2. Ünite / Bölümler */}
          <div className="flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-500">
                <Layers size={14} /> 2. Ünite / Bölümler
              </span>
            </div>
            <div className="mb-2 flex gap-1.5">
              <input
                type="text"
                disabled={!activeSubject}
                value={newUnitName}
                onChange={(e) => setNewUnitName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleAddUnit(); }}
                placeholder={activeSubject ? '+ Ünite / Tema ekle...' : 'Önce ders seçin'}
                className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-emerald-500 disabled:opacity-50"
              />
              <button
                type="button"
                disabled={!activeSubject}
                onClick={handleAddUnit}
                className="cursor-pointer rounded-xl bg-emerald-600 px-2.5 py-1.5 text-xs font-black text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <Plus size={14} />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-1">
              {activeThemes.flatMap((th, ti) =>
                (th.units || []).map((u, ui) => {
                  const isSel = ti === selectedThemeIdx && ui === selectedUnitIdx;
                  const label = (th.units || []).length > 1 ? `${th.name} › ${u.name}` : th.name;
                  return (
                    <div
                      key={u.id || `${ti}_${ui}`}
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-bold transition ${
                        isSel ? 'bg-emerald-600 text-white' : 'bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-surface-hover)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedThemeIdx(ti);
                          setSelectedUnitIdx(ui);
                        }}
                        className="flex-1 truncate text-left cursor-pointer"
                        title={label}
                      >
                        {label} ({(u.topics || []).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteUnit(ti, ui)}
                        className={`cursor-pointer rounded-lg p-1 ${isSel ? 'hover:bg-white/20 text-white' : 'text-rose-500 hover:bg-rose-500/10'}`}
                        title="Üniteyi Sil"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 3. Alt Konular */}
          <div className="flex flex-col rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-violet-500">
                <FileText size={14} /> 3. Konular ({activeUnit?.topics?.length || 0})
              </span>
              {activeUnit && (
                <div className="flex items-center gap-1 text-[10px] font-bold text-[var(--color-text-muted)]">
                  <span>Saat:</span>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={activeUnit.hours || 8}
                    onChange={(e) => handleUnitMetaChange('hours', Math.max(1, Number(e.target.value) || 8))}
                    className="w-12 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-0.5 text-center text-[11px] font-black text-[var(--color-text)]"
                  />
                </div>
              )}
            </div>

            {activeUnit && (
              <input
                type="text"
                value={activeUnit.url || ''}
                onChange={(e) => handleUnitMetaChange('url', e.target.value)}
                placeholder="Ünite çalışma linki (isteğe bağlı https://...)"
                className="mb-2 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--color-text)] outline-none focus:border-violet-500"
              />
            )}

            <div className="mb-2 flex flex-col gap-1.5">
              <textarea
                rows={2}
                disabled={!activeUnit}
                value={newTopicsText}
                onChange={(e) => setNewTopicsText(e.target.value)}
                placeholder={activeUnit ? 'Her satıra bir konu yazıp Ekle deyin...' : 'Önce ünite seçin'}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-violet-500 disabled:opacity-50"
              />
              <button
                type="button"
                disabled={!activeUnit || !newTopicsText.trim()}
                onClick={handleAddTopics}
                className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-xl bg-violet-600 px-3 py-1.5 text-xs font-black text-white hover:bg-violet-700 disabled:opacity-50"
              >
                <Plus size={13} /> Konuları Ekle
              </button>
            </div>

            <div className="max-h-56 overflow-y-auto space-y-1">
              {(activeUnit?.topics || []).map((tp, k) => (
                <div
                  key={`${tp}_${k}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-text)]"
                >
                  <span className="flex-1 leading-snug">{k + 1}. {tp}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteTopic(k)}
                    className="cursor-pointer rounded-lg p-1 text-rose-500 hover:bg-rose-500/10"
                    title="Konuyu Sil"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}