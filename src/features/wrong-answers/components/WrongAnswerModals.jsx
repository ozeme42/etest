import React, { useEffect } from 'react';
import { Camera, Upload, X, Trash2, Printer, FileSpreadsheet } from 'lucide-react';
import { SUBJECT_CONFIG, getSubjectBadge, isErrorResolved } from '../domain/wrongAnswersSelectors';

export function AddErrorModal({
  open,
  onClose,
  newErrorForm,
  setNewErrorForm,
  onImageUpload,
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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[var(--color-surface)] border border-[var(--color-border)] rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <Camera size={18} />
            </div>
            <h3 className="m-0 text-base font-extrabold text-[var(--color-text)]">
              Hata Defterine Yeni Soru Ekle
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={onSave} className="flex flex-col gap-3">
          <div>
            <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
              Ders *
            </label>
            <select
              value={newErrorForm.subject}
              onChange={(e) => setNewErrorForm((p) => ({ ...p, subject: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none"
            >
              {Object.keys(SUBJECT_CONFIG)
                .filter((k) => k !== 'Tümü')
                .map((subName) => (
                  <option key={subName} value={subName}>
                    {subName}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
              Test / Kitap Adı *
            </label>
            <input
              type="text"
              value={newErrorForm.testTitle}
              onChange={(e) => setNewErrorForm((p) => ({ ...p, testTitle: e.target.value }))}
              placeholder="Örn: 8. Sınıf Soru Bankası Test 3"
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none focus:border-indigo-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
                Ünite / Konu
              </label>
              <input
                type="text"
                value={newErrorForm.topic}
                onChange={(e) => setNewErrorForm((p) => ({ ...p, topic: e.target.value }))}
                placeholder="Örn: Çarpanlar ve Katlar"
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
                Soru No
              </label>
              <input
                type="text"
                value={newErrorForm.questionNo}
                onChange={(e) => setNewErrorForm((p) => ({ ...p, questionNo: e.target.value }))}
                placeholder="Örn: 5"
                className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
              Hata Nedeni *
            </label>
            <select
              value={newErrorForm.reason}
              onChange={(e) => setNewErrorForm((p) => ({ ...p, reason: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none"
            >
              <option value="⚡ İşlem Hatası">⚡ İşlem Hatası</option>
              <option value="⚠️ Dikkat Kaybı">⚠️ Dikkat Kaybı / Yanlış Okuma</option>
              <option value="📖 Formül / Bilgi">📖 Formül / Kural Eksikliği</option>
              <option value="🧠 Konu Eksiği">🧠 Konu Eksiği</option>
              <option value="⏱️ Zaman Yetmedi">⏱️ Zaman Yetmedi</option>
              <option value="💡 Mantık Hatası">💡 Mantık / Yorumlama Hatası</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
              Soru Fotoğrafı
            </label>
            <div className="flex items-center gap-3">
              <label className="flex-1 py-2.5 px-3 rounded-xl border border-dashed border-indigo-400/60 bg-[var(--color-surface-hover)] text-indigo-600 dark:text-indigo-400 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer">
                <Upload size={15} /> Fotoğraf Seç / Çek
                <input
                  type="file"
                  accept="image/*"
                  onChange={onImageUpload}
                  className="hidden"
                />
              </label>
              {newErrorForm.imageUrl && (
                <img
                  src={newErrorForm.imageUrl}
                  alt="Önizleme"
                  className="w-12 h-12 rounded-xl object-cover border border-[var(--color-border)]"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
              Hata Notu &amp; Çözüm İpucu
            </label>
            <textarea
              rows={3}
              value={newErrorForm.note}
              onChange={(e) => setNewErrorForm((p) => ({ ...p, note: e.target.value }))}
              placeholder="Bu soruda neyi yanlış yaptın? Neye dikkat etmelisin?"
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm outline-none resize-y"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-extrabold cursor-pointer"
            >
              İptal
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer shadow-sm"
            >
              Deftere Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ViewErrorModal({ errItem, onClose, onToggleResolved, onDelete }) {
  useEffect(() => {
    if (!errItem) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [errItem, onClose]);

  if (!errItem) return null;

  const badge = getSubjectBadge(errItem.subject);
  const resolved = isErrorResolved(errItem);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-[var(--color-surface)] border border-[var(--color-border)] rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-3 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-lg border text-xs font-extrabold ${badge.pillClass}`}
            >
              {errItem.subject}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-lg text-xs font-extrabold ${
                resolved
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
              }`}
            >
              {resolved ? '✅ Pekiştirildi' : '⏳ Çözülecek'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[var(--color-surface-hover)] text-[var(--color-text-muted)] flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <h3 className="m-0 text-base sm:text-lg font-extrabold text-[var(--color-text)]">
          {errItem.testTitle} {errItem.questionNo ? `— Soru ${errItem.questionNo}` : ''}
        </h3>

        {errItem.reason && (
          <span className="self-start px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 text-xs font-extrabold">
            Hata Nedeni: {errItem.reason}
          </span>
        )}

        {errItem.imageUrl && (
          <div className="w-full max-h-72 rounded-2xl overflow-hidden bg-[var(--color-surface-hover)] border border-[var(--color-border)] flex items-center justify-center">
            <img
              src={errItem.imageUrl}
              alt="Hata Sorusu"
              className="w-full max-h-72 object-contain"
            />
          </div>
        )}

        {errItem.note && (
          <div className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-xl p-3">
            <div className="text-[11px] font-extrabold uppercase text-[var(--color-text-muted)] mb-1">
              Öğrenci Notu
            </div>
            <p className="m-0 text-xs sm:text-sm text-[var(--color-text)] leading-relaxed">
              {errItem.note}
            </p>
          </div>
        )}

        <div className="flex gap-2 pt-2">
          <button
            type="button"
            onClick={(e) => onToggleResolved(errItem, e)}
            className={`flex-1 py-2.5 rounded-xl text-white text-xs font-extrabold cursor-pointer ${
              resolved
                ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                : 'bg-gradient-to-r from-emerald-500 to-teal-600'
            }`}
          >
            {resolved ? '⏳ Çözüleceklere Geri Al' : '✅ Pekiştirildi Olarak İşaretle'}
          </button>
          <button
            type="button"
            onClick={(e) => onDelete(errItem.id, e)}
            className="inline-flex items-center gap-1 px-4 py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-extrabold cursor-pointer"
          >
            <Trash2 size={14} /> Sil
          </button>
        </div>
      </div>
    </div>
  );
}

export function PrintBookletModal({
  open,
  onClose,
  activeStudent,
  selectedBook,
  bookSequentialMistakes = [],
  onExportCSV
}) {
  if (!open) return null;

  return (
    <div
      className="print-modal-overlay fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="no-print px-5 py-3.5 bg-[var(--color-surface-hover)] border-b border-[var(--color-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center">
              <Printer size={18} />
            </div>
            <div>
              <div className="text-sm font-extrabold text-[var(--color-text)]">
                📖 Kitap Yanlışları Çalışma Fasikülü
              </div>
              <div className="text-xs text-[var(--color-text-muted)]">
                {activeStudent?.name} · {selectedBook?.title || 'Seçili Kitap'} (
                {bookSequentialMistakes.length} Soru)
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-extrabold cursor-pointer"
            >
              <FileSpreadsheet size={14} /> Excel İndir
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer shadow-sm"
            >
              <Printer size={14} /> Yazdır / PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-xl bg-[var(--color-surface)] text-[var(--color-text-muted)] cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div
          id="print-mistakes-booklet"
          className="flex-1 overflow-y-auto p-6 sm:p-8 bg-white text-slate-900"
        >
          <div className="border-b-2 border-slate-900 pb-4 mb-6 flex justify-between items-start gap-4 flex-wrap">
            <div>
              <div className="text-xl font-black text-slate-900">E-TEST PLATFORMU</div>
              <div className="text-base font-extrabold text-indigo-600">
                KİŞİYE ÖZEL HATA VE PEKİŞTİRME FASİKÜLÜ
              </div>
              <div className="text-sm text-slate-600 mt-1">
                Kitap: <strong>{selectedBook?.title || 'Kitap'}</strong>
              </div>
            </div>
            <div className="text-right text-xs text-slate-600">
              <div>
                Öğrenci: <strong className="text-slate-900">{activeStudent?.name}</strong>
              </div>
              <div>
                Tarih: <strong>{new Date().toLocaleDateString('tr-TR')}</strong>
              </div>
              <span className="inline-block mt-1 px-2 py-0.5 rounded bg-rose-100 text-rose-700 font-extrabold">
                Toplam {bookSequentialMistakes.length} Soru
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-5">
            {bookSequentialMistakes.map((item, qIdx) => (
              <div
                key={`print_${item.subId}_${item.qNum}_${qIdx}`}
                className="border border-slate-300 rounded-xl p-4 break-inside-avoid bg-white"
              >
                <div className="flex justify-between items-center border-b border-slate-200 pb-2 mb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-600 text-white text-xs font-black">
                      #{qIdx + 1}
                    </span>
                    <span className="text-sm font-extrabold text-slate-800">
                      {item.testName} · Soru {item.qNum}
                    </span>
                  </div>
                  <div className="flex gap-1.5 text-xs font-extrabold">
                    <span
                      className={`px-2 py-0.5 rounded ${
                        item.isWrong ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {item.isWrong ? `Öğrenci: ${item.userAnswer}` : 'Öğrenci: Boş'}
                    </span>
                    {item.correctAnswer && (
                      <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
                        Doğru: {item.correctAnswer}
                      </span>
                    )}
                  </div>
                </div>
                {item.questionText && (
                  <p className="m-0 text-sm text-slate-800 mb-2">{item.questionText}</p>
                )}
                {item.imageUrl && (
                  <img
                    src={item.imageUrl}
                    alt={`Soru ${item.qNum}`}
                    className="max-h-72 object-contain mx-auto"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
