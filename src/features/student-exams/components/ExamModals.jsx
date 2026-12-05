import React, { useEffect } from 'react';
import { X, Plus, ClipboardList } from 'lucide-react';

export function ManualMockModal({
  open,
  onClose,
  editingMockId,
  netRule,
  onNetRuleChange,
  newManualMock,
  setNewManualMock,
  newSubjectName,
  setNewSubjectName,
  onAddSubject,
  onUpdateScore,
  onRemoveSubject,
  totals,
  onSave
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-[var(--color-surface)] border border-[var(--color-border)] rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="m-0 text-base sm:text-lg font-extrabold text-[var(--color-text)]">
              {editingMockId ? 'Deneme Sonucunu Düzenle' : 'Manuel Deneme Sonucu Ekle'}
            </h2>
            <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
              Fiziki sınav veya dershanede girilen denemenin sonuçlarını kaydet
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSave} className="flex flex-col gap-3.5">
          <div className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-xl p-3">
            <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
              Net Hesaplama Kuralı
            </label>
            <select
              value={netRule}
              onChange={onNetRuleChange}
              className="w-full px-3 py-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs font-bold outline-none cursor-pointer"
            >
              <option value="4">4 Yanlış → 1 Doğruyu Götürür (YKS/TYT)</option>
              <option value="3">3 Yanlış → 1 Doğruyu Götürür (LGS)</option>
              <option value="0">Yanlışlar Götürmez</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
                Deneme Adı
              </label>
              <input
                required
                type="text"
                placeholder="Örn: Özdebir TYT 1"
                value={newManualMock.title}
                onChange={(e) => setNewManualMock((p) => ({ ...p, title: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
                Tarih
              </label>
              <input
                required
                type="date"
                value={newManualMock.date}
                onChange={(e) => setNewManualMock((p) => ({ ...p, date: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
              Ders Ekle
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ders adı (Türkçe, Matematik…)"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    onAddSubject();
                  }
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs outline-none"
              />
              <button
                type="button"
                onClick={onAddSubject}
                className="px-3.5 py-2 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30 text-xs font-extrabold cursor-pointer"
              >
                Ekle
              </button>
            </div>
          </div>

          {Object.keys(newManualMock.subjects).length > 0 && (
            <div className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-2xl p-3 flex flex-col gap-2">
              <div className="grid grid-cols-[2.2fr_1fr_1fr_1fr_1fr_28px] gap-1.5 text-[10px] font-extrabold text-[var(--color-text-muted)] text-center uppercase">
                <div className="text-left">Ders</div>
                <div>D</div>
                <div>Y</div>
                <div>B</div>
                <div>Net</div>
                <div />
              </div>

              {Object.entries(newManualMock.subjects).map(([sName, scores]) => (
                <div
                  key={sName}
                  className="grid grid-cols-[2.2fr_1fr_1fr_1fr_1fr_28px] gap-1.5 items-center"
                >
                  <span className="text-xs font-bold text-[var(--color-text)] truncate">
                    {sName}
                  </span>
                  {['d', 'y', 'b'].map((f) => (
                    <input
                      key={f}
                      type="number"
                      placeholder="0"
                      value={scores[f]}
                      onChange={(e) => onUpdateScore(sName, f, e.target.value)}
                      className="px-1 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] text-xs font-bold text-center outline-none min-w-0"
                    />
                  ))}
                  <input
                    type="number"
                    step="0.25"
                    placeholder="Net"
                    value={scores.net}
                    onChange={(e) => onUpdateScore(sName, 'net', e.target.value)}
                    className="px-1 py-1 rounded-lg border border-sky-500/50 bg-sky-500/10 text-sky-600 dark:text-sky-400 text-xs font-extrabold text-center outline-none min-w-0"
                  />
                  <button
                    type="button"
                    onClick={() => onRemoveSubject(sName)}
                    className="w-7 h-7 rounded-lg bg-rose-500/15 text-rose-500 flex items-center justify-center cursor-pointer"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}

              <div className="grid grid-cols-[2.2fr_1fr_1fr_1fr_1fr_28px] gap-1.5 pt-2 mt-1 border-t border-dashed border-[var(--color-border)] text-xs font-black text-center">
                <div className="text-left text-[var(--color-text)]">TOPLAM</div>
                <div className="text-emerald-500">{totals.totalMockD}</div>
                <div className="text-rose-500">{totals.totalMockY}</div>
                <div className="text-[var(--color-text-muted)]">{totals.totalMockB}</div>
                <div className="text-violet-600 dark:text-violet-400">
                  {totals.totalMockNet.toFixed(2)}
                </div>
                <div />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs sm:text-sm font-extrabold cursor-pointer shadow-sm inline-flex items-center justify-center gap-1.5"
          >
            <ClipboardList size={15} /> {editingMockId ? 'Güncelle' : 'Sonucu Kaydet'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function AddExamBookModal({ open, onClose, newBook, setNewBook, isSaving, onSave }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md max-h-[90vh] overflow-y-auto bg-[var(--color-surface)] border border-[var(--color-border)] rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="m-0 text-base sm:text-lg font-extrabold text-[var(--color-text)]">
              Kendi Denemeni Ekle
            </h2>
            <p className="m-0 text-xs font-semibold text-[var(--color-text-muted)]">
              Fiziki deneme kitabını kaydet ve takip et
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div>
          <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
            Deneme Adı
          </label>
          <input
            type="text"
            placeholder="Örn: 1. Türkiye Geneli Denemesi"
            value={newBook.title}
            onChange={(e) => setNewBook((p) => ({ ...p, title: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
            Yayın / Tür
          </label>
          <input
            type="text"
            placeholder="Örn: Özdebir TYT"
            value={newBook.publisher}
            onChange={(e) => setNewBook((p) => ({ ...p, publisher: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-xs font-extrabold text-[var(--color-text)] pb-1 border-b border-[var(--color-border)]">
            Dersler / Bölümler
          </label>
          {newBook.subjects.map((subj, idx) => (
            <div key={subj.id} className="flex items-center gap-1.5">
              <input
                type="text"
                placeholder={`Ders ${idx + 1}`}
                value={subj.name}
                onChange={(e) => {
                  const s = [...newBook.subjects];
                  s[idx] = { ...s[idx], name: e.target.value };
                  setNewBook({ ...newBook, subjects: s });
                }}
                className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs outline-none"
              />
              <input
                type="number"
                min="1"
                title="Test Sayısı"
                value={subj.testCount}
                onChange={(e) => {
                  const s = [...newBook.subjects];
                  s[idx] = { ...s[idx], testCount: Number(e.target.value) };
                  setNewBook({ ...newBook, subjects: s });
                }}
                className="w-14 px-1.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold text-center outline-none"
              />
              <input
                type="number"
                min="1"
                title="Soru/Test"
                value={subj.questionsPerTest}
                onChange={(e) => {
                  const s = [...newBook.subjects];
                  s[idx] = { ...s[idx], questionsPerTest: Number(e.target.value) };
                  setNewBook({ ...newBook, subjects: s });
                }}
                className="w-14 px-1.5 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold text-center outline-none"
              />
              <button
                type="button"
                disabled={newBook.subjects.length <= 1}
                onClick={() =>
                  setNewBook({
                    ...newBook,
                    subjects: newBook.subjects.filter((_, i) => i !== idx)
                  })
                }
                className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-500 disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <X size={13} />
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={() =>
              setNewBook((p) => ({
                ...p,
                subjects: [
                  ...p.subjects,
                  { id: `sub_${Date.now()}`, name: '', testCount: 20, questionsPerTest: 20 }
                ]
              }))
            }
            className="w-full py-2 rounded-xl border border-dashed border-sky-500/50 bg-sky-500/10 text-sky-600 dark:text-sky-400 text-xs font-extrabold cursor-pointer flex items-center justify-center gap-1"
          >
            <Plus size={13} /> Yeni Ders Ekle
          </button>
        </div>

        <button
          type="button"
          disabled={
            isSaving ||
            !newBook.title ||
            !newBook.publisher ||
            newBook.subjects.every((s) => !s.name)
          }
          onClick={onSave}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs sm:text-sm font-extrabold cursor-pointer disabled:opacity-50"
        >
          {isSaving ? '⏳ Oluşturuluyor…' : '📚 Denemeyi Ekle'}
        </button>
      </div>
    </div>
  );
}
