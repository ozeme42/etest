import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookHeart,
  BookMarked,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Compass,
  GraduationCap,
  HelpCircle,
  Lightbulb,
  PencilRuler,
  Plus,
  Rocket,
  Sparkles,
  Target,
  Timer,
  Trophy
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useCoaching } from '../context/CoachingContext';
import { useReading } from '../context/ReadingContext';
import { useTheme } from '../context/ThemeContext';
import { useStudentBooks } from '../features/student-books/hooks/useStudentBooks';
import AddBookModal from '../features/student-books/components/AddBookModal';
import SetupStep1Subjects from '../features/student-setup/SetupStep1Subjects';
import SetupStep2Books from '../features/student-setup/SetupStep2Books';
import SetupStep3Reading from '../features/student-setup/SetupStep3Reading';
import SetupStep4Schedule from '../features/student-setup/SetupStep4Schedule';
import { DAYS, normalizeWeeklyProgram } from '../utils/programHelpers';
import {
  resolveStudentGradeInfo,
  buildGradeCurriculumTree,
  treeToTopicPool,
  SUBJECT_PALETTE
} from '../utils/studentCurriculumHelpers';
import './StudentSetupWizardPage.css';

const SECTIONS = [
  { id: 'rehber', short: 'Rehber', long: 'Rehber', icon: Compass },
  { id: 'dersler', short: 'Dersler', long: 'Sınıf & Dersler', icon: GraduationCap },
  { id: 'kitaplar', short: 'Kitaplar', long: 'Soru Bankaları', icon: BookOpen },
  { id: 'okuma', short: 'Okuma', long: 'Okuma Kitapları', icon: BookMarked },
  { id: 'program', short: 'Program', long: 'Çalışma Programı', icon: CalendarDays }
];

const START_CARD_META = {
  dersler: {
    icon: GraduationCap,
    tone: 'is-indigo',
    title: 'Sınıfını ve derslerini seçebilirsin',
    text: 'Sınıfını seçersen okul dersleri ve konuları hazır önerilir; istersen kendi dersini de yazabilirsin.',
    cta: 'Derslere göz at'
  },
  kitaplar: {
    icon: BookOpen,
    tone: 'is-sky',
    title: 'Soru bankalarını kolayca ekleyebilirsin',
    text: 'Kamerayla içindekileri çekebilir, metinden yapıştırabilir ya da derslerini seçip tek tıkla oluşturabilirsin.',
    cta: 'Kitaplara göz at'
  },
  okuma: {
    icon: BookHeart,
    tone: 'is-emerald',
    title: 'Okuma kitaplarını ekleyebilirsin',
    text: 'Bir kitap ekleyip Okuma sayfasında sayfa sayfa takibini yapabilirsin.',
    cta: 'Okumaya göz at'
  },
  program: {
    icon: CalendarDays,
    tone: 'is-amber',
    title: 'Haftalık planını oluşturabilirsin',
    text: 'Derslerin ve kitapların hazırsa otomatik plan oluşturup dilediğin gibi düzenleyebilirsin.',
    cta: 'Plana göz at'
  }
};

const START_CARD_ORDER = ['dersler', 'kitaplar', 'okuma', 'program'];

