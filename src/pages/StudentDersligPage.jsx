import React, { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  BookOpen,
  CheckCircle2,
  Clock,
  PlayCircle,
  Search,
  ChevronDown,
  ChevronRight,
  Layers,
  Target,
  Sparkles,
  FileQuestion,
  Check,
  Headphones,
  PlusCircle,
  Eye,
  Compass
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useQuestionBank } from '../context/QuestionBankContext';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useEvaluation } from '../context/EvaluationContext';
import { toUUID } from '../services/supabaseService';
import { isExamBook } from '../utils/testResolver';
import { PageShell, PageHeader, StatCard, EmptyState } from '../components/v2';
import Modal from '../components/ui/Modal';
import { showToast } from '../components/ui/Toast';
import { DERSLIG_5_OVERVIEW_URL, DERSLIG_5_SUBJECTS } from '../data/derslig5Curriculum';

const STOPWORDS = new Set([
  've', 'ile', 'veya', 'icin', 'için', 'olan', 'bolum', 'bölüm', 'tema', 'temasi', 'teması',
  'unite', 'ünite', 'genel', 'icerik', 'içerik', 'icerikler', 'içerikler', 'calisma', 'çalışma',
  'calismalari', 'çalışmaları', 'maarif', 'model', 'konu', 'kavram', 'islemleri', 'işlemleri',
  'basit', 'temel', 'sinif', 'sınıf', 'arastirma', 'araştırma', 'sureci', 'süreci'
]);

