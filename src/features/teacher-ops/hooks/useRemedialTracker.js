import { useState, useMemo, useCallback, useEffect } from 'react';
import { useWorkspace } from '../../../context/WorkspaceContext';
import { useTheme } from '../../../context/ThemeContext';
import { useUser } from '../../../context/UserContext';
import { useCurriculum } from '../../../context/CurriculumContext';
import { useQuestionBank } from '../../../context/QuestionBankContext';
import { useHomework } from '../../../context/HomeworkContext';
import { useEvaluation } from '../../../context/EvaluationContext';
import { toUUID } from '../../../services/supabaseService';

export function useRemedialTracker() {
  const { isDark } = useTheme();
  const { users = [], students = [] } = useUser();
  const { data: curData } = useCurriculum();
  const { tests = [], questions = [] } = useQuestionBank();
  const { homeworks = [] } = useHomework();
  const { submissions = [] } = useEvaluation();

  const studentList = useMemo(() => {
    const raw = students.length > 0 ? students : users;
    return (raw || []).filter(
      (u) => u && (u.role === 'student' || (!u.role && u.role !== 'teacher' && u.role !== 'admin'))
    );
  }, [students, users]);

  const workspace = useWorkspace();
  const [selectedStudentId, setSelectedStudentId] = useState(
    () => workspace.selectedStudentId || studentList[0]?.id || null
  );

  useEffect(() => {
    if (workspace.selectedStudentId && String(workspace.selectedStudentId) !== String(selectedStudentId)) {
      setSelectedStudentId(workspace.selectedStudentId);
    }
  }, [workspace.selectedStudentId]);

  const handleSelectStudentId = useCallback((id) => {
    setSelectedStudentId(id);
    if (id && id !== 'all') {
      workspace.selectStudent(id);
    }
  }, [workspace]);
  const [activeTab, setActiveTab] = useState('mistakes_pool');
  const [studentSearch, setStudentSearch] = useState('');
  const [isSlicerOpen, setIsSlicerOpen] = useState(false);
  const [slicerConfig, setSlicerConfig] = useState(null);

  const getStudentGradeLabel = useCallback(
    (st) => {
      if (!st) return '';
      if (st.className && !st.className.startsWith('g_')) return st.className;
      if (st.grade && !String(st.grade).startsWith('g_')) {
        return String(st.grade).includes('Sınıf') ? st.grade : `${st.grade}. Sınıf`;
      }
      const matchedGrade = curData?.grades?.find(
        (g) =>
          String(g.id) === String(st.gradeId) ||
          String(g.id) === String(st.classId) ||
          g.name === st.gradeId ||
          g.name === st.grade
      );
      if (matchedGrade?.name) return matchedGrade.name;
      if (st.gradeId) {
        const num = String(st.gradeId).replace(/[^0-9]/g, '');
        if (num && num.length <= 2) return `${num}. Sınıf`;
      }
      return '';
    },
    [curData]
  );

  const studentMetrics = useMemo(() => {
    const metricsMap = {};

    studentList.forEach((st) => {
      const sid = String(st.id);
      const sUuid = String(toUUID(st.id) || '');

      const allRemedials = [...tests, ...questions, ...homeworks].filter((t) => {
        if (!t) return false;
        const isRem =
          t.isRemedialTest === true ||
          t.isRemedial === true ||
          t.isTeacherRemedial === true ||
          t.sourceType === 'pdfSlicerRemedial' ||
          t.type === 'remedial' ||
          t.type === 'remedialTest' ||
          (t.title && t.title.includes('Telafi'));
        const isForSt =
          String(t.studentId) === sid ||
          String(t.assignedStudentId) === sid ||
          String(t.targetStudentId) === sid ||
          (Array.isArray(t.targetIds) && t.targetIds.includes(sid)) ||
          (Array.isArray(t.targetStudentIds) && t.targetStudentIds.includes(sid));
        return isRem && isForSt;
      });

      let mistakeCount = 0;
      const subsForSt = submissions.filter((s) => {
        if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
        const subSid = String(s.studentId ?? s.userId ?? s.student_id ?? '');
        return subSid === sid || (sUuid && subSid === sUuid);
      });

      subsForSt.forEach((s) => {
        const cleanAnswers = Array.isArray(s.answers)
          ? s.answers.filter((a) => a?.type !== 'metadata')
          : [];
        if (cleanAnswers.length > 0) {
          cleanAnswers.forEach((ans) => {
            const userAns =
              ans.userAnswer ?? ans.selectedOption ?? ans.selectedAnswer ?? ans.answer ?? ans.textAns ?? '';
            const correctAns = ans.correctAnswer ?? ans.correctOption ?? ans.correct ?? '—';
            const isExplicitCorrect = ans.isCorrect === true || ans.evalStatus === 'correct';
            const isMatchExact = Boolean(
              userAns &&
                correctAns &&
                correctAns !== '—' &&
                String(userAns).trim().toUpperCase() === String(correctAns).trim().toUpperCase() &&
                userAns !== 'EMPTY'
            );
            const isCorrect = isExplicitCorrect || isMatchExact;
            if (isCorrect) return;

            const isBlank =
              (ans.isCorrect === null && (!userAns || userAns === 'EMPTY' || userAns === 'Boş')) ||
              ans.evalStatus === 'empty' ||
              userAns === 'EMPTY' ||
              userAns === 'Boş' ||
              !userAns;
            const isWrong =
              ans.isCorrect === false ||
              ans.evalStatus === 'wrong' ||
              (!isCorrect && !isBlank && userAns && correctAns !== '—');
            if (isWrong || isBlank) mistakeCount += 1;
          });
        } else {
          mistakeCount += Number(s.wrongCount ?? s.wrong_count ?? s.wrong ?? 0);
        }
      });

      metricsMap[sid] = {
        remedialCount: allRemedials.length,
        mistakeCount,
      };
    });

    return metricsMap;
  }, [studentList, tests, questions, homeworks, submissions]);

  const activeStudent = useMemo(() => {
    if (!selectedStudentId || selectedStudentId === 'all') return null;
    return studentList.find((s) => String(s.id) === String(selectedStudentId)) || null;
  }, [selectedStudentId, studentList]);

  const filteredStudentList = useMemo(() => {
    if (!studentSearch.trim()) return studentList;
    const q = studentSearch.toLowerCase();
    return studentList.filter((s) => {
      const name = (s.name || s.fullName || '').toLowerCase();
      const grade = getStudentGradeLabel(s).toLowerCase();
      return name.includes(q) || grade.includes(q);
    });
  }, [studentList, studentSearch, getStudentGradeLabel]);

  const totals = useMemo(() => {
    const values = Object.values(studentMetrics);
    return {
      totalMistakes: values.reduce((s, m) => s + m.mistakeCount, 0),
      totalRemedials: values.reduce((s, m) => s + m.remedialCount, 0),
    };
  }, [studentMetrics]);

  const handleLaunchSlicer = useCallback((config) => {
    setSlicerConfig(config);
    setIsSlicerOpen(true);
  }, []);

  return {
    isDark,
    studentList,
    filteredStudentList,
    selectedStudentId,
    setSelectedStudentId: handleSelectStudentId,
    activeStudent,
    activeTab,
    setActiveTab,
    studentSearch,
    setStudentSearch,
    studentMetrics,
    totals,
    getStudentGradeLabel,
    isSlicerOpen,
    setIsSlicerOpen,
    slicerConfig,
    setSlicerConfig,
    handleLaunchSlicer,
  };
}