const GUIDE_CHAPTERS = [
  {
    id: 'kitaplar',
    tone: 'is-sky',
    icon: BookOpen,
    title: 'Soru bankası ekle, test çöz',
    lead: 'Kitaplarını ekleyip her testte nerede olduğunu kolayca görebilirsin.',
    tips: [
      'Kitaplarım sayfasında “Kitap Ekle” diyerek soru bankanı tanımlayabilirsin.',
      'Bir testi çözdüğünde doğru, yanlış ve boş sayıların otomatik kaydedilir.',
      'Kitap detayındaki Odak Modu ile sıradaki testini kolayca bulabilirsin.',
      'İstersen PDF’ten soru kırpabilir veya optik sonucunu fotoğrafla ekleyebilirsin.'
    ],
    action: { label: 'Kitaplarıma git', to: '/student/books' }
  },
  {
    id: 'program',
    tone: 'is-indigo',
    icon: CalendarDays,
    title: 'Çalışma programını takip et',
    lead: 'Günlük görevlerini, rutinlerini ve haftalık planını tek yerde görebilirsin.',
    tips: [
      'Programım sayfasında bugünün görevlerini işaretleyerek ilerleyebilirsin.',
      'İstersen yeni görev, rutin veya şablon ekleyebilirsin.',
      'Kitap Dağıt ile kitaplarındaki testleri günlere kolayca bölebilirsin.',
      'Haftalık planını istersen yazdırabilir veya aylık görünümü inceleyebilirsin.'
    ],
    action: { label: 'Programıma git', to: '/student/program' }
  },
  {
    id: 'hatalar',
    tone: 'is-rose',
    icon: Target,
    title: 'Hatalarını ve boşlarını tekrar et',
    lead: 'Yanlış veya boş bıraktığın soruları tekrar ederek konuları pekiştirebilirsin.',
    tips: [
      'Yanlış ve boş bıraktığın sorular Hatalarım sayfasında birikir.',
      'Yanlışlarını aralıklı tekrarla çalışarak eksik konuları pekiştirebilirsin.',
      'Hata sebeplerini inceleyip hangi konulara dönmen gerektiğini görebilirsin.'
    ],
    action: { label: 'Hatalarıma bak', to: '/student/wrong-answers' }
  },
  {
    id: 'okuma',
    tone: 'is-emerald',
    icon: BookHeart,
    title: 'Kitap okuma alışkanlığı kazan',
    lead: 'Okuduğun kitapları sayfa sayfa takip edebilir, okuma serini koruyabilirsin.',
    tips: [
      'Okuma sayfasında kitabını açıp kaldığın sayfayı kaydedebilirsin.',
      'Günlük okuma planını oluşturup ilerlemeni takip edebilirsin.',
      'Bitirdiğin kitaplar okuma kütüphanende birikir.'
    ],
    action: { label: 'Okuma sayfama git', to: '/student/reading' }
  },
  {
    id: 'hedefler',
    tone: 'is-amber',
    icon: Trophy,
    title: 'Hedeflerini ve gelişimini takip et',
    lead: 'Kendine hedefler koyabilir, ders bazlı gelişimini grafiklerde izleyebilirsin.',
    tips: [
      'Hedefler & Takvim sayfasında hedeflerini ve takvimini düzenleyebilirsin.',
      'Gelişimim sayfasında sonuçlarını ve gelişim grafiklerini inceleyebilirsin.',
      'Denemelerim sayfasında deneme sonuçlarını takip edebilirsin.'
    ],
    action: { label: 'Hedefler & takvim', to: '/student/goals' },
    secondary: [{ label: 'Gelişimim', to: '/student/gelisim' }]
  },
  {
    id: 'dersler',
    tone: 'is-teal',
    icon: PencilRuler,
    title: 'Derslerini ve konularını takip et',
    lead: 'Okulunda işlediğin haftalık konuları takip edebilir, ders özetleri ve konu planlarından faydalanabilirsin.',
    tips: [
      'Derslerim sayfasında okulunda işlediğin haftalık konuları görebilirsin.',
      'Konu Takibim ile konuları adım adım ilerletebilirsin.',
      'Ders Özetleri sayfasından konu özetlerine göz atabilirsin.'
    ],
    action: { label: 'Derslerim', to: '/student/dersler' },
    secondary: [{ label: 'Ders özetleri', to: '/student/summaries' }]
  },
  {
    id: 'odak',
    tone: 'is-violet',
    icon: Timer,
    title: 'Odaklanarak çalış, destek al',
    lead: 'İstersen zamanlayıcıyla odaklanabilir, koçun varsa notlarını tek yerden görebilirsin.',
    tips: [
      'Çalışma Odası’nda odak sayacını başlatıp bir görev seçebilirsin.',
      'Kütüphanendeki bir testi seçip doğrudan odada çözebilirsin.',
      'Koçluk Dosyam’da koç notlarını ve deneme kayıtlarını görebilirsin.'
    ],
    action: { label: 'Çalışma odasına git', to: '/study-room' },
    secondary: [{ label: 'Koçluk dosyam', to: '/my-coaching' }]
  }
];

const FALLBACK_GRADES = [
  { id: 'grade_5', name: '5. Sınıf' },
  { id: 'grade_6', name: '6. Sınıf' },
  { id: 'grade_7', name: '7. Sınıf' },
  { id: 'grade_8', name: '8. Sınıf' }
];

