import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookMarked,
  ExternalLink,
  Plus,
  Sparkles,
  Trash2
} from 'lucide-react';
import Modal from '../../../components/ui/Modal';

import { STUDY_SOURCE_TYPES, getStudySourceTypeMeta } from '../domain/studySourceTypes';

function normalizeUrl(raw = '') {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

export default function StudySourceModal({
  isOpen,
  onClose,
  stage,
  config,
  onSaveConfig
}) {
  const [sourceType, setSourceType] = useState('derslig');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [pages, setPages] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const themeId = stage?.id ? String(stage.id) : '';
  const currentList = useMemo(() => {
    if (!themeId) return [];
    const list = config?.studySourcesByTheme?.[themeId];
    return Array.isArray(list) ? list : [];
  }, [config, themeId]);

  const firstDersligUrl = useMemo(() => {
    if (!stage?.subTopics) return '';
    const hit = stage.subTopics.find((st) => st && st.unitUrl);
    return hit?.unitUrl || '';
  }, [stage]);

  if (!isOpen || !stage) return null;

  const persistList = async (nextList) => {
    setSaving(true);
    try {
      const nextMap = { ...(config?.studySourcesByTheme || {}) };
      if (nextList.length === 0) {
        delete nextMap[themeId];
      } else {
        nextMap[themeId] = nextList;
      }
      await onSaveConfig?.({
        ...config,
        studySourcesByTheme: nextMap
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const typeMeta = getStudySourceTypeMeta(sourceType);
    const cleanTitle = title.trim() || `${typeMeta.label} · ${stage.shortTitle || stage.name}`;
    const cleanUrl = normalizeUrl(url);
    const entry = {
      id: `ss_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      type: sourceType,
      title: cleanTitle,
      url: cleanUrl,
      pages: pages.trim(),
      note: note.trim(),
      createdAt: new Date().toISOString()
    };
    await persistList([...currentList, entry]);
    setTitle('');
    setUrl('');
    setPages('');
    setNote('');
  };

  const handleRemove = async (id) => {
    await persistList(currentList.filter((item) => item.id !== id));
  };

  const handleMove = async (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= currentList.length) return;
    const copy = [...currentList];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    await persistList(copy);
  };

  const handleUseDersligQuickFill = () => {
    setSourceType('derslig');
    setTitle(`Derslig · ${stage.shortTitle || stage.name}`);
    if (firstDersligUrl) setUrl(firstDersligUrl);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Konu Çalışma Kaynakları"
      subtitle={`Adım ${stage.stepNumber} · ${stage.shortTitle || stage.name}`}
      icon={BookMarked}
      iconGradient="from-violet-500 to-indigo-600"
      maxWidth="max-w-2xl"
      footer={
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white transition hover:bg-indigo-700"
        >
          Tamam
        </button>
      }
    >
      <div className="space-y-5">
        {/* Existing study sources */}
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h4 className="m-0 text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)]">
              Bağlı Kaynaklar ({currentList.length})
            </h4>
            {firstDersligUrl && (
              <button
                type="button"
                onClick={handleUseDersligQuickFill}
                className="inline-flex items-center gap-1 rounded-lg bg-violet-500/14 px-2.5 py-1 text-[11px] font-black text-violet-700 transition hover:bg-violet-600 hover:text-white dark:text-violet-300"
              >
                <Sparkles size={12} />
                Derslig Linkini Doldur
              </button>
            )}
          </div>

          {currentList.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-bg)]/50 p-4 text-center text-xs font-semibold text-[var(--color-text-muted)]">
              Bu adıma henüz konu çalışma kaynağı eklenmedi. Aşağıdan Derslig, EBA, video, kitap veya özel link ekleyebilirsin.
            </div>
          ) : (
            <ul className="space-y-2">
              {currentList.map((src, idx) => {
                const meta = getStudySourceTypeMeta(src.type);
                const Icon = meta.icon;
                return (
                  <li
                    key={src.id}
                    className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/60 p-3"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <span className={`inline-flex shrink-0 items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-black ${meta.badgeClass}`}>
                        <Icon size={12} />
                        {meta.shortLabel}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-black text-[var(--color-text)]">
                          {src.title}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-[var(--color-text-muted)]">
                          {src.pages && <span>📄 {src.pages}</span>}
                          {src.note && <span>· {src.note}</span>}
                          {src.url && (
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 font-bold text-indigo-600 hover:underline dark:text-indigo-300"
                            >
                              Aç <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0 || saving}
                        onClick={() => handleMove(idx, -1)}
                        title="Yukarı taşı"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-30"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={idx === currentList.length - 1 || saving}
                        onClick={() => handleMove(idx, 1)}
                        title="Aşağı taşı"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] disabled:opacity-30"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleRemove(src.id)}
                        title="Kaynağı sil"
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-600 hover:bg-rose-500 hover:text-white dark:text-rose-300"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Add new study source form */}
        <form onSubmit={handleAdd} className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40 p-4">
          <h4 className="m-0 text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)]">
            Yeni Konu Kaynağı Ekle
          </h4>

          {/* Source Type Picker */}
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {STUDY_SOURCE_TYPES.map((t) => {
              const Icon = t.icon;
              const isSel = sourceType === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setSourceType(t.key)}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                    isSel
                      ? `${t.badgeClass} ring-2 ring-indigo-500/30`
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                  }`}
                >
                  <Icon size={14} />
                  <span className="truncate">{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--color-text-muted)]">
                Kaynak Başlığı
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={`Örn: ${getStudySourceTypeMeta(sourceType).shortLabel} Konu Anlatımı`}
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold text-[var(--color-text-muted)]">
                Sayfa / Süre (isteğe bağlı)
              </label>
              <input
                type="text"
                value={pages}
                onChange={(e) => setPages(e.target.value)}
                placeholder="Örn: s. 12–18 veya 15 dk"
                className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-[var(--color-text-muted)]">
              Bağlantı / URL (fiziki kitap ise boş bırakabilirsin)
            </label>
            <input
              type="text"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.derslig.com/... veya https://www.eba.gov.tr/..."
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-bold text-[var(--color-text-muted)]">
              Kısa Not (isteğe bağlı)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Örn: Önce video izle, ardından özet çıkar"
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2 text-xs font-black text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            >
              <Plus size={14} />
              {saving ? 'Kaydediliyor...' : 'Kaynağı Ekle'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}