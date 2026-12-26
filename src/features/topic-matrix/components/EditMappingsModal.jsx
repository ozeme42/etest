import React, { useMemo, useState, useEffect } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookMarked,
  BookOpen,
  Check,
  ClipboardList,
  ExternalLink,
  Eye,
  EyeOff,
  Link2,
  Pin,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2
} from 'lucide-react';
import Modal from '../../../components/ui/Modal';
import {
  buildAllThemesLookup,
  UNLINKED_TOPIC_VALUE
} from '../domain/topicMatrixSelectors';
import {
  STUDY_SOURCE_TYPES,
  getStudySourceTypeMeta
} from '../../student-adventure/domain/studySourceTypes';

function normalizeUrl(raw = '') {
  const t = String(raw || '').trim();
  if (!t) return '';
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(t)) return `https://${t}`;
  return t;
}

export default function EditMappingsModal({
  isOpen,
  onClose,
  initialTab = 'topics',
  theme = null,
  defaultBookSubject = null,
  availableBooks = [],
  allBookTopics = [],
  config,
  onSaveConfig
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const [saving, setSaving] = useState(false);

  const [topicOverrides, setTopicOverrides] = useState({});
  const [pinnedTestsByTheme, setPinnedTestsByTheme] = useState({});
  const [bookPriority, setBookPriority] = useState([]);
  const [excludedBooks, setExcludedBooks] = useState([]);
  const [themeTitleDraft, setThemeTitleDraft] = useState('');
  const [customSubTopicsDraft, setCustomSubTopicsDraft] = useState([]);
  const [subTopicEditsDraft, setSubTopicEditsDraft] = useState({});
  const [subTopicOrderDraft, setSubTopicOrderDraft] = useState([]);
  const [studySourcesDraft, setStudySourcesDraft] = useState([]);

  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubUrl, setNewSubUrl] = useState('');

  const [srcType, setSrcType] = useState('derslig');
  const [srcTitle, setSrcTitle] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcPages, setSrcPages] = useState('');
  const [srcNote, setSrcNote] = useState('');

  const [chapterSearch, setChapterSearch] = useState('');
  const [addTopicKey, setAddTopicKey] = useState('');
  const [pickerBookId, setPickerBookId] = useState('');
  const [pickerTopicId, setPickerTopicId] = useState('all');
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerAllSubjects, setPickerAllSubjects] = useState(false);
  const [bookSubjectFilter, setBookSubjectFilter] = useState('all');

  const { flatList: allThemes, byId: themesById } = useMemo(() => buildAllThemesLookup(), []);

  useEffect(() => {
    if (!isOpen) return;
    const resolvedTab = !theme
      ? 'books'
      : initialTab === 'theme'
        ? 'tests'
        : initialTab || 'topics';
    setActiveTab(resolvedTab);

    setTopicOverrides({ ...(config?.topicOverrides || {}) });
    setPinnedTestsByTheme(
      Object.fromEntries(
        Object.entries(config?.pinnedTestsByTheme || {}).map(([k, v]) => [k, Array.isArray(v) ? [...v] : []])
      )
    );
    const knownIds = new Set((config?.bookPriority || []).map(String));
    const mergedOrder = [
      ...(config?.bookPriority || []).map(String).filter((id) => availableBooks.some((b) => b.id === id)),
      ...availableBooks.map((b) => b.id).filter((id) => !knownIds.has(id))
    ];
    setBookPriority(mergedOrder);
    setExcludedBooks([...(config?.excludedBooks || []).map(String)]);

    if (theme) {
      setThemeTitleDraft(config?.themeTitleOverrides?.[theme.id] || theme.name || '');
      const customList = Array.isArray(config?.customSubTopicsByTheme?.[theme.id])
        ? config.customSubTopicsByTheme[theme.id].map((x) => ({ ...x }))
        : [];
      setCustomSubTopicsDraft(customList);
      setSubTopicEditsDraft({ ...(config?.subTopicEditsByKey || {}) });

      const builtInKeys = [
        ...(theme.subTopics || []).filter((x) => !x.isCustom).map((x) => x.key || `${x.unitId}__${x.index}`),
        ...(theme.hiddenSubTopics || []).map((x) => x.key || `${x.unitId}__${x.index}`)
      ];
      const customKeys = customList.map((x) => `${x.id}__0`);
      const existingOrder = Array.isArray(config?.subTopicOrderByTheme?.[theme.id])
        ? config.subTopicOrderByTheme[theme.id].map(String)
        : [];
      const seen = new Set();
      const mergedStOrder = [];
      [...existingOrder, ...builtInKeys, ...customKeys].forEach((k) => {
        if (k && !seen.has(k)) {
          seen.add(k);
          mergedStOrder.push(k);
        }
      });
      setSubTopicOrderDraft(mergedStOrder);
      setStudySourcesDraft(
        Array.isArray(config?.studySourcesByTheme?.[theme.id])
          ? config.studySourcesByTheme[theme.id].map((x) => ({ ...x }))
          : []
      );
      const subjBooks = availableBooks.filter((b) => (b.subjectCanons || []).includes(theme.subjectCanon));
      const defaultBook = subjBooks[0] || availableBooks[0];
      setPickerBookId(defaultBook ? defaultBook.id : '');
      setBookSubjectFilter(theme.subjectCanon || defaultBookSubject || 'all');
    } else {
      setPickerBookId(availableBooks[0]?.id || '');
      setBookSubjectFilter(defaultBookSubject || 'all');
    }

    setPickerTopicId('all');
    setPickerSearch('');
    setPickerAllSubjects(false);
    setChapterSearch('');
    setAddTopicKey('');
    setNewSubTitle('');
    setNewSubUrl('');
    setSrcTitle('');
    setSrcUrl('');
    setSrcPages('');
    setSrcNote('');
  }, [isOpen, initialTab, theme, config, availableBooks, defaultBookSubject]);

  const combinedSubTopics = useMemo(() => {
    if (!theme) return { active: [], hidden: [] };
    const builtInAll = [
      ...(theme.subTopics || []).filter((x) => !x.isCustom),
      ...(theme.hiddenSubTopics || [])
    ];
    const items = [];
    builtInAll.forEach((st) => {
      const k = st.key || `${st.unitId}__${st.index}`;
      const ed = subTopicEditsDraft[k] || {};
      items.push({
        key: k,
        isCustom: false,
        originalTitle: st.originalTitle || st.title,
        title: ed.title !== undefined ? ed.title : (st.originalTitle || st.title),
        hidden: Boolean(ed.hidden)
      });
    });
    customSubTopicsDraft.forEach((ct) => {
      items.push({
        key: `${ct.id}__0`,
        customId: ct.id,
        isCustom: true,
        originalTitle: ct.title,
        title: ct.title,
        hidden: false
      });
    });
    const orderIdx = (k) => {
      const i = subTopicOrderDraft.indexOf(k);
      return i === -1 ? 9999 : i;
    };
    const sorted = items.sort((a, b) => orderIdx(a.key) - orderIdx(b.key));
    return {
      active: sorted.filter((x) => !x.hidden),
      hidden: sorted.filter((x) => x.hidden)
    };
  }, [theme, subTopicEditsDraft, customSubTopicsDraft, subTopicOrderDraft]);

  const firstDersligUrl = useMemo(() => {
    const hit = (theme?.subTopics || []).find((st) => st && st.unitUrl);
    return hit?.unitUrl || '';
  }, [theme]);

  const handleUpdateSubTopicField = (item, field, value) => {
    if (item.isCustom) {
      setCustomSubTopicsDraft((prev) =>
        prev.map((ct) => (ct.id === item.customId ? { ...ct, [field]: value } : ct))
      );
      return;
    }
    setSubTopicEditsDraft((prev) => ({
      ...prev,
      [item.key]: { ...(prev[item.key] || {}), [field]: value }
    }));
  };

  const handleMoveSubTopic = (activeList, idx, dir) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= activeList.length) return;
    const keys = activeList.map((x) => x.key);
    [keys[idx], keys[targetIdx]] = [keys[targetIdx], keys[idx]];
    setSubTopicOrderDraft((prev) => [...keys, ...prev.filter((k) => !keys.includes(k))]);
  };

  const handleAddCustomSubTopic = (e) => {
    e.preventDefault();
    const clean = newSubTitle.trim();
    if (!clean) return;
    const newId = `cst_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setCustomSubTopicsDraft((prev) => [...prev, { id: newId, title: clean, url: normalizeUrl(newSubUrl), note: '' }]);
    setSubTopicOrderDraft((prev) => [...prev, `${newId}__0`]);
    setNewSubTitle('');
    setNewSubUrl('');
  };

  const handleDeleteCustomSubTopic = (customId) => {
    setCustomSubTopicsDraft((prev) => prev.filter((x) => x.id !== customId));
    setSubTopicOrderDraft((prev) => prev.filter((k) => k !== `${customId}__0`));
  };

  const handleToggleHideBuiltIn = (item, shouldHide) => {
    setSubTopicEditsDraft((prev) => ({
      ...prev,
      [item.key]: { ...(prev[item.key] || {}), hidden: shouldHide }
    }));
  };

  const handleAddStudySource = (e) => {
    e.preventDefault();
    const meta = getStudySourceTypeMeta(srcType);
    const titleVal = srcTitle.trim() || `${meta.label} · ${theme?.name || 'Konu'}`;
    setStudySourcesDraft((prev) => [
      ...prev,
      {
        id: `ss_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type: srcType,
        title: titleVal,
        url: normalizeUrl(srcUrl),
        pages: srcPages.trim(),
        note: srcNote.trim(),
        createdAt: new Date().toISOString()
      }
    ]);
    setSrcTitle('');
    setSrcUrl('');
    setSrcPages('');
    setSrcNote('');
  };

  const handleMoveStudySource = (idx, dir) => {
    setStudySourcesDraft((prev) => {
      const next = [...prev];
      const sw = idx + dir;
      if (sw < 0 || sw >= next.length) return prev;
      [next[idx], next[sw]] = [next[sw], next[idx]];
      return next;
    });
  };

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

  const addableTopics = useMemo(() => {
    if (!theme) return [];
    const linkedKeys = new Set(currentLinkedTopics.map((x) => x.overrideKey));
    const q = chapterSearch.trim().toLowerCase();
    return allBookTopics
      .filter((bt) => {
        if (linkedKeys.has(bt.overrideKey)) return false;
        if (!q) return true;
        return (
          String(bt.bookTitle || '').toLowerCase().includes(q) ||
          String(bt.topicName || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const sa = a.subjectCanon === theme.subjectCanon ? 0 : 1;
        const sb = b.subjectCanon === theme.subjectCanon ? 0 : 1;
        if (sa !== sb) return sa - sb;
        return `${a.bookTitle} ${a.topicName}`.localeCompare(`${b.bookTitle} ${b.topicName}`, 'tr', { numeric: true });
      });
  }, [theme, allBookTopics, currentLinkedTopics, chapterSearch]);

  const pickerBooks = useMemo(() => {
    if (!theme || pickerAllSubjects) return availableBooks;
    const matched = availableBooks.filter((b) => (b.subjectCanons || []).includes(theme.subjectCanon));
    return matched.length > 0 ? matched : availableBooks;
  }, [availableBooks, theme, pickerAllSubjects]);

  const pickerBook = useMemo(
    () => availableBooks.find((b) => b.id === pickerBookId) || null,
    [availableBooks, pickerBookId]
  );

  const pickerCandidateTests = useMemo(() => {
    if (!pickerBook) return [];
    let list = pickerBook.allTests || [];
    if (pickerBook.hasTopics && pickerTopicId !== 'all') {
      const tp = pickerBook.topics.find((t) => t.id === pickerTopicId);
      list = tp ? tp.tests : [];
    }
    const q = pickerSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (t) =>
        String(t.name || '').toLowerCase().includes(q) ||
        String(t.topicName || '').toLowerCase().includes(q)
    );
  }, [pickerBook, pickerTopicId, pickerSearch]);

  const testLookupById = useMemo(() => {
    const map = new Map();
    availableBooks.forEach((b) => {
      (b.allTests || []).forEach((t) => {
        map.set(String(t.id), { ...t, bookTitle: b.title });
      });
    });
    return map;
  }, [availableBooks]);

  const currentPinnedIds = useMemo(
    () => (theme ? pinnedTestsByTheme[theme.id] || [] : []),
    [theme, pinnedTestsByTheme]
  );
  const currentPinnedSet = useMemo(() => new Set(currentPinnedIds.map(String)), [currentPinnedIds]);

  const togglePinTest = (testId) => {
    if (!theme) return;
    const sid = String(testId);
    setPinnedTestsByTheme((prev) => {
      const list = Array.isArray(prev[theme.id]) ? prev[theme.id].map(String) : [];
      const nextList = list.includes(sid) ? list.filter((x) => x !== sid) : [...list, sid];
      return { ...prev, [theme.id]: nextList };
    });
  };

  const handlePinAllFiltered = () => {
    if (!theme || pickerCandidateTests.length === 0) return;
    setPinnedTestsByTheme((prev) => {
      const list = Array.isArray(prev[theme.id]) ? prev[theme.id].map(String) : [];
      const merged = Array.from(new Set([...list, ...pickerCandidateTests.map((t) => String(t.id))]));
      return { ...prev, [theme.id]: merged };
    });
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

  const orderedBooks = useMemo(
    () => bookPriority.map((id) => availableBooks.find((b) => b.id === id)).filter(Boolean),
    [bookPriority, availableBooks]
  );

  const bookSubjectOptions = useMemo(() => {
    const map = new Map();
    allThemes.forEach((t) => {
      if (t.subjectCanon && !map.has(t.subjectCanon)) {
        map.set(t.subjectCanon, {
          canon: t.subjectCanon,
          name: t.subjectName,
          emoji: t.subjectEmoji,
          count: 0
        });
      }
    });
    orderedBooks.forEach((b) => {
      const canons = Array.isArray(b.subjectCanons) ? b.subjectCanons : [];
      canons.forEach((c) => {
        if (!map.has(c)) {
          map.set(c, { canon: c, name: c, emoji: '📘', count: 0 });
        }
        map.get(c).count += 1;
      });
    });
    return Array.from(map.values()).filter((opt) => opt.count > 0 || opt.canon === theme?.subjectCanon);
  }, [allThemes, orderedBooks, theme?.subjectCanon]);

  const visibleOrderedBooks = useMemo(() => {
    if (bookSubjectFilter === 'all') return orderedBooks;
    return orderedBooks.filter((b) => (b.subjectCanons || []).includes(bookSubjectFilter));
  }, [orderedBooks, bookSubjectFilter]);

  const moveBook = (visibleIdx, dir) => {
    const targetVisibleIdx = visibleIdx + dir;
    if (targetVisibleIdx < 0 || targetVisibleIdx >= visibleOrderedBooks.length) return;
    const bookA = visibleOrderedBooks[visibleIdx];
    const bookB = visibleOrderedBooks[targetVisibleIdx];
    if (!bookA || !bookB) return;
    setBookPriority((prev) => {
      const next = [...prev];
      const idxA = next.indexOf(bookA.id);
      const idxB = next.indexOf(bookB.id);
      if (idxA === -1 || idxB === -1) return prev;
      [next[idxA], next[idxB]] = [next[idxB], next[idxA]];
      return next;
    });
  };

  const toggleExcludeBook = (bookId) => {
    const s = String(bookId);
    setExcludedBooks((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]));
  };

  const themeOptionsForSubject = useMemo(() => {
    if (!theme) return allThemes;
    return [
      ...allThemes.filter((t) => t.subjectCanon === theme.subjectCanon),
      ...allThemes.filter((t) => t.subjectCanon !== theme.subjectCanon)
    ];
  }, [allThemes, theme]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const nextConfig = {
        ...(config || {}),
        topicOverrides,
        pinnedTestsByTheme,
        bookPriority,
        excludedBooks
      };

      if (theme) {
        const nextTitleOverrides = { ...(config?.themeTitleOverrides || {}) };
        const cleanTitle = themeTitleDraft.trim();
        const origTitle = theme.originalName || theme.name;
        if (!cleanTitle || cleanTitle === origTitle) delete nextTitleOverrides[theme.id];
        else nextTitleOverrides[theme.id] = cleanTitle;
        nextConfig.themeTitleOverrides = nextTitleOverrides;

        const nextCustom = { ...(config?.customSubTopicsByTheme || {}) };
        const cleanedCustom = customSubTopicsDraft.filter((x) => String(x.title || '').trim());
        if (cleanedCustom.length === 0) delete nextCustom[theme.id];
        else nextCustom[theme.id] = cleanedCustom.map((x) => ({ ...x, title: x.title.trim() }));
        nextConfig.customSubTopicsByTheme = nextCustom;

        nextConfig.subTopicEditsByKey = subTopicEditsDraft;

        const nextStOrder = { ...(config?.subTopicOrderByTheme || {}) };
        if (subTopicOrderDraft.length > 0) nextStOrder[theme.id] = subTopicOrderDraft;
        nextConfig.subTopicOrderByTheme = nextStOrder;

        const nextStudySrc = { ...(config?.studySourcesByTheme || {}) };
        if (studySourcesDraft.length === 0) delete nextStudySrc[theme.id];
        else nextStudySrc[theme.id] = studySourcesDraft;
        nextConfig.studySourcesByTheme = nextStudySrc;
      }

      await onSaveConfig(nextConfig);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={theme ? `Tema Düzenle — ${theme.name}` : 'Kaynak Sırası & Eşleştirmeler'}
      subtitle="Konu, çalışma kaynağı ve soru bankası testleri tüm öğrencilerde ve Macera Haritasında güncellenir."
      maxWidth="max-w-3xl"
      footer={
        <div className="flex w-full items-center justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-bold text-[var(--color-text-muted)] hover:text-[var(--color-text)]">
            Vazgeç
          </button>
          <button type="button" disabled={saving} onClick={handleSave} className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-black text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50">
            {saving ? 'Kaydediliyor...' : 'Tüm Değişiklikleri Kaydet'}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-4 text-xs">
        {theme && (
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1">
            <button
              type="button"
              onClick={() => setActiveTab('topics')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-black transition ${
                activeTab === 'topics' ? 'bg-[var(--color-surface)] text-indigo-600 shadow-sm dark:text-indigo-300' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              <BookOpen size={13} /> Konu &amp; Kaynak
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('tests')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-black transition ${
                activeTab === 'tests' ? 'bg-[var(--color-surface)] text-emerald-600 shadow-sm dark:text-emerald-300' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              <ClipboardList size={13} /> Soru Bankası &amp; Test
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('books')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-[11px] font-black transition ${
                activeTab === 'books' ? 'bg-[var(--color-surface)] text-amber-600 shadow-sm dark:text-amber-300' : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              <SlidersHorizontal size={13} /> Kitap Sırası
            </button>
          </div>
        )}

        {activeTab === 'topics' && theme && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-[11px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">Tema Başlığı</label>
                {theme.originalName && themeTitleDraft !== theme.originalName && (
                  <button type="button" onClick={() => setThemeTitleDraft(theme.originalName)} className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:underline dark:text-indigo-300">
                    <RotateCcw size={10} /> Orijinale Dön
                  </button>
                )}
              </div>
              <input
                type="text"
                value={themeTitleDraft}
                onChange={(e) => setThemeTitleDraft(e.target.value)}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="m-0 text-[11px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">Alt Konular ({combinedSubTopics.active.length})</h4>
                <span className="text-[10px] font-semibold text-[var(--color-text-muted)]">Başlıkları düzenle, sırala veya yeni ekle</span>
              </div>

              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {combinedSubTopics.active.map((st, idx) => (
                  <div key={st.key} className="flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2">
                    <span className="w-5 shrink-0 text-center text-[10px] font-black text-[var(--color-text-muted)]">{idx + 1}</span>
                    <input
                      type="text"
                      value={st.title}
                      onChange={(e) => handleUpdateSubTopicField(st, 'title', e.target.value)}
                      className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1 text-xs font-bold text-[var(--color-text)] outline-none hover:border-[var(--color-border)] focus:border-indigo-500 focus:bg-[var(--color-bg)]/50"
                    />
                    {st.isCustom && (
                      <span className="shrink-0 rounded-md bg-violet-500/12 px-1.5 py-0.5 text-[9px] font-black text-violet-700 dark:text-violet-300">Özel</span>
                    )}
                    <button type="button" disabled={idx === 0} onClick={() => handleMoveSubTopic(combinedSubTopics.active, idx, -1)} className="rounded-lg border border-[var(--color-border)] p-1 text-[var(--color-text-muted)] disabled:opacity-30" title="Yukarı"><ArrowUp size={12} /></button>
                    <button type="button" disabled={idx === combinedSubTopics.active.length - 1} onClick={() => handleMoveSubTopic(combinedSubTopics.active, idx, 1)} className="rounded-lg border border-[var(--color-border)] p-1 text-[var(--color-text-muted)] disabled:opacity-30" title="Aşağı"><ArrowDown size={12} /></button>
                    {st.isCustom ? (
                      <button type="button" onClick={() => handleDeleteCustomSubTopic(st.customId)} className="rounded-lg border border-rose-500/25 p-1 text-rose-500 hover:bg-rose-500/10" title="Sil"><Trash2 size={12} /></button>
                    ) : (
                      <button type="button" onClick={() => handleToggleHideBuiltIn(st, true)} className="rounded-lg border border-[var(--color-border)] p-1 text-[var(--color-text-muted)] hover:border-amber-400 hover:text-amber-600" title="Gizle"><EyeOff size={12} /></button>
                    )}
                  </div>
                ))}
              </div>

              {combinedSubTopics.hidden.length > 0 && (
                <div className="rounded-xl border border-dashed border-amber-500/35 bg-amber-500/[0.06] p-2">
                  <div className="mb-1 text-[10px] font-black text-amber-700 dark:text-amber-300">Gizlenen Konular ({combinedSubTopics.hidden.length}) — geri açmak için tıkla</div>
                  <div className="flex flex-wrap gap-1.5">
                    {combinedSubTopics.hidden.map((h) => (
                      <button key={h.key} type="button" onClick={() => handleToggleHideBuiltIn(h, false)} className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-[var(--color-surface)] px-2 py-0.5 text-[10px] font-bold hover:border-emerald-400">
                        <Eye size={10} /> {h.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={handleAddCustomSubTopic} className="grid grid-cols-1 gap-2 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] p-2.5 sm:grid-cols-[1fr_1fr_auto]">
                <input type="text" value={newSubTitle} onChange={(e) => setNewSubTitle(e.target.value)} placeholder="Yeni alt konu başlığı..." className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-indigo-500" />
                <input type="text" value={newSubUrl} onChange={(e) => setNewSubUrl(e.target.value)} placeholder="Link (isteğe bağlı)" className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-indigo-500" />
                <button type="submit" disabled={!newSubTitle.trim()} className="inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-black text-white hover:bg-indigo-700 disabled:opacity-45">
                  <Plus size={13} /> Konu Ekle
                </button>
              </form>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="m-0 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">
                  <BookMarked size={12} className="text-violet-500" /> Konu Çalışma Kaynakları ({studySourcesDraft.length})
                </h4>
                {firstDersligUrl && (
                  <button
                    type="button"
                    onClick={() => { setSrcType('derslig'); setSrcTitle(`Derslig · ${theme.name}`); setSrcUrl(firstDersligUrl); }}
                    className="inline-flex items-center gap-1 rounded-lg bg-violet-500/14 px-2 py-0.5 text-[10px] font-black text-violet-700 hover:bg-violet-600 hover:text-white dark:text-violet-300"
                  >
                    <Sparkles size={10} /> Derslig Linkini Doldur
                  </button>
                )}
              </div>

              {studySourcesDraft.length > 0 && (
                <ul className="space-y-1.5">
                  {studySourcesDraft.map((src, idx) => {
                    const sm = getStudySourceTypeMeta(src.type);
                    const SIcon = sm.icon;
                    return (
                      <li key={src.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2">
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <span className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-black ${sm.badgeClass}`}>
                            <SIcon size={10} /> {sm.shortLabel}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-bold text-[var(--color-text)]">{src.title}</div>
                            {(src.pages || src.note || src.url) && (
                              <div className="flex items-center gap-1.5 text-[10px] text-[var(--color-text-muted)]">
                                {src.pages && <span>{src.pages}</span>}
                                {src.note && <span className="truncate">· {src.note}</span>}
                                {src.url && (
                                  <a href={src.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-bold text-indigo-600 hover:underline dark:text-indigo-300">
                                    Aç <ExternalLink size={9} />
                                  </a>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button type="button" disabled={idx === 0} onClick={() => handleMoveStudySource(idx, -1)} className="rounded-md border border-[var(--color-border)] p-1 text-[var(--color-text-muted)] disabled:opacity-30"><ArrowUp size={11} /></button>
                          <button type="button" disabled={idx === studySourcesDraft.length - 1} onClick={() => handleMoveStudySource(idx, 1)} className="rounded-md border border-[var(--color-border)] p-1 text-[var(--color-text-muted)] disabled:opacity-30"><ArrowDown size={11} /></button>
                          <button type="button" onClick={() => setStudySourcesDraft((prev) => prev.filter((x) => x.id !== src.id))} className="rounded-md border border-rose-500/25 p-1 text-rose-500 hover:bg-rose-500/10"><Trash2 size={11} /></button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              <form onSubmit={handleAddStudySource} className="space-y-2 rounded-xl border border-violet-500/20 bg-violet-500/[0.04] p-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {STUDY_SOURCE_TYPES.map((t) => {
                    const Icon = t.icon;
                    const active = srcType === t.key;
                    return (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setSrcType(t.key)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-black transition ${
                          active ? `${t.badgeClass} ring-2 ring-violet-500/25` : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)]'
                        }`}
                      >
                        <Icon size={11} /> {t.label}
                      </button>
                    );
                  })}
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input type="text" value={srcTitle} onChange={(e) => setSrcTitle(e.target.value)} placeholder="Kaynak başlığı (ör: Derslig Video)" className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-violet-500" />
                  <input type="text" value={srcPages} onChange={(e) => setSrcPages(e.target.value)} placeholder="Sayfa / Süre (ör: s.12-18)" className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-violet-500" />
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input type="text" value={srcUrl} onChange={(e) => setSrcUrl(e.target.value)} placeholder="Bağlantı / URL (fiziki kitapta boş kalabilir)" className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-violet-500" />
                  <input type="text" value={srcNote} onChange={(e) => setSrcNote(e.target.value)} placeholder="Not" className="rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-violet-500 sm:w-36" />
                  <button type="submit" className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-black text-white hover:bg-violet-700">
                    <Plus size={13} /> Ekle
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {activeTab === 'tests' && theme && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40 p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h4 className="m-0 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">
                  <Link2 size={12} /> Bağlı Kitap Bölümleri ({currentLinkedTopics.length})
                </h4>
                <button type="button" onClick={handleResetAuto} className="inline-flex items-center gap-1 text-[10px] font-bold text-[var(--color-text-muted)] hover:text-indigo-600">
                  <RotateCcw size={11} /> Otomatiğe Sıfırla
                </button>
              </div>
              {currentLinkedTopics.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--color-border)] px-3 py-3 text-center text-[11px] text-[var(--color-text-muted)]">
                  Bu temaya bağlı kitap bölümü yok.
                </div>
              ) : (
                <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
                  {currentLinkedTopics.map((bt) => {
                    const effVal = Object.prototype.hasOwnProperty.call(topicOverrides, bt.overrideKey)
                      ? topicOverrides[bt.overrideKey]
                      : (bt.autoThemeId || UNLINKED_TOPIC_VALUE);
                    return (
                      <div key={bt.overrideKey} className="flex flex-col gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold text-[var(--color-text)]">{bt.bookTitle}</div>
                          <div className="truncate text-[10px] text-[var(--color-text-muted)]">{bt.topicName} · {bt.testCount} test</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <select
                            value={effVal}
                            onChange={(e) => setTopicOverrides((prev) => ({ ...prev, [bt.overrideKey]: e.target.value }))}
                            className="max-w-[190px] rounded-lg border border-[var(--color-border)] bg-transparent px-2 py-1 text-[11px] font-semibold outline-none focus:border-indigo-500"
                          >
                            <option value={UNLINKED_TOPIC_VALUE}>— Eşleşmeden Çıkar —</option>
                            {themeOptionsForSubject.map((opt) => (
                              <option key={opt.id} value={opt.id}>{opt.subjectEmoji} {opt.name}</option>
                            ))}
                          </select>
                          <button type="button" onClick={() => setTopicOverrides((prev) => ({ ...prev, [bt.overrideKey]: UNLINKED_TOPIC_VALUE }))} className="rounded-lg border border-rose-500/25 p-1 text-rose-500 hover:bg-rose-500/10" title="Çıkar">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="mt-2.5 flex flex-col gap-1.5 rounded-xl border border-indigo-500/20 bg-indigo-500/[0.04] p-2.5">
                <div className="relative">
                  <Search size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                  <input type="text" value={chapterSearch} onChange={(e) => setChapterSearch(e.target.value)} placeholder="Kitap veya bölüm adı ara..." className="w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] py-1 pl-7 pr-2 text-[11px] font-semibold outline-none focus:border-indigo-500" />
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select value={addTopicKey} onChange={(e) => setAddTopicKey(e.target.value)} className="flex-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-[11px] font-semibold outline-none focus:border-indigo-500">
                    <option value="">Kitap bölümü seçin ({addableTopics.length})...</option>
                    {addableTopics.slice(0, 120).map((bt) => {
                      const curTarget = themesById.get(bt.targetThemeId);
                      return (
                        <option key={bt.overrideKey} value={bt.overrideKey}>
                          [{bt.bookTitle}] {bt.topicName} ({bt.testCount} test){curTarget ? ` → ${curTarget.name}` : ''}
                        </option>
                      );
                    })}
                  </select>
                  <button type="button" disabled={!addTopicKey} onClick={() => { setTopicOverrides((prev) => ({ ...prev, [addTopicKey]: theme.id })); setAddTopicKey(''); }} className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-black text-white hover:bg-indigo-700 disabled:opacity-45">
                    <Plus size={12} /> Bölüm Bağla
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.04] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="m-0 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                  <Pin size={12} /> Hızlı Test Bağla / Çıkar (Soru Bankası)
                </h4>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                  <input type="checkbox" checked={pickerAllSubjects} onChange={(e) => setPickerAllSubjects(e.target.checked)} className="accent-emerald-600" />
                  Tüm derslerin kitaplarını göster
                </label>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select value={pickerBookId} onChange={(e) => { setPickerBookId(e.target.value); setPickerTopicId('all'); }} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-bold outline-none focus:border-emerald-500">
                  {pickerBooks.map((b) => (
                    <option key={b.id} value={b.id}>{b.title} ({b.totalTests} test)</option>
                  ))}
                </select>
                <select value={pickerTopicId} onChange={(e) => setPickerTopicId(e.target.value)} disabled={!pickerBook?.hasTopics} className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-emerald-500 disabled:opacity-50">
                  <option value="all">Tüm bölümler ({pickerBook?.totalTests || 0} test)</option>
                  {(pickerBook?.topics || []).map((tp) => (
                    <option key={tp.id} value={tp.id}>{tp.name} ({tp.tests.length} test)</option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={12} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                  <input type="text" value={pickerSearch} onChange={(e) => setPickerSearch(e.target.value)} placeholder="Test adı ara..." className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] py-1.5 pl-7 pr-2.5 text-xs font-semibold outline-none focus:border-emerald-500" />
                </div>
                <button type="button" disabled={pickerCandidateTests.length === 0} onClick={handlePinAllFiltered} className="shrink-0 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-black text-white hover:bg-emerald-700 disabled:opacity-45">
                  Tümünü Bağla ({pickerCandidateTests.length})
                </button>
              </div>

              <div className="max-h-44 space-y-1 overflow-y-auto pr-1">
                {pickerCandidateTests.length === 0 ? (
                  <p className="py-3 text-center text-[11px] text-[var(--color-text-muted)]">Bu filtrede test bulunamadı.</p>
                ) : (
                  pickerCandidateTests.map((t) => {
                    const isPinned = currentPinnedSet.has(String(t.id));
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => togglePinTest(t.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition ${
                          isPinned
                            ? 'border-emerald-500/45 bg-emerald-500/12 font-bold text-emerald-800 dark:text-emerald-200'
                            : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-emerald-400/60'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <span className="block truncate">{t.name}</span>
                          <span className="text-[10px] text-[var(--color-text-muted)]">
                            {t.topicName ? `${t.topicName} · ` : ''}{t.questionCount} soru{t.isOpenEnded ? ' · Açık uçlu' : ''}
                          </span>
                        </div>
                        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${isPinned ? 'bg-emerald-600 text-white' : 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'}`}>
                          {isPinned ? <><Check size={10} /> Bağlı</> : <><Plus size={10} /> Bağla</>}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>

              {currentPinnedIds.length > 0 && (
                <div className="border-t border-emerald-500/20 pt-2">
                  <div className="mb-1 text-[10px] font-black uppercase tracking-wide text-[var(--color-text-muted)]">Bu Temaya Sabitlenen Testler ({currentPinnedIds.length})</div>
                  <div className="flex flex-wrap gap-1.5">
                    {currentPinnedIds.map((tid) => {
                      const info = testLookupById.get(String(tid));
                      return (
                        <span key={tid} className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-[var(--color-surface)] px-2 py-0.5 text-[10px] font-bold">
                          <span className="max-w-[180px] truncate">{info ? `${info.name} (${info.bookTitle})` : tid}</span>
                          <button type="button" onClick={() => togglePinTest(tid)} className="text-rose-500 hover:text-rose-600" title="Kaldır">×</button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'books' && (
          <div className="flex flex-col gap-2.5">
            <p className="m-0 text-[11px] text-[var(--color-text-muted)]">
              Üstteki kitaplar otomatik <strong>Test Ata / Telafi Ata</strong> önerisinde önceliklidir.
              Hariç tutulan kitaplar yine <strong>Seç</strong> veya <strong>Test Bağla</strong> ile elle eklenebilir.
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {bookSubjectOptions.map((opt) => {
                const isSel = bookSubjectFilter === opt.canon;
                return (
                  <button
                    key={opt.canon}
                    type="button"
                    onClick={() => setBookSubjectFilter(opt.canon)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      isSel
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400/50'
                    }`}
                  >
                    <span>{opt.emoji}</span>
                    <span>{opt.name}</span>
                    <span className="opacity-70">({opt.count})</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setBookSubjectFilter('all')}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                  bookSubjectFilter === 'all'
                    ? 'border-indigo-500 bg-indigo-500/15 text-indigo-700 dark:text-indigo-200'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-indigo-400/50'
                }`}
              >
                Tümü ({orderedBooks.length})
              </button>
            </div>
            {visibleOrderedBooks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-border)] px-3 py-6 text-center text-[11px] text-[var(--color-text-muted)]">
                Bu derse ait kitap bulunamadı.
              </div>
            ) : (
              <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
                {visibleOrderedBooks.map((b, idx) => {
                  const isEx = excludedBooks.includes(b.id);
                  return (
                    <div key={b.id} className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${isEx ? 'border-dashed border-[var(--color-border)] opacity-60' : 'border-[var(--color-border)] bg-[var(--color-surface)]'}`}>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-500/12 text-[10px] font-black text-indigo-600 dark:text-indigo-300">{idx + 1}</span>
                          <span className="truncate font-bold text-[var(--color-text)]">{b.title}</span>
                        </div>
                        <div className="ml-7 text-[10px] text-[var(--color-text-muted)]">
                          {b.subjectNames.join(', ')} · {b.totalTests} test{!b.hasTopics && ' · Bölüm kırılımı yok'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button type="button" disabled={idx === 0} onClick={() => moveBook(idx, -1)} className="rounded-lg border border-[var(--color-border)] p-1 text-[var(--color-text-muted)] disabled:opacity-30" title="Yukarı"><ArrowUp size={13} /></button>
                        <button type="button" disabled={idx === visibleOrderedBooks.length - 1} onClick={() => moveBook(idx, 1)} className="rounded-lg border border-[var(--color-border)] p-1 text-[var(--color-text-muted)] disabled:opacity-30" title="Aşağı"><ArrowDown size={13} /></button>
                        <button type="button" onClick={() => toggleExcludeBook(b.id)} className={`ml-1 inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-bold transition ${isEx ? 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'}`}>
                          {isEx ? <><EyeOff size={11} /> Hariç</> : <><Eye size={11} /> Aktif</>}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
