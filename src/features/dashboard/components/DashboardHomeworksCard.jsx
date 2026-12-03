import React, { memo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, ScrollText, Sparkles } from 'lucide-react';
import { useTheme } from '../../../context/ThemeContext';

export default memo(function DashboardHomeworksCard({
  isMobile = false,
  pendingCount = 0,
  pendingTasks = [],
  onHwClick,
  getRowTheme
}) {
  const navigate = useNavigate();
  const { isDark } = useTheme();
  const actualPendingCount = Array.isArray(pendingTasks) ? pendingTasks.length : (pendingCount || 0);

  const getHwDayDiff = (dueDate) => {
    if (!dueDate) return null;
    const d = new Date(dueDate);
    if (isNaN(d.getTime())) return null;
    const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return Math.round((target - today) / (1000 * 60 * 60 * 24));
  };

  return (
    <div style={{
      marginTop: isMobile ? '0.85rem' : '1.15rem',
      borderRadius: 22,
      overflow: 'hidden',
      background: isDark ? 'rgba(22, 26, 46, 0.92)' : '#ffffff',
      border: isDark ? '1.5px solid rgba(255, 255, 255, 0.09)' : '1.5px solid #edf2f7',
      boxShadow: isDark
        ? '0 18px 45px -10px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.06)'
        : '0 10px 30px -5px rgba(0, 0, 0, 0.04)',
      position: 'relative',
      width: '100%',
      boxSizing: 'border-box'
    }}>
      {/* Neon Accent Hairline */}
      <div style={{
        width: '100%',
        height: 3,
        background: actualPendingCount > 0
          ? 'linear-gradient(90deg, #ef4444, #f59e0b, #6366f1)'
          : 'linear-gradient(90deg, #10b981, #06b6d4)'
      }} />

      <div style={{ padding: isMobile ? '0.95rem 0.85rem' : '1.35rem 1.6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: isMobile ? 36 : 42,
              height: isMobile ? 36 : 42,
              borderRadius: 13,
              background: actualPendingCount > 0
                ? 'linear-gradient(135deg, #ef4444, #dc2626)'
                : 'linear-gradient(135deg, #10b981, #059669)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.15rem',
              color: '#ffffff',
              boxShadow: actualPendingCount > 0
                ? '0 5px 16px rgba(239, 68, 68, 0.35)'
                : '0 5px 16px rgba(16, 185, 129, 0.35)',
              flexShrink: 0
            }}>
              <ScrollText size={isMobile ? 18 : 20} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <h2 style={{
                  fontSize: isMobile ? '1rem' : '1.18rem',
                  fontWeight: 900,
                  color: isDark ? '#ffffff' : '#0f172a',
                  margin: 0,
                  letterSpacing: '-0.02em',
                  fontFamily: "'Outfit', sans-serif"
                }}>
                  Görev Panosu (Ödevlerim)
                </h2>
                <span style={{
                  fontSize: '0.62rem',
                  fontWeight: 900,
                  padding: '2px 7px',
                  borderRadius: 99,
                  background: isDark ? 'rgba(99, 102, 241, 0.16)' : 'rgba(99, 102, 241, 0.1)',
                  color: '#818cf8',
                  border: '1px solid rgba(99, 102, 241, 0.3)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em'
                }}>
                  Öğretmen &amp; Koç Atamaları
                </span>
              </div>
              <span style={{ fontSize: '0.72rem', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 650 }}>
                Öğretmeniniz veya koçunuz tarafından verilen aktif ödev ve denemeler
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/student/homeworks')}
            className="sd-quick-pill"
            style={{
              background: actualPendingCount > 0 ? 'rgba(239, 68, 68, 0.14)' : 'rgba(16, 185, 129, 0.14)',
              color: actualPendingCount > 0 ? '#f87171' : '#10b981',
              border: actualPendingCount > 0 ? '1.5px solid rgba(239, 68, 68, 0.35)' : '1.5px solid rgba(16, 185, 129, 0.35)',
              borderRadius: 99,
              padding: '0.38rem 0.95rem',
              fontSize: '0.75rem',
              fontWeight: 900,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5
            }}
          >
            <span>{actualPendingCount > 0 ? `🔥 ${actualPendingCount} Bekleyen` : 'Tümü Bitti 🎉'}</span>
            <ChevronRight size={14} />
          </button>
        </div>

        {pendingTasks.length === 0 ? (
          <div style={{
            padding: '2.25rem 1.25rem',
            textAlign: 'center',
            background: isDark ? 'rgba(16, 185, 129, 0.06)' : '#f8fafc',
            borderRadius: 18,
            border: isDark ? '1.5px dashed rgba(16, 185, 129, 0.3)' : '1.5px dashed #cbd5e1'
          }}>
            <div style={{ fontSize: '2.6rem', marginBottom: 6 }}>🏆</div>
            <div style={{ fontWeight: 900, color: '#10b981', fontSize: '1rem', marginBottom: 4, fontFamily: "'Outfit', sans-serif" }}>
              Tüm ödev görevleri tamamlandı!
            </div>
            <div style={{ fontSize: '0.8rem', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 600 }}>
              Harika iş! Öğretmeniniz yeni bir görev atadığında burada anında görünecektir.
            </div>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: isMobile ? '1fr' : (pendingTasks.length > 1 ? 'repeat(2, minmax(0, 1fr))' : '1fr'),
            gap: isMobile ? '0.6rem' : '0.85rem'
          }}>
            {pendingTasks.slice(0, 6).map((task, idx) => {
              const rowTheme = getRowTheme ? getRowTheme(task.subject, idx) : {};
              const diffDays = getHwDayDiff(task.dueDateObj || task.dueDate);
              const isOverdue = !task.isDone && diffDays !== null && diffDays < 0;
              const isDueToday = !task.isDone && diffDays !== null && diffDays === 0;

              const rawTitle = task.title || task.name || task.testName || 'Ödev Görevi';
              const rawBook = task.bookTitle || '';
              let displayTitle = rawTitle;
              if (rawBook && displayTitle.toLowerCase().includes(rawBook.toLowerCase())) {
                displayTitle = displayTitle.replace(rawBook, '').replace(/^[\s\—\-\:\/]+/, '').trim();
                if (!displayTitle) displayTitle = task.testName || rawTitle;
              }

              const dueLabel = task.dueDateObj ? task.dueDateObj.toLocaleDateString('tr-TR') : (task.dueDate ? new Date(task.dueDate).toLocaleDateString('tr-TR') : '');
              const leftColor = task.isDone ? '#10b981' : isOverdue ? '#ef4444' : isDueToday ? '#f59e0b' : (rowTheme.accent || '#6366f1');

              return (
                <div
                  key={task.id || idx}
                  onClick={() => onHwClick && onHwClick(task)}
                  className="game-quest-row"
                  style={{
                    background: task.isDone
                      ? (isDark ? 'rgba(16,185,129,0.08)' : 'rgba(16,185,129,0.04)')
                      : isOverdue
                      ? (isDark ? 'rgba(239, 68, 68, 0.08)' : 'rgba(239, 68, 68, 0.04)')
                      : (isDark ? 'rgba(255, 255, 255, 0.035)' : '#ffffff'),
                    border: `1.5px solid ${task.isDone ? 'rgba(16,185,129,0.35)' : isOverdue ? 'rgba(239, 68, 68, 0.35)' : (isDark ? 'rgba(255,255,255,0.09)' : '#e2e8f0')}`,
                    borderLeft: `5px solid ${leftColor}`,
                    borderRadius: 15,
                    padding: isMobile ? '0.65rem 0.75rem' : '0.8rem 1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: isMobile ? 8 : 12,
                    cursor: 'pointer',
                    transition: 'all 0.16s ease'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? 8 : 10, flex: 1, minWidth: 0 }}>
                    <div style={{
                      width: isMobile ? 30 : 34,
                      height: isMobile ? 30 : 34,
                      borderRadius: 10,
                      background: task.isDone ? 'rgba(16,185,129,0.16)' : isOverdue ? 'rgba(225,29,72,0.16)' : isDueToday ? 'rgba(245,158,11,0.16)' : (rowTheme.badgeBg || 'rgba(99, 102, 241, 0.12)'),
                      color: leftColor,
                      border: `1.5px solid ${leftColor}55`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: isMobile ? '0.82rem' : '0.96rem',
                      fontWeight: 900,
                      flexShrink: 0
                    }}>
                      {task.isDone ? '✓' : isOverdue ? '🔥' : isDueToday ? '⚡' : '📜'}
                    </div>

                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {task.subject && (
                          <span style={{
                            fontSize: '0.64rem',
                            fontWeight: 900,
                            color: rowTheme.text || '#6366f1',
                            background: rowTheme.badgeBg || 'rgba(99, 102, 241, 0.12)',
                            border: `1px solid ${rowTheme.border || 'rgba(165, 180, 252, 0.35)'}`,
                            padding: '1.5px 6px',
                            borderRadius: 6,
                            flexShrink: 0
                          }}>
                            {task.subject}
                          </span>
                        )}
                        <span style={{
                          fontSize: isMobile ? '0.86rem' : '0.94rem',
                          fontWeight: 800,
                          color: task.isDone ? (isDark ? '#64748b' : '#94a3b8') : (isDark ? '#ffffff' : '#0f172a'),
                          textDecoration: task.isDone ? 'line-through' : 'none',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          lineHeight: 1.3
                        }}>
                          {displayTitle}
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: '0.72rem', color: isDark ? '#94a3b8' : '#64748b', fontWeight: 650 }}>
                        {task.bookTitle && (
                          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: isMobile ? 130 : 210 }}>
                            📖 {task.bookTitle}
                          </span>
                        )}
                        {task.questionCount && (
                          <span style={{ color: '#10b981', fontWeight: 800 }}>• 🎯 {task.questionCount} Soru</span>
                        )}
                        {dueLabel && (
                          <span style={{ color: isOverdue ? '#f87171' : isDueToday ? '#fbbf24' : 'inherit', fontWeight: isOverdue || isDueToday ? 800 : 650 }}>
                            • ⏱️ {dueLabel} {isOverdue && '(Gecikti!)'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    style={{
                      borderRadius: 10,
                      padding: isMobile ? '0.38rem 0.7rem' : '0.45rem 0.9rem',
                      fontSize: isMobile ? '0.74rem' : '0.8rem',
                      fontWeight: 900,
                      background: task.isDone
                        ? 'rgba(16, 185, 129, 0.14)'
                        : 'linear-gradient(135deg, #4f46e5, #6366f1)',
                      color: task.isDone ? '#10b981' : '#ffffff',
                      border: task.isDone ? '1px solid rgba(16, 185, 129, 0.3)' : 'none',
                      boxShadow: task.isDone ? 'none' : '0 3px 10px rgba(99, 102, 241, 0.35)',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      flexShrink: 0
                    }}
                  >
                    <span>{task.isDone ? 'İncele' : 'Çöz'}</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
});
