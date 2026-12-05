import { BOOK_COLORS } from '../../../context/ReadingContext';

export function getBookColorObj(colorId) {
  return BOOK_COLORS.find((c) => c.id === colorId) || BOOK_COLORS[0] || {
    id: 'indigo',
    name: 'İndigo',
    bg: 'linear-gradient(135deg, #6366f1, #4f46e5)',
    hex: '#6366f1',
  };
}

export function sortToReadBooks(books = []) {
  return (books || [])
    .filter((b) => b.status === 'to_read')
    .sort((a, b) => {
      const oA = a.order !== undefined && a.order !== null ? a.order : 999999;
      const oB = b.order !== undefined && b.order !== null ? b.order : 999999;
      if (oA !== oB) return oA - oB;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });
}

export function computeToReadQueuePlan(toReadBooks = []) {
  let currentCumulative = 0;
  const ranges = new Map();
  toReadBooks.forEach((book, index) => {
    const pages = Number(book.totalPages) || 0;
    const startPage = currentCumulative + 1;
    const endPage = currentCumulative + pages;
    ranges.set(book.id, {
      rank: index + 1,
      startPage,
      endPage,
      pages,
    });
    currentCumulative = endPage;
  });
  return {
    totalToReadPages: currentCumulative,
    cumulativeRanges: ranges,
  };
}

export function computeMax7DayPages(last7Days = []) {
  const max = Math.max(...(last7Days || []).map((d) => d.pages || 0), 1);
  return Math.max(max, 30);
}
