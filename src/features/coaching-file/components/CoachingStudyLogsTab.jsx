import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import StatCard from '../../../components/v2/StatCard';
import EmptyState from '../../../components/v2/EmptyState';
import { SUBJECTS, formatCleanDate } from '../domain/coachingSelectors';
import { CoachingCard, inputCls, labelCls } from './CoachingPrimitives';

const ACTIVITIES = ['Konu Çalışma', 'Soru Çözme', 'Tekrar', 'Deneme Analizi', 'Kitap Okuma'];
const DURATION_PRESETS = ['0.5', '1', '1.5', '2', '3'];

export default function CoachingStudyLogsTab({
  dailyLogs,
  totalStudyHours,
  newLog,
  setNewLog,
  handleAddDailyLog,
  handleDeleteDailyLog,
}) {
  const totalQuestions = dailyLogs.reduce((s, l) => s + Number(l.questions || 0), 0);
  const uniqueDays = new Set(dailyLogs.map((l) => l.date).filter(Boolean)).size;
  const sportDays = dailyLogs.filter((l) => l.sportDone).length;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Toplam Çalışma" value={`${totalStudyHours} sa`} icon="⏱️" tone="indigo" />
        <StatCard label="Kayıtlı Soru" value={totalQuestions} icon="✏️" tone="emerald" />
        <StatCard label="Aktif Çalışma Günü" value={uniqueDays} icon="📆" tone="sky" />
        <StatCard label="Spor & Sağlık" value={`${sportDays} Gün`} icon="🏃" tone="rose" />
      </div>

      <CoachingCard emoji="⚡" title="Hızlı Çalışma Kaydı Ekle" subtitle="Eklediğin soru ve saatler günlük sayaçlarına otomatik yansır">
        <form onSubmit={handleAddDailyLog} className="space-y-4">
          {/* Activity Chips */}
          <div>
            <label className={labelCls}>Aktivite Türü</label>
            <div className="flex flex-wrap gap-2">
              {ACTIVITIES.map((act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => setNewLog((p) => ({ ...p, activity: act }))}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                    newLog.activity === act
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {act}
                </button>
              ))}
            </div>
          </div>

          {/* Subject Chips */}
          <div>
            <label className={labelCls}>Ders Seçimi</label>
            <div className="flex flex-wrap gap-1.5">
              {SUBJECTS.slice(0, 10).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setNewLog((p) => ({ ...p, subject: subj }))}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    newLog.subject === subj
                      ? 'bg-violet-600 text-white border-violet-600'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          </div>

          {/* Duration, Questions, Date, Sleep */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className={labelCls}>Tarih</label>
              <input
                type="date"
                className={inputCls}
                value={newLog.date}
                onChange={(e) => setNewLog((p) => ({ ...p, date: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelCls}>Süre (Saat)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                className={inputCls}
                value={newLog.durationHours}
                onChange={(e) => setNewLog((p) => ({ ...p, durationHours: e.target.value }))}
              />
              <div className="flex gap-1 mt-1.5">
                {DURATION_PRESETS.map((dp) => (
                  <button
                    key={dp}
                    type="button"
                    onClick={() => setNewLog((p) => ({ ...p, durationHours: dp }))}
                    className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-black text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    {dp}s
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className={labelCls}>Çözülen Soru</label>
              <input
                type="number"
                min="0"
                className={inputCls}
                value={newLog.questions}
                onChange={(e) => setNewLog((p) => ({ ...p, questions: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelCls}>Uyku (Saat)</label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="16"
                className={inputCls}
                value={newLog.sleepHours}
                onChange={(e) => setNewLog((p) => ({ ...p, sleepHours: e.target.value }))}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(newLog.revisionDone)}
                  onChange={(e) => setNewLog((p) => ({ ...p, revisionDone: e.target.checked }))}
                  className="rounded border-slate-300 text-indigo-600"
                />
                🔄 Günlük Tekrar Yapıldı
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(newLog.sportDone)}
                  onChange={(e) => setNewLog((p) => ({ ...p, sportDone: e.target.checked }))}
                  className="rounded border-slate-300 text-rose-500"
                />
                🏃 Spor / Yürüyüş Yapıldı
              </label>
            </div>

            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md shadow-indigo-500/20 cursor-pointer"
            >
              <Plus size={15} /> Çalışmayı Kaydet
            </button>
          </div>
        </form>
      </CoachingCard>

      <CoachingCard emoji="📋" title="Çalışma Geçmişim">
        {dailyLogs.length > 0 ? (
          <div className="space-y-2.5">
            {dailyLogs.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 px-4 py-3"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-black text-sm text-slate-800 dark:text-slate-100">{log.subject}</span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 text-[11px] font-extrabold">
                      {log.activity}
                    </span>
                    {log.revisionDone && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-extrabold">
                        🔄 Tekrar
                      </span>
                    )}
                    {log.sportDone && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-extrabold">
                        🏃 Spor
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    {formatCleanDate(log.date)} • Uyku: {log.sleepHours || 8} sa
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs font-black text-indigo-600 dark:text-indigo-400">{log.durationHours || 0} saat</div>
                    <div className="text-xs font-black text-emerald-600 dark:text-emerald-400">{log.questions || 0} soru</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDailyLog(log.id)}
                    aria-label="Çalışmayı sil"
                    className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon="⏱️"
            title="Henüz çalışma kaydı yok"
            description="Bugünkü çalışmanı yukarıdan eklediğinde grafik ve geçmişin oluşmaya başlar."
          />
        )}
      </CoachingCard>
    </div>
  );
}
