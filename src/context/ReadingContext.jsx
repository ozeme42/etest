import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import { useUser } from './UserContext';
import { useCoaching } from './CoachingContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { toUUID } from '../services/supabaseService';
import { safeSetItem } from '../utils/storageUtils';
import { idbSetPayload, idbGetPayload } from '../services/indexedDbService';
import { isCacheValid, touchCache, invalidateCache } from '../utils/cacheManager';

const ReadingContext = createContext(null);
const _inflightReadingFetches = new Map();

export const READING_CATEGORIES = [
  'Roman',
  'Dünya Klasikleri',
  'Türk Klasikleri',
  'Hikaye / Öykü',
  'Bilim & Teknoloji',
  'Tarih',
  'Felsefe & Düşünce',
  'Kişisel Gelişim',
  'Şiir',
  'Biyografi',
  'Macera & Fantastik',
  'Diğer'
];

export const BOOK_COLORS = [
  { id: 'indigo',  bg: '#6366f1', text: '#ffffff', light: 'rgba(99, 102, 241, 0.15)' },
  { id: 'emerald', bg: '#10b981', text: '#ffffff', light: 'rgba(16, 185, 129, 0.15)' },
  { id: 'rose',    bg: '#f43f5e', text: '#ffffff', light: 'rgba(244, 63, 94, 0.15)' },
  { id: 'amber',   bg: '#f59e0b', text: '#ffffff', light: 'rgba(245, 158, 11, 0.15)' },
  { id: 'cyan',    bg: '#06b6d4', text: '#ffffff', light: 'rgba(6, 182, 212, 0.15)' },
  { id: 'purple',  bg: '#a855f7', text: '#ffffff', light: 'rgba(168, 85, 247, 0.15)' },
  { id: 'blue',    bg: '#3b82f6', text: '#ffffff', light: 'rgba(59, 130, 246, 0.15)' },
  { id: 'teal',    bg: '#14b8a6', text: '#ffffff', light: 'rgba(20, 184, 166, 0.15)' },
];

