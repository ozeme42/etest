import React, { useMemo, useState, useEffect } from 'react';
import { BookOpen, Check, Search, Calendar, Pin } from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import { DAYS } from '../../../utils/programHelpers';

export default function AssignSourceModal({
  isOpen,
  onClose,
  theme = null,
  availableBooks = [],
  todayKey = 'Pzt',
  onAssignTests
}) {
  const [selectedBookId, setSelectedBookId] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('all');
  const [searchText, setSearchText] = useState('');
  const [selectedTestIds, setSelectedTestIds] = useState([]);
  const [targetDayKey, setTargetDayKey] = useState(todayKey);
  const [alsoPinToTheme, setAlsoPinToTheme] = useState(false);
  const [showAllSubjects, setShowAllSubjects] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const visibleBooks = useMemo(() => {
    if (!theme || showAllSubjects) return availableBooks;
    const matched = availableBooks.filter((b) =>
      (b.subjectCanons || []).includes(theme.subjectCanon)
    );
    return matched.length > 0 ? matched : availableBooks;
  }, [availableBooks, theme, showAllSubjects]);

  useEffect(() => {
    if (!isOpen) return;
    setSearchText('');
    setSelectedTestIds([]);
    setTargetDayKey(todayKey);
    setAlsoPinToTheme(false);
    setShowAllSubjects(false);
    const first = visibleBooks[0] || availableBooks[0];
    setSelectedBookId(first ? first.id : '');
    setSelectedTopicId('all');
  }, [isOpen, todayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const activeBook = useMemo(
    () => availableBooks.find((b) => b.id === selectedBookId) || null,
    [availableBooks, selectedBookId]
  );

  // When switching book, auto-select the topic currently linked to this theme if present
  useEffect(() => {
    if (!activeBook) {
      setSelectedTopicId('all');
      return;
    }
    if (theme && activeBook.hasTopics) {
      const matchedTopic = activeBook.topics.find((t) => t.targetThemeId === theme.id);
      setSelectedTopicId(matchedTopic ? matchedTopic.id : 'all');
    } else {
      setSelectedTopicId('all');
    }
    setSelectedTestIds([]);
  }, [activeBook?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const candidateTests = useMemo(() => {
    if (!activeBook) return [];
    let list = [];
    if (activeBook.hasTopics && selectedTopicId !== 'all') {
      const tp = activeBook.topics.find((t) => t.id === selectedTopicId);
      list = tp ? tp.tests : [];
    } else {
      list = activeBook.allTests || [];
    }
    const q = searchText.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (t) =>
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.topicName || '').toLowerCase().includes(q)
    );
  }, [activeBook, selectedTopicId, searchText]);

  const toggleTest = (id) => {
    setSelectedTestIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const selectAllUnsolved = () => {
    const unsolved = candidateTests.filter((t) => !t.isCompleted).map((t) => t.id);
    setSelectedTestIds(unsolved);
  };

  const handleConfirm = async () => {
    if (!activeBook || selectedTestIds.length === 0) return;
    setSubmitting(true);
    try {
      const chosenTests = activeBook.allTests.filter((t) => selectedTestIds.includes(t.id));
      await onAssignTests({
        book: activeBook,
        tests: chosenTests,
        targetDayKey,
        theme,
        alsoPinToTheme: Boolean(theme && alsoPinToTheme)
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={theme ? `Kaynak Seç & Ata — ${theme.name}` : 'Kitap & Test Seçerek Ata'}
      subtitle="İstediğin kitabı, konuyu ve testleri seçip seçtiğin güne gönder."
      size="lg"
    >
      <div className="flex flex-col gap-3.5 text-xs">
        {/* Kitap ve Gün seçimi */}
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <div className="mb-1 flex items-center justify-between">
              <label className="text-[11px] font-bold text-[var(--color-text-secondary)]">
                1. Kitap Seç
              </label>
              {theme && (
                <button
                  type="button"
                  onClick={() => setShowAllSubjects((v) => !v)}
                  className="text-[10px] font-bold text-indigo-600 hover:underline dark:text-indigo-300"
                >
                  {showAllSubjects ? 'Sadece bu dersi göster' : 'Tüm kitapları göster'}
                </button>
              )}
            </div>
            <select
              value={selectedBookId}
              onChange={(e) => setSelectedBookId(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text-primary)] outline-none focus:border-indigo-500"
            >
              {visibleBooks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.title} ({b.totalTests} test){b.isExcluded ? ' [Otomatikten Hariç]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 flex items-center gap-1 text-[11px] font-bold text-[var(--color-text-secondary)]">
              <Calendar size={12} /> Hedef Gün
            </label>
            <select
              value={targetDayKey}
              onChange={(e) => setTargetDayKey(e.target.value)}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text-primary)] outline-none focus:border-indigo-500"
            >
              {DAYS.map((d) => (
                <option key={d.key} value={d.key}>
                  {d.long}{d.key === todayKey ? ' (Bugün)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Konu/Bölüm seçimi (varsa) */}
        {activeBook?.hasTopics && (
          <div>
            <label className="mb-1 block text-[11px] font-bold text-[var(--color-text-secondary)]">
              2. Konu / Bölüm / Fasikül Seç
            </label>
            <select
              value={selectedTopicId}
              onChange={(e) => {
                setSelectedTopicId(e.target.value);
                setSelectedTestIds([]);
              }}
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text-primary)] outline-none focus:border-indigo-500"
            >
              <option value="all">Tüm Bölümler ({activeBook.totalTests} test)</option>
              {activeBook.topics.map((tp) => (
                <option key={tp.id} value={tp.id}>
                  {tp.name} ({tp.tests.length} test)
                  {theme && tp.targetThemeId === theme.id ? ' ★ Bu Tema' : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Arama ve hızlı seçim */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-secondary)]" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Test adı ara..."
              className="w-full rounded-xl border border-[var(--color-border)] bg-transparent py-1.5 pl-8 pr-3 text-xs outline-none focus:border-indigo-500"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={selectAllUnsolved}
              className="rounded-lg border border-[var(--color-border)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-text-secondary)] hover:border-indigo-400 hover:text-indigo-600"
            >
              Çözülmeyenleri Seç
            </button>
            {selectedTestIds.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedTestIds([])}
                className="rounded-lg border border-[var(--color-border)] px-2.5 py-1 text-[11px] font-bold text-[var(--color-text-secondary)] hover:text-rose-500"
              >
                Temizle
              </button>
            )}
          </div>
        </div>

        {/* Test listesi */}
        <div className="max-h-72 overflow-y-auto rounded-xl border border-[var(--color-border)] divide-y divide-[var(--color-border)]/60">
          {candidateTests.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-1.5 py-8 text-[var(--color-text-secondary)]">
              <BookOpen size={20} className="opacity-50" />
              <span>Bu seçimde test bulunamadı.</span>
            </div>
          ) : (
            candidateTests.map((t) => {
              const checked = selectedTestIds.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleTest(t.id)}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left transition ${
                    checked
                      ? 'bg-indigo-500/10'
                      : 'hover:bg-slate-500/5'
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                      checked
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    {checked && <Check size={11} strokeWidth={3} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold text-[var(--color-text-primary)]">
                      {t.isCompleted ? '✓ ' : ''}
                      {t.name}
                    </div>
                    <div className="truncate text-[10px] text-[var(--color-text-secondary)]">
                      {t.topicName ? `${t.topicName} · ` : ''}
                      {t.isCompleted
                        ? `${t.correct}D ${t.wrong}Y ${t.blank}B${t.accuracyPct !== null ? ` · %${t.accuracyPct}` : ''}`
                        : `${t.questionCount} soru${t.isOpenEnded ? ' · Açık uçlu' : ''}`}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Kalıcı bağlama seçeneği */}
        {theme && (
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
            <input
              type="checkbox"
              checked={alsoPinToTheme}
              onChange={(e) => setAlsoPinToTheme(e.target.checked)}
              className="h-3.5 w-3.5 rounded accent-amber-600"
            />
            <Pin size={12} className="shrink-0" />
            <span>
              Seçtiğim testleri <strong>{theme.name}</strong> temasına kalıcı olarak bağla
            </span>
          </label>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <span className="text-[11px] font-bold text-[var(--color-text-secondary)]">
            {selectedTestIds.length} test seçildi
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--color-border)] px-3.5 py-2 text-xs font-bold text-[var(--color-text-secondary)] hover:bg-slate-500/10"
            >
              Vazgeç
            </button>
            <button
              type="button"
              disabled={selectedTestIds.length === 0 || submitting}
              onClick={handleConfirm}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Ekleniyor...' : `${selectedTestIds.length} Testi Ata`}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
