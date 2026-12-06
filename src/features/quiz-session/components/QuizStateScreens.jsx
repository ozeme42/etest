import React from 'react';
import { BookOpen, Home } from 'lucide-react';
import { renderV2Icon } from '../../../components/v2/iconUtils';

export function QuizLoadingState({ message = 'Sınav Yükleniyor...' }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-8 py-7 shadow-xl text-center max-w-sm w-full">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center mx-auto mb-4 animate-pulse shadow-lg shadow-indigo-500/25">
          ✨
        </div>
        <p className="text-sm font-black text-slate-800 dark:text-slate-100">{message}</p>
        <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 mt-1">
          Sorular ve veriler hazırlanıyor
        </p>
      </div>
    </div>
  );
}

export function QuizNotFoundState({
  icon = '🔍',
  title = 'Sınav Bulunamadı',
  description = 'Bu teste ait kayıt bulunamadı veya henüz yükleniyor olabilir. Lütfen listenizi kontrol ediniz.',
  primaryLabel = 'Ana Sayfaya Dön',
  onPrimary,
  secondaryLabel = null,
  onSecondary = null,
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
      <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 shadow-xl text-center max-w-md w-full space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900 flex items-center justify-center text-3xl mx-auto">
          {renderV2Icon(icon, 28)}
        </div>
        <h2 className="text-xl font-black text-slate-800 dark:text-slate-100">{title}</h2>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400 leading-relaxed">
          {description}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={onPrimary}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs sm:text-sm font-black shadow-md shadow-indigo-500/20 cursor-pointer"
          >
            <Home size={16} />
            {primaryLabel}
          </button>
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-extrabold cursor-pointer"
            >
              <BookOpen size={16} />
              {secondaryLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
