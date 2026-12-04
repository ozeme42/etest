import React, { useState, useMemo } from 'react';
import {
  X,
  BookOpen,
  Search,
  Calendar,
  Zap,
  Check,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  CheckCircle2,
  Clock,
  Filter
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useTrackedBooks } from '../../context/TrackedBookContext';
import { useEvaluation } from '../../context/EvaluationContext';
import { useHomework } from '../../context/HomeworkContext';
import { useMediaQuery } from '../../hooks/useMediaQuery';
import { toUUID } from '../../services/supabaseService';
import {
  isStandardOrMixedBook,
  isSubmissionMatchingBookTest,
  createCompositeTestKey,
  getSubmissionCompositeKey,
  sortItemsByBookOrder
} from '../../utils/testResolver';

const DAYS_LIST = [
  { key: 'Pzt', short: 'Pzt', long: 'Pazartesi', offset: 0 },
  { key: 'Sal', short: 'Sal', long: 'Salı', offset: 1 },
  { key: 'Çrş', short: 'Çrş', long: 'Çarşamba', offset: 2 },
  { key: 'Prş', short: 'Prş', long: 'Perşembe', offset: 3 },
  { key: 'Cum', short: 'Cum', long: 'Cuma', offset: 4 },
  { key: 'Cts', short: 'Cts', long: 'Cumartesi', offset: 5 },
  { key: 'Paz', short: 'Paz', long: 'Pazar', offset: 6 },
];

function getWeekMondayDate(weekOffset = 0) {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + (weekOffset * 7), 12, 0, 0);
  const dIdx = target.getDay();
  const mondayDiff = target.getDate() - (dIdx === 0 ? 6 : dIdx - 1);
  return new Date(target.getFullYear(), target.getMonth(), mondayDiff, 12, 0, 0);
}

function toYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function BookDistributorWizardModal({
  isOpen,
  onClose,
  studentId = null,
  studentName = 'Öğrenci',
  currentWeeklyProgram = [],
  weekOffset = 0,
  onApplyProgram, // (nextWeeklyArray, summaryMsg) => void | Promise<void>
  isDark: propIsDark = null
}) {
  const { isDark: themeIsDark } = useTheme();
  const isDark = propIsDark !== null ? propIsDark : themeIsDark;
  const isMobile = useMediaQuery('(max-width: 768px)');
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation() || {};
  const { homeworks = [] } = useHomework() || {};

  const [step, setStep] = useState(1); // 1: Kitap & Test Seçimi, 2: Gün & Tempo Ayarları, 3: Canlı Önizleme
  const [bookSearch, setBookSearch] = useState('');
  const [selectedBookId, setSelectedBookId] = useState('');
  const [selectedUnitFilter, setSelectedUnitFilter] = useState('all');
  const [onlyUnsolved, setOnlyUnsolved] = useState(true);
  const [skipAlreadyScheduled, setSkipAlreadyScheduled] = useState(true);
  const [maxTestsToPick, setMaxTestsToPick] = useState(10); // 'all' or number
  const [selectedDays, setSelectedDays] = useState(['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum']);
  const [testsPerDay, setTestsPerDay] = useState(2);
  const [minutesPerTest, setMinutesPerTest] = useState('30 dk');
  const [scheduleMode, setScheduleMode] = useState('dated'); // 'dated' (singleDate for current week) | 'weekly'
  const [isApplying, setIsApplying] = useState(false);

  // Filter standard/mixed physical & tracked books
  const standardBooks = useMemo(() => {
    const list = (books || []).filter(b => b && isStandardOrMixedBook(b));
    if (!bookSearch.trim()) return list;
    const q = bookSearch.toLocaleLowerCase('tr').trim();
    return list.filter(b =>
      String(b.title || '').toLocaleLowerCase('tr').includes(q) ||
      String(b.subject || '').toLocaleLowerCase('tr').includes(q) ||
      String(b.publisher || '').toLocaleLowerCase('tr').includes(q)
    );
  }, [books, bookSearch]);

  // Student's submissions index (both global submissions and embedded homework submissions)
  const studentSubs = useMemo(() => {
    if (!studentId) return [];
    const sidStr = String(studentId);
    const sidUuid = String(toUUID(sidStr) || '');
    const isMatchSt = (s) => {
      if (!s || s.status === 'in_progress' || s.status === 'draft') return false;
      const ss = String(s.studentId || s.student_id || s.user_id || s.userId || '');
      return ss === sidStr || (sidUuid && (ss === sidUuid || toUUID(ss) === sidUuid));
    };
    const res = (submissions || []).filter(isMatchSt);
    const seen = new Set(res.map(x => x.id).filter(Boolean));
    (homeworks || []).forEach(hw => {
      (hw?.submissions || []).forEach(sub => {
        if (sub && isMatchSt(sub) && !seen.has(sub.id)) {
          res.push(sub);
          if (sub.id) seen.add(sub.id);
        }
      });
    });
    return res;
  }, [studentId, submissions, homeworks]);

  // Existing scheduled test IDs in currentWeeklyProgram
  const existingScheduledTestIds = useMemo(() => {
    const set = new Set();
    (currentWeeklyProgram || []).forEach(dObj => {
      (dObj?.items || []).forEach(it => {
        if (!it) return;
        [it.testId, it.bookTestId, it.realTestId].forEach(id => {
          if (!id) return;
          const s = String(id);
          set.add(s);
          set.add(s.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, ''));
          const u = toUUID(s);
          if (u) set.add(u);
        });
      });
    });
    return set;
  }, [currentWeeklyProgram]);

  const selectedBook = useMemo(() => {
    return (books || []).find(b => String(b.id) === String(selectedBookId)) || null;
  }, [books, selectedBookId]);

  // Extract ordered tests for selected book with solved/scheduled metadata
  const bookAllTests = useMemo(() => {
    if (!selectedBook) return [];
    const bId = String(selectedBook.id);
    const bUuid = String(toUUID(bId) || '');
    const rawTests = (bookTests || []).filter(bt => {
      const btBId = String(bt.bookId || bt.book_id || '');
      return btBId === bId || (bUuid && (btBId === bUuid || toUUID(btBId) === bUuid));
    });

    // Deduplicate by subject/topic/name
    const dedupMap = new Map();
    rawTests.forEach(t => {
      const key = `${String(t.subjectId || t.subject_id || 'd')}_${String(t.topicId || t.topic_id || 'd')}_${String(t.name || t.title || '').trim().toLowerCase()}`;
      if (!dedupMap.has(key)) dedupMap.set(key, t);
    });
    const deduped = Array.from(dedupMap.values());

    // Resolve subjects & topics from book metadata
    const subjectsMap = new Map();
    const topicsMap = new Map();
    const rawSubs = selectedBook.subjects || selectedBook.raw_data?.subjects || [];
    rawSubs.forEach(s => {
      if (!s) return;
      subjectsMap.set(String(s.id), s);
      (s.topics || []).forEach(tp => {
        if (tp) topicsMap.set(String(tp.id), tp);
      });
    });

    const enriched = deduped.map(t => {
      const sObj = subjectsMap.get(String(t.subject_id || t.subjectId || ''));
      const tObj = topicsMap.get(String(t.topic_id || t.topicId || ''));
      const subjectName = sObj?.name || t.subjectName || t.subject || selectedBook.subject || 'Genel';
      const unitName = tObj?.name || t.topicName || t.unitName || t.unit || 'Genel Konu';
      const testTitle = t.name || t.title || 'Test';
      const qCount = Number(t.questionCount || t.question_count) || (t.answerKey ? Object.keys(t.answerKey).filter(k => k !== '__meta' && k !== 'meta').length : 12);

      const contextual = {
        ...t,
        bookId: selectedBook.id,
        bookTitle: selectedBook.title,
        subject: subjectName,
        subjectName,
        unit: unitName,
        unitName,
        testName: testTitle
      };

      const isSolved = studentSubs.some(sub => {
        const meta = (Array.isArray(sub.answers) ? sub.answers.find(a => a && a.type === 'metadata') : null) || sub.metadata || {};
        const subIds = [sub.testId, sub.test_id, sub.bookTestId, sub.realTestId, meta.testId, meta.bookTestId, meta.realTestId].filter(Boolean).map(String);
        const tid = String(t.id);
        const tidClean = tid.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        const tidUuid = String(toUUID(tid) || '');
        if (subIds.some(id => id === tid || id === tidClean || (tidUuid && id === tidUuid))) {
          return isSubmissionMatchingBookTest(sub, contextual, deduped, books);
        }
        const tComp = createCompositeTestKey(selectedBook.title, subjectName, unitName, testTitle);
        const sComp = getSubmissionCompositeKey(sub);
        if (tComp && sComp && tComp === sComp) return true;
        return isSubmissionMatchingBookTest(sub, contextual, deduped, books);
      });

      const tidStr = String(t.id);
      const tidClean = tidStr.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      const isAlreadyInProgram = existingScheduledTestIds.has(tidStr) || existingScheduledTestIds.has(tidClean);

      return {
        ...contextual,
        qCount,
        isSolved,
        isAlreadyInProgram
      };
    });

    return sortItemsByBookOrder(enriched, books, bookTests);
  }, [selectedBook, bookTests, books, studentSubs, existingScheduledTestIds]);

  // Distinct units/topics inside selected book
  const availableUnits = useMemo(() => {
    const map = new Map();
    bookAllTests.forEach(t => {
      const u = t.unit || 'Genel Konu';
      if (!map.has(u)) map.set(u, { name: u, total: 0, remaining: 0 });
      const entry = map.get(u);
      entry.total++;
      if (!t.isSolved) entry.remaining++;
    });
    return Array.from(map.values());
  }, [bookAllTests]);

  // Eligible tests after filtering
  const filteredCandidateTests = useMemo(() => {
    let list = bookAllTests;
    if (selectedUnitFilter !== 'all') {
      list = list.filter(t => t.unit === selectedUnitFilter);
    }
    if (onlyUnsolved) {
      list = list.filter(t => !t.isSolved);
    }
    if (skipAlreadyScheduled) {
      list = list.filter(t => !t.isAlreadyInProgram);
    }
    if (maxTestsToPick !== 'all' && Number(maxTestsToPick) > 0) {
      list = list.slice(0, Number(maxTestsToPick));
    }
    return list;
  }, [bookAllTests, selectedUnitFilter, onlyUnsolved, skipAlreadyScheduled, maxTestsToPick]);

  // Distribution Plan across Selected Days
  const distributionPlan = useMemo(() => {
    const orderedSelectedDays = DAYS_LIST.filter(d => selectedDays.includes(d.key));
    if (orderedSelectedDays.length === 0 || filteredCandidateTests.length === 0) return [];

    const monday = getWeekMondayDate(weekOffset);
    const dayBuckets = orderedSelectedDays.map(dMeta => {
      const dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + dMeta.offset, 12, 0, 0);
      return {
        dayKey: dMeta.key,
        dayLong: dMeta.long,
        ymd: toYMD(dt),
        dateLabel: dt.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }),
        tests: []
      };
    });

    let testIdx = 0;
    const perDayCap = Math.max(1, Number(testsPerDay) || 1);
    // Spread round-by-round up to capacity per day, or evenly if tests overflow
    for (let round = 0; round < perDayCap && testIdx < filteredCandidateTests.length; round++) {
      for (let dIdx = 0; dIdx < dayBuckets.length && testIdx < filteredCandidateTests.length; dIdx++) {
        dayBuckets[dIdx].tests.push(filteredCandidateTests[testIdx]);
        testIdx++;
      }
    }

    return dayBuckets.filter(b => b.tests.length > 0);
  }, [selectedDays, filteredCandidateTests, testsPerDay, weekOffset]);

  const totalScheduledTests = useMemo(() => distributionPlan.reduce((s, b) => s + b.tests.length, 0), [distributionPlan]);
  const totalScheduledQuestions = useMemo(
    () => distributionPlan.reduce((s, b) => s + b.tests.reduce((sq, t) => sq + (Number(t.qCount) || 0), 0), 0),
    [distributionPlan]
  );

  if (!isOpen) return null;

  const toggleDay = (dayKey) => {
    setSelectedDays(prev =>
      prev.includes(dayKey) ? prev.filter(k => k !== dayKey) : [...prev, dayKey]
    );
  };

  const handleApplyDistribution = async () => {
    if (!onApplyProgram || distributionPlan.length === 0 || isApplying) return;
    setIsApplying(true);
    try {
      const map = {};
      DAYS_LIST.forEach(d => { map[d.key] = []; });
      if (Array.isArray(currentWeeklyProgram)) {
        currentWeeklyProgram.forEach(dObj => {
          if (dObj?.day && map[dObj.day]) {
            map[dObj.day] = [...(dObj.items || [])];
          }
        });
      }

      const todayYMD = new Date().toISOString().slice(0, 10);
      distributionPlan.forEach(bucket => {
        bucket.tests.forEach(t => {
          const item = {
            id: `bk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            taskType: 'kitap',
            categoryType: 'kitap',
            isBookTask: true,
            bookId: t.bookId,
            bookName: t.bookTitle,
            bookTitle: t.bookTitle,
            testId: t.id,
            bookTestId: t.id,
            realTestId: t.id,
            subject: t.subject,
            unit: t.unit,
            unitTopic: t.unit,
            testName: t.testName,
            title: t.testName,
            topic: t.unit ? `${t.unit} — ${t.testName}` : t.testName,
            questionCount: String(t.qCount || 12),
            targetQuestionCount: Number(t.qCount || 12),
            hours: minutesPerTest,
            repeatType: scheduleMode === 'dated' ? 'none' : 'weekly',
            isRecurring: scheduleMode !== 'dated',
            singleDate: scheduleMode === 'dated' ? bucket.ymd : null,
            createdYMD: todayYMD,
            done: false,
            completed: false
          };
          map[bucket.dayKey].push(item);
        });
      });

      const nextWeekly = DAYS_LIST.map(d => ({ day: d.key, items: map[d.key] }));
      await onApplyProgram(nextWeekly, `${selectedBook?.title} (${totalScheduledTests} test dağıtıldı)`);
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  const textColor = isDark ? '#ffffff' : '#0f172a';
  const subColor = isDark ? '#94a3b8' : '#64748b';
  const cardBg = isDark ? 'rgba(26, 30, 54, 0.85)' : '#ffffff';

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: isDark ? 'rgba(3, 7, 18, 0.85)' : 'rgba(15, 23, 42, 0.68)',
      backdropFilter: 'blur(10px)',
      WebkitBackdropFilter: 'blur(10px)',
      zIndex: 99999,
      display: 'flex',
      alignItems: isMobile ? 'flex-end' : 'center',
      justifyContent: 'center',
      padding: isMobile ? 0 : '1rem'
    }}>
      <div style={{
        background: isDark ? 'linear-gradient(180deg, #131728 0%, #0d101d 100%)' : '#ffffff',
        borderRadius: isMobile ? '1.75rem 1.75rem 0 0' : '1.65rem',
        width: '100%',
        maxWidth: isMobile ? '100%' : 780,
        maxHeight: isMobile ? '94vh' : '91vh',
        border: isDark ? '1.5px solid rgba(6, 182, 212, 0.4)' : '1.5px solid #e2e8f0',
        boxShadow: '0 25px 70px rgba(0, 0, 0, 0.55)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        color: textColor
      }}>
        {/* Top Neon Hairline */}
        <div style={{ width: '100%', height: 3.5, background: 'linear-gradient(90deg, #06b6d4, #3b82f6, #10b981)' }} />

        {/* Header */}
        <div style={{
          padding: isMobile ? '0.9rem 1.15rem' : '1.2rem 1.6rem',
          borderBottom: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #f1f5f9',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 13,
              background: 'linear-gradient(135deg, #06b6d4, #2563eb)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              boxShadow: '0 4px 14px rgba(6, 182, 212, 0.35)'
            }}>
              <BookOpen size={20} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: isMobile ? '1.05rem' : '1.22rem', fontWeight: 900, fontFamily: "'Outfit', sans-serif" }}>
                Otomatik Kitap Yayılım Sihirbazı
              </h3>
              <span style={{ fontSize: '0.74rem', color: subColor, fontWeight: 650 }}>
                <strong>{studentName}</strong> için kalan testleri saniyeler içinde günlere dağıt
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              width: 36,
              height: 36,
              borderRadius: 99,
              border: 'none',
              background: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
              color: subColor,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* 3-Step Stepper */}
        <div style={{
          padding: isMobile ? '0.65rem 1.15rem' : '0.8rem 1.6rem',
          background: isDark ? 'rgba(0,0,0,0.22)' : '#f8fafc',
          borderBottom: isDark ? '1px solid rgba(255,255,255,0.06)' : '1px solid #edf2f7',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8
        }}>
          {[
            { num: 1, label: '1. Kitap & Ünite Seç' },
            { num: 2, label: '2. Gün & Tempo' },
            { num: 3, label: '3. Canlı Dağılım' },
          ].map((s, idx) => {
            const active = step === s.num;
            const done = step > s.num;
            return (
              <React.Fragment key={s.num}>
                <button
                  type="button"
                  onClick={() => {
                    if (s.num === 1) setStep(1);
                    else if (s.num === 2 && selectedBook) setStep(2);
                    else if (s.num === 3 && selectedBook && filteredCandidateTests.length > 0) setStep(3);
                  }}
                  style={{
                    padding: isMobile ? '0.35rem 0.65rem' : '0.42rem 0.95rem',
                    borderRadius: 99,
                    border: active ? '1.5px solid #06b6d4' : (done ? '1.5px solid #10b981' : '1px solid transparent'),
                    background: active ? 'linear-gradient(135deg, #06b6d4, #2563eb)' : (done ? 'rgba(16,185,129,0.16)' : (isDark ? 'rgba(255,255,255,0.05)' : '#ffffff')),
                    color: active ? '#ffffff' : (done ? '#10b981' : subColor),
                    fontSize: isMobile ? '0.7rem' : '0.78rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap'
                  }}
                >
                  {done ? '✓ ' : ''}{s.label}
                </button>
                {idx < 2 && <div style={{ flex: 1, height: 2, background: done ? '#10b981' : (isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0') }} />}
              </React.Fragment>
            );
          })}
        </div>

        {/* Body */}
        <div style={{
          padding: isMobile ? '1rem 1.15rem 1.4rem' : '1.25rem 1.6rem',
          overflowY: 'auto',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: '1.1rem'
        }}>
          {/* STEP 1: BOOK & UNIT SELECTION */}
          {step === 1 && (
            <>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: subColor }} />
                <input
                  value={bookSearch}
                  onChange={e => setBookSearch(e.target.value)}
                  placeholder="Kitap adı, yayın veya ders ara..."
                  style={{
                    width: '100%',
                    padding: '0.72rem 1rem 0.72rem 2.4rem',
                    borderRadius: 12,
                    border: isDark ? '1.5px solid rgba(255,255,255,0.16)' : '1.5px solid #cbd5e1',
                    background: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                    color: textColor,
                    fontSize: '0.88rem',
                    boxSizing: 'border-box',
                    outline: 'none'
                  }}
                />
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(0, 1fr))',
                gap: '0.7rem',
                maxHeight: 240,
                overflowY: 'auto',
                paddingRight: 4
              }}>
                {standardBooks.map(book => {
                  const isSel = String(book.id) === String(selectedBookId);
                  const countTests = (bookTests || []).filter(bt => String(bt.bookId || bt.book_id) === String(book.id)).length;
                  return (
                    <button
                      key={book.id}
                      type="button"
                      onClick={() => {
                        setSelectedBookId(book.id);
                        setSelectedUnitFilter('all');
                      }}
                      style={{
                        textAlign: 'left',
                        padding: '0.8rem 0.95rem',
                        borderRadius: 14,
                        border: isSel ? '2px solid #06b6d4' : (isDark ? '1px solid rgba(255,255,255,0.09)' : '1.5px solid #e2e8f0'),
                        background: isSel ? 'rgba(6, 182, 212, 0.14)' : cardBg,
                        color: textColor,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 900, fontSize: '0.86rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          📖 {book.title}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: subColor, marginTop: 2 }}>
                          {book.subject || 'Genel'} {book.publisher ? `• ${book.publisher}` : ''} • {countTests} Test
                        </div>
                      </div>
                      {isSel && <CheckCircle2 size={18} color="#06b6d4" style={{ flexShrink: 0 }} />}
                    </button>
                  );
                })}
              </div>

              {selectedBook && (
                <div style={{
                  padding: '0.95rem 1.1rem',
                  borderRadius: 15,
                  background: isDark ? 'rgba(6, 182, 212, 0.08)' : '#f0fdfa',
                  border: '1.5px solid rgba(6, 182, 212, 0.3)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                    <span style={{ fontWeight: 900, fontSize: '0.86rem', color: '#06b6d4' }}>
                      🎯 {selectedBook.title} — Filtre &amp; Test Seçimi
                    </span>
                    <span style={{ fontSize: '0.74rem', fontWeight: 800, color: '#10b981' }}>
                      Dağıtılacak: {filteredCandidateTests.length} Test
                    </span>
                  </div>

                  {/* Unit Filter */}
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1.4fr 1fr', gap: 8 }}>
                    <select
                      value={selectedUnitFilter}
                      onChange={e => setSelectedUnitFilter(e.target.value)}
                      style={{
                        padding: '0.6rem 0.85rem',
                        borderRadius: 10,
                        border: isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid #cbd5e1',
                        background: isDark ? '#0f172a' : '#ffffff',
                        color: textColor,
                        fontSize: '0.82rem',
                        fontWeight: 700
                      }}
                    >
                      <option value="all">Tüm Üniteler / Fasiküller ({bookAllTests.length} Test)</option>
                      {availableUnits.map(u => (
                        <option key={u.name} value={u.name}>
                          {u.name} ({u.remaining} Kalan / {u.total} Toplam)
                        </option>
                      ))}
                    </select>

                    <select
                      value={maxTestsToPick}
                      onChange={e => setMaxTestsToPick(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                      style={{
                        padding: '0.6rem 0.85rem',
                        borderRadius: 10,
                        border: isDark ? '1px solid rgba(255,255,255,0.16)' : '1px solid #cbd5e1',
                        background: isDark ? '#0f172a' : '#ffffff',
                        color: textColor,
                        fontSize: '0.82rem',
                        fontWeight: 700
                      }}
                    >
                      {[5, 10, 14, 20, 30].map(n => (
                        <option key={n} value={n}>Sıradaki İlk {n} Testi Seç</option>
                      ))}
                      <option value="all">Uygun Tüm Testleri Seç</option>
                    </select>
                  </div>

                  {/* Smart Filters */}
                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.76rem', fontWeight: 700 }}>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                      <input type="checkbox" checked={onlyUnsolved} onChange={e => setOnlyUnsolved(e.target.checked)} />
                      <span>Sadece çözülmemiş kalan testler</span>
                    </label>
                    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                      <input type="checkbox" checked={skipAlreadyScheduled} onChange={e => setSkipAlreadyScheduled(e.target.checked)} />
                      <span>Bu hafta programda olanları atla</span>
                    </label>
                  </div>
                </div>
              )}
            </>
          )}

          {/* STEP 2: DAYS & PACE */}
          {step === 2 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                  <label style={{ fontSize: '0.74rem', fontWeight: 900, color: '#06b6d4', textTransform: 'uppercase' }}>
                    Hangi Günlere Dağıtılsın?
                  </label>
                  <div style={{ display: 'flex', gap: 5 }}>
                    {[
                      { label: 'Hafta İçi (5 Gün)', days: ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum'] },
                      { label: 'Pzt–Cts (6 Gün)', days: ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts'] },
                      { label: 'Tüm Hafta', days: ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts', 'Paz'] },
                    ].map(p => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => setSelectedDays(p.days)}
                        style={{
                          padding: '3px 9px',
                          borderRadius: 99,
                          border: '1px solid rgba(6,182,212,0.35)',
                          background: 'rgba(6,182,212,0.1)',
                          color: '#06b6d4',
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
                  {DAYS_LIST.map(d => {
                    const active = selectedDays.includes(d.key);
                    return (
                      <button
                        key={d.key}
                        type="button"
                        onClick={() => toggleDay(d.key)}
                        style={{
                          padding: '0.65rem 0.25rem',
                          borderRadius: 12,
                          border: active ? '2px solid #06b6d4' : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1.5px solid #cbd5e1'),
                          background: active ? 'linear-gradient(135deg, #06b6d4, #2563eb)' : cardBg,
                          color: active ? '#ffffff' : textColor,
                          fontWeight: 900,
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '0.9rem' }}>
                {/* Günde Kaç Test */}
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 900, color: subColor, display: 'block', marginBottom: 6 }}>
                    GÜNDE KAÇ TEST VERİLSİN?
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                    {[1, 2, 3, 4].map(n => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setTestsPerDay(n)}
                        style={{
                          padding: '0.6rem 0',
                          borderRadius: 11,
                          border: testsPerDay === n ? '2px solid #10b981' : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1.5px solid #cbd5e1'),
                          background: testsPerDay === n ? 'rgba(16,185,129,0.2)' : cardBg,
                          color: testsPerDay === n ? '#10b981' : textColor,
                          fontWeight: 900,
                          fontSize: '0.88rem',
                          cursor: 'pointer'
                        }}
                      >
                        {n} Test
                      </button>
                    ))}
                  </div>
                </div>

                {/* Test Başına Tahmini Süre */}
                <div>
                  <label style={{ fontSize: '0.74rem', fontWeight: 900, color: subColor, display: 'block', marginBottom: 6 }}>
                    TEST BAŞINA TAHMİNİ SÜRE
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                    {['20 dk', '30 dk', '45 dk'].map(dur => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setMinutesPerTest(dur)}
                        style={{
                          padding: '0.6rem 0',
                          borderRadius: 11,
                          border: minutesPerTest === dur ? '2px solid #6366f1' : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1.5px solid #cbd5e1'),
                          background: minutesPerTest === dur ? 'rgba(99,102,241,0.2)' : cardBg,
                          color: minutesPerTest === dur ? '#818cf8' : textColor,
                          fontWeight: 900,
                          fontSize: '0.84rem',
                          cursor: 'pointer'
                        }}
                      >
                        {dur}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Tarih / Tekrar Modu */}
              <div style={{
                padding: '0.85rem 1rem',
                borderRadius: 14,
                background: isDark ? 'rgba(0,0,0,0.28)' : '#f8fafc',
                border: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #e2e8f0'
              }}>
                <label style={{ fontSize: '0.72rem', fontWeight: 900, color: subColor, display: 'block', marginBottom: 6 }}>
                  PROGRAM TÜRÜ
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    onClick={() => setScheduleMode('dated')}
                    style={{
                      padding: '0.65rem 0.75rem',
                      borderRadius: 11,
                      border: scheduleMode === 'dated' ? '2px solid #06b6d4' : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1'),
                      background: scheduleMode === 'dated' ? 'rgba(6,182,212,0.16)' : cardBg,
                      color: textColor,
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontWeight: 900, fontSize: '0.82rem', color: scheduleMode === 'dated' ? '#06b6d4' : textColor }}>
                      📅 Bu Haftaya Tarihli Dağıt (Önerilen)
                    </div>
                    <div style={{ fontSize: '0.68rem', color: subColor, marginTop: 2 }}>
                      Her test sadece o gün görünür; yapılmazsa Telafi Havuzuna geçer.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScheduleMode('weekly')}
                    style={{
                      padding: '0.65rem 0.75rem',
                      borderRadius: 11,
                      border: scheduleMode === 'weekly' ? '2px solid #8b5cf6' : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #cbd5e1'),
                      background: scheduleMode === 'weekly' ? 'rgba(139,92,246,0.16)' : cardBg,
                      color: textColor,
                      textAlign: 'left',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontWeight: 900, fontSize: '0.82rem', color: scheduleMode === 'weekly' ? '#a855f7' : textColor }}>
                      🔁 Sabit Haftalık Plan
                    </div>
                    <div style={{ fontSize: '0.68rem', color: subColor, marginTop: 2 }}>
                      Seçilen günlerde tekrarlayan görev olarak kalır.
                    </div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: LIVE DISTRIBUTION PREVIEW */}
          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div style={{
                padding: '0.85rem 1.1rem',
                borderRadius: 14,
                background: 'rgba(16, 185, 129, 0.12)',
                border: '1.5px solid rgba(16, 185, 129, 0.35)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8
              }}>
                <span style={{ fontWeight: 900, fontSize: '0.88rem', color: '#10b981' }}>
                  ⚡ {totalScheduledTests} Test · {distributionPlan.length} Güne Dağıtılıyor
                </span>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: textColor }}>
                  Toplam ~{totalScheduledQuestions} Soru
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {distributionPlan.map(bucket => {
                  const dayQ = bucket.tests.reduce((s, t) => s + (Number(t.qCount) || 0), 0);
                  return (
                    <div
                      key={bucket.dayKey}
                      style={{
                        background: cardBg,
                        borderRadius: 14,
                        border: isDark ? '1px solid rgba(255,255,255,0.09)' : '1.5px solid #e2e8f0',
                        padding: '0.75rem 1rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ fontWeight: 900, fontSize: '0.88rem', color: '#06b6d4' }}>
                          📅 {bucket.dayLong} {scheduleMode === 'dated' ? `(${bucket.dateLabel})` : ''}
                        </span>
                        <span style={{ fontSize: '0.72rem', fontWeight: 800, color: subColor }}>
                          {bucket.tests.length} Test • {dayQ} Soru
                        </span>
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {bucket.tests.map(t => (
                          <span
                            key={t.id}
                            style={{
                              padding: '4px 9px',
                              borderRadius: 8,
                              background: isDark ? 'rgba(6, 182, 212, 0.14)' : '#ecfeff',
                              border: '1px solid rgba(6, 182, 212, 0.3)',
                              fontSize: '0.74rem',
                              fontWeight: 700,
                              color: textColor
                            }}
                          >
                            🎯 {t.testName} <span style={{ color: '#06b6d4', fontWeight: 900 }}>({t.qCount}s)</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Footer */}
        <div style={{
          padding: isMobile ? '0.85rem 1.15rem 1.05rem' : '1.05rem 1.6rem',
          borderTop: isDark ? '1px solid rgba(255,255,255,0.08)' : '1px solid #f1f5f9',
          display: 'flex',
          gap: '0.75rem',
          background: isDark ? 'rgba(15, 18, 32, 0.96)' : '#ffffff'
        }}>
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(s => s - 1)}
              style={{
                flex: 1,
                padding: '0.82rem',
                borderRadius: 12,
                border: 'none',
                background: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
                color: textColor,
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6
              }}
            >
              <ArrowLeft size={16} /> Geri
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: '0.82rem',
                borderRadius: 12,
                border: 'none',
                background: isDark ? 'rgba(255,255,255,0.08)' : '#f1f5f9',
                color: subColor,
                fontWeight: 800,
                cursor: 'pointer'
              }}
            >
              Vazgeç
            </button>
          )}

          {step < 3 ? (
            <button
              type="button"
              disabled={!selectedBook || filteredCandidateTests.length === 0 || (step === 2 && selectedDays.length === 0)}
              onClick={() => setStep(s => s + 1)}
              style={{
                flex: 2,
                padding: '0.82rem',
                borderRadius: 12,
                border: 'none',
                background: selectedBook && filteredCandidateTests.length > 0 && (step !== 2 || selectedDays.length > 0)
                  ? 'linear-gradient(135deg, #06b6d4, #2563eb)'
                  : (isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'),
                color: selectedBook && filteredCandidateTests.length > 0 ? '#ffffff' : subColor,
                fontWeight: 900,
                cursor: selectedBook && filteredCandidateTests.length > 0 ? 'pointer' : 'not-allowed',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6
              }}
            >
              <span>Devam Et ({filteredCandidateTests.length} Test)</span>
              <ArrowRight size={16} />
            </button>
          ) : (
            <button
              type="button"
              disabled={distributionPlan.length === 0 || isApplying}
              onClick={handleApplyDistribution}
              style={{
                flex: 2,
                padding: '0.85rem',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: '#ffffff',
                fontWeight: 900,
                fontSize: '0.92rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                boxShadow: '0 6px 20px rgba(16, 185, 129, 0.38)'
              }}
            >
              <Zap size={17} fill="#ffffff" />
              <span>⚡ {totalScheduledTests} Testi Programa Dağıt</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
