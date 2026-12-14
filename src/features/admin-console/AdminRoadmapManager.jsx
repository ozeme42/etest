import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Copy,
  Edit,
  FolderTree,
  Layers,
  Plus,
  RefreshCw,
  Trash2,
  Users
} from 'lucide-react';
import { useRoadmaps } from '../../context/RoadmapContext';
import { useUser } from '../../context/UserContext';
import { useCurriculum } from '../../context/CurriculumContext';
import { useCoaching } from '../../context/CoachingContext';
import { toUUID } from '../../services/supabaseService';
import { computeRoadmapStats, parseOutlineOrJsonToSubjects } from '../../services/studyRoadmapService';
import Modal from '../../components/ui/Modal';
import { showToast } from '../../components/ui/Toast';
import RoadmapAssignModal from './RoadmapAssignModal';
import RoadmapContentEditorModal from './RoadmapContentEditorModal';

export default function AdminRoadmapManager() {
  const {
    roadmaps = [],
    addRoadmap,
    updateRoadmap,
    deleteRoadmap,
    assignRoadmapStudents,
    duplicateRoadmap,
    resetOrAddDerslig5Template,
    addDerslig6Template,
    createRoadmapFromCurriculum
  } = useRoadmaps();
  const { users = [] } = useUser();
  const { data: curData } = useCurriculum();
  const { coachingProfiles = [] } = useCoaching() || {};

  const students = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);

  const [assignModalRoadmap, setAssignModalRoadmap] = useState(null);
  const [editModalRoadmap, setEditModalRoadmap] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [fromDbModalOpen, setFromDbModalOpen] = useState(false);
  const [selectedDbGradeId, setSelectedDbGradeId] = useState('');

  const [newForm, setNewForm] = useState({
    title: '',
    publisher: '',
    grade: '5. Sınıf',
    description: '',
    outlineText: ''
  });

  const statsSummary = useMemo(() => {
    let assignedTemplates = 0;
    let totalTopics = 0;
    const uniqueStudents = new Set();
    roadmaps.forEach((rm) => {
      const sIds = rm.assignedStudentIds || [];
      if (sIds.length > 0) assignedTemplates += 1;
      sIds.forEach((id) => uniqueStudents.add(String(id)));
      totalTopics += computeRoadmapStats(rm).totalTopics;
    });
    return {
      totalTemplates: roadmaps.length,
      assignedTemplates,
      totalTopics,
      uniqueStudentCount: uniqueStudents.size
    };
  }, [roadmaps]);

  const getAssignedStudentObjects = (rm) => {
    const rawIds = rm?.assignedStudentIds || [];
    if (!rawIds.length) return [];
    const setIds = new Set();
    rawIds.forEach((id) => {
      setIds.add(String(id));
      const u = toUUID(id);
      if (u) setIds.add(u);
    });
    return students.filter((st) => setIds.has(String(st.id)) || (toUUID(st.id) && setIds.has(toUUID(st.id))));
  };

  const handleCreateCustomRoadmap = async () => {
    if (!newForm.title.trim()) {
      showToast('Lütfen şablon adı girin', 'warning');
      return;
    }
    let parsedSubjects = [];
    try {
      parsedSubjects = parseOutlineOrJsonToSubjects(newForm.outlineText, `rm_${Date.now().toString(36)}`);
    } catch (err) {
      showToast(`İçerik ayrıştırılamadı: ${err.message}`, 'error');
      return;
    }
    const created = await addRoadmap({
      title: newForm.title.trim(),
      publisher: newForm.publisher.trim() || 'Özel Yol Haritası',
      grade: newForm.grade,
      description: newForm.description.trim(),
      sourcePreset: 'custom',
      assignedStudentIds: [],
      subjects: parsedSubjects
    });
    setCreateModalOpen(false);
    setNewForm({ title: '', publisher: '', grade: '5. Sınıf', description: '', outlineText: '' });
    showToast(`"${created.title}" şablonu eklendi! Şimdi öğrenci atayabilir veya düzenleyebilirsiniz.`, 'success');
    if (parsedSubjects.length === 0 && created) {
      setEditModalRoadmap(created);
    }
  };

  const handleCreateFromDbGrade = async () => {
    const gradeObj = (curData?.grades || []).find((g) => String(g.id) === String(selectedDbGradeId));
    if (!gradeObj) {
      showToast('Lütfen bir sınıf seçin', 'warning');
      return;
    }
    const created = await createRoadmapFromCurriculum(gradeObj, curData);
    setFromDbModalOpen(false);
    if (created) {
      showToast(`"${created.title}" veritabanı müfredatından oluşturuldu`, 'success');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Info & Stats Banner */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
          <div className="text-[11px] font-extrabold text-[var(--color-text-muted)]">Yol Haritası Şablonu</div>
          <div className="mt-1 text-2xl font-black text-indigo-600 dark:text-indigo-400">{statsSummary.totalTemplates}</div>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
          <div className="text-[11px] font-extrabold text-[var(--color-text-muted)]">Aktif Atamalı Şablon</div>
          <div className="mt-1 text-2xl font-black text-emerald-600 dark:text-emerald-400">{statsSummary.assignedTemplates}</div>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
          <div className="text-[11px] font-extrabold text-[var(--color-text-muted)]">Atanan Öğrenci Sayısı</div>
          <div className="mt-1 text-2xl font-black text-violet-600 dark:text-violet-400">{statsSummary.uniqueStudentCount}</div>
        </div>
        <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
          <div className="text-[11px] font-extrabold text-[var(--color-text-muted)]">Toplam Konu Havuzu</div>
          <div className="mt-1 text-2xl font-black text-amber-600 dark:text-amber-400">{statsSummary.totalTopics}</div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5">
        <div className="text-xs font-bold text-[var(--color-text-muted)]">
          💡 Şablonlar yalnızca <strong>atadığınız öğrencilere</strong> görünür; atanmayan öğrenci boş ekran görür (soru bankası atama mantığıyla birebir aynıdır).
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCreateModalOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-black text-white shadow-sm hover:brightness-110"
          >
            <Plus size={14} /> Yeni Yol Haritası Şablonu
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedDbGradeId((curData?.grades || [])[0]?.id || '');
              setFromDbModalOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-2 text-xs font-black text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
          >
            <FolderTree size={14} /> Müfredattan Oluştur
          </button>
          <button
            type="button"
            onClick={async () => {
              await resetOrAddDerslig5Template();
              showToast('Derslig 5. Sınıf (MEB TYMM) şablonu güncel resmi müfredatla eklendi/yenilendi', 'success');
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/12 px-3 py-2 text-xs font-black text-sky-700 hover:bg-sky-500/20 dark:text-sky-300"
          >
            <RefreshCw size={14} /> Derslig 5. Sınıf Ekle/Güncelle
          </button>
          <button
            type="button"
            onClick={async () => {
              await addDerslig6Template(curData);
              showToast('Derslig 6. Sınıf şablonu eklendi/güncellendi', 'success');
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-violet-500/35 bg-violet-500/12 px-3 py-2 text-xs font-black text-violet-700 hover:bg-violet-500/20 dark:text-violet-300"
          >
            <BookOpen size={14} /> Derslig 6. Sınıf Ekle
          </button>
        </div>
      </div>

      {/* Roadmaps Grid */}
      {roadmaps.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center">
          <Compass size={34} className="mx-auto mb-2 text-indigo-500 opacity-75" />
          <div className="text-sm font-black text-[var(--color-text)]">Henüz yol haritası şablonu yok</div>
          <p className="mt-1 text-xs font-semibold text-[var(--color-text-muted)]">
            Yukarıdaki butonlardan hazır Derslig 5. Sınıf şablonunu yükleyebilir veya yeni özel şablon oluşturabilirsiniz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {roadmaps.map((rm) => {
            const st = computeRoadmapStats(rm);
            const assignedObjs = getAssignedStudentObjects(rm);
            const assignedCount = assignedObjs.length || (rm.assignedStudentIds || []).length;
            return (
              <div
                key={rm.id}
                className="flex flex-col justify-between gap-3 rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg bg-indigo-500/15 px-2 py-0.5 text-[10px] font-black text-indigo-600 dark:text-indigo-300">
                          {rm.grade}
                        </span>
                        <span className="rounded-lg bg-[var(--color-surface-hover)] px-2 py-0.5 text-[10px] font-bold text-[var(--color-text-muted)]">
                          {rm.publisher}
                        </span>
                        {rm.isSystemTemplate && (
                          <span className="rounded-lg bg-sky-500/15 px-2 py-0.5 text-[10px] font-black text-sky-600 dark:text-sky-300">
                            Resmi Şablon
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-black text-[var(--color-text)]">{rm.title}</h3>
                      {rm.description && (
                        <p className="mt-0.5 line-clamp-2 text-xs font-medium text-[var(--color-text-muted)]">
                          {rm.description}
                        </p>
                      )}
                    </div>

                    <span
                      className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-black ${
                        assignedCount > 0
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {assignedCount > 0 ? `✓ ${assignedCount} Öğrenciye Atandı` : 'Atanmadı · Gizli'}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold text-[var(--color-text-muted)]">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-bg)] px-2 py-1">
                      <BookOpen size={12} className="text-indigo-500" /> {st.totalSubjects} Ders
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-bg)] px-2 py-1">
                      <Layers size={12} className="text-emerald-500" /> {st.totalUnits} Ünite/Bölüm
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-bg)] px-2 py-1">
                      <Compass size={12} className="text-violet-500" /> {st.totalTopics} Konu
                    </span>
                  </div>

                  {assignedObjs.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-1">
                      <span className="text-[10px] font-extrabold text-[var(--color-text-muted)]">Atananlar:</span>
                      {assignedObjs.slice(0, 5).map((stObj) => (
                        <span
                          key={stObj.id}
                          className="rounded-md border border-[var(--color-border)] bg-[var(--color-bg)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--color-text)]"
                        >
                          {stObj.name}
                        </span>
                      ))}
                      {assignedObjs.length > 5 && (
                        <span className="text-[10px] font-bold text-indigo-500">+{assignedObjs.length - 5} diğer</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--color-border)] pt-3">
                  <button
                    type="button"
                    onClick={() => setAssignModalRoadmap(rm)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-black text-white hover:bg-indigo-700"
                  >
                    <Users size={13} /> Öğrenci Ata ({assignedCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditModalRoadmap(rm)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)] hover:border-emerald-500/50"
                  >
                    <Edit size={13} /> İçerik &amp; Konular
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await duplicateRoadmap(rm.id);
                      showToast('Şablon kopyalandı', 'success');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-xs font-bold text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
                    title="Kopyala"
                  >
                    <Copy size={13} /> Kopyala
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(rm)}
                    className="ml-auto inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/10 px-2.5 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-500/20 dark:text-rose-300"
                    title="Sil"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create New Roadmap Modal */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Yeni Yol Haritası Şablonu Ekle"
        subtitle="Önce bilgilerini ve (isteğe bağlı) taslak konularını girin; oluşturduktan sonra görsel editörde düzenleyebilir ve öğrencilere atayabilirsiniz."
        icon={Compass}
        maxWidth="max-w-xl"
        footer={
          <>
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={handleCreateCustomRoadmap}
              className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2 text-xs font-black text-white"
            >
              Şablonu Oluştur
            </button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-black text-[var(--color-text)]">Yol Haritası Adı *</label>
            <input
              type="text"
              value={newForm.title}
              onChange={(e) => setNewForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="Örn: 5. Sınıf Hız Kampı Yol Haritası"
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-black text-[var(--color-text)]">Kaynak / Yayınevi</label>
              <input
                type="text"
                value={newForm.publisher}
                onChange={(e) => setNewForm((p) => ({ ...p, publisher: e.target.value }))}
                placeholder="Örn: Derslig / Hız / MEB"
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-black text-[var(--color-text)]">Sınıf Düzeyi</label>
              <select
                value={newForm.grade}
                onChange={(e) => setNewForm((p) => ({ ...p, grade: e.target.value }))}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              >
                {['4. Sınıf', '5. Sınıf', '6. Sınıf', '7. Sınıf', '8. Sınıf', 'Genel'].map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-black text-[var(--color-text)]">
              Hızlı İçerik (İsteğe Bağlı — Satır Taslağı veya JSON)
            </label>
            <textarea
              rows={6}
              value={newForm.outlineText}
              onChange={(e) => setNewForm((p) => ({ ...p, outlineText: e.target.value }))}
              placeholder={'# Matematik\n## 1. Ünite: Doğal Sayılar\n- Çok Basamaklı Doğal Sayılar\n- Toplama ve Çıkarma\n# Türkçe\n## 1. Tema: Sözcükte Anlam\n- Gerçek ve Mecaz Anlam'}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 font-mono text-xs text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </Modal>

      {/* Create from DB Curriculum Modal */}
      <Modal
        isOpen={fromDbModalOpen}
        onClose={() => setFromDbModalOpen(false)}
        title="Sistem Müfredatından Yol Haritası Oluştur"
        subtitle="Sistem Müfredatı sekmesindeki bir sınıfı kopyalayarak öğrenciler için atanabilir Yol Haritası şablonu üretir."
        icon={FolderTree}
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setFromDbModalOpen(false)}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={handleCreateFromDbGrade}
              className="cursor-pointer rounded-xl bg-emerald-600 px-5 py-2 text-xs font-black text-white"
            >
              Şablon Oluştur
            </button>
          </>
        }
      >
        <select
          value={selectedDbGradeId}
          onChange={(e) => setSelectedDbGradeId(e.target.value)}
          className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2.5 text-sm font-bold text-[var(--color-text)] outline-none focus:border-emerald-500"
        >
          {(curData?.grades || []).length === 0 ? (
            <option value="">Kayıtlı sınıf bulunamadı</option>
          ) : (
            (curData?.grades || []).map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} ({(curData.subjects || []).filter((s) => s.gradeId === g.id).length} Ders)
              </option>
            ))
          )}
        </select>
      </Modal>

      {/* Assign Students Modal */}
      <RoadmapAssignModal
        isOpen={Boolean(assignModalRoadmap)}
        onClose={() => setAssignModalRoadmap(null)}
        roadmap={assignModalRoadmap}
        students={students}
        curGrades={curData?.grades || []}
        coachingProfiles={coachingProfiles}
        onSave={async (rmId, studentIds) => {
          await assignRoadmapStudents(rmId, studentIds);
          showToast(`Yol haritası ${studentIds.length} öğrenciye atandı`, 'success');
        }}
      />

      {/* Content Editor Modal */}
      <RoadmapContentEditorModal
        isOpen={Boolean(editModalRoadmap)}
        onClose={() => setEditModalRoadmap(null)}
        roadmap={editModalRoadmap}
        onSave={async (rmId, updatedObj) => {
          await updateRoadmap(rmId, updatedObj);
          showToast('Yol haritası içeriği kaydedildi', 'success');
        }}
      />

      {/* Delete Confirm */}
      <Modal
        isOpen={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        title="Yol Haritası Şablonunu Sil"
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
                await deleteRoadmap(deleteConfirm.id);
                showToast(`"${deleteConfirm.title}" silindi`, 'info');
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
          <strong>{deleteConfirm?.title}</strong> şablonunu silmek istediğinize emin misiniz? Atanan öğrenciler artık bu yol haritasını görmeyecektir.
        </p>
      </Modal>
    </div>
  );
}