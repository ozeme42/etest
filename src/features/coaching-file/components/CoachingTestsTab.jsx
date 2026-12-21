import React, { useMemo } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { CoachingCard, CoachingEmpty, CoachingStat, inputCls } from './CoachingPrimitives';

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
    <div className="mcf-stack">
      <div className="mcf-stat-grid is-4">
        <CoachingStat label="Tamamlanan Test" value={filteredTests.length} icon="📝" tone="indigo" />
        <CoachingStat label="Toplam Soru" value={totalQ} icon="✏️" tone="sky" />
        <CoachingStat label="Başarı Oranı" value={`%${avgPct}`} icon="🎯" tone="emerald" />
        <CoachingStat label="Toplam Net" value={totalNet} icon="⭐" tone="amber" />
      </div>

      <CoachingCard emoji="🔍" title="Test Arşivi & Filtreleme">
        <div className="mcf-test-filters">
          <div className="mcf-search-box">
            <Search size={15} aria-hidden="true" />
            <input
              className={`${inputCls} mcf-search-input`}
              value={hwSearchQuery}
              onChange={(e) => setHwSearchQuery(e.target.value)}
              placeholder="Konu, test adı veya tarih ara..."
              aria-label="Testlerde ara"
            />
          </div>

          <div className="mcf-segment is-compact" role="group" aria-label="Gruplama ölçütü">
            <button
              type="button"
              onClick={() => setHwGroupByMode('subject')}
              className={`mcf-segment-btn ${hwGroupByMode === 'subject' ? 'is-active' : ''}`}
            >
              Derslere Göre
            </button>
            <button
              type="button"
              onClick={() => setHwGroupByMode('date')}
              className={`mcf-segment-btn ${hwGroupByMode === 'date' ? 'is-active' : ''}`}
            >
              Tarihe Göre
            </button>
          </div>

          <div className="mcf-segment is-compact is-violet" role="group" aria-label="Tarih filtresi">
            {[
              { id: 'all', label: 'Tümü' },
              { id: 'week', label: 'Son 7 Gün' },
              { id: 'month', label: 'Son 30 Gün' },
            ].map((df) => (
              <button
                key={df.id}
                type="button"
                onClick={() => setHwDateFilter(df.id)}
                className={`mcf-segment-btn ${hwDateFilter === df.id ? 'is-active' : ''}`}
              >
                {df.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mcf-chip-wrap mcf-subject-filters">
          {uniqueSubjects.map((subj) => (
            <button
              key={subj}
              type="button"
              onClick={() => setHwSubjectFilter(subj)}
              aria-pressed={hwSubjectFilter === subj}
              className={`mcf-chip is-small ${hwSubjectFilter === subj ? 'is-active' : ''}`}
            >
              {subj}
            </button>
          ))}
        </div>

        {grouped.length > 0 ? (
          <div className="mcf-test-groups">
            {grouped.map((grp) => {
              const isOpen = expandedHwGroup === grp.groupName || grouped.length === 1;
              return (
                <div key={grp.groupName} className={`mcf-test-group ${isOpen ? 'is-open' : ''}`}>
                  <button
                    type="button"
                    onClick={() => setExpandedHwGroup(isOpen ? null : grp.groupName)}
                    aria-expanded={isOpen}
                    className="mcf-test-group-head"
                  >
                    <div className="mcf-test-group-copy">
                      <strong>{grp.groupName}</strong>
                      <span>
                        {grp.items.length} Test • {grp.totalQ} Soru
                      </span>
                    </div>
                    <div className="mcf-test-group-side">
                      <span className="mcf-badge is-emerald">%{grp.avgRate}</span>
                      {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="mcf-test-group-body">
                      {grp.items.map((t) => (
                        <div key={t.id} className="mcf-test-row">
                          <div className="mcf-test-row-main">
                            <strong>{t.homeworkTitle || t.topic || t.subject}</strong>
                            <span>
                              {t.subject} • {t.dateStr}
                            </span>
                          </div>
                          <div className="mcf-test-row-stats">
                            <span className="is-emerald">{t.correct}D</span>
                            <span className="is-rose">{t.wrong}Y</span>
                            <span className="is-slate">{t.empty}B</span>
                            <span className="mcf-badge is-indigo">{t.net} Net</span>
                            <span className="mcf-badge is-emerald">%{t.rate}</span>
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
          <CoachingEmpty
            icon="📝"
            title="Bu filtreye uygun test bulunamadı"
            description="Arama metnini veya ders/tarih filtrelerini temizleyerek tüm testlerini görebilirsin."
          />
        )}
      </CoachingCard>
    </div>
  );
}
