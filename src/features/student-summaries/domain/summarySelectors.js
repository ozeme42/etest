export const UNIT_PALETTES = [
  { color: '#4f46e5', gradient: 'linear-gradient(135deg, #4338ca, #6366f1)', lightBg: '#eef2ff', darkBg: 'rgba(79,70,229,0.18)', lightBorder: '#c7d2fe', darkBorder: 'rgba(99,102,241,0.38)', lightText: '#3730a3', darkText: '#a5b4fc', glow: 'rgba(99,102,241,0.28)' },
  { color: '#059669', gradient: 'linear-gradient(135deg, #047857, #10b981)', lightBg: '#ecfdf5', darkBg: 'rgba(16,185,129,0.18)', lightBorder: '#a7f3d0', darkBorder: 'rgba(16,185,129,0.38)', lightText: '#065f46', darkText: '#6ee7b7', glow: 'rgba(16,185,129,0.28)' },
  { color: '#e11d48', gradient: 'linear-gradient(135deg, #be123c, #f43f5e)', lightBg: '#fff1f2', darkBg: 'rgba(244,63,94,0.18)', lightBorder: '#fecdd3', darkBorder: 'rgba(244,63,94,0.38)', lightText: '#9f1239', darkText: '#fda4af', glow: 'rgba(244,63,94,0.28)' },
  { color: '#d97706', gradient: 'linear-gradient(135deg, #b45309, #f59e0b)', lightBg: '#fffbeb', darkBg: 'rgba(245,158,11,0.18)', lightBorder: '#fde68a', darkBorder: 'rgba(245,158,11,0.38)', lightText: '#92400e', darkText: '#fcd34d', glow: 'rgba(245,158,11,0.28)' },
  { color: '#7c3aed', gradient: 'linear-gradient(135deg, #6d28d9, #8b5cf6)', lightBg: '#faf5ff', darkBg: 'rgba(139,92,246,0.18)', lightBorder: '#ddd6fe', darkBorder: 'rgba(139,92,246,0.38)', lightText: '#5b21b6', darkText: '#c4b5fd', glow: 'rgba(139,92,246,0.28)' },
  { color: '#0891b2', gradient: 'linear-gradient(135deg, #0e7490, #06b6d4)', lightBg: '#ecfeff', darkBg: 'rgba(6,182,212,0.18)', lightBorder: '#a5f3fc', darkBorder: 'rgba(6,182,212,0.38)', lightText: '#155e75', darkText: '#67e8f9', glow: 'rgba(6,182,212,0.28)' },
  { color: '#db2777', gradient: 'linear-gradient(135deg, #be185d, #ec4899)', lightBg: '#fdf2f8', darkBg: 'rgba(236,72,153,0.18)', lightBorder: '#fbcfe8', darkBorder: 'rgba(236,72,153,0.38)', lightText: '#9d174d', darkText: '#f472b6', glow: 'rgba(236,72,153,0.28)' },
  { color: '#0284c7', gradient: 'linear-gradient(135deg, #0369a1, #38bdf8)', lightBg: '#f0f9ff', darkBg: 'rgba(14,165,233,0.18)', lightBorder: '#bae6fd', darkBorder: 'rgba(56,189,248,0.38)', lightText: '#075985', darkText: '#7dd3fc', glow: 'rgba(14,165,233,0.28)' },
  { color: '#ea580c', gradient: 'linear-gradient(135deg, #c2410c, #fb923c)', lightBg: '#fff7ed', darkBg: 'rgba(249,115,22,0.18)', lightBorder: '#fed7aa', darkBorder: 'rgba(251,146,60,0.38)', lightText: '#9a3412', darkText: '#fdba74', glow: 'rgba(249,115,22,0.28)' },
  { color: '#0d9488', gradient: 'linear-gradient(135deg, #0f766e, #14b8a6)', lightBg: '#f0fdfa', darkBg: 'rgba(20,184,166,0.18)', lightBorder: '#99f6e4', darkBorder: 'rgba(20,184,166,0.38)', lightText: '#115e59', darkText: '#5eead4', glow: 'rgba(20,184,166,0.28)' },
  { color: '#c026d3', gradient: 'linear-gradient(135deg, #a21caf, #e879f9)', lightBg: '#fdf4ff', darkBg: 'rgba(217,70,239,0.18)', lightBorder: '#f5d0fe', darkBorder: 'rgba(232,121,249,0.38)', lightText: '#86198f', darkText: '#f0abfc', glow: 'rgba(217,70,239,0.28)' },
  { color: '#65a30d', gradient: 'linear-gradient(135deg, #4d7c0f, #84cc16)', lightBg: '#f7fee7', darkBg: 'rgba(132,204,22,0.18)', lightBorder: '#d9f99d', darkBorder: 'rgba(132,204,22,0.38)', lightText: '#3f6212', darkText: '#bef264', glow: 'rgba(132,204,22,0.28)' },
];

export function getUnitTheme(index, unitNum, isDark) {
  const palIndex = (typeof unitNum === 'number' && unitNum > 0 ? unitNum - 1 : index) % UNIT_PALETTES.length;
  const p = UNIT_PALETTES[Math.abs(palIndex)];
  return {
    color: p.color,
    gradient: p.gradient,
    bg: isDark ? p.darkBg : p.lightBg,
    border: isDark ? p.darkBorder : p.lightBorder,
    text: isDark ? p.darkText : p.lightText,
    glow: p.glow,
  };
}

