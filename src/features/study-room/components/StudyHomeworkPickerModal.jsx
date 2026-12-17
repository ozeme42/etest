import React, { useState, useMemo, useEffect, useRef, useCallback, useDeferredValue } from 'react';
import {
  Search, X, CheckCircle2, ChevronRight, Eye, EyeOff, Check, ArrowLeft, ArrowRight
} from 'lucide-react';
import { checkIsTaskSolved, buildSolvedIndex } from '../../../components/ProgramCenter';
import { toUUID, legacyHexUUID } from '../../../services/supabaseService';
import './StudyHomeworkPickerModal.css';

// Yalnızca fiziki soru bankalarını filtreler (Denemeler, hazır bulunuşluk ve okuma kitaplarını ayıklar)
const isPhysicalQuestionBook = (b) => {
  if (!b || b.isDeleted || b.deleted) return false;
  const title = String(b.title || '').trim().toLowerCase();
  const raw = b.raw_data || {};

  // 1. Denemeler ve genel sınavlar
  if (
    title.startsWith('deneme') ||
    title.includes('deneme -') ||
    title.includes('deneme sınavı') ||
    title.includes('hazır bulunuşluk') ||
    title.includes('kolejlere hazırlama') ||
    title.includes('lgs deneme') ||
    title.includes('bursluluk')
  ) {
    return false;
  }

  // 2. Sınav tipleri
  if (
    b.bookType === 'exam' ||
    b.book_type === 'exam' ||
    raw.bookType === 'exam' ||
    b.isExam ||
    raw.isExam ||
    b.isExamBook ||
    raw.isExamBook ||
    b.isPhysicalExam === true ||
    raw.isPhysicalExam === true ||
    b.contentType === 'physicalExam' ||
    raw.contentType === 'physicalExam'
  ) {
    return false;
  }

  // 3. Okuma kitapları
  if (
    b.bookType === 'reading' ||
    b.book_type === 'reading' ||
    raw.bookType === 'reading' ||
    b.isReadingBook === true ||
    title.includes('kitap okuma')
  ) {
    return false;
  }

  return true;
};

// Kitabın ait olduğu ana dersi belirler
const getBookSubject = (b) => {
  if (b.subject && String(b.subject).trim() !== '' && b.subject !== 'Genel') return b.subject;
  if (b.subjects && b.subjects[0]?.name) return b.subjects[0].name;
  const t = String(b.title || '').toLowerCase();
  if (t.includes('türkçe') || t.includes('turkce') || t.includes('paragraf')) return 'Türkçe';
  if (t.includes('matematik') || t.includes('mat') || t.includes('problem')) return 'Matematik';
  if (t.includes('fen')) return 'Fen Bilimleri';
  if (t.includes('sosyal') || t.includes('inkılap') || t.includes('tarih')) return 'Sosyal Bilgiler';
  if (t.includes('ingilizce') || t.includes('ing')) return 'İngilizce';
  if (t.includes('din')) return 'Din Kültürü';
  return 'Genel';
};

const getSubjectIcon = (subj) => {
  const s = String(subj || '').toLowerCase();
  if (s.includes('türk') || s.includes('paragraf')) return '📘';
  if (s.includes('mat') || s.includes('problem')) return '📐';
  if (s.includes('fen')) return '🔬';
  if (s.includes('sosyal') || s.includes('tarih')) return '🌍';
  if (s.includes('ing')) return '🇬🇧';
  if (s.includes('din')) return '🕌';
  return '📚';
};

const getSubjectGradient = (subj) => {
  const s = String(subj || '').toLowerCase();
  if (s.includes('türk')) return 'linear-gradient(135deg, #3b82f6, #1d4ed8)';
  if (s.includes('mat')) return 'linear-gradient(135deg, #8b5cf6, #6366f1)';
  if (s.includes('fen')) return 'linear-gradient(135deg, #10b981, #059669)';
  if (s.includes('sosyal')) return 'linear-gradient(135deg, #06b6d4, #0891b2)';
  if (s.includes('ing')) return 'linear-gradient(135deg, #f59e0b, #d97706)';
  if (s.includes('din')) return 'linear-gradient(135deg, #ec4899, #be185d)';
  return 'linear-gradient(135deg, #6366f1, #4f46e5)';
};

