import React, { useMemo, useState } from 'react';
import { Check, Clock, Compass, Copy, Edit, Key, Plus, Search, Shield, Trash2, UserPlus } from 'lucide-react';
import { useUser } from '../../context/UserContext';
import { useCurriculum } from '../../context/CurriculumContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { dbAddUser } from '../../services/supabaseService';
import Modal from '../../components/ui/Modal';
import { showToast } from '../../components/ui/Toast';

export default function AdminUserManager() {
  const { users, addUser, updateUser, deleteUser } = useUser();
  const { data: curData } = useCurriculum();
  const { openStudentWorkspace } = useWorkspace();

  const [showModal, setShowModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState(null);
  const [userFilter, setUserFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '123456',
    role: 'student',
    gradeId: '',
    teacherId: '',
    isApproved: true
  });

  const teachers = useMemo(() => (users || []).filter((u) => u.role === 'teacher'), [users]);
  const pendingTeachers = useMemo(
    () => (users || []).filter((u) => u.role === 'teacher' && u.isApproved === false),
    [users]
  );

  const handleApproveTeacher = async (user) => {
    const updated = { ...user, isApproved: true };
    await updateUser(user.id, updated);
    await dbAddUser(updated);
    showToast(`${user.name} öğretmen olarak onaylandı`, 'success');
  };

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditingUserId(user.id);
      const matchedGrade =
        curData?.grades?.find((g) => String(g.id) === String(user.gradeId) || String(g.id) === String(user.classId)) ||
        curData?.grades?.find((g) => g.name === user.gradeId || g.name === user.grade || g.name === user.className);
      setFormData({
        name: user.name || '',
        email: user.email || '',
        password: user.password || '123456',
        role: user.role || 'student',
        gradeId: matchedGrade ? matchedGrade.id : user.gradeId || curData?.grades?.[0]?.id || '',
        teacherId: user.teacherId || '',
        isApproved: user.isApproved !== undefined ? user.isApproved : true
      });
    } else {
      setEditingUserId(null);
      setFormData({
        name: '',
        email: '',
        password: Math.random().toString(36).slice(-6),
        role: 'student',
        gradeId: curData?.grades?.[0]?.id || '',
        teacherId: '',
        isApproved: true
      });
    }
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    const selectedGradeId = formData.gradeId || curData?.grades?.[0]?.id || 'g1';
    const gradeObj = curData?.grades?.find(
      (g) => String(g.id) === String(selectedGradeId) || g.name === selectedGradeId
    );
    const payload = {
      ...formData,
      name: formData.name.trim(),
      email: formData.email.trim(),
      gradeId: selectedGradeId,
      classId: selectedGradeId,
      grade: gradeObj ? gradeObj.name : selectedGradeId
    };
    if (editingUserId) {
      await updateUser(editingUserId, payload);
      await dbAddUser({ id: editingUserId, ...payload });
      showToast(`${payload.name} güncellendi`, 'success');
    } else {
      const created = await addUser(payload);
      if (created) await dbAddUser({ ...created, ...payload });
      showToast(`${payload.name} oluşturuldu`, 'success');
    }
    setShowModal(false);
  };

  const handleCopyPassword = (pw) => {
    navigator.clipboard?.writeText(pw || '123456');
    showToast('Şifre panoya kopyalandı', 'success');
  };

  const filteredUsers = useMemo(() => {
    return (users || []).filter((user) => {
      if (userFilter === 'student' && user.role !== 'student') return false;
      if (userFilter === 'teacher' && user.role !== 'teacher') return false;
      if (userFilter === 'admin' && user.role !== 'admin') return false;
      if (userFilter === 'pending' && !(user.role === 'teacher' && user.isApproved === false)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          user.name?.toLowerCase().includes(q) ||
          user.email?.toLowerCase().includes(q) ||
          String(user.grade || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [users, userFilter, searchQuery]);

  return (
    <div className="flex flex-col gap-4">
      {pendingTeachers.length > 0 && (
        <div className="rounded-[24px] border border-amber-500/35 bg-amber-500/10 p-4 backdrop-blur-xl">
          <div className="mb-3 flex items-center gap-2 text-sm font-black text-amber-600 dark:text-amber-300">
            <Clock size={18} />
            Onay Bekleyen Öğretmen Kayıtları ({pendingTeachers.length})
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {pendingTeachers.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-amber-500/30 bg-[var(--color-surface)] p-3"
              >
                <div className="min-w-0">
                  <div className="truncate text-sm font-black text-[var(--color-text)]">{t.name}</div>
                  <div className="truncate text-xs text-[var(--color-text-muted)]">{t.email}</div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApproveTeacher(t)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-black text-white"
                  >
                    <Check size={13} /> Onayla
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteTarget(t)}
                    className="cursor-pointer rounded-xl bg-rose-500/15 p-1.5 text-rose-600"
                    title="Reddet & Sil"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-4 shadow-sm backdrop-blur-xl">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: `Tümü (${users.length})` },
            { id: 'student', label: `Öğrenciler (${users.filter((u) => u.role === 'student').length})` },
            { id: 'teacher', label: `Öğretmenler (${teachers.length})` },
            { id: 'admin', label: `Yöneticiler (${users.filter((u) => u.role === 'admin').length})` },
            ...(pendingTeachers.length > 0 ? [{ id: 'pending', label: `⏳ Onay (${pendingTeachers.length})` }] : [])
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setUserFilter(f.id)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                userFilter === f.id
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                  : 'border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px]">
            <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="İsim, e-posta veya sınıf ara..."
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-1.5 pr-3 pl-8 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={() => handleOpenModal(null)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-black text-white shadow-sm"
          >
            <UserPlus size={14} /> Yeni Kullanıcı Ekle
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 shadow-sm backdrop-blur-xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                <th className="px-4 py-3">Kullanıcı</th>
                <th className="px-4 py-3">Rol</th>
                <th className="px-4 py-3">Sınıf / Atanan Öğretmen</th>
                <th className="px-4 py-3">Giriş Şifresi</th>
                <th className="px-4 py-3 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filteredUsers.map((u) => {
                const assignedTeacher = teachers.find((t) => String(t.id) === String(u.teacherId));
                const gradeObj = (curData?.grades || []).find(
                  (g) => String(g.id) === String(u.gradeId) || g.name === u.grade
                );
                return (
                  <tr key={u.id} className="transition hover:bg-[var(--color-surface-hover)]/50">
                    <td className="px-4 py-3">
                      <div className="text-sm font-black text-[var(--color-text)]">{u.name}</div>
                      <div className="text-xs font-medium text-[var(--color-text-muted)]">{u.email}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                          u.role === 'admin'
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                            : u.role === 'teacher'
                            ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        }`}
                      >
                        {u.role === 'admin' ? 'Yönetici' : u.role === 'teacher' ? 'Öğretmen' : 'Öğrenci'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-[var(--color-text-secondary)]">
                      {u.role === 'student' ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-sky-500/12 px-2 py-0.5 text-sky-600 dark:text-sky-300">
                            {gradeObj?.name || (u.grade ? `${u.grade}. Sınıf` : 'Belirsiz')}
                          </span>
                          <span className="text-[11px] text-[var(--color-text-muted)]">
                            · {assignedTeacher ? `👨‍🏫 ${assignedTeacher.name}` : 'Atanmamış'}
                          </span>
                        </div>
                      ) : u.role === 'teacher' ? (
                        u.isApproved === false ? (
                          <span className="text-amber-500">Onay Bekliyor</span>
                        ) : (
                          <span className="text-emerald-500">Aktif Öğretmen</span>
                        )
                      ) : (
                        'Tam Yetkili'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => handleCopyPassword(u.password)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/12 px-2 py-1 font-mono text-xs font-bold text-amber-600 hover:bg-amber-500/20 dark:text-amber-300"
                        title="Şifreyi Kopyala"
                      >
                        <Key size={11} />
                        <span>{u.password || '123456'}</span>
                        <Copy size={11} />
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {u.role === 'student' && (
                          <button
                            type="button"
                            onClick={() => openStudentWorkspace(u.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/12 px-2.5 py-1.5 text-xs font-extrabold text-indigo-600 hover:bg-indigo-500 hover:text-white dark:text-indigo-300"
                          >
                            <Compass size={12} /> Çalışma Alanı
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenModal(u)}
                          className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1.5 text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-indigo-500"
                          title="Düzenle"
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTarget(u)}
                          className="cursor-pointer rounded-xl border border-rose-500/25 bg-rose-500/10 p-1.5 text-rose-600 hover:bg-rose-500 hover:text-white"
                          title="Kullanıcıyı Sil"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingUserId ? 'Kullanıcı Bilgilerini Düzenle' : 'Yeni Kullanıcı Oluştur'}
        icon={editingUserId ? Edit : Plus}
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
            >
              İptal
            </button>
            <button
              type="submit"
              form="admin-user-form"
              className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-black text-white"
            >
              Kaydet
            </button>
          </>
        }
      >
        <form id="admin-user-form" onSubmit={handleSave} className="flex flex-col gap-3">
          <div>
            <label className="mb-1 block text-xs font-black text-[var(--color-text-muted)]">Ad Soyad</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-black text-[var(--color-text-muted)]">E-Posta</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-black text-[var(--color-text-muted)]">Rol</label>
              <select
                value={formData.role}
                onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              >
                <option value="student">Öğrenci</option>
                <option value="teacher">Öğretmen</option>
                <option value="admin">Yönetici</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-black text-[var(--color-text-muted)]">Şifre</label>
              <input
                type="text"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 font-mono text-sm font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {formData.role === 'student' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-black text-[var(--color-text-muted)]">Sınıf</label>
                <select
                  value={formData.gradeId}
                  onChange={(e) => setFormData({ ...formData, gradeId: e.target.value })}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                >
                  {(curData?.grades || []).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-black text-[var(--color-text-muted)]">Atanan Öğretmen</label>
                <select
                  value={formData.teacherId}
                  onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-sm font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                >
                  <option value="">Atanmamış</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(confirmDeleteTarget)}
        onClose={() => setConfirmDeleteTarget(null)}
        title="Kullanıcıyı Sil"
        icon={Shield}
        iconGradient="from-rose-500 to-red-600"
        maxWidth="max-w-md"
        footer={
          <>
            <button
              type="button"
              onClick={() => setConfirmDeleteTarget(null)}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
            >
              Vazgeç
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!confirmDeleteTarget) return;
                await deleteUser(confirmDeleteTarget.id);
                showToast(`${confirmDeleteTarget.name} silindi`, 'info');
                setConfirmDeleteTarget(null);
              }}
              className="cursor-pointer rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white"
            >
              Evet, Sil
            </button>
          </>
        }
      >
        <p className="text-sm font-semibold text-[var(--color-text)]">
          <strong>{confirmDeleteTarget?.name}</strong> hesabını kalıcı olarak silmek istiyor musunuz?
        </p>
      </Modal>
    </div>
  );
}
