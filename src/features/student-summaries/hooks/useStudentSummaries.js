import { useState, useEffect, useMemo, useCallback } from 'react';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useSummaries } from '../../../context/SummaryContext';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { detectStudentGradeLevel } from '../../../utils/dersligPoolHelpers';
import {
  extractUnitOrderNumber,
  getSubjectTheme,
  getUnitDetails,
  getUnitTheme,
  sortTopicsNaturally,
  sortUnitsNaturally,
} from '../domain/summarySelectors';

export function useStudentSummaries() {
  const { isDark } = useTheme();
  const { data: curriculumData } = useCurriculum();
  const { getSummary, hasSummary, isSummaryRead, toggleSummaryRead } = useSummaries();
  const { currentUser } = useAuth();

  const [selectedGradeId, setSelectedGradeId] = useState(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState(null);
  const [activeReadingTarget, setActiveReadingTarget] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'has_summary' | 'unread' | 'completed'
  const [colLayout, setColLayout] = useState('auto'); // 'auto' | '2' | '3' | '4' | '1'
  const [fontSize, setFontSize] = useState(16);
  const [isPageFullscreen, setIsPageFullscreen] = useState(false);
  const [openUnitIds, setOpenUnitIds] = useState(() => new Set());

  const userId = currentUser?.id;

  const isCurrentTargetRead = useMemo(() => {
    if (!activeReadingTarget) return false;
    return isSummaryRead(activeReadingTarget.type, activeReadingTarget.id, userId);
  }, [activeReadingTarget, isSummaryRead, userId]);

  const handleToggleCurrentRead = useCallback(() => {
    if (!activeReadingTarget) return;
    toggleSummaryRead(activeReadingTarget.type, activeReadingTarget.id, userId);
  }, [activeReadingTarget, toggleSummaryRead, userId]);

  const togglePageFullscreen = useCallback(() => {
    if (!isPageFullscreen) {
      setIsPageFullscreen(true);
      try {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } catch {
        // Fullscreen unsupported or blocked
      }
    } else {
      setIsPageFullscreen(false);
      try {
        if (document.fullscreenElement) {
          document.exitFullscreen?.().catch(() => {});
        }
      } catch {
        // Ignore
      }
    }
  }, [isPageFullscreen]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setIsPageFullscreen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && isPageFullscreen) setIsPageFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isPageFullscreen]);

  useEffect(() => {
    if (isPageFullscreen) {
      document.body.setAttribute('data-ssp-fullscreen', 'true');
      document.documentElement.classList.add('ssp-in-fullscreen');
    } else {
      document.body.removeAttribute('data-ssp-fullscreen');
      document.documentElement.classList.remove('ssp-in-fullscreen');
    }
    return () => {
      document.body.removeAttribute('data-ssp-fullscreen');
      document.documentElement.classList.remove('ssp-in-fullscreen');
    };
  }, [isPageFullscreen]);

  const grades = useMemo(() => curriculumData?.grades || [], [curriculumData?.grades]);
  const subjects = useMemo(() => curriculumData?.subjects || [], [curriculumData?.subjects]);
  const units = useMemo(() => curriculumData?.units || [], [curriculumData?.units]);
  const topics = useMemo(() => curriculumData?.topics || [], [curriculumData?.topics]);

  const isStudentRole = currentUser?.role === 'student';

  useEffect(() => {
    if (grades.length === 0) return;
    if (isStudentRole) {
      const byId = currentUser?.gradeId && grades.find((g) => String(g.id) === String(currentUser.gradeId));
      if (byId) {
        if (String(selectedGradeId) !== String(byId.id)) setSelectedGradeId(byId.id);
        return;
      }
      const detectedNum = detectStudentGradeLevel(currentUser, grades);
      const byNum = grades.find((g) => String(g.name || '').includes(String(detectedNum)));
      if (byNum && String(selectedGradeId) !== String(byNum.id)) {
        setSelectedGradeId(byNum.id);
        return;
      }
    }
    if (currentUser?.gradeId && grades.some((g) => String(g.id) === String(currentUser.gradeId))) {
      setSelectedGradeId(currentUser.gradeId);
    } else if (!selectedGradeId) {
      setSelectedGradeId(grades[0].id);
    }
  }, [grades, currentUser, isStudentRole, selectedGradeId]);

  const filteredSubjects = useMemo(
    () => subjects.filter((s) => String(s.gradeId) === String(selectedGradeId)),
    [subjects, selectedGradeId]
  );

  useEffect(() => {
    if (filteredSubjects.length > 0) {
      if (!selectedSubjectId || !filteredSubjects.some((s) => String(s.id) === String(selectedSubjectId))) {
        setSelectedSubjectId(filteredSubjects[0].id);
      }
    } else {
      setSelectedSubjectId(null);
    }
  }, [filteredSubjects, selectedSubjectId]);

  const filteredUnits = useMemo(() => {
    const list = units.filter((u) => String(u.subjectId) === String(selectedSubjectId));
    return sortUnitsNaturally(list);
  }, [units, selectedSubjectId]);

  useEffect(() => {
    if (filteredUnits.length > 0) {
      setOpenUnitIds(new Set(filteredUnits.map((u) => String(u.id))));
    }
  }, [selectedSubjectId, filteredUnits]);

  const readingItemList = useMemo(() => {
    const list = [];
    filteredUnits.forEach((u, uIdx) => {
      const details = getUnitDetails(u, uIdx);
      const full = details.fullDisplayName;
      list.push({ type: 'unit', id: u.id, name: full, unitId: u.id, unitName: full, unitIdx: uIdx });
      const unitTopics = sortTopicsNaturally(
        topics.filter((t) => String(t.unitId) === String(u.id))
      );
      unitTopics.forEach((t) =>
        list.push({ type: 'topic', id: t.id, name: t.name, unitId: u.id, unitName: full, unitIdx: uIdx })
      );
    });
    return list;
  }, [filteredUnits, topics]);

  const currentSummary = useMemo(() => {
    if (!activeReadingTarget) return null;
    return getSummary(activeReadingTarget.type, activeReadingTarget.id);
  }, [activeReadingTarget, getSummary]);

  const currentIdx = readingItemList.findIndex(
    (item) => String(item.id) === String(activeReadingTarget?.id)
  );
  const prevItem = currentIdx > 0 ? readingItemList[currentIdx - 1] : null;
  const nextItem =
    currentIdx >= 0 && currentIdx < readingItemList.length - 1
      ? readingItemList[currentIdx + 1]
      : null;

  const currentGrade = grades.find((g) => String(g.id) === String(selectedGradeId));
  const currentSubject = subjects.find((s) => String(s.id) === String(selectedSubjectId));
  const activeSubjectTheme = getSubjectTheme(currentSubject?.name, isDark);

  const activeUnitTheme = useMemo(() => {
    if (!activeReadingTarget) return activeSubjectTheme;
    const uIdx = filteredUnits.findIndex(
      (u) => String(u.id) === String(activeReadingTarget.unitId)
    );
    const targetUnit = uIdx >= 0 ? filteredUnits[uIdx] : null;
    const uNum = extractUnitOrderNumber(targetUnit, uIdx >= 0 ? uIdx + 1 : 1);
    return getUnitTheme(uIdx >= 0 ? uIdx : 0, uNum, isDark);
  }, [activeReadingTarget, filteredUnits, isDark, activeSubjectTheme]);

  const { totalSummariesInGrade, readSummariesCountInGrade } = useMemo(() => {
    let total = 0;
    let read = 0;
    filteredSubjects.forEach((s) => {
      const sUnits = units.filter((u) => String(u.subjectId) === String(s.id));
      sUnits.forEach((u) => {
        if (hasSummary('unit', u.id)) total++;
        if (isSummaryRead('unit', u.id, userId)) read++;
        topics
          .filter((t) => String(t.unitId) === String(u.id))
          .forEach((t) => {
            if (hasSummary('topic', t.id)) total++;
            if (isSummaryRead('topic', t.id, userId)) read++;
          });
      });
    });
    return { totalSummariesInGrade: total, readSummariesCountInGrade: read };
  }, [filteredSubjects, units, topics, hasSummary, isSummaryRead, userId]);

  const toggleUnit = useCallback((unitId) => {
    setOpenUnitIds((prev) => {
      const next = new Set(prev);
      if (next.has(String(unitId))) next.delete(String(unitId));
      else next.add(String(unitId));
      return next;
    });
  }, []);

  const handleExpandAll = useCallback(() => {
    setOpenUnitIds(new Set(filteredUnits.map((u) => String(u.id))));
  }, [filteredUnits]);

  const handleCollapseAll = useCallback(() => {
    setOpenUnitIds(new Set());
  }, []);

  const allUnitsOpen = filteredUnits.length > 0 && openUnitIds.size === filteredUnits.length;

  useEffect(() => {
    if (activeReadingTarget) window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [activeReadingTarget]);

  return {
    isDark,
    isStudentRole,
    userId,
    grades,
    subjects,
    units,
    topics,
    selectedGradeId,
    setSelectedGradeId,
    selectedSubjectId,
    setSelectedSubjectId,
    filteredSubjects,
    filteredUnits,
    currentGrade,
    currentSubject,
    activeSubjectTheme,
    activeUnitTheme,
    activeReadingTarget,
    setActiveReadingTarget,
    currentSummary,
    isCurrentTargetRead,
    handleToggleCurrentRead,
    prevItem,
    nextItem,
    searchQuery,
    setSearchQuery,
    filterStatus,
    setFilterStatus,
    colLayout,
    setColLayout,
    fontSize,
    setFontSize,
    isPageFullscreen,
    setIsPageFullscreen,
    togglePageFullscreen,
    openUnitIds,
    allUnitsOpen,
    toggleUnit,
    handleExpandAll,
    handleCollapseAll,
    totalSummariesInGrade,
    readSummariesCountInGrade,
    hasSummary,
    isSummaryRead,
    toggleSummaryRead,
  };
}
