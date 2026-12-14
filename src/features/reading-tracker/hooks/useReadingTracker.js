import { useState, useMemo, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { useReading } from '../../../context/ReadingContext';
import {
  sortToReadBooks,
  computeToReadQueuePlan,
  computeMax7DayPages,
} from '../domain/readingSelectors';

export function useReadingTracker() {
  const {
    books,
    isLoading,
    activeStudentId,
    setActiveStudentId,
    isTeacherPreview,
    studentMembers,
    refreshReading,
    stats,
    addBook,
    addBooksBulk,
    updateBook,
    deleteBook,
    deleteBooksBulk,
    removeDuplicateBooks,
    moveBookOrder,
    setBookOrderRank,
    reorderToReadBooks,
    startReadingBook,
    updateReadingProgress,
    completeBook,
    uncompleteBook,
    logManualReading,
  } = useReading();

  const [activeTab, setActiveTab] = useState('reading'); // 'reading' | 'to_read' | 'completed'
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedBookIds, setSelectedBookIds] = useState(() => new Set());
  const [draggedBookId, setDraggedBookId] = useState(null);
  const [dragOverBookId, setDragOverBookId] = useState(null);

  // Modals state
  const [isReorderModalOpen, setIsReorderModalOpen] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleInitialBookIds, setScheduleInitialBookIds] = useState([]);
  const [isProgressModalOpen, setIsProgressModalOpen] = useState(false);
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [isQuickLogModalOpen, setIsQuickLogModalOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState(null);

  // Add / Edit book form
  const [formTitle, setFormTitle] = useState('');
  const [formAuthor, setFormAuthor] = useState('');
  const [formTotalPages, setFormTotalPages] = useState('200');
  const [formCurrentPage, setFormCurrentPage] = useState('0');
  const [formCategory, setFormCategory] = useState('Roman');
  const [formColor, setFormColor] = useState('indigo');
  const [formStatus, setFormStatus] = useState('reading');

  // Progress modal form
  const [progressPage, setProgressPage] = useState('');
  const [progressMinutes, setProgressMinutes] = useState('30');

  // Finish modal form
  const [finishRating, setFinishRating] = useState(5);
  const [finishReview, setFinishReview] = useState('');

  // Quick log form
  const [quickPages, setQuickPages] = useState('20');
  const [quickTitle, setQuickTitle] = useState('');

  const readingBooks = useMemo(
    () => (books || []).filter((b) => b.status === 'reading'),
    [books]
  );

  const toReadBooks = useMemo(() => sortToReadBooks(books), [books]);

  const { totalToReadPages, cumulativeRanges } = useMemo(
    () => computeToReadQueuePlan(toReadBooks),
    [toReadBooks]
  );

  const completedBooks = useMemo(
    () => (books || []).filter((b) => b.status === 'completed'),
    [books]
  );

  const max7DayPages = useMemo(
    () => computeMax7DayPages(stats?.last7Days),
    [stats?.last7Days]
  );

  const handleOpenAdd = useCallback(
    (defaultStatus = activeTab) => {
      setFormTitle('');
      setFormAuthor('');
      setFormTotalPages('200');
      setFormCurrentPage('0');
      setFormCategory('Roman');
      setFormColor('indigo');
      setFormStatus(defaultStatus);
      setSelectedBook(null);
      setIsAddModalOpen(true);
    },
    [activeTab]
  );

  const handleOpenEdit = useCallback((book) => {
    setSelectedBook(book);
    setFormTitle(book.title || '');
    setFormAuthor(book.author || '');
    setFormTotalPages(String(book.totalPages || 100));
    setFormCurrentPage(String(book.currentPage || 0));
    setFormCategory(book.category || 'Roman');
    setFormColor(book.color || 'indigo');
    setFormStatus(book.status || 'reading');
    setIsAddModalOpen(true);
  }, []);

  const handleSaveBook = useCallback(
    (e) => {
      e.preventDefault();
      if (!formTitle.trim()) return;
      const payload = {
        title: formTitle.trim(),
        author: formAuthor.trim(),
        totalPages: Number(formTotalPages) || 100,
        currentPage: Number(formCurrentPage) || 0,
        category: formCategory,
        color: formColor,
        status: formStatus,
      };
      if (selectedBook) {
        updateBook(selectedBook.id, payload);
      } else {
        addBook(payload);
      }
      setIsAddModalOpen(false);
    },
    [
      formTitle,
      formAuthor,
      formTotalPages,
      formCurrentPage,
      formCategory,
      formColor,
      formStatus,
      selectedBook,
      updateBook,
      addBook,
    ]
  );

  const handleAddBulk = useCallback(
    (booksList) => {
      if (!booksList || booksList.length === 0) return;
      addBooksBulk(booksList);
      try {
        confetti({ particleCount: 75, spread: 65, origin: { y: 0.6 } });
      } catch {
        // Ignore confetti errors in headless mode
      }
      const targetStatus = booksList[0]?.status || 'to_read';
      setActiveTab(targetStatus);
    },
    [addBooksBulk]
  );

  const handleOpenFinish = useCallback((book) => {
    setSelectedBook(book);
    setFinishRating(5);
    setFinishReview(book.notes || '');
    setIsFinishModalOpen(true);
  }, []);

  const handleOpenProgress = useCallback((book) => {
    setSelectedBook(book);
    setProgressPage(String(book.currentPage || 0));
    setProgressMinutes('30');
    setIsProgressModalOpen(true);
  }, []);

  const handleSaveProgress = useCallback(
    (e) => {
      e.preventDefault();
      if (!selectedBook) return;
      const targetPage = Number(progressPage);
      updateReadingProgress(selectedBook.id, targetPage, Number(progressMinutes) || 0);
      setIsProgressModalOpen(false);
      if (targetPage >= selectedBook.totalPages) {
        handleOpenFinish(selectedBook);
      }
    },
    [selectedBook, progressPage, progressMinutes, updateReadingProgress, handleOpenFinish]
  );

  const handleSaveFinish = useCallback(
    (e) => {
      e.preventDefault();
      if (!selectedBook) return;
      completeBook(selectedBook.id, {
        rating: finishRating,
        review: finishReview,
      });
      setIsFinishModalOpen(false);
      try {
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      } catch {
        // Ignore confetti errors
      }
    },
    [selectedBook, finishRating, finishReview, completeBook]
  );

  const handleSaveQuickLog = useCallback(
    (e) => {
      e.preventDefault();
      const count = Number(quickPages) || 0;
      if (count <= 0) return;
      logManualReading(
        quickTitle || readingBooks[0]?.title || 'Kitap Okuma',
        count,
        30
      );
      setIsQuickLogModalOpen(false);
    },
    [quickPages, quickTitle, readingBooks, logManualReading]
  );

  const handleCleanDuplicates = useCallback(() => {
    const dupCount = stats?.duplicateCount || 0;
    if (dupCount <= 0) {
      window.alert('Yinelenen (çift) kitap bulunamadı.');
      return;
    }
    const confirmed = window.confirm(
      `Tespit edilen ${dupCount} adet mükerrer kitap silinecektir.\n\nHer kitabın tek bir orijinal kopyası korunacaktır.\n\nOnaylıyor musunuz?`
    );
    if (confirmed) {
      const removed = removeDuplicateBooks();
      window.alert(`${removed || dupCount} adet mükerrer kitap başarıyla temizlendi!`);
    }
  }, [stats?.duplicateCount, removeDuplicateBooks]);

  const toggleSelectBook = useCallback((id) => {
    setSelectedBookIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleSelectAllToRead = useCallback(() => {
    setSelectedBookIds((prev) => {
      if (prev.size === toReadBooks.length) return new Set();
      return new Set(toReadBooks.map((b) => b.id));
    });
  }, [toReadBooks]);

  const handleDeleteSelected = useCallback(() => {
    if (selectedBookIds.size === 0) return;
    if (
      window.confirm(
        `Seçilen ${selectedBookIds.size} adet kitabı silmek istediğinize emin misiniz?`
      )
    ) {
      deleteBooksBulk(Array.from(selectedBookIds));
      setSelectedBookIds(new Set());
      setIsSelectMode(false);
    }
  }, [selectedBookIds, deleteBooksBulk]);

  const handlePromptOrderRank = useCallback(
    (book, currentRank) => {
      const input = window.prompt(
        `"${book.title}" kitabını kaçıncı sıraya taşımak istiyorsunuz?\n(1 ile ${toReadBooks.length} arasında bir sayı girin):`,
        String(currentRank)
      );
      if (!input) return;
      const target = parseInt(input.trim(), 10);
      if (!Number.isNaN(target) && target >= 1) {
        setBookOrderRank(book.id, target);
      }
    },
    [toReadBooks.length, setBookOrderRank]
  );

  const handleDragStart = useCallback((e, bookId) => {
    e.dataTransfer.setData('text/plain', bookId);
    e.dataTransfer.effectAllowed = 'move';
    setDraggedBookId(bookId);
  }, []);

  const handleDragOver = useCallback(
    (e, bookId) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      if (dragOverBookId !== bookId) {
        setDragOverBookId(bookId);
      }
    },
    [dragOverBookId]
  );

  const handleDrop = useCallback(
    (e, targetBookId) => {
      e.preventDefault();
      const sourceId = e.dataTransfer.getData('text/plain') || draggedBookId;
      setDraggedBookId(null);
      setDragOverBookId(null);

      if (!sourceId || sourceId === targetBookId) return;

      const ids = toReadBooks.map((b) => b.id);
      const sourceIndex = ids.indexOf(sourceId);
      const targetIndex = ids.indexOf(targetBookId);

      if (sourceIndex >= 0 && targetIndex >= 0) {
        ids.splice(sourceIndex, 1);
        ids.splice(targetIndex, 0, sourceId);
        reorderToReadBooks(ids);
      }
    },
    [draggedBookId, toReadBooks, reorderToReadBooks]
  );

  const handleDragEnd = useCallback(() => {
    setDraggedBookId(null);
    setDragOverBookId(null);
  }, []);

  const openScheduleModalWithIds = useCallback((ids) => {
    setScheduleInitialBookIds(ids);
    setIsScheduleModalOpen(true);
  }, []);

  return {
    isLoading,
    activeStudentId,
    setActiveStudentId,
    isTeacherPreview,
    studentMembers,
    refreshReading,
    stats,
    readingBooks,
    toReadBooks,
    completedBooks,
    totalToReadPages,
    cumulativeRanges,
    max7DayPages,
    activeTab,
    setActiveTab,
    viewMode,
    setViewMode,
    isSelectMode,
    setIsSelectMode,
    selectedBookIds,
    setSelectedBookIds,
    draggedBookId,
    dragOverBookId,
    isReorderModalOpen,
    setIsReorderModalOpen,
    isAddModalOpen,
    setIsAddModalOpen,
    isBulkModalOpen,
    setIsBulkModalOpen,
    isScheduleModalOpen,
    setIsScheduleModalOpen,
    scheduleInitialBookIds,
    openScheduleModalWithIds,
    isProgressModalOpen,
    setIsProgressModalOpen,
    isFinishModalOpen,
    setIsFinishModalOpen,
    isQuickLogModalOpen,
    setIsQuickLogModalOpen,
    selectedBook,
    formState: {
      formTitle,
      setFormTitle,
      formAuthor,
      setFormAuthor,
      formTotalPages,
      setFormTotalPages,
      formCurrentPage,
      setFormCurrentPage,
      formCategory,
      setFormCategory,
      formColor,
      setFormColor,
      formStatus,
      setFormStatus,
      progressPage,
      setProgressPage,
      progressMinutes,
      setProgressMinutes,
      finishRating,
      setFinishRating,
      finishReview,
      setFinishReview,
      quickPages,
      setQuickPages,
      quickTitle,
      setQuickTitle,
    },
    actions: {
      deleteBook,
      moveBookOrder,
      setBookOrderRank,
      reorderToReadBooks,
      startReadingBook,
      uncompleteBook,
      handleOpenAdd,
      handleOpenEdit,
      handleSaveBook,
      handleAddBulk,
      handleOpenProgress,
      handleSaveProgress,
      handleOpenFinish,
      handleSaveFinish,
      handleSaveQuickLog,
      handleCleanDuplicates,
      toggleSelectBook,
      handleSelectAllToRead,
      handleDeleteSelected,
      handlePromptOrderRank,
      handleDragStart,
      handleDragOver,
      handleDrop,
      handleDragEnd,
    },
  };
}
