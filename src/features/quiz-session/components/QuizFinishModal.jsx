import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function QuizFinishModal({
  isOpen,
  title = 'Testi Bitiriyorsunuz',
  answeredCount,
  questionCount,
  onCancel,
  onConfirm,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[999999] flex items-center justify-center bg-slate-950/75 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-6 sm:p-7 text-center shadow-2xl space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
          <CheckCircle2 size={32} />
        </div>
        <h3 className="text-xl font-black text-slate-900 dark:text-slate-50">{title}</h3>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
          <strong className="text-slate-800 dark:text-slate-200">
            {answeredCount}/{questionCount}
          </strong>{' '}
          soru işaretlediniz. Testi tamamlayıp sonuçlarınızı görmek istiyor musunuz?
        </p>
        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-sm cursor-pointer hover:bg-slate-200/70 dark:hover:bg-slate-700"
          >
            Geri Dön
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-black text-sm shadow-lg shadow-emerald-500/25 cursor-pointer hover:opacity-95"
          >
            Testi Bitir
          </button>
        </div>
      </div>
    </div>
  );
}
