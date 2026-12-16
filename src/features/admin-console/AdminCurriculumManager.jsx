import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Edit,
  FileJson,
  FileText,
  FolderTree,
  Layers,
  Plus,
  Search,
  Trash2,
  Compass
} from 'lucide-react';
import { useCurriculum, naturalSort } from '../../context/CurriculumContext';
import { useSearchParams } from 'react-router-dom';
import AdminRoadmapManager from './AdminRoadmapManager';
import Modal from '../../components/ui/Modal';
import { showToast } from '../../components/ui/Toast';

export default function AdminCurriculumManager() {
  const {
    data,
    addGrade,
    addSubject,
    addUnit,
    addTopic,
    updateItem,
    deleteItem,
    bulkAddChildren,
    bulkAddCurriculum
  } = useCurriculum();

  const [selectedGrade, setSelectedGrade] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedUnit, setSelectedUnit] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const subTabParam = searchParams.get('subtab');
  const [curriculumSubTab, setCurriculumSubTab] = useState(subTabParam === 'tree' ? 'tree' : 'roadmaps');
  const [mobileStep, setMobileStep] = useState('grade');

  const [inputs, setInputs] = useState({ grades: '', subjects: '', units: '', topics: '' });
  const [searches, setSearches] = useState({ grades: '', subjects: '', units: '', topics: '' });
  const [jsonModal, setJsonModal] = useState(false);
  const [jsonText, setJsonText] = useState('');
  const [editModal, setEditModal] = useState({ open: false, type: '', typeLabel: '', id: '', name: '' });
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    if (!selectedGrade && (data.grades || []).length > 0) {
      const first = [...data.grades].sort(naturalSort)[0];
      if (first) setSelectedGrade(first.id);
    }
  }, [data.grades, selectedGrade]);

  const sortedGrades = useMemo(
    () =>
      [...(data.grades || [])]
        .sort(naturalSort)
        .filter((g) => !searches.grades || g.name.toLowerCase().includes(searches.grades.toLowerCase())),
    [data.grades, searches.grades]
  );

  const filteredSubjects = useMemo(
    () =>
      (data.subjects || [])
        .filter((s) => s.gradeId === selectedGrade)
        .sort(naturalSort)
        .filter((s) => !searches.subjects || s.name.toLowerCase().includes(searches.subjects.toLowerCase())),
    [data.subjects, selectedGrade, searches.subjects]
  );

  const filteredUnits = useMemo(
    () =>
      (data.units || [])
        .filter((u) => u.subjectId === selectedSubject)
        .sort(naturalSort)
        .filter((u) => !searches.units || u.name.toLowerCase().includes(searches.units.toLowerCase())),
    [data.units, selectedSubject, searches.units]
  );

  const filteredTopics = useMemo(
    () =>
      (data.topics || [])
        .filter((t) => t.unitId === selectedUnit)
        .sort(naturalSort)
        .filter((t) => !searches.topics || t.name.toLowerCase().includes(searches.topics.toLowerCase())),
    [data.topics, selectedUnit, searches.topics]
  );

  const currentGradeObj = (data.grades || []).find((g) => g.id === selectedGrade);
  const currentSubjectObj = (data.subjects || []).find((s) => s.id === selectedSubject);
  const currentUnitObj = (data.units || []).find((u) => u.id === selectedUnit);

  const handleAdd = async (type, parentId) => {
    const raw = inputs[type] || '';
    if (!raw.trim()) return;
    const names = raw
      .split(/\r?\n|;/)
      .map((n) => n.trim())
      .filter(Boolean);
    if (names.length === 0) return;

    if (bulkAddChildren) {
      await bulkAddChildren(type, parentId, names);
    } else {
      for (const name of names) {
        if (type === 'grades') await addGrade(name);
        else if (type === 'subjects') await addSubject(parentId, name);
        else if (type === 'units') await addUnit(parentId, name);
        else if (type === 'topics') await addTopic(parentId, name);
      }
    }
    setInputs((prev) => ({ ...prev, [type]: '' }));
    showToast(`${names.length} kayıt eklendi`, 'success');
  };

  const handleJsonImport = async () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!Array.isArray(parsed)) {
        showToast('En dışta dizi (array) olmalıdır', 'error');
        return;
      }
      await bulkAddCurriculum(parsed);
      setJsonModal(false);
      setJsonText('');
      showToast('Toplu müfredat içe aktarıldı', 'success');
    } catch (e) {
      showToast(`JSON hatası: ${e.message}`, 'error');
    }
  };

  const renderColumn = ({
    type,
    title,
    icon: Icon,
    badgeLabel,
    items,
    selectedId,
    onSelect,
    parentId,
    emptyHint,
    placeholder,
    childCountFn,
    colorClass = 'text-indigo-500'
  }) => (
    <div className="flex h-[510px] flex-col rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl">
      <div className="mb-3 flex items-center justify-between border-b border-[var(--color-border)] pb-2.5">
        <div className={`flex items-center gap-1.5 text-xs font-black uppercase tracking-wide ${colorClass}`}>
          <Icon size={16} />
          <span>{title}</span>
        </div>
        <span className="rounded-full bg-[var(--color-surface-hover)] px-2.5 py-0.5 text-[11px] font-black text-[var(--color-text-secondary)]">
          {badgeLabel}
        </span>
      </div>

      <div className="relative mb-2.5">
        <Search size={13} className="absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--color-text-muted)]" />
        <input
          type="text"
          value={searches[type]}
          onChange={(e) => setSearches((prev) => ({ ...prev, [type]: e.target.value }))}
          placeholder="Filtrele..."
          className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-1.5 pr-2.5 pl-8 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
        />
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-1">
        {!parentId && type !== 'grades' ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center text-xs font-semibold text-[var(--color-text-muted)]">
            <ArrowRight size={22} className="opacity-40" />
            <span>{emptyHint}</span>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-1 items-center justify-center text-center text-xs font-semibold text-[var(--color-text-muted)]">
            Kayıt bulunamadı.
          </div>
        ) : (
          items.map((item) => {
            const active = selectedId === item.id;
            const childCount = childCountFn ? childCountFn(item) : null;
            return (
              <div
                key={item.id}
                onClick={() => onSelect && onSelect(item)}
                className={`group flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition ${
                  onSelect ? 'cursor-pointer' : ''
                } ${
                  active
                    ? 'border-indigo-600 bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                    : 'border-[var(--color-border)] bg-[var(--color-bg)]/70 text-[var(--color-text)] hover:border-indigo-400'
                }`}
              >
                <span className="min-w-0 flex-1 truncate font-extrabold">{item.name}</span>
                <div className="flex shrink-0 items-center gap-1">
                  {childCount !== null && (
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-[10px] font-black ${
                        active ? 'bg-white/20 text-white' : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
                      }`}
                    >
                      {childCount}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditModal({ open: true, type, typeLabel: title, id: item.id, name: item.name });
                    }}
                    className={`cursor-pointer rounded-md p-1 transition ${
                      active ? 'text-white/90 hover:bg-white/20' : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-indigo-500'
                    }`}
                    title="Düzenle"
                  >
                    <Edit size={12} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDeleteConfirm({ type, id: item.id, name: item.name, label: title });
                    }}
                    className={`cursor-pointer rounded-md p-1 transition ${
                      active ? 'text-rose-200 hover:bg-white/20' : 'text-rose-500 hover:bg-rose-500/12'
                    }`}
                    title="Sil"
                  >
                    <Trash2 size={12} />
                  </button>
                  {onSelect && (
                    <ChevronRight size={13} className={active ? 'text-white' : 'text-[var(--color-text-muted)]'} />
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {(type === 'grades' || parentId) && (
        <div className="mt-3 flex gap-1.5 border-t border-[var(--color-border)] pt-2.5">
          <textarea
            rows={2}
            value={inputs[type]}
            onChange={(e) => setInputs((prev) => ({ ...prev, [type]: e.target.value }))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !inputs[type].includes('\n')) {
                e.preventDefault();
                handleAdd(type, parentId);
              }
            }}
            placeholder={`${placeholder} (toplu eklemek için alt alta yapıştır)`}
            className="min-w-0 flex-1 resize-none rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => handleAdd(type, parentId)}
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs hover:opacity-95"
            title="Ekle"
          >
            <Plus size={15} />
          </button>
        </div>
      )}
    </div>
  );

  const handleSwitchSubTab = (next) => {
    setCurriculumSubTab(next);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('subtab', next);
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSwitchSubTab('roadmaps')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
              curriculumSubTab === 'roadmaps'
                ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm'
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
            }`}
          >
            <Compass size={14} /> Yol Haritası Şablonları &amp; Öğrenci Atamaları
          </button>
          <button
            type="button"
            onClick={() => handleSwitchSubTab('tree')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
              curriculumSubTab === 'tree'
                ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text)]'
            }`}
          >
            <FolderTree size={14} /> Sistem Müfredat Ağacı (Sınıf / Ders / Ünite / Konu)
          </button>
        </div>
      </div>

      {curriculumSubTab === 'roadmaps' ? (
        <AdminRoadmapManager />
      ) : (
      <>
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 px-4 py-3 shadow-sm backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-extrabold">
          <span className="text-indigo-500">YOL:</span>
          <button
            type="button"
            onClick={() => {
              setSelectedGrade(null);
              setSelectedSubject(null);
              setSelectedUnit(null);
              setMobileStep('grade');
            }}
            className={`cursor-pointer rounded-lg px-2 py-0.5 ${
              currentGradeObj ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300' : 'bg-[var(--color-surface-hover)] text-[var(--color-text-muted)]'
            }`}
          >
            {currentGradeObj?.name || 'Sınıf Seçin'}
          </button>
          {currentSubjectObj && (
            <>
              <ChevronRight size={13} className="text-[var(--color-text-muted)]" />
              <button
                type="button"
                onClick={() => {
                  setSelectedUnit(null);
                  setMobileStep('unit');
                }}
                className="cursor-pointer rounded-lg bg-emerald-500/12 px-2 py-0.5 text-emerald-600 dark:text-emerald-300"
              >
                {currentSubjectObj.name}
              </button>
            </>
          )}
          {currentUnitObj && (
            <>
              <ChevronRight size={13} className="text-[var(--color-text-muted)]" />
              <span className="rounded-lg bg-violet-500/12 px-2 py-0.5 text-violet-600 dark:text-violet-300">
                {currentUnitObj.name}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setJsonModal(true)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/12 px-3 py-1.5 text-xs font-black text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300"
        >
          <FileJson size={14} /> Toplu JSON İçe Aktar
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto lg:hidden">
        {[
          { id: 'grade', label: '1. Sınıflar' },
          { id: 'subject', label: '2. Dersler' },
          { id: 'unit', label: '3. Üniteler' },
          { id: 'topic', label: '4. Konular' }
        ].map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setMobileStep(s.id)}
            className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-extrabold ${
              mobileStep === s.id ? 'bg-indigo-600 text-white' : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
        <div className={mobileStep === 'grade' ? 'block' : 'hidden lg:block'}>
          {renderColumn({
            type: 'grades',
            title: '1. Sınıflar',
            icon: FolderTree,
            badgeLabel: `${(data.grades || []).length} Sınıf`,
            items: sortedGrades,
            selectedId: selectedGrade,
            onSelect: (g) => {
              setSelectedGrade(g.id);
              setSelectedSubject(null);
              setSelectedUnit(null);
              setMobileStep('subject');
            },
            placeholder: '+ Sınıf (virgülle çoklu)',
            childCountFn: (g) => `${(data.subjects || []).filter((s) => s.gradeId === g.id).length} Ders`,
            colorClass: 'text-indigo-500'
          })}
        </div>

        <div className={mobileStep === 'subject' ? 'block' : 'hidden lg:block'}>
          {renderColumn({
            type: 'subjects',
            title: '2. Dersler',
            icon: BookOpen,
            badgeLabel: selectedGrade ? `${filteredSubjects.length} Ders` : '—',
            items: filteredSubjects,
            selectedId: selectedSubject,
            parentId: selectedGrade,
            emptyHint: 'Soldan bir sınıf seçin.',
            onSelect: (s) => {
              setSelectedSubject(s.id);
              setSelectedUnit(null);
              setMobileStep('unit');
            },
            placeholder: '+ Ders ekle...',
            childCountFn: (s) => `${(data.units || []).filter((u) => u.subjectId === s.id).length} Ünite`,
            colorClass: 'text-emerald-500'
          })}
        </div>

        <div className={mobileStep === 'unit' ? 'block' : 'hidden lg:block'}>
          {renderColumn({
            type: 'units',
            title: '3. Üniteler',
            icon: Layers,
            badgeLabel: selectedSubject ? `${filteredUnits.length} Ünite` : '—',
            items: filteredUnits,
            selectedId: selectedUnit,
            parentId: selectedSubject,
            emptyHint: 'Önce bir ders seçin.',
            onSelect: (u) => {
              setSelectedUnit(u.id);
              setMobileStep('topic');
            },
            placeholder: '+ Ünite ekle...',
            childCountFn: (u) => `${(data.topics || []).filter((t) => t.unitId === u.id).length} Konu`,
            colorClass: 'text-violet-500'
          })}
        </div>

        <div className={mobileStep === 'topic' ? 'block' : 'hidden lg:block'}>
          {renderColumn({
            type: 'topics',
            title: '4. Konular',
            icon: FileText,
            badgeLabel: selectedUnit ? `${filteredTopics.length} Konu` : '—',
            items: filteredTopics,
            selectedId: null,
            parentId: selectedUnit,
            emptyHint: 'Soldan bir ünite seçin.',
            placeholder: '+ Konu ekle...',
            colorClass: 'text-rose-500'
          })}
        </div>
      </div>

      <Modal
        isOpen={editModal.open}
        onClose={() => setEditModal({ open: false, type: '', typeLabel: '', id: '', name: '' })}
        title={`Düzenle — ${editModal.typeLabel}`}
        icon={Edit}
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setEditModal({ open: false, type: '', typeLabel: '', id: '', name: '' })}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!editModal.name.trim()) return;
                await updateItem(editModal.type, editModal.id, editModal.name.trim());
                setEditModal({ open: false, type: '', typeLabel: '', id: '', name: '' });
                showToast('Kayıt güncellendi', 'success');
              }}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-black text-white"
            >
              Kaydet
            </button>
          </>
        }
      >
        <input
          type="text"
          value={editModal.name}
          onChange={(e) => setEditModal((prev) => ({ ...prev, name: e.target.value }))}
          className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
        />
      </Modal>

      <Modal
        isOpen={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        title="Müfredat Öğesini Sil"
        subtitle="Bu öğeyi kaldırmak alt öğelerle bağlantısını koparabilir."
        icon={Trash2}
        iconGradient="from-rose-500 to-red-600"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setDeleteConfirm(null)}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!deleteConfirm) return;
                await deleteItem(deleteConfirm.type, deleteConfirm.id);
                if (deleteConfirm.type === 'grades' && selectedGrade === deleteConfirm.id) setSelectedGrade(null);
                if (deleteConfirm.type === 'subjects' && selectedSubject === deleteConfirm.id) setSelectedSubject(null);
                if (deleteConfirm.type === 'units' && selectedUnit === deleteConfirm.id) setSelectedUnit(null);
                showToast(`"${deleteConfirm.name}" silindi`, 'info');
                setDeleteConfirm(null);
              }}
              className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white"
            >
              Evet, Sil
            </button>
          </>
        }
      >
        <p className="text-sm font-semibold text-[var(--color-text)]">
          <strong>{deleteConfirm?.name}</strong> öğesini silmek istediğinize emin misiniz?
        </p>
      </Modal>

      <Modal
        isOpen={jsonModal}
        onClose={() => setJsonModal(false)}
        title="Toplu JSON Müfredat Yükle"
        icon={FileJson}
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setJsonModal(false)}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
            >
              Kapat
            </button>
            <button
              type="button"
              onClick={handleJsonImport}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-black text-white"
            >
              Veriyi İçe Aktar
            </button>
          </>
        }
      >
        <textarea
          rows={10}
          value={jsonText}
          onChange={(e) => setJsonText(e.target.value)}
          placeholder='[{"grade": "5. Sınıf", "subjects": [{"name": "Matematik", "units": [{"name": "Sayılar", "topics": ["Doğal Sayılar"]}]}]}]'
          className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 font-mono text-xs text-[var(--color-text)] outline-none focus:border-indigo-500"
        />
      </Modal>
      </>
      )}
    </div>
  );
}
