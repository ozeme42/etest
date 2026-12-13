import React, { useState, useMemo } from 'react';
import {
  BookOpen,
  Check,
  ExternalLink,
  Plus,
  Trash2,
  Sparkles,
  FileText
} from 'lucide-react';
import Modal from '../ui/Modal';
import {
  STUDY_SOURCE_TYPES,
  getStudySourceTypeMeta
} from '../../utils/curriculumCenterHelpers';

export default function TopicStudyResourceModal({
  isOpen,
  onClose,
  target, // { subject, theme, unit, topicName, topicKey, status, studyMeta }
  resources = [],
  onOpenExternalSource,
  onNavigateInternalSummary,
  onMarkStudiedWithSource,
  onUnmarkStudied,
  onAddCustomResource,
  onDeleteCustomResource,
  onProceedToPractice
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [sourceType, setSourceType] = useState('youtube');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [pageNote, setPageNote] = useState('');
  const [scope, setScope] = useState('topic'); // 'topic' | 'unit'

  const activeTypeMeta = useMemo(() => getStudySourceTypeMeta(sourceType), [sourceType]);

  const isAddFormVisible = showAddForm || resources.length === 0;

  if (!target) return null;

  const isStudied = target.status === 'studied';

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedUrl = url.trim();
    const trimmedNote = pageNote.trim();
    if (!trimmedTitle && !trimmedUrl && !trimmedNote) return;

    const fallbackTitle =
      trimmedTitle ||
      (sourceType === 'book'
        ? `Konu Kitabı${trimmedNote ? ` (${trimmedNote})` : ''}`
        : `${activeTypeMeta.label}: ${target.topicName || target.unit.name}`);

    onAddCustomResource?.({
      id: `cres_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: sourceType,
      title: fallbackTitle,
      url: trimmedUrl,
      pageNote: trimmedNote,
      scope: target.topicKey ? scope : 'unit',
      subjectId: target.subject.id,
      unitId: target.unit.id,
      topicKey: scope === 'topic' ? target.topicKey : '',
      topicName: scope === 'topic' ? target.topicName : '',
      createdAt: new Date().toISOString()
    });

    setTitle('');
    setUrl('');
    setPageNote('');
    setShowAddForm(false);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Konu Anlatım Kaynakları & Çalışma Takibi"
      subtitle={`${target.subject.name} • ${target.unit.name}${target.topicName ? ` • ${target.topicName}` : ''}`}
      icon={BookOpen}
      iconGradient="from-sky-500 via-indigo-500 to-violet-600"
      maxWidth="max-w-2xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="flex items-center gap-2 text-xs font-extrabold">
            {isStudied ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-emerald-600 dark:text-emerald-300">
                <Check size={13} /> Çalışıldı
                {target.studyMeta?.sourceLabel ? ` (${target.studyMeta.sourceLabel})` : ''}
              </span>
            ) : (
              <span className="text-[var(--color-text-muted)]">Çalıştığınız kaynağı seçip işaretleyin</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isStudied && onUnmarkStudied && (
              <button
                type="button"
                onClick={() => onUnmarkStudied(target.topicKey)}
                className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs font-bold text-[var(--color-text-muted)] hover:text-rose-500"
              >
                İşareti Kaldır
              </button>
            )}
            {onProceedToPractice && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onProceedToPractice();
                }}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
              >
                2. Soru Bankasından Çöz →
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 py-1.5 text-xs font-bold text-[var(--color-text)]"
            >
              Kapat
            </button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {/* Source List */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-black text-[var(--color-text)]">
              <Sparkles size={14} className="text-sky-500" /> Mevcut Çalışma Kaynakları ({resources.length})
            </span>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/35 bg-indigo-500/12 px-2.5 py-1 text-xs font-extrabold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
            >
              <Plus size={13} /> {showAddForm ? 'Formu Gizle' : 'YouTube / EBA / Kitap Ekle'}
            </button>
          </div>

          {/* Add Custom Source Inline Form */}
          {isAddFormVisible && (
            <form
              onSubmit={handleAddSubmit}
              className="rounded-2xl border border-indigo-500/30 bg-indigo-500/6 p-3.5 flex flex-col gap-3"
            >
              <div className="flex flex-wrap gap-1.5">
                {STUDY_SOURCE_TYPES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSourceType(st.id)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-extrabold transition ${
                      sourceType === st.id
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]'
                    }`}
                  >
                    {st.emoji} {st.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    sourceType === 'book'
                      ? 'Kitap adı (ör. Hız Konu Anlatımlı)'
                      : 'Kaynak başlığı (ör. Tonguç Kesirler)'
                  }
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                />
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder={activeTypeMeta.placeholder}
                  className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-2 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="text"
                  value={pageNote}
                  onChange={(e) => setPageNote(e.target.value)}
                  placeholder="Sayfa aralığı veya not (ör. Sf. 42-48)"
                  className="flex-1 min-w-[200px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 py-1.5 text-xs font-bold text-[var(--color-text)] outline-none focus:border-indigo-500"
                />
                {target.topicKey && (
                  <div className="flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-0.5 text-[11px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setScope('topic')}
                      className={`cursor-pointer rounded-lg px-2 py-1 ${
                        scope === 'topic' ? 'bg-indigo-600 text-white' : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      Bu Alt Başlık
                    </button>
                    <button
                      type="button"
                      onClick={() => setScope('unit')}
                      className={`cursor-pointer rounded-lg px-2 py-1 ${
                        scope === 'unit' ? 'bg-indigo-600 text-white' : 'text-[var(--color-text-muted)]'
                      }`}
                    >
                      Tüm Bölüm
                    </button>
                  </div>
                )}
                <button
                  type="submit"
                  className="cursor-pointer rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-700"
                >
                  Kaynağı Ekle
                </button>
              </div>
            </form>
          )}

          {resources.length === 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 px-3 py-2 text-xs font-bold text-amber-700 dark:text-amber-300">
              Bu alt başlık için henüz kayıtlı bir çalışma kaynağı yok. Yukarıdan YouTube, EBA, Konu Kitabı veya başka bir bağlantı ekleyip doğrudan &quot;Bundan Çalıştım&quot; işaretleyebilirsiniz.
            </div>
          )}

          {resources.map((res) => {
            const meta = getStudySourceTypeMeta(res.type);
            const isUsedSource =
              isStudied &&
              target.studyMeta?.sourceLabel &&
              target.studyMeta.sourceLabel === res.title;

            return (
              <div
                key={res.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border p-3 transition ${
                  isUsedSource
                    ? 'border-emerald-500/45 bg-emerald-500/8'
                    : 'border-[var(--color-border)] bg-[var(--color-surface-hover)]/45'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-black ${meta.badgeClass}`}>
                      {meta.emoji} {meta.label}
                    </span>
                    {res.scope === 'unit' && (
                      <span className="rounded-md bg-violet-500/12 px-1.5 py-0.5 text-[10px] font-bold text-violet-600 dark:text-violet-300">
                        Bölüm Kaynağı
                      </span>
                    )}
                    {res.pageNote && (
                      <span className="rounded-md bg-amber-500/12 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        📄 {res.pageNote}
                      </span>
                    )}
                    {isUsedSource && (
                      <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-black text-emerald-600 dark:text-emerald-300">
                        ✓ Çalışılan Kaynak
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs sm:text-sm font-extrabold text-[var(--color-text)] truncate">
                    {res.title}
                  </div>
                  {(res.subtitle || res.url) && (
                    <div className="mt-0.5 text-[11px] font-semibold text-[var(--color-text-muted)] truncate">
                      {res.subtitle || res.url}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  {res.url && (
                    <button
                      type="button"
                      onClick={() => onOpenExternalSource?.(res, target)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-sky-500/35 bg-sky-500/10 px-2.5 py-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                    >
                      <ExternalLink size={12} /> Aç
                    </button>
                  )}
                  {res.route && (
                    <button
                      type="button"
                      onClick={() => onNavigateInternalSummary?.(res, target)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-extrabold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
                    >
                      <FileText size={12} /> Özeti Aç
                    </button>
                  )}
                  {target.topicKey && (
                    <button
                      type="button"
                      onClick={() => onMarkStudiedWithSource?.(target, res)}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-extrabold transition ${
                        isUsedSource
                          ? 'bg-emerald-600 text-white'
                          : 'border border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white'
                      }`}
                    >
                      <Check size={12} /> {isUsedSource ? 'Çalışıldı' : 'Bundan Çalıştım'}
                    </button>
                  )}
                  {res.isCustom && onDeleteCustomResource && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomResource(res.id)}
                      title="Özel kaynağı sil"
                      className="inline-flex cursor-pointer items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/8 p-1.5 text-rose-500 hover:bg-rose-500 hover:text-white"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
