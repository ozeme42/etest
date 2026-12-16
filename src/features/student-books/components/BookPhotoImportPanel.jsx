import React, { useState } from 'react';
import { Camera, FileText, Sparkles, Trash2, Plus, KeyRound, ImagePlus, AlertCircle } from 'lucide-react';
import {
  compressPhotoFileToDataUrl,
  analyzeBookPhotosWithAi,
  parseRichBookStructureText
} from '../../../services/bookPhotoImportService';

export default function BookPhotoImportPanel({
  mode = 'photo', // 'photo' | 'tree-text'
  userId,
  optionCount = 4,
  fallbackSubject = 'Genel',
  treeSubjects = [],
  setTreeSubjects,
  onDetectedBookMeta
}) {
  const [tocImages, setTocImages] = useState([]);
  const [answerImages, setAnswerImages] = useState([]);
  const [rawText, setRawText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleFilesSelected = async (fileList, target) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;
    setErrorMsg('');
    try {
      const compressed = await Promise.all(files.map((f) => compressPhotoFileToDataUrl(f)));
      if (target === 'toc') {
        setTocImages((prev) => [...prev, ...compressed]);
      } else {
        setAnswerImages((prev) => [...prev, ...compressed]);
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Fotoğraflar yüklenemedi.');
    }
  };

  const handleAnalyzePhotos = async () => {
    setErrorMsg('');
    setInfoMsg('');
    setIsAnalyzing(true);
    try {
      const res = await analyzeBookPhotosWithAi({
        tocImages,
        answerImages,
        userId,
        defaultOptionCount: optionCount
      });
      setTreeSubjects(res.subjects || []);
      if (onDetectedBookMeta && (res.bookTitle || res.publisher)) {
        onDetectedBookMeta({ title: res.bookTitle, publisher: res.publisher });
      }
      const totalTests = (res.subjects || []).reduce(
        (acc, s) =>
          acc +
          (s.directTests?.length || 0) +
          (s.topics || []).reduce((ta, tp) => ta + (tp.tests?.length || 0), 0),
        0
      );
      setInfoMsg(`${res.subjects?.length || 0} ders ve ${totalTests} test otomatik algılandı. Aşağıdan düzenleyip kaydedebilirsin.`);
    } catch (err) {
      setErrorMsg(err?.message || 'Fotoğraf analizi başarısız oldu.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleParseText = () => {
    setErrorMsg('');
    setInfoMsg('');
    const parsed = parseRichBookStructureText(rawText, optionCount, fallbackSubject);
    if (parsed.length === 0) {
      setErrorMsg('En az bir konu veya test satırı yazın.');
      return;
    }
    setTreeSubjects(parsed);
    const totalTests = parsed.reduce(
      (acc, s) =>
        acc +
        (s.directTests?.length || 0) +
        (s.topics || []).reduce((ta, tp) => ta + (tp.tests?.length || 0), 0),
      0
    );
    setInfoMsg(`${parsed.length} ders, ${totalTests} test önizlemeye aktarıldı.`);
  };

  const updateTestField = (sIdx, tpIdx, tIdx, field, val) => {
    setTreeSubjects((prev) =>
      prev.map((s, si) => {
        if (si !== sIdx) return s;
        if (tpIdx === null) {
          return {
            ...s,
            directTests: (s.directTests || []).map((t, ti) => (ti === tIdx ? { ...t, [field]: val } : t))
          };
        }
        return {
          ...s,
          topics: (s.topics || []).map((tp, tpi) =>
            tpi !== tpIdx
              ? tp
              : {
                  ...tp,
                  tests: (tp.tests || []).map((t, ti) => (ti === tIdx ? { ...t, [field]: val } : t))
                }
          )
        };
      })
    );
  };

  const removeTest = (sIdx, tpIdx, tIdx) => {
    setTreeSubjects((prev) =>
      prev.map((s, si) => {
        if (si !== sIdx) return s;
        if (tpIdx === null) {
          return { ...s, directTests: (s.directTests || []).filter((_, ti) => ti !== tIdx) };
        }
        return {
          ...s,
          topics: (s.topics || []).map((tp, tpi) =>
            tpi !== tpIdx ? tp : { ...tp, tests: (tp.tests || []).filter((_, ti) => ti !== tIdx) }
          )
        };
      })
    );
  };

  const addQuickTestToTopic = (sIdx, tpIdx) => {
    setTreeSubjects((prev) =>
      prev.map((s, si) => {
        if (si !== sIdx) return s;
        const newT = {
          id: `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          name: 'Yeni Test',
          questionCount: 12,
          answerKeyStr: ''
        };
        if (tpIdx === null) {
          return { ...s, directTests: [...(s.directTests || []), newT] };
        }
        return {
          ...s,
          topics: (s.topics || []).map((tp, tpi) =>
            tpi !== tpIdx ? tp : { ...tp, tests: [...(tp.tests || []), newT] }
          )
        };
      })
    );
  };

  const totalTestsCount = treeSubjects.reduce(
    (acc, s) =>
      acc +
      (s.directTests?.length || 0) +
      (s.topics || []).reduce((ta, tp) => ta + (tp.tests?.length || 0), 0),
    0
  );

  return (
    <div className="space-y-4">
      {mode === 'photo' ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* TOC Upload */}
            <div className="rounded-2xl border border-dashed border-indigo-500/40 bg-indigo-500/5 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text)]">
                  <Camera className="w-4 h-4 text-indigo-500" />
                  <span>İçindekiler Fotoları ({tocImages.length})</span>
                </div>
                <label className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 text-xs font-semibold text-white cursor-pointer hover:bg-indigo-700">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Foto Seç</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files, 'toc')}
                  />
                </label>
              </div>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                Konuları, üniteleri ve test adlarını otomatik çıkarır.
              </p>
              {tocImages.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {tocImages.map((img, i) => (
                    <div key={i} className="relative w-14 h-16 rounded-lg overflow-hidden border border-[var(--color-border)]">
                      <img src={img.dataUrl} alt={`İçindekiler ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setTocImages((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label="Fotoğrafı kaldır"
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-950/80 text-white text-xs flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Answer Key / Solution Pages Upload */}
            <div className="rounded-2xl border border-dashed border-emerald-500/40 bg-emerald-500/5 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text)]">
                  <KeyRound className="w-4 h-4 text-emerald-500" />
                  <span>Cevap Anahtarı / Çözüm ({answerImages.length})</span>
                </div>
                <label className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white cursor-pointer hover:bg-emerald-700">
                  <ImagePlus className="w-3.5 h-3.5" />
                  <span>Foto Seç</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => handleFilesSelected(e.target.files, 'answer')}
                  />
                </label>
              </div>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                Test soru sayılarını ve cevap anahtarı harflerini otomatik eşleştirir.
              </p>
              {answerImages.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {answerImages.map((img, i) => (
                    <div key={i} className="relative w-14 h-16 rounded-lg overflow-hidden border border-[var(--color-border)]">
                      <img src={img.dataUrl} alt={`Cevap Anahtarı ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setAnswerImages((prev) => prev.filter((_, idx) => idx !== i))}
                        aria-label="Fotoğrafı kaldır"
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-950/80 text-white text-xs flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            disabled={isAnalyzing || (tocImages.length === 0 && answerImages.length === 0)}
            onClick={handleAnalyzePhotos}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            {isAnalyzing
              ? 'Fotoğraflar inceleniyor (konu, test ve anahtar algılanıyor)...'
              : 'Fotoğraflardan Konu, Test ve Cevap Anahtarını Algıla'}
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-3.5 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--color-text)]">
            <FileText className="w-4 h-4 text-indigo-500" />
            <span>Toplu Konu, Test & Cevap Anahtarı Metni Yapıştır</span>
          </div>
          <p className="text-[11px] text-[var(--color-text-secondary)] leading-relaxed">
            Desteklenen formatlar: <strong>Ders &gt; Konu &gt; Test 1 : ABCDABCD</strong> veya{' '}
            <strong>Kesirler (4 Test)</strong> veya <strong>Türkçe | 15 | 12 | ABCD... DCBA...</strong>
          </p>
          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={
              'Matematik > Doğal Sayılar > Test 1 : ABCDABCDABCD\nMatematik > Doğal Sayılar > Test 2 : DCBADCBAABCD\nMatematik > Kesirler (3 Test)\nTürkçe | 10 | 12'
            }
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-base sm:text-sm font-mono text-[var(--color-text)]"
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleParseText}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Sparkles className="w-4 h-4" />
              Konu ve Testleri Önizle
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300">
          {infoMsg}
        </div>
      )}

      {/* Preview & Inline Edit Tree */}
      {treeSubjects.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--color-text)]">
              Algılanan & Eklenecek İçerik ({treeSubjects.length} ders · {totalTestsCount} test)
            </span>
          </div>

          <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
            {treeSubjects.map((subj, sIdx) => (
              <div
                key={subj.id || sIdx}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] pb-2">
                  <span className="text-sm font-bold text-indigo-600 dark:text-indigo-300">
                    {subj.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => addQuickTestToTopic(sIdx, null)}
                    className="text-[11px] font-semibold text-sky-600 dark:text-sky-300 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Test ekle
                  </button>
                </div>

                {/* Direct tests */}
                {(subj.directTests || []).map((t, tIdx) => (
                  <div key={t.id || tIdx} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                    <input
                      type="text"
                      value={t.name}
                      onChange={(e) => updateTestField(sIdx, null, tIdx, 'name', e.target.value)}
                      className="col-span-5 min-h-[36px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 text-xs text-[var(--color-text)]"
                    />
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={t.questionCount}
                      onChange={(e) => updateTestField(sIdx, null, tIdx, 'questionCount', Number(e.target.value))}
                      title="Soru Sayısı"
                      className="col-span-2 min-h-[36px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-1.5 text-center text-xs text-[var(--color-text)]"
                    />
                    <input
                      type="text"
                      value={t.answerKeyStr || ''}
                      placeholder="Anahtar (ABCD...)"
                      onChange={(e) => updateTestField(sIdx, null, tIdx, 'answerKeyStr', e.target.value.toUpperCase())}
                      className="col-span-4 min-h-[36px] rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 font-mono text-xs text-[var(--color-text)]"
                    />
                    <button
                      type="button"
                      onClick={() => removeTest(sIdx, null, tIdx)}
                      aria-label="Testi sil"
                      className="col-span-1 min-h-[36px] inline-flex items-center justify-center text-[var(--color-text-muted)] hover:text-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}

                {/* Topics + Tests */}
                {(subj.topics || []).map((tp, tpIdx) => (
                  <div key={tp.id || tpIdx} className="space-y-1.5 rounded-lg bg-[var(--color-bg)]/50 p-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--color-text)]">Konu: {tp.name}</span>
                      <button
                        type="button"
                        onClick={() => addQuickTestToTopic(sIdx, tpIdx)}
                        className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-300 inline-flex items-center gap-0.5"
                      >
                        <Plus className="w-3 h-3" /> Test
                      </button>
                    </div>
                    {(tp.tests || []).map((t, tIdx) => (
                      <div key={t.id || tIdx} className="grid grid-cols-12 gap-1.5 items-center text-xs">
                        <input
                          type="text"
                          value={t.name}
                          onChange={(e) => updateTestField(sIdx, tpIdx, tIdx, 'name', e.target.value)}
                          className="col-span-5 min-h-[36px] rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 text-xs text-[var(--color-text)]"
                        />
                        <input
                          type="number"
                          min={1}
                          max={200}
                          value={t.questionCount}
                          onChange={(e) => updateTestField(sIdx, tpIdx, tIdx, 'questionCount', Number(e.target.value))}
                          title="Soru Sayısı"
                          className="col-span-2 min-h-[36px] rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 text-center text-xs text-[var(--color-text)]"
                        />
                        <input
                          type="text"
                          value={t.answerKeyStr || ''}
                          placeholder="Anahtar (ABCD...)"
                          onChange={(e) => updateTestField(sIdx, tpIdx, tIdx, 'answerKeyStr', e.target.value.toUpperCase())}
                          className="col-span-4 min-h-[36px] rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 font-mono text-xs text-[var(--color-text)]"
                        />
                        <button
                          type="button"
                          onClick={() => removeTest(sIdx, tpIdx, tIdx)}
                          aria-label="Testi sil"
                          className="col-span-1 min-h-[36px] inline-flex items-center justify-center text-[var(--color-text-muted)] hover:text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}