import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  Calendar,
  Clock,
  Layers,
  Hash,
  Sparkles,
  BookOpen,
  Plus,
  Minus,
  Check,
  Zap,
  Repeat,
  ArrowRight,
  ArrowLeft,
  Bookmark,
  Target,
  FileText,
  Compass,
  Flame,
  Trash2
} from 'lucide-react';
import { useTrackedBooks } from '../../context/TrackedBookContext';
import { useReading } from '../../context/ReadingContext';
import { useAuth } from '../../context/AuthContext';
import { useUser } from '../../context/UserContext';
import { useCurriculum } from '../../context/CurriculumContext';
import { isStandardOrMixedBook } from '../../utils/testResolver';
import { DERSLIG_5_SUBJECTS } from '../../data/derslig5Curriculum';
import { buildGrade6SubjectsFromDb } from '../../data/derslig6Curriculum';
import { canonicalSubjectKey } from '../../utils/dersligPoolHelpers';
import './AddTaskModal.css';

export const TASK_TYPES = [
  {
    id: 'rutin',
    label: 'Günlük Rutin',
    desc: 'Alışkanlık, tekrar ve rutin planla',
    icon: '🔥',
    color: '#f43f5e',
    bg: 'rgba(244, 63, 94, 0.12)',
    border: '#fb7185',
    glow: 'rgba(244, 63, 94, 0.35)'
  },
  {
    id: 'soru',
    label: 'Soru Çözme',
    desc: 'Test ve soru pratiği yap',
    icon: '✏️',
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: '#34d399',
    glow: 'rgba(16, 185, 129, 0.35)'
  },
  {
    id: 'konu',
    label: 'Konu Çalışması',
    desc: 'Ders notları oku ve video izle',
    icon: '📖',
    color: '#6366f1',
    bg: 'rgba(99, 102, 241, 0.12)',
    border: '#818cf8',
    glow: 'rgba(99, 102, 241, 0.35)'
  },
  {
    id: 'kitap',
    label: 'Kitap Takibi',
    desc: 'Soru bankası testlerini bitir',
    icon: '📚',
    color: '#06b6d4',
    bg: 'rgba(6, 182, 212, 0.12)',
    border: '#22d3ee',
    glow: 'rgba(6, 182, 212, 0.35)'
  },
  {
    id: 'okuma',
    label: 'Kitap Okuma',
    desc: 'Roman, hikaye ve serbest okuma',
    icon: '📖',
    color: '#ec4899',
    bg: 'rgba(236, 72, 153, 0.12)',
    border: '#f472b6',
    glow: 'rgba(236, 72, 153, 0.35)'
  },
  {
    id: 'deneme',
    label: 'Deneme Sınavı',
    desc: 'Süre ve net odaklı deneme',
    icon: '🎯',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: '#fbbf24',
    glow: 'rgba(245, 158, 11, 0.35)'
  },
  {
    id: 'tekrar',
    label: 'Tekrar & Pekiştirme',
    desc: 'Geçmiş konuları tazele',
    icon: '🔄',
    color: '#8b5cf6',
    bg: 'rgba(139, 92, 246, 0.12)',
    border: '#a78bfa',
    glow: 'rgba(139, 92, 246, 0.35)'
  },
  {
    id: 'diger',
    label: 'Özel Hedef',
    desc: 'Kişisel çalışma veya proje',
    icon: '✨',
    color: '#a855f7',
    bg: 'rgba(168, 85, 247, 0.12)',
    border: '#c084fc',
    glow: 'rgba(168, 85, 247, 0.35)'
  },
];

export const DAYS = [
  { key: 'Pzt', short: 'Pzt', long: 'Pazartesi' },
  { key: 'Sal', short: 'Sal', long: 'Salı' },
  { key: 'Çrş', short: 'Çrş', long: 'Çarşamba' },
  { key: 'Prş', short: 'Prş', long: 'Perşembe' },
  { key: 'Cum', short: 'Cum', long: 'Cuma' },
  { key: 'Cts', short: 'Cts', long: 'Cumartesi' },
  { key: 'Paz', short: 'Paz', long: 'Pazar' },
];

const POPULAR_SUBJECTS = [
  { name: 'Matematik', icon: '📐', color: '#3b82f6' },
  { name: 'Türkçe', icon: '📖', color: '#f43f5e' },
  { name: 'Fen Bilimleri', icon: '🧪', color: '#10b981' },
  { name: 'Sosyal Bilgiler', icon: '🌍', color: '#f59e0b' },
  { name: 'İngilizce', icon: '💬', color: '#8b5cf6' },
  { name: 'Din Kültürü', icon: '✨', color: '#06b6d4' }
];

const DEFAULT_SUBJECTS = [
  'Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler',
  'İnkılap Tarihi', 'İngilizce', 'Din Kültürü', 'Fizik', 'Kimya',
  'Biyoloji', 'Tarih', 'Coğrafya', 'Geometri', 'Felsefe'
];

// 1-Click Smart Presets
const SMART_PRESETS = [
  {
    id: 'mat_soru',
    label: '🚀 30 dk Matematik Soru',
    taskType: 'soru',
    subject: 'Matematik',
    hours: '30 dk',
    questionCount: '20'
  },
  {
    id: 'kitap_oku',
    label: '📖 20 Sayfa Kitap Okuma',
    taskType: 'okuma',
    subject: 'Kitap Okuma',
    hours: '30 dk',
    pageCount: '20 Sayfa'
  },
  {
    id: 'fen_tekrar',
    label: '🧪 40 dk Fen Tekrarı',
    taskType: 'tekrar',
    subject: 'Fen Bilimleri',
    hours: '40 dk',
    questionCount: '15'
  },
  {
    id: 'genel_deneme',
    label: '🎯 Genel Deneme Sınavı',
    taskType: 'deneme',
    subject: 'Deneme Sınavı',
    hours: '135 dk',
    questionCount: '90'
  },
  {
    id: 'turkce_paragraf',
    label: '📚 20 Paragraf Sorusu',
    taskType: 'soru',
    subject: 'Türkçe',
    hours: '25 dk',
    questionCount: '20'
  },
  {
    id: 'ingilizce_kelime',
    label: '💬 20 dk İngilizce Tekrar',
    taskType: 'tekrar',
    subject: 'İngilizce',
    hours: '20 dk'
  }
];

const QUICK_DURATION_CHIPS = ['20 dk', '30 dk', '45 dk', '1 saat', '1.5 saat', '2 saat'];
const QUICK_QUESTION_CHIPS = ['10', '15', '20', '30', '40', '50'];
const QUICK_PAGE_CHIPS = ['10 Sayfa', '15 Sayfa', '20 Sayfa', '30 Sayfa', '50 Sayfa'];

export const ROUTINE_DAYS = ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'];

const ROUTINE_CATEGORIES = ['Genel', 'Paragraf', 'Matematik', 'Okuma', 'Tekrar', 'Deneme'];