function normalizeTr(str = '') {
  return String(str || '')
    .toLowerCase()
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractKeywords(str = '') {
  const norm = normalizeTr(str);
  if (!norm) return [];
  return norm
    .split(' ')
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
}

function canonicalSubjectKey(raw = '') {
  const n = normalizeTr(raw);
  if (!n) return '';
  if (n.includes('turkce') || n.includes('paragraf')) return 'turkce';
  if (n.includes('matematik') || n.includes('geometri')) return 'matematik';
  if (n.includes('fen')) return 'fen-bilimleri';
  if (n.includes('sosyal') || n.includes('inkilap')) return 'sosyal-bilgiler';
  if (n.includes('ingilizce') || n.includes('english') || n.includes('yabanci dil')) return 'ingilizce';
  if (n.includes('din') || n.includes('ahlak')) return 'din-kulturu';
  return n;
}

function scoreMatch(keywords, candidateText) {
  if (!keywords.length || !candidateText) return 0;
  const hay = normalizeTr(candidateText);
  if (!hay) return 0;
  let hits = 0;
  for (const kw of keywords) {
    if (hay.includes(kw)) hits += 1;
  }
  return hits;
}

function topicStorageKey(studentId) {
  return `etest_derslig5_progress_${studentId || 'guest'}`;
}

export default function StudentDersligPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { users = [] } = useUser();
  const { data: curData } = useCurriculum();
  const { questions: allQuestions = [] } = useQuestionBank();
  const { books = [], bookTests = [] } = useTrackedBooks() || {};
  const { submissions = [] } = useEvaluation();

  const isTeacherPreview = currentUser?.role === 'teacher' || currentUser?.role === 'admin';
  const studentMembers = useMemo(() => (users || []).filter((u) => u.role === 'student'), [users]);

  const [selectedStudentId, setSelectedStudentId] = useState(() => {
    if (currentUser?.role === 'student') return currentUser.id;
    try {
      return localStorage.getItem('etest_selected_student_id') || '';
    } catch {
      return '';
    }
  });

  const activeStudent = useMemo(() => {
    if (currentUser?.role === 'student') return currentUser;
    if (selectedStudentId) {
      const found = studentMembers.find((s) => String(s.id) === String(selectedStudentId));
      if (found) return found;
    }
    return studentMembers[0] || currentUser;
  }, [currentUser, selectedStudentId, studentMembers]);

  const studentId = activeStudent?.id || currentUser?.id;

  const [topicStatusMap, setTopicStatusMap] = useState(() => {
    try {
      const saved = localStorage.getItem(topicStorageKey(studentId));
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Reload progress when switching preview student
  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(topicStorageKey(studentId));
      setTopicStatusMap(saved ? JSON.parse(saved) : {});
    } catch {
      setTopicStatusMap({});
    }
  }, [studentId]);

  const updateTopicStatus = useCallback(
    (topicKey, nextStatus) => {
      setTopicStatusMap((prev) => {
        const next = { ...prev };
        if (!nextStatus) delete next[topicKey];
        else next[topicKey] = nextStatus;
        try {
          localStorage.setItem(topicStorageKey(studentId), JSON.stringify(next));
        } catch {}
        return next;
      });
    },
    [studentId]
  );

  const [selectedSubjectId, setSelectedSubjectId] = useState(DERSLIG_5_SUBJECTS[0].id);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'studied' | 'with_tests'
  const [collapsedUnits, setCollapsedUnits] = useState({});
  const [practiceModalTarget, setPracticeModalTarget] = useState(null);

  // Build curriculum lookup maps once
  const curMaps = useMemo(() => {
    const grades = new Map();
    const subjects = new Map();
    const units = new Map();
    const topics = new Map();
    (curData?.grades || []).forEach((g) => grades.set(String(g.id), g));
    (curData?.subjects || []).forEach((s) => subjects.set(String(s.id), s));
    (curData?.units || []).forEach((u) => units.set(String(u.id), u));
    (curData?.topics || []).forEach((t) => topics.set(String(t.id), t));
    return { grades, subjects, units, topics };
  }, [curData]);

  // Index completed submissions for active student
  const solvedMap = useMemo(() => {
    const map = new Map();
    const sIdStr = String(studentId || '');
    const sUuidStr = toUUID(sIdStr);
    (submissions || []).forEach((sub) => {
      if (!sub || sub.status === 'in_progress' || sub.status === 'draft') return;
      const subSid = String(sub.studentId || sub.userId || sub.student_id || '');
      if (sIdStr && subSid !== sIdStr && subSid !== sUuidStr && toUUID(subSid) !== sUuidStr) return;

      [sub.testId, sub.realTestId, sub.bookTestId, sub.id].forEach((id) => {
        if (!id) return;
        const raw = String(id);
        const clean = raw.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
        if (!map.has(raw)) map.set(raw, sub);
        if (!map.has(clean)) map.set(clean, sub);
        const u = toUUID(clean || raw);
        if (u && !map.has(u)) map.set(u, sub);
      });
    });
    return map;
  }, [submissions, studentId]);

  const getSolvedForTest = useCallback(
    (testId) => {
      if (!testId) return null;
      const raw = String(testId);
      const clean = raw.replace(/^bt_/, '').replace(/^q_/, '').replace(/^tbt_/, '');
      return solvedMap.get(raw) || solvedMap.get(clean) || solvedMap.get(toUUID(clean || raw)) || null;
    },
    [solvedMap]
  );

  // Prepare searchable pool of QuestionBank tests (5. Sınıf or unspecified grade) + 5. Sınıf Tracked Book tests
  const practicePool = useMemo(() => {
    const items = [];

    // 1. Question Bank items (directly playable at /quiz/:id)
    (allQuestions || []).forEach((q) => {
      if (!q || !q.id) return;
      const isRem =
        q.isRemedialTest ||
        q.isRemedial ||
        q.isTeacherRemedial ||
        q.type === 'remedial' ||
        q.type === 'remedialTest' ||
        q.sourceType === 'pdfSlicerRemedial' ||
        /telafi/i.test(q.title || q.name || '');
      if (isRem) return;

      const gObj = curMaps.grades.get(String(q.gradeId || ''));
      const gradeStr = String(gObj?.name || q.grade || '').trim();
      if (gradeStr && !gradeStr.includes('5')) return;

      const sObj = curMaps.subjects.get(String(q.subjectId || ''));
      const uObj = curMaps.units.get(String(q.unitId || ''));
      const tObj = curMaps.topics.get(String(q.topicId || ''));

      const subjName = sObj?.name || q.subject || '';
      const unitName = uObj?.name || q.unit || '';
      const topicName = tObj?.name || q.topic || '';
      const title = q.title || q.name || topicName || 'Soru Bankası Testi';

      items.push({
        kind: 'question_bank',
        id: q.id,
        title,
        subjectKey: canonicalSubjectKey(subjName || title),
        subjectName: subjName,
        unitName,
        topicName,
        questionCount: q.questionCount || q.questionsList?.length || q.totalQuestions || 10,
        searchBlob: `${subjName} ${unitName} ${topicName} ${title}`,
        route: `/quiz/${q.id}?studentId=${studentId || ''}`
      });
    });

    // 2. Tracked Book tests for 5. Sınıf books (directly playable at /book-quiz/:id)
    const booksById = new Map();
    (books || []).forEach((b) => {
      if (!b || isExamBook(b)) return;
      const titleStr = String(b.title || '');
      const gradeMatch = titleStr.match(/\b([5-9]|1[0-2])\.\s*sınıf/i);
      const bGrade = b.grade ? String(b.grade) : gradeMatch?.[1] || '';
      if (bGrade && !bGrade.includes('5')) return;
      booksById.set(String(b.id), b);
      const bu = toUUID(b.id);
      if (bu) booksById.set(bu, b);
    });

    (bookTests || []).forEach((bt) => {
      if (!bt || !bt.id) return;
      const bId = String(bt.bookId || bt.book_id || '');
      const book = booksById.get(bId) || booksById.get(toUUID(bId));
      if (!book) return;

      let subjName = bt.subject || bt.subjectName || '';
      let topicName = bt.unit || bt.unitName || bt.topicName || '';
      if ((!subjName || !topicName) && Array.isArray(book.subjects)) {
        for (const s of book.subjects) {
          if (!s || s.__meta) continue;
          if (bt.subjectId && String(s.id) === String(bt.subjectId)) subjName = s.name;
          for (const tp of s.topics || []) {
            if (bt.topicId && String(tp.id) === String(bt.topicId)) {
              subjName = subjName || s.name;
              topicName = tp.name;
            }
          }
        }
      }

      const testTitle = bt.name || bt.title || 'Kitap Testi';
      items.push({
        kind: 'book_test',
        id: bt.id,
        title: testTitle,
        bookTitle: book.title,
        subjectKey: canonicalSubjectKey(subjName || book.title),
        subjectName: subjName || book.subject || '',
        unitName: topicName,
        topicName,
        questionCount: bt.questionCount || 20,
        searchBlob: `${book.title} ${subjName} ${topicName} ${testTitle}`,
        route: `/book-quiz/${bt.id}?studentId=${studentId || ''}`
      });
    });

    return items;
  }, [allQuestions, curMaps, books, bookTests, studentId]);

  const resolveTestsForNode = useCallback(
    (subjectId, unitName, topicName = '') => {
      const sameSubject = practicePool.filter((item) => item.subjectKey === subjectId);
      if (sameSubject.length === 0) {
        return { exactTests: [], unitTests: [], subjectTests: [] };
      }

      const topicKw = extractKeywords(topicName);
      const unitKw = extractKeywords(unitName.replace(/^bölüm\s*\d+\s*:\s*/i, ''));
      const topicNorm = normalizeTr(topicName);

      const exactTests = [];
      const unitTests = [];
      const seen = new Set();

      sameSubject.forEach((item) => {
        const itemTopicNorm = normalizeTr(item.topicName || item.title);
        const isExactTopic =
          topicName &&
          ((topicNorm && itemTopicNorm && (itemTopicNorm.includes(topicNorm) || topicNorm.includes(itemTopicNorm))) ||
            (topicKw.length > 0 && scoreMatch(topicKw, item.topicName || item.title) >= Math.min(2, topicKw.length)));

        if (isExactTopic) {
          seen.add(String(item.id));
          exactTests.push(item);
          return;
        }

        if (unitKw.length > 0 && scoreMatch(unitKw, item.searchBlob) >= 1) {
          seen.add(String(item.id));
          unitTests.push(item);
        }
      });

      const subjectTests = sameSubject.filter((it) => !seen.has(String(it.id))).slice(0, 12);
      return { exactTests, unitTests, subjectTests };
    },
    [practicePool]
  );

  // Aggregate counts across all 6 subjects
  const subjectStats = useMemo(() => {
    let totalTopics = 0;
    let totalUnits = 0;
    let totalStudied = 0;
    const perSubject = {};

    DERSLIG_5_SUBJECTS.forEach((subj) => {
      let sTopics = 0;
      let sUnits = 0;
      let sStudied = 0;
      subj.themes.forEach((theme) => {
        theme.units.forEach((u) => {
          sUnits += 1;
          u.topics.forEach((tp, idx) => {
            sTopics += 1;
            const key = `${u.id}__${idx}`;
            if (topicStatusMap[key] === 'studied') sStudied += 1;
          });
        });
      });
      totalTopics += sTopics;
      totalUnits += sUnits;
      totalStudied += sStudied;
      perSubject[subj.id] = { totalTopics: sTopics, totalUnits: sUnits, studiedCount: sStudied };
    });

    return { totalTopics, totalUnits, totalStudied, perSubject };
  }, [topicStatusMap]);

  const currentSubject = useMemo(
    () => DERSLIG_5_SUBJECTS.find((s) => s.id === selectedSubjectId) || DERSLIG_5_SUBJECTS[0],
    [selectedSubjectId]
  );

  // Next unstudied topic spotlight for active subject
  const nextRecommendedTopic = useMemo(() => {
    for (const theme of currentSubject.themes) {
      for (const unit of theme.units) {
        for (let idx = 0; idx < unit.topics.length; idx++) {
          const topicKey = `${unit.id}__${idx}`;
          if (topicStatusMap[topicKey] !== 'studied') {
            return {
              subject: currentSubject,
              theme,
              unit,
              topic: unit.topics[idx],
              topicKey,
              matches: resolveTestsForNode(currentSubject.id, unit.name, unit.topics[idx])
            };
          }
        }
      }
    }
    return null;
  }, [currentSubject, topicStatusMap, resolveTestsForNode]);

  const handleOpenDerslig = (url, topicKey = null, label = '') => {
    if (topicKey && topicStatusMap[topicKey] !== 'studied') {
      updateTopicStatus(topicKey, 'studying');
    }
    window.open(url, '_blank', 'noopener,noreferrer');
    showToast(
      `${label ? `"${label}" için ` : ''}Derslig açıldı. Konuyu çalışınca "Çalıştım" işaretleyip soru çözebilirsiniz!`,
      'info'
    );
  };

  const handleOpenPracticeModal = (subject, theme, unit, topicName = '', topicKey = null) => {
    const matches = resolveTestsForNode(subject.id, unit.name, topicName);
    const primaryPool = matches.exactTests.length > 0 ? matches.exactTests : matches.unitTests;
    if (primaryPool.length === 1 && !isTeacherPreview) {
      navigate(primaryPool[0].route, { state: { from: '/student/derslig' } });
      return;
    }
    setPracticeModalTarget({
      subject,
      theme,
      unit,
      topicName,
      topicKey,
      matches
    });
  };

  const searchNorm = normalizeTr(searchQuery);

  const visibleThemes = useMemo(() => {
    return currentSubject.themes
      .map((theme) => {
        const units = theme.units
          .map((unit) => {
            const unitMatch = !searchNorm || normalizeTr(`${theme.name} ${unit.name}`).includes(searchNorm);
            const enrichedTopics = unit.topics
              .map((topicName, idx) => {
                const topicKey = `${unit.id}__${idx}`;
                const status = topicStatusMap[topicKey] || 'pending';
                const matches = resolveTestsForNode(currentSubject.id, unit.name, topicName);
                const readyCount = matches.exactTests.length + matches.unitTests.length;
                return {
                  topicName,
                  topicKey,
                  status,
                  matches,
                  readyCount
                };
              })
              .filter((t) => {
                if (searchNorm && !unitMatch && !normalizeTr(t.topicName).includes(searchNorm)) return false;
                if (statusFilter === 'pending' && t.status === 'studied') return false;
                if (statusFilter === 'studied' && t.status !== 'studied') return false;
                if (statusFilter === 'with_tests' && t.readyCount === 0) return false;
                return true;
              });

            if (enrichedTopics.length === 0) return null;
            const unitStudiedCount = unit.topics.filter((_, idx) => topicStatusMap[`${unit.id}__${idx}`] === 'studied').length;
            return {
              ...unit,
              enrichedTopics,
              unitStudiedCount
            };
          })
          .filter(Boolean);

        if (units.length === 0) return null;
        return { ...theme, units };
      })
      .filter(Boolean);
  }, [currentSubject, searchNorm, statusFilter, topicStatusMap, resolveTestsForNode]);

  const jumpUnits = useMemo(() => {
    const arr = [];
    visibleThemes.forEach((th) => {
      th.units.forEach((u) => arr.push({ id: u.id, name: u.name, done: u.unitStudiedCount, total: u.topics.length }));
    });
    return arr;
  }, [visibleThemes]);

  const toggleUnit = (unitId) => {
    setCollapsedUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  const scrollToUnit = (unitId) => {
    setCollapsedUnits((prev) => ({ ...prev, [unitId]: false }));
    setTimeout(() => {
      const el = document.getElementById(`derslig-unit-${unitId}`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const progressPct = subjectStats.totalTopics > 0
    ? Math.round((subjectStats.totalStudied / subjectStats.totalTopics) * 100)
    : 0;

  const subjectPoolCount = useMemo(
    () => practicePool.filter((it) => it.subjectKey === currentSubject.id).length,
    [practicePool, currentSubject.id]
  );

  return (
    <PageShell maxWidth="max-w-7xl">
      <div className="flex flex-col gap-5 pb-12">
        {/* Teacher / Admin Student Preview Switcher */}
        {isTeacherPreview && studentMembers.length > 0 && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)]/90 px-3.5 py-2">
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-extrabold text-indigo-500">
              <Eye size={14} />
              Öğrenci Önizleme:
            </span>
            <select
              value={activeStudent?.id || ''}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                try {
                  localStorage.setItem('etest_selected_student_id', e.target.value);
                } catch {}
              }}
              className="min-w-0 flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-xs font-semibold text-[var(--color-text)] outline-none focus:border-indigo-500"
            >
              {studentMembers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.className ? `(${s.className})` : ''}
                </option>
              ))}
            </select>
          </div>
        )}

        <PageHeader
          title="Derslig 5. Sınıf · Konu Çalış & Soru Çöz"
          subtitle="Türkiye Yüzyılı Maarif Modeli • Önce Derslig'de konuyu çalış, hemen ardından Soru Bankasından çöz"
          icon="🎓"
          iconGradient="from-indigo-500 via-violet-500 to-cyan-500"
          backTo="/student-v2"
          backLabel="Ana Sayfa"
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={DERSLIG_5_OVERVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-300 transition hover:bg-indigo-500/20"
              >
                <ExternalLink size={14} /> Derslig 5. Sınıf ↗
              </a>
              <button
                type="button"
                onClick={() => navigate('/study-room')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs transition hover:brightness-110"
              >
                <Headphones size={14} /> Çalışma Odası
              </button>
            </div>
          }
        />

        {/* 4 KPI StatCards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <StatCard
            label="5. Sınıf Müfredatı"
            value={`${DERSLIG_5_SUBJECTS.length} Ders`}
            subtext={`${subjectStats.totalUnits} Bölüm • ${subjectStats.totalTopics} Alt Başlık`}
            icon={<BookOpen size={18} />}
            tone="indigo"
          />
          <StatCard
            label="Çalışılan Alt Başlık"
            value={`${subjectStats.totalStudied} / ${subjectStats.totalTopics}`}
            subtext={`Genel ilerleme %${progressPct}`}
            icon={<CheckCircle2 size={18} />}
            tone="emerald"
            progressPct={progressPct}
          />
          <StatCard
            label={`${currentSubject.name} Hazır Test`}
            value={`${subjectPoolCount} Test`}
            subtext="Soru Bankası + 5. Sınıf Kitapları"
            icon={<FileQuestion size={18} />}
            tone="sky"
          />
          <StatCard
            label="Çalışma Adımı"
            value="2 Adım"
            subtext="1. Derslig Anlatım → 2. Soru Çöz"
            icon={<Sparkles size={18} />}
            tone="rose"
          />
        </div>

        {/* Subject Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {DERSLIG_5_SUBJECTS.map((subj) => {
            const isSel = subj.id === currentSubject.id;
            const st = subjectStats.perSubject[subj.id] || { totalTopics: 0, studiedCount: 0, totalUnits: 0 };
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => setSelectedSubjectId(subj.id)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border p-3 text-left transition-all ${
                  isSel
                    ? `border-transparent bg-gradient-to-r ${subj.gradient} text-white shadow-md`
                    : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-indigo-400/50'
                }`}
              >
                <span className="text-xl leading-none shrink-0">{subj.emoji}</span>
                <div className="min-w-0 flex-1">
                  <div className={`truncate text-xs sm:text-sm font-black ${isSel ? 'text-white' : 'text-[var(--color-text)]'}`}>
                    {subj.name}
                  </div>
                  <div className={`text-[10px] font-bold ${isSel ? 'text-white/85' : 'text-[var(--color-text-muted)]'}`}>
                    {st.totalUnits} Bölüm · {st.studiedCount}/{st.totalTopics}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quick Continue Recommended Subtopic Spotlight */}
        {nextRecommendedTopic && (
          <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-600/12 via-violet-600/10 to-cyan-600/10 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 shadow-sm">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <Target size={20} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md bg-indigo-600 text-white">
                    Sıradaki Alt Başlık
                  </span>
                  <span className="text-[11px] font-bold text-[var(--color-text-muted)] truncate">
                    {nextRecommendedTopic.theme.name} › {nextRecommendedTopic.unit.name}
                  </span>
                </div>
                <h3 className="m-0 mt-1 text-sm sm:text-base font-black text-[var(--color-text)] truncate">
                  {nextRecommendedTopic.topic}
                </h3>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  handleOpenDerslig(
                    nextRecommendedTopic.unit.url,
                    nextRecommendedTopic.topicKey,
                    nextRecommendedTopic.topic
                  )
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
              >
                <ExternalLink size={13} /> 1. Derslig&apos;de Çalış
              </button>
              <button
                type="button"
                onClick={() => {
                  updateTopicStatus(nextRecommendedTopic.topicKey, 'studied');
                  showToast(`"${nextRecommendedTopic.topic}" çalışıldı olarak işaretlendi!`, 'success');
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/12 px-3 py-2 text-xs font-extrabold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20"
              >
                <Check size={13} /> Çalıştım
              </button>
              <button
                type="button"
                onClick={() =>
                  handleOpenPracticeModal(
                    nextRecommendedTopic.subject,
                    nextRecommendedTopic.theme,
                    nextRecommendedTopic.unit,
                    nextRecommendedTopic.topic,
                    nextRecommendedTopic.topicKey
                  )
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
              >
                <PlayCircle size={14} /> 2. Soru Bankasından Çöz
              </button>
            </div>
          </div>
        )}

        {/* Filter, Search & Section Quick-Jump Bar */}
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`${currentSubject.name} içinde bölüm veya alt başlık ara...`}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] text-[var(--color-text)] text-xs sm:text-sm font-bold outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex bg-[var(--color-surface-hover)] border border-[var(--color-border)] p-1 rounded-xl">
                {[
                  { id: 'all', label: 'Tümü' },
                  { id: 'pending', label: 'Bekleyen' },
                  { id: 'studied', label: 'Çalıştım' },
                  { id: 'with_tests', label: 'Hazır Testli' }
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                      statusFilter === f.id ? 'bg-indigo-600 text-white' : 'text-[var(--color-text-muted)]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <a
                href={currentSubject.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] px-3 py-1.5 text-xs font-extrabold text-[var(--color-text)] hover:border-indigo-400"
              >
                <ExternalLink size={13} /> {currentSubject.name} Derslig
              </a>
            </div>
          </div>

          {jumpUnits.length >= 2 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-[var(--color-border)]">
              <span className="inline-flex items-center gap-1 text-[11px] font-black text-[var(--color-text-muted)] shrink-0 pr-1">
                <Compass size={12} className="text-indigo-500" /> Bölümler:
              </span>
              {jumpUnits.map((ju) => (
                <button
                  key={ju.id}
                  type="button"
                  onClick={() => scrollToUnit(ju.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] px-2.5 py-1 text-[11px] font-extrabold text-[var(--color-text)] whitespace-nowrap hover:border-indigo-400"
                >
                  <span className="max-w-[190px] truncate">{ju.name}</span>
                  <span className="rounded-md bg-[var(--color-surface-hover)] px-1.5 py-0.5 text-[10px] text-[var(--color-text-muted)]">
                    {ju.done}/{ju.total}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Theme -> Bölüm -> Alt Başlıklar List */}
        {visibleThemes.length === 0 ? (
          <EmptyState
            icon="🔍"
            title="Eşleşen Alt Başlık Bulunamadı"
            description="Arama metnini veya durum filtresini sıfırlayarak tüm bölüm ve alt başlıkları görebilirsiniz."
            actionLabel="Filtreleri Temizle"
            onAction={() => {
              setSearchQuery('');
              setStatusFilter('all');
            }}
          />
        ) : (
          <div className="flex flex-col gap-5">
            {visibleThemes.map((theme) => (
              <section key={theme.id} className="flex flex-col gap-3">
                <div className="flex items-center gap-2 px-1">
                  <Layers size={16} className="text-indigo-500 shrink-0" />
                  <h2 className="m-0 text-sm sm:text-base font-black text-[var(--color-text)]">
                    {theme.name}
                  </h2>
                </div>

                {theme.units.map((unit) => {
                  const isOpen = collapsedUnits[unit.id] !== true;
                  const unitMatches = resolveTestsForNode(currentSubject.id, unit.name, '');
                  const unitTestCount = unitMatches.unitTests.length + unitMatches.exactTests.length;

                  return (
                    <div
                      key={unit.id}
                      id={`derslig-unit-${unit.id}`}
                      className="rounded-3xl border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden shadow-xs scroll-mt-4"
                    >
                      {/* Bölüm Header */}
                      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--color-surface-hover)]/75 px-4 sm:px-5 py-3.5 border-b border-[var(--color-border)]">
                        <button
                          type="button"
                          onClick={() => toggleUnit(unit.id)}
                          className="flex flex-1 cursor-pointer items-center gap-2.5 text-left min-w-0"
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-500/12 text-indigo-500">
                            {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </span>
                          <div className="min-w-0">
                            <h3 className="m-0 truncate text-sm sm:text-base font-black text-[var(--color-text)]">
                              {unit.name}
                            </h3>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[var(--color-text-muted)]">
                              <span>⏱️ {unit.hours} Saat</span>
                              <span>· {unit.topics.length} Alt Başlık</span>
                              <span>· {unit.unitStudiedCount}/{unit.topics.length} Çalışıldı</span>
                            </div>
                          </div>
                        </button>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <a
                            href={unit.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => showToast(`"${unit.name}" Derslig'de açılıyor...`, 'info')}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/12 px-3 py-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                          >
                            <ExternalLink size={13} /> Derslig Bölüm
                          </a>
                          <button
                            type="button"
                            onClick={() => handleOpenPracticeModal(currentSubject, theme, unit, '', null)}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/12 px-3 py-1.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20"
                          >
                            <PlayCircle size={13} />
                            Bölüm Testleri {unitTestCount > 0 ? `(${unitTestCount})` : ''}
                          </button>
                        </div>
                      </div>

                      {/* Alt Başlıklar List */}
                      {isOpen && (
                        <div className="p-3.5 sm:p-4 flex flex-col gap-2">
                          {unit.enrichedTopics.map((item, idx) => {
                            const isStudied = item.status === 'studied';
                            const isStudying = item.status === 'studying';

                            return (
                              <div
                                key={item.topicKey}
                                className={`flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 rounded-2xl border p-3 transition ${
                                  isStudied
                                    ? 'border-emerald-500/35 bg-emerald-500/5'
                                    : isStudying
                                    ? 'border-amber-500/35 bg-amber-500/5'
                                    : 'border-[var(--color-border)] bg-[var(--color-bg)]/50 hover:border-indigo-400/50'
                                }`}
                              >
                                <div className="flex items-start sm:items-center gap-3 min-w-0">
                                  <button
                                    type="button"
                                    onClick={() => updateTopicStatus(item.topicKey, isStudied ? null : 'studied')}
                                    title={isStudied ? 'Çalışıldı işaretini kaldır' : 'Çalışıldı olarak işaretle'}
                                    className={`flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-xs font-black transition ${
                                      isStudied
                                        ? 'bg-emerald-500 text-white'
                                        : isStudying
                                        ? 'bg-amber-500 text-white'
                                        : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-emerald-500'
                                    }`}
                                  >
                                    {isStudied ? <Check size={14} /> : isStudying ? <Clock size={13} /> : idx + 1}
                                  </button>

                                  <div className="min-w-0">
                                    <div className="text-xs sm:text-sm font-extrabold text-[var(--color-text)]">
                                      {item.topicName}
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                                      {isStudied ? (
                                        <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-emerald-600 dark:text-emerald-300">
                                          ✓ Konu Çalışıldı
                                        </span>
                                      ) : isStudying ? (
                                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-amber-600 dark:text-amber-300">
                                          ⏳ Derslig&apos;de Çalışılıyor
                                        </span>
                                      ) : (
                                        <span className="text-[var(--color-text-muted)]">Henüz çalışılmadı</span>
                                      )}

                                      {item.matches.exactTests.length > 0 ? (
                                        <span className="rounded-md bg-indigo-500/12 px-2 py-0.5 text-indigo-600 dark:text-indigo-300">
                                          🎯 {item.matches.exactTests.length} Doğrudan Test
                                        </span>
                                      ) : item.matches.unitTests.length > 0 ? (
                                        <span className="rounded-md bg-sky-500/12 px-2 py-0.5 text-sky-600 dark:text-sky-300">
                                          📚 {item.matches.unitTests.length} Bölüm Testi
                                        </span>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 justify-end shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleOpenDerslig(unit.url, item.topicKey, item.topicName)}
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-300 hover:bg-sky-500/20"
                                  >
                                    <ExternalLink size={12} /> 1. Derslig&apos;de Çalış
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      updateTopicStatus(item.topicKey, isStudied ? null : 'studied');
                                      if (!isStudied) {
                                        showToast(`"${item.topicName}" tamamlandı! Şimdi soru bankasından çözebilirsiniz.`, 'success');
                                      }
                                    }}
                                    className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition ${
                                      isStudied
                                        ? 'border-emerald-500 bg-emerald-500 text-white'
                                        : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-emerald-500 hover:text-emerald-500'
                                    }`}
                                  >
                                    <Check size={12} /> {isStudied ? 'Çalışıldı' : 'Çalıştım'}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleOpenPracticeModal(
                                        currentSubject,
                                        theme,
                                        unit,
                                        item.topicName,
                                        item.topicKey
                                      )
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
                                  >
                                    <PlayCircle size={13} /> 2. Soru Çöz
                                    {item.readyCount > 0 ? ` (${item.readyCount})` : ''}
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </section>
            ))}
          </div>
        )}
      </div>

      {/* Practice Launcher Modal */}
      <Modal
        isOpen={Boolean(practiceModalTarget)}
        onClose={() => setPracticeModalTarget(null)}
        title={practiceModalTarget?.topicName || practiceModalTarget?.unit?.name || 'Soru Çöz'}
        subtitle={
          practiceModalTarget
            ? `${practiceModalTarget.subject.name} • ${practiceModalTarget.unit.name}`
            : ''
        }
        icon={FileQuestion}
        iconGradient="from-indigo-500 to-violet-600"
        maxWidth="max-w-2xl"
        footer={
          practiceModalTarget && (
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <button
                type="button"
                onClick={() =>
                  handleOpenDerslig(
                    practiceModalTarget.unit.url,
                    practiceModalTarget.topicKey,
                    practiceModalTarget.topicName || practiceModalTarget.unit.name
                  )
                }
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs font-extrabold text-sky-600 dark:text-sky-300"
              >
                <ExternalLink size={13} /> Derslig&apos;de Tekrar Et
              </button>
              <div className="flex items-center gap-2">
                {isTeacherPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeModalTarget(null);
                      navigate('/questions');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs font-extrabold text-indigo-600 dark:text-indigo-300"
                  >
                    <PlusCircle size={13} /> Soru Bankasına Git
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setPracticeModalTarget(null)}
                  className="cursor-pointer rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-bold text-[var(--color-text)]"
                >
                  Kapat
                </button>
              </div>
            </div>
          )
        }
      >
        {practiceModalTarget && (() => {
          const { exactTests = [], unitTests = [], subjectTests = [] } = practiceModalTarget.matches || {};
          const renderTestGroup = (groupTitle, items) => {
            if (!items.length) return null;
            return (
              <div className="flex flex-col gap-2">
                <h4 className="m-0 text-xs font-black uppercase tracking-wider text-[var(--color-text-muted)]">
                  {groupTitle}
                </h4>
                {items.map((item) => {
                  const solvedSub = getSolvedForTest(item.id);
                  const scorePct =
                    solvedSub?.scorePercentage ??
                    solvedSub?.score ??
                    (solvedSub?.correctCount !== undefined && item.questionCount > 0
                      ? Math.round((solvedSub.correctCount / item.questionCount) * 100)
                      : null);

                  return (
                    <div
                      key={`${item.kind}_${item.id}`}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-hover)] p-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-black ${
                              item.kind === 'question_bank'
                                ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            }`}
                          >
                            {item.kind === 'question_bank' ? 'Soru Bankası' : 'Kitap Testi'}
                          </span>
                          {item.bookTitle && (
                            <span className="truncate text-[11px] font-bold text-[var(--color-text-muted)]">
                              {item.bookTitle}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 text-xs sm:text-sm font-extrabold text-[var(--color-text)] truncate">
                          {item.title}
                        </div>
                        <div className="mt-0.5 text-[11px] font-bold text-[var(--color-text-muted)]">
                          📝 {item.questionCount} Soru
                          {item.topicName ? ` · ${item.topicName}` : ''}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {solvedSub && scorePct !== null && (
                          <span className="rounded-lg bg-emerald-500/15 px-2.5 py-1 text-xs font-black text-emerald-600 dark:text-emerald-300">
                            %{scorePct}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const url = item.route;
                            setPracticeModalTarget(null);
                            navigate(url, { state: { from: '/student/derslig' } });
                          }}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:brightness-110"
                        >
                          <PlayCircle size={14} /> {solvedSub ? 'İncele / Çöz' : 'Testi Başlat'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          };

          const hasAnyMatch = exactTests.length > 0 || unitTests.length > 0 || subjectTests.length > 0;

          return (
            <div className="flex flex-col gap-4">
              {exactTests.length === 0 && unitTests.length === 0 && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                  Bu alt başlık için henüz doğrudan etiketlenmiş bir Soru Bankası testi bulunamadı.
                  {subjectTests.length > 0
                    ? ' Aşağıda aynı dersteki hazır testleri çözebilir veya Çalışma Odasında kendi soru hedefinizi başlatabilirsiniz.'
                    : ' Soru Bankasından bu konu adıyla test eklediğinizde burada otomatik olarak listelenir.'}
                </div>
              )}

              {renderTestGroup('🎯 Konuyla Tam Eşleşen Testler', exactTests)}
              {renderTestGroup('📚 Aynı Bölüm / Ünite Testleri', unitTests)}
              {renderTestGroup(`📖 ${practiceModalTarget.subject.name} Havuzundaki Diğer Testler`, subjectTests)}

              {!hasAnyMatch && (
                <div className="flex flex-wrap items-center justify-center gap-2 py-4">
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeModalTarget(null);
                      navigate('/study-room');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-extrabold text-white"
                  >
                    <Headphones size={14} /> Çalışma Odasında Çöz
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeModalTarget(null);
                      navigate('/student/books');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-4 py-2 text-xs font-extrabold text-[var(--color-text)]"
                  >
                    <BookOpen size={14} /> Kitaplarıma Git
                  </button>
                </div>
              )}
            </div>
          );
        })()}
      </Modal>
    </PageShell>
  );
}