export function getSubjectTheme(subjectName, isDark) {
  const s = String(subjectName || '').toLowerCase();
  if (s.includes('matematik') || s.includes('geometri')) {
    return { icon: '📐', color: '#3b82f6', gradient: 'linear-gradient(135deg, #2563eb, #3b82f6)', bg: isDark ? 'rgba(37,99,235,0.18)' : '#eff6ff', border: isDark ? 'rgba(59,130,246,0.38)' : '#bfdbfe', text: isDark ? '#93c5fd' : '#1d4ed8', glow: 'rgba(59,130,246,0.25)' };
  }
  if (s.includes('fen') || s.includes('fizik') || s.includes('kimya') || s.includes('biyoloji')) {
    return { icon: '🔬', color: '#10b981', gradient: 'linear-gradient(135deg, #059669, #10b981)', bg: isDark ? 'rgba(16,185,129,0.18)' : '#ecfdf5', border: isDark ? 'rgba(16,185,129,0.38)' : '#bbf7d0', text: isDark ? '#6ee7b7' : '#15803d', glow: 'rgba(16,185,129,0.25)' };
  }
  if (s.includes('turkce') || s.includes('türkçe') || s.includes('edebiyat') || s.includes('dil')) {
    return { icon: '📖', color: '#f43f5e', gradient: 'linear-gradient(135deg, #e11d48, #f43f5e)', bg: isDark ? 'rgba(244,63,94,0.18)' : '#fff1f2', border: isDark ? 'rgba(244,63,94,0.38)' : '#fecdd3', text: isDark ? '#fda4af' : '#be123c', glow: 'rgba(244,63,94,0.25)' };
  }
  if (s.includes('tarih') || s.includes('sosyal') || s.includes('cografya') || s.includes('inkilap')) {
    return { icon: '🏛️', color: '#f59e0b', gradient: 'linear-gradient(135deg, #d97706, #f59e0b)', bg: isDark ? 'rgba(245,158,11,0.18)' : '#fffbeb', border: isDark ? 'rgba(245,158,11,0.38)' : '#fde68a', text: isDark ? '#fcd34d' : '#b45309', glow: 'rgba(245,158,11,0.25)' };
  }
  if (s.includes('ingilizce') || s.includes('yabanci') || s.includes('almanca')) {
    return { icon: '🌍', color: '#8b5cf6', gradient: 'linear-gradient(135deg, #7c3aed, #8b5cf6)', bg: isDark ? 'rgba(139,92,246,0.18)' : '#faf5ff', border: isDark ? 'rgba(139,92,246,0.38)' : '#e9d5ff', text: isDark ? '#c4b5fd' : '#6d28d9', glow: 'rgba(139,92,246,0.25)' };
  }
  if (s.includes('din') || s.includes('ahlak')) {
    return { icon: '🕌', color: '#06b6d4', gradient: 'linear-gradient(135deg, #0891b2, #06b6d4)', bg: isDark ? 'rgba(6,182,212,0.18)' : '#ecfeff', border: isDark ? 'rgba(6,182,212,0.38)' : '#a5f3fc', text: isDark ? '#67e8f9' : '#0e7490', glow: 'rgba(6,182,212,0.25)' };
  }
  return { icon: '📚', color: '#6366f1', gradient: 'linear-gradient(135deg, #4f46e5, #6366f1)', bg: isDark ? 'rgba(99,102,241,0.18)' : '#f8fafc', border: isDark ? 'rgba(99,102,241,0.38)' : '#cbd5e1', text: isDark ? '#a5b4fc' : '#334155', glow: 'rgba(99,102,241,0.25)' };
}

export function extractUnitOrderNumber(unit, fallbackIndex) {
  if (!unit) return fallbackIndex;
  if (typeof unit.order === 'number') return unit.order;
  if (typeof unit.sortOrder === 'number') return unit.sortOrder;
  if (typeof unit.unitNumber === 'number') return unit.unitNumber;
  const raw = String(unit.name || '').trim();
  const match = raw.match(/(\d+)/);
  if (match) return parseInt(match[1], 10);
  return fallbackIndex;
}

export function sortUnitsNaturally(unitList = []) {
  return [...unitList].sort((a, b) => {
    const numA = extractUnitOrderNumber(a, 999);
    const numB = extractUnitOrderNumber(b, 999);
    if (numA !== numB) return numA - numB;
    return String(a.name || '').localeCompare(String(b.name || ''), 'tr', {
      numeric: true,
      sensitivity: 'base',
    });
  });
}

export function sortTopicsNaturally(topicList = []) {
  return [...topicList].sort((a, b) => {
    if (typeof a.order === 'number' && typeof b.order === 'number') return a.order - b.order;
    const numA = (String(a.name || '').match(/(\d+)/) || [])[1];
    const numB = (String(b.name || '').match(/(\d+)/) || [])[1];
    if (numA && numB && parseInt(numA, 10) !== parseInt(numB, 10)) {
      return parseInt(numA, 10) - parseInt(numB, 10);
    }
    return String(a.name || '').localeCompare(String(b.name || ''), 'tr', {
      numeric: true,
      sensitivity: 'base',
    });
  });
}

export function getUnitDetails(unit, index) {
  const unitNum = extractUnitOrderNumber(unit, index + 1);
  const raw = String(unit?.name || '').trim();
  const isGeneric =
    !raw || /^\d+$/.test(raw) || /^(\d+)\.\s*unite$/i.test(raw) || /^unite\s*(\d+)$/i.test(raw);
  let cleanTitle = '';
  if (!isGeneric) {
    cleanTitle = raw
      .replace(/^(\d+\.\s*unite|\d+\s*-\s*unite|unite\s*\d+)[:\s-]*/i, '')
      .replace(/^(\d+)[.-]\s*/, '')
      .trim();
  }
  const fullDisplayName = cleanTitle ? `${unitNum}. Ünite: ${cleanTitle}` : `${unitNum}. Ünite`;
  return {
    unitNum,
    cleanTitle,
    fullDisplayName,
    badgeText: `${unitNum}. ÜNİTE`,
  };
}
