import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  GraduationCap,
  BookOpen,
  BookMarked,
  CalendarDays,
  Check,
  ArrowRight,
  ArrowLeft,
  Wand2,
  CheckCircle2
} from 'lucide-react';
import { PageShell, PageHeader } from '../components/v2';
import { useAuth } from '../context/AuthContext';
import { useUser } from '../context/UserContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useCoaching } from '../context/CoachingContext';
import { useReading } from '../context/ReadingContext';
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

const STEPS = [
  { id: 1, title: 'Sınıf & Dersler', icon: GraduationCap, desc: 'Sınıfını ve ders konularını seç' },
  { id: 2, title: 'Soru Bankaları', icon: BookOpen, desc: 'Kendi kaynaklarını ekle' },
  { id: 3, title: 'Okuma Kitapları', icon: BookMarked, desc: 'Okuduğun kitapları tanımla' },
  { id: 4, title: 'Çalışma Programı', icon: CalendarDays, desc: 'Otomatik haftalık plan kur' }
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

  const [step, setStep] = useState(1);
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
    setPoolFeedback(`${gradeObj.name} seçildi. İstersen aşağıdan MEB derslerini ekleyebilir veya kendi derslerini oluşturabilirsin.`);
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
    if (step === 4 && draftWeekly.length === 0) generateAutoSchedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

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

  return (
    <PageShell>
      <PageHeader
        title="Kurulum ve ayarlarım"
        subtitle={`${activeStudent?.name ? `${activeStudent.name} · ` : ''}${activeGradeInfo?.gradeLabel || 'Sınıf'} için ders, kitap ve çalışma programını ayarla`}
        icon={<Wand2 size={20} />}
        iconGradient="from-indigo-500 via-violet-500 to-purple-600"
        backTo="/student-v2"
        actions={
          <button type="button" onClick={() => navigate('/student-v2')} className="min-h-[44px] inline-flex items-center rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-xs font-semibold text-[var(--color-text-secondary)]">
            Ana sayfaya dön
          </button>
        }
      />

      <div className="mb-5 grid grid-cols-2 lg:grid-cols-4 gap-2">
        {STEPS.map((s) => {
          const Icon = s.icon;
          const active = step === s.id;
          const completed = step > s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              aria-current={active ? 'step' : undefined}
              className={`min-h-[56px] flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                active ? 'border-indigo-500 bg-indigo-500/12 shadow-sm' : completed ? 'border-emerald-500/35 bg-emerald-500/8' : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-hover)]'
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-indigo-600 text-white' : completed ? 'bg-emerald-500 text-white' : 'bg-[var(--color-bg)] text-[var(--color-text-muted)]'}`}>
                {completed ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--color-text)] truncate">{s.id}. {s.title}</div>
                <div className="text-[11px] text-[var(--color-text-muted)] truncate">{s.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      {step === 1 && (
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

      {step === 2 && (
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
        />
      )}

      {step === 3 && (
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
        />
      )}

      {step === 4 && (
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

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-4">
        <button type="button" onClick={() => (step > 1 ? setStep(step - 1) : navigate('/student-v2'))} className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border)] px-4 py-2 text-xs font-semibold text-[var(--color-text-secondary)]">
          <ArrowLeft className="w-4 h-4" />
          {step > 1 ? 'Önceki adım' : 'Vazgeç'}
        </button>

        {step < 4 ? (
          <button type="button" onClick={() => setStep(step + 1)} className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm">
            Sonraki adım
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button type="button" disabled={isSavingAll} onClick={handleFinishAndSave} className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md disabled:opacity-60">
            <CheckCircle2 className="w-4 h-4" />
            {isSavingAll ? 'Kaydediliyor...' : 'Programı kaydet ve ana sayfaya git'}
          </button>
        )}
      </div>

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
    </PageShell>
  );
}