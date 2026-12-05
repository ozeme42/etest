import React from 'react';
import { X } from 'lucide-react';
import { getDaysInCurrentMonth } from '../domain/coachingSelectors';
import { inputCls, labelCls } from './CoachingPrimitives';

const MOCK_SUBJECTS = [
  'Türkçe',
  'Matematik',
  'Fen Bilimleri',
  'İnkılap Tarihi',
  'İngilizce',
  'Din Kültürü',
];

export function ManualMockExamModal({
  isOpen,
  onClose,
  manualMock,
  setManualMock,
  updateManualMockSubject,
  onSubmit,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-black text-slate-800 dark:text-slate-100">📊 Fiziksel Deneme Sonucu Ekle</h3>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Kitapçık üzerinden çözdüğün denemenin D/Y/B değerlerini gir, netlerin otomatik hesaplansın.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className={labelCls}>Deneme Adı / Yayın</label>
              <input
                required
                className={inputCls}
                value={manualMock.title}
                onChange={(e) => setManualMock((p) => ({ ...p, title: e.target.value }))}
                placeholder="Örn: Özdebir LGS Türkiye Geneli 3"
              />
            </div>
            <div>
              <label className={labelCls}>Tarih</label>
              <input
                type="date"
                className={inputCls}
                value={manualMock.examDate}
                onChange={(e) => setManualMock((p) => ({ ...p, examDate: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-12 gap-2 text-[11px] font-black uppercase text-slate-400 px-2">
              <div className="col-span-5">Ders</div>
              <div className="col-span-2 text-center text-emerald-500">Doğru</div>
              <div className="col-span-2 text-center text-rose-500">Yanlış</div>
              <div className="col-span-2 text-center">Boş</div>
              <div className="col-span-1 text-right">Net</div>
            </div>

            {MOCK_SUBJECTS.map((subj) => {
              const vals = manualMock.subjects?.[subj] || { d: '', y: '', b: '' };
              const net = (Number(vals.d || 0) - Number(vals.y || 0) / 3).toFixed(2);
              return (
                <div
                  key={subj}
                  className="grid grid-cols-12 items-center gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-2.5 py-2"
                >
                  <div className="col-span-5 text-xs font-extrabold text-slate-700 dark:text-slate-200 truncate">
                    {subj}
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={vals.d}
                      onChange={(e) => updateManualMockSubject(subj, 'd', e.target.value)}
                      className="w-full text-center px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-black text-emerald-600"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={vals.y}
                      onChange={(e) => updateManualMockSubject(subj, 'y', e.target.value)}
                      className="w-full text-center px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-black text-rose-500"
                    />
                  </div>
                  <div className="col-span-2">
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={vals.b}
                      onChange={(e) => updateManualMockSubject(subj, 'b', e.target.value)}
                      className="w-full text-center px-1.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-500"
                    />
                  </div>
                  <div className="col-span-1 text-right text-xs font-black text-indigo-600 dark:text-indigo-400">
                    {net}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-xs font-black cursor-pointer"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-black shadow-md shadow-indigo-500/20 cursor-pointer"
            >
              Deneme Sonucunu Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function HabitMonthlyModal({ habit, onClose, onToggleDate }) {
  if (!habit) return null;
  const { monthName, offset, dates } = getDaysInCurrentMonth();
  const history = habit.history || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-2xl">
        <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">{habit.emoji || '📚'}</span>
            <div>
              <h3 className="text-base font-black text-slate-800 dark:text-slate-100">{habit.name}</h3>
              <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 capitalize">{monthName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-black text-slate-400 mb-2">
          {['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: offset }).map((_, i) => (
            <div key={`empty_${i}`} />
          ))}
          {dates.map(({ dayNum, dateStr }) => {
            const done = Boolean(history[dateStr]);
            return (
              <button
                key={dateStr}
                type="button"
                onClick={() => onToggleDate(habit.id, dateStr)}
                className={`h-9 rounded-xl text-xs font-black transition-all cursor-pointer ${
                  done
                    ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/25'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/50'
                }`}
              >
                {dayNum}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