export default React.memo(function StudyHomeworkPickerModal({
  show,
  onClose,
  themeObj,
  isMobile,
  hwSourceTab = 'books',
  setHwSourceTab,
  hwFilterSubject = 'all',
  setHwFilterSubject,
  hwSearchQuery = '',
  setHwSearchQuery,
  hideCompletedTasks = false,
  setHideCompletedTasks,
  selectedProgramDay,
  setSelectedProgramDay,
  weeklyProgramGrouped = [],
  allAssignedTasks = [],
  books = [],
  bookTests = [],
  submissions = [],
  homeworks = [],
  studyAssignments = [],
  currentUserId = null,
  onSelectTask
}) {
  const [selectedBookId, setSelectedBookId] = useState(null);
  // KONUYA TIKLAYINCA AÇILACAK TEST PENCERESİ STATE'İ
  const [selectedUnitForModal, setSelectedUnitForModal] = useState(null);
  const [mobileActiveStep, setMobileActiveStep] = useState('books'); // 'books' or 'topics' on mobile
  const searchInputRef = useRef(null);
  const shellRef = useRef(null);

  // Açılışta odağı diyaloğa taşı; kapanınca tetikleyici kontrole geri ver
  useEffect(() => {
    const previous = document.activeElement;
    shellRef.current?.focus({ preventScroll: true });
    return () => {
      if (previous && previous.isConnected && typeof previous.focus === 'function') {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);

  // ESC tuşuyla: test penceresi → mobilde kitaplar adımı → tam sayfa kapanır
  useEffect(() => {
    if (!show) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedUnitForModal) {
          setSelectedUnitForModal(null);
        } else if (isMobile && hwSourceTab === 'books' && mobileActiveStep === 'topics') {
          setMobileActiveStep('books');
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [show, selectedUnitForModal, onClose, isMobile, hwSourceTab, mobileActiveStep]);

  // Diyalog içinde Tab/Shift+Tab odak döngüsü
  const handleTrapTab = useCallback((e) => {
    if (e.key !== 'Tab') return;
    const root = shellRef.current;
    if (!root) return;
    const focusables = Array.from(
      root.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter(el => el.getClientRects().length > 0);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === root)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  }, []);

  // Kitap değiştiğinde konu penceresini sıfırla
  useEffect(() => {
    setSelectedUnitForModal(null);
  }, [selectedBookId]);

  // 1. O(1) Hızlı İndeks: Çözülen testlerin Set indeksini tek seferde oluşturur
  const precomputedSolvedIndex = useMemo(() => {
    return buildSolvedIndex(currentUserId, submissions, homeworks);
  }, [currentUserId, submissions, homeworks]);

  // 2. Sadece fiziki soru bankaları (8 adet)
  const physicalBooks = useMemo(() => {
    return (books || []).filter(isPhysicalQuestionBook);
  }, [books]);

  // 3. Seçili derse göre filtrelenmiş soru bankaları
  const visiblePhysicalBooks = useMemo(() => {
    if (hwFilterSubject === 'all') return physicalBooks;
    return physicalBooks.filter(b => {
      const bSubj = getBookSubject(b).toLowerCase();
      const targetSubj = hwFilterSubject.toLowerCase();
      return bSubj.includes(targetSubj) || targetSubj.includes(bSubj);
    });
  }, [physicalBooks, hwFilterSubject]);

  // 4. Kitap seçimini otomatik senkronize et
  useEffect(() => {
    if (visiblePhysicalBooks.length > 0) {
      const exists = visiblePhysicalBooks.some(b => String(b.id) === String(selectedBookId));
      if (!exists) {
        setSelectedBookId(visiblePhysicalBooks[0].id);
      }
    } else {
      setSelectedBookId(null);
    }
  }, [visiblePhysicalBooks, selectedBookId]);

  const currentBook = useMemo(() => {
    if (!visiblePhysicalBooks.length) return null;
    return visiblePhysicalBooks.find(b => String(b.id) === String(selectedBookId)) || visiblePhysicalBooks[0];
  }, [visiblePhysicalBooks, selectedBookId]);

  // 5. Seçili kitabın Ünitelerini ve Testlerini çıkarma (Kanonik ve DB testlerini eksiksiz birleştirir)
  const selectedBookData = useMemo(() => {
    if (!currentBook) return { units: [], allTests: [], totalTestsCount: 0, solvedCount: 0 };

    const bId = String(currentBook.id || '');
    const cleanBId = bId.replace(/^b_/, '');
    const bUuid = String(toUUID(bId) || '');
    const bLegacyUuid = String(legacyHexUUID(bId) || '');
    const normBookTitle = String(currentBook.title || '').toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '').trim();

    // Bu kitaba ait DB testleri
    const testsInBook = (bookTests || []).filter(t => {
      if (!t || t.isDeleted || t.deleted) return false;
      const tBId = String(t.bookId || t.book_id || '');
      if (tBId === bId || tBId === cleanBId) return true;
      if (bUuid && tBId === bUuid) return true;
      if (bLegacyUuid && tBId === bLegacyUuid) return true;
      if (toUUID(tBId) && toUUID(tBId) === bUuid) return true;
      const tBTitle = String(t.bookTitle || t.book_title || '').toLowerCase().replace(/[^a-z0-9ğüşıöç]/g, '').trim();
      if (tBTitle && normBookTitle && tBTitle === normBookTitle) return true;
      return false;
    });

    const directTestMap = new Map();
    const testsByTopicMap = new Map();
    const testsBySubjMap = new Map();

    testsInBook.forEach(t => {
      directTestMap.set(String(t.id), t);
      const cl = String(t.id).replace(/^bt_|^tbt_/, '');
      if (cl) directTestMap.set(cl, t);
      const u = toUUID(cl || t.id);
      if (u) directTestMap.set(String(u), t);
      if (t.name) directTestMap.set(String(t.name).trim().toLowerCase(), t);

      const tpId = String(t.topicId || t.topic_id || '');
      if (tpId) {
        if (!testsByTopicMap.has(tpId)) testsByTopicMap.set(tpId, []);
        testsByTopicMap.get(tpId).push(t);
        const tpU = toUUID(tpId);
        if (tpU && !testsByTopicMap.has(String(tpU))) {
          testsByTopicMap.set(String(tpU), testsByTopicMap.get(tpId));
        }
      }

      const sId = String(t.subjectId || t.subject_id || '');
      if (sId) {
        if (!testsBySubjMap.has(sId)) testsBySubjMap.set(sId, []);
        testsBySubjMap.get(sId).push(t);
      }
    });

    const units = [];
    let allTests = [];

    const rawSubjects = (currentBook.subjects && Array.isArray(currentBook.subjects) && currentBook.subjects.length > 0
      ? currentBook.subjects
      : (currentBook.raw_data?.subjects || [{ id: 'genel', name: getBookSubject(currentBook), topics: [], tests: [] }]))
      .filter(s => s && s.id !== '__book_meta__' && !s.__meta && (s.name || (s.topics && s.topics.length > 0)));

    rawSubjects.forEach((subj, sIdx) => {
      const sName = subj.name || getBookSubject(currentBook);
      const subjTopics = subj.topics && Array.isArray(subj.topics) ? subj.topics : [];

      if (subjTopics.length > 0) {
        subjTopics.forEach((tp, tpIdx) => {
          const tpId = String(tp.id || `tp_${tpIdx}`);
          const tpName = tp.name || `${tpIdx + 1}. Fasikül / Ünite`;

          // Konuya ait DB testleri (O(1) Map)
          const dbTopicTests = testsByTopicMap.get(tpId) || testsByTopicMap.get(String(tp.id)) || [];

          // Konunun kanonik testleri (kitap şemasındaki 138 test)
          const canonicalTests = Array.isArray(tp.tests) ? tp.tests : [];
          const seenTestIds = new Set();
          const seenTestNames = new Set();
          const combinedRawTests = [];

          if (canonicalTests.length > 0) {
            canonicalTests.forEach((ct, ctIdx) => {
              if (!ct) return;
              const ctId = String(ct.id || `ct_${tpId}_${ctIdx}`);
              const ctClean = ctId.replace(/^bt_|^tbt_/, '');
              const ctName = String(ct.name || ct.title || `Test ${ctIdx + 1}`).trim();
              const ctNameKey = ctName.toLowerCase();

              const matchedDb = directTestMap.get(ctId) ||
                                directTestMap.get(ctClean) ||
                                (toUUID(ctClean) ? directTestMap.get(String(toUUID(ctClean))) : null) ||
                                directTestMap.get(ctNameKey) ||
                                dbTopicTests.find(dt => {
                                  const dtName = String(dt.name || dt.title || '').trim().toLowerCase();
                                  return dtName === ctNameKey;
                                });

              seenTestIds.add(ctId);
              seenTestIds.add(ctClean);
              if (ctNameKey) seenTestNames.add(ctNameKey);
              if (matchedDb?.id) {
                seenTestIds.add(String(matchedDb.id));
                seenTestIds.add(String(matchedDb.id).replace(/^bt_|^tbt_/, ''));
              }

              combinedRawTests.push({
                ...ct,
                ...(matchedDb || {}),
                id: ct.id || matchedDb?.id || ctId,
                name: ctName,
                test_order: ct.test_order ?? ct.order ?? ct.orderIndex ?? (ctIdx + 1)
              });
            });

            // Ekstra DB testlerini ekle
            dbTopicTests.forEach((dt, dtIdx) => {
              if (!dt) return;
              const dtId = String(dt.id || `dt_${tpId}_${dtIdx}`);
              const dtClean = dtId.replace(/^bt_|^tbt_/, '');
              const dtName = String(dt.name || dt.title || '').trim();
              const dtNameKey = dtName.toLowerCase();

              if (!seenTestIds.has(dtId) && !seenTestIds.has(dtClean) && (!dtNameKey || !seenTestNames.has(dtNameKey))) {
                seenTestIds.add(dtId);
                seenTestIds.add(dtClean);
                if (dtNameKey) seenTestNames.add(dtNameKey);
                combinedRawTests.push(dt);
              }
            });
          } else if (dbTopicTests.length > 0) {
            combinedRawTests.push(...dbTopicTests);
          } else {
            // Varsayılan testler
            for (let i = 1; i <= 5; i++) {
              combinedRawTests.push({
                id: `tbt_${bId}_${subj.id || sIdx}_${tpId}_${i}`,
                name: i <= 3 ? `Test-${i}` : (i === 4 ? 'Yeni Nesil 1' : 'Yeni Nesil 2'),
                questionCount: 20,
                answerKey: {}
              });
            }
          }

          const formattedTests = combinedRawTests.map((t, tIdx) => {
            const matchedDbTest = directTestMap.get(String(t.id)) ||
                                  directTestMap.get(String(t.id).replace(/^bt_|^tbt_/, '')) ||
                                  t;

            const tName = matchedDbTest.name || matchedDbTest.title || t.name || t.title || `Test ${t.test_order || (tIdx + 1)}`;
            const cleanTitle = `${currentBook.title} • ${tName}`;
            const testId = String(t.id || matchedDbTest.id || `t_${tpId}_${tIdx}`);

            const isSolved = checkIsTaskSolved(
              {
                id: testId,
                testId: testId,
                bookTestId: testId,
                realTestId: testId,
                taskType: 'kitap',
                bookId: currentBook.id,
                bookTitle: currentBook.title,
                subject: sName,
                subjectName: sName,
                unit: tpName,
                topic: tpName,
                unitTopic: tpName,
                topicId: tpId,
                name: tName,
                testName: tName,
                title: cleanTitle
              },
              currentUserId,
              submissions,
              homeworks,
              studyAssignments,
              precomputedSolvedIndex,
              bookTests,
              books
            );

            const qCount = Number(matchedDbTest.questionCount || matchedDbTest.question_count || t.questionCount || t.question_count) ||
              (matchedDbTest.answer_key ? Object.keys(matchedDbTest.answer_key).filter(k => !k.startsWith('_')).length : null) ||
              (matchedDbTest.answerKey ? Object.keys(matchedDbTest.answerKey).filter(k => !k.startsWith('_')).length : null) ||
              (t.answer_key ? Object.keys(t.answer_key).filter(k => !k.startsWith('_')).length : null) ||
              (t.answerKey ? Object.keys(t.answerKey).filter(k => !k.startsWith('_')).length : null) ||
              12;

            return {
              ...matchedDbTest,
              id: testId,
              realTestId: testId,
              bookTestId: testId,
              bookId: currentBook.id,
              bookTitle: currentBook.title,
              title: cleanTitle,
              name: tName,
              subject: sName,
              unit: tpName,
              unitId: tpId,
              topic: tpName,
              topicId: tpId,
              orderIndex: t.test_order || (tIdx + 1),
              questionCount: qCount,
              pdfUrl: matchedDbTest.pdf_url || matchedDbTest.pdfUrl || t.pdf_url || t.pdfUrl || currentBook.pdfUrl || currentBook.pdf_url || '',
              maxPage: currentBook.maxPage || currentBook.raw_data?.maxPage || null,
              hideAnswerKey: currentBook.hideAnswerKey !== false,
              answerKey: matchedDbTest.answer_key || matchedDbTest.answerKey || t.answer_key || t.answerKey,
              isCompleted: isSolved,
              sourceType: 'book',
              sourceLabel: '📚 Kitap Testi'
            };
          });

          allTests = allTests.concat(formattedTests);
          units.push({
            id: tpId,
            name: tpName,
            subjectName: sName,
            tests: formattedTests,
            completedCount: formattedTests.filter(t => t.isCompleted).length,
            totalCount: formattedTests.length
          });
        });
      } else {
        const dbSubjTests = testsBySubjMap.get(String(subj.id)) || [];
        const canonicalSubjTests = Array.isArray(subj.tests) ? subj.tests : [];

        const seenTestIds = new Set();
        const seenTestNames = new Set();
        const combinedSubjRawTests = [];

        if (canonicalSubjTests.length > 0) {
          canonicalSubjTests.forEach((ct, ctIdx) => {
            if (!ct) return;
            const ctId = String(ct.id || `ct_s_${sIdx}_${ctIdx}`);
            const ctClean = ctId.replace(/^bt_|^tbt_/, '');
            const ctName = String(ct.name || ct.title || `Test ${ctIdx + 1}`).trim();
            const ctNameKey = ctName.toLowerCase();

            const matchedDb = directTestMap.get(ctId) ||
                              directTestMap.get(ctClean) ||
                              (toUUID(ctClean) ? directTestMap.get(String(toUUID(ctClean))) : null) ||
                              directTestMap.get(ctNameKey) ||
                              dbSubjTests.find(dt => {
                                const dtName = String(dt.name || dt.title || '').trim().toLowerCase();
                                return dtName === ctNameKey;
                              });

            seenTestIds.add(ctId);
            seenTestIds.add(ctClean);
            if (ctNameKey) seenTestNames.add(ctNameKey);
            if (matchedDb?.id) {
              seenTestIds.add(String(matchedDb.id));
              seenTestIds.add(String(matchedDb.id).replace(/^bt_|^tbt_/, ''));
            }

            combinedSubjRawTests.push({
              ...ct,
              ...(matchedDb || {}),
              id: ct.id || matchedDb?.id || ctId,
              name: ctName,
              test_order: ct.test_order ?? ct.order ?? ct.orderIndex ?? (ctIdx + 1)
            });
          });

          dbSubjTests.forEach((dt, dtIdx) => {
            if (!dt) return;
            const dtId = String(dt.id || `dt_s_${sIdx}_${dtIdx}`);
            const dtClean = dtId.replace(/^bt_|^tbt_/, '');
            const dtName = String(dt.name || dt.title || '').trim();
            const dtNameKey = dtName.toLowerCase();

            if (!seenTestIds.has(dtId) && !seenTestIds.has(dtClean) && (!dtNameKey || !seenTestNames.has(dtNameKey))) {
              seenTestIds.add(dtId);
              seenTestIds.add(dtClean);
              if (dtNameKey) seenTestNames.add(dtNameKey);
              combinedSubjRawTests.push(dt);
            }
          });
        } else if (dbSubjTests.length > 0) {
          combinedSubjRawTests.push(...dbSubjTests);
        } else {
          for (let i = 1; i <= 5; i++) {
            combinedSubjRawTests.push({
              id: `tbt_${bId}_${subj.id || sIdx}_${i}`,
              name: i <= 3 ? `Test-${i}` : (i === 4 ? 'Yeni Nesil 1' : 'Yeni Nesil 2'),
              questionCount: 20,
              answerKey: {}
            });
          }
        }

        const formattedTests = combinedSubjRawTests.map((t, tIdx) => {
          const matchedDbTest = directTestMap.get(String(t.id)) || directTestMap.get(String(t.id).replace(/^bt_|^tbt_/, '')) || t;
          const tName = matchedDbTest.name || matchedDbTest.title || t.name || t.title || `Test ${t.test_order || (tIdx + 1)}`;
          const testId = String(t.id || matchedDbTest.id || `t_s_${sIdx}_${tIdx}`);
          const cleanTitle = `${currentBook.title} • ${tName}`;

          const isSolved = checkIsTaskSolved(
            {
              id: testId,
              testId: testId,
              bookTestId: testId,
              realTestId: testId,
              taskType: 'kitap',
              bookId: currentBook.id,
              bookTitle: currentBook.title,
              subject: sName,
              subjectName: sName,
              unit: sName,
              topic: '',
              name: tName,
              testName: tName,
              title: cleanTitle
            },
            currentUserId,
            submissions,
            homeworks,
            studyAssignments,
            precomputedSolvedIndex,
            bookTests,
            books
          );

          const qCount = Number(matchedDbTest.questionCount || matchedDbTest.question_count || t.questionCount || t.question_count) || 12;

          return {
            ...matchedDbTest,
            id: testId,
            realTestId: testId,
            bookTestId: testId,
            bookId: currentBook.id,
            bookTitle: currentBook.title,
            title: cleanTitle,
            name: tName,
            subject: sName,
            unit: sName,
            unitId: String(subj.id || sIdx),
            topic: '',
            orderIndex: t.test_order || (tIdx + 1),
            questionCount: qCount,
            pdfUrl: matchedDbTest.pdf_url || matchedDbTest.pdfUrl || t.pdf_url || t.pdfUrl || currentBook.pdfUrl || currentBook.pdf_url || '',
            maxPage: currentBook.maxPage || currentBook.raw_data?.maxPage || null,
            hideAnswerKey: currentBook.hideAnswerKey !== false,
            answerKey: matchedDbTest.answer_key || matchedDbTest.answerKey || t.answer_key || t.answerKey,
            isCompleted: isSolved,
            sourceType: 'book',
            sourceLabel: '📚 Kitap Testi'
          };
        });

        allTests = allTests.concat(formattedTests);
        units.push({
          id: String(subj.id || sIdx),
          name: sName,
          subjectName: sName,
          tests: formattedTests,
          completedCount: formattedTests.filter(t => t.isCompleted).length,
          totalCount: formattedTests.length
        });
      }
    });

    const solvedCount = allTests.filter(t => t.isCompleted).length;
    return {
      units,
      allTests,
      totalTestsCount: allTests.length,
      solvedCount
    };
  }, [currentBook, bookTests, submissions, homeworks, studyAssignments, currentUserId, books, precomputedSolvedIndex]);

  const deferredSearch = useDeferredValue(hwSearchQuery);

  // Arama & bitenler filtresi (useCallback & useDeferredValue)
  const matchesTestFilter = useCallback((test) => {
    if (hideCompletedTasks && test.isCompleted) return false;
    if (deferredSearch.trim()) {
      const q = deferredSearch.toLowerCase();
      const match = (test.title || '').toLowerCase().includes(q) ||
                    (test.name || '').toLowerCase().includes(q) ||
                    (test.unit || '').toLowerCase().includes(q) ||
                    (test.topic || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  }, [hideCompletedTasks, deferredSearch]);

  // Haftalık Program & Ödev filtreleri (useCallback & useDeferredValue)
  const matchesFilter = useCallback((task) => {
    if (hideCompletedTasks && task.isCompleted) return false;
    if (hwFilterSubject !== 'all' && task.subject && !task.subject.toLowerCase().includes(hwFilterSubject.toLowerCase())) {
      return false;
    }
    if (deferredSearch.trim()) {
      const q = deferredSearch.toLowerCase();
      const match = (task.title || '').toLowerCase().includes(q) ||
                    (task.name || '').toLowerCase().includes(q) ||
                    (task.subtitle || '').toLowerCase().includes(q) ||
                    (task.subject || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  }, [hideCompletedTasks, hwFilterSubject, deferredSearch]);

  // Doğrudan arama yapılıyorsa eşleşen testler
  const searchMatchingTests = useMemo(() => {
    if (!deferredSearch.trim()) return [];
    return selectedBookData.allTests.filter(matchesTestFilter);
  }, [selectedBookData.allTests, deferredSearch, matchesTestFilter]);

  const currentDayGroup = useMemo(() => {
    return (weeklyProgramGrouped || []).find(g => g.key === selectedProgramDay) || weeklyProgramGrouped?.[0] || { tasks: [] };
  }, [weeklyProgramGrouped, selectedProgramDay]);

  const programTasksForDay = useMemo(() => {
    return (currentDayGroup.tasks || []).filter(matchesFilter);
  }, [currentDayGroup, matchesFilter]);

  const homeworkTasks = useMemo(() => {
    return allAssignedTasks.filter(t => t.sourceType === 'homework' && matchesFilter(t));
  }, [allAssignedTasks, matchesFilter]);

  // Tab sayıları (useMemo)
  const programTotalCount = useMemo(() => {
    return (weeklyProgramGrouped || []).reduce((acc, g) => {
      const valid = (g.tasks || []).filter(t => !hideCompletedTasks || !t.isCompleted);
      return acc + valid.length;
    }, 0);
  }, [weeklyProgramGrouped, hideCompletedTasks]);

  const homeworkTotalCount = useMemo(() => {
    return allAssignedTasks.filter(t => t.sourceType === 'homework' && (!hideCompletedTasks || !t.isCompleted)).length;
  }, [allAssignedTasks, hideCompletedTasks]);

  const physicalBooksCount = physicalBooks.length;

  if (!show) return null;

  return (
    <div
      className="hw-picker"
      role="dialog"
      aria-modal="true"
      aria-label="Çalışma Görevi ve Test Seçimi"
      style={{ '--hw-accent': themeObj?.accent || '#a855f7' }}
    >
      <div
        ref={shellRef}
        className="hw-picker-shell"
        tabIndex={-1}
        onKeyDown={handleTrapTab}
      >
        {/* ─── 1. ÜST HEADER BAR ─── */}
        <header className="hw-header">
          <div className="hw-header-top">
            <div className="hw-header-left">
              <button
                type="button"
                className="hw-back-btn"
                onClick={onClose}
                aria-label="Çalışma odasına dön"
                title="Çalışma Odasına Dön"
              >
                <ArrowLeft size={17} aria-hidden="true" />
                <span className="hw-back-label">Çalışma Odasına Dön</span>
              </button>

              <div className="hw-brand">
                <span className="hw-brand-icon" aria-hidden="true">🎯</span>
                <div className="hw-brand-text">
                  <div className="hw-title">Görev Seç &amp; Değiştir</div>
                  <div className="hw-subtitle">
                    Kitaplardan, programından veya ödevlerinden bir test seç
                  </div>
                </div>
              </div>
            </div>

            <div className="hw-header-actions">
              <button
                type="button"
                className={`hw-filter-btn ${hideCompletedTasks ? 'is-active' : ''}`}
                onClick={() => setHideCompletedTasks(!hideCompletedTasks)}
                aria-pressed={Boolean(hideCompletedTasks)}
                aria-label={hideCompletedTasks ? 'Biten testleri göster' : 'Biten testleri gizle'}
                title={hideCompletedTasks ? 'Biten testleri göster' : 'Biten testleri gizle'}
              >
                {hideCompletedTasks ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                <span className="hw-filter-label">
                  {hideCompletedTasks ? 'Bitenler Gizli' : 'Bitenleri Göster'}
                </span>
              </button>

              <button
                type="button"
                className="hw-close-btn"
                onClick={onClose}
                aria-label="Görev seçimini kapat"
                title="Kapat"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Kaynak Sekmeleri */}
          <div className="hw-tabs" role="tablist" aria-label="Görev kaynağı">
            {[
              { id: 'books', icon: '📚', label: 'Kitaplarım (Soru Bankası)', shortLabel: 'Kitaplar', count: physicalBooksCount },
              { id: 'program', icon: '📅', label: 'Ders Programı', shortLabel: 'Program', count: programTotalCount },
              { id: 'homework', icon: '📝', label: 'Atanmış Ödevler', shortLabel: 'Ödevler', count: homeworkTotalCount }
            ].map(tab => {
              const isActive = hwSourceTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`hw-tab ${isActive ? 'is-active' : ''}`}
                  onClick={() => {
                    setHwSourceTab(tab.id);
                    if (tab.id === 'books') setMobileActiveStep('books');
                  }}
                >
                  <span className="hw-tab-icon" aria-hidden="true">{tab.icon}</span>
                  <span className="hw-tab-long">{tab.label}</span>
                  <span className="hw-tab-short">{tab.shortLabel}</span>
                  <span className="hw-tab-count">{tab.count}</span>
                </button>
              );
            })}
          </div>
        </header>

        {/* ─── 2. ANA ÇALIŞMA ALANI ─── */}
        <div className="hw-body">
          {/* ================================================================= */}
          {/* SEKME 1: KİTAPLARIM - SOLDA KİTAPLAR, SAĞDA KONULAR              */}
          {/* ================================================================= */}
          {hwSourceTab === 'books' && (
            <div className="hw-books-layout">
              {/* SOL SÜTUN: DERS FİLTRELERİ & KİTAP LİSTESİ */}
              <aside className={`hw-sidebar ${isMobile && mobileActiveStep === 'topics' ? 'is-hidden-mobile' : ''}`}>
                <div className="hw-sidebar-section">
                  <div className="hw-section-label">Ders Filtresi</div>
                  <div className="hw-subject-chips">
                    {[
                      { id: 'all', name: 'Tüm Dersler', icon: '🎯' },
                      { id: 'Türkçe', name: 'Türkçe', icon: '📘' },
                      { id: 'Matematik', name: 'Matematik', icon: '📐' },
                      { id: 'Fen Bilimleri', name: 'Fen Bilimleri', icon: '🔬' },
                      { id: 'Sosyal Bilgiler', name: 'Sosyal', icon: '🌍' }
                    ].map(subj => {
                      const isSelected = hwFilterSubject === subj.id;
                      return (
                        <button
                          key={subj.id}
                          type="button"
                          aria-pressed={isSelected}
                          className={`hw-chip ${isSelected ? 'is-active' : ''}`}
                          onClick={() => setHwFilterSubject(subj.id)}
                        >
                          <span aria-hidden="true">{subj.icon}</span>
                          <span>{subj.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="hw-sidebar-section hw-books-list-section">
                  <div className="hw-list-head">
                    <div className="hw-section-label">Soru Bankaları ({visiblePhysicalBooks.length})</div>
                    <span className="hw-tap-hint">Seçmek için dokun</span>
                  </div>

                  {visiblePhysicalBooks.length === 0 ? (
                    <EmptyState
                      compact
                      emoji="📚"
                      title="Bu derste soru bankası yok"
                      desc="Farklı bir ders seçerek diğer kitaplarına göz atabilirsin."
                      action={hwFilterSubject !== 'all' ? (
                        <button type="button" className="hw-empty-btn" onClick={() => setHwFilterSubject('all')}>
                          Tüm Dersleri Göster
                        </button>
                      ) : null}
                    />
                  ) : (
                    <div className="hw-books-list">
                      {visiblePhysicalBooks.map(book => {
                        const isSelected = String(currentBook?.id) === String(book.id);
                        const bSubj = getBookSubject(book);
                        const icon = getSubjectIcon(bSubj);
                        const gradient = getSubjectGradient(bSubj);

                        return (
                          <button
                            key={book.id}
                            type="button"
                            aria-pressed={isSelected}
                            className={`hw-book-card ${isSelected ? 'is-active' : ''}`}
                            onClick={() => {
                              setSelectedBookId(book.id);
                              if (isMobile) setMobileActiveStep('topics');
                            }}
                          >
                            <span className="hw-book-icon" style={{ background: gradient }} aria-hidden="true">
                              {icon}
                            </span>
                            <span className="hw-book-info">
                              <span className="hw-book-title">{book.title}</span>
                              <span className="hw-book-meta">
                                <span>{bSubj}</span>
                                <span className="hw-dot">•</span>
                                <span className="hw-book-publisher">{book.publisher || 'Soru Bankası'}</span>
                              </span>
                            </span>
                            <ChevronRight size={17} className="hw-book-chevron" aria-hidden="true" />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </aside>

              {/* SAĞ SÜTUN: KONULAR / FASİKÜLLER */}
              <section className={`hw-topics-pane ${isMobile && mobileActiveStep === 'books' ? 'is-hidden-mobile' : ''}`}>
                {!currentBook ? (
                  <EmptyState
                    full
                    emoji="📚"
                    title="Soru bankası bulunamadı"
                    desc="Farklı bir ders filtresi seçerek tekrar deneyebilirsin."
                    action={hwFilterSubject !== 'all' ? (
                      <button type="button" className="hw-empty-btn" onClick={() => setHwFilterSubject('all')}>
                        Tüm Dersleri Göster
                      </button>
                    ) : null}
                  />
                ) : (
                  <>
                    {/* Kitap Bilgi & Arama Çubuğu */}
                    <div className="hw-book-bar">
                      <div className="hw-book-bar-top">
                        <div className="hw-book-heading">
                          {isMobile && (
                            <button
                              type="button"
                              className="hw-back-chip"
                              onClick={() => setMobileActiveStep('books')}
                              aria-label="Kitaplar listesine dön"
                            >
                              <ArrowLeft size={14} aria-hidden="true" />
                              <span>Kitaplar</span>
                            </button>
                          )}
                          <span className="hw-book-heading-icon" aria-hidden="true">
                            {getSubjectIcon(getBookSubject(currentBook))}
                          </span>
                          <div className="hw-book-heading-text">
                            <h2>{currentBook.title}</h2>
                            <div className="hw-book-heading-meta">
                              {selectedBookData.units.length} Fasikül / Ünite • Toplam {selectedBookData.totalTestsCount} Test
                            </div>
                          </div>
                        </div>

                        <div
                          className="hw-progress-chip"
                          title={`${selectedBookData.solvedCount} / ${selectedBookData.totalTestsCount} test çözüldü`}
                        >
                          <CheckCircle2 size={13} color="#34d399" aria-hidden="true" />
                          <span>{selectedBookData.solvedCount} / {selectedBookData.totalTestsCount}</span>
                          <span className="hw-progress-label">Çözüldü</span>
                        </div>
                      </div>

                      <div className="hw-search">
                        <Search size={15} aria-hidden="true" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          placeholder={`${currentBook.title} içinde test ara...`}
                          aria-label="Kitapta test ara"
                          value={hwSearchQuery}
                          onChange={e => setHwSearchQuery(e.target.value)}
                        />
                        {hwSearchQuery && (
                          <button
                            type="button"
                            className="hw-search-clear"
                            onClick={() => setHwSearchQuery('')}
                            aria-label="Aramayı temizle"
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* KONULAR LİSTESİ VEYA ARAMA SONUÇLARI */}
                    <div className="hw-scroll-area">
                      {hwSearchQuery.trim() ? (
                        <div>
                          <div className="hw-results-head">
                            <Search size={15} aria-hidden="true" />
                            <span>"{hwSearchQuery}" ile eşleşen testler ({searchMatchingTests.length})</span>
                          </div>

                          {searchMatchingTests.length === 0 ? (
                            <EmptyState
                              emoji="🔍"
                              title="Eşleşen test bulunamadı."
                              desc="Farklı bir kelime veya test adı deneyebilirsin."
                            />
                          ) : (
                            <div className="hw-test-grid">
                              {searchMatchingTests.map(test => (
                                <TestCardItem key={test.id} test={test} onSelectTask={onSelectTask} />
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div className="hw-units-head">
                            <div className="hw-units-title">
                              <span aria-hidden="true">📚</span>
                              <span>Fasiküller ve Konular ({selectedBookData.units.length})</span>
                            </div>
                            <div className="hw-units-desc">
                              Testleri görmek ve çözmek için bir konuya dokun; testler ayrı pencerede açılır.
                            </div>
                          </div>

                          {selectedBookData.units.length === 0 ? (
                            <EmptyState
                              emoji="📭"
                              title="Bu kitapta konu bulunamadı."
                              desc="Kitabın içerikleri henüz eklenmemiş olabilir."
                            />
                          ) : (
                            <div className="hw-unit-grid">
                              {selectedBookData.units.map((unit, uIdx) => {
                                const isDone = unit.completedCount === unit.totalCount && unit.totalCount > 0;
                                const pct = unit.totalCount > 0
                                  ? Math.round((unit.completedCount / unit.totalCount) * 100)
                                  : 0;

                                return (
                                  <button
                                    key={unit.id}
                                    type="button"
                                    className={`hw-unit-card ${isDone ? 'is-done' : ''}`}
                                    onClick={() => setSelectedUnitForModal(unit)}
                                  >
                                    <span className="hw-unit-top">
                                      <span className="hw-unit-left">
                                        <span className="hw-unit-num" aria-hidden="true">
                                          {isDone ? <Check size={18} /> : (uIdx + 1)}
                                        </span>
                                        <span className="hw-unit-info">
                                          <span className="hw-unit-name">{unit.name}</span>
                                          <span className="hw-unit-meta">
                                            {unit.totalCount} Test • {unit.completedCount} Çözüldü
                                          </span>
                                        </span>
                                      </span>
                                      <span className="hw-unit-cta">
                                        <span>Testleri Aç</span>
                                        <ChevronRight size={14} aria-hidden="true" />
                                      </span>
                                    </span>

                                    <span className="hw-unit-progress">
                                      <span className="hw-unit-bar">
                                        <span className="hw-unit-bar-fill" style={{ width: `${pct}%` }} />
                                      </span>
                                      <span className="hw-unit-pct">%{pct}</span>
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )}
              </section>
            </div>
          )}

          {/* ================================================================= */}
          {/* SEKME 2: HAFTALIK DERS PROGRAMI                                   */}
          {/* ================================================================= */}
          {hwSourceTab === 'program' && (
            <div className="hw-tab-panel">
              <div className="hw-day-strip" aria-label="Haftanın günleri">
                {weeklyProgramGrouped.map(day => {
                  const isSelected = selectedProgramDay === day.key;
                  const count = (day.tasks || []).filter(t => !hideCompletedTasks || !t.isCompleted).length;
                  return (
                    <button
                      key={day.key}
                      type="button"
                      aria-pressed={isSelected}
                      className={`hw-day-chip ${isSelected ? 'is-active' : ''}`}
                      onClick={() => setSelectedProgramDay(day.key)}
                    >
                      <span aria-hidden="true">{day.icon}</span>
                      <span>{day.long}</span>
                      <span className="hw-day-count">{count}</span>
                    </button>
                  );
                })}
              </div>

              <div className="hw-scroll-area">
                {programTasksForDay.length > 0 ? (
                  <div className="hw-test-grid">
                    {programTasksForDay.map(task => (
                      <ProgramTaskCard key={task.id || task.dedupeKey} task={task} onSelectTask={onSelectTask} />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    emoji="📅"
                    title={`${currentDayGroup.long || 'Bu gün'} için kayıtlı görev bulunamadı.`}
                    desc={
                      deferredSearch.trim() || hwFilterSubject !== 'all'
                        ? 'Arama veya ders filtresini temizleyip tekrar deneyebilirsin.'
                        : hideCompletedTasks
                          ? 'Bitenleri göstererek tamamlanan görevleri görebilirsin.'
                          : 'Programına yeni görev eklediğinde burada görünecek.'
                    }
                  />
                )}
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* SEKME 3: ATANMIŞ ÖDEVLER                                          */}
          {/* ================================================================= */}
          {hwSourceTab === 'homework' && (
            <div className="hw-tab-panel">
              <div className="hw-toolbar">
                <div className="hw-search">
                  <Search size={15} aria-hidden="true" />
                  <input
                    type="text"
                    placeholder="Ödev başlığı veya ders ara..."
                    aria-label="Ödev ara"
                    value={hwSearchQuery}
                    onChange={e => setHwSearchQuery(e.target.value)}
                  />
                  {hwSearchQuery && (
                    <button
                      type="button"
                      className="hw-search-clear"
                      onClick={() => setHwSearchQuery('')}
                      aria-label="Aramayı temizle"
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              <div className="hw-scroll-area">
                {homeworkTasks.length > 0 ? (
                  <div className="hw-test-grid">
                    {homeworkTasks.map(task => (
                      <ProgramTaskCard key={task.id || task.dedupeKey} task={task} onSelectTask={onSelectTask} />
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    emoji="📝"
                    title="Atanmış ödev bulunamadı."
                    desc={
                      deferredSearch.trim()
                        ? 'Farklı bir başlık veya ders adıyla aramayı dene.'
                        : hideCompletedTasks
                          ? 'Bitenleri göstererek tamamlanan ödevleri görebilirsin.'
                          : 'Öğretmenin yeni ödev atadığında burada görünecek.'
                    }
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ─── 3. KONU TESTLERİ PENCERESİ ─── */}
      {selectedUnitForModal && (
        <TopicTestsModal
          unit={selectedUnitForModal}
          bookTitle={currentBook?.title || 'Soru Bankası'}
          onClose={() => setSelectedUnitForModal(null)}
          onSelectTask={onSelectTask}
          hideCompletedTasks={hideCompletedTasks}
          isMobile={isMobile}
        />
      )}
    </div>
  );
});

// ─── Yardımcı: Boş durum bileşeni ───
function EmptyState({ emoji, title, desc, action, full = false, compact = false }) {
  return (
    <div className={`hw-empty ${full ? 'hw-empty--full' : ''} ${compact ? 'hw-empty--compact' : ''}`}>
      <div className="hw-empty-emoji" aria-hidden="true">{emoji}</div>
      <div className="hw-empty-title">{title}</div>
      {desc && <div className="hw-empty-desc">{desc}</div>}
      {action}
    </div>
  );
}

// ─── 📂 KONUYA TIKLAYINCA AÇILAN TESTLER PENCERESİ ───
function TopicTestsModal({ unit, bookTitle, onClose, onSelectTask, hideCompletedTasks, isMobile }) {
  const [localSearch, setLocalSearch] = useState('');
  const sheetRef = useRef(null);

  // Açılışta odağı pencereye taşı, kapanınca açan kontrole geri dön
  useEffect(() => {
    const previous = document.activeElement;
    sheetRef.current?.focus({ preventScroll: true });
    return () => {
      if (previous && previous.isConnected && typeof previous.focus === 'function') {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);

  const handleTrapTab = (e) => {
    if (e.key !== 'Tab') return;
    e.stopPropagation();
    const root = sheetRef.current;
    if (!root) return;
    const focusables = Array.from(
      root.querySelectorAll('button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
    ).filter(el => el.getClientRects().length > 0);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || active === root)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const filteredTests = useMemo(() => {
    return (unit.tests || []).filter(t => {
      if (hideCompletedTasks && t.isCompleted) return false;
      if (localSearch.trim()) {
        const q = localSearch.toLowerCase();
        const match = (t.name || '').toLowerCase().includes(q) ||
                      (t.title || '').toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [unit.tests, hideCompletedTasks, localSearch]);

  return (
    <div className="hw-topic-overlay" onClick={onClose} role="presentation">
      <div
        ref={sheetRef}
        className="hw-topic-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={`${unit.name} testleri`}
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        onKeyDown={handleTrapTab}
      >
        {/* Pencere Başlığı */}
        <div className="hw-topic-header">
          <div className="hw-topic-heading">
            <span className="hw-topic-icon" aria-hidden="true">📂</span>
            <div className="hw-topic-title-wrap">
              <div className="hw-topic-title">{unit.name}</div>
              <div className="hw-topic-meta">
                {bookTitle} • {unit.totalCount} Test • {unit.completedCount} Çözüldü
              </div>
            </div>
          </div>

          <button
            type="button"
            className="hw-topic-close"
            onClick={onClose}
            aria-label="Test penceresini kapat"
            title="Kapat"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {/* Arama ve Sayaç Şeridi */}
        <div className="hw-topic-toolbar">
          <div className="hw-search">
            <Search size={14} aria-hidden="true" />
            <input
              type="text"
              placeholder={`${unit.name} içinde test ara...`}
              aria-label="Konuda test ara"
              value={localSearch}
              onChange={e => setLocalSearch(e.target.value)}
            />
            {localSearch && (
              <button
                type="button"
                className="hw-search-clear"
                onClick={() => setLocalSearch('')}
                aria-label="Aramayı temizle"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="hw-topic-count">
            {filteredTests.length} Test{!isMobile && ' Gösteriliyor'}
          </div>
        </div>

        {/* Testler Grid Alanı */}
        <div className="hw-topic-grid">
          {filteredTests.length === 0 ? (
            <EmptyState
              emoji="🔍"
              title="Eşleşen test bulunamadı."
              desc={localSearch.trim() ? 'Farklı bir test adı deneyebilirsin.' : 'Bu konuda gösterilecek test yok.'}
            />
          ) : (
            filteredTests.map(test => (
              <TestCardItem key={test.id} test={test} onSelectTask={onSelectTask} />
            ))
          )}
        </div>

        {/* Pencere Altı */}
        <div className="hw-topic-footer">
          <div className="hw-topic-footnote">
            {unit.totalCount} testten {unit.completedCount} tanesi çözüldü
          </div>
          <button type="button" className="hw-topic-done-btn" onClick={onClose}>
            Pencereyi Kapat
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── TEKİL TEST KARTI (TIKLAYINCA ODAYA ALIR - MEMO) ───
const TestCardItem = React.memo(function TestCardItem({ test, onSelectTask }) {
  return (
    <button
      type="button"
      className={`hw-test-card ${test.isCompleted ? 'is-done' : ''}`}
      onClick={() => onSelectTask(test)}
    >
      <span className="hw-test-info">
        <span className="hw-test-badges">
          <span className="hw-badge hw-badge--blue">{test.questionCount || 12} Soru</span>

          {test.answerKey && (
            <span className="hw-badge hw-badge--purple">
              <span aria-hidden="true">🔑</span> Cevap Anahtarlı
            </span>
          )}

          {test.isCompleted ? (
            <span className="hw-badge hw-badge--green">
              <CheckCircle2 size={11} aria-hidden="true" /> Çözüldü
            </span>
          ) : (
            <span className="hw-badge hw-badge--muted">Çözülmedi</span>
          )}
        </span>

        <span className="hw-test-name">{test.name || test.title}</span>
      </span>

      <span className="hw-card-cta">
        <span>{test.isCompleted ? 'Yeniden Çöz' : 'Odaya Al'}</span>
        <ArrowRight size={14} aria-hidden="true" />
      </span>
    </button>
  );
});

// ─── YARDIMCI GÖREV KARTI (DERS PROGRAMI & ÖDEVLER İÇİN - MEMO) ───
const ProgramTaskCard = React.memo(function ProgramTaskCard({ task, onSelectTask }) {
  const isReading = task.isReadingTask ||
    task.taskType === 'okuma' ||
    task.subject === 'Kitap Okuma' ||
    (task.title && task.title.toLowerCase().includes('kitap okuma'));
  const sub = task.bookTitle || task.unit || task.topic;

  return (
    <button
      type="button"
      className={`hw-test-card ${task.isCompleted ? 'is-done' : ''}`}
      onClick={() => onSelectTask(task)}
    >
      <span className="hw-test-info">
        <span className="hw-test-badges">
          <span className="hw-badge hw-badge--indigo">{task.subject || 'Ders'}</span>
          <span className="hw-badge hw-badge--muted">
            {isReading ? '📖 Okuma Görevi' : `${task.questionCount || 12} Soru`}
          </span>
          {task.isCompleted && (
            <span className="hw-badge hw-badge--green">
              <CheckCircle2 size={11} aria-hidden="true" /> Çözüldü
            </span>
          )}
        </span>

        <span className="hw-test-name">
          {task.title || task.name || (isReading ? 'Kitap Okuma' : 'Test')}
        </span>

        {sub && (
          <span className="hw-test-sub">
            {task.bookTitle ? `${task.bookTitle} • ` : ''}{task.unit || task.topic}
          </span>
        )}
      </span>

      <span className="hw-card-cta">
        <span>{task.isCompleted ? 'Yeniden Çöz' : 'Odaya Al'}</span>
        <ArrowRight size={14} aria-hidden="true" />
      </span>
    </button>
  );
});
