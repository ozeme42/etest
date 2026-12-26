import React, { useMemo, useState, useEffect } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Link2,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
  SlidersHorizontal,
  EyeOff,
  Eye
} from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import {
  buildAllThemesLookup,
  UNLINKED_TOPIC_VALUE
} from '../domain/topicMatrixSelectors';

export default function EditMappingsModal({
  isOpen,
  onClose,
  initialTab = 'theme',
  theme = null,
  availableBooks = [],
  allBookTopics = [],
  config,
  onSaveConfig
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [topicOverrides, setTopicOverrides] = useState({});
  const [pinnedTestsByTheme, setPinnedTestsByTheme] = useState({});
  const [bookPriority, setBookPriority] = useState([]);
  const [excludedBooks, setExcludedBooks] = useState([]);
  const [addTopicKey, setAddTopicKey] = useState('');
  const [saving, setSaving] = useState(false);

  const { flatList: allThemes, byId: themesById } = useMemo(() => buildAllThemesLookup(), []);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(theme ? initialTab : 'books');
    setTopicOverrides({ ...(config?.topicOverrides || {}) });
    setPinnedTestsByTheme(
      Object.fromEntries(
        Object.entries(config?.pinnedTestsByTheme || {}).map(([k, v]) => [k, Array.isArray(v) ? [...v] : []])
      )
    );
    // Build full ordered bookPriority including any books not yet listed
    const knownIds = new Set((config?.bookPriority || []).map(String));
    const mergedOrder = [
      ...(config?.bookPriority || []).map(String).filter((id) => availableBooks.some((b) => b.id === id)),
      ...availableBooks.map((b) => b.id).filter((id) => !knownIds.has(id))
    ];
    setBookPriority(mergedOrder);
    setExcludedBooks([...(config?.excludedBooks || []).map(String)]);
    setAddTopicKey('');
  }, [isOpen, initialTab, theme, config, availableBooks]);

  // Compute live linked topics for current theme under draft topicOverrides
  const currentLinkedTopics = useMemo(() => {
    if (!theme) return [];
    return allBookTopics.filter((bt) => {
      const hasOv = Object.prototype.hasOwnProperty.call(topicOverrides, bt.overrideKey);
      const eff = hasOv
        ? (topicOverrides[bt.overrideKey] === UNLINKED_TOPIC_VALUE ? null : topicOverrides[bt.overrideKey])
        : bt.autoThemeId;
      return eff === theme.id;
    });
  }, [theme, allBookTopics, topicOverrides]);

  // Candidate topics not yet linked to this theme (same subject first)
  const addableTopics = useMemo(() => {
    if (!theme) return [];
    const linkedKeys = new Set(currentLinkedTopics.map((x) => x.overrideKey));
    return allBookTopics
      .filter((bt) => !linkedKeys.has(bt.overrideKey))
      .sort((a, b) => {
        const sa = a.subjectCanon === theme.subjectCanon ? 0 : 1;
        const sb = b.subjectCanon === theme.subjectCanon ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return `${a.bookTitle} ${a.topicName}`.localeCompare(`${b.bookTitle} ${b.topicName}`, 'tr', { numeric: true });
      });
  }, [theme, allBookTopics, currentLinkedTopics]);

  const handleChangeTopicTarget = (overrideKey, newThemeId) => {
    setTopicOverrides((prev) => ({
      ...prev,
      [overrideKey]: newThemeId
    }));
  };

  const handleAddTopicToCurrentTheme = () => {
    if (!theme || !addTopicKey) return;
    setTopicOverrides((prev) => ({
      ...prev,
      [addTopicKey]: theme.id
    }));
    setAddTopicKey('');
  };

  const handleRemovePinnedTest = (testId) => {
    if (!theme) return;
    setPinnedTestsByTheme((prev) => ({
      ...prev,
      [theme.id]: (prev[theme.id] || []).filter((id) => String(id) !== String(testId))
    }));
  };

  const moveBook = (idx, dir) => {
    setBookPriority((prev) => {
      const next = [...prev];
      const swapIdx = idx + dir;
      if (swapIdx < 0 || swapIdx >= next.length) return prev;
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      return next;
    });
  };

  const toggleExcludeBook = (bookId) => {
    const s = String(bookId);
    setExcludedBooks((prev) =>
      prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]
    );
  };

  const handleResetAuto = () => {
    if (!theme) return;
    setTopicOverrides((prev) => {
      const next = { ...prev };
      allBookTopics.forEach((bt) => {
        if (bt.autoThemeId === theme.id || next[bt.overrideKey] === theme.id) {
          delete next[bt.overrideKey];
        }
      });
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveConfig({
        topicOverrides,
        pinnedTestsByTheme,
        bookPriority,
        excludedBooks
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const themeOptionsForSubject = useMemo(() => {
    if (!theme) return allThemes;
    const same = allThemes.filter((t) => t.subjectCanon === theme.subjectCanon);
    const other = allThemes.filter((t) => t.subjectCanon !== theme.subjectCanon);
    return [...same, ...other];
  }, [allThemes, theme]);

  const orderedBooks = useMemo(
    () =>
      bookPriority
        .map((id) => availableBooks.find((b) => b.id === id))
        .filter(Boolean),
    [bookPriority, availableBooks]
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={theme ? `Eşleştirmeyi Düzenle — ${theme.name}` : 'Kaynak Sırası & Eşleştirmeler'}
      subtitle="Değişiklikler kaydedilince tüm öğrenciler için ve Bugünkü 3 Adım kartında geçerli olur."
      size="lg"
    >
      <div className="flex flex-col gap-3.5 text-xs">
        {theme && (
          <div className="flex gap-1.5 rounded-xl bg-[var(--color-surface-2,rgba(148,163,184,0.12))] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('theme')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                activeTab === 'theme'
                  ? 'bg-[var(--color-surface)] text-indigo-600 shadow-sm dark:text-indigo-300'
                  : 'text-[var(--color-text-secondary)]'
              }`}
            >
              <Link2 size={13} /> Bu Temanın Eşleşmeleri
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('books')}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                activeTab === 'books'
                  ? 'bg-[var(--color-surface)] text-indigo-600 shadow-sm dark:text-indigo-300'
                  : 'text-[var(--color-text-secondary)]'
              }`}
            >
              <SlidersHorizontal size={13} /> Kitap Sırası &amp; Hariç Tut
            </button>
          </div>
        )}

        {activeTab === 'theme' && theme ? (
          <div className="flex flex-col gap-3.5">
            {/* Bağlı kitap bölümleri */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <h4 className="text-[11px] font-black uppercase tracking-wide text-[var(--color-text-secondary)]">
                  Bağlı Kitap Bölümleri ({currentLinkedTopics.length})
                </h4>
                <button
                  type="button"
                  onClick={handleResetAuto}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--color-text-secondary)] hover:text-indigo-600"
                >
                  <RotateCcw size={11} /> Otomatiğe Sıfırla
                </button>
              </div>
              {currentLinkedTopics.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--color-border)] px-3 py-4 text-center text-[11px] text-[var(--color-text-secondary)]">
                  Bu temaya bağlı kitap bölümü yok. Aşağıdan ekleyebilirsin.
                </div>
              ) : (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
                  {currentLinkedTopics.map((bt) => {
                    const effVal = Object.prototype.hasOwnProperty.call(topicOverrides, bt.overrideKey)
                      ? topicOverrides[bt.overrideKey]
                      : (bt.autoThemeId || UNLINKED_TOPIC_VALUE);
                    return (
                      <div
                        key={bt.overrideKey}
                        className="flex flex-col gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold text-[var(--color-text-primary)]">
                            {bt.bookTitle}
                          </div>
                          <div className="truncate text-[11px] text-[var(--color-text-secondary)]">
                            {bt.topicName} · {bt.testCount} test
                            {bt.isExcluded && <span className="ml-1 text-rose-500">(Kitap otomatikte hariç)</span>}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={effVal}
                            onChange={(e) => handleChangeTopicTarget(bt.overrideKey, e.target.value)}
                            className="max-w-[200px] rounded-lg border border-[var(--color-border)] bg-transparent px-2 py-1 text-[11px] font-semibold outline-none focus:border-indigo-500"
                          >
                            <option value={UNLINKED_TOPIC_VALUE}>— Eşleşmeden Çıkar —</option>
                            {themeOptionsForSubject.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.subjectEmoji} {opt.name}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => handleChangeTopicTarget(bt.overrideKey, UNLINKED_TOPIC_VALUE)}
                            title="Eşleşmeden çıkar"
                            className="rounded-lg border border-rose-500/25 p-1.5 text-rose-500 hover:bg-rose-500/10"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Başka kitap bölümü ekle */}
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] p-2.5">
              <div className="mb-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300">
                Başka Kitap Bölümü / Fasikül Bağla
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={addTopicKey}
                  onChange={(e) => setAddTopicKey(e.target.value)}
                  className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[11px] font-semibold outline-none focus:border-indigo-500"
                >
                  <option value="">Kitap bölümü seçin...</option>
                  {addableTopics.map((bt) => {
                    const curTarget = themesById.get(bt.targetThemeId);
                    return (
                      <option key={bt.overrideKey} value={bt.overrideKey}>
                        [{bt.bookTitle}] {bt.topicName} ({bt.testCount} test)
                        {curTarget ? ` → şu an: ${curTarget.name}` : ''}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  disabled={!addTopicKey}
                  onClick={handleAddTopicToCurrentTheme}
                  className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Plus size={12} /> Bu Temaya Bağla
                </button>
              </div>
            </div>

            {/* Kalıcı bağlanmış tekil testler */}
            {(pinnedTestsByTheme[theme.id] || []).length > 0 && (
              <div>
                <h4 className="mb-1.5 flex items-center gap-1 text-[11px] font-black uppercase tracking-wide text-[var(--color-text-secondary)]">
                  <Pin size={11} /> Kalıcı Bağlı Tekil Testler ({(pinnedTestsByTheme[theme.id] || []).length})
                </h4>
                <div className="max-h-36 space-y-1 overflow-y-auto">
                  {(pinnedTestsByTheme[theme.id] || []).map((tid) => {
                    const tObj = (theme.pinnedTests || []).find((x) => String(x.id) === String(tid));
                    return (
                      <div
                        key={tid}
                        className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border)]/70 px-2.5 py-1 text-[11px]"
                      >
                        <span className="truncate font-semibold">
                          {tObj ? `${tObj.name} (${tObj.bookTitle})` : tid}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePinnedTest(tid)}
                          className="text-rose-500 hover:underline"
                        >
                          Kaldır
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <p className="text-[11px] text-[var(--color-text-secondary)]">
              Üstteki kitaplar otomatik <strong>Test Ata / Telafi Ata</strong> önerisinde önceliklidir.
              Bir kitabı otomatik öneriden çıkarırsan <strong>Kaynak Seç</strong> ile yine elle atayabilirsin.
            </p>
            <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
              {orderedBooks.map((b, idx) => {
                const isEx = excludedBooks.includes(b.id);
                return (
                  <div
                    key={b.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      isEx
                        ? 'border-dashed border-[var(--color-border)] opacity-60'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-500/12 text-[10px] font-black text-indigo-600 dark:text-indigo-300">
                          {idx + 1}
                        </span>
                        <span className="truncate font-bold text-[var(--color-text-primary)]">{b.title}</span>
                      </div>
                      <div className="ml-7 text-[10px] text-[var(--color-text-secondary)]">
                        {b.subjectNames.join(', ')} · {b.totalTests} test
                        {!b.hasTopics && ' · Bölüm kırılımı yok'}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBook(idx, -1)}
                        className="rounded-lg border border-[var(--color-border)] p-1 text-[var(--color-text-secondary)] hover:bg-slate-500/10 disabled:opacity-30"
                        title="Yukarı taşı"
                      >
                        <ArrowUp size={13} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedBooks.length - 1}
                        onClick={() => moveBook(idx, 1)}
                        className="rounded-lg border border-[var(--color-border)] p-1 text-[var(--color-text-secondary)] hover:bg-slate-500/10 disabled:opacity-30"
                        title="Aşağı taşı"
                      >
                        <ArrowDown size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleExcludeBook(b.id)}
                        className={`ml-1 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${
                          isEx
                            ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                            : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        }`}
                      >
                        {isEx ? <><EyeOff size={11} /> Hariç</> : <><Eye size={11} /> Aktif</>}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[var(--color-border)] px-3.5 py-2 text-xs font-bold text-[var(--color-text-secondary)] hover:bg-slate-500/10"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {saving ? 'Kaydediliyor...' : 'Kaydet'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
