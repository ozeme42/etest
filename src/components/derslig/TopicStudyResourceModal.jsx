import React, { useState, useMemo, useEffect } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  Layers,
  ListPlus,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  PlayCircle,
  X
} from 'lucide-react';
import Modal from '../ui/Modal';
import {
  STUDY_SOURCE_TYPES,
  detectSourceTypeFromUrl,
  getStudySourceTypeMeta,
  getUrlHostnameLabel,
  normalizeResourceUrl,
  parseBulkStudyLinks
} from '../../utils/curriculumCenterHelpers';

const FILTER_CHIPS = [
  { id: 'all', label: 'Tümü' },
  { id: 'video_web', label: '▶️ Video / Web' },
  { id: 'summary_note', label: '📝 Özet & Not' },
  { id: 'book_pdf', label: '📖 Kitap / PDF' },
  { id: 'pinned', label: '⭐ Sabitlenen' }
];

export default function TopicStudyResourceModal({
  isOpen,
  onClose,
  target, // { subject, theme, unit, topicName, topicKey, status, studyMeta }
  unitTopics = [], // [{ topicName, topicKey }]
  resources = [],
  onOpenExternalSource,
  onNavigateInternalSummary,
  onMarkStudiedWithSource,
  onUnmarkStudied,
  onAddCustomResource,
  onAddBulkCustomResources,
  onUpdateCustomResource,
  onDeleteCustomResource,
  onProceedToPractice
}) {
  const [formMode, setFormMode] = useState('closed'); // 'closed' | 'single' | 'edit' | 'bulk'
  const [editingId, setEditingId] = useState(null);
  const [sourceType, setSourceType] = useState('youtube');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [pageNote, setPageNote] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [scope, setScope] = useState('unit'); // 'topic' | 'unit' | 'subject'
  const [selectedTopicKey, setSelectedTopicKey] = useState('');
  const [isPinned, setIsPinned] = useState(false);

  const [bulkText, setBulkText] = useState('');
  const [bulkScope, setBulkScope] = useState('unit');
  const [filterCat, setFilterCat] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedNotesMap, setExpandedNotesMap] = useState({});
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    if (!isOpen || !target?.unit?.id) return;
    setFormMode('closed');
    setEditingId(null);
    setFilterCat('all');
    setSearchTerm('');
    setTitle('');
    setUrl('');
    setPageNote('');
    setNoteContent('');
    setIsPinned(false);
    setBulkText('');
    if (target.topicKey) {
      setScope('topic');
      setSelectedTopicKey(target.topicKey);
      setBulkScope('topic');
    } else {
      setScope('unit');
      setSelectedTopicKey(unitTopics[0]?.topicKey || '');
      setBulkScope('unit');
    }
  }, [isOpen, target?.topicKey, target?.unit?.id, unitTopics]);

  const activeTypeMeta = useMemo(() => getStudySourceTypeMeta(sourceType), [sourceType]);

  const bulkParsedPreview = useMemo(() => {
    if (!target || formMode !== 'bulk') return [];
    const chosenTopic = (unitTopics || []).find((ut) => ut.topicKey === selectedTopicKey);
    return parseBulkStudyLinks(bulkText, {
      defaultScope: bulkScope,
      subjectId: target.subject?.id || '',
      unitId: target.unit?.id || '',
      topicKey: bulkScope === 'topic' ? (target.topicKey || chosenTopic?.topicKey || '') : '',
      topicName: bulkScope === 'topic' ? (target.topicName || chosenTopic?.topicName || '') : ''
    });
  }, [bulkText, bulkScope, formMode, target, unitTopics, selectedTopicKey]);

  const filteredResources = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return (resources || []).filter((res) => {
      if (filterCat === 'video_web' && !['youtube', 'eba', 'platform', 'other'].includes(res.type)) return false;
      if (filterCat === 'summary_note' && !['summary', 'note'].includes(res.type)) return false;
      if (filterCat === 'book_pdf' && !['book', 'pdf'].includes(res.type)) return false;
      if (filterCat === 'pinned' && !res.isPinned) return false;
      if (!q) return true;
      return `${res.title || ''} ${res.subtitle || ''} ${res.pageNote || ''} ${res.url || ''} ${res.topicName || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [resources, filterCat, searchTerm]);

  if (!target) return null;

  const isStudied = target.status === 'studied';

  const resetForm = () => {
    setFormMode('closed');
    setEditingId(null);
    setSourceType('youtube');
    setTitle('');
    setUrl('');
    setPageNote('');
    setNoteContent('');
    setIsPinned(false);
    setScope(target.topicKey ? 'topic' : 'unit');
  };

  const openNewSingleForm = (presetType = 'youtube') => {
    setEditingId(null);
    setSourceType(presetType);
    setTitle('');
    setUrl('');
    setPageNote('');
    setNoteContent('');
    setIsPinned(false);
    setScope(target.topicKey ? 'topic' : 'unit');
    setFormMode('single');
  };

  const openEditForm = (res) => {
    setEditingId(res.id);
    setSourceType(res.type || 'youtube');
    setTitle(res.title || '');
    setUrl(res.url || '');
    setPageNote(res.pageNote || '');
    setNoteContent(res.noteContent || '');
    setIsPinned(Boolean(res.isPinned));
    setScope(res.scope || (res.topicKey ? 'topic' : 'unit'));
    if (res.topicKey) setSelectedTopicKey(res.topicKey);
    setFormMode('edit');
  };

  const handleCustomizeSystemSummary = (res) => {
    setEditingId(null);
    setSourceType('note');
    setTitle(`${res.title} (Kişisel Not)`);
    setUrl(res.url || '');
    setPageNote(res.pageNote || '');
    setNoteContent(res.subtitle ? `${res.subtitle} — Kendi özet notunu veya ekstra bağlantını buraya yazabilirsin.` : '');
    setIsPinned(true);
    setScope(target.topicKey ? 'topic' : 'unit');
    setFormMode('single');
  };
  const handleUrlBlurOrChange = (val) => {
    setUrl(val);
    if (formMode !== 'edit' && val.trim()) {
      const detected = detectSourceTypeFromUrl(val, sourceType);
      if (detected !== sourceType && ['youtube', 'eba', 'pdf', 'platform'].includes(detected)) {
        setSourceType(detected);
      }
    }
  };

  const handleSingleOrEditSubmit = (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const cleanUrl = normalizeResourceUrl(url);
    const trimmedNote = pageNote.trim();
    const trimmedBodyNote = noteContent.trim();
    if (!trimmedTitle && !cleanUrl && !trimmedNote && !trimmedBodyNote) return;

    const chosenTopic = (unitTopics || []).find((ut) => ut.topicKey === selectedTopicKey);
    const effectiveScope = scope === 'topic' && !target.topicKey && !chosenTopic ? 'unit' : scope;
    const effectiveTopicKey =
      effectiveScope === 'topic' ? (target.topicKey || chosenTopic?.topicKey || '') : '';
    const effectiveTopicName =
      effectiveScope === 'topic' ? (target.topicName || chosenTopic?.topicName || '') : '';

    const fallbackTitle =
      trimmedTitle ||
      (sourceType === 'book'
        ? `Konu Kitabı${trimmedNote ? ` (${trimmedNote})` : ''}`
        : `${activeTypeMeta.label}: ${effectiveTopicName || target.unit?.name}`);

    const payload = {
      type: sourceType,
      title: fallbackTitle,
      url: cleanUrl,
      pageNote: trimmedNote,
      noteContent: trimmedBodyNote,
      isPinned,
      scope: effectiveScope,
      subjectId: target.subject?.id || '',
      unitId: effectiveScope === 'subject' ? '' : target.unit?.id || '',
      topicKey: effectiveTopicKey,
      topicName: effectiveTopicName
    };

    if (formMode === 'edit' && editingId && onUpdateCustomResource) {
      onUpdateCustomResource(editingId, payload);
    } else {
      onAddCustomResource?.({
        id: `cres_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        ...payload,
        createdAt: new Date().toISOString()
      });
    }
    resetForm();
  };

  const handleBulkSubmit = (e) => {
    e.preventDefault();
    if (bulkParsedPreview.length === 0) return;
    if (onAddBulkCustomResources) {
      onAddBulkCustomResources(bulkParsedPreview);
    } else {
      bulkParsedPreview.forEach((item) => onAddCustomResource?.(item));
    }
    setBulkText('');
    setFormMode('closed');
  };

  const handleCopyUrl = async (res) => {
    const textToCopy = res.url || res.noteContent || res.title;
    if (!textToCopy) return;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedId(res.id);
      setTimeout(() => setCopiedId((prev) => (prev === res.id ? null : prev)), 1500);
    } catch {}
  };

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${target.subject?.name || ''} ${target.topicName || target.unit?.name || ''} konu anlatımı`.trim()
  )}`;

  const showInlineForm = formMode === 'single' || formMode === 'edit' || (resources.length === 0 && formMode !== 'bulk');

  const INPUT =
    'min-h-11 w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-base font-medium text-[var(--color-text)] outline-none focus:border-indigo-500 sm:min-h-10 sm:text-sm';
  const LABEL = 'mb-1 block text-xs font-semibold text-[var(--color-text-muted)]';
  const BTN =
    'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition sm:min-h-9 sm:text-xs';
  const ICON =
    'inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border transition sm:h-9 sm:w-9';
  const seg = (on, tone = 'bg-indigo-600') =>
    `min-h-10 flex-1 cursor-pointer rounded-lg px-2 text-sm font-semibold transition sm:min-h-8 sm:text-xs ${
      on ? `${tone} text-white shadow-sm` : 'text-[var(--color-text-muted)]'
    }`;
  const segWrap = 'flex gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-1';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Konu anlatım kaynakları"
      subtitle={`${target.subject?.name || ''} • ${target.unit?.name || ''}${target.topicName ? ` • ${target.topicName}` : ''}`}
      icon={BookOpen}
      iconGradient="from-sky-500 via-indigo-500 to-violet-600"
      maxWidth="max-w-3xl"
      footer={
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 text-sm">
            {isStudied ? (
              <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-700 dark:text-emerald-300">
                <Check size={14} className="shrink-0" />
                <span className="truncate">
                  Çalışıldı{target.studyMeta?.sourceLabel ? ` · ${target.studyMeta.sourceLabel}` : ''}
                </span>
              </span>
            ) : (
              <span className="text-xs text-[var(--color-text-muted)]">
                Çalıştığın kaynağı seçip işaretle veya yeni kaynak ekle.
              </span>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
            {onProceedToPractice && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onProceedToPractice();
                }}
                className={`${BTN} col-span-2 bg-indigo-600 text-white shadow-sm hover:brightness-110 sm:order-last sm:text-sm`}
              >
                <PlayCircle size={16} /> Soru bankasından çöz
              </button>
            )}
            {isStudied && onUnmarkStudied && target.topicKey && (
              <button
                type="button"
                onClick={() => onUnmarkStudied(target.topicKey)}
                className={`${BTN} border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-rose-500`}
              >
                İşareti kaldır
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`${BTN} border border-[var(--color-border)] text-[var(--color-text)] ${
                isStudied && onUnmarkStudied && target.topicKey ? '' : 'col-span-2 sm:col-span-1'
              }`}
            >
              Kapat
            </button>
          </div>
        </div>
      }
    >
      <div className="flex min-w-0 flex-col gap-5">
        {/* Ekleme araçları */}
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={() => (formMode === 'single' ? resetForm() : openNewSingleForm('youtube'))}
            className={`${BTN} ${
              formMode === 'single' || formMode === 'edit'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'border border-indigo-500/35 bg-indigo-500/10 text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300'
            }`}
          >
            <Plus size={15} /> {formMode === 'edit' ? 'Düzenleme açık' : 'Kaynak ekle'}
          </button>
          <button
            type="button"
            onClick={() => setFormMode((m) => (m === 'bulk' ? 'closed' : 'bulk'))}
            className={`${BTN} ${
              formMode === 'bulk'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'border border-violet-500/35 bg-violet-500/10 text-violet-700 hover:bg-violet-500/20 dark:text-violet-300'
            }`}
          >
            <ListPlus size={15} /> Toplu yapıştır
          </button>
          <button
            type="button"
            onClick={() => openNewSingleForm('note')}
            className={`${BTN} border border-teal-500/35 bg-teal-500/10 text-teal-700 hover:bg-teal-500/20 dark:text-teal-300`}
          >
            <FileText size={15} /> Not yaz
          </button>
          <a
            href={youtubeSearchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`${BTN} border border-rose-500/35 bg-rose-500/10 text-rose-600 no-underline hover:bg-rose-500/20 dark:text-rose-300`}
          >
            <PlayCircle size={15} /> YouTube&apos;da ara
          </a>
        </div>

        {/* Tekli ekleme / düzenleme formu */}
        {showInlineForm && (
          <form
            onSubmit={handleSingleOrEditSubmit}
            className="flex flex-col gap-3.5 rounded-2xl border border-indigo-500/35 bg-indigo-500/[0.05] p-3.5 sm:p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 text-sm font-bold text-[var(--color-text)]">
                {formMode === 'edit' ? 'Kaynağı düzenle' : 'Yeni kaynak, bağlantı veya not'}
              </h3>
              {resources.length > 0 && (
                <button
                  type="button"
                  onClick={resetForm}
                  aria-label="Formu kapat"
                  className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:bg-[var(--color-surface-hover)] hover:text-rose-500"
                >
                  <X size={18} />
                </button>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:thin]">
              {STUDY_SOURCE_TYPES.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  aria-pressed={sourceType === st.id}
                  onClick={() => setSourceType(st.id)}
                  className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition sm:min-h-9 ${
                    sourceType === st.id
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-400'
                  }`}
                >
                  {st.emoji} {st.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={LABEL}>Kaynak başlığı</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    sourceType === 'book'
                      ? 'Örn: Hız Konu Anlatımlı Kitap'
                      : sourceType === 'note'
                      ? 'Örn: Önemli kurallar ve ipuçları'
                      : 'Örn: Tonguç 5. Sınıf Konu Anlatımı'
                  }
                  className={INPUT}
                />
              </div>

              {sourceType !== 'note' && (
                <div>
                  <label className={`${LABEL} flex items-center justify-between`}>
                    <span>Bağlantı (URL)</span>
                    {getUrlHostnameLabel(url) && <span className="font-medium text-indigo-500">{getUrlHostnameLabel(url)}</span>}
                  </label>
                  <input
                    type="url"
                    inputMode="url"
                    autoCapitalize="none"
                    value={url}
                    onChange={(e) => handleUrlBlurOrChange(e.target.value)}
                    placeholder={activeTypeMeta.placeholder}
                    className={INPUT}
                  />
                </div>
              )}

              <div>
                <label className={LABEL}>Sayfa, süre veya kısa bilgi</label>
                <input
                  type="text"
                  value={pageNote}
                  onChange={(e) => setPageNote(e.target.value)}
                  placeholder="Örn: Sf. 42-48 veya 14 dk"
                  className={INPUT}
                />
              </div>

              <div>
                <label className={LABEL}>Nereye bağlansın?</label>
                <div className={segWrap}>
                  {(target.topicKey || unitTopics.length > 0) && (
                    <button type="button" onClick={() => setScope('topic')} className={seg(scope === 'topic')}>
                      Alt başlık
                    </button>
                  )}
                  <button type="button" onClick={() => setScope('unit')} className={seg(scope === 'unit')}>
                    Tüm ünite
                  </button>
                  <button type="button" onClick={() => setScope('subject')} className={seg(scope === 'subject')}>
                    Tüm ders
                  </button>
                </div>
              </div>
            </div>

            {scope === 'topic' && !target.topicKey && unitTopics.length > 0 && (
              <div>
                <label className={LABEL}>Hangi alt konu?</label>
                <select value={selectedTopicKey} onChange={(e) => setSelectedTopicKey(e.target.value)} className={INPUT}>
                  {unitTopics.map((ut) => (
                    <option key={ut.topicKey} value={ut.topicKey}>
                      {ut.topicName}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className={LABEL}>{sourceType === 'note' ? 'Çalışma notu veya özet' : 'Ek not (isteğe bağlı)'}</label>
              <textarea
                rows={sourceType === 'note' ? 5 : 2}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Önemli kurallar, video dakikası veya çalışma hatırlatması yaz..."
                className={`${INPUT} py-2.5`}
              />
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isPinned}
              onClick={() => setIsPinned((p) => !p)}
              className="flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-left sm:w-auto sm:self-start"
            >
              <span className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text)]">
                <Pin size={15} className={isPinned ? 'text-amber-500' : 'text-[var(--color-text-muted)]'} /> En üste sabitle
              </span>
              <span className={`flex h-6 w-10 items-center rounded-full p-0.5 transition ${isPinned ? 'bg-amber-500' : 'bg-[var(--color-border)]'}`}>
                <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${isPinned ? 'translate-x-4' : ''}`} />
              </span>
            </button>

            <div className="grid grid-cols-1 gap-2 sm:flex sm:justify-end">
              {formMode === 'edit' && (
                <button type="button" onClick={resetForm} className={`${BTN} border border-[var(--color-border)] text-[var(--color-text)]`}>
                  Vazgeç
                </button>
              )}
              <button type="submit" className={`${BTN} bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 sm:px-5`}>
                {formMode === 'edit' ? 'Değişiklikleri kaydet' : 'Kaynağı ekle'}
              </button>
            </div>
          </form>
        )}

        {/* Toplu yapıştırma formu */}
        {formMode === 'bulk' && (
          <form
            onSubmit={handleBulkSubmit}
            className="flex flex-col gap-3.5 rounded-2xl border border-violet-500/35 bg-violet-500/[0.05] p-3.5 sm:p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="m-0 text-sm font-bold text-[var(--color-text)]">Toplu bağlantı yapıştır</h3>
              <span className="rounded-lg bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                {bulkParsedPreview.length} kaynak algılandı
              </span>
            </div>
            <textarea
              rows={5}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'Her satıra 1 link veya Başlık | URL | Not yazın:\nTonguç Kesirler | https://www.youtube.com/watch?v=...\nEBA Konu Anlatımı | https://ders.eba.gov.tr/...\nhttps://drive.google.com/file/...'}
              className={`${INPUT} py-2.5 font-mono`}
            />
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className={`${segWrap} sm:min-w-[260px]`}>
                {(target.topicKey || unitTopics.length > 0) && (
                  <button type="button" onClick={() => setBulkScope('topic')} className={seg(bulkScope === 'topic', 'bg-violet-600')}>
                    Alt başlığa ekle
                  </button>
                )}
                <button type="button" onClick={() => setBulkScope('unit')} className={seg(bulkScope === 'unit', 'bg-violet-600')}>
                  Tüm üniteye ekle
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex">
                <button type="button" onClick={() => setFormMode('closed')} className={`${BTN} border border-[var(--color-border)] text-[var(--color-text)]`}>
                  Vazgeç
                </button>
                <button
                  type="submit"
                  disabled={bulkParsedPreview.length === 0}
                  className={`${BTN} bg-violet-600 text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-45`}
                >
                  {bulkParsedPreview.length} kaynağı ekle
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Kaynak listesi */}
        <section className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 inline-flex items-center gap-1.5 text-sm font-bold text-[var(--color-text)]">
              <Sparkles size={15} className="text-sky-500" /> Çalışma kaynakları
              <span className="font-medium tabular-nums text-[var(--color-text-muted)]">({filteredResources.length})</span>
            </h3>
            {resources.length >= 4 && (
              <div className="relative w-full sm:w-64">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Kaynaklarda ara"
                  className={`${INPUT} pl-9`}
                />
              </div>
            )}
          </div>

          {resources.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
              {FILTER_CHIPS.map((fc) => (
                <button
                  key={fc.id}
                  type="button"
                  aria-pressed={filterCat === fc.id}
                  onClick={() => setFilterCat(fc.id)}
                  className={`min-h-10 shrink-0 cursor-pointer rounded-full border px-3.5 text-sm font-medium transition sm:min-h-9 ${
                    filterCat === fc.id
                      ? 'border-indigo-600 bg-indigo-600 text-white'
                      : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:border-indigo-400 hover:text-[var(--color-text)]'
                  }`}
                >
                  {fc.label}
                </button>
              ))}
            </div>
          )}

          {resources.length === 0 ? (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.08] px-4 py-3.5 text-sm leading-relaxed text-amber-800 dark:text-amber-200">
              Henüz kayıtlı bir çalışma kaynağı yok. YouTube, EBA, PDF, kitap sayfası veya kısa çalışma notu ekleyebilirsin.
            </div>
          ) : filteredResources.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--color-border)] py-8 text-center text-sm text-[var(--color-text-muted)]">
              Seçili filtrede kaynak bulunamadı.
            </div>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {filteredResources.map((res) => {
                const meta = getStudySourceTypeMeta(res.type);
                const host = getUrlHostnameLabel(res.url);
                const isNoteExpanded = Boolean(expandedNotesMap[res.id]);
                const isUsedSource = isStudied && target.studyMeta?.sourceLabel && target.studyMeta.sourceLabel === res.title;

                return (
                  <li
                    key={res.id}
                    className={`rounded-2xl border p-3 sm:p-3.5 ${
                      isUsedSource
                        ? 'border-emerald-500/50 bg-emerald-500/[0.06]'
                        : res.isPinned
                        ? 'border-amber-500/45 bg-amber-500/[0.04]'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-xl">
                        {meta.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--color-text-muted)]">
                          <span className="font-semibold">{meta.label}</span>
                          {res.isPinned && <span className="font-semibold text-amber-600 dark:text-amber-300">⭐ Sabit</span>}
                          {res.scope === 'subject' && (
                            <span className="inline-flex items-center gap-1">
                              <Layers size={11} /> Tüm ders
                            </span>
                          )}
                          {res.scope === 'unit' && <span>Ünite kaynağı</span>}
                          {res.scope === 'topic' && !target.topicKey && res.topicName && (
                            <span className="max-w-[180px] truncate">📌 {res.topicName}</span>
                          )}
                          {res.pageNote && <span>📄 {res.pageNote}</span>}
                          {host && <span className="max-w-[150px] truncate">🌐 {host}</span>}
                        </div>
                        <div className="mt-1 break-words text-[15px] font-semibold leading-snug text-[var(--color-text)]">{res.title}</div>
                        {(res.subtitle || res.url) && (
                          <div className="mt-0.5 truncate text-xs text-[var(--color-text-muted)]">{res.subtitle || res.url}</div>
                        )}
                        {isUsedSource && (
                          <span className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <Check size={12} /> Çalışılan kaynak
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Ana eylemler */}
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      {res.url && (
                        <button
                          type="button"
                          onClick={() => onOpenExternalSource?.(res, target)}
                          className={`${BTN} min-w-[110px] flex-1 border border-sky-500/35 bg-sky-500/10 text-sky-700 hover:bg-sky-500/20 dark:text-sky-300 sm:flex-none`}
                        >
                          <ExternalLink size={15} /> Aç
                        </button>
                      )}
                      {res.route && (
                        <button
                          type="button"
                          onClick={() => onNavigateInternalSummary?.(res, target)}
                          className={`${BTN} min-w-[110px] flex-1 border border-indigo-500/35 bg-indigo-500/10 text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300 sm:flex-none`}
                        >
                          <FileText size={15} /> Özeti aç
                        </button>
                      )}
                      {res.noteContent && (
                        <button
                          type="button"
                          aria-expanded={isNoteExpanded}
                          onClick={() => setExpandedNotesMap((prev) => ({ ...prev, [res.id]: !prev[res.id] }))}
                          className={`${BTN} min-w-[110px] flex-1 border border-teal-500/35 bg-teal-500/10 text-teal-700 hover:bg-teal-500/20 dark:text-teal-300 sm:flex-none`}
                        >
                          <FileText size={15} /> {isNoteExpanded ? 'Notu gizle' : 'Notu oku'}
                        </button>
                      )}
                      {target.topicKey && (
                        <button
                          type="button"
                          onClick={() => onMarkStudiedWithSource?.(target, res)}
                          className={`${BTN} min-w-[110px] flex-1 sm:flex-none ${
                            isUsedSource
                              ? 'bg-emerald-600 text-white'
                              : 'border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-600 hover:text-white dark:text-emerald-300'
                          }`}
                        >
                          <Check size={15} /> {isUsedSource ? 'Çalışıldı' : 'Bundan çalıştım'}
                        </button>
                      )}

                      {/* İkincil eylemler: ikon düğmeleri */}
                      <div className="ml-auto flex items-center gap-1.5">
                        {(res.url || res.noteContent) && (
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(res)}
                            aria-label="Bağlantıyı veya notu kopyala"
                            title="Kopyala"
                            className={`${ICON} border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-indigo-500`}
                          >
                            {copiedId === res.id ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                          </button>
                        )}
                        {res.isCustom ? (
                          <>
                            {onUpdateCustomResource && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onUpdateCustomResource(res.id, { isPinned: !res.isPinned })}
                                  aria-pressed={Boolean(res.isPinned)}
                                  aria-label={res.isPinned ? 'Sabitlemeyi kaldır' : 'En üste sabitle'}
                                  title={res.isPinned ? 'Sabitlemeyi kaldır' : 'En üste sabitle'}
                                  className={`${ICON} ${
                                    res.isPinned
                                      ? 'border-amber-500/40 bg-amber-500/15 text-amber-600'
                                      : 'border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-amber-500'
                                  }`}
                                >
                                  <Pin size={16} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openEditForm(res)}
                                  aria-label="Kaynağı düzenle"
                                  title="Düzenle"
                                  className={`${ICON} border-indigo-500/30 bg-indigo-500/10 text-indigo-600 hover:bg-indigo-500/20 dark:text-indigo-300`}
                                >
                                  <Edit3 size={16} />
                                </button>
                              </>
                            )}
                            {onDeleteCustomResource && (
                              <button
                                type="button"
                                onClick={() => onDeleteCustomResource(res.id)}
                                aria-label="Kaynağı sil"
                                title="Sil"
                                className={`${ICON} border-rose-500/30 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20`}
                              >
                                <Trash2 size={16} />
                              </button>
                            )}
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleCustomizeSystemSummary(res)}
                            title="Bu özete kişisel not, sayfa veya düzenleme ekle"
                            className={`${BTN} border border-[var(--color-border)] text-[var(--color-text-muted)] hover:text-indigo-500`}
                          >
                            <Edit3 size={14} /> Not ekle
                          </button>
                        )}
                      </div>
                    </div>

                    {isNoteExpanded && res.noteContent && (
                      <div className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-teal-500/25 bg-[var(--color-bg)] p-3 text-sm leading-relaxed text-[var(--color-text)]">
                        {res.noteContent}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </Modal>
  );
}