const getTurkeyYMD = (date = new Date()) => {
  try {
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/Istanbul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
};

const uid = () => `rb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
const logUid = () => `rl_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

function parseReadingExtraData(raw) {
  let extra = raw;
  if (typeof extra === 'string') {
    try {
      extra = JSON.parse(extra);
    } catch {
      extra = {};
    }
  }
  if (!extra || typeof extra !== 'object') return {};
  if (typeof extra.extra_data === 'string') {
    try {
      const nested = JSON.parse(extra.extra_data);
      if (nested && typeof nested === 'object') {
        extra = { ...nested, ...extra };
      }
    } catch {}
  }
  return extra;
}

function pickBestReadingTracker(rows = []) {
  let best = null;
  for (const row of rows) {
    if (!row) continue;
    const directRT = row.readingTracker && typeof row.readingTracker === 'object' ? row.readingTracker : null;
    const extra = parseReadingExtraData(row.extra_data ?? row.data ?? row);
    const rt = directRT || (extra?.readingTracker && typeof extra.readingTracker === 'object' ? extra.readingTracker : null);
    if (!rt) continue;

    const booksCount = Array.isArray(rt.books) ? rt.books.length : 0;
    const logsCount = Array.isArray(rt.logs) ? rt.logs.length : 0;
    const bestBooks = Array.isArray(best?.books) ? best.books.length : -1;
    const bestLogs = Array.isArray(best?.logs) ? best.logs.length : -1;

    if (!best || booksCount > bestBooks || (booksCount === bestBooks && logsCount > bestLogs)) {
      best = rt;
    }
  }
  return best;
}

export function ReadingProvider({ children }) {
  const { currentUser } = useAuth();
  const { users = [] } = useUser() || {};
  const { coachingProfiles = [] } = useCoaching() || {};

  const studentMembers = useMemo(
    () => (users || []).filter(u => u && u.role === 'student'),
    [users]
  );

  const isTeacherPreview = Boolean(currentUser && currentUser.role && currentUser.role !== 'student' && studentMembers.length > 0);

  const [selectedPreviewStudentId, setSelectedPreviewStudentId] = useState(() => {
    try {
      return localStorage.getItem('etest_selected_student_id') || '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    const syncSelectedStudent = (e) => {
      const detailId = e?.detail?.studentId;
      if (detailId !== undefined) {
        setSelectedPreviewStudentId(String(detailId || ''));
        return;
      }
      try {
        setSelectedPreviewStudentId(localStorage.getItem('etest_selected_student_id') || '');
      } catch {}
    };
    window.addEventListener('etest_selected_student_changed', syncSelectedStudent);
    window.addEventListener('storage', syncSelectedStudent);
    return () => {
      window.removeEventListener('etest_selected_student_changed', syncSelectedStudent);
      window.removeEventListener('storage', syncSelectedStudent);
    };
  }, []);

  const setActiveStudentId = useCallback((newId) => {
    const strId = newId ? String(newId) : '';
    setSelectedPreviewStudentId(strId);
    try {
      if (strId) localStorage.setItem('etest_selected_student_id', strId);
      window.dispatchEvent(new CustomEvent('etest_selected_student_changed', { detail: { studentId: strId } }));
    } catch {}
  }, []);

  const studentId = useMemo(() => {
    if (!currentUser?.id) return 'guest';
    if (currentUser.role === 'student') return String(currentUser.id);
    if (studentMembers.length === 0) return String(currentUser.id);

    if (selectedPreviewStudentId) {
      const targetUuid = toUUID(selectedPreviewStudentId);
      const matched = studentMembers.find(s =>
        String(s.id) === String(selectedPreviewStudentId) ||
        (targetUuid && toUUID(s.id) === targetUuid)
      );
      if (matched) return String(matched.id);
    }

    // Prefer first student who has saved reading books when no explicit selection exists yet
    const studentWithBooks = studentMembers.find(s => {
      const sId = String(s.id);
      const sUuid = toUUID(sId);
      const profile = (coachingProfiles || []).find(p =>
        p && (
          String(p.studentId || '') === sId ||
          String(p.id || '') === sId ||
          String(p.id || '') === `cp_${sId}` ||
          (sUuid && (toUUID(p.studentId || p.id) === sUuid))
        )
      );
      return Array.isArray(profile?.readingTracker?.books) && profile.readingTracker.books.length > 0;
    });

    return String((studentWithBooks || studentMembers[0])?.id || currentUser.id);
  }, [currentUser, studentMembers, selectedPreviewStudentId, coachingProfiles]);

  const storageKey = `etest_reading_data_${studentId}`;

  // Initial local state load
  const [books, setBooks] = useState(() => {
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        return Array.isArray(parsed.books) ? parsed.books : [];
      }
    } catch {}
    return [];
  });

  const [logs, setLogs] = useState(() => {
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        return Array.isArray(parsed.logs) ? parsed.logs : [];
      }
    } catch {}
    return [];
  });

  const [isLoading, setIsLoading] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  // Keep refs for absolute latest state to avoid race conditions and async batching loss
  const booksRef = useRef(books);
  booksRef.current = books;
  const logsRef = useRef(logs);
  logsRef.current = logs;
  const loadedStudentIdRef = useRef(null);

  const refreshReading = useCallback(() => {
    if (!studentId || studentId === 'guest') return;
    invalidateCache(`reading_${studentId}`);
    setRefreshTick(t => t + 1);
  }, [studentId]);

  // Sync to localStorage and IndexedDB whenever state changes (only AFTER initial load completed for THIS studentId)
  useEffect(() => {
    if (!studentId || studentId === 'guest') return;
    if (loadedStudentIdRef.current !== studentId) return;
    const payload = { books, logs, updatedAt: new Date().toISOString() };
    safeSetItem(storageKey, JSON.stringify(payload));
    idbSetPayload(storageKey, payload);
  }, [books, logs, storageKey, studentId]);

  // Load from LocalStorage, CoachingContext, IndexedDB and Supabase on mount / studentId change
  useEffect(() => {
    if (!studentId || studentId === 'guest') {
      setBooks([]);
      setLogs([]);
      loadedStudentIdRef.current = null;
      return;
    }

    let isMounted = true;
    loadedStudentIdRef.current = null;

    // 1. Immediately hydrate from localStorage (or reset to empty so previous student's books don't leak)
    let hydrated = false;
    try {
      const cached = localStorage.getItem(storageKey);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed.books) && parsed.books.length > 0) {
          setBooks(parsed.books);
          setLogs(Array.isArray(parsed.logs) ? parsed.logs : []);
          hydrated = true;
        } else {
          setBooks([]);
          setLogs(Array.isArray(parsed.logs) ? parsed.logs : []);
        }
      } else {
        setBooks([]);
        setLogs([]);
      }
    } catch {
      setBooks([]);
      setLogs([]);
    }

    // 1b. Also check already-loaded CoachingContext profiles for instant zero-flicker hydration
    const uuidId = toUUID(studentId) || studentId;
    if (!hydrated && Array.isArray(coachingProfiles) && coachingProfiles.length > 0) {
      const matchedProfiles = coachingProfiles.filter(p =>
        p && (
          String(p.studentId || '') === studentId ||
          String(p.id || '') === studentId ||
          String(p.id || '') === `cp_${studentId}` ||
          (uuidId && (toUUID(p.studentId || p.id) === uuidId))
        )
      );
      const profileRT = pickBestReadingTracker(matchedProfiles);
      if (profileRT && Array.isArray(profileRT.books) && profileRT.books.length > 0) {
        setBooks(profileRT.books);
        setLogs(Array.isArray(profileRT.logs) ? profileRT.logs : []);
        hydrated = true;
        const cpPayload = {
          books: profileRT.books,
          logs: profileRT.logs || [],
          updatedAt: profileRT.updatedAt || new Date().toISOString()
        };
        safeSetItem(storageKey, JSON.stringify(cpPayload));
        idbSetPayload(storageKey, cpPayload);
      }
    }

    if (!hydrated) {
      idbGetPayload(storageKey).then(idbData => {
        if (!isMounted || !idbData) return;
        if (Array.isArray(idbData.books) && idbData.books.length > 0 && booksRef.current.length === 0) {
          setBooks(idbData.books);
        }
        if (Array.isArray(idbData.logs) && logsRef.current.length === 0) {
          setLogs(idbData.logs);
        }
      }).catch(() => {});
    }

    if (!isSupabaseConfigured()) {
      loadedStudentIdRef.current = studentId;
      return;
    }

    const fetchCloudData = async () => {
      if (isCacheValid(`reading_${studentId}`, 10) && hydrated) {
        if (isMounted) {
          setIsLoading(false);
          loadedStudentIdRef.current = studentId;
        }
        return;
      }

      if (!hydrated) setIsLoading(true);
      try {
        const cacheKey = `${studentId}_${refreshTick}`;
        let inflight = _inflightReadingFetches.get(cacheKey);
        if (!inflight) {
          const targetIds = Array.from(new Set([
            studentId,
            `cp_${studentId}`,
            uuidId,
            `cp_${uuidId}`
          ].filter(Boolean)));
          const studentIds = Array.from(new Set([studentId, uuidId].filter(Boolean)));
          const quotedIds = targetIds.map(v => `"${String(v).replace(/"/g, '')}"`).join(',');
          const quotedSids = studentIds.map(v => `"${String(v).replace(/"/g, '')}"`).join(',');

          inflight = supabase
            .from('coaching_profiles')
            .select('id, student_id, extra_data')
            .or(`id.in.(${quotedIds}),student_id.in.(${quotedSids})`)
            .finally(() => {
              _inflightReadingFetches.delete(cacheKey);
            });
          _inflightReadingFetches.set(cacheKey, inflight);
        }

        const { data, error } = await inflight;

        if (!error && Array.isArray(data) && data.length > 0 && isMounted) {
          const cloudReading = pickBestReadingTracker(data);
          if (cloudReading) {
            if (Array.isArray(cloudReading.books) && cloudReading.books.length > 0) {
              setBooks(cloudReading.books);
              const cloudPayload = {
                books: cloudReading.books,
                logs: cloudReading.logs || [],
                updatedAt: cloudReading.updatedAt || new Date().toISOString()
              };
              safeSetItem(storageKey, JSON.stringify(cloudPayload));
              idbSetPayload(storageKey, cloudPayload);
              touchCache(`reading_${studentId}`);
            }
            if (Array.isArray(cloudReading.logs) && cloudReading.logs.length > 0) {
              setLogs(cloudReading.logs);
            }
          }
        }
      } catch (err) {
        console.warn('ReadingContext fetchCloudData catch:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
          loadedStudentIdRef.current = studentId;
        }
      }
    };

    fetchCloudData();

    return () => {
      isMounted = false;
    };
  }, [studentId, storageKey, refreshTick, coachingProfiles]);

  // Helper to persist current state to Supabase & localStorage safely
  const persistCloud = useCallback(async (newBooks, newLogs) => {
    if (!studentId || studentId === 'guest') return;
    if (!Array.isArray(newBooks)) return;

    // Safety guard: if newBooks is empty but we currently have books in ref, do NOT wipe out
    if (newBooks.length === 0 && booksRef.current.length > 0) {
      console.warn('PersistCloud skipped: prevented accidental empty books write');
      return;
    }

    const updatedAt = new Date().toISOString();

    // 1. Instantly write to localStorage and IndexedDB safely
    const payload = { books: newBooks, logs: newLogs, updatedAt };
    safeSetItem(storageKey, JSON.stringify(payload));
    idbSetPayload(storageKey, payload);

    if (!isSupabaseConfigured()) return;

    // 2. Persist to Supabase coaching_profiles
    try {
      const uuidId = toUUID(studentId) || studentId;
      const targetIds = [studentId, `cp_${studentId}`];
      if (uuidId && !targetIds.includes(uuidId)) targetIds.push(uuidId);

      // Fetch existing extra_data to avoid clobbering other features
      const { data } = await supabase
        .from('coaching_profiles')
        .select('id, student_id, extra_data')
        .in('id', targetIds);

      const matchedRow = data?.[0];
      let existingExtra = matchedRow?.extra_data || matchedRow?.data || {};
      if (typeof existingExtra === 'string') {
        try {
          existingExtra = JSON.parse(existingExtra);
        } catch {}
      }

      const updatedExtra = {
        ...existingExtra,
        readingTracker: {
          books: newBooks,
          logs: newLogs,
          updatedAt
        }
      };

      // Upsert to both studentId and cp_${studentId} for full cross-system compatibility
      const payload1 = {
        id: studentId,
        student_id: studentId,
        extra_data: updatedExtra
      };
      const payload2 = {
        id: `cp_${studentId}`,
        student_id: studentId,
        extra_data: updatedExtra
      };

      try {
        await supabase
          .from('coaching_profiles')
          .upsert([payload1, payload2], { onConflict: 'id' });
      } catch {
        // Fallback with stringified extra_data in case table column type is TEXT
        try {
          const stringified1 = { ...payload1, extra_data: JSON.stringify(updatedExtra) };
          const stringified2 = { ...payload2, extra_data: JSON.stringify(updatedExtra) };
          await supabase
            .from('coaching_profiles')
            .upsert([stringified1, stringified2], { onConflict: 'id' });
        } catch {}
      }
    } catch (err) {
      console.warn('ReadingContext persistCloud warning:', err);
    }
  }, [studentId, storageKey]);

  // Actions
  const addBook = useCallback((bookData) => {
    const newBook = {
      id: bookData.id || uid(),
      studentId,
      title: (bookData.title || '').trim(),
      author: (bookData.author || '').trim(),
      totalPages: Number(bookData.totalPages) || 100,
      currentPage: Number(bookData.currentPage) || 0,
      status: bookData.status || 'to_read', // 'to_read' | 'reading' | 'completed'
      category: bookData.category || 'Roman',
      color: bookData.color || BOOK_COLORS[Math.floor(Math.random() * BOOK_COLORS.length)].id,
      startDate: bookData.startDate || (bookData.status === 'reading' ? getTurkeyYMD() : null),
      finishDate: bookData.finishDate || null,
      rating: Number(bookData.rating) || 0,
      notes: (bookData.notes || '').trim(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const nextBooks = [newBook, ...booksRef.current];
    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
    return newBook;
  }, [studentId, persistCloud]);

  const addBooksBulk = useCallback((booksList) => {
    if (!Array.isArray(booksList) || booksList.length === 0) return [];

    const newBooks = booksList
      .filter(b => b && (b.title || '').trim())
      .map((b, idx) => {
        const color = b.color || BOOK_COLORS[(Math.floor(Math.random() * BOOK_COLORS.length) + idx) % BOOK_COLORS.length].id;
        const status = b.status || 'to_read';
        return {
          id: b.id || `rb_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          studentId,
          title: (b.title || '').trim(),
          author: (b.author || '').trim(),
          totalPages: Math.max(1, Number(b.totalPages) || 100),
          currentPage: 0,
          status,
          category: b.category || 'Roman',
          color,
          startDate: status === 'reading' ? getTurkeyYMD() : null,
          finishDate: null,
          rating: 0,
          notes: (b.notes || '').trim(),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
      });

    if (newBooks.length === 0) return [];

    const nextBooks = [...newBooks, ...booksRef.current];
    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
    return newBooks;
  }, [studentId, persistCloud]);

  const updateBook = useCallback((bookId, updates) => {
    const nextBooks = booksRef.current.map(b => {
      if (b.id !== bookId) return b;
      return {
        ...b,
        ...updates,
        updatedAt: new Date().toISOString()
      };
    });
    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
    return nextBooks;
  }, [persistCloud]);

  const deleteBook = useCallback((bookId) => {
    const nextBooks = booksRef.current.filter(b => b.id !== bookId);
    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
    return nextBooks;
  }, [persistCloud]);

  const deleteBooksBulk = useCallback((bookIds) => {
    if (!Array.isArray(bookIds) || bookIds.length === 0) return 0;
    const idSet = new Set(bookIds);
    const nextBooks = booksRef.current.filter(b => !idSet.has(b.id));
    const count = booksRef.current.length - nextBooks.length;
    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
    return count;
  }, [persistCloud]);

  const removeDuplicateBooks = useCallback(() => {
    let removedCount = 0;
    const seen = new Set();
    const nextBooks = [];

    // Sort so books in progress or completed take priority over unread copies
    const sorted = [...booksRef.current].sort((a, b) => {
      const scoreA = (a.status === 'completed' ? 100 : a.status === 'reading' ? 50 : 0) + (a.currentPage || 0);
      const scoreB = (b.status === 'completed' ? 100 : b.status === 'reading' ? 50 : 0) + (b.currentPage || 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });

    for (const b of sorted) {
      const normTitle = (b.title || '').trim().toLowerCase();
      const normAuthor = (b.author || '').trim().toLowerCase();
      const key = `${normTitle}___${normAuthor}`;

      if (!seen.has(key)) {
        seen.add(key);
        nextBooks.push(b);
      } else {
        removedCount++;
      }
    }

    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
    return removedCount;
  }, [persistCloud]);

  const reorderToReadBooks = useCallback((reorderedBookIds) => {
    if (!Array.isArray(reorderedBookIds) || reorderedBookIds.length === 0) return;
    const orderMap = new Map();
    reorderedBookIds.forEach((id, idx) => {
      orderMap.set(id, idx + 1);
    });

    const nextBooks = booksRef.current.map(b => {
      if (orderMap.has(b.id)) {
        return {
          ...b,
          order: orderMap.get(b.id),
          updatedAt: new Date().toISOString()
        };
      }
      return b;
    });

    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
  }, [persistCloud]);

  const moveBookOrder = useCallback((bookId, direction) => {
    const toReadList = booksRef.current
      .filter(b => b.status === 'to_read')
      .sort((a, b) => {
        const oA = a.order !== undefined && a.order !== null ? a.order : 999999;
        const oB = b.order !== undefined && b.order !== null ? b.order : 999999;
        if (oA !== oB) return oA - oB;
        return (a.createdAt || '').localeCompare(b.createdAt || '');
      });

    const index = toReadList.findIndex(b => b.id === bookId);
    if (index < 0) return;
    const delta = direction === 'up' || direction === 'left' ? -1 : (direction === 'down' || direction === 'right' ? 1 : Number(direction) || 0);
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= toReadList.length) return;

    const copyList = [...toReadList];
    const temp = copyList[index];
    copyList[index] = copyList[targetIndex];
    copyList[targetIndex] = temp;

    const orderMap = new Map();
    copyList.forEach((b, idx) => {
      orderMap.set(b.id, idx + 1);
    });

    const nextBooks = booksRef.current.map(b => {
      if (orderMap.has(b.id)) {
        return {
          ...b,
          order: orderMap.get(b.id),
          updatedAt: new Date().toISOString()
        };
      }
      return b;
    });

    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
  }, [persistCloud]);

  const setBookOrderRank = useCallback((bookId, newRank) => {
    const rankNum = parseInt(newRank, 10);
    if (isNaN(rankNum) || rankNum < 1) return;

    const toReadList = booksRef.current
      .filter(b => b.status === 'to_read')
      .sort((a, b) => {
        const oA = a.order !== undefined && a.order !== null ? a.order : 999999;
        const oB = b.order !== undefined && b.order !== null ? b.order : 999999;
        if (oA !== oB) return oA - oB;
        return (a.createdAt || '').localeCompare(b.createdAt || '');
      });

    const currentIndex = toReadList.findIndex(b => b.id === bookId);
    if (currentIndex < 0) return;

    const copyList = [...toReadList];
    const [targetBook] = copyList.splice(currentIndex, 1);
    const targetIndex = Math.max(0, Math.min(copyList.length, rankNum - 1));
    copyList.splice(targetIndex, 0, targetBook);

    const orderMap = new Map();
    copyList.forEach((b, idx) => {
      orderMap.set(b.id, idx + 1);
    });

    const nextBooks = booksRef.current.map(b => {
      if (orderMap.has(b.id)) {
        return {
          ...b,
          order: orderMap.get(b.id),
          updatedAt: new Date().toISOString()
        };
      }
      return b;
    });

    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
  }, [persistCloud]);

  const startReadingBook = useCallback((bookId) => {
    const today = getTurkeyYMD();
    const nextBooks = booksRef.current.map(b => {
      if (b.id !== bookId) return b;
      return {
        ...b,
        status: 'reading',
        startDate: b.startDate || today,
        finishDate: null,
        updatedAt: new Date().toISOString()
      };
    });
    setBooks(nextBooks);
    persistCloud(nextBooks, logsRef.current);
  }, [persistCloud]);

  const uncompleteBook = useCallback((bookId) => {
    const currentBooks = booksRef.current;
    const currentLogs = logsRef.current;
    const targetBook = currentBooks.find(b => String(b.id) === String(bookId));
    if (!targetBook) return;

    const isBookLog = (l) => {
      if (l.bookId && String(l.bookId) === String(bookId)) return true;
      if (!l.bookId && targetBook.title && l.bookTitle && l.bookTitle.trim().toLowerCase() === targetBook.title.trim().toLowerCase()) return true;
      return false;
    };

    const latestLog = currentLogs.find(isBookLog);
    const totalP = Number(targetBook.totalPages) || 100;
    const currentP = Number(targetBook.currentPage) || totalP;

    // Eğer bitirme anındaki fromPage biliniyorsa oraya dön, aksi halde 1 sayfa eksiğe dön
    const restoredPage = (latestLog && typeof latestLog.fromPage === 'number')
      ? Math.max(0, latestLog.fromPage)
      : Math.max(0, totalP - 1);

    const pagesToDeduct = Math.max(0, currentP - restoredPage);

    const nextBooks = currentBooks.map(b => {
      if (String(b.id) !== String(bookId)) return b;
      return {
        ...b,
        status: 'reading',
        currentPage: restoredPage,
        finishDate: null,
        rating: 0,
        updatedAt: new Date().toISOString()
      };
    });

    // İstatistiklerden de düşülmesi için ilgili bitirme logunu sil veya düşür
    let nextLogs = [...currentLogs];
    if (pagesToDeduct > 0) {
      let toDeduct = pagesToDeduct;
      const updatedLogs = [];
      for (const l of nextLogs) {
        if (toDeduct > 0 && isBookLog(l)) {
          const lPages = Number(l.pagesRead) || 0;
          if (lPages <= toDeduct) {
            toDeduct -= lPages;
            continue; // Logu tamamen kaldır
          } else {
            updatedLogs.push({
              ...l,
              pagesRead: lPages - toDeduct,
              toPage: restoredPage
            });
            toDeduct = 0;
            continue;
          }
        }
        updatedLogs.push(l);
      }
      nextLogs = updatedLogs;
    }

    setBooks(nextBooks);
    setLogs(nextLogs);
    persistCloud(nextBooks, nextLogs);
  }, [persistCloud]);

  const updateReadingProgress = useCallback((bookId, newPageNumber, durationMinutes = 0) => {
    const targetPage = Math.max(0, Number(newPageNumber) || 0);
    const today = getTurkeyYMD();
    const currentBooks = booksRef.current;
    const currentLogs = logsRef.current;

    const book = currentBooks.find(b => String(b.id) === String(bookId));
    if (!book) return;

    const oldPage = Number(book.currentPage) || 0;
    const totalP = Math.max(1, Number(book.totalPages) || 100);
    const cappedPage = Math.min(targetPage, totalP);
    const isNowFinished = cappedPage >= totalP;

    let nextBooks = currentBooks.map(b => {
      if (String(b.id) !== String(bookId)) return b;
      return {
        ...b,
        currentPage: cappedPage,
        status: isNowFinished ? 'completed' : (b.status === 'completed' && cappedPage < totalP ? 'reading' : b.status),
        finishDate: isNowFinished ? (b.finishDate || today) : (cappedPage < totalP ? null : b.finishDate),
        startDate: b.startDate || today,
        updatedAt: new Date().toISOString()
      };
    });

    // Eğer bu kitap bittiyse ve aktif okunan başka kitap yoksa, sıradaki ilk 'to_read' kitabı otomatik 'reading' yap
    if (isNowFinished) {
      const hasOtherReading = nextBooks.some(b => String(b.id) !== String(bookId) && b.status === 'reading');
      if (!hasOtherReading) {
        const nextToRead = nextBooks
          .filter(b => b.status === 'to_read')
          .sort((a, b) => {
            const oA = a.order !== undefined && a.order !== null ? a.order : 999999;
            const oB = b.order !== undefined && b.order !== null ? b.order : 999999;
            if (oA !== oB) return oA - oB;
            return (a.createdAt || '').localeCompare(b.createdAt || '');
          })[0];

        if (nextToRead) {
          nextBooks = nextBooks.map(b => {
            if (b.id !== nextToRead.id) return b;
            return {
              ...b,
              status: 'reading',
              startDate: b.startDate || today,
              updatedAt: new Date().toISOString()
            };
          });
        }
      }
    }

    let nextLogs = [...currentLogs];

    if (cappedPage > oldPage) {
      // 📈 Sayfa ARTTI: Okuma kaydı ekle
      const pagesRead = cappedPage - oldPage;
      const newLog = {
        id: logUid(),
        studentId,
        bookId,
        bookTitle: book.title || '',
        pagesRead,
        fromPage: oldPage,
        toPage: cappedPage,
        date: today,
        durationMinutes: Number(durationMinutes) || 0,
        timestamp: new Date().toISOString()
      };
      nextLogs = [newLog, ...nextLogs];
    } else if (cappedPage < oldPage) {
      // 📉 Sayfa AZALDI (Geri Alındı): İstatistiklerden de düşülmesi için logları eksilt / geri al
      let toDeduct = oldPage - cappedPage;
      const isBookLog = (l) => {
        if (l.bookId && String(l.bookId) === String(bookId)) return true;
        if (!l.bookId && book.title && l.bookTitle && l.bookTitle.trim().toLowerCase() === book.title.trim().toLowerCase()) return true;
        return false;
      };

      const updatedLogs = [];
      for (const l of nextLogs) {
        if (toDeduct > 0 && isBookLog(l)) {
          const lPages = Number(l.pagesRead) || 0;
          if (lPages <= toDeduct) {
            toDeduct -= lPages;
            // Bu logun tamamını sil (tamamen geri alındı)
            continue;
          } else {
            // Logun bir kısmını düşür
            updatedLogs.push({
              ...l,
              pagesRead: lPages - toDeduct,
              toPage: cappedPage
            });
            toDeduct = 0;
            continue;
          }
        }
        updatedLogs.push(l);
      }
      nextLogs = updatedLogs;
    }

    setBooks(nextBooks);
    setLogs(nextLogs);
    persistCloud(nextBooks, nextLogs);
  }, [studentId, persistCloud]);

  const completeBook = useCallback((bookId, { rating = 5, review = '', finishDate = null }) => {
    const today = getTurkeyYMD();
    const currentBooks = booksRef.current;
    const currentLogs = logsRef.current;
    const targetBook = currentBooks.find(b => String(b.id) === String(bookId));
    if (!targetBook) return;

    const oldPage = Number(targetBook.currentPage) || 0;
    const totalP = Math.max(1, Number(targetBook.totalPages) || 100);
    const pagesLeft = Math.max(0, totalP - oldPage);

    let nextBooks = currentBooks.map(b => {
      if (String(b.id) !== String(bookId)) return b;
      return {
        ...b,
        status: 'completed',
        currentPage: totalP,
        rating: Number(rating) || 5,
        notes: review ? review.trim() : b.notes,
        finishDate: finishDate || today,
        updatedAt: new Date().toISOString()
      };
    });

    // Sıradaki ilk 'to_read' kitabı otomatik başlat
    const hasOtherReading = nextBooks.some(b => String(b.id) !== String(bookId) && b.status === 'reading');
    if (!hasOtherReading) {
      const nextToRead = nextBooks
        .filter(b => b.status === 'to_read')
        .sort((a, b) => {
          const oA = a.order !== undefined && a.order !== null ? a.order : 999999;
          const oB = b.order !== undefined && b.order !== null ? b.order : 999999;
          if (oA !== oB) return oA - oB;
          return (a.createdAt || '').localeCompare(b.createdAt || '');
        })[0];

      if (nextToRead) {
        nextBooks = nextBooks.map(b => {
          if (b.id !== nextToRead.id) return b;
          return {
            ...b,
            status: 'reading',
            startDate: b.startDate || today,
            updatedAt: new Date().toISOString()
          };
        });
      }
    }

    let nextLogs = [...currentLogs];
    if (pagesLeft > 0) {
      const finishLog = {
        id: logUid(),
        studentId,
        bookId,
        bookTitle: targetBook.title || '',
        pagesRead: pagesLeft,
        fromPage: oldPage,
        toPage: totalP,
        date: finishDate || today,
        durationMinutes: 30,
        timestamp: new Date().toISOString()
      };
      nextLogs = [finishLog, ...nextLogs];
    }

    setBooks(nextBooks);
    setLogs(nextLogs);
    persistCloud(nextBooks, nextLogs);
  }, [studentId, persistCloud]);

  const logManualReading = useCallback((bookTitle, pagesCount, durationMinutes = 0) => {
    const count = Number(pagesCount) || 0;
    if (count <= 0) return;

    const today = getTurkeyYMD();
    const newLog = {
      id: logUid(),
      studentId,
      bookId: null,
      bookTitle: (bookTitle || 'Genel Kitap Okuma').trim(),
      pagesRead: count,
      fromPage: 0,
      toPage: count,
      date: today,
      durationMinutes: Number(durationMinutes) || 0,
      timestamp: new Date().toISOString()
    };

    const nextLogs = [newLog, ...logsRef.current];
    setLogs(nextLogs);
    persistCloud(booksRef.current, nextLogs);
  }, [studentId, persistCloud]);

  // Statistics calculation
  const stats = useMemo(() => {
    const todayYMD = getTurkeyYMD();
    const currentYearMonth = todayYMD.slice(0, 7); // 'YYYY-MM'

    let todayPages = 0;
    let monthPages = 0;
    let allTimePages = 0;

    const dailyMap = {};

    logs.forEach(log => {
      const p = Number(log.pagesRead) || 0;
      allTimePages += p;
      if (log.date === todayYMD) {
        todayPages += p;
      }
      if (log.date && log.date.startsWith(currentYearMonth)) {
        monthPages += p;
      }
      if (log.date) {
        dailyMap[log.date] = (dailyMap[log.date] || 0) + p;
      }
    });

    // Books by status
    const toRead = books.filter(b => b.status === 'to_read');
    const reading = books.filter(b => b.status === 'reading');
    const completed = books.filter(b => b.status === 'completed');

    const monthFinishedBooks = completed.filter(b => b.finishDate && b.finishDate.startsWith(currentYearMonth)).length;

    // Consecutive reading streak
    let streak = 0;
    const checkDate = new Date();
    // Check today first
    const todayKey = getTurkeyYMD(checkDate);
    let hasToday = Boolean(dailyMap[todayKey] && dailyMap[todayKey] > 0);

    if (hasToday) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      // If haven't read today yet, check if read yesterday to maintain streak
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const ymd = getTurkeyYMD(checkDate);
      if (dailyMap[ymd] && dailyMap[ymd] > 0) {
        streak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    // Last 7 days data for mini bar chart
    const last7Days = [];
    const dayNames = ['Paz', 'Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const ymd = getTurkeyYMD(d);
      const dayName = dayNames[d.getDay()];
      last7Days.push({
        date: ymd,
        dayName,
        isToday: ymd === todayYMD,
        pages: dailyMap[ymd] || 0
      });
    }

    // Calculate duplicate count
    const seenTitles = new Set();
    let duplicateCount = 0;
    books.forEach(b => {
      const normTitle = (b.title || '').trim().toLowerCase();
      const normAuthor = (b.author || '').trim().toLowerCase();
      const key = `${normTitle}___${normAuthor}`;
      if (seenTitles.has(key)) {
        duplicateCount++;
      } else {
        seenTitles.add(key);
      }
    });

    return {
      todayPages,
      monthPages,
      allTimePages,
      toReadCount: toRead.length,
      readingCount: reading.length,
      completedCount: completed.length,
      monthFinishedBooks,
      streak,
      last7Days,
      duplicateCount
    };
  }, [books, logs]);

  const activeBook = useMemo(() => books.find(b => b.status === 'reading') || null, [books]);
  const logReading = useCallback((bookId, pagesToAdd, newCurrent) => {
    updateReadingProgress(bookId, newCurrent);
  }, [updateReadingProgress]);

  const value = useMemo(() => ({
    books,
    logs,
    isLoading,
    activeStudentId: studentId,
    setActiveStudentId,
    isTeacherPreview,
    studentMembers,
    refreshReading,
    stats,
    activeBook,
    todayPages: stats.todayPages,
    streak: stats.streak,
    logReading,
    addBook,
    addBooksBulk,
    updateBook,
    deleteBook,
    deleteBooksBulk,
    removeDuplicateBooks,
    moveBookOrder,
    setBookOrderRank,
    reorderToReadBooks,
    startReadingBook,
    updateReadingProgress,
    completeBook,
    uncompleteBook,
    logManualReading
  }), [
    books,
    logs,
    isLoading,
    studentId,
    setActiveStudentId,
    isTeacherPreview,
    studentMembers,
    refreshReading,
    stats,
    activeBook,
    logReading,
    addBook,
    addBooksBulk,
    updateBook,
    deleteBook,
    deleteBooksBulk,
    removeDuplicateBooks,
    moveBookOrder,
    setBookOrderRank,
    reorderToReadBooks,
    startReadingBook,
    updateReadingProgress,
    completeBook,
    uncompleteBook,
    logManualReading
  ]);

  return (
    <ReadingContext.Provider value={value}>
      {children}
    </ReadingContext.Provider>
  );
}

export function useReading() {
  const context = useContext(ReadingContext);
  if (!context) {
    return {
      books: [],
      logs: [],
      isLoading: false,
      activeStudentId: 'guest',
      setActiveStudentId: () => {},
      isTeacherPreview: false,
      studentMembers: [],
      refreshReading: () => {},
      stats: { todayPages: 0, monthPages: 0, allTimePages: 0, readingCount: 0, completedCount: 0, toReadCount: 0, monthFinishedBooks: 0, streak: 0, last7Days: [], duplicateCount: 0 },
      activeBook: null,
      todayPages: 0,
      streak: 0,
      logReading: () => {},
      addBook: () => {},
      addBooksBulk: () => [],
      updateBook: () => {},
      deleteBook: () => {},
      deleteBooksBulk: () => 0,
      removeDuplicateBooks: () => 0,
      moveBookOrder: () => {},
      setBookOrderRank: () => {},
      reorderToReadBooks: () => {},
      startReadingBook: () => {},
      updateReadingProgress: () => {},
      completeBook: () => {},
      uncompleteBook: () => {},
      logManualReading: () => {}
    };
  }
  return context;
}
