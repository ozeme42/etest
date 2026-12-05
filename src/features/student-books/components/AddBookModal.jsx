import React, { useState } from 'react';
import { X, Plus, BookOpen } from 'lucide-react';

/**
 * Clean v2 modal allowing a student to add their own physical question-bank book.
 */
export default function AddBookModal({ isOpen, onClose, defaultOptionCount = 4, onSave }) {
  const [newBook, setNewBook] = useState({
    title: '',
    publisher: '',
    optionCount: defaultOptionCount,
    subjects: [{ id: 'sub_1', name: '', testCount: 20, questionsPerTest: 20 }]
  });
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const canSave = !isSaving && newBook.title.trim() && newBook.publisher.trim() && newBook.subjects.some((s) => s.name.trim());

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSave) return;
    setIsSaving(true);
    try {
      const ok = await onSave(newBook);
      if (ok) {
        setNewBook({
          title: '',
          publisher: '',
          optionCount: defaultOptionCount,
          subjects: [{ id: 'sub_1', name: '', testCount: 20, questionsPerTest: 20 }]
        });
        onClose();
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[90vh] w-full max-w-lg flex-col gap-4 overflow-y-auto rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm">
              <BookOpen size={18} />
            </span>
            <div>
              <h2 className="text-lg font-black text-[var(--color-text)]">Kendi Kitabını Ekle</h2>
              <p className="text-xs text-[var(--color-text-muted)]">Çalışmak istediğin soru bankasını haritana ekle</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
          >
            <X size={17} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-extrabold text-[var(--color-text)]">Kitap Adı</label>
            <input
              type="text"
              value={newBook.title}
              onChange={(e) => setNewBook((p) => ({ ...p, title: e.target.value }))}
              placeholder="Örn: 5. Sınıf Matematik Soru Bankası"
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-extrabold text-[var(--color-text)]">Yayınevi</label>
            <input
              type="text"
              value={newBook.publisher}
              onChange={(e) => setNewBook((p) => ({ ...p, publisher: e.target.value }))}
              placeholder="Örn: Bumerang / Hız Yayınları"
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-sm font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-extrabold text-[var(--color-text)]">Seçenek Sayısı</label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { val: 4, label: '4 Seçenek (A-D)', sub: 'Ortaokul / LGS' },
                { val: 5, label: '5 Seçenek (A-E)', sub: 'Lise / YKS' }
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setNewBook((p) => ({ ...p, optionCount: opt.val }))}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    newBook.optionCount === opt.val
                      ? 'border-indigo-500 bg-indigo-500/12'
                      : 'border-[var(--color-border)] bg-[var(--color-bg)]'
                  }`}
                >
                  <p className="text-xs font-extrabold text-[var(--color-text)]">{opt.label}</p>
                  <p className="text-[10px] font-semibold text-[var(--color-text-muted)]">{opt.sub}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-extrabold text-[var(--color-text)]">Dersler / Bölümler</label>
              <span className="text-[10px] font-bold text-[var(--color-text-muted)]">Ders · Test · Soru</span>
            </div>
            <div className="space-y-2">
              {newBook.subjects.map((subj, idx) => (
                <div key={subj.id} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={subj.name}
                    placeholder={`Ders ${idx + 1}`}
                    onChange={(e) => {
                      const next = [...newBook.subjects];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setNewBook((p) => ({ ...p, subjects: next }));
                    }}
                    className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                  />
                  <input
                    type="number"
                    min="1"
                    value={subj.testCount}
                    title="Test Sayısı"
                    onChange={(e) => {
                      const next = [...newBook.subjects];
                      next[idx] = { ...next[idx], testCount: Number(e.target.value) };
                      setNewBook((p) => ({ ...p, subjects: next }));
                    }}
                    className="w-16 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 text-center text-xs font-bold text-[var(--color-text)] outline-none"
                  />
                  <input
                    type="number"
                    min="1"
                    value={subj.questionsPerTest}
                    title="Test Başına Soru"
                    onChange={(e) => {
                      const next = [...newBook.subjects];
                      next[idx] = { ...next[idx], questionsPerTest: Number(e.target.value) };
                      setNewBook((p) => ({ ...p, subjects: next }));
                    }}
                    className="w-16 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] py-2 text-center text-xs font-bold text-[var(--color-text)] outline-none"
                  />
                  <button
                    type="button"
                    disabled={newBook.subjects.length <= 1}
                    onClick={() => setNewBook((p) => ({ ...p, subjects: p.subjects.filter((_, i) => i !== idx) }))}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500 disabled:opacity-35"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setNewBook((p) => ({
                    ...p,
                    subjects: [...p.subjects, { id: `sub_${Date.now()}`, name: '', testCount: 20, questionsPerTest: 20 }]
                  }))
                }
                className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-400/50 bg-indigo-500/8 py-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-300"
              >
                <Plus size={14} />
                <span>Yeni Ders Ekle</span>
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={!canSave}
          className="w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 py-3 text-sm font-black text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSaving ? 'Harita Oluşturuluyor...' : 'Kitabı Haritama Ekle'}
        </button>
      </form>
    </div>
  );
}
