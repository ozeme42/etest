import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, Plus, Trash2, Sparkles, X, Layers, ListPlus, Camera, FileText } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import BookPhotoImportPanel from './BookPhotoImportPanel';
import { buildBookPayloadFromTree } from '../../../services/bookPhotoImportService';
import { parseAnswerKeyString } from '../../book-management/constants/bookHelpers';

const makeSubjectRow = (name = '', testCount = 15, questionsPerTest = 12) => ({
  id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  name,
  testCount,
  questionsPerTest,
  answerKeysText: ''
});

export default function AddBookModal({
  isOpen,
  onClose,
  defaultOptionCount = 4,
  gradeSubjectNames = [],
  initialMode = 'quick',
  onSave
}) {
  const { currentUser } = useAuth();
  const [entryMode, setEntryMode] = useState(initialMode); // 'quick' | 'photo' | 'tree-text'
  const [title, setTitle] = useState('');
  const [publisher, setPublisher] = useState('');
  const [optionCount, setOptionCount] = useState(defaultOptionCount);
  const [subjects, setSubjects] = useState([makeSubjectRow('Matematik', 20, 12)]);
  const [treeSubjects, setTreeSubjects] = useState([]);
  const [bulkMode, setBulkMode] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkHint, setBulkHint] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEntryMode(initialMode || 'quick');
      setTitle('');
      setPublisher('');
      setOptionCount(defaultOptionCount);
      setSubjects([makeSubjectRow(gradeSubjectNames[0] || 'Matematik', 20, 12)]);
      setTreeSubjects([]);
      setBulkMode(false);
      setBulkText('');
      setBulkHint('');
      setIsSubmitting(false);
    }
  }, [isOpen, defaultOptionCount, gradeSubjectNames, initialMode]);

  if (!isOpen) return null;

  const handleAddSubject = () => {
    setSubjects((prev) => [...prev, makeSubjectRow('', 15, 12)]);
  };

  const handleRemoveSubject = (idx) => {
    setSubjects((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubjectChange = (idx, field, value) => {
    setSubjects((prev) => prev.map((sub, i) => (i === idx ? { ...sub, [field]: value } : sub)));
  };

  const handleFillGradeSubjects = () => {
    const names =
      Array.isArray(gradeSubjectNames) && gradeSubjectNames.length > 0
        ? gradeSubjectNames
        : ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü'];
    setSubjects(names.map((name) => makeSubjectRow(name, 15, 12)));
    setBulkHint(`${names.length} sınıf dersi satırlara dolduruldu.`);
  };

  const handleApplyBulkText = () => {
    const lines = String(bulkText || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) return;

    const parsed = lines.map((line) => {
      const parts = line.split(/[|,;]+/).map((p) => p.trim()).filter(Boolean);
      const name = parts[0] || line;
      const tCount = Number(parts[1]);
      const qCount = Number(parts[2]);
      return makeSubjectRow(
        name,
        Number.isFinite(tCount) && tCount > 0 ? Math.min(200, tCount) : 15,
        Number.isFinite(qCount) && qCount > 0 ? Math.min(200, qCount) : 12
      );
    });
    setSubjects(parsed);
    setBulkMode(false);
    setBulkText('');
    setBulkHint(`${parsed.length} ders satırı eklendi.`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!title.trim()) return;

    const opt = Number(optionCount) || 4;

    if (entryMode === 'photo' || entryMode === 'tree-text') {
      if (treeSubjects.length === 0) return;
      setIsSubmitting(true);
      try {
        const payload = buildBookPayloadFromTree({
          title: title.trim(),
          publisher: publisher.trim() || 'Kendi Kaynağım',
          optionCount: opt,
          treeSubjects
        });
        await onSave(payload);
        onClose();
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const validSubjects = subjects.filter((s) => s.name.trim() !== '');
    if (validSubjects.length === 0) return;

    setIsSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        publisher: publisher.trim() || 'Kendi Kaynağım',
        optionCount: opt,
        subjects: validSubjects.map((s) => {
          const tCount = Math.max(1, Number(s.testCount) || 10);
          const qCount = Math.max(1, Number(s.questionsPerTest) || 10);
          const keyLines = String(s.answerKeysText || '')
            .split(/[\r\n,;]+/)
            .map((k) => k.trim())
            .filter(Boolean);

          const directTests =
            keyLines.length > 0
              ? Array.from({ length: tCount }, (_, i) => {
                  const rawKey = keyLines[i] || '';
                  const ansMap = rawKey ? parseAnswerKeyString(rawKey, qCount, opt, 1) : undefined;
                  return {
                    id: `t_${s.id}_${i + 1}`,
                    name: `Test ${i + 1}`,
                    questionCount: ansMap && Object.keys(ansMap).length > 0 ? Object.keys(ansMap).length : qCount,
                    ...(ansMap && Object.keys(ansMap).length > 0 ? { answerKey: ansMap } : {})
                  };
                })
              : undefined;

          return {
            ...s,
            name: s.name.trim(),
            testCount: tCount,
            questionsPerTest: qCount,
            ...(directTests ? { directTests } : {})
          };
        })
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const totalTestsPreview =
    entryMode === 'quick'
      ? subjects.reduce((acc, s) => acc + (Number(s.testCount) || 0), 0)
      : treeSubjects.reduce(
          (acc, s) =>
            acc +
            (s.directTests?.length || 0) +
            (s.topics || []).reduce((ta, tp) => ta + (tp.tests?.length || 0), 0),
          0
        );

  const canSubmit =
    Boolean(title.trim()) &&
    (entryMode === 'quick'
      ? subjects.some((s) => s.name.trim() !== '')
      : treeSubjects.length > 0 && totalTestsPreview > 0);

  const modalUi = (
    <div className="fixed inset-0 z-[200000] flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm p-0 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-book-modal-title"
        className="w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] bg-gradient-to-r from-sky-500/10 to-indigo-500/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="add-book-modal-title" className="text-base sm:text-lg font-bold text-[var(--color-text)] truncate">
                Yeni soru bankası ekle
              </h3>
              <p className="text-xs text-[var(--color-text-muted)]">
                Hızlı ders girişi, toplu konu/test metni veya İçindekiler/Çözüm fotoğrafından otomatik algılama
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Pencereyi kapat"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] hover:bg-[var(--color-surface-hover)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto flex-1 space-y-4">
          {/* Entry Mode Selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1.5">
            {[
              { id: 'quick', label: 'Hızlı Ders & Test', icon: Layers },
              { id: 'photo', label: 'Fotoğraftan Algıla (AI)', icon: Camera },
              { id: 'tree-text', label: 'Toplu Konu/Test Metni', icon: FileText }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = entryMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEntryMode(tab.id)}
                  aria-pressed={active}
                  className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5">
                Kitap adı <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Örn: 5. Sınıf Matematik Soru Bankası"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-base sm:text-sm text-[var(--color-text)] focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--color-text-secondary)] mb-1.5">
                Yayın evi
              </label>
              <input
                type="text"
                placeholder="Örn: Hiper Zeka, Arı, Özdebir"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3.5 py-2.5 text-base sm:text-sm text-[var(--color-text)] focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/60 p-3">
            <div>
              <span className="text-xs font-semibold text-[var(--color-text)] block">Seçenek sayısı</span>
              <span className="text-[11px] text-[var(--color-text-muted)]">Ortaokul 4 şık, lise 5 şık</span>
            </div>
            <div className="flex items-center gap-2">
              {[4, 5].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setOptionCount(opt)}
                  aria-pressed={Number(optionCount) === opt}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold border transition-colors ${
                    Number(optionCount) === opt
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-[var(--color-surface)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-surface-hover)]'
                  }`}
                >
                  {opt} Şıklı
                </button>
              ))}
            </div>
          </div>

          {entryMode === 'quick' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-[var(--color-text)]">Dersler, testler ve isteğe bağlı cevap anahtarı</h4>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Toplam {totalTestsPreview} test
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleFillGradeSubjects}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/15"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Sınıf derslerini doldur
                  </button>
                  <button
                    type="button"
                    onClick={() => setBulkMode((prev) => !prev)}
                    aria-expanded={bulkMode}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-semibold text-[var(--color-text-secondary)]"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                    Toplu ders yapıştır
                  </button>
                  <button
                    type="button"
                    onClick={handleAddSubject}
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-sky-500/15 px-3 py-2 text-xs font-semibold text-sky-600 dark:text-sky-300"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Satır ekle
                  </button>
                </div>
              </div>

              {bulkHint && (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {bulkHint}
                </div>
              )}

              {bulkMode && (
                <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-3 space-y-2">
                  <p className="text-xs text-[var(--color-text-secondary)]">
                    Her satıra <strong>Ders | Test Sayısı | Soru/Test</strong> yazın:
                  </p>
                  <textarea
                    rows={4}
                    value={bulkText}
                    onChange={(e) => setBulkText(e.target.value)}
                    placeholder={'Türkçe | 20 | 12\nMatematik | 24 | 10\nFen Bilimleri | 18 | 12'}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-base sm:text-sm text-[var(--color-text)]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setBulkMode(false)}
                      className="min-h-[44px] px-3.5 rounded-xl border border-[var(--color-border)] text-xs font-semibold text-[var(--color-text-muted)]"
                    >
                      İptal
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyBulkText}
                      className="min-h-[44px] px-4 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      Listeye aktar
                    </button>
                  </div>
                </div>
              )}

              <div className="divide-y divide-[var(--color-border)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40">
                {subjects.map((sub, idx) => (
                  <div key={sub.id} className="p-3 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
                      <div className="flex-1 min-w-0">
                        <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">
                          Ders adı
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Örn: Türkçe"
                          value={sub.name}
                          onChange={(e) => handleSubjectChange(idx, 'name', e.target.value)}
                          className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-base sm:text-sm text-[var(--color-text)]"
                        />
                      </div>
                      <div className="grid grid-cols-3 sm:flex items-end gap-2">
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">
                            Test
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="200"
                            value={sub.testCount}
                            onChange={(e) => handleSubjectChange(idx, 'testCount', Number(e.target.value))}
                            className="w-full sm:w-20 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-center text-base sm:text-sm font-semibold text-[var(--color-text)]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[var(--color-text-muted)] mb-1">
                            Soru/Test
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="200"
                            value={sub.questionsPerTest}
                            onChange={(e) => handleSubjectChange(idx, 'questionsPerTest', Number(e.target.value))}
                            className="w-full sm:w-20 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-center text-base sm:text-sm font-semibold text-[var(--color-text)]"
                          />
                        </div>
                        {subjects.length > 1 ? (
                          <button
                            type="button"
                            onClick={() => handleRemoveSubject(idx)}
                            aria-label="Dersi sil"
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-500"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        ) : (
                          <div className="hidden sm:block w-[44px]" />
                        )}
                      </div>
                    </div>

                    <div>
                      <input
                        type="text"
                        value={sub.answerKeysText || ''}
                        onChange={(e) => handleSubjectChange(idx, 'answerKeysText', e.target.value)}
                        placeholder="İsteğe bağlı toplu cevap anahtarları (Test 1, Test 2... sırayla virgül/boşlukla: ABCDABCD, DCBADCBA)"
                        className="w-full min-h-[38px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-mono text-[var(--color-text)]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <BookPhotoImportPanel
              mode={entryMode}
              userId={currentUser?.id}
              optionCount={Number(optionCount) || 4}
              fallbackSubject={gradeSubjectNames[0] || 'Genel'}
              treeSubjects={treeSubjects}
              setTreeSubjects={setTreeSubjects}
              onDetectedBookMeta={(meta) => {
                if (!title.trim() && meta.title) setTitle(meta.title);
                if (!publisher.trim() && meta.publisher) setPublisher(meta.publisher);
              }}
            />
          )}

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pt-3 border-t border-[var(--color-border)]">
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
              <Layers className="w-4 h-4 text-indigo-500" />
              {totalTestsPreview} test (cevap anahtarı girilenler optik, diğerleri hızlı D/Y ile açılır)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none min-h-[44px] px-4 rounded-xl border border-[var(--color-border)] text-sm font-semibold text-[var(--color-text-secondary)]"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={!canSubmit || isSubmitting}
                className="flex-1 sm:flex-none min-h-[44px] px-5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 text-sm font-semibold text-white shadow-md disabled:opacity-50"
              >
                {isSubmitting ? 'Oluşturuluyor...' : 'Kitabı oluştur'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(modalUi, document.body) : modalUi;
}