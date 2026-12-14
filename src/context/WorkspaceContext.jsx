import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useUser } from './UserContext';
import { toUUID } from '../services/supabaseService';

const WorkspaceContext = createContext(null);

const STORAGE_KEY = 'etest_selected_student_id';

export function WorkspaceProvider({ children }) {
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const location = useLocation();
  const navigate = useNavigate();

  const allStudents = useMemo(() => {
    const raw = (users || []).filter((u) => u && u.role === 'student');
    if (currentUser?.role === 'teacher') {
      const tUid = toUUID(currentUser.id);
      const assigned = raw.filter(
        (s) => !s.teacherId || toUUID(s.teacherId) === tUid || String(s.teacherId) === String(currentUser.id)
      );
      return (assigned.length > 0 ? assigned : raw).sort((a, b) =>
        String(a.name || '').localeCompare(String(b.name || ''), 'tr')
      );
    }
    return raw.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'tr'));
  }, [users, currentUser]);

  const [selectedStudentId, setSelectedStudentId] = useState(() => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const qId = urlParams.get('studentId');
      if (qId) return String(qId);
      return localStorage.getItem(STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  // Keep synced with URL ?studentId= or /teacher/workspace/:id or /coaching/:id
  useEffect(() => {
    try {
      const params = new URLSearchParams(location.search);
      const queryStudent = params.get('studentId');
      const match = location.pathname.match(/^\/(?:teacher\/workspace|coaching|student-program)\/([^/]+)/);
      const routeId = queryStudent || (match && match[1]) || '';
      if (routeId) {
        setSelectedStudentId((prev) => {
          if (String(prev) === String(routeId)) return prev;
          try { localStorage.setItem(STORAGE_KEY, String(routeId)); } catch {}
          return String(routeId);
        });
      }
    } catch {}
  }, [location.pathname, location.search]);

  // If student logs in, active context is always themselves
  const effectiveStudent = useMemo(() => {
    if (currentUser?.role === 'student') {
      return currentUser;
    }
    if (!allStudents.length) return null;
    const match = allStudents.find(
      (s) => String(s.id) === String(selectedStudentId) || toUUID(s.id) === toUUID(selectedStudentId)
    );
    return match || allStudents[0] || null;
  }, [currentUser, allStudents, selectedStudentId]);

  useEffect(() => {
    if (currentUser?.role !== 'student' && effectiveStudent && !selectedStudentId) {
      setSelectedStudentId(String(effectiveStudent.id));
      try {
        localStorage.setItem(STORAGE_KEY, String(effectiveStudent.id));
      } catch {}
    }
  }, [currentUser?.role, effectiveStudent, selectedStudentId]);

  const selectStudent = useCallback((studentId) => {
    if (!studentId) return;
    const sid = String(studentId);
    setSelectedStudentId(sid);
    try {
      localStorage.setItem(STORAGE_KEY, sid);
    } catch {}
  }, []);

  const openStudentWorkspace = useCallback(
    (studentId = null, tab = 'overview') => {
      const sid = studentId || effectiveStudent?.id;
      if (sid) {
        selectStudent(sid);
        navigate(`/teacher/workspace/${sid}?tab=${encodeURIComponent(tab)}`);
      } else {
        navigate(`/teacher/workspace?tab=${encodeURIComponent(tab)}`);
      }
    },
    [effectiveStudent?.id, navigate, selectStudent]
  );

  const openStudentPreview = useCallback(
    (studentId = null) => {
      const sid = studentId || effectiveStudent?.id;
      if (sid) selectStudent(sid);
      navigate('/student-v2');
    },
    [effectiveStudent?.id, navigate, selectStudent]
  );

  const openOperations = useCallback(
    (tab = 'approvals') => {
      navigate(`/operations?tab=${encodeURIComponent(tab)}`);
    },
    [navigate]
  );

  const openContentStudio = useCallback(
    (tab = 'books') => {
      navigate(`/studio?tab=${encodeURIComponent(tab)}`);
    },
    [navigate]
  );

  const openAnalyticsHub = useCallback(
    (tab = 'statistics') => {
      navigate(`/analytics-hub?tab=${encodeURIComponent(tab)}`);
    },
    [navigate]
  );

  const value = useMemo(
    () => ({
      availableStudents: allStudents,
      selectedStudentId: effectiveStudent ? String(effectiveStudent.id) : '',
      selectedStudent: effectiveStudent,
      selectStudent,
      openStudentWorkspace,
      openStudentPreview,
      openOperations,
      openContentStudio,
      openAnalyticsHub
    }),
    [
      allStudents,
      effectiveStudent,
      selectStudent,
      openStudentWorkspace,
      openStudentPreview,
      openOperations,
      openContentStudio,
      openAnalyticsHub
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    return {
      availableStudents: [],
      selectedStudentId: '',
      selectedStudent: null,
      selectStudent: () => {},
      openStudentWorkspace: () => {},
      openStudentPreview: () => {},
      openOperations: () => {},
      openContentStudio: () => {},
      openAnalyticsHub: () => {}
    };
  }
  return ctx;
}
