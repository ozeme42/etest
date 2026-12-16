import React, { useState, useMemo } from 'react';
import { CheckCircle2, ClipboardCheck, KeyRound, Delete, ArrowLeft, Info } from 'lucide-react';

export default function NoAnswerKeyTestPanel({
  testName = 'Test',
  bookTitle = 'Soru Bankası',
  subjectName = '',
  unitName = '',
  questionCount = 20,
  startQuestionNumber = 1,
  optionCount = 4,
  penaltyRatio = 3,
  onSaveQuickResult,
  onSaveAnswerKey,
  onGoBack
}) {
  const totalQ = Math.max(1, Number(questionCount) || 20);
  const startQ = Math.max(1, Number(startQuestionNumber) || 1);
  const letters = optionCount >= 5 ? ['A', 'B', 'C', 'D', 'E'] : ['A', 'B', 'C', 'D'];

  const [mode, setMode] = useState('quick'); // 'quick' | 'key'
  const [correct, setCorrect] = useState(0);
  const [wrong, setWrong] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const [keyInput, setKeyInput] = useState('');

  const safeCorrect = Math.max(0, Math.min(totalQ, Number(correct) || 0));
  const safeWrong = Math.max(0, Math.min(totalQ - safeCorrect, Number(wrong) || 0));
  const blank = Math.max(0, totalQ - safeCorrect - safeWrong);
  const net = Math.max(
    0,
    Number((safeCorrect - (penaltyRatio > 0 ? safeWrong / penaltyRatio : 0)).toFixed(2))
  );
  const scorePct = totalQ > 0 ? Math.round((safeCorrect / totalQ) * 100) : 0;

  const parsedLetters = useMemo(() => {
    const allowedRegex = optionCount >= 5 ? /[A-E]/g : /[A-D]/g;
    const matches = String(keyInput || '').toUpperCase().match(allowedRegex) || [];
    return matches.slice(0, totalQ);
  }, [keyInput, optionCount, totalQ]);

  const handleQuickSubmit = async (e) => {
    e.preventDefault();
    if (isSaving || !onSaveQuickResult) return;
    setIsSaving(true);
    try {
      await onSaveQuickResult({
        correct: safeCorrect,
        wrong: safeWrong,
        blank,
        totalQuestions: totalQ,
        net,
        scorePct
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveKey = async (e) => {
    e.preventDefault();
    if (isSaving || parsedLetters.length === 0 || !onSaveAnswerKey) return;
    setIsSaving(true);
    try {
      const keyObj = {};
      parsedLetters.forEach((letter, idx) => {
        keyObj[String(startQ + idx)] = letter;
      });
      await onSaveAnswerKey(keyObj);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4 sm:p-6 shadow-sm space-y-5">
      <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5">
        <Info className="w-5 h-5 text-amber-600 dark:text-amber-300 shrink-0 mt-0.5" />
        <div className="min-w-0 space-y-1">
          <div className="text-sm font-bold text-[var(--color-text)]">
            Bu test için henüz cevap anahtarı yok
          </div>
          <p className="text-xs text-[var(--color-text-secondary)]">
            <strong>{bookTitle}</strong>
            {subjectName ? ` · ${subjectName}` : ''}
            {unitName ? ` › ${unitName}` : ''} — <strong>{testName}</strong> ({totalQ} soru).
            Kendi kitabından çözdüysen doğrudan doğru/yanlış sayını girebilir veya istersen cevap anahtarı ekleyip optik form açabilirsin.
          </p>
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1.5">
        <button
          type="button"
          onClick={() => setMode('quick')}
          aria-pressed={mode === 'quick'}
          className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
            mode === 'quick'
              ? 'bg-emerald-600 text-white shadow-sm'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          <ClipboardCheck className="w-4 h-4 shrink-0" />
          <span>Kitaptan Çözdüm (D/Y Gir)</span>
        </button>
        <button
          type="button"
          onClick={() => setMode('key')}
          aria-pressed={mode === 'key'}
          className={`min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
            mode === 'key'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]'
          }`}
        >
          <KeyRound className="w-4 h-4 shrink-0" />
          <span>Cevap Anahtarı Gir & Optik Aç</span>
        </button>
      </div>

      {mode === 'quick' ? (
        <form onSubmit={handleQuickSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-3">
              <label className="block text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-1.5">
                Doğru Sayısı
              </label>
              <input
                type="number"
                min={0}
                max={totalQ}
                value={safeCorrect}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(totalQ, Number(e.target.value) || 0));
                  setCorrect(val);
                  if (val + safeWrong > totalQ) setWrong(Math.max(0, totalQ - val));
                }}
                className="w-full min-h-[44px] rounded-xl border border-emerald-500/30 bg-[var(--color-surface)] px-3 text-center text-base font-bold text-[var(--color-text)]"
              />
            </div>

            <div className="rounded-xl border border-rose-500/30 bg-rose-500/8 p-3">
              <label className="block text-xs font-semibold text-rose-700 dark:text-rose-300 mb-1.5">
                Yanlış Sayısı
              </label>
              <input
                type="number"
                min={0}
                max={Math.max(0, totalQ - safeCorrect)}
                value={safeWrong}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(totalQ - safeCorrect, Number(e.target.value) || 0));
                  setWrong(val);
                }}
                className="w-full min-h-[44px] rounded-xl border border-rose-500/30 bg-[var(--color-surface)] px-3 text-center text-base font-bold text-[var(--color-text)]"
              />
            </div>

            <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 flex flex-col justify-between">
              <span className="text-xs font-semibold text-[var(--color-text-muted)]">Boş & Net</span>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-sm font-bold text-[var(--color-text)]">{blank} Boş</span>
                <span className="text-sm font-bold text-indigo-600 dark:text-indigo-300">
                  {net} Net · %{scorePct}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={onGoBack}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] px-4 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]"
            >
              <ArrowLeft className="w-4 h-4" />
              Geri dön
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isSaving ? 'Kaydediliyor...' : 'Sonucu Kaydet'}
            </button>
          </div>
        </form>
      ) : (
        <form onSubmit={handleSaveKey} className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[var(--color-text)]">
                Cevap anahtarı harfleri ({parsedLetters.length}/{totalQ} soru)
              </label>
              <button
                type="button"
                onClick={() => setKeyInput('')}
                className="text-xs font-semibold text-rose-500 hover:underline"
              >
                Temizle
              </button>
            </div>

            <textarea
              rows={2}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Kitabın arkasındaki anahtarı yaz veya yapıştır: Örn: ABCDA DCBAD..."
              className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-3 text-base sm:text-sm font-mono uppercase tracking-wider text-[var(--color-text)]"
            />

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-[var(--color-text-muted)]">Hızlı tuşla:</span>
              {letters.map((ltr) => (
                <button
                  key={ltr}
                  type="button"
                  disabled={parsedLetters.length >= totalQ}
                  onClick={() => setKeyInput((prev) => `${prev}${ltr}`)}
                  className="min-w-[44px] min-h-[44px] rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-sm font-bold text-[var(--color-text)] hover:border-indigo-500 hover:bg-indigo-500/10 disabled:opacity-40"
                >
                  {ltr}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setKeyInput((prev) => prev.slice(0, -1))}
                aria-label="Son harfi sil"
                className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text-muted)] hover:text-rose-500"
              >
                <Delete className="w-4 h-4" />
              </button>
            </div>
          </div>

          {parsedLetters.length > 0 && (
            <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)]/50 p-2.5 max-h-[120px] overflow-y-auto">
              {parsedLetters.map((ltr, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--color-text)]"
                >
                  <span className="text-[var(--color-text-muted)]">{startQ + idx}.</span>
                  <span className="text-indigo-600 dark:text-indigo-300">{ltr}</span>
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={onGoBack}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] px-4 text-xs font-semibold text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)]"
            >
              <ArrowLeft className="w-4 h-4" />
              Geri dön
            </button>
            <button
              type="submit"
              disabled={isSaving || parsedLetters.length === 0}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              {isSaving ? 'Kaydediliyor...' : 'Cevap Anahtarını Kaydet & Optiğe Geç'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}