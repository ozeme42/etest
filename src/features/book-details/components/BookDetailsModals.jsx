import React from 'react';
import { Check, Save, Settings, Edit3, AlertCircle } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import { BOOK_REASON_DEFS } from '../domain/bookDetailsSelectors';

export function BulkSettingsModal({
  open,
  onClose,
  subjectProgress = [],
  bulkSettings,
  setBulkSettings,
  isSavingBulk,
  onSave
}) {
  return (
    <Modal
      isOpen={!!open}
      onClose={onClose}
      title="Toplu Kitap Test Ayarları & Cevap Anahtarı"
      subtitle="Tüm testlerin soru sayılarını ve seri cevap anahtarlarını tek ekrandan güncelleyin"
      icon={Settings}
      iconGradient="from-indigo-500 to-violet-600"
      maxWidth="max-w-3xl"
      footer={
        <div className="flex justify-end gap-2 w-full">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-extrabold text-[var(--color-text)] cursor-pointer hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            İptal
          </button>
          <button
            type="button"
            disabled={isSavingBulk}
            onClick={onSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60 shadow-sm"
          >
            <Save size={14} /> {isSavingBulk ? 'Kaydediliyor...' : 'Tümünü Kaydet'}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {subjectProgress.map((subj) => (
            <div
              key={subj.id}
              className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-2xl p-4 flex flex-col gap-2.5"
            >
              <h4 className="m-0 text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                {subj.name}
              </h4>
              {subj.tests.map((t) => {
                const entry = bulkSettings[t.id] || {
                  questionCount: t.questionCount || 20,
                  answerKeyString: ''
                };
                return (
                  <div
                    key={t.id}
                    className="grid grid-cols-1 sm:grid-cols-[1.5fr_90px_2fr] gap-2 items-center bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-2.5"
                  >
                    <span className="text-xs font-extrabold text-[var(--color-text)] truncate">
                      {t.name}
                    </span>
                    <input
                      type="number"
                      min="1"
                      max="200"
                      value={entry.questionCount}
                      onChange={(e) =>
                        setBulkSettings((prev) => ({
                          ...prev,
                          [t.id]: { ...entry, questionCount: Number(e.target.value) }
                        }))
                      }
                      className="px-2 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold text-center outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Örn: ABCDABCD..."
                      value={entry.answerKeyString}
                      onChange={(e) =>
                        setBulkSettings((prev) => ({
                          ...prev,
                          [t.id]: { ...entry, answerKeyString: e.target.value }
                        }))
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-mono outline-none"
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
    </Modal>
  );
}

export function SingleTestEditModal({
  open,
  editingTest,
  onClose,
  editTestFormData,
  setEditTestFormData,
  onSave
}) {
  const startQ = Number(editTestFormData.startQuestionNumber) || 1;
  const isOe = !!(editingTest?.isOpenEnded || editingTest?.questionType === 'acik_uclu');

  return (
    <Modal
      isOpen={!!(open && editingTest)}
      onClose={onClose}
      title="Test Ayarlarını Düzenle"
      subtitle={editingTest?.name || ''}
      icon={Edit3}
      iconGradient="from-sky-500 to-indigo-600"
      maxWidth="max-w-lg"
      footer={
        <div className="flex justify-end gap-2 w-full">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-xs font-extrabold text-[var(--color-text)] cursor-pointer hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            İptal
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-extrabold cursor-pointer shadow-sm"
          >
            Kaydet
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">

        <div>
          <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
            Test Adı
          </label>
          <input
            type="text"
            value={editTestFormData.name}
            onChange={(e) => setEditTestFormData((p) => ({ ...p, name: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
              İlk Soru No
            </label>
            <input
              type="number"
              min="1"
              max="1000"
              value={editTestFormData.startQuestionNumber || 1}
              onChange={(e) =>
                setEditTestFormData((p) => ({
                  ...p,
                  startQuestionNumber: parseInt(e.target.value, 10) || 1
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
              Soru Sayısı
            </label>
            <input
              type="number"
              min="1"
              max="100"
              value={editTestFormData.questionCount}
              onChange={(e) =>
                setEditTestFormData((p) => ({
                  ...p,
                  questionCount: parseInt(e.target.value, 10) || 0
                }))
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
            PDF Linki (İsteğe Bağlı)
          </label>
          <input
            type="url"
            value={editTestFormData.pdfUrl || ''}
            onChange={(e) => setEditTestFormData((p) => ({ ...p, pdfUrl: e.target.value }))}
            placeholder="https://drive.google.com/... veya PDF URL"
            className="w-full px-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-extrabold text-[var(--color-text)] mb-1">
            📅 Hedef / Bitirme Tarihi
          </label>
          <input
            type="date"
            value={editTestFormData.dueDate || ''}
            onChange={(e) => setEditTestFormData((p) => ({ ...p, dueDate: e.target.value }))}
            className="w-full px-3 py-2 rounded-xl border border-indigo-500/50 bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs font-bold outline-none"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label className="text-xs font-extrabold text-[var(--color-text)]">
              Cevap Anahtarı
            </label>
            <input
              type="text"
              placeholder="Toplu Gir (ABC...)"
              onChange={(e) => {
                const newKey = { ...editTestFormData.answerKey };
                e.target.value
                  .replace(/[^A-Ea-e]/g, '')
                  .toUpperCase()
                  .split('')
                  .forEach((char, idx) => {
                    if (idx < editTestFormData.questionCount) {
                      newKey[startQ + idx] = char;
                      newKey[String(startQ + idx)] = char;
                    }
                  });
                setEditTestFormData((p) => ({ ...p, answerKey: newKey }));
              }}
              className="w-36 px-2.5 py-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-hover)] text-[var(--color-text)] text-xs outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto p-2.5 rounded-xl bg-[var(--color-surface-hover)] border border-[var(--color-border)]">
            {Array.from({ length: editTestFormData.questionCount }).map((_, i) => {
              const qNum = startQ + i;
              const val =
                editTestFormData.answerKey?.[qNum] ??
                editTestFormData.answerKey?.[String(qNum)] ??
                '';

              if (isOe) {
                return (
                  <div
                    key={qNum}
                    className="flex items-center gap-2 bg-[var(--color-surface)] px-2.5 py-1.5 rounded-lg border border-[var(--color-border)]"
                  >
                    <span className="text-xs font-extrabold text-[var(--color-text-muted)] w-6">
                      {qNum}.
                    </span>
                    <input
                      type="text"
                      value={val}
                      onChange={(e) =>
                        setEditTestFormData((p) => ({
                          ...p,
                          answerKey: {
                            ...p.answerKey,
                            [qNum]: e.target.value,
                            [String(qNum)]: e.target.value
                          }
                        }))
                      }
                      placeholder="Cevap..."
                      className="flex-1 min-w-0 px-2 py-1 rounded bg-[var(--color-surface-hover)] text-xs font-bold outline-none"
                    />
                  </div>
                );
              }

              return (
                <div
                  key={qNum}
                  className="flex items-center gap-2 bg-[var(--color-surface)] px-2.5 py-1.5 rounded-lg border border-[var(--color-border)]"
                >
                  <span className="text-xs font-extrabold text-[var(--color-text-muted)] w-6">
                    {qNum}.
                  </span>
                  <div className="flex gap-1">
                    {['A', 'B', 'C', 'D', 'E'].map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() =>
                          setEditTestFormData((p) => ({
                            ...p,
                            answerKey: { ...p.answerKey, [qNum]: opt, [String(qNum)]: opt }
                          }))
                        }
                        className={`w-6 h-6 rounded-full text-[11px] font-extrabold cursor-pointer ${
                          val === opt
                            ? 'bg-indigo-600 text-white'
                            : 'bg-[var(--color-surface-hover)] text-[var(--color-text)]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </Modal>
  );
}

export function TestMistakeModal({ mistakeModalTest, onClose, onAssignReason }) {
  const subtitleText = mistakeModalTest
    ? `${mistakeModalTest.subjectName || ''}${mistakeModalTest.topicName ? ` · 🎯 ${mistakeModalTest.topicName}` : ''}`
    : '';

  return (
    <Modal
      isOpen={!!mistakeModalTest}
      onClose={onClose}
      title={mistakeModalTest ? `${mistakeModalTest.testName} (${mistakeModalTest.wrongCount || 0} Yanlış)` : 'Yanlış Analizi'}
      subtitle={subtitleText}
      icon={AlertCircle}
      iconGradient="from-rose-500 to-orange-600"
      maxWidth="max-w-2xl"
      footer={
        <div className="flex items-center justify-between w-full">
          <span className="text-xs font-bold text-[var(--color-text-muted)]">
            Veriler anında kaydedilir.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white text-xs font-extrabold cursor-pointer shadow-sm"
          >
            <Check size={14} /> Tamamla &amp; Kapat
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {(mistakeModalTest?.wrongQuestions || []).map((qItem) => (
            <div
              key={qItem.qNo}
              className="bg-[var(--color-surface-hover)] border border-[var(--color-border)] rounded-2xl p-3.5 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 text-xs font-extrabold">
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white">
                    Soru {qItem.qNo}
                  </span>
                  {qItem.userAnswer && qItem.userAnswer !== '—' && (
                    <span className="text-[var(--color-text-muted)]">
                      Öğrenci: <strong className="text-rose-500">{qItem.userAnswer}</strong> · Doğru:{' '}
                      <strong className="text-emerald-500">{qItem.correctAnswer}</strong>
                    </span>
                  )}
                </div>

                {qItem.reason ? (
                  <button
                    type="button"
                    onClick={() => onAssignReason(mistakeModalTest, qItem.qNo, qItem.reason)}
                    className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 underline cursor-pointer"
                  >
                    ✓ {qItem.rawReason || qItem.reason} (Kaldır)
                  </button>
                ) : (
                  <span className="text-xs font-extrabold text-amber-600 dark:text-amber-400">
                    ⏳ Sebep Seçilmedi
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {BOOK_REASON_DEFS.map((r) => {
                  const isSel = qItem.reason === r.key;
                  return (
                    <button
                      key={r.key}
                      type="button"
                      onClick={() => onAssignReason(mistakeModalTest, qItem.qNo, r.key)}
                      style={{
                        borderColor: r.color,
                        background: isSel ? r.color : 'transparent',
                        color: isSel ? '#ffffff' : r.color
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-extrabold cursor-pointer transition-all"
                    >
                      {isSel && <Check size={12} />}
                      <span>{r.key}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
      </div>
    </Modal>
  );
}
