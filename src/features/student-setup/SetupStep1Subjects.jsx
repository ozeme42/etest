import React, { useState } from 'react';
import { Sparkles, Plus, Trash2, ListPlus, CheckCircle2 } from 'lucide-react';

export default function SetupStep1Subjects({
  gradeOptions,
  selectedGradeId,
  activeGradeInfo,
  gradeSavedNotice,
  onSelectGrade,
  topicPoolDraft,
  poolFeedback,
  gradeTree = [],
  onLoadGradeCurriculum,
  onLoadSingleGradeSubject,
  onClearAllSubjects,
  onAddCustomSubject,
  onRemoveSubject,
  onBulkAddTopics,
  onRemoveTopic
}) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [bulkUnitName, setBulkUnitName] = useState('');
  const [bulkTopicsText, setBulkTopicsText] = useState('');

  const currentSubj = topicPoolDraft[selectedIdx] || topicPoolDraft[0] || null;
  const effectiveIdx = currentSubj ? topicPoolDraft.indexOf(currentSubj) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--color-text)]">1. Sınıfını seç</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Sınıf seçtiğinde ilgili MEB / okul derslerin ve konuların otomatik önerilir
            </p>
          </div>
          {gradeSavedNotice && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {gradeSavedNotice}
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {gradeOptions.map((g) => {
            const isSelected =
              String(selectedGradeId) === String(g.id) || activeGradeInfo?.gradeLabel === g.name;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => onSelectGrade(g)}
                aria-pressed={isSelected}
                className={`min-h-[44px] px-4 rounded-xl border text-sm font-semibold transition-all ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-600 text-white shadow-sm'
                    : 'border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] hover:border-indigo-500/40'
                }`}
              >
                {g.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--color-text)]">Derslerin ve toplu konu ekleme</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Şu an {topicPoolDraft.length} ders ·{' '}
              {topicPoolDraft.reduce((a, s) => a + (s.topics?.length || 0), 0)} konu tanımlı
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSelectedIdx(0);
                onLoadGradeCurriculum();
              }}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/12 border border-indigo-500/30 px-3.5 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
            >
              <Sparkles className="w-4 h-4" />
              {activeGradeInfo?.gradeLabel || 'Sınıf'} tüm MEB derslerini yükle
            </button>
            {topicPoolDraft.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedIdx(0);
                  onClearAllSubjects();
                }}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-500/20"
              >
                <Trash2 className="w-4 h-4" />
                Tümünü temizle
              </button>
            )}
          </div>
        </div>

        {gradeTree.length > 0 && (
          <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3 space-y-2">
            <div className="text-[11px] font-semibold text-[var(--color-text-muted)]">
              İstersen {activeGradeInfo?.gradeLabel || 'sınıf'} müfredatından tek tek seçerek ekle:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {gradeTree.map((gSubj) => {
                const alreadyAdded = topicPoolDraft.some(
                  (p) => p.name.toLowerCase() === gSubj.name.toLowerCase()
                );
                const tCount = (gSubj.units || []).reduce((a, u) => a + (u.topics?.length || 0), 0);
                return (
                  <button
                    key={gSubj.name}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => onLoadSingleGradeSubject(gSubj)}
                    className={`min-h-[36px] inline-flex items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                      alreadyAdded
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 opacity-75 cursor-default'
                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-indigo-500/50 hover:bg-indigo-500/5'
                    }`}
                  >
                    <span>{alreadyAdded ? '✓' : '+'} {gSubj.name}</span>
                    <span className="text-[10px] opacity-70">({tCount})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {poolFeedback && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            {poolFeedback}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newSubjectName.trim()) return;
                onAddCustomSubject(newSubjectName.trim());
                setNewSubjectName('');
                setSelectedIdx(topicPoolDraft.length);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newSubjectName}
                onChange={(e) => setNewSubjectName(e.target.value)}
                placeholder="Özel ders ekle (Örn: Görsel Sanatlar)"
                className="flex-1 min-w-0 min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-3 text-base sm:text-sm text-[var(--color-text)] focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Plus className="w-4 h-4" />
                <span className="ml-1">Ekle</span>
              </button>
            </form>

            <div className="divide-y divide-[var(--color-border)] rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40 max-h-[340px] overflow-y-auto">
              {topicPoolDraft.length === 0 ? (
                <div className="p-4 text-xs text-[var(--color-text-muted)] text-center">
                  Henüz ders yok. Yukarıdan MEB derslerini yükle veya yeni ders ekle.
                </div>
              ) : (
                topicPoolDraft.map((subj, idx) => {
                  const active = effectiveIdx === idx;
                  return (
                    <div
                      key={subj.id || subj.name}
                      className={`flex items-center justify-between gap-2 px-3 py-2 transition-colors ${
                        active ? 'bg-indigo-500/12' : 'hover:bg-[var(--color-surface-hover)]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedIdx(idx)}
                        className="flex-1 min-w-0 min-h-[44px] flex items-center justify-between gap-2 text-left"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: subj.color || '#6366f1' }}
                          />
                          <span className="text-sm font-semibold text-[var(--color-text)] truncate">
                            {subj.name}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-[var(--color-text-muted)] shrink-0">
                          {subj.topics?.length || 0} konu
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedIdx(0);
                          onRemoveSubject(idx);
                        }}
                        aria-label={`${subj.name} dersini kaldır`}
                        className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-[var(--color-text-muted)] hover:text-rose-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/40 p-3.5">
            {currentSubj ? (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--color-text)]">
                    {currentSubj.name} · Konuları
                  </h3>
                  <span className="text-xs text-[var(--color-text-muted)]">
                    Her satıra 1 konu yazıp toplu ekle
                  </span>
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={bulkUnitName}
                    onChange={(e) => setBulkUnitName(e.target.value)}
                    placeholder="İsteğe bağlı ünite/tema adı (Örn: 2. Ünite)"
                    className="w-full min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-base sm:text-sm text-[var(--color-text)] focus:border-indigo-500 focus:outline-none"
                  />
                  <textarea
                    rows={3}
                    value={bulkTopicsText}
                    onChange={(e) => setBulkTopicsText(e.target.value)}
                    placeholder={'Toplu konu yapıştır (her satır 1 konu):\nKesirlerle Toplama\nOndalık Gösterim\nYüzdeler'}
                    className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-base sm:text-sm text-[var(--color-text)] focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!bulkTopicsText.trim()) return;
                      onBulkAddTopics(effectiveIdx, bulkTopicsText, bulkUnitName);
                      setBulkTopicsText('');
                    }}
                    className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <ListPlus className="w-4 h-4" />
                    Satırdaki konuları toplu ekle
                  </button>
                </div>

                <div className="max-h-[210px] overflow-y-auto divide-y divide-[var(--color-border)] rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
                  {(currentSubj.topics || []).length === 0 ? (
                    <div className="p-3 text-xs text-[var(--color-text-muted)]">
                      Bu derse henüz konu eklenmemiş.
                    </div>
                  ) : (
                    currentSubj.topics.map((tp) => (
                      <div key={tp.id || tp.name} className="flex items-center justify-between gap-2 px-3 py-2">
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-[var(--color-text)] break-words">
                            {tp.name}
                          </div>
                          {tp.unitName && (
                            <div className="text-[11px] text-[var(--color-text-muted)] truncate">{tp.unitName}</div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveTopic(effectiveIdx, tp.id)}
                          aria-label={`${tp.name} konusunu sil`}
                          className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:text-rose-500 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <div className="py-10 text-center text-xs text-[var(--color-text-muted)]">
                Konularını düzenlemek için soldan bir ders seç.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}