const ROUTINE_DAY_PRESETS = [
  { label: 'Her gün', days: ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'] },
  { label: 'Hafta içi', days: ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum'] },
  { label: 'Hafta sonu', days: ['Cts', 'Paz'] },
  { label: 'Pzt-Çrş-Cum', days: ['Pzt', 'Çrş', 'Cum'] }
];

const summarizeRoutineDays = (days = []) => {
  const list = Array.isArray(days) && days.length > 0 ? days : ROUTINE_DAYS;
  if (list.length === 7) return 'Her gün';
  if (list.length === 5 && ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum'].every((d) => list.includes(d))) return 'Hafta içi';
  if (list.length === 2 && ['Cts', 'Paz'].every((d) => list.includes(d))) return 'Hafta sonu';
  return list.join(', ');
};

const getLocalYMD = (dateObj = new Date()) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const STEPS = [
  { num: 1, label: 'Tür & Gün', short: 'Tür' },
  { num: 2, label: 'Ders & Kaynak', short: 'Kaynak' },
  { num: 3, label: 'Hedef & Süre', short: 'Hedef' }
];

const REPEAT_MODES = [
  { id: 'weekly', label: 'Her hafta', desc: 'Bu gün, her hafta' },
  { id: 'daily', label: 'Her gün', desc: 'Haftanın 7 günü' },
  { id: 'none', label: 'Tek sefer', desc: 'Sadece bu hafta' }
];

export const getTodayKey = () => {
  const dayIdx = new Date().getDay(); // 0 is Sun, 1 is Mon...
  return dayIdx === 0 ? 'Paz' : DAYS[dayIdx - 1].key;
};

export const uid = () => `id_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

function resolveStudentGradeInfo(student, curGrades = []) {
  const gradesList = Array.isArray(curGrades) ? curGrades : [];
  if (!student) {
    const g5 = gradesList.find((g) => /(?:^|\D)5(?:\D|$)/.test(String(g?.name || g?.grade || '')));
    return { gradeObj: g5 || null, gradeNum: 5, gradeLabel: g5?.name || '5. Sınıf' };
  }
  const byId = gradesList.find(
    (g) => String(g.id) === String(student.gradeId || student.classId || '')
  );
  const rawText = `${student.grade || ''} ${student.className || ''} ${byId?.name || ''}`.trim();
  const numMatch = rawText.match(/\b(1[0-2]|[1-9])\b/);
  const byNumGrade = !byId && numMatch
    ? gradesList.find((g) => new RegExp(`(?:^|\\D)${numMatch[1]}(?:\\D|$)`).test(String(g?.name || g?.grade || '')))
    : null;
  const gradeObj = byId || byNumGrade || null;
  const gradeNum = numMatch ? Number(numMatch[1]) : 5;
  const gradeLabel = gradeObj?.name || `${gradeNum}. Sınıf`;
  return { gradeObj, gradeNum, gradeLabel };
}

function buildGradeCurriculumTree(gradeInfo, curData = {}, topicPool = []) {
  const subjectMap = new Map();

  const ensureSubject = (name) => {
    const cleanName = String(name || '').trim();
    if (!cleanName) return null;
    const key = canonicalSubjectKey(cleanName) || cleanName.toLowerCase();
    if (!subjectMap.has(key)) {
      subjectMap.set(key, { name: cleanName, canonKey: key, units: [], unitMap: new Map() });
    }
    return subjectMap.get(key);
  };

  const addUnitTopic = (subjEntry, unitName, topicName) => {
    if (!subjEntry) return;
    const cleanTopic = String(topicName || '').trim();
    if (!cleanTopic) return;
    const cleanUnit = String(unitName || '').trim() || 'Genel Konular';
    const uKey = cleanUnit.toLowerCase();
    if (!subjEntry.unitMap.has(uKey)) {
      const unitObj = { name: cleanUnit, topics: [], topicSet: new Set() };
      subjEntry.unitMap.set(uKey, unitObj);
      subjEntry.units.push(unitObj);
    }
    const unitObj = subjEntry.unitMap.get(uKey);
    if (!unitObj.topicSet.has(cleanTopic)) {
      unitObj.topicSet.add(cleanTopic);
      unitObj.topics.push(cleanTopic);
    }
  };

  // 1) CurriculumContext DB grades -> subjects -> units -> topics for student's registered grade
  const targetGradeId = gradeInfo?.gradeObj?.id;
  if (targetGradeId) {
    const dbSubjects = (curData?.subjects || []).filter((s) => String(s.gradeId) === String(targetGradeId));
    dbSubjects.forEach((subj) => {
      const entry = ensureSubject(subj.name);
      const dbUnits = (curData?.units || []).filter((u) => String(u.subjectId) === String(subj.id));
      dbUnits.forEach((u) => {
        const dbTopics = (curData?.topics || []).filter((t) => String(t.unitId) === String(u.id));
        if (dbTopics.length > 0) {
          dbTopics.forEach((t) => addUnitTopic(entry, u.name, t.name));
        } else if (u.name) {
          addUnitTopic(entry, u.name, u.name);
        }
      });
    });
  }

  // 2) Built-in MEB TYMM curriculum for Grade 5 & Grade 6
  const presetSubjects =
    gradeInfo?.gradeNum === 5
      ? DERSLIG_5_SUBJECTS
      : gradeInfo?.gradeNum === 6
        ? buildGrade6SubjectsFromDb(curData)
        : [];

  presetSubjects.forEach((subj) => {
    const entry = ensureSubject(subj.name);
    (subj.themes || []).forEach((theme) => {
      (theme.units || []).forEach((unit) => {
        const unitTitle = unit.name && theme.name && !unit.name.includes(theme.name)
          ? `${theme.name} · ${unit.name}`
          : (unit.name || theme.name || 'Genel');
        (unit.topics || []).forEach((tName) => {
          const cleanT = typeof tName === 'string' ? tName : (tName?.name || tName?.title || '');
          addUnitTopic(entry, unitTitle, cleanT);
        });
      });
    });
  });

  // 3) Teacher/Student custom topicPool items merged cleanly
  (topicPool || []).forEach((poolSubj) => {
    const entry = ensureSubject(poolSubj?.name);
    (poolSubj?.topics || []).forEach((tp) => {
      const tName = typeof tp === 'string' ? tp : (tp?.name || tp?.title || '');
      const uName = typeof tp === 'object' ? (tp.unitName || tp.unit || 'Konu Havuzu') : 'Konu Havuzu';
      addUnitTopic(entry, uName, tName);
    });
  });

  return Array.from(subjectMap.values());
}

export default function AddTaskModal({
  dayKey,
  onAdd,
  onEdit,
  onDelete = null,
  initialItem = null,
  initialTaskType = null,
  onClose,
  topicPool = [],
  student: propStudent = null
}) {
  const isRoutineInitial =
    initialItem?.taskType === 'rutin' ||
    Boolean(initialItem?.isDailyHabit) ||
    (!initialItem?.id && initialTaskType === 'rutin');
  const isEditMode = Boolean(initialItem?.id);
  const isRoutineEdit = Boolean(initialItem?.id) && isRoutineInitial;

  // Step Management: 1: Tür & Gün, 2: Ders & Kaynak, 3: Hedef & Detaylar (ve Canlı Önizleme)
  const [currentStep, setCurrentStep] = useState(initialItem?.id || initialTaskType === 'rutin' ? 2 : 1);

  const todayKey = useMemo(() => getTodayKey(), []);
  const [selectedDayKey, setSelectedDayKey] = useState(dayKey || initialItem?.dayKey || todayKey);
  const [taskType, setTaskType] = useState(
    isRoutineInitial ? 'rutin' : (initialItem?.taskType || 'soru')
  );
  const [routineTitle, setRoutineTitle] = useState(
    isRoutineInitial ? (initialItem?.text || initialItem?.title || initialItem?.topic || '') : ''
  );
  const [routineCategory, setRoutineCategory] = useState(initialItem?.category || 'Genel');
  const [routineDays, setRoutineDays] = useState(
    Array.isArray(initialItem?.targetDays) && initialItem.targetDays.length > 0
      ? initialItem.targetDays
      : [...ROUTINE_DAYS]
  );
  const [routineStartDate, setRoutineStartDate] = useState(
    initialItem?.startDate || initialItem?.habitStartDate || ''
  );
  const [routineEndDate, setRoutineEndDate] = useState(
    initialItem?.endDate || initialItem?.habitEndDate || ''
  );
  const [routineReminder, setRoutineReminder] = useState(initialItem?.reminderTime || '');
  const [subject, setSubject] = useState(initialItem?.subject || '');
  const [unit, setUnit] = useState(initialItem?.unit || '');
  const [testName, setTestName] = useState(initialItem?.testName || '');
  const [topic, setTopic] = useState(initialItem?.topic || '');
  const [hours, setHours] = useState(initialItem?.hours || '30 dk');
  const [questionCount, setQuestionCount] = useState(initialItem?.questionCount || '20');
  const [pageCount, setPageCount] = useState(initialItem?.pageCount || '');
  const [pageRange, setPageRange] = useState(initialItem?.pageRange || '');
  const [bookName, setBookName] = useState(initialItem?.bookName || initialItem?.bookTitle || '');
  const [selectedBookId, setSelectedBookId] = useState(initialItem?.bookId || '');
  const [selectedReadingBookId, setSelectedReadingBookId] = useState(initialItem?.readingBookId || '');
  const [selectedTestId, setSelectedTestId] = useState(initialItem?.testId || initialItem?.bookTestId || '');
  const [note] = useState(initialItem?.note || '');
  const [startTime] = useState(initialItem?.startTime || '');
  const [endTime] = useState(initialItem?.endTime || '');
  const bodyRef = useRef(null);

  const trackedBooksData = useTrackedBooks();
  const books = trackedBooksData?.books || [];
  const bookTests = trackedBooksData?.bookTests || [];

  let readingTrackerData = null;
  try {
    readingTrackerData = useReading();
  } catch {}
  let authData = null;
  try {
    authData = useAuth();
  } catch {}
  let userData = null;
  try {
    userData = useUser();
  } catch {}
  let curContext = null;
  try {
    curContext = useCurriculum();
  } catch {}

  const readingBooks = readingTrackerData?.books || [];
  const currentUser = authData?.currentUser || null;
  const allUsers = userData?.users || [];
  const curData = curContext?.data || { grades: [], subjects: [], units: [], topics: [] };

  const activeStudent = useMemo(() => {
    if (propStudent) return propStudent;
    if (currentUser?.role === 'student') return currentUser;
    try {
      const savedId = localStorage.getItem('etest_selected_student_id');
      if (savedId) {
        const found = allUsers.find((u) => String(u.id) === String(savedId));
        if (found) return found;
      }
    } catch {}
    return currentUser || null;
  }, [propStudent, currentUser, allUsers]);

  const studentGradeInfo = useMemo(
    () => resolveStudentGradeInfo(activeStudent, curData?.grades || []),
    [activeStudent, curData?.grades]
  );

  const gradeCurriculumTree = useMemo(
    () => buildGradeCurriculumTree(studentGradeInfo, curData, topicPool),
    [studentGradeInfo, curData, topicPool]
  );

  const [selectedUnitFilter, setSelectedUnitFilter] = useState(initialItem?.unit || '');
  const [topicInputMode, setTopicInputMode] = useState('meb');
  const activeReadingBooks = useMemo(() => {
    return readingBooks.filter(b => b.status === 'reading' || b.status === 'to-read');
  }, [readingBooks]);

  const initialRepeatMode = initialItem?.repeatType || (initialItem?.isDaily ? 'daily' : (initialItem?.isRecurring === false ? 'none' : 'weekly'));
  const [repeatType, setRepeatType] = useState(initialRepeatMode);
  const [repeatEndDate] = useState(initialItem?.repeatEndDate || '');

  const selectedType = useMemo(() => TASK_TYPES.find(t => t.id === taskType) || TASK_TYPES[0], [taskType]);

  const availableBookTests = useMemo(() => {
    if (!selectedBookId) return [];
    return bookTests.filter(t => String(t.bookId) === String(selectedBookId) || String(t.book_id) === String(selectedBookId));
  }, [selectedBookId, bookTests]);

  const mebUnitsForSubject = useMemo(() => {
    if (!subject) return [];
    const subjCanon = canonicalSubjectKey(subject) || subject.toLowerCase();
    const matched = gradeCurriculumTree.find(
      (s) => s.canonKey === subjCanon || s.name.toLowerCase() === subject.toLowerCase()
    );
    return matched ? matched.units : [];
  }, [subject, gradeCurriculumTree]);

  const filteredUnitsForSubject = useMemo(() => {
    if (!selectedUnitFilter) return mebUnitsForSubject;
    return mebUnitsForSubject.filter((u) => u.name === selectedUnitFilter);
  }, [mebUnitsForSubject, selectedUnitFilter]);

  const totalMebTopicsCount = useMemo(
    () => mebUnitsForSubject.reduce((sum, u) => sum + (u.topics?.length || 0), 0),
    [mebUnitsForSubject]
  );

  useEffect(() => {
    if (!subject) return;
    if (totalMebTopicsCount === 0) {
      setTopicInputMode('custom');
    } else if (initialItem?.topic) {
      const existsInMeb = mebUnitsForSubject.some((u) => u.topics.includes(initialItem.topic));
      setTopicInputMode(existsInMeb ? 'meb' : 'custom');
    }
  }, [subject, totalMebTopicsCount, mebUnitsForSubject, initialItem?.topic]);

  const allSubjects = useMemo(() => {
    const curSubjects = gradeCurriculumTree.map((s) => s.name);
    const poolSubjects = (topicPool || []).map((s) => s.name);
    return [...new Set([...curSubjects, ...poolSubjects, ...DEFAULT_SUBJECTS])];
  }, [gradeCurriculumTree, topicPool]);

  // Validation per step
  const isStep1Valid = Boolean(taskType && (taskType === 'rutin' || selectedDayKey));
  const isStep2Valid = useMemo(() => {
    if (taskType === 'rutin') {
      return Boolean(routineTitle?.trim() && routineDays.length > 0);
    }
    if (taskType === 'okuma') {
      return Boolean(bookName?.trim() || selectedReadingBookId || subject?.trim());
    }
    if (taskType === 'kitap') {
      return Boolean(selectedBookId || bookName?.trim() || subject?.trim());
    }
    if (taskType === 'deneme' || taskType === 'diger') {
      return Boolean(subject?.trim() || note?.trim());
    }
    return Boolean(subject?.trim());
  }, [taskType, bookName, selectedReadingBookId, selectedBookId, subject, note, routineTitle, routineDays]);

  const canAdd = useMemo(() => {
    if (taskType === 'rutin') return Boolean(routineTitle?.trim().length > 0 && routineDays.length > 0);
    if (taskType === 'okuma') return (bookName && bookName.trim().length > 0) || (pageCount && pageCount.trim().length > 0) || (note && note.trim().length > 0) || (subject && subject.trim().length > 0);
    if (taskType === 'kitap') return Boolean(bookName?.trim().length > 0 || testName?.trim().length > 0 || subject?.trim().length > 0 || selectedBookId);
    if (taskType === 'deneme') return Boolean(subject?.trim().length > 0 || note?.trim().length > 0);
    if (taskType === 'diger') return Boolean(note?.trim().length > 0 || subject?.trim().length > 0);
    return Boolean(subject?.trim().length > 0);
  }, [taskType, bookName, testName, subject, note, pageCount, selectedBookId, routineTitle, routineDays]);

  const availableTaskTypes = useMemo(() => {
    if (!isEditMode) return TASK_TYPES;
    if (isRoutineEdit) return TASK_TYPES.filter((t) => t.id === 'rutin');
    return TASK_TYPES.filter((t) => t.id !== 'rutin');
  }, [isEditMode, isRoutineEdit]);

  const toggleRoutineDay = (dayKey) => {
    setRoutineDays((prev) => {
      const exists = prev.includes(dayKey);
      if (exists && prev.length === 1) return prev;
      const next = exists
        ? prev.filter((d) => d !== dayKey)
        : ROUTINE_DAYS.filter((d) => prev.includes(d) || d === dayKey);
      return next;
    });
  };

  const applyRoutineDuration = (daysCount) => {
    if (daysCount === null) {
      setRoutineStartDate('');
      setRoutineEndDate('');
      return;
    }
    const baseYMD = routineStartDate || getLocalYMD(new Date());
    const parts = baseYMD.split('-').map(Number);
    const endDt = new Date(parts[0], (parts[1] || 1) - 1, parts[2] || 1);
    endDt.setDate(endDt.getDate() + daysCount);
    setRoutineStartDate(baseYMD);
    setRoutineEndDate(getLocalYMD(endDt));
  };

  // Apply Smart Preset & Jump straight to Step 3 for quick review & save
  const applyPreset = (preset) => {
    setTaskType(preset.taskType);
    if (preset.subject) setSubject(preset.subject);
    if (preset.hours) setHours(preset.hours);
    if (preset.questionCount) setQuestionCount(preset.questionCount);
    if (preset.pageCount) setPageCount(preset.pageCount);
    setCurrentStep(3);
  };

  // Stepper handlers
  const handleQuestionStepper = (delta) => {
    const current = parseInt(questionCount, 10) || 0;
    const next = Math.max(0, current + delta);
    setQuestionCount(next > 0 ? String(next) : '');
  };

  const handleSave = () => {
    if (!canAdd) return;

    if (taskType === 'rutin') {
      const cleanTitle = routineTitle.trim();
      if (!cleanTitle) return;
      const existingHabitId = isRoutineInitial && initialItem
        ? (initialItem.habitId || String(initialItem.id || '').replace(/^routine_/, ''))
        : '';
      const routineItemData = {
        id: existingHabitId || `d_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        habitId: existingHabitId || undefined,
        taskType: 'rutin',
        isDailyHabit: true,
        isRoutine: true,
        text: cleanTitle,
        title: cleanTitle,
        topic: cleanTitle,
        category: routineCategory || 'Genel',
        subject: 'Rutin',
        targetDays: routineDays.length > 0 ? routineDays : [...ROUTINE_DAYS],
        startDate: routineStartDate || '',
        endDate: routineEndDate || '',
        reminderTime: routineReminder || '',
        repeatType: 'daily',
        isRecurring: true,
        isDaily: true
      };
      if (isEditMode && onEdit) {
        onEdit(routineItemData, selectedDayKey);
      } else if (onAdd) {
        onAdd(routineItemData, selectedDayKey);
      }
      onClose();
      return;
    }

    const isRecurring = repeatType !== 'none';
    const isDaily = repeatType === 'daily';

    const isReading = taskType === 'okuma';
    const resolvedSubject = isReading ? (subject.trim() || 'Kitap Okuma') : subject.trim();
    const resolvedTopic = isReading
      ? (bookName.trim() ? `${bookName.trim()}${pageRange.trim() ? ` (${pageRange.trim()})` : ''}` : (pageRange.trim() || 'Kitap Okuma'))
      : taskType === 'kitap'
        ? (unit.trim() && testName.trim()
          ? `${unit.trim()} — ${testName.trim()}`
          : (unit.trim() || testName.trim() || topic.trim()))
        : (topic.trim() || unit.trim() || testName.trim());

    const itemData = {
      id: initialItem?.id || uid(),
      taskType,
      subject: resolvedSubject,
      unit: isReading ? '' : unit.trim(),
      testName: isReading ? '' : testName.trim(),
      topic: resolvedTopic,
      hours: hours.trim(),
      questionCount: isReading ? '' : questionCount.trim(),
      pageCount: pageCount.trim(),
      pageRange: pageRange.trim(),
      bookName: bookName.trim(),
      bookTitle: bookName.trim(),
      bookId: isReading ? null : (selectedBookId || null),
      readingBookId: selectedReadingBookId || null,
      testId: isReading ? null : (selectedTestId || null),
      bookTestId: isReading ? null : (selectedTestId || null),
      note: note.trim(),
      startTime,
      endTime,
      isRecurring,
      repeatType,
      isDaily,
      repeatEndDate: repeatEndDate || null,
      createdYMD: initialItem?.createdYMD || new Date().toISOString().slice(0, 10),
      done: initialItem?.done || false,
    };

    if (initialItem?.id && onEdit) {
      onEdit(itemData, selectedDayKey);
    } else if (onAdd) {
      onAdd(itemData, selectedDayKey);
    }
    onClose();
  };

  // Dynamic Theme Colors
  const primaryAura = selectedType.color;
  const auraGlow = selectedType.glow;

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  // Prevent the page behind the sheet from scrolling while open (mobile especially)
  useEffect(() => {
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, []);

  // Always start each wizard step from the top of the scroll area
  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [currentStep]);

  const stepHint =
    currentStep === 1
      ? 'Günü ve görev türünü seç'
      : currentStep === 2
        ? taskType === 'rutin'
          ? 'Rutin adını ve günlerini belirle'
          : taskType === 'okuma'
            ? 'Okuma kaynağını belirle'
            : taskType === 'kitap'
              ? 'Kitap ve test seç'
              : 'Ders ve konuyu belirle'
        : taskType === 'rutin'
          ? 'Hatırlatma ve tarih aralığını ayarla'
          : 'Süre, hedef ve tekrar düzenini ayarla';

  const step2Hint =
    taskType === 'rutin'
      ? 'Devam etmek için rutin adını yaz ve en az bir gün seç.'
      : taskType === 'kitap'
        ? 'Devam etmek için bir kitap veya test seç.'
        : taskType === 'okuma'
          ? 'Devam etmek için bir kitap seç veya adını yaz.'
          : 'Devam etmek için bir ders seç.';

  const previewTitle =
    taskType === 'rutin'
      ? (routineTitle.trim() || 'Günlük Rutin')
      : taskType === 'kitap'
        ? (testName || bookName || 'Kitap Testi')
        : taskType === 'okuma'
          ? (bookName || 'Kitap Okuma')
          : (topic || note || `${subject} Çalışması`);

  const previewTag =
    taskType === 'rutin'
      ? 'Günlük Rutin'
      : taskType === 'okuma'
        ? 'Kitap Okuma'
        : (subject || 'Ders');
  const previewDay = DAYS.find(d => d.key === selectedDayKey)?.long || selectedDayKey;
  const selectedDayLong = DAYS.find(d => d.key === selectedDayKey)?.long || selectedDayKey;
  const readingBookOptions = activeReadingBooks;
  const standardBooks = books.filter(b => isStandardOrMixedBook(b));

  const goToStep = (num) => {
    if (num === 1) setCurrentStep(1);
    else if (num === 2 && isStep1Valid) setCurrentStep(2);
    else if (num === 3 && isStep1Valid && isStep2Valid) setCurrentStep(3);
  };

  return createPortal(
    <div
      className="atm-overlay"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="atm-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="atm-title"
        style={{ '--atm-accent': primaryAura, '--atm-glow': auraGlow }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile drag handle */}
        <div className="atm-grab" aria-hidden="true">
          <span />
        </div>

        {/* Header */}
        <header className="atm-head">
          <div className="atm-head-main">
            <div className="atm-head-ico" aria-hidden="true">{selectedType.icon}</div>
            <div className="atm-head-text">
              <h3 id="atm-title" className="atm-title">
                {isEditMode
                  ? (isRoutineEdit ? 'Rutini Düzenle' : 'Görevi Düzenle')
                  : (taskType === 'rutin' ? 'Rutin Ekle' : 'Görev Ekle')}
              </h3>
              <p className="atm-subtitle">{stepHint}</p>
            </div>
          </div>
          <div className="atm-head-actions">
            {isEditMode && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete(initialItem, selectedDayKey);
                  onClose();
                }}
                aria-label={isRoutineEdit ? 'Rutini sil' : 'Görevi sil'}
                title={isRoutineEdit ? 'Rutini sil' : 'Görevi sil'}
                className="atm-close atm-close-danger"
              >
                <Trash2 size={17} />
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Kapat" className="atm-close">
              <X size={17} />
            </button>
          </div>
        </header>

        {/* Step indicator */}
        <nav className="atm-steps" aria-label="Görev ekleme adımları">
          {STEPS.map((s, idx) => {
            const isCompleted = currentStep > s.num;
            const isCurrent = currentStep === s.num;
            const canGo =
              s.num === 1 ||
              (s.num === 2 && isStep1Valid) ||
              (s.num === 3 && isStep1Valid && isStep2Valid);

            return (
              <React.Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => goToStep(s.num)}
                  disabled={!canGo}
                  aria-current={isCurrent ? 'step' : undefined}
                  className={`atm-step ${isCurrent ? 'is-current' : ''} ${isCompleted ? 'is-done' : ''}`}
                >
                  <span className="atm-step-num" aria-hidden="true">
                    {isCompleted ? <Check size={11} strokeWidth={3} /> : s.num}
                  </span>
                  <span className="atm-step-short">{s.short}</span>
                  <span className="atm-step-long">{s.label}</span>
                </button>
                {idx < STEPS.length - 1 && (
                  <span
                    className={`atm-step-line ${currentStep > s.num ? 'is-done' : ''}`}
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {/* Body */}
        <div className="atm-body" ref={bodyRef}>
          {/* ═════════════ ADIM 1: GÖREV TÜRÜ & GÜN ═════════════ */}
          {currentStep === 1 && (
            <div className="atm-step-panel">
              {taskType === 'rutin' ? (
                <div className="atm-hint" role="status">
                  🔥 Günlük rutinler seçtiğin günlerde <strong>Bugünün programı</strong> içinde otomatik görünür.
                </div>
              ) : (
                <div className="atm-field">
                  <div className="atm-label">
                    <Calendar size={13} aria-hidden="true" />
                    <span>Hedef günü</span>
                    <span className="atm-optional">({selectedDayLong})</span>
                  </div>
                  <div className="atm-days" role="group" aria-label="Hedef günü seçin">
                    {DAYS.map(d => {
                      const isSelected = selectedDayKey === d.key;
                      const isToday = todayKey === d.key;
                      return (
                        <button
                          key={d.key}
                          type="button"
                          onClick={() => setSelectedDayKey(d.key)}
                          aria-pressed={isSelected}
                          aria-label={`${d.long}${isToday ? ' (Bugün)' : ''}`}
                          className={`atm-day ${isSelected ? 'is-selected' : ''}`}
                        >
                          <span>{d.short}</span>
                          <span
                            className="atm-day-dot"
                            style={{ visibility: isToday ? 'visible' : 'hidden' }}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="atm-field">
                <div className="atm-label">
                  <Layers size={13} aria-hidden="true" />
                  <span>Görev türü</span>
                </div>
                <div className="atm-types" role="group" aria-label="Görev türü seçin">
                  {availableTaskTypes.map(t => {
                    const isSelected = taskType === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setTaskType(t.id);
                          if (t.id === 'okuma') {
                            if (!subject) setSubject('Kitap Okuma');
                            if (!hours) setHours('30 dk');
                            if (!pageCount) setPageCount('20 Sayfa');
                            setSelectedTestId('');
                            setSelectedBookId('');
                          } else if (t.id === 'soru') {
                            if (!questionCount) setQuestionCount('20');
                            if (!hours) setHours('30 dk');
                          }
                        }}
                        className={`atm-type ${isSelected ? 'is-selected' : ''}`}
                        style={{ '--tc': t.color }}
                      >
                        <span className="atm-type-ico" aria-hidden="true">{t.icon}</span>
                        <span className="atm-type-info">
                          <span className="atm-type-label">{t.label}</span>
                          <span className="atm-type-desc">{t.desc}</span>
                        </span>
                        <span className="atm-type-mark" aria-hidden="true">
                          {isSelected ? <Check size={11} strokeWidth={3.5} /> : null}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {taskType !== 'rutin' && (
                <div className="atm-field">
                  <div className="atm-label">
                    <Sparkles size={13} aria-hidden="true" />
                    <span>Hızlı şablon</span>
                    <span className="atm-optional">(tek dokunuşla doldur)</span>
                  </div>
                  <div className="atm-presets" role="group" aria-label="Hızlı görev şablonları">
                    {SMART_PRESETS.map(preset => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset)}
                        className="atm-preset"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ═════════════ ADIM 2: DERS & KAYNAK ═════════════ */}
          {currentStep === 2 && (
            <div className="atm-step-panel">
              {taskType === 'rutin' ? (
                <>
                  <div className="atm-field">
                    <div className="atm-label is-pink">
                      <Flame size={13} aria-hidden="true" />
                      <span>Rutin / alışkanlık adı</span>
                    </div>
                    <input
                      className="atm-input"
                      aria-label="Rutin adı"
                      value={routineTitle}
                      onChange={e => setRoutineTitle(e.target.value)}
                      placeholder="Örn: Her gün 20 paragraf sorusu çöz"
                    />
                  </div>

                  <div className="atm-field">
                    <div className="atm-label is-pink">
                      <Sparkles size={13} aria-hidden="true" />
                      <span>Kategori</span>
                    </div>
                    <div className="atm-chips" role="group" aria-label="Rutin kategorisi">
                      {ROUTINE_CATEGORIES.map(cat => (
                        <button
                          key={cat}
                          type="button"
                          aria-pressed={routineCategory === cat}
                          onClick={() => setRoutineCategory(cat)}
                          className={`atm-chip ${routineCategory === cat ? 'is-on' : ''}`}
                          style={{ '--chip-c': '#f43f5e' }}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="atm-field">
                    <div className="atm-label-row">
                      <div className="atm-label is-pink">
                        <Calendar size={13} aria-hidden="true" />
                        <span>Hangi günler?</span>
                      </div>
                      <span className="atm-badge">{summarizeRoutineDays(routineDays)}</span>
                    </div>
                    <div className="atm-chips" role="group" aria-label="Rutin günü kısayolları">
                      {ROUTINE_DAY_PRESETS.map(preset => {
                        const allSelected = preset.days.every(d => routineDays.includes(d)) && routineDays.length === preset.days.length;
                        return (
                          <button
                            key={preset.label}
                            type="button"
                            aria-pressed={allSelected}
                            onClick={() => setRoutineDays([...preset.days])}
                            className={`atm-chip ${allSelected ? 'is-on' : ''}`}
                            style={{ '--chip-c': '#f43f5e' }}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="atm-days" style={{ marginTop: '0.5rem' }} role="group" aria-label="Rutin günleri">
                      {DAYS.map(d => {
                        const isSelected = routineDays.includes(d.key);
                        const isToday = todayKey === d.key;
                        return (
                          <button
                            key={d.key}
                            type="button"
                            onClick={() => toggleRoutineDay(d.key)}
                            aria-pressed={isSelected}
                            aria-label={`${d.long}${isToday ? ' (Bugün)' : ''}`}
                            className={`atm-day ${isSelected ? 'is-selected' : ''}`}
                          >
                            <span>{d.short}</span>
                            <span
                              className="atm-day-dot"
                              style={{ visibility: isToday ? 'visible' : 'hidden' }}
                              aria-hidden="true"
                            />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {!isStep2Valid && (
                    <div className="atm-hint" role="status">💡 {step2Hint}</div>
                  )}
                </>
              ) : taskType === 'okuma' ? (
                <>
                  <div className="atm-field">
                    <div className="atm-label is-pink">
                      <BookOpen size={13} aria-hidden="true" />
                      <span>Kitap seç</span>
                    </div>
                    <div className="atm-stack">
                      {readingBookOptions.length > 0 && (
                        <select
                          className="atm-select is-pink"
                          aria-label="Okuma listesinden kitap seç"
                          value={selectedReadingBookId}
                          onChange={e => {
                            const bId = e.target.value;
                            setSelectedReadingBookId(bId);
                            if (bId) {
                              const bObj = readingBookOptions.find(b => String(b.id) === String(bId));
                              if (bObj) {
                                setBookName(bObj.title || '');
                                if (bObj.category) setSubject(bObj.category);
                                if (!hours) setHours('30 dk');
                              }
                            }
                          }}
                        >
                          <option value="">Okuma listemden kitap seç</option>
                          {readingBookOptions.map(b => (
                            <option key={b.id} value={b.id}>
                              📚 {b.title} {b.author ? `— ${b.author}` : ''} ({b.currentPage || 0}/{b.totalPages || 0} sf)
                            </option>
                          ))}
                        </select>
                      )}
                      <input
                        className="atm-input"
                        aria-label="Kitap adı"
                        value={bookName}
                        onChange={e => {
                          setBookName(e.target.value);
                          if (selectedReadingBookId) setSelectedReadingBookId('');
                        }}
                        placeholder="Veya serbest kitap adı yaz (Küçük Prens, Nutuk...)"
                      />
                    </div>
                  </div>

                  <div className="atm-field">
                    <div className="atm-label is-pink">
                      <Bookmark size={13} aria-hidden="true" />
                      <span>Sayfa / bölüm aralığı</span>
                      <span className="atm-optional">(isteğe bağlı)</span>
                    </div>
                    <input
                      className="atm-input"
                      aria-label="Sayfa veya bölüm aralığı"
                      value={pageRange}
                      onChange={e => setPageRange(e.target.value)}
                      placeholder="Örn: Sayfa 40 - 65 veya 3. Bölüm"
                    />
                  </div>
                </>
              ) : taskType === 'kitap' ? (
                <>
                  <div className="atm-field">
                    <div className="atm-label is-cyan">
                      <BookOpen size={13} aria-hidden="true" />
                      <span>Soru bankası</span>
                    </div>
                    <div className="atm-stack">
                      {standardBooks.length > 0 && (
                        <select
                          className="atm-select is-cyan"
                          aria-label="Kütüphanedeki soru bankası"
                          value={selectedBookId}
                          onChange={e => {
                            const bId = e.target.value;
                            setSelectedBookId(bId);
                            if (bId) {
                              const bObj = books.find(b => String(b.id) === String(bId));
                              if (bObj) {
                                setBookName(bObj.title || '');
                                if (bObj.subject) setSubject(bObj.subject);
                                setSelectedTestId('');
                                setTestName('');
                                setUnit('');
                              }
                            }
                          }}
                        >
                          <option value="">Kayıtlı soru bankalarımdan seç</option>
                          {standardBooks.map(b => (
                            <option key={b.id} value={b.id}>
                              📖 {b.title} {b.publisher ? `(${b.publisher})` : ''}
                            </option>
                          ))}
                        </select>
                      )}
                      <input
                        className="atm-input"
                        aria-label="Soru bankası adı"
                        value={bookName}
                        onChange={e => setBookName(e.target.value)}
                        placeholder="Veya serbest soru bankası adı yaz"
                      />
                    </div>
                  </div>

                  <div className="atm-field">
                    <div className="atm-label is-cyan">
                      <Target size={13} aria-hidden="true" />
                      <span>Çözülecek test</span>
                      <span className="atm-optional">(isteğe bağlı)</span>
                    </div>
                    <div className="atm-stack">
                      {availableBookTests.length > 0 && (
                        <select
                          className="atm-select is-cyan"
                          aria-label="Kitabın testlerinden seç"
                          value={selectedTestId}
                          onChange={e => {
                            const tId = e.target.value;
                            setSelectedTestId(tId);
                            if (tId) {
                              const tObj = availableBookTests.find(t => String(t.id) === String(tId));
                              if (tObj) {
                                setTestName(tObj.name || tObj.title || '');
                                if (tObj.unit || tObj.unitName) setUnit(tObj.unit || tObj.unitName);
                                if (tObj.subject || tObj.subjectName) setSubject(tObj.subject || tObj.subjectName);
                                if (tObj.questionCount) setQuestionCount(String(tObj.questionCount));
                              }
                            }
                          }}
                        >
                          <option value="">Kitabın testlerinden seç</option>
                          {availableBookTests.map(t => (
                            <option key={t.id} value={t.id}>
                              🎯 {t.name || t.title} {t.questionCount ? `(${t.questionCount} Soru)` : ''}
                            </option>
                          ))}
                        </select>
                      )}
                      <input
                        className="atm-input"
                        aria-label="Test adı"
                        value={testName}
                        onChange={e => setTestName(e.target.value)}
                        placeholder="Örn: 1. Fasikül Test 1, Beceri Temelli Test 2"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="atm-field">
                    <div className="atm-label">
                      <Compass size={13} aria-hidden="true" />
                      <span>Ders seç</span>
                    </div>
                    <div className="atm-subjects" role="group" aria-label="Ders seçin">
                      {POPULAR_SUBJECTS.map(ps => {
                        const isSubjSelected = subject === ps.name;
                        return (
                          <button
                            key={ps.name}
                            type="button"
                            aria-pressed={isSubjSelected}
                            onClick={() => {
                              setSubject(ps.name);
                              setTopic('');
                              setUnit('');
                              setSelectedUnitFilter('');
                              setTopicInputMode('meb');
                            }}
                            className={`atm-subject ${isSubjSelected ? 'is-selected' : ''}`}
                            style={{ '--sc': ps.color }}
                          >
                            <span className="atm-subject-ico" aria-hidden="true">{ps.icon}</span>
                            <span className="atm-subject-name">{ps.name}</span>
                          </button>
                        );
                      })}
                    </div>
                    <select
                      className="atm-select"
                      style={{ marginTop: '0.5rem' }}
                      aria-label="Tüm dersler"
                      value={subject}
                      onChange={e => {
                        setSubject(e.target.value);
                        setTopic('');
                        setUnit('');
                        setSelectedUnitFilter('');
                        setTopicInputMode('meb');
                      }}
                    >
                      <option value="">Veya tüm dersler listesinden seç</option>
                      {allSubjects.map((s, idx) => (
                        <option key={`${s}_${idx}`} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  {subject && (
                    <div className="atm-field">
                      <div className="atm-label-row">
                        <div className="atm-label">
                          <FileText size={13} aria-hidden="true" />
                          <span>Konu / test adı</span>
                        </div>
                        <span className="atm-badge">📚 {studentGradeInfo.gradeLabel} MEB</span>
                      </div>

                      <div className="atm-stack">
                        <div className="atm-seg" role="group" aria-label="Konu seçim yöntemi">
                          <button
                            type="button"
                            aria-pressed={topicInputMode === 'meb'}
                            disabled={totalMebTopicsCount === 0}
                            onClick={() => setTopicInputMode('meb')}
                            className={`atm-seg-btn ${topicInputMode === 'meb' ? 'is-active' : ''}`}
                          >
                            📚 MEB müfredatı ({totalMebTopicsCount})
                          </button>
                          <button
                            type="button"
                            aria-pressed={topicInputMode === 'custom'}
                            onClick={() => setTopicInputMode('custom')}
                            className={`atm-seg-btn ${topicInputMode === 'custom' ? 'is-active' : ''}`}
                          >
                            ✏️ Kendi konum
                          </button>
                        </div>

                        {topicInputMode === 'meb' && totalMebTopicsCount > 0 ? (
                          <div className="atm-stack">
                            {mebUnitsForSubject.length > 1 && (
                              <select
                                className="atm-select"
                                aria-label="Ünite veya tema filtresi"
                                value={selectedUnitFilter}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setSelectedUnitFilter(val);
                                  setUnit(val);
                                }}
                              >
                                <option value="">Tüm ünite / temalar ({mebUnitsForSubject.length})</option>
                                {mebUnitsForSubject.map((u, idx) => (
                                  <option key={`${u.name}_${idx}`} value={u.name}>
                                    {u.name} ({u.topics.length} konu)
                                  </option>
                                ))}
                              </select>
                            )}

                            <select
                              className="atm-select"
                              aria-label="MEB müfredatı konusu seçin"
                              value={topic}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === '__CUSTOM__') {
                                  setTopic('');
                                  setTopicInputMode('custom');
                                  return;
                                }
                                setTopic(val);
                                if (val) {
                                  const parentUnit = mebUnitsForSubject.find((u) => u.topics.includes(val));
                                  if (parentUnit) setUnit(parentUnit.name);
                                }
                              }}
                            >
                              <option value="">
                                {studentGradeInfo.gradeLabel} MEB müfredatından konu seç
                              </option>
                              {filteredUnitsForSubject.map((u, uIdx) => (
                                <optgroup key={`grp_${u.name}_${uIdx}`} label={u.name}>
                                  {u.topics.map((t, tIdx) => (
                                    <option key={`${uIdx}_${t}_${tIdx}`} value={t}>{t}</option>
                                  ))}
                                </optgroup>
                              ))}
                              <option value="__CUSTOM__">✏️ Listede yok, kendi konumu yazayım...</option>
                            </select>
                          </div>
                        ) : (
                          <div className="atm-stack">
                            {totalMebTopicsCount === 0 && (
                              <p className="atm-help">
                                {studentGradeInfo.gradeLabel} müfredatında bu ders için kayıtlı alt konu yok; kendi konunu serbest yazabilirsin.
                              </p>
                            )}
                            <input
                              className="atm-input"
                              aria-label="Konu adı"
                              value={topic}
                              onChange={(e) => setTopic(e.target.value)}
                              placeholder="Örn: Kesirler, Noktalama İşaretleri..."
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {!isStep2Valid && (
                    <div className="atm-hint" role="status">💡 {step2Hint}</div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ═════════════ ADIM 3: HEDEF, SÜRE, TEKRAR & ÖNİZLEME ═════════════ */}
          {currentStep === 3 && (
            <div className="atm-step-panel">
              {canAdd && (
                <div className="atm-preview" aria-live="polite">
                  <span className="atm-preview-ico" aria-hidden="true">{selectedType.icon}</span>
                  <div className="atm-preview-main">
                    <div className="atm-preview-tags">
                      <span className="atm-preview-tag is-accent">{previewTag}</span>
                      <span className="atm-preview-tag is-indigo">
                        {taskType === 'rutin' ? summarizeRoutineDays(routineDays) : previewDay}
                      </span>
                    </div>
                    <p className="atm-preview-title">{previewTitle}</p>
                    <p className="atm-preview-meta">
                      {taskType === 'rutin' ? (
                        <>
                          {routineCategory && routineCategory !== 'Genel' && <span>🏷️ {routineCategory}</span>}
                          {routineReminder && <span>⏰ {routineReminder}</span>}
                          <span className="atm-preview-xp">🔥 Günlük rutin</span>
                        </>
                      ) : (
                        <>
                          {taskType !== 'okuma' && questionCount && <span>📝 {questionCount} soru</span>}
                          {pageCount && <span>📄 {pageCount}</span>}
                          {hours && <span>⏱️ {hours}</span>}
                          <span className="atm-preview-xp">⚡ +25 XP</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
              )}

              {taskType === 'rutin' ? (
                <>
                  <div className="atm-field">
                    <div className="atm-label-row">
                      <div className="atm-label is-pink">
                        <Clock size={13} aria-hidden="true" />
                        <span>Hatırlatma saati</span>
                        <span className="atm-optional">(isteğe bağlı)</span>
                      </div>
                      {routineReminder && (
                        <span className="atm-check-note" style={{ '--note-c': '#f43f5e' }}>
                          ⏰ {routineReminder}
                        </span>
                      )}
                    </div>
                    <input
                      type="time"
                      className="atm-input"
                      aria-label="Hatırlatma saati"
                      value={routineReminder}
                      onChange={e => setRoutineReminder(e.target.value)}
                    />
                  </div>

                  <div className="atm-field">
                    <div className="atm-label-row">
                      <div className="atm-label is-pink">
                        <Calendar size={13} aria-hidden="true" />
                        <span>Tarih aralığı</span>
                        <span className="atm-optional">(isteğe bağlı)</span>
                      </div>
                      {(routineStartDate || routineEndDate) && (
                        <span className="atm-check-note" style={{ '--note-c': '#f43f5e' }}>
                          📅 {routineStartDate || 'Bugün'} – {routineEndDate || 'Süresiz'}
                        </span>
                      )}
                    </div>
                    <div className="atm-chips" style={{ marginTop: 0 }}>
                      {[
                        { label: '7 gün', days: 6 },
                        { label: '14 gün', days: 13 },
                        { label: '30 gün', days: 29 },
                        { label: 'Süresiz', days: null }
                      ].map((dur) => (
                        <button
                          key={dur.label}
                          type="button"
                          onClick={() => applyRoutineDuration(dur.days)}
                          className="atm-chip"
                          style={{ '--chip-c': '#f43f5e' }}
                        >
                          {dur.label}
                        </button>
                      ))}
                    </div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                        gap: '0.5rem',
                        marginTop: '0.5rem'
                      }}
                    >
                      <label
                        className="atm-label"
                        style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.3rem', marginBottom: 0 }}
                      >
                        <span>Başlangıç</span>
                        <input
                          type="date"
                          className="atm-input"
                          aria-label="Rutin başlangıç tarihi"
                          value={routineStartDate}
                          onChange={e => setRoutineStartDate(e.target.value)}
                        />
                      </label>
                      <label
                        className="atm-label"
                        style={{ flexDirection: 'column', alignItems: 'stretch', gap: '0.3rem', marginBottom: 0 }}
                      >
                        <span>Bitiş</span>
                        <input
                          type="date"
                          className="atm-input"
                          aria-label="Rutin bitiş tarihi"
                          min={routineStartDate || undefined}
                          value={routineEndDate}
                          onChange={e => setRoutineEndDate(e.target.value)}
                        />
                      </label>
                    </div>
                    <p className="atm-help" style={{ marginTop: '0.45rem' }}>
                      Tarih aralığı boş bırakılırsa rutin süresiz devam eder.
                    </p>
                  </div>
                </>
              ) : taskType !== 'okuma' ? (
                <div className="atm-field">
                  <div className="atm-label-row">
                    <div className="atm-label is-emerald">
                      <Hash size={13} aria-hidden="true" />
                      <span>Hedef soru sayısı</span>
                    </div>
                    {questionCount && (
                      <span className="atm-check-note" style={{ '--note-c': '#10b981' }}>
                        ✓ {questionCount} soru
                      </span>
                    )}
                  </div>
                  <div className="atm-stepper">
                    <button
                      type="button"
                      className="atm-stepper-btn"
                      aria-label="Soru sayısını 5 azalt"
                      onClick={() => handleQuestionStepper(-5)}
                    >
                      <Minus size={18} />
                    </button>
                    <input
                      className="atm-input"
                      inputMode="numeric"
                      aria-label="Hedef soru sayısı"
                      value={questionCount}
                      onChange={e => setQuestionCount(e.target.value)}
                      placeholder="20"
                    />
                    <button
                      type="button"
                      className="atm-stepper-btn"
                      aria-label="Soru sayısını 5 artır"
                      onClick={() => handleQuestionStepper(5)}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                  <div className="atm-chips">
                    {QUICK_QUESTION_CHIPS.map(qVal => (
                      <button
                        key={qVal}
                        type="button"
                        aria-pressed={questionCount === qVal}
                        onClick={() => setQuestionCount(qVal)}
                        className={`atm-chip ${questionCount === qVal ? 'is-on' : ''}`}
                        style={{ '--chip-c': '#10b981' }}
                      >
                        {qVal} soru
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="atm-field">
                  <div className="atm-label-row">
                    <div className="atm-label is-pink">
                      <Bookmark size={13} aria-hidden="true" />
                      <span>Hedef sayfa sayısı</span>
                    </div>
                    {pageCount && (
                      <span className="atm-check-note" style={{ '--note-c': '#ec4899' }}>
                        ✓ {pageCount}
                      </span>
                    )}
                  </div>
                  <input
                    className="atm-input"
                    aria-label="Hedef sayfa sayısı"
                    value={pageCount}
                    onChange={e => setPageCount(e.target.value)}
                    placeholder="Örn: 20 Sayfa"
                  />
                  <div className="atm-chips">
                    {QUICK_PAGE_CHIPS.map(pText => (
                      <button
                        key={pText}
                        type="button"
                        aria-pressed={pageCount === pText}
                        onClick={() => setPageCount(pText)}
                        className={`atm-chip ${pageCount === pText ? 'is-on' : ''}`}
                        style={{ '--chip-c': '#ec4899' }}
                      >
                        {pText}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {taskType !== 'rutin' && (
                <>
                  <div className="atm-field">
                    <div className="atm-label-row">
                      <div className="atm-label">
                        <Clock size={13} aria-hidden="true" />
                        <span>Hedef çalışma süresi</span>
                      </div>
                      {hours && (
                        <span className="atm-check-note" style={{ '--note-c': primaryAura }}>
                          ✓ {hours}
                        </span>
                      )}
                    </div>
                    <input
                      className="atm-input"
                      aria-label="Hedef çalışma süresi"
                      value={hours}
                      onChange={e => setHours(e.target.value)}
                      placeholder="Örn: 30 dk, 45 dk, 1 saat"
                    />
                    <div className="atm-chips">
                      {QUICK_DURATION_CHIPS.map(dText => (
                        <button
                          key={dText}
                          type="button"
                          aria-pressed={hours === dText}
                          onClick={() => setHours(dText)}
                          className={`atm-chip ${hours === dText ? 'is-on' : ''}`}
                          style={{ '--chip-c': primaryAura }}
                        >
                          {dText}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="atm-field">
                    <div className="atm-label">
                      <Repeat size={13} aria-hidden="true" />
                      <span>Tekrar düzeni</span>
                    </div>
                    <div className="atm-repeat" role="group" aria-label="Tekrar düzeni">
                      {REPEAT_MODES.map(mode => (
                        <button
                          key={mode.id}
                          type="button"
                          aria-pressed={repeatType === mode.id}
                          onClick={() => setRepeatType(mode.id)}
                          className={`atm-repeat-btn ${repeatType === mode.id ? 'is-selected' : ''}`}
                        >
                          <span className="atm-repeat-label">{mode.label}</span>
                          <span className="atm-repeat-desc">{mode.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* Footer actions */}
        <footer className="atm-foot">
          {currentStep > 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep(prev => prev - 1)}
              className="atm-btn atm-btn-ghost"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Geri</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="atm-btn atm-btn-ghost"
            >
              Vazgeç
            </button>
          )}

          {currentStep < 3 ? (
            <button
              type="button"
              onClick={() => {
                if (currentStep === 1 && isStep1Valid) setCurrentStep(2);
                else if (currentStep === 2 && isStep2Valid) setCurrentStep(3);
              }}
              disabled={currentStep === 1 ? !isStep1Valid : !isStep2Valid}
              className="atm-btn atm-btn-primary"
            >
              <span>Devam Et</span>
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSave}
              disabled={!canAdd}
              className="atm-btn atm-btn-primary"
            >
              {initialItem?.id ? (
                <>
                  <Check size={17} aria-hidden="true" />
                  <span>Kaydet</span>
                </>
              ) : (
                <>
                  <Zap size={17} fill="#ffffff" aria-hidden="true" />
                  <span>Görevi Ekle</span>
                </>
              )}
            </button>
          )}
        </footer>
      </div>
    </div>,
    document.body
  );
}