const makeItemId = (prefix = 'wiz') =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export default function StudentSetupWizardPage() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { users = [], updateUser } = useUser();
  const { data: curData } = useCurriculum();
  const { getCoachingProfileForStudent, saveCoachingProfile } = useCoaching();
  const { books: readingBooks = [], addBooksBulk } = useReading();
  const { fontScale, setFontScale } = useTheme();
  const { displayedBooks = [], saveNewBook } = useStudentBooks();

  const activeStudent = useMemo(() => {
    if (!currentUser) return null;
    return (users || []).find((u) => String(u.id) === String(currentUser.id)) || currentUser;
  }, [currentUser, users]);

  const coachingProfile = useMemo(
    () => (activeStudent?.id ? getCoachingProfileForStudent(activeStudent.id) : null),
    [activeStudent?.id, getCoachingProfileForStudent]
  );

  const gradeOptions = useMemo(() => {
    const dbGrades = Array.isArray(curData?.grades) ? curData.grades : [];
    return dbGrades.length > 0 ? dbGrades : FALLBACK_GRADES;
  }, [curData?.grades]);

  const resolvedGrade = useMemo(
    () => resolveStudentGradeInfo(activeStudent, gradeOptions),
    [activeStudent, gradeOptions]
  );

  const [activeTab, setActiveTab] = useState('rehber');
  const tabsWrapRef = useRef(null);
  const [selectedGradeId, setSelectedGradeId] = useState(resolvedGrade?.gradeObj?.id || '');
  const [gradeSavedNotice, setGradeSavedNotice] = useState('');
  const [topicPoolDraft, setTopicPoolDraft] = useState([]);
  const [poolFeedback, setPoolFeedback] = useState('');
  const [isAddBookModalOpen, setIsAddBookModalOpen] = useState(false);
  const [addBookModalMode, setAddBookModalMode] = useState('quick');
  const [selectedBookSubjects, setSelectedBookSubjects] = useState([]);
  const [bookFeedback, setBookFeedback] = useState('');
  const [readingFeedback, setReadingFeedback] = useState('');
  const [selectedDays, setSelectedDays] = useState(['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum', 'Cts']);
  const [tasksPerDay, setTasksPerDay] = useState(2);
  const [includeReadingDaily, setIncludeReadingDaily] = useState(true);
  const [studyStartHour, setStudyStartHour] = useState('17:00');
  const [replaceExistingSchedule, setReplaceExistingSchedule] = useState(true);
  const [draftWeekly, setDraftWeekly] = useState([]);
  const [isSavingAll, setIsSavingAll] = useState(false);
  const [scheduleFeedback, setScheduleFeedback] = useState('');

  useEffect(() => {
    if (resolvedGrade?.gradeObj?.id) setSelectedGradeId(resolvedGrade.gradeObj.id);
  }, [resolvedGrade?.gradeObj?.id]);

  const activeGradeInfo = useMemo(() => {
    const matched = gradeOptions.find((g) => String(g.id) === String(selectedGradeId));
    if (matched) {
      return resolveStudentGradeInfo({ ...activeStudent, gradeId: matched.id, grade: matched.name }, gradeOptions);
    }
    return resolvedGrade;
  }, [gradeOptions, selectedGradeId, activeStudent, resolvedGrade]);

  const gradeTree = useMemo(
    () => buildGradeCurriculumTree(activeGradeInfo, curData, []),
    [activeGradeInfo, curData]
  );

  const hydratedStudentIdRef = useRef(null);
  useEffect(() => {
    if (!activeStudent?.id) return;
    if (hydratedStudentIdRef.current !== activeStudent.id && coachingProfile) {
      hydratedStudentIdRef.current = activeStudent.id;
      const existing = Array.isArray(coachingProfile.topicPool) ? coachingProfile.topicPool : [];
      setTopicPoolDraft(existing);
    }
  }, [activeStudent?.id, coachingProfile]);

  useEffect(() => {
    if (topicPoolDraft.length > 0 && selectedBookSubjects.length === 0) {
      setSelectedBookSubjects(topicPoolDraft.slice(0, 4).map((s) => s.name));
    }
  }, [topicPoolDraft, selectedBookSubjects.length]);

  const persistTopicPool = async (nextPool, feedbackMsg) => {
    setTopicPoolDraft(nextPool);
    if (!activeStudent?.id || !saveCoachingProfile) return;
    await saveCoachingProfile({ ...(coachingProfile || {}), studentId: activeStudent.id, topicPool: nextPool });
    if (feedbackMsg) setPoolFeedback(feedbackMsg);
  };

  const handleSelectGrade = async (gradeObj) => {
    setSelectedGradeId(gradeObj.id);
    if (activeStudent?.id && updateUser) {
      await updateUser(activeStudent.id, { gradeId: gradeObj.id, grade: gradeObj.name, className: gradeObj.name });
    }
    setPoolFeedback(`${gradeObj.name} seçildi. İstersen aşağıdan okul derslerini ekleyebilir veya kendi derslerini oluşturabilirsin.`);
    setGradeSavedNotice(`${gradeObj.name} kaydedildi`);
  };

  const handleLoadGradeCurriculum = async () => {
    if (gradeTree.length === 0) {
      const names = ['Türkçe', 'Matematik', 'Fen Bilimleri', 'Sosyal Bilgiler', 'İngilizce', 'Din Kültürü'];
      const next = names.map((name, idx) => ({
        id: `pool_${idx}_${Date.now()}`,
        name,
        color: SUBJECT_PALETTE[idx % SUBJECT_PALETTE.length],
        topics: []
      }));
      await persistTopicPool(next, 'Temel ders listesi eklendi.');
      return;
    }
    const nextPool = treeToTopicPool(gradeTree, topicPoolDraft);
    await persistTopicPool(nextPool, `${nextPool.length} ders ve sınıf konuları yüklendi.`);
  };

  const handleLoadSingleGradeSubject = async (subjEntry) => {
    if (!subjEntry) return;
    const exists = topicPoolDraft.some((s) => s.name.toLowerCase() === subjEntry.name.toLowerCase());
    if (exists) {
      setPoolFeedback(`"${subjEntry.name}" zaten listende ekli.`);
      return;
    }
    const [converted] = treeToTopicPool([subjEntry], topicPoolDraft);
    if (!converted) return;
    const colored = { ...converted, color: SUBJECT_PALETTE[topicPoolDraft.length % SUBJECT_PALETTE.length] };
    await persistTopicPool([...topicPoolDraft, colored], `"${subjEntry.name}" dersi (${colored.topics?.length || 0} konu) eklendi.`);
  };

  const handleClearAllSubjects = async () => {
    setSelectedBookSubjects([]);
    await persistTopicPool([], 'Tüm dersler ve konular temizlendi.');
  };

  const handleAddCustomSubject = async (name) => {
    if (topicPoolDraft.some((s) => s.name.toLowerCase() === name.toLowerCase())) {
      setPoolFeedback('Bu ders zaten listende var.');
      return;
    }
    const next = [
      ...topicPoolDraft,
      { id: makeItemId('subj'), name, color: SUBJECT_PALETTE[topicPoolDraft.length % SUBJECT_PALETTE.length], topics: [] }
    ];
    await persistTopicPool(next, `"${name}" dersi eklendi.`);
  };

  const handleBulkAddTopics = async (subjIdx, rawText, unitName) => {
    const targetSubj = topicPoolDraft[subjIdx];
    if (!targetSubj) return;
    const lines = String(rawText || '').split(/\r?\n|;/).map((l) => l.trim()).filter(Boolean);
    const existing = new Set((targetSubj.topics || []).map((t) => String(t.name).toLowerCase()));
    const added = [];
    lines.forEach((line, i) => {
      if (!existing.has(line.toLowerCase())) {
        existing.add(line.toLowerCase());
        added.push({ id: `${makeItemId('tp')}_${i}`, name: line, unitName: unitName.trim() || 'Konularım', status: 'Devam Ediyor' });
      }
    });
    if (added.length === 0) {
      setPoolFeedback('Yazdığın konular bu derste zaten ekli.');
      return;
    }
    const next = topicPoolDraft.map((s, i) => (i === subjIdx ? { ...s, topics: [...(s.topics || []), ...added] } : s));
    await persistTopicPool(next, `${targetSubj.name} dersine ${added.length} konu eklendi.`);
  };

  const generateAutoSchedule = () => {
    const activeDays = selectedDays.length > 0 ? selectedDays : ['Pzt', 'Sal', 'Çrş', 'Prş', 'Cum'];
    const queue = [];
    const maxTopics = Math.max(1, ...topicPoolDraft.map((s) => (s.topics || []).length));
    for (let tIdx = 0; tIdx < Math.min(maxTopics, 12); tIdx += 1) {
      topicPoolDraft.forEach((subj) => {
        const tp = (subj.topics || [])[tIdx];
        const book = displayedBooks.find((b) =>
          (b.subjects || []).some((bs) => String(bs.name).toLowerCase().includes(subj.name.toLowerCase()))
        );
        if (tp) {
          queue.push({ subject: subj.name, topic: tp.name, unitName: tp.unitName || '', type: 'konu', title: `${subj.name}: ${tp.name}`, duration: 35, bookId: book?.id || '', bookTitle: book?.title || '' });
          if (book) {
            queue.push({ subject: subj.name, topic: tp.name, unitName: tp.unitName || '', type: 'soru', title: `${book.title} · ${tp.name} Testi`, duration: 30, targetQuestions: 20, bookId: book.id, bookTitle: book.title });
          }
        } else if (tIdx === 0) {
          queue.push({ subject: subj.name, topic: `${subj.name} Tekrarı`, type: book ? 'soru' : 'konu', title: book ? `${book.title} · Soru Çözümü` : `${subj.name} Tekrarı`, duration: 35, targetQuestions: book ? 20 : undefined, bookId: book?.id || '', bookTitle: book?.title || '' });
        }
      });
    }
    if (queue.length === 0) {
      ['Türkçe', 'Matematik', 'Fen Bilimleri', 'İngilizce'].forEach((n) => queue.push({ subject: n, topic: 'Genel Tekrar', type: 'konu', title: `${n} Çalışması`, duration: 35 }));
    }

    const baseWeekly = DAYS.map((d) => ({ day: d.key, items: [] }));
    const [startH, startM] = (studyStartHour || '17:00').split(':').map((n) => Number(n) || 0);
    const activeRead = readingBooks.find((b) => b.status === 'reading') || readingBooks[0] || null;
    const fmt = (m) => `${String(Math.floor((m / 60) % 24)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
    let qCursor = 0;

    activeDays.forEach((dayKey) => {
      const entry = baseWeekly.find((d) => d.day === dayKey);
      let cursorMin = startH * 60 + startM;
      for (let slot = 0; slot < Number(tasksPerDay); slot += 1) {
        const tpl = queue[qCursor % queue.length];
        qCursor += 1;
        const dur = tpl.duration || 35;
        entry.items.push({ id: makeItemId(`w_${dayKey}`), ...tpl, day: dayKey, startTime: fmt(cursorMin), endTime: fmt(cursorMin + dur), completed: false, sourceType: 'setup_wizard' });
        cursorMin += dur + 10;
      }
      if (includeReadingDaily) {
        entry.items.push({ id: makeItemId(`r_${dayKey}`), subject: 'Kitap Okuma', topic: activeRead ? `${activeRead.title} (20 sayfa)` : 'Günlük Okuma', type: 'okuma', title: activeRead ? `${activeRead.title} · Okuma` : 'Günlük Kitap Okuma (20 dk)', duration: 20, day: dayKey, startTime: fmt(cursorMin), endTime: fmt(cursorMin + 20), completed: false, sourceType: 'setup_wizard' });
      }
    });

    setDraftWeekly(baseWeekly);
    setScheduleFeedback('Haftalık program önizlemesi oluşturuldu.');
  };

  useEffect(() => {
    if (activeTab === 'program' && draftWeekly.length === 0) generateAutoSchedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleFinishAndSave = async () => {
    if (!activeStudent?.id || !saveCoachingProfile) {
      navigate('/student-v2');
      return;
    }
    setIsSavingAll(true);
    try {
      const existingWeekly = normalizeWeeklyProgram(coachingProfile?.weeklyProgram || []);
      const finalWeekly = replaceExistingSchedule
        ? normalizeWeeklyProgram(draftWeekly)
        : DAYS.map((d) => ({
            day: d.key,
            items: [...(existingWeekly.find((x) => x.day === d.key)?.items || []), ...(draftWeekly.find((x) => x.day === d.key)?.items || [])]
          }));
      await saveCoachingProfile({ ...(coachingProfile || {}), studentId: activeStudent.id, topicPool: topicPoolDraft, weeklyProgram: finalWeekly, setupCompletedAt: new Date().toISOString() });
      navigate('/student-v2');
    } finally {
      setIsSavingAll(false);
    }
  };

  const handleSelectTab = (nextTab) => {
    setActiveTab(nextTab);
    requestAnimationFrame(() => {
      const wrap = tabsWrapRef.current;
      if (!wrap) return;
      const stickyOffset = 65;
      const wrapTop = wrap.getBoundingClientRect().top + window.scrollY - stickyOffset;
      if (window.scrollY > wrapTop + 1) {
        window.scrollTo({ top: Math.max(wrapTop, 0), behavior: 'smooth' });
      }
    });
  };

  const topicCount = useMemo(
    () => topicPoolDraft.reduce((acc, s) => acc + (s.topics?.length || 0), 0),
    [topicPoolDraft]
  );
  const draftTaskCount = useMemo(
    () => draftWeekly.reduce((acc, d) => acc + (d.items?.length || 0), 0),
    [draftWeekly]
  );
  const savedTaskCount = useMemo(
    () => normalizeWeeklyProgram(coachingProfile?.weeklyProgram || []).reduce((acc, d) => acc + (d.items?.length || 0), 0),
    [coachingProfile?.weeklyProgram]
  );

  const hasGrade = Boolean(activeGradeInfo?.gradeLabel);
  const hasSubjects = topicPoolDraft.length > 0;
  const hasBooks = displayedBooks.length > 0;
  const hasReading = readingBooks.length > 0;

  const readyCount = [hasGrade, hasSubjects, hasBooks, hasReading, savedTaskCount > 0].filter(Boolean).length;

  const tabBadges = {
    dersler: topicPoolDraft.length || null,
    kitaplar: displayedBooks.length || null,
    okuma: readingBooks.length || null,
    program: savedTaskCount || draftTaskCount || null
  };

  const tabReady = {
    rehber: false,
    dersler: hasSubjects,
    kitaplar: hasBooks,
    okuma: hasReading,
    program: savedTaskCount > 0
  };

  const statusItems = [
    {
      id: 'dersler',
      tone: 'is-indigo',
      icon: GraduationCap,
      label: 'Sınıfın',
      value: activeGradeInfo?.gradeLabel || 'Henüz seçilmedi',
      hint: hasGrade ? 'İstediğin zaman değiştirebilirsin' : 'İstersen sınıfını seçebilirsin',
      ready: hasGrade
    },
    {
      id: 'dersler',
      tone: 'is-sky',
      icon: PencilRuler,
      label: 'Dersler & konular',
      value: `${topicPoolDraft.length} ders · ${topicCount} konu`,
      hint: hasSubjects ? 'Konuları dilediğin gibi düzenleyebilirsin' : 'Okul derslerini tek tıkla ekleyebilirsin',
      ready: hasSubjects
    },
    {
      id: 'kitaplar',
      tone: 'is-violet',
      icon: BookOpen,
      label: 'Soru bankaları',
      value: `${displayedBooks.length} kitap`,
      hint: hasBooks ? 'Kitaplarım’dan ilerlemeni takip edebilirsin' : 'Fotoğraf, metin veya hızlı oluşturma ile ekleyebilirsin',
      ready: hasBooks
    },
    {
      id: 'okuma',
      tone: 'is-emerald',
      icon: BookHeart,
      label: 'Okuma kitapları',
      value: `${readingBooks.length} kitap`,
      hint: hasReading ? 'Okuma sayfasından sayfa sayfa takip edebilirsin' : 'Bir kitap ekleyip okumaya başlayabilirsin',
      ready: hasReading
    },
    {
      id: 'program',
      tone: 'is-amber',
      icon: CalendarDays,
      label: 'Çalışma programı',
      value: savedTaskCount > 0 ? `${savedTaskCount} görev planlı` : draftTaskCount > 0 ? `${draftTaskCount} görev taslakta` : 'Henüz plan yok',
      hint: savedTaskCount > 0 ? 'Programım’dan bugünün görevlerini görebilirsin' : 'İstersen otomatik haftalık plan oluşturabilirsin',
      ready: savedTaskCount > 0
    }
  ];

  const activeIndex = SECTIONS.findIndex((s) => s.id === activeTab);
  const prevSection = activeIndex > 0 ? SECTIONS[activeIndex - 1] : null;
  const nextSection = activeIndex < SECTIONS.length - 1 ? SECTIONS[activeIndex + 1] : null;

  const studentName = activeStudent?.name || activeStudent?.username || '';

  return (
    <div className="ssu-page">
      <div className="ssu-shell">
        {/* Kompakt üst bar */}
        <header className="ssu-topbar">
          <button type="button" onClick={() => navigate('/student-v2')} className="ssu-back">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Ana sayfa</span>
          </button>
          <span className="ssu-topmeta">
            <Compass size={13} aria-hidden="true" />
            <span>Ayarlar ve Kullanım Rehberi</span>
          </span>
        </header>

        {/* Gradyan hero */}
        <section className="ssu-hero" aria-label="Kullanım rehberi özeti">
          <div className="ssu-hero-main">
            <span className="ssu-hero-eyebrow">
              <Sparkles size={11} aria-hidden="true" />
              Kullanım Rehberi
            </span>
            <h1 className="ssu-hero-title">Uygulamayı kendi başına keşfet</h1>
            <p className="ssu-hero-sub">
              {studentName ? `${studentName} · ` : ''}
              Burada zorunlu bir kurulum yok. İstersen nasıl kullanacağını okuyabilir, istersen kaynaklarını, derslerini ve programını kendi hızında ekleyebilirsin.
            </p>
            <div className="ssu-hero-chips">
              <span className="ssu-hero-chip">
                <GraduationCap size={11} aria-hidden="true" />
                {activeGradeInfo?.gradeLabel || 'Sınıf'}
              </span>
              <span className="ssu-hero-chip">{topicPoolDraft.length} ders · {topicCount} konu</span>
              <span className="ssu-hero-chip">{displayedBooks.length} soru bankası</span>
              <span className="ssu-hero-chip">{readingBooks.length} okuma kitabı</span>
            </div>
          </div>

          <div className="ssu-hero-side">
            <div className="ssu-hero-progress" title="İsteğe bağlı hazırlık durumu">
              <span className="ssu-hero-progress-ico" aria-hidden="true">
                <Rocket size={17} />
              </span>
              <strong>{readyCount}/5</strong>
              <span>İsteğe bağlı hazır</span>
            </div>

            <div className="ssu-font-setting" role="group" aria-label="Yazı boyutu">
              <span className="ssu-font-setting-label">Yazı boyutu</span>
              <div className="ssu-font-setting-btns">
                <button
                  type="button"
                  className={`ssu-font-btn${fontScale === 'normal' ? ' is-active' : ''}`}
                  onClick={() => setFontScale('normal')}
                  aria-pressed={fontScale === 'normal'}
                >
                  Normal
                </button>
                <button
                  type="button"
                  className={`ssu-font-btn${fontScale === 'large' ? ' is-active' : ''}`}
                  onClick={() => setFontScale('large')}
                  aria-pressed={fontScale === 'large'}
                >
                  Büyük
                </button>
              </div>
            </div>

            <div className="ssu-hero-actions">
              <button type="button" onClick={() => handleSelectTab('rehber')} className="ssu-hbtn is-primary">
                <Compass size={13} aria-hidden="true" />
                <span>Rehberi Oku</span>
              </button>
              <button type="button" onClick={() => handleSelectTab('kitaplar')} className="ssu-hbtn is-ghost">
                <Plus size={13} aria-hidden="true" />
                <span>Kitap Ekle</span>
              </button>
            </div>
          </div>
        </section>

        {/* Yapışkan sekmeler */}
        <nav className="ssu-tabs-wrap" aria-label="Rehber bölümleri" ref={tabsWrapRef}>
          <div className="ssu-tabs" role="tablist" aria-label="Bölümler">
            {SECTIONS.map((section) => {
              const Icon = section.icon;
              const on = activeTab === section.id;
              const badge = tabBadges[section.id];
              const ready = tabReady[section.id];
              return (
                <button
                  key={section.id}
                  type="button"
                  role="tab"
                  id={`ssu-tab-${section.id}`}
                  aria-selected={on}
                  aria-controls={`ssu-panel-${section.id}`}
                  onClick={() => handleSelectTab(section.id)}
                  className={`ssu-tab${on ? ' is-on' : ''}`}
                  title={section.long}
                >
                  <Icon size={14} aria-hidden="true" className="ssu-tab-ico" />
                  <span className="ssu-tab-label">
                    <span className="ssu-tab-short">{section.short}</span>
                    <span className="ssu-tab-long">{section.long}</span>
                  </span>
                  {ready && <span className="ssu-tab-dot" aria-hidden="true" />}
                  {badge ? <span className="ssu-tab-badge">{badge}</span> : null}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Panel içerikleri */}
        <div
          className="ssu-panel"
          id={`ssu-panel-${activeTab}`}
          role="tabpanel"
          aria-labelledby={`ssu-tab-${activeTab}`}
        >
          {activeTab === 'rehber' && (
            <div className="ssu-section">
              {/* Rahatlatıcı not */}
              <div className="ssu-reassure">
                <span className="ssu-reassure-ico" aria-hidden="true">
                  <Lightbulb size={18} />
                </span>
                <div className="ssu-reassure-body">
                  <strong>Burada zorunlu bir adım yok</strong>
                  <p>
                    Bu sayfa bir kullanım rehberi gibi çalışır. Her bölüm isteğe bağlı: istediğini şimdi ekleyebilir,
                    istediğini sonraya bırakabilirsin. Uygulamayı dilediğin gibi kullanabilirsin.
                  </p>
                </div>
              </div>

              {/* Mevcut durum */}
              <div className="ssu-sec-head">
                <h2>Şu anki durumun</h2>
                <span>İstediğin başlığa dokunup düzenleyebilirsin</span>
              </div>
              <div className="ssu-status-grid">
                {statusItems.map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={`${item.id}-${idx}`}
                      type="button"
                      onClick={() => handleSelectTab(item.id)}
                      className={`ssu-status ${item.tone}${item.ready ? ' is-ready' : ''}`}
                    >
                      <span className="ssu-status-ico" aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      <span className="ssu-status-body">
                        <span className="ssu-status-label">{item.label}</span>
                        <strong className="ssu-status-value">{item.value}</strong>
                        <span className="ssu-status-hint">{item.hint}</span>
                      </span>
                      <ChevronRight className="ssu-status-arrow" size={16} aria-hidden="true" />
                    </button>
                  );
                })}
              </div>

              {/* Başlangıç önerileri */}
              <div className="ssu-sec-head">
                <h2>İstersen şöyle başlayabilirsin</h2>
                <span>Hangisinden başlayacağın tamamen sana bağlı</span>
              </div>
              <div className="ssu-start-grid">
                {START_CARD_ORDER.map((id, idx) => {
                  const meta = START_CARD_META[id];
                  const Icon = meta.icon;
                  const section = SECTIONS.find((s) => s.id === id);
                  return (
                    <article key={id} className={`ssu-start ${meta.tone}`}>
                      <div className="ssu-start-top">
                        <span className="ssu-start-ico" aria-hidden="true">
                          <Icon size={17} />
                        </span>
                        <span className="ssu-start-num">0{idx + 1}</span>
                      </div>
                      <h3>{meta.title}</h3>
                      <p>{meta.text}</p>
                      <button
                        type="button"
                        onClick={() => handleSelectTab(id)}
                        className="ssu-linkbtn is-primary"
                        aria-label={`${section?.long || meta.cta} bölümüne git`}
                      >
                        {meta.cta}
                        <ArrowRight size={13} aria-hidden="true" />
                      </button>
                    </article>
                  );
                })}
              </div>

              {/* Kullanım rehberi */}
              <div className="ssu-sec-head">
                <h2>
                  <HelpCircle size={15} aria-hidden="true" />
                  Uygulamayı nasıl kullanabilirsin?
                </h2>
                <span>Her alan için kısa ipuçları</span>
              </div>
              <div className="ssu-guide-grid">
                {GUIDE_CHAPTERS.map((chapter) => {
                  const Icon = chapter.icon;
                  return (
                    <article key={chapter.id} className={`ssu-guide ${chapter.tone}`}>
                      <div className="ssu-guide-head">
                        <span className="ssu-guide-ico" aria-hidden="true">
                          <Icon size={18} />
                        </span>
                        <div className="ssu-guide-titles">
                          <h3>{chapter.title}</h3>
                          <p>{chapter.lead}</p>
                        </div>
                      </div>
                      <ul className="ssu-guide-tips">
                        {chapter.tips.map((tip) => (
                          <li key={tip}>
                            <span className="ssu-guide-bullet" aria-hidden="true" />
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="ssu-guide-links">
                        <button
                          type="button"
                          onClick={() => navigate(chapter.action.to)}
                          className="ssu-linkbtn is-solid"
                        >
                          {chapter.action.label}
                          <ArrowUpRight size={13} aria-hidden="true" />
                        </button>
                        {(chapter.secondary || []).map((link) => (
                          <button
                            key={link.to}
                            type="button"
                            onClick={() => navigate(link.to)}
                            className="ssu-linkbtn"
                          >
                            {link.label}
                            <ArrowUpRight size={12} aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Kapanış ipucu */}
              <div className="ssu-tip">
                <span className="ssu-tip-ico" aria-hidden="true">
                  <Rocket size={18} />
                </span>
                <div className="ssu-tip-body">
                  <strong>Hazır olduğunda başlayabilirsin</strong>
                  <p>
                    Kendini hazır hissettiğin anda kitaplarını ekleyebilir ya da doğrudan ana sayfandan çalışmaya
                    başlayabilirsin. Bir şeyi unutursan bu rehbere her zaman geri dönebilirsin.
                  </p>
                </div>
                <div className="ssu-tip-actions">
                  <button type="button" onClick={() => navigate('/student-v2')} className="ssu-btn is-ghost is-sm">
                    Ana sayfaya dön
                  </button>
                  <button type="button" onClick={() => handleSelectTab('kitaplar')} className="ssu-btn is-indigo is-sm">
                    İlk kitabımı ekleyeyim
                    <ArrowRight size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'dersler' && (
            <SetupStep1Subjects
              gradeOptions={gradeOptions}
              selectedGradeId={selectedGradeId}
              activeGradeInfo={activeGradeInfo}
              gradeSavedNotice={gradeSavedNotice}
              onSelectGrade={handleSelectGrade}
              topicPoolDraft={topicPoolDraft}
              poolFeedback={poolFeedback}
              gradeTree={gradeTree}
              onLoadGradeCurriculum={handleLoadGradeCurriculum}
              onLoadSingleGradeSubject={handleLoadSingleGradeSubject}
              onClearAllSubjects={handleClearAllSubjects}
              onAddCustomSubject={handleAddCustomSubject}
              onRemoveSubject={(idx) => persistTopicPool(topicPoolDraft.filter((_, i) => i !== idx), 'Ders kaldırıldı.')}
              onBulkAddTopics={handleBulkAddTopics}
              onRemoveTopic={(sIdx, tId) => persistTopicPool(topicPoolDraft.map((s, i) => (i === sIdx ? { ...s, topics: (s.topics || []).filter((t) => t.id !== tId) } : s)))}
            />
          )}

          {activeTab === 'kitaplar' && (
            <SetupStep2Books
              topicPoolDraft={topicPoolDraft}
              displayedBooks={displayedBooks}
              selectedBookSubjects={selectedBookSubjects}
              onToggleBookSubject={(name) => setSelectedBookSubjects((prev) => (prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]))}
              bookFeedback={bookFeedback}
              onQuickCreateSelectedBooks={async ({ publisher, testCount, questionsPerTest }) => {
                const gPrefix = activeGradeInfo?.gradeLabel ? `${activeGradeInfo.gradeLabel} ` : '';
                for (const sName of selectedBookSubjects) {
                  await saveNewBook({ title: `${gPrefix}${sName} Soru Bankası`, publisher: publisher.trim() || 'Kendi Kaynağım', optionCount: activeGradeInfo?.gradeNum >= 9 ? 5 : 4, subjects: [{ id: makeItemId('bs'), name: sName, testCount: Math.max(1, Number(testCount) || 20), questionsPerTest: Math.max(1, Number(questionsPerTest) || 12) }] });
                }
                setBookFeedback(`${selectedBookSubjects.length} soru bankası eklendi.`);
              }}
              onBulkPasteBooks={async (rawText) => {
                const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
                for (const line of lines) {
                  const p = line.split(/[|;]+/).map((x) => x.trim()).filter(Boolean);
                  if (!p[0]) continue;
                  const subjNames = (p[2] || topicPoolDraft[0]?.name || 'Genel').split(',').map((s) => s.trim()).filter(Boolean);
                  await saveNewBook({ title: p[0], publisher: p[1] || 'Kendi Kaynağım', optionCount: activeGradeInfo?.gradeNum >= 9 ? 5 : 4, subjects: subjNames.map((name) => ({ id: makeItemId('bs'), name, testCount: Math.max(1, Number(p[3]) || 20), questionsPerTest: Math.max(1, Number(p[4]) || 12) })) });
                }
                setBookFeedback(`${lines.length} kitap toplu listeden eklendi.`);
              }}
              onOpenAddBookModal={() => { setAddBookModalMode('quick'); setIsAddBookModalOpen(true); }}
              onOpenPhotoBookModal={() => { setAddBookModalMode('photo'); setIsAddBookModalOpen(true); }}
              onOpenBooksPage={() => navigate('/student/books')}
            />
          )}

          {activeTab === 'okuma' && (
            <SetupStep3Reading
              readingBooks={readingBooks}
              readingFeedback={readingFeedback}
              onAddSingleBook={async ({ title, author, totalPages }) => {
                await addBooksBulk([{ title, author: author || 'Bilinmeyen Yazar', totalPages: Math.max(10, Number(totalPages) || 160), status: readingBooks.length === 0 ? 'reading' : 'to_read' }]);
                setReadingFeedback(`"${title}" okuma listene eklendi.`);
              }}
              onBulkAddBooks={async (rawText) => {
                const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
                const payload = lines.map((line, i) => {
                  const p = line.split(/[|;–-]+/).map((x) => x.trim()).filter(Boolean);
                  return { title: p[0] || line, author: p[1] || 'Bilinmeyen Yazar', totalPages: Math.max(10, Number(p[2]) || 160), status: readingBooks.length === 0 && i === 0 ? 'reading' : 'to_read' };
                });
                await addBooksBulk(payload);
                setReadingFeedback(`${payload.length} okuma kitabı eklendi.`);
              }}
              onOpenReadingPage={() => navigate('/student/reading')}
            />
          )}

          {activeTab === 'program' && (
            <SetupStep4Schedule
              selectedDays={selectedDays}
              setSelectedDays={setSelectedDays}
              tasksPerDay={tasksPerDay}
              setTasksPerDay={setTasksPerDay}
              studyStartHour={studyStartHour}
              setStudyStartHour={setStudyStartHour}
              includeReadingDaily={includeReadingDaily}
              setIncludeReadingDaily={setIncludeReadingDaily}
              replaceExistingSchedule={replaceExistingSchedule}
              setReplaceExistingSchedule={setReplaceExistingSchedule}
              draftWeekly={draftWeekly}
              scheduleFeedback={scheduleFeedback}
              onRegenerate={generateAutoSchedule}
              onRemoveDraftItem={(dayKey, id) => setDraftWeekly((prev) => prev.map((d) => (d.day === dayKey ? { ...d, items: d.items.filter((i) => i.id !== id) } : d)))}
            />
          )}
        </div>

        {/* Alt gezinme / kaydetme */}
        <footer className={`ssu-foot${activeTab === 'program' ? ' is-last' : ''}`}>
          <button
            type="button"
            onClick={() => (prevSection ? handleSelectTab(prevSection.id) : navigate('/student-v2'))}
            className="ssu-foot-btn is-ghost"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            {prevSection ? `Önceki: ${prevSection.short}` : 'Ana sayfa'}
          </button>

          {activeTab === 'program' ? (
            <button
              type="button"
              disabled={isSavingAll}
              onClick={handleFinishAndSave}
              className="ssu-foot-btn is-save"
            >
              <CheckCircle2 size={15} aria-hidden="true" />
              {isSavingAll ? 'Kaydediliyor...' : 'Programı kaydet ve ana sayfaya git'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => nextSection && handleSelectTab(nextSection.id)}
              className="ssu-foot-btn is-primary"
            >
              Sonraki: {nextSection?.short}
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          )}

          <div className="ssu-foot-mid">
            {activeTab === 'program' ? (
              <>
                <span>İstersen programı kaydetmeden de devam edebilirsin.</span>
                <button type="button" onClick={() => navigate('/student-v2')} className="ssu-foot-skip">
                  Program eklemeden ana sayfaya dön
                </button>
              </>
            ) : (
              <span>İsteğe bağlı · istediğin bölüme geçebilirsin</span>
            )}
          </div>
        </footer>

        <AddBookModal
          isOpen={isAddBookModalOpen}
          initialMode={addBookModalMode}
          onClose={() => setIsAddBookModalOpen(false)}
          defaultOptionCount={activeGradeInfo?.gradeNum >= 9 ? 5 : 4}
          gradeSubjectNames={topicPoolDraft.map((s) => s.name)}
          onSave={async (bookData) => {
            await saveNewBook(bookData);
            setBookFeedback(`"${bookData.title}" kitaplığına eklendi.`);
          }}
        />
      </div>
    </div>
  );
}
