import React, { useMemo, useState, useEffect } from 'react';
import { Check, Search, Users, X } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import { toUUID } from '../../services/supabaseService';
import { detectStudentGradeLevel } from '../../utils/dersligPoolHelpers';
import { computeRoadmapStats } from '../../services/studyRoadmapService';

/**
 * Reusable modal to assign a Study Roadmap template to selected students (exact Kitap Atama UX).
 */
export default function RoadmapAssignModal({
  isOpen,
  onClose,
  roadmap,
  students = [],
  curGrades = [],
  coachingProfiles = [],
  onSave
}) {
  const [selectedIds, setSelectedIds] = useState([]);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('all');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen || !roadmap) return;
    setSelectedIds(Array.isArray(roadmap.assignedStudentIds) ? [...roadmap.assignedStudentIds] : []);
    setSearch('');
    setGradeFilter('all');
  }, [isOpen, roadmap]);

  const isIdSelected = (sid) => {
    const raw = String(sid || '').trim();
    const u = toUUID(raw);
    return selectedIds.some((x) => String(x) === raw || (u && (String(x) === u || toUUID(String(x)) === u)));
  };

  const toggleId = (sid) => {
    const raw = String(sid || '').trim();
    const u = toUUID(raw);
    if (isIdSelected(raw)) {
      setSelectedIds((prev) => prev.filter((x) => String(x) !== raw && (!u || (String(x) !== u && toUUID(String(x)) !== u))));
    } else {
      setSelectedIds((prev) => [...prev, raw]);
    }
  };

  const getStudentProgressPct = (student) => {
    if (!roadmap) return 0;
    const sid = String(student.id || '');
    const u = toUUID(sid);
    const prof = (coachingProfiles || []).find((p) => {
      const ps = String(p?.studentId || p?.userId || p?.id || '');
      return ps === sid || (u && (ps === u || toUUID(ps) === u));
    });
    let localMap = {};
    try {
      const raw = localStorage.getItem(`etest_derslig5_progress_${sid}`);
      if (raw) localMap = JSON.parse(raw);
    } catch {}
    const mergedMap = { ...localMap, ...(prof?.dersligTopicStatusMap || {}) };
    return computeRoadmapStats(roadmap, mergedMap).pct;
  };

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (students || []).filter((s) => {
      const g = detectStudentGradeLevel(s, curGrades);
      if (gradeFilter !== 'all' && String(g) !== String(gradeFilter)) return false;
      if (!q) return true;
      const hay = `${s.name || ''} ${s.className || ''} ${s.email || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [students, curGrades, gradeFilter, search]);

  const selectAllVisible = () => {
    const next = [...selectedIds];
    filteredStudents.forEach((s) => {
      const raw = String(s.id || '').trim();
      const u = toUUID(raw);
      if (!next.some((x) => String(x) === raw || (u && (String(x) === u || toUUID(String(x)) === u)))) {
        next.push(raw);
      }
    });
    setSelectedIds(next);
  };

  const clearAllVisible = () => {
    const visSet = new Set();
    filteredStudents.forEach((s) => {
      visSet.add(String(s.id));
      const u = toUUID(s.id);
      if (u) visSet.add(u);
    });
    setSelectedIds((prev) => prev.filter((x) => !visSet.has(String(x)) && !visSet.has(toUUID(String(x)))));
  };

  const handleSave = async () => {
    if (!roadmap) return;
    setSaving(true);
    try {
      await onSave?.(roadmap.id, selectedIds);
      onClose?.();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={roadmap ? `Öğrenci Ata — ${roadmap.title}` : 'Yol Haritası Öğrenci Atama'}
      subtitle="Seçili öğrenciler Konu & Yol Haritası sayfasında bu şablonu görür; atanmayan öğrenciler göremez."
      icon={Users}
      iconGradient="from-indigo-500 to-violet-600"
      maxWidth="max-w-2xl"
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
            disabled={saving}
            onClick={handleSave}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-xs font-black text-white shadow-sm disabled:opacity-60"
          >
            {saving ? 'Kaydediliyor...' : `Atamayı Kaydet (${selectedIds.length} Öğrenci)`}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Öğrenci adı veya şube ara..."
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 pl-8 pr-3 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
          <select
            value={gradeFilter}
            onChange={(e) => setGradeFilter(e.target.value)}
            className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
          >
            <option value="all">Tüm Sınıflar</option>
            <option value="5">5. Sınıf</option>
            <option value="6">6. Sınıf</option>
            <option value="7">7. Sınıf</option>
            <option value="8">8. Sınıf</option>
          </select>
          <button
            type="button"
            onClick={selectAllVisible}
            className="cursor-pointer rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] font-black text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            Görünenleri Seç
          </button>
          <button
            type="button"
            onClick={clearAllVisible}
            className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
          >
            <X size={12} className="inline mr-0.5" /> Temizle
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-[var(--color-border)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]">
          {filteredStudents.length === 0 ? (
            <div className="p-6 text-center text-xs font-bold text-[var(--color-text-muted)]">
              Filtreye uygun öğrenci bulunamadı.
            </div>
          ) : (
            filteredStudents.map((st) => {
              const checked = isIdSelected(st.id);
              const gNum = detectStudentGradeLevel(st, curGrades);
              const pct = getStudentProgressPct(st);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => toggleId(st.id)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition ${
                    checked ? 'bg-indigo-500/10' : 'hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                        checked
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                      }`}
                    >
                      {checked && <Check size={13} strokeWidth={3} />}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-black text-[var(--color-text)]">{st.name}</div>
                      <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
                        {gNum}. Sınıf {st.className ? `· ${st.className}` : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {pct > 0 && (
                      <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-300">
                        %{pct} Tamamlandı
                      </span>
                    )}
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[10px] font-black ${
                        checked
                          ? 'bg-indigo-600 text-white'
                          : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {checked ? 'Atandı' : 'Atanmadı'}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
}