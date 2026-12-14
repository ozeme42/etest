import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, CheckCircle2, ClipboardCheck, Clock, Eye, Plus, Search, Target, Trash2 } from 'lucide-react';
import { showToast } from '../../../components/ui/Toast';
import { getSubmissionScorePct } from '../../../utils/scoreHelpers';

export default function WorkspaceHomeworksTab({
  selectedStudent,
  currentUser,
  studentHomeworks,
  studentSubs,
  tests,
  books,
  addHomework,
  deleteHomework,
  onOpenOperationsHomeworks,
  defaultOpenComposer = false
}) {
  const navigate = useNavigate();
  const [showComposer, setShowComposer] = useState(defaultOpenComposer);
  const [hwFilter, setHwFilter] = useState('all');
  const [hwSearch, setHwSearch] = useState('');
  const [hwType, setHwType] = useState('test');
  const [hwTestId, setHwTestId] = useState('');
  const [hwBookId, setHwBookId] = useState('');
  const [hwTitle, setHwTitle] = useState('');
  const [hwSubject, setHwSubject] = useState('Genel');
  const [hwDueDate, setHwDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().split('T')[0];
  });
  const [hwDescription, setHwDescription] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const enriched = useMemo(() => {
    const nowMs = Date.now();
    return studentHomeworks.map((hw) => {
      const matchedSub = studentSubs.find(
        (s) => String(s.homeworkId) === String(hw.id) || (hw.testId && String(s.testId) === String(hw.testId))
      );
      const isDone = Boolean(matchedSub);
      const dueMs = hw.dueDate ? new Date(hw.dueDate).getTime() : null;
      const isOverdue = !isDone && Boolean(dueMs && dueMs < nowMs);
      const scorePct = matchedSub ? getSubmissionScorePct(matchedSub) : null;
      return { hw, isDone, isOverdue, scorePct, matchedSub };
    });
  }, [studentHomeworks, studentSubs]);

  const completedCount = enriched.filter((x) => x.isDone).length;
  const overdueCount = enriched.filter((x) => x.isOverdue).length;

  const filtered = useMemo(() => {
    const q = hwSearch.trim().toLowerCase();
    return enriched.filter(({ hw, isDone, isOverdue }) => {
      if (hwFilter === 'pending' && isDone) return false;
      if (hwFilter === 'done' && !isDone) return false;
      if (hwFilter === 'overdue' && !isOverdue) return false;
      if (q) {
        const hay = `${hw.title || ''} ${hw.subject || ''} ${hw.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enriched, hwFilter, hwSearch]);

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedStudent) return;
    let resolvedTitle = hwTitle.trim();
    let resolvedSubject = hwSubject || 'Genel';
    let payloadExtra = {};

    if (hwType === 'test') {
      const t = tests.find((item) => String(item.id) === String(hwTestId));
      if (!t) {
        showToast('Lütfen listeden bir test seçin', 'error');
        return;
      }
      resolvedTitle = resolvedTitle || t.title;
      resolvedSubject = t.subject || resolvedSubject;
      payloadExtra = { testId: t.id, type: 'test' };
    } else if (hwType === 'book') {
      const b = books.find((item) => String(item.id) === String(hwBookId));
      if (!b) {
        showToast('Lütfen listeden bir kitap seçin', 'error');
        return;
      }
      resolvedTitle = resolvedTitle || `${b.title} Çalışması`;
      resolvedSubject = b.subject || resolvedSubject;
      payloadExtra = { bookId: b.id, type: 'book' };
    } else {
      if (!resolvedTitle) {
        showToast('Lütfen görev başlığı girin', 'error');
        return;
      }
      payloadExtra = { type: 'custom' };
    }

    setIsCreating(true);
    try {
      await addHomework({
        title: resolvedTitle,
        subject: resolvedSubject,
        description: hwDescription.trim(),
        dueDate: hwDueDate || null,
        teacherId: currentUser?.id || 'teacher_1',
        studentId: selectedStudent.id,
        targetType: 'student',
        targetId: selectedStudent.id,
        targetStudentIds: [selectedStudent.id],
        ...payloadExtra
      });
      setHwTitle('');
      setHwDescription('');
      setShowComposer(false);
      showToast(`"${resolvedTitle}" ödevi ${selectedStudent.name} için atandı`, 'success');
    } catch {
      showToast('Ödev atanırken hata oluştu', 'error');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="rounded-[24px] border border-[var(--color-border)] bg-[var(--color-surface)]/92 p-5 shadow-sm backdrop-blur-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-[var(--color-text)]">
            {selectedStudent.name} — Ödev Yönetimi ({studentHomeworks.length})
          </h2>
          <p className="text-xs font-semibold text-[var(--color-text-muted)]">
            Doğrudan bu öğrenciye yeni test, kitap veya çalışma görevi atayın ve sonuçlarını yönetin.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowComposer((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-2 text-xs font-black text-white shadow-sm"
          >
            <Plus size={14} /> {showComposer ? 'Formu Kapat' : 'Bu Öğrenciye Ödev Ata'}
          </button>
          <button
            type="button"
            onClick={onOpenOperationsHomeworks}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-extrabold text-[var(--color-text)] hover:border-indigo-400"
          >
            <ClipboardCheck size={14} /> Toplu Sınıf Ödevi
          </button>
        </div>
      </div>

      {showComposer && (
        <form
          onSubmit={handleAssign}
          className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-indigo-500/30 bg-indigo-500/6 p-4 md:grid-cols-2"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
              Ödev Kaynağı
            </label>
            <div className="flex gap-1.5">
              {[
                { id: 'test', label: 'Soru Bankası Testi' },
                { id: 'book', label: 'Takip Kitabı' },
                { id: 'custom', label: 'Özel Çalışma' }
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setHwType(opt.id)}
                  className={`flex-1 cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                    hwType === opt.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {hwType === 'test' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                Test Seçin
              </label>
              <select
                value={hwTestId}
                onChange={(e) => setHwTestId(e.target.value)}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              >
                <option value="">-- Test Seçiniz ({tests.length}) --</option>
                {tests.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.subject || 'Genel'})
                  </option>
                ))}
              </select>
            </div>
          )}

          {hwType === 'book' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                Kitap Seçin
              </label>
              <select
                value={hwBookId}
                onChange={(e) => setHwBookId(e.target.value)}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              >
                <option value="">-- Kitap Seçiniz ({books.length}) --</option>
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title} ({b.publisher || b.subject || ''})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
              Ödev Başlığı {hwType !== 'custom' && '(İsteğe Bağlı)'}
            </label>
            <input
              type="text"
              value={hwTitle}
              onChange={(e) => setHwTitle(e.target.value)}
              placeholder={hwType === 'custom' ? 'Örn: 50 Paragraf Sorusu Çözümü' : 'Seçilen içerik adı kullanılır'}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
              Son Teslim Tarihi
            </label>
            <input
              type="date"
              value={hwDueDate}
              onChange={(e) => setHwDueDate(e.target.value)}
              className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>

          {hwType === 'custom' && (
            <div className="flex flex-col gap-1.5">
              <label className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                Ders Adı
              </label>
              <input
                type="text"
                value={hwSubject}
                onChange={(e) => setHwSubject(e.target.value)}
                placeholder="Türkçe, Matematik, Fen Bilimleri..."
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>
          )}

          <div className="flex flex-col gap-1.5 md:col-span-2">
            <label className="text-[11px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
              Öğrenciye Yönerge / Not
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={hwDescription}
                onChange={(e) => setHwDescription(e.target.value)}
                placeholder="Örn: Süre tutarak çöz ve yapamadığın soruları hata defterine ekle"
                className="min-w-[220px] flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={isCreating}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-black text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                <Check size={14} /> {isCreating ? 'Atanıyor...' : 'Öğrenciye Ata'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-[var(--color-border)] pt-3.5">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'Tümü', count: studentHomeworks.length },
            { id: 'pending', label: 'Bekleyen', count: studentHomeworks.length - completedCount },
            { id: 'overdue', label: 'Geciken', count: overdueCount },
            { id: 'done', label: 'Tamamlanan', count: completedCount }
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setHwFilter(f.id)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                hwFilter === f.id
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)]'
              }`}
            >
              {f.label} ({f.count})
            </button>
          ))}
        </div>
        <div className="relative min-w-[200px]">
          <Search size={13} className="absolute top-1/2 left-3 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="text"
            value={hwSearch}
            onChange={(e) => setHwSearch(e.target.value)}
            placeholder="Ödev başlığı veya ders ara..."
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-1.5 pr-3 pl-8 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="py-8 text-center text-sm font-semibold text-[var(--color-text-muted)]">
          Seçili filtreye uygun ödev bulunamadı.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map(({ hw, isDone, isOverdue, scorePct, matchedSub }) => (
            <div
              key={hw.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/70 p-3.5"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-black text-[var(--color-text)]">
                    {hw.title || 'Ödev'}
                  </span>
                  {hw.subject && (
                    <span className="shrink-0 rounded-md bg-indigo-500/12 px-1.5 py-0.5 text-[10px] font-black text-indigo-600 dark:text-indigo-300">
                      {hw.subject}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--color-text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} />
                    {hw.dueDate ? `Son: ${new Date(hw.dueDate).toLocaleDateString('tr-TR')}` : 'Süresiz'}
                  </span>
                  {hw.description && <span className="max-w-[200px] truncate">· {hw.description}</span>}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-black ${
                    isDone
                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300'
                      : isOverdue
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {isDone ? <CheckCircle2 size={13} /> : <Target size={13} />}
                  {isDone ? (scorePct !== null ? `%${scorePct}` : 'Tamamlandı') : isOverdue ? 'Gecikmiş' : 'Bekliyor'}
                </span>
                {matchedSub && (
                  <button
                    type="button"
                    onClick={() => navigate(`/review/${matchedSub.id}`)}
                    className="cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] p-1.5 text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-indigo-500"
                    title="Çözüm Detayını İncele"
                  >
                    <Eye size={13} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={async () => {
                    await deleteHomework(hw.id);
                    showToast(`"${hw.title}" ödevi kaldırıldı`, 'success');
                  }}
                  className="cursor-pointer rounded-lg border border-rose-500/25 bg-rose-500/10 p-1.5 text-rose-600 hover:bg-rose-500 hover:text-white dark:text-rose-300"
                  title="Ödevi Sil"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
