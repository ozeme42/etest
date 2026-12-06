import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { dbGetSchedules, dbAddSchedule, dbToggleSchedule, dbDeleteSchedule, toUUID } from '../services/supabaseService';
import { isCacheValid, touchCache } from '../utils/cacheManager';

const ScheduleContext = createContext();
let _inflightSchedulesSync = null;

export function useSchedule() {
  return useContext(ScheduleContext);
}

const INITIAL_SCHEDULE = [];

export function ScheduleProvider({ children }) {
  const [schedules, setSchedules] = useState(() => {
    const saved = localStorage.getItem('eTestSchedule');
    return saved ? JSON.parse(saved) : INITIAL_SCHEDULE;
  });

  const refreshSchedules = async (force = false) => {
    if (!force && isCacheValid('schedules', 15)) return;
    if (!force && _inflightSchedulesSync) return _inflightSchedulesSync;

    _inflightSchedulesSync = (async () => {
      try {
        const dbSchedules = await dbGetSchedules();
        if (dbSchedules && Array.isArray(dbSchedules)) {
          touchCache('schedules');
          if (dbSchedules.length > 0) {
            setSchedules(dbSchedules);
          }
        }
      } finally {
        _inflightSchedulesSync = null;
      }
    })();
    return _inflightSchedulesSync;
  };

  useEffect(() => {
    refreshSchedules(false);
  }, []);

  useEffect(() => {
    localStorage.setItem('eTestSchedule', JSON.stringify(schedules));
  }, [schedules]);

  const addSchedule = async (data) => {
    const rawId = data.id || `sch_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const uuidId = toUUID(rawId) || rawId;
    const newItem = {
      ...data,
      id: uuidId,
      done: Boolean(data.done),
      createdAt: new Date().toISOString(),
    };
    setSchedules(prev => {
      const exists = prev.some(s => s.id === newItem.id);
      if (exists) return prev.map(s => s.id === newItem.id ? newItem : s);
      return [...prev, newItem];
    });
    await dbAddSchedule(newItem);
    return newItem;
  };

  const toggleScheduleDone = async (id) => {
    let newDoneState = false;
    setSchedules(prev =>
      prev.map(s => {
        if (s.id === id || toUUID(s.id) === toUUID(id)) {
          newDoneState = !s.done;
          return { ...s, done: newDoneState };
        }
        return s;
      })
    );
    await dbToggleSchedule(id, newDoneState);
  };

  const deleteSchedule = async (id) => {
    setSchedules(prev => prev.filter(s => s.id !== id && toUUID(s.id) !== toUUID(id)));
    await dbDeleteSchedule(id);
  };

  const resetDoneForStudent = (studentId) => {
    setSchedules(prev => prev.map(s => (s.studentId === studentId || toUUID(s.studentId) === toUUID(studentId)) ? { ...s, done: false } : s));
  };

  const value = useMemo(() => ({
    schedules,
    addSchedule,
    toggleScheduleDone,
    deleteSchedule,
    resetDoneForStudent,
    refreshSchedules
  }), [schedules]);

  return (
    <ScheduleContext.Provider value={value}>
      {children}
    </ScheduleContext.Provider>
  );
}
