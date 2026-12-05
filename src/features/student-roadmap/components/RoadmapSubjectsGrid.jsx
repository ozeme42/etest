import React from 'react';
import { ChevronRight, CheckCircle } from 'lucide-react';

export default function RoadmapSubjectsGrid({ dersGroups = [], onSelectSubject }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {dersGroups.map((group) => {
        const isAllDone = group.progress === 100 && group.totalTopics > 0;
        const isInProgress = group.progress > 0 && !isAllDone;

        return (
          <div
            key={group.dersName}
            onClick={() => onSelectSubject(group.dersName)}
            className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/85 p-5 cursor-pointer flex flex-col justify-between gap-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
            style={{ borderTop: `5px solid ${group.theme.color}` }}
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="w-12 h-12 rounded-2xl border flex items-center justify-center text-2xl shrink-0"
                    style={{
                      background: group.theme.bg,
                      borderColor: group.theme.border,
                    }}
                  >
                    {group.theme.icon}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-black text-slate-900 dark:text-white truncate m-0">
                      {group.dersName}
                    </h3>
                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 m-0">
                      {group.totalUnits} Ünite · {group.totalTopics} Konu Adımı
                    </p>
                  </div>
                </div>

                {isAllDone ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 text-[11px] font-black shrink-0">
                    🏆 Bitti
                  </span>
                ) : isInProgress ? (
                  <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-600 dark:text-indigo-300 text-[11px] font-black shrink-0">
                    ⚡ Aktif
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 text-[11px] font-bold shrink-0">
                    ⏳ Başlanmadı
                  </span>
                )}
              </div>

              <div className="mt-2">
                <div className="flex items-baseline justify-between mb-1.5">
                  <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
                    Ders Başarısı
                  </span>
                  <span
                    className="text-lg font-black"
                    style={{ color: isAllDone ? '#10b981' : group.theme.color }}
                  >
                    %{group.progress}
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${group.progress}%`,
                      background: isAllDone
                        ? 'linear-gradient(90deg, #10b981, #059669)'
                        : `linear-gradient(90deg, ${group.theme.color}, #a855f7)`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 mt-1.5">
                  <span>
                    {group.completedTopicsCount} / {group.totalTopics} Tamamlandı
                  </span>
                  <span>+{group.completedTopicsCount * 25} XP</span>
                </div>
              </div>

              {group.nextTopic ? (
                <div className="mt-3 px-3 py-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center gap-2">
                  <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[10px] font-black shrink-0">
                    SIRADAKİ
                  </span>
                  <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">
                    {group.nextTopic.name}
                  </span>
                </div>
              ) : (
                <div className="mt-3 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle size={14} />
                  <span>Tüm konular başarıyla tamamlandı!</span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex items-center justify-between">
              <span
                className="text-xs font-black inline-flex items-center gap-1"
                style={{ color: group.theme.color }}
              >
                Yol Haritasını Aç <ChevronRight size={14} />
              </span>
              <span className="text-[11px] font-bold text-slate-400">Zinciri İncele →</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
