import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useEvaluation } from '../context/EvaluationContext';
import { useQuestionBank } from '../context/QuestionBankContext';
import { useUser } from '../context/UserContext';
import { useHomework } from '../context/HomeworkContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useAuth } from '../context/AuthContext';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Edit3,
  Eye,
  LayoutGrid,
  Search,
  Sparkles,
  Table,
} from 'lucide-react';
import { EmptyState, PageHeader, PageShell, StatCard } from '../components/v2';

import PhysicalQuizReview from '../components/quiz/review/PhysicalQuizReview';
import CompositeHomeworkReview from '../components/quiz/composite/CompositeHomeworkReview';

import { toUUID } from '../services/supabaseService';

import { subjectThemes, detectSubject } from '../features/evaluation/constants/evaluationConstants';
import { resolveExactQuestionCount } from '../components/quiz/runner/MultiHomeworkRunner';
import SmartEvaluationModal from '../features/evaluation/components/SmartEvaluationModal';
import { getAiUsageMapForTest } from '../services/aiUsageLogService';

export default function EvaluationManager() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser } = useAuth();
  const { users } = useUser();
  const { homeworks } = useHomework();
  const { submissions: allSubmissions } = useEvaluation();
  const { questions: allBankQuestions } = useQuestionBank();
  const { data: curriculumData } = useCurriculum();
  const { bookTests, books } = useTrackedBooks();

  const [activeSubmission, setActiveSubmission] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [viewMode, setViewMode] = useState(() => {
    try {
      return localStorage.getItem('eval_view_mode') || 'table';
    } catch {
      return 'table';
    }
  }); // 'table' | 'cards'

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('eval_view_mode', mode);
    } catch {}
  };
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [studentFilter, setStudentFilter] = useState('all');

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  // Kitap takibi / "Tüm Kitap Görevi" tipindeki ödevleri gizle
  const isTrackedBookHw = (hw) => {
    if (!hw) return false;
    if (hw.isBookAssignment === true || hw.sourceType === 'trackedBook') return true;
    if (hw.bookId || hw.bookTestId) return true;
    const t = String(hw.title || '').toLowerCase();
    if (t.includes('(tüm kitap') || t.includes('(kendi eklediğim)')) return true;
    return false;
  };

  const isAdmin = currentUser?.role === 'admin';
  const teacherId = currentUser?.id;

  const combinedSubmissions = useMemo(() => {
    const activeHws = (homeworks || []).filter(hw => hw && hw.id && !isTrackedBookHw(hw));
    const map = new Map();

    activeHws.forEach(hw => {
      (hw.submissions || []).forEach(sub => {
        if (!sub || !sub.studentId) return;
        const subKey = String(sub.id || `hw_sub_${hw.id}_${sub.studentId}`);
        map.set(subKey, {
          ...sub,
          id: subKey,
          homeworkId: hw.id,
          hwId: hw.id,
          testId: hw.id,
          testTitle: hw.title,
          subject: hw.subject,
          totalQuestions: hw.totalQuestions || hw.questionCount || sub.totalQuestions,
          submittedAt: sub.completedAt || sub.submittedAt || hw.createdAt || new Date().toISOString()
        });
      });

      (allSubmissions || []).forEach(sub => {
        if (!sub || !sub.studentId) return;
        const targetId = String(sub.homeworkId || sub.hwId || sub.testId || sub.id || '');
        const normTargetId = targetId.replace(/^q_?|^hw_?|^test_?|^sub_?/, '');
        
        const matchesHw = String(hw.id) === targetId ||
          String(hw.id) === normTargetId ||
          String(hw.id) === String(sub.hwId) ||
          String(hw.id) === String(sub.homeworkId) ||
          (hw.submissions && hw.submissions.some(s => String(s.id) === String(sub.id)));

        if (matchesHw) {
          const subKey = String(sub.id || `hw_sub_${hw.id}_${sub.studentId}`);
          const existing = map.get(subKey);
          if (!existing || (sub.isEvaluatedByTeacher && !existing.isEvaluatedByTeacher) || new Date(sub.submittedAt || 0) > new Date(existing.submittedAt || 0)) {
            map.set(subKey, {
              ...sub,
              id: subKey,
              homeworkId: hw.id,
              hwId: hw.id,
              testId: hw.id,
              testTitle: hw.title,
              subject: hw.subject,
              totalQuestions: hw.totalQuestions || hw.questionCount || sub.totalQuestions,
              submittedAt: sub.completedAt || sub.submittedAt || hw.createdAt || new Date().toISOString()
            });
          }
        }
      });
    });

    // Also include all manual test submissions
    (allSubmissions || []).forEach(sub => {
      if (!sub || !sub.studentId) return;
      if (sub.isManual || sub.sourceType === 'manual_test') {
        const subKey = String(sub.id || `manual_sub_${sub.studentId}_${Date.now()}`);
        map.set(subKey, {
          ...sub,
          id: subKey,
          isManual: true,
          testTitle: sub.title || sub.testTitle || 'Manuel Test',
          bookTitle: sub.bookTitle || 'Kitap / Çalışma Kaynağı',
          subject: sub.subject || 'Genel',
          totalQuestions: sub.totalQuestions || ((sub.correctCount || 0) + (sub.wrongCount || 0) + (sub.emptyCount || 0)) || 20,
          submittedAt: sub.submittedAt || sub.completedAt || sub.createdAt || new Date().toISOString()
        });
      }
    });

    return Array.from(map.values());
  }, [allSubmissions, homeworks]);

  const enrichedSubmissions = useMemo(() => {
    return combinedSubmissions.map(sub => {
      let studentName = sub.studentName;
      const sId = String(sub.studentId || sub.userId || sub.user_id || '');
      if (!studentName || studentName === 'Öğrenci' || !studentName.trim()) {
        const matchedUser = (users || []).find(u => String(u.id) === sId || String(u.studentId) === sId);
        if (matchedUser && matchedUser.name) {
          studentName = matchedUser.name;
        } else if (sId) {
          studentName = `Öğrenci (#${sId.slice(-4)})`;
        } else {
          studentName = 'Öğrenci';
        }
      }

      let targetId = String(sub.homeworkId || sub.hwId || sub.testId || sub.questionId || sub.id || '');
      let normTargetId = targetId.replace(/^q_?|^hw_?|^test_?|^sub_?/, '');

      let matchedHw = (homeworks || []).find(h =>
        String(h.id) === targetId ||
        String(h.id) === normTargetId ||
        String(h.testId) === targetId ||
        (h.submissions && h.submissions.some(s => String(s.id) === String(sub.id)))
      );

      if (!matchedHw && (sub.testTitle || sub.title || sub.homeworkTitle)) {
        const subTitle = String(sub.testTitle || sub.title || sub.homeworkTitle).trim().toLowerCase();
        matchedHw = (homeworks || []).find(h => {
          const hTitle = String(h.title || h.name || '').trim().toLowerCase();
          return hTitle && (hTitle === subTitle || hTitle.includes(subTitle) || subTitle.includes(hTitle));
        });
      }

      let matchedBankQ = (sub.sourceType === 'bank' || sub.sourceType === 'question' || targetId.startsWith('q_'))
        ? (allBankQuestions || []).find(q =>
            String(q.id) === targetId ||
            String(q.id) === normTargetId ||
            String(q.questionId) === targetId
          )
        : null;

      if (!matchedBankQ && (sub.testTitle || sub.title)) {
        const subTitle = String(sub.testTitle || sub.title).trim().toLowerCase();
        matchedBankQ = (allBankQuestions || []).find(q => {
          const qTitle = String(q.title || q.name || q.questionText || '').trim().toLowerCase();
          return qTitle && (qTitle === subTitle || qTitle.includes(subTitle) || subTitle.includes(qTitle));
        });
      }

      let matchedBookTest = (bookTests || []).find(bt =>
        String(bt.id) === targetId ||
        String(bt.id) === normTargetId ||
        toUUID(bt.id) === targetId
      );

      let matchedCurTest = (curriculumData?.tests || []).find(t =>
        String(t.id) === targetId ||
        String(t.id) === normTargetId
      );

      let title = sub.testTitle || sub.homeworkTitle || sub.title;
      const isGeneric = !title || ['sınav', 'test', 'açık uçlu sınav kağıdı', 'değerlendirme dosyası', 'ödev', 'test sınavı'].includes(String(title).trim().toLowerCase());

      if (isGeneric) {
        if (matchedHw?.title) title = matchedHw.title;
        else if (matchedBankQ?.title || matchedBankQ?.questionText || matchedBankQ?.text) title = matchedBankQ.title || matchedBankQ.questionText || matchedBankQ.text;
        else if (matchedBookTest?.name || matchedBookTest?.title) title = matchedBookTest.name || matchedBookTest.title;
        else if (matchedCurTest?.title || matchedCurTest?.name) title = matchedCurTest.title || matchedCurTest.name;
        else title = 'Ödev / Sınav';
      }

      let subject = detectSubject(title, sub.subject || matchedHw?.subject || matchedBankQ?.subject || matchedCurTest?.subjectName);

      const ansList = Array.isArray(sub.answers) ? sub.answers : [];
      let totalQ = resolveExactQuestionCount(matchedHw || {}, matchedBankQ || {}, matchedBankQ || {}, [], matchedBankQ?.imageUrls || []);
      if (totalQ <= 1 && ansList.length > 1) totalQ = ansList.length;
      if (totalQ <= 1 && sub.totalQuestions) totalQ = sub.totalQuestions;

      let score = sub.score;
      if (score === undefined || score === null) {
        score = sub.scorePercentage;
      }
      if (score !== undefined && score !== null) {
        score = Number(score);
        if (score > 100) {
          const maxPossible = totalQ * 10;
          score = maxPossible > 0 ? Math.min(100, Math.round((score / maxPossible) * 100)) : 100;
        } else {
          score = Math.max(0, Math.min(100, Math.round(score)));
        }
      }

      const isManual = Boolean(sub.isManual || sub.sourceType === 'manual_test');
      const isManualPending = isManual && (sub.approvalStatus === 'pending' || sub.status === 'pending_approval' || (sub.isApproved === false && sub.approvalStatus !== 'rejected'));
      const isManualApproved = isManual && (sub.approvalStatus === 'approved' || sub.isApproved === true || sub.status === 'completed');
      const isManualRejected = isManual && (sub.approvalStatus === 'rejected' || sub.status === 'rejected');

      const isAlreadyEvaluated = Boolean(
        sub.isEvaluatedByTeacher === true ||
        sub.isEvaluated === true ||
        sub.isAutoEvaluated === true ||
        sub.sourceType === 'trackedBook' ||
        sub.status === 'completed' ||
        sub.approvalStatus === 'approved' ||
        sub.isApproved === true ||
        sub.status === 'evaluated' ||
        sub.status === 'graded' ||
        sub.evaluatedByTeacher === true ||
        Boolean(sub.teacherFeedback || sub.teacherNote) ||
        Boolean(sub.teacherScores && Object.keys(sub.teacherScores).length > 0) ||
        Boolean(sub.evaluatedAt && (sub.teacherFeedback || sub.teacherNote || sub.isEvaluated || sub.status === 'evaluated')) ||
        (Array.isArray(sub.answers) && sub.answers.length > 0 && sub.answers.some(a => a.evaluatedByTeacher === true))
      );

      // 1. Öğrencinin yazdığı açık uçlu yanıt metinleri
      let hasStudentWrittenText = false;
      if (sub.openEndedText && typeof sub.openEndedText === 'object') {
        hasStudentWrittenText = Object.values(sub.openEndedText).some(t => t && String(t).trim().length > 0 && String(t).trim() !== 'empty');
      }
      if (!hasStudentWrittenText && sub.sections && typeof sub.sections === 'object') {
        hasStudentWrittenText = Object.values(sub.sections).some(sec => 
          sec.openEndedText && Object.values(sec.openEndedText).some(t => t && String(t).trim().length > 0 && String(t).trim() !== 'empty')
        );
      }
      if (!hasStudentWrittenText && Array.isArray(sub.answers)) {
        hasStudentWrittenText = sub.answers.some(a => 
          (a.userAnswerText && String(a.userAnswerText).trim().length > 0 && String(a.userAnswerText).trim() !== 'empty') ||
          (a.textAns && String(a.textAns).trim().length > 0 && String(a.textAns).trim() !== 'empty')
        );
      }

      // 2. Çoktan seçmeli optik şık seçimleri (A, B, C, D, E veya 0, 1, 2, 3...)
      const hasOptionAnswers = Array.isArray(sub.answers) && sub.answers.some(a => {
        const u = a.userAnswer;
        return (typeof u === 'number' && u >= 0 && u <= 5) ||
               (typeof u === 'string' && /^[A-Ea-e]$/.test(String(u).trim()));
      });

      const titleLower = String(title).toLowerCase();

      // 3. Çoktan seçmeli test sinyalleri:
      // - Başlıkta veya yapıda 'çok', 'çoktan seçmeli', 'pdfç'
      // - VEYA öğrenci şık işaretlemiş ve hiç yazılı metin girmemiş (otomatik değerlendirilen sınavlar)
      const isExplicitMC = Boolean(
        /\bçok\b|\bcok\b|çoktan|coktan|\bpdfç\b|\bpdfc\b/i.test(titleLower) ||
        sub.type === 'multiple_choice' ||
        sub.type === 'coktan_secmeli' ||
        sub.questionType === 'multiple_choice' ||
        sub.questionType === 'coktan_secmeli' ||
        sub.contentType === 'multiple_choice' ||
        sub.contentType === 'coktan_secmeli' ||
        matchedHw?.type === 'multiple_choice' ||
        matchedHw?.contentType === 'multiple_choice' ||
        matchedCurTest?.type === 'multiple_choice' ||
        (hasOptionAnswers && !hasStudentWrittenText)
      );

      // 4. Açık uçlu soru bayrakları (ancak çoktan seçmeli değilse geçerli)
      const hasOEQuestionFlag = !isExplicitMC && Boolean(
        sub.isOpenEnded === true ||
        sub.is_open_ended === true ||
        ['acik_uclu', 'yazili', 'gorsel_klasik', 'open_ended'].includes(sub.type || sub.questionType || sub.contentType) ||
        (matchedHw && (matchedHw.isOpenEnded || ['acik_uclu', 'yazili', 'gorsel_klasik', 'open_ended'].includes(matchedHw.type || matchedHw.contentType))) ||
        (Array.isArray(sub.answers) && sub.answers.some(a => 
          a.isOpenEnded === true || a.is_open_ended === true || ['acik_uclu', 'yazili', 'gorsel_klasik', 'open_ended'].includes(a.questionType || a.type)
        )) ||
        (sub.sections && typeof sub.sections === 'object' && Object.values(sub.sections).some(sec => 
          sec.type === 'open_ended' || sec.isOpenEnded === true || sec.is_open_ended === true
        ))
      );

      // 5. Kesin açık uçlu / yazılı anahtar kelimeleri (görsel soru seti hariç tutuldu)
      const hasOEKeywords = !isExplicitMC && (
        titleLower.includes('açık uçlu') ||
        titleLower.includes('acik uclu') ||
        titleLower.includes('klasik sınav') ||
        titleLower.includes('yazılı sınav') ||
        titleLower.includes('klasik yazılı') ||
        titleLower.includes('yazılı kağıdı') ||
        titleLower.includes('pdfaç') ||
        /\baç\b|\bac\b/.test(titleLower) ||
        (/\byazılı\b|\byazili\b/.test(titleLower) && !/\bçok\b|\bcok\b/i.test(titleLower))
      );

      // 6. Sınav Değerlendirmeleri YALNIZCA öğretmen notlandırması bekleyen açık uçlu / yazılı sınavlar içindir
      // Çoktan seçmeli şık işaretlenmiş ve metin yazılmamış testler, kitap testleri ve otomatik değerlendirilenler ASLA hedef olamaz!
      const isEvaluationTarget = !isExplicitMC &&
        sub.sourceType !== 'trackedBook' &&
        !sub.isAutoEvaluated &&
        (hasStudentWrittenText || (hasOEQuestionFlag && !hasOptionAnswers) || (hasOEKeywords && !hasOptionAnswers));

      const isPending = isManual
        ? isManualPending
        : (!isAlreadyEvaluated && isEvaluationTarget);

      // Multi-section composite homework determination
      const rawSections = (matchedHw && Array.isArray(matchedHw.sections) && matchedHw.sections.length > 0)
        ? matchedHw.sections
        : (matchedHw && Array.isArray(matchedHw.tests) && matchedHw.tests.length > 0)
          ? matchedHw.tests
          : (matchedHw && Array.isArray(matchedHw.questionIds) && matchedHw.questionIds.length > 0)
            ? matchedHw.questionIds
            : (sub.sections && Array.isArray(sub.sections) && sub.sections.length > 0)
              ? sub.sections
              : (sub.sections && typeof sub.sections === 'object' && Object.keys(sub.sections).length > 0)
                ? Object.values(sub.sections)
                : (matchedBankQ && Array.isArray(matchedBankQ.sections) && matchedBankQ.sections.length > 0)
                  ? matchedBankQ.sections
                  : (matchedBankQ && Array.isArray(matchedBankQ.tests) && matchedBankQ.tests.length > 0)
                    ? matchedBankQ.tests
                    : (matchedBankQ && Array.isArray(matchedBankQ.questionIds) && matchedBankQ.questionIds.length > 0)
                      ? matchedBankQ.questionIds
                      : (matchedBankQ && Array.isArray(matchedBankQ.items) && matchedBankQ.items.length > 0)
                        ? matchedBankQ.items
                        : (sub.test?.sections || sub.homework?.sections || []);

      const hasMultipleAnswerSections = Boolean(
        Array.isArray(sub.answers) &&
        new Set(sub.answers.map(a => a.sectionId || a.sectionIndex).filter(x => x !== undefined && x !== null && x !== '')).size > 1
      );

      const isMultiSection = Boolean(
        sub.isComposite === true ||
        sub.isMulti === true ||
        (matchedHw && (matchedHw.isComposite || matchedHw.isMulti)) ||
        (matchedBankQ && (matchedBankQ.isComposite || matchedBankQ.isMulti)) ||
        (Array.isArray(rawSections) && rawSections.length > 1) ||
        hasMultipleAnswerSections
      );

      const resolvedTest = {
        ...(matchedHw || matchedCurTest || matchedBookTest || matchedBankQ || sub.test || sub.homework || {}),
        id: targetId || sub.testId || sub.hwId || sub.id,
        title: title || matchedHw?.title || sub.testTitle || sub.title,
        sections: Array.isArray(rawSections) ? rawSections : Object.values(rawSections || {}),
        ...sub,
        ...(Array.isArray(rawSections) && rawSections.length > 0 ? { sections: rawSections } : {})
      };

      return {
        ...sub,
        studentName,
        testTitle: title,
        subject,
        totalQuestions: totalQ,
        score,
        isManual,
        isManualPending,
        isManualApproved,
        isManualRejected,
        isEvaluationTarget,
        isPending,
        isMultiSection,
        resolvedTest
      };
    });
  }, [combinedSubmissions, users, homeworks, allBankQuestions, bookTests, curriculumData]);

  useEffect(() => {
    const subIdParam = searchParams.get('submissionId') || searchParams.get('id');
    if (subIdParam && enrichedSubmissions && enrichedSubmissions.length > 0 && !activeSubmission) {
      const found = enrichedSubmissions.find(s => String(s.id) === String(subIdParam) || String(s.submissionId) === String(subIdParam));
      if (found) setActiveSubmission(found);
    }
  }, [searchParams, enrichedSubmissions, activeSubmission]);

  const scopedSubmissions = useMemo(() => {
    return enrichedSubmissions.filter(sub => {
      if (sub.status === 'draft' || sub.status === 'in_progress') return false;
      if (sub.isManual) return false; // Manuel testler Onay Merkezi sayfasında yönetilir

      // 🛡️ Sınav Değerlendirmeleri YALNIZCA öğretmen puanlaması gerektiren açık uçlu / yazılı sınavlar içindir.
      // Çoktan seçmeli sınavlar sistem tarafından otomatik değerlendirildiği için buraya ASLA gelmemelidir!
      if (!sub.isEvaluationTarget) return false;

      if (!isAdmin) {
        if (!teacherId) return false;
        if (sub.id && String(sub.id).startsWith('sub_sample')) return false;

        const targetId = String(sub.homeworkId || sub.hwId || sub.testId || '');
        const normTargetId = targetId.replace(/^q_?|^hw_?|^test_?|^sub_?/, '');

        const hwMatch = (homeworks || []).find(h =>
          String(h.id) === targetId ||
          String(h.id) === normTargetId ||
          String(h.testId) === targetId ||
          (h.submissions && h.submissions.some(s => String(s.id) === String(sub.id)))
        );

        const hwIsMine = hwMatch && (
          String(hwMatch.createdBy) === String(teacherId) ||
          String(hwMatch.teacherId) === String(teacherId) ||
          String(hwMatch.assignedBy) === String(teacherId)
        );

        const subIsMine =
          String(sub.createdBy) === String(teacherId) ||
          String(sub.teacherId) === String(teacherId) ||
          String(sub.assignedBy) === String(teacherId);

        if (!hwIsMine && !subIsMine) return false;
      }
      return true;
    }).sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
  }, [enrichedSubmissions, homeworks, isAdmin, teacherId]);

  const pendingExamList = useMemo(() => scopedSubmissions.filter(s => s.isPending), [scopedSubmissions]);
  const completedList = useMemo(() => scopedSubmissions.filter(s => !s.isPending), [scopedSubmissions]);

  // Manuel test onay sayısı bildirimi için (Onay Merkezi bağlantısı)
  const manualPendingCount = useMemo(() => {
    return enrichedSubmissions.filter(s => s.isManual && s.isManualPending).length;
  }, [enrichedSubmissions]);

  const avgEvaluatedScore = useMemo(() => {
    const scored = completedList.filter(s => s.score !== null && s.score !== undefined);
    if (scored.length === 0) return 0;
    return Math.round(scored.reduce((acc, s) => acc + s.score, 0) / scored.length);
  }, [completedList]);

  const activeDisplayList = useMemo(() => {
    let list = [];
    if (activeTab === 'pending') list = pendingExamList;
    else if (activeTab === 'completed') list = completedList;
    else list = scopedSubmissions;

    return list.filter(sub => {
      const sName = String(sub.studentName || '').toLowerCase();
      const tTitle = String(sub.testTitle || sub.title || '').toLowerCase();
      const bTitle = String(sub.bookTitle || '').toLowerCase();
      const query = search.toLowerCase().trim();
      const matchesSearch = !query || sName.includes(query) || tTitle.includes(query) || bTitle.includes(query);

      const matchesSubject = subjectFilter === 'all' || (sub.subject && sub.subject === subjectFilter) || tTitle.includes(subjectFilter.toLowerCase());
      const matchesStudent = studentFilter === 'all' || String(sub.studentId) === String(studentFilter);

      return matchesSearch && matchesSubject && matchesStudent;
    });
  }, [activeTab, pendingExamList, completedList, scopedSubmissions, search, subjectFilter, studentFilter]);

  const allSubjects = ['Matematik', 'Fen Bilimleri', 'Türkçe', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü', 'Genel Deneme', 'Genel Testler'];
  const studentUsers = useMemo(() => (users || []).filter(u => u.role === 'student'), [users]);

  const isPhysicalSubmission = useCallback((sub) => {
    if (!sub) return false;
    const isExplicitOE = Boolean(
      (sub.openEndedText && typeof sub.openEndedText === 'object' && Object.values(sub.openEndedText).some(v => typeof v === 'string' && v.trim().length > 1 && !/^[A-Ea-e]$/.test(v.trim()))) ||
      (sub.answers && Array.isArray(sub.answers) && sub.answers.some(a => a?.userAnswerText && typeof a.userAnswerText === 'string' && a.userAnswerText.trim().length > 1 && !/^[A-Ea-e]$/.test(a.userAnswerText.trim()) && (a?.userAnswer === null || a?.userAnswer === undefined)))
    );
    if (isExplicitOE) return false;

    return Boolean(
      sub.sourceType === 'trackedBook' ||
      sub.sourceType === 'bookTest' ||
      sub.sourceType === 'book' ||
      sub.sourceType === 'study_room_optical' ||
      sub.sourceType === 'manual_test' ||
      sub.typeKey === 'book' ||
      sub.type === 'book' ||
      sub.source === 'book' ||
      sub.source === 'physical' ||
      sub.isManual === true ||
      sub.isPhysical === true ||
      sub.is_physical === true ||
      sub.questionType === 'optik_form' ||
      sub.type === 'optik_form' ||
      Boolean(sub.pdfUrl || sub.pdf_url || sub.link || sub.url) ||
      Boolean(sub.bookTitle) ||
      String(sub.testId || '').startsWith('bt_') ||
      String(sub.testId || '').startsWith('tbt_') ||
      String(sub.id || '').startsWith('bt_') ||
      String(sub.id || '').startsWith('sub_bt_') ||
      (sub.bookId && String(sub.bookId).trim() !== '') ||
      (sub.book_id && String(sub.book_id).trim() !== '') ||
      (sub.bookTestId && String(sub.bookTestId).trim() !== '') ||
      (sub.answers && Array.isArray(sub.answers) && sub.answers.some(a => 
        a?.type === 'metadata' && (a?.sourceType === 'trackedBook' || a?.bookTestId || a?.bookTitle || (a?.compositeKey && String(a.compositeKey).includes('___')))
      )) ||
      (bookTests && Array.isArray(bookTests) && bookTests.some(bt => 
        String(bt.id) === String(sub.testId) || 
        String(bt.id) === String(sub.id) || 
        (toUUID(bt.id) && (toUUID(bt.id) === toUUID(sub.testId) || toUUID(bt.id) === toUUID(sub.id)))
      )) ||
      (books && Array.isArray(books) && books.some(b => 
        String(b.id) === String(sub.bookId) || 
        (toUUID(b.id) && toUUID(b.id) === toUUID(sub.bookId)) ||
        (b.subjects && b.subjects.some(s => 
          (s.tests && s.tests.some(t => String(t.id) === String(sub.testId) || String(t.id) === String(sub.id))) ||
          (s.topics && s.topics.some(tp => tp.tests && tp.tests.some(t => String(t.id) === String(sub.testId) || String(t.id) === String(sub.id))))
        ))
      ))
    );
  }, [bookTests, books]);

  const resolvedActiveTest = useMemo(() => {
    if (!activeSubmission) return null;
    if (activeSubmission.resolvedTest) return activeSubmission.resolvedTest;
    const targetTestId = activeSubmission.testId || activeSubmission.bookTestId || activeSubmission.id;
    let found = (bookTests || []).find(bt => String(bt.id) === String(targetTestId) || (toUUID(bt.id) && toUUID(bt.id) === toUUID(targetTestId)));
    if (!found && books && Array.isArray(books)) {
      for (const b of books) {
        if (b.subjects && Array.isArray(b.subjects)) {
          for (const s of b.subjects) {
            if (s.tests && Array.isArray(s.tests)) {
              const ft = s.tests.find(t => String(t.id) === String(targetTestId) || (toUUID(t.id) && toUUID(t.id) === toUUID(targetTestId)));
              if (ft) {
                found = { ...ft, bookId: b.id, bookTitle: b.title, pdfUrl: ft.pdfUrl || ft.pdf_url || b.pdfUrl || b.pdf_url || '' };
                break;
              }
            }
          }
        }
      }
    }
    return found || activeSubmission;
  }, [activeSubmission, bookTests, books]);

  return (
    <PageShell maxWidth="max-w-7xl">
      {activeSubmission && (
        isPhysicalSubmission(activeSubmission) ? (
          <div className="fixed inset-0 z-[99999] bg-slate-50 dark:bg-slate-950 overflow-hidden">
            <PhysicalQuizReview
              submission={activeSubmission}
              test={resolvedActiveTest}
              questions={allBankQuestions}
              onClose={() => setActiveSubmission(null)}
            />
          </div>
        ) : activeSubmission.isMultiSection ? (
          <div className="fixed inset-0 z-[99999] bg-slate-50 dark:bg-slate-950 overflow-hidden">
            <CompositeHomeworkReview
              submission={activeSubmission}
              test={activeSubmission.resolvedTest || activeSubmission}
              questions={allBankQuestions}
              isTeacher={true}
              onClose={() => setActiveSubmission(null)}
            />
          </div>
        ) : (
          <SmartEvaluationModal
            submission={activeSubmission}
            allBankQuestions={allBankQuestions}
            homeworks={homeworks}
            curriculumData={curriculumData}
            bookTests={bookTests}
            books={books}
            onClose={() => setActiveSubmission(null)}
            onSaveSuccess={() => setActiveSubmission(null)}
          />
        )
      )}

      {/* Pending Manual Tests Notification Banner */}
      {manualPendingCount > 0 && (
        <div
          onClick={() => navigate('/approvals')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/approvals')}
          className="rounded-2xl border border-violet-300/60 dark:border-violet-700/60 bg-gradient-to-r from-violet-500/10 via-purple-500/10 to-fuchsia-500/10 p-4 flex flex-wrap items-center justify-between gap-3 mb-4 cursor-pointer hover:border-violet-400 transition-colors"
        >
          <div className="flex items-center gap-3">
            <span className="text-2xl">⏳</span>
            <div>
              <div className="text-sm font-black text-violet-700 dark:text-violet-300">
                Öğrencilere ait {manualPendingCount} adet manuel test sonucu onay bekliyor!
              </div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                Manuel test onaylarını Onay Merkezi sayfasından hızlıca gerçekleştirebilirsiniz.
              </p>
            </div>
          </div>
          <span className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-black shadow-sm">
            Onay Merkezi&apos;ne Git →
          </span>
        </div>
      )}

      <PageHeader
        title="Sınav Değerlendirmeleri"
        subtitle="Yazılı sınav kağıtlarını ve öğrenci cevaplarını inceleyip puanlayın"
        icon="📋"
        iconGradient="from-indigo-500 via-violet-500 to-sky-500"
        backTo={isAdmin ? '/admin' : '/teacher'}
        backLabel={isAdmin ? 'Yönetim Paneli' : 'Öğretmen Paneli'}
      />

      {/* 4 KPI StatCards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <StatCard
          label="Not Bekleyen Yazılı"
          value={pendingExamList.length}
          icon="✍️"
          tone="amber"
        />
        <StatCard
          label="Değerlendirilen"
          value={completedList.length}
          icon="✅"
          tone="emerald"
        />
        <StatCard
          label="Ortalama Puan"
          value={`%${avgEvaluatedScore}`}
          icon="🏆"
          tone="indigo"
        />
        <StatCard
          label="Toplam Sınav"
          value={scopedSubmissions.length}
          icon="📊"
          tone="sky"
        />
      </div>

      {/* Controls & Filter Toolbar */}
      <div className="rounded-2xl border border-slate-200/80 dark:border-slate-700/80 bg-white dark:bg-slate-900/90 p-3.5 sm:p-4 shadow-sm mb-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('pending')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'pending'
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Edit3 size={14} /> Yazılı Not Bekleyenler ({pendingExamList.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('completed')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'completed'
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <CheckCircle2 size={14} /> Değerlendirilenler ({completedList.length})
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <ClipboardList size={14} /> Tüm Sınavlar ({scopedSubmissions.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 flex-1 sm:flex-initial justify-end">
            <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => handleViewModeChange('table')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                <Table size={13} /> Tablo
              </button>
              <button
                type="button"
                onClick={() => handleViewModeChange('cards')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-500'
                }`}
              >
                <LayoutGrid size={13} /> Kartlar
              </button>
            </div>

            <div className="relative min-w-[180px] flex-1 sm:flex-initial">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Öğrenci, kitap veya sınav ara..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
              />
            </div>

            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <option value="all">Tüm Dersler</option>
              {allSubjects.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <option value="all">Tüm Öğrenciler</option>
              {studentUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {activeDisplayList.length === 0 ? (
        <EmptyState
          icon="✨"
          title={
            activeTab === 'pending'
              ? 'Not Bekleyen Yazılı Sınav Bulunmuyor'
              : 'Kayıtlı Sınav / Test Bulunamadı'
          }
          description={
            activeTab === 'pending'
              ? 'Tüm öğrenci yazılı yanıtları başarıyla değerlendirilmiş durumda.'
              : 'Arama kriterlerinize uygun kayıt bulunamadı.'
          }
        />
      ) : viewMode === 'table' ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm min-w-[780px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">Öğrenci</th>
                  <th className="py-3 px-4">Sınav / Test Başlığı</th>
                  <th className="py-3 px-3">Ders</th>
                  <th className="py-3 px-3 text-center">Soru</th>
                  <th className="py-3 px-3">Tarih</th>
                  <th className="py-3 px-3">Durum</th>
                  <th className="py-3 px-3 text-center">Not</th>
                  <th className="py-3 px-4 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeDisplayList.map((sub) => {
                  const isPending = sub.isPending;
                  const scoreVal =
                    sub.score !== undefined && sub.score !== null ? sub.score : null;
                  const dateStr = sub.submittedAt
                    ? new Date(sub.submittedAt).toLocaleDateString('tr-TR', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : 'Tamamlandı';
                  const totalQ = sub.totalQuestions || 1;
                  const subConf = subjectThemes[sub.subject] || subjectThemes['Genel Testler'];
                  const aiCount = Object.keys(
                    getAiUsageMapForTest(sub.testId || sub.id, sub.studentId || sub.userId)
                  ).length;

                  return (
                    <tr
                      key={sub.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors ${
                        isPending ? 'bg-amber-500/[0.03]' : ''
                      }`}
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-xs font-black flex items-center justify-center shrink-0">
                            {sub.studentName?.charAt(0) || 'Ö'}
                          </span>
                          <span className="font-extrabold text-slate-800 dark:text-slate-100">
                            {sub.studentName || 'Öğrenci'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4 max-w-[260px]">
                        <div className="font-extrabold text-slate-800 dark:text-slate-100 truncate">
                          {sub.testTitle || 'Ödev / Sınav'}
                        </div>
                        {sub.bookTitle && (
                          <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 truncate mt-0.5">
                            <BookOpen size={10} className="text-indigo-500 shrink-0" />
                            <span className="truncate">{sub.bookTitle}</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          style={{
                            background: subConf.bg,
                            color: subConf.color,
                            border: `1px solid ${subConf.border}`,
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-extrabold"
                        >
                          <span>{subConf.icon}</span>
                          <span>{sub.subject}</span>
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
                            {totalQ} Soru
                          </span>
                          {aiCount > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-600 dark:text-violet-400 text-[10px] font-black">
                              ✨ {aiCount} AI
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap text-xs font-semibold text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock3 size={11} /> {dateStr}
                        </span>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        {isPending ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 text-[11px] font-black">
                            ✍️ Not Bekliyor
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-black">
                            ✓ Değerlendirildi
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {scoreVal !== null ? (
                          <span
                            className={`font-black text-sm ${
                              scoreVal >= 70
                                ? 'text-emerald-500'
                                : scoreVal >= 50
                                ? 'text-amber-500'
                                : 'text-rose-500'
                            }`}
                          >
                            %{scoreVal}
                          </span>
                        ) : (
                          <span className="text-slate-400 font-bold">-</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setActiveSubmission(sub)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-white text-xs font-black shadow-sm cursor-pointer ${
                            isPending
                              ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                              : 'bg-gradient-to-r from-indigo-600 to-violet-600'
                          }`}
                        >
                          {isPending ? <Edit3 size={12} /> : <Eye size={12} />}
                          <span>{isPending ? 'Değerlendir' : 'İncele & Not'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {activeDisplayList.map((sub) => {
            const isManual = sub.isManual;
            const isPending = sub.isPending;
            const scoreVal =
              sub.score !== undefined && sub.score !== null ? sub.score : null;
            const dateStr = sub.submittedAt
              ? new Date(sub.submittedAt).toLocaleDateString('tr-TR', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : 'Tamamlandı';
            const totalQ = sub.totalQuestions || 1;
            const subConf = subjectThemes[sub.subject] || subjectThemes['Genel Testler'];
            const aiQuestionCount = Object.keys(
              getAiUsageMapForTest(sub.testId || sub.id, sub.studentId || sub.userId)
            ).length;

            return (
              <div
                key={sub.id}
                className={`relative overflow-hidden rounded-2xl border bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-sm flex flex-col justify-between gap-3 ${
                  isPending
                    ? isManual
                      ? 'border-violet-400/70'
                      : 'border-amber-400/70'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {isPending && (
                  <div
                    className={`absolute top-0 inset-x-0 h-1 bg-gradient-to-r ${
                      isManual ? 'from-violet-500 to-fuchsia-500' : 'from-amber-400 to-orange-500'
                    }`}
                  />
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 text-white text-sm font-black flex items-center justify-center shrink-0">
                        {sub.studentName?.charAt(0) || 'Ö'}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-black text-slate-800 dark:text-slate-100 truncate">
                          {sub.studentName || 'Öğrenci'}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400">
                          <Clock3 size={11} /> <span>{dateStr}</span>
                        </div>
                      </div>
                    </div>

                    {isPending ? (
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30 text-[11px] font-black">
                        ✍️ Not Bekliyor
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 text-[11px] font-black">
                        ✓ Tamamlandı
                      </span>
                    )}
                  </div>

                  <div>
                    <h4 className="font-black text-sm text-slate-900 dark:text-slate-50 leading-snug line-clamp-2">
                      {sub.testTitle || 'Ödev / Sınav'}
                    </h4>
                    {sub.bookTitle && (
                      <div className="flex items-center gap-1 text-xs font-bold text-slate-400 mt-1">
                        <BookOpen size={12} className="text-indigo-500 shrink-0" />
                        <span className="truncate">{sub.bookTitle}</span>
                        {sub.unitTopic && <span className="truncate">• 📌 {sub.unitTopic}</span>}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[11px] font-bold">
                      📝 {totalQ} Soru
                    </span>
                    <span
                      style={{
                        background: subConf.bg,
                        color: subConf.color,
                        border: `1px solid ${subConf.border}`,
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-extrabold"
                    >
                      {subConf.icon} {sub.subject}
                    </span>
                    {aiQuestionCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-300 border border-violet-500/30 text-[11px] font-extrabold">
                        <Sparkles size={11} /> {aiQuestionCount} AI
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    {scoreVal !== null && (
                      <span
                        className={`text-base font-black ${
                          scoreVal >= 70
                            ? 'text-emerald-500'
                            : scoreVal >= 50
                            ? 'text-amber-500'
                            : 'text-rose-500'
                        }`}
                      >
                        %{scoreVal}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveSubmission(sub)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-white text-xs font-black shadow-sm cursor-pointer ${
                      isPending
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                        : 'bg-gradient-to-r from-indigo-600 to-violet-600'
                    }`}
                  >
                    {isPending ? <Edit3 size={14} /> : <Eye size={14} />}
                    <span>{isPending ? 'Değerlendir & Not Ver' : 'Sınavı İncele'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </PageShell>
  );
}
