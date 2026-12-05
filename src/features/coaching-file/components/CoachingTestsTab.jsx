import React, { useMemo } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import StatCard from '../../../components/v2/StatCard';
import EmptyState from '../../../components/v2/EmptyState';
import { CoachingCard, inputCls } from './CoachingPrimitives';

export default function CoachingTestsTab({
  studentTests,
  hwGroupByMode,
  setHwGroupByMode,
  hwSearchQuery,
  setHwSearchQuery,
  hwSubjectFilter,
  setHwSubjectFilter,
  hwDateFilter,
  setHwDateFilter,
  expandedHwGroup,
  setExpandedHwGroup,
}) {
  const uniqueSubjects = useMemo(
    () => ['Tümü', ...Array.from(new Set(studentTests.map((t) => t.subject).filter(Boolean)))],
    [studentTests]
  );

  const filteredTests = useMemo(() => {
    const now = Date.now();
    const q = hwSearchQuery.trim().toLowerCase();
    return studentTests.filter((t) => {
      if (hwSubjectFilter !== 'Tümü' && t.subject !== hwSubjectFilter) return false;
      if (hwDateFilter === 'week') {
        const ts = new Date(t.submittedAt || t.createdAt || 0).getTime();
        if (now - ts > 7 * 86400000) return false;
      } else if (hwDateFilter === 'month') {
        const ts = new Date(t.submittedAt || t.createdAt || 0).getTime();
        if (now - ts > 30 * 86400000) return false;
      }
      if (q) {
        const hay = `${t.subject} ${t.topic || ''} ${t.homeworkTitle || ''} ${t.dateStr}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [studentTests, hwSubjectFilter, hwDateFilter, hwSearchQuery]);

  const grouped = useMemo(() => {
    const map = {};
    filteredTests.forEach((t) => {
      const key = hwGroupByMode === 'date' ? t.dateStr : t.subject;
      if (!map[key]) map[key] = [];
      map[key].push(t);
    });
    return Object.entries(map).map(([groupName, items]) => {
      const totalC = items.reduce((s, i) => s + i.correct, 0);
      const totalW = items.reduce((s, i) => s + i.wrong, 0);
      const totalQ = items.reduce((s, i) => s + i.total, 0);
      const avgRate = totalQ > 0 ? Math.round((totalC / totalQ) * 100) : 0;
      return { groupName, items, totalC, totalW, totalQ, avgRate };
    });
  }, [filteredTests, hwGroupByMode]);

  const totalD = filteredTests.reduce((s, t) => s + t.correct, 0);
  const totalQ = filteredTests.reduce((s, t) => s + t.total, 0);
  const avgPct = totalQ > 0 ? Math.round((totalD / totalQ) * 100) : 0;
  const totalNet = filteredTests.reduce((s, t) => s + t.net, 0).toFixed(1);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Tamamlanan Test" value={filteredTests.length} icon="📝" tone="indigo" />
        <StatCard label="Toplam Soru" value={totalQ} icon="✏️" tone="sky" />
        <StatCard label="Başarı Oranı" value={`%${avgPct}`} icon="🎯" tone="emerald" />
        <StatCard label="Toplam Net" value={totalNet} icon="⭐" tone="amber" />
      </div>

      <CoachingCard emoji="🔍" title="Test Arşivi & Filtreleme">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className={`${inputCls} pl-9`}
              value={hwSearchQuery}
              onChange={(e) => setHwSearchQuery(e.target.value)}
              placeholder="Konu, test adı veya tarih ara..."
            />
          </div>
          <div className="flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setHwGroupByMode('subject')}
              className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer ${
                hwGroupByMode === 'subject' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Derslere Göre
            </button>
            <button
              type="button"
              onClick={() => setHwGroupByMode('date')}
              className={`px-3 py-1 rounded-lg text-xs font-black cursor-pointer ${
                hwGroupByMode === 'date' ? 'bg-indigo-600 text-white' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Tarihe Göre
            </button>
          </div>
          <div className="flex rounded-xl border border-slate-200 dark:border-slate-700 p-1 bg-slate-50 dark:bg-slate-800">
            {[
              { id: 'all', label: 'Tümü' },
              { id: 'week', label: 'Son 7 Gün' },
              { id: 'month', label: 'Son 30 Gün' },
            ].map((df) => (
              <button
                key={df.id}
                type="button"
                onClick={() => setHwDateFilter(df.id)}
                className={`px-2.5 py-1 rounded-lg text-xs font-black cursor-pointer ${
                  hwDateFilter === df.id ? 'bg-violet-600 text-white' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {df.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {uniqueSubjects.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setHwSubjectFilter(subj)}
              className={`px-3 py-1 rounded-full text-xs font-extrabold cursor-pointer ${
                hwSubjectFilter === subj
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {subj}
            </button>
          ))}
        </div>

        {grouped.length > 0 ? (
          <div className="space-y-2.5">
            {grouped.map((grp) => {
              const isOpen = expandedHwGroup === grp.groupName || grouped.length === 1;
              return (
                <div
                  key={grp.groupName}
                  className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedHwGroup(isOpen ? null : grp.groupName)}
                    className="w-full flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-left cursor-pointer hover:bg-slate-100/70 dark:hover:bg-slate-800"
                  >
                    <div>
                      <span className="font-black text-sm text-slate-800 dark:text-slate-100">{grp.groupName}</span>
                      <span className="ml-2 text-xs font-bold text-slate-500 dark:text-slate-400">
                        ({grp.items.length} Test • {grp.totalQ} Soru)
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-black">
                        %{grp.avgRate}
                      </span>
                      {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800">
                      {grp.items.map((t) => (
                        <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                          <div>
                            <div className="font-extrabold text-slate-800 dark:text-slate-100">
                              {t.homeworkTitle || t.topic || t.subject}
                            </div>
                            <div className="text-slate-500 dark:text-slate-400 font-semibold">
                              {t.subject} • {t.dateStr}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 font-black">
                            <span className="text-emerald-600">{t.correct}D</span>
                            <span className="text-rose-500">{t.wrong}Y</span>
                            <span className="text-slate-400">{t.empty}B</span>
                            <span className="px-2 py-0.5 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400">
                              {t.net} Net
                            </span>
                            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                              %{t.rate}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon="📝"
            title="Bu filtreye uygun test bulunamadı"
            description="Arama metnini veya ders/tarih filtrelerini temizleyerek tüm testlerini görebilirsin."
          />
        )}
      </CoachingCard>
    </div>
  );
}
