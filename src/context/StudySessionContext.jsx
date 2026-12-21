import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { dbGetStudySessions, dbAddStudySession, dbDeleteStudySession, toUUID } from '../services/supabaseService';
import { isCacheValid, touchCache } from '../utils/cacheManager';
import { useAuth } from './AuthContext';
import { normalizeStudySession } from '../utils/studySessionStats';

const StudySessionContext = createContext(null);
const STORAGE_KEY = 'etest_study_sessions';
let _inflightStudySessionsSync = null;

export function useStudySession() {
  const ctx = useContext(StudySessionContext);
  if (!ctx) {
    return {
      sessions: [],
      isLoading: false,
      addStudySession: async () => null,
      deleteStudySession: async () => {},
      refreshStudySessions: async () => {},
      getSessionsForStudent: () => [],
    };
  }
  return ctx;
}

function readLocalSessions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => normalizeStudySession(item)).filter(Boolean);
  } catch {
    return [];
  }
}

function sortSessionsDesc(list = []) {
  return [...list].sort((a, b) => {
    const ta = new Date(a.date || a.createdAt || 0).getTime() || 0;
    const tb = new Date(b.date || b.createdAt || 0).getTime() || 0;
    return tb - ta;
  });
}

function mergeSessionLists(primary = [], secondary = []) {
  const map = new Map();
  [...primary, ...secondary].forEach((item) => {
    if (!item) return;
    const key = toUUID(item.id) || String(item.id || `${item.studentId}_${item.date}_${item.durationMinutes}`);
    if (!map.has(key)) map.set(key, item);
  });
  return sortSessionsDesc(Array.from(map.values()));
}

function matchesStudentId(rawStudentId, studentId) {
  if (!studentId) return true;
  const raw = String(rawStudentId || '').trim();
  if (!raw) return false;
  const target = String(studentId).trim();
  if (raw === target) return true;
  const rawUuid = toUUID(raw);
  const targetUuid = toUUID(target);
  return Boolean(rawUuid && targetUuid && rawUuid === targetUuid);
}

export function StudySessionProvider({ children }) {
  const { currentUser } = useAuth();
  const [sessions, setSessions] = useState(() => sortSessionsDesc(readLocalSessions()));
  const [isLoading, setIsLoading] = useState(false);
  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;

  const persistLocal = useCallback((list) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // localStorage dolu veya kapalıysa uygulama bellekteki veriyle çalışmaya devam eder.
    }
  }, []);

  const refreshStudySessions = useCallback(async (force = false) => {
    if (!force && isCacheValid('study_sessions', 15) && sessionsRef.current.length > 0) return;
    if (_inflightStudySessionsSync) return _inflightStudySessionsSync;

    _inflightStudySessionsSync = (async () => {
      setIsLoading(true);
      try {
        const dbSessions = await dbGetStudySessions();
        if (Array.isArray(dbSessions)) {
          touchCache('study_sessions');
          setSessions((prev) => {
            // Yerel kayıtlar (henüz sunucuya gitmemiş olabilir) önceliklidir.
            const merged = mergeSessionLists(prev, dbSessions.map((s) => normalizeStudySession(s)).filter(Boolean));
            persistLocal(merged);
            return merged;
          });
        }
      } finally {
        setIsLoading(false);
        _inflightStudySessionsSync = null;
      }
    })();
    return _inflightStudySessionsSync;
  }, [persistLocal]);

  useEffect(() => {
    refreshStudySessions(false);
  }, [refreshStudySessions]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== STORAGE_KEY) return;
      setSessions(sortSessionsDesc(readLocalSessions()));
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addStudySession = useCallback(
    async (rawSession) => {
      const studentId = rawSession?.studentId || currentUser?.id || 'guest';
      const rawId = rawSession?.id || `ss_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const id = toUUID(rawId);
      const session = normalizeStudySession({ ...rawSession, id, studentId }, studentId);
      if (!session) return null;
      // Çok kısa (10 sn altı) odak dilimleri oturum sayılmaz.
      if (session.durationSeconds > 0 && session.durationSeconds < 10) return null;
      if (!session.durationMinutes && !session.questionsSolved) return null;

      setSessions((prev) => {
        const next = mergeSessionLists([session], prev);
        persistLocal(next);
        return next;
      });

      try {
        window.dispatchEvent(new CustomEvent('study-sessions-updated', { detail: { session } }));
      } catch {}
      try {
        await dbAddStudySession(session);
      } catch (err) {
        console.warn('[StudySession] remote save failed:', err?.message || err);
      }
      return session;
    },
    [currentUser?.id, persistLocal]
  );

  const deleteStudySession = useCallback(
    async (sessionId) => {
      if (!sessionId) return;
      setSessions((prev) => {
        const next = prev.filter((s) => String(s.id) !== String(sessionId) && toUUID(s.id) !== toUUID(sessionId));
        persistLocal(next);
        return next;
      });
      try {
        await dbDeleteStudySession(sessionId);
      } catch {}
    },
    [persistLocal]
  );

  const getSessionsForStudent = useCallback(
    (studentId) => {
      if (!studentId) return sessions;
      return sessions.filter((s) => matchesStudentId(s.studentId || s.userId, studentId));
    },
    [sessions]
  );

  const value = useMemo(
    () => ({
      sessions,
      isLoading,
      addStudySession,
      deleteStudySession,
      refreshStudySessions,
      getSessionsForStudent,
    }),
    [sessions, isLoading, addStudySession, deleteStudySession, refreshStudySessions, getSessionsForStudent]
  );

  return <StudySessionContext.Provider value={value}>{children}</StudySessionContext.Provider>;
}
