import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  BookOpen,
  BookMarked,
  ClipboardCheck,
  GraduationCap,
  Users,
  Award,
  AlertTriangle,
  Headphones,
  Calendar,
  ArrowRight,
  X,
  Sparkles,
  Sun,
  Moon,
  ShieldCheck,
  Scissors,
  Compass,
  Target,
  Eye,
  BarChart2,
  FileText,
  Wand2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCurriculum } from '../context/CurriculumContext';
import { useQuestionBank } from '../context/QuestionBankContext';
import { useTrackedBooks } from '../context/TrackedBookContext';
import { useUser } from '../context/UserContext';
import { useTheme } from '../context/ThemeContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { useNavBadges } from '../hooks/useNavBadges';
import { getSubjectTheme } from '../config/subjectThemes';

export default function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tümü');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  const { currentUser } = useAuth();
  const { data: curData } = useCurriculum();
  const { tests = [] } = useQuestionBank();
  const { books = [] } = useTrackedBooks();
  const { users = [] } = useUser();
  const { isDark, toggleTheme } = useTheme();
  const { selectStudent, openStudentWorkspace, openStudentPreview } = useWorkspace();
  const { assignedRoadmapCount, isCoachedStudent } = useNavBadges();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleNativeBack = (e) => {
      if (isOpen) {
        e.preventDefault();
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('native_back_press', handleNativeBack);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('native_back_press', handleNativeBack);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
      setSelectedIndex(0);
    } else {
      setQuery('');
      setActiveCategory('Tümü');
    }
  }, [isOpen]);

  const isStudent = currentUser?.role === 'student';
  const isTeacherOrAdmin = currentUser?.role === 'teacher' || currentUser?.role === 'admin';

  const quickShortcuts = useMemo(() => {
    if (isStudent) {
      return [
        { id: 'qs-home', title: 'Ana Sayfa', url: '/student-v2', icon: Sparkles, tone: 'from-indigo-500 to-violet-600' },
        { id: 'qs-setup', title: 'Kurulum ve Ayarlarım', url: '/student/setup', icon: Wand2, tone: 'from-violet-500 to-purple-600' },
        { id: 'qs-dersler', title: 'Dersler ve Konular', url: '/student/dersler', icon: GraduationCap, tone: 'from-indigo-500 to-sky-600' },
        { id: 'qs-gelisim', title: 'Gelişimim ve Sonuçlar', url: '/student/gelisim', icon: BarChart2, tone: 'from-emerald-500 to-teal-600' },
        { id: 'qs-study', title: 'Çalışma Odası', url: '/study-room', icon: Headphones, tone: 'from-fuchsia-500 to-rose-500' },
        ...(assignedRoadmapCount > 0 ? [{ id: 'qs-konu', title: 'Konu Yol Haritam', url: '/student/konu-takibi', icon: GraduationCap, tone: 'from-emerald-500 to-teal-600' }] : []),
        { id: 'qs-meb', title: 'Okul Takvimi (MEB)', url: '/student/meb-curriculum', icon: Calendar, tone: 'from-violet-500 to-indigo-600' },
        ...(isCoachedStudent ? [{ id: 'qs-hw', title: 'Ödevlerim', url: '/student/homeworks', icon: BookMarked, tone: 'from-rose-500 to-orange-500' }] : []),
        { id: 'qs-books', title: 'Kitaplarım', url: '/student/books', icon: BookOpen, tone: 'from-sky-400 to-blue-600' },
        { id: 'qs-adim', title: 'Adım Planım', url: '/student/roadmap', icon: Compass, tone: 'from-violet-500 to-purple-600' },
        { id: 'qs-wrong', title: 'Hatalarım & Boşlarım', url: '/wrong-answers', icon: AlertTriangle, tone: 'from-amber-500 to-rose-500' },
        { id: 'qs-theme', title: isDark ? 'Açık Tema' : 'Koyu Tema', action: toggleTheme, icon: isDark ? Sun : Moon, tone: 'from-slate-600 to-slate-800' }
      ];
    }

    if (isTeacherOrAdmin) {
      return [
        {
          id: 'qt-main',
          title: currentUser?.role === 'admin' ? 'Admin Merkezi' : 'Öğretmen Paneli',
          url: currentUser?.role === 'admin' ? '/admin' : '/teacher',
          icon: Users,
          tone: 'from-indigo-500 to-violet-600'
        },
        { id: 'qt-workspace', title: 'Öğrenci Çalışma Alanı', url: '/teacher/workspace', icon: Compass, tone: 'from-sky-500 to-indigo-600' },
        { id: 'qt-ops', title: 'Operasyon & Onay', url: '/operations', icon: ShieldCheck, tone: 'from-rose-500 to-pink-600' },
        { id: 'qt-studio', title: 'İçerik Stüdyosu', url: '/studio', icon: BookOpen, tone: 'from-cyan-500 to-teal-600' },
        { id: 'qt-preview', title: 'Öğrenci Önizle (v2)', url: '/student-v2', icon: Eye, tone: 'from-fuchsia-500 to-violet-600' },
        { id: 'qt-meb', title: 'Okul Takvimi (MEB)', url: '/meb-curriculum', icon: Calendar, tone: 'from-violet-500 to-indigo-600' },
        { id: 'qt-konu', title: 'Konu Yol Haritaları', url: '/konu-takibi', icon: GraduationCap, tone: 'from-emerald-500 to-teal-600' },
        { id: 'qt-theme', title: isDark ? 'Açık Tema' : 'Koyu Tema', action: toggleTheme, icon: isDark ? Sun : Moon, tone: 'from-slate-600 to-slate-800' }
      ];
    }

    return [
      { id: 'qg-theme', title: isDark ? 'Açık Tema' : 'Koyu Tema', action: toggleTheme, icon: isDark ? Sun : Moon, tone: 'from-indigo-500 to-violet-600' }
    ];
  }, [isStudent, isTeacherOrAdmin, currentUser?.role, isDark, toggleTheme, assignedRoadmapCount, isCoachedStudent]);

  const searchableItems = useMemo(() => {
    const items = [];

    items.push({
      id: 'action-theme-toggle',
      title: isDark ? 'Temayı Açık Yap (Gündüz Modu ☀️)' : 'Temayı Koyu Yap (Gece Modu 🌙)',
      subtitle: isDark ? 'Ferah açık pastel tema renklerine geç' : 'Göz yormayan koyu temaya geç',
      category: 'Sayfalar',
      action: () => toggleTheme(),
      icon: isDark ? Sun : Moon,
      color: isDark ? '#fbbf24' : '#6366f1'
    });

    if (isStudent) {
      items.push(
        { id: 'p-home-v2', title: 'Ana Sayfa (Öğrenci Merkezi)', category: 'Sayfalar', url: '/student-v2', icon: Sparkles },
        { id: 'p-setup', title: 'Kurulum ve Ayarlarım (Sınıf, Ders, Kitap, Plan)', category: 'Sayfalar', url: '/student/setup', icon: Wand2 },
        { id: 'p-dersler', title: 'Dersler & Konular (MEB, Özetler, Yol Haritası)', category: 'Sayfalar', url: '/student/dersler', icon: GraduationCap },
        { id: 'p-gelisim', title: 'Gelişimim & Sonuçlar (Testler, Denemeler, Hatalar)', category: 'Sayfalar', url: '/student/gelisim', icon: BarChart2 },
        { id: 'p-dash', title: 'Klasik Öğrenci Paneli', category: 'Sayfalar', url: '/student', icon: GraduationCap },
        ...(isCoachedStudent ? [{ id: 'p-hw', title: 'Ödevlerim', category: 'Sayfalar', url: '/student/homeworks', icon: BookMarked }] : []),
        { id: 'p-study', title: 'Çalışma Odası (Pomodoro)', category: 'Sayfalar', url: '/study-room', icon: Headphones },
        { id: 'p-meb', title: 'Okul Takvimi (MEB)', category: 'Sayfalar', url: '/student/meb-curriculum', icon: Calendar },
        ...(assignedRoadmapCount > 0 ? [{ id: 'p-konu-takibi', title: 'Konu Yol Haritam', category: 'Sayfalar', url: '/student/konu-takibi', icon: GraduationCap }] : []),
        { id: 'p-sum', title: 'Ders Özetleri', category: 'Sayfalar', url: '/student/summaries', icon: FileText },
        { id: 'p-books', title: 'Kitaplarım', category: 'Sayfalar', url: '/student/books', icon: BookOpen },
        { id: 'p-read', title: 'Kitap Okuma Takibi', category: 'Sayfalar', url: '/student/reading', icon: BookMarked },
        { id: 'p-exams', title: 'Denemelerim', category: 'Sayfalar', url: '/student/exams', icon: ClipboardCheck },
        { id: 'p-res', title: 'Sonuçlarım & Karnem', category: 'Sayfalar', url: '/student-results', icon: Award },
        { id: 'p-wrong', title: 'Hatalarım & Boşlarım', category: 'Sayfalar', url: '/wrong-answers', icon: AlertTriangle },
        { id: 'p-prog', title: 'Çalışma Planım', category: 'Sayfalar', url: '/my-program', icon: Calendar },
        { id: 'p-goals', title: 'Hedefler & Rutinler', category: 'Sayfalar', url: '/goals', icon: Target },
        { id: 'p-road', title: 'Adım Planım', category: 'Sayfalar', url: '/student/roadmap', icon: Compass },
        ...(isCoachedStudent ? [{ id: 'p-coach', title: 'Koçluk Dosyam', category: 'Sayfalar', url: '/my-coaching', icon: Target }] : [])
      );
    }

    if (isTeacherOrAdmin) {
      items.push(
        { id: 'p-tdash', title: 'Öğretmen Masası', category: 'Sayfalar', url: '/teacher', icon: Users },
        { id: 'p-twork', title: 'Öğrenci Çalışma Alanı (Tek Ekran)', category: 'Sayfalar', url: '/teacher/workspace', icon: Compass },
        { id: 'p-tops', title: 'Operasyon & Onay Merkezi', category: 'Sayfalar', url: '/operations', icon: ShieldCheck },
        { id: 'p-tstudio', title: 'İçerik & Müfredat Stüdyosu', category: 'Sayfalar', url: '/studio', icon: BookOpen },
        { id: 'p-tanaliz', title: 'Analiz & Rapor Merkezi', category: 'Sayfalar', url: '/analytics-hub', icon: BarChart2 },
        ...(currentUser?.role === 'admin'
          ? [{ id: 'p-admin', title: 'Admin Kontrol Merkezi', category: 'Sayfalar', url: '/admin', icon: ShieldCheck }]
          : []),
        { id: 'p-preview', title: 'Öğrenci Gözüyle Önizle (v2)', subtitle: 'Seçili öğrencinin v2 komuta merkezini aç', category: 'Sayfalar', url: '/student-v2', icon: Eye },
        { id: 'p-tapprovals', title: 'Onay Merkezi (Manuel Test & Yazılı)', category: 'Sayfalar', url: '/approvals', icon: ShieldCheck },
        { id: 'p-thw', title: 'Ödev Yönetimi & Dağıtım', category: 'Sayfalar', url: '/homeworks', icon: BookMarked },
        { id: 'p-trem', title: 'Telafi & Ustalık Merkezi', category: 'Sayfalar', url: '/remedials', icon: Scissors },
        { id: 'p-teval', title: 'Değerlendirmeler & Raporlar', category: 'Sayfalar', url: '/evaluations', icon: ClipboardCheck },
        { id: 'p-tmeb', title: 'Okul Takvimi (MEB)', category: 'Sayfalar', url: '/meb-curriculum', icon: Calendar },
        { id: 'p-tkonu', title: 'Konu Yol Haritaları', category: 'Sayfalar', url: '/konu-takibi', icon: GraduationCap },
        { id: 'p-tq', title: 'Soru Bankası & Testler', category: 'Sayfalar', url: '/questions', icon: BookOpen },
        { id: 'p-tbooks', title: 'Kitap Takip Merkezi', category: 'Sayfalar', url: '/books', icon: BookMarked },
        { id: 'p-tsum', title: 'Ders Özetleri Editörü', category: 'Sayfalar', url: '/summaries', icon: FileText },
        { id: 'p-tplans', title: 'Adım Zinciri Planları', category: 'Sayfalar', url: '/study-plans', icon: Compass },
        { id: 'p-tread', title: 'Kitap Okuma Takibi', category: 'Sayfalar', url: '/reading', icon: BookMarked },
        { id: 'p-tscales', title: 'Gözlem & Değerlendirme Ölçekleri', category: 'Sayfalar', url: '/scales', icon: Award },
        { id: 'p-toptik', title: 'Fiziki Deneme & Optik', category: 'Sayfalar', url: '/physical-exam', icon: Award },
        { id: 'p-tslicer', title: 'PDF Soru Kırpıcı', category: 'Sayfalar', url: '/pdf-slicer', icon: Scissors },
        { id: 'p-tstats', title: 'İstatistik & Analiz', category: 'Sayfalar', url: '/statistics', icon: BarChart2 }
      );

      users
        .filter((u) => u && u.role === 'student')
        .forEach((std) => {
          items.push({
            id: `std-${std.id}`,
            student: std,
            title: std.name || 'İsimsiz Öğrenci',
            subtitle: std.email || std.className || std.grade || '',
            category: 'Öğrenciler',
            action: () => openStudentWorkspace(std.id, 'overview'),
            icon: Users
          });
        });
    }

    (curData?.subjects || []).forEach((sub) => {
      const theme = getSubjectTheme(sub.name);
      items.push({
        id: `sub-${sub.id || sub.name}`,
        title: sub.name,
        subtitle: 'Ders ve Konu Müfredatı',
        category: 'Dersler',
        url: isStudent ? '/student/summaries' : '/questions',
        icon: theme.icon || BookOpen,
        color: theme.color
      });
    });

    (books || []).slice(0, 15).forEach((b) => {
      items.push({
        id: `book-${b.id}`,
        title: b.title,
        subtitle: b.publisher || b.subject || 'Kaynak Kitap',
        category: 'Kitaplar',
        url: isStudent ? `/student/books/${b.id}` : `/books/${b.id}`,
        icon: BookMarked
      });
    });

    (tests || []).slice(0, 20).forEach((t) => {
      items.push({
        id: `test-${t.id}`,
        title: t.title,
        subtitle: `${t.subject || ''} · ${t.questions || 0} Soru`,
        category: 'Testler',
        url: isStudent ? `/quiz/${t.id}` : '/questions',
        icon: ClipboardCheck
      });
    });

    return items;
  }, [isStudent, isTeacherOrAdmin, currentUser?.role, isDark, toggleTheme, curData, books, tests, users, openStudentWorkspace, assignedRoadmapCount, isCoachedStudent]);

  const categories = useMemo(() => {
    const base = ['Tümü', 'Sayfalar'];
    if (isTeacherOrAdmin) base.push('Öğrenciler');
    base.push('Kitaplar', 'Testler', 'Dersler');
    return base;
  }, [isTeacherOrAdmin]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    const byCat =
      activeCategory === 'Tümü'
        ? searchableItems
        : searchableItems.filter((item) => item.category === activeCategory);

    if (!q) return byCat.slice(0, 10);
    return byCat
      .filter(
        (item) =>
          item.title?.toLowerCase().includes(q) ||
          item.subtitle?.toLowerCase().includes(q) ||
          item.category?.toLowerCase().includes(q)
      )
      .slice(0, 12);
  }, [query, activeCategory, searchableItems]);

  const handleSelect = (item) => {
    setIsOpen(false);
    if (item.action) {
      item.action();
    } else if (item.url) {
      navigate(item.url);
    }
  };

  const handleStudentAction = (e, std, targetPath, mode = 'route') => {
    e.stopPropagation();
    selectStudent(std.id);
    setIsOpen(false);
    if (mode === 'workspace') {
      openStudentWorkspace(std.id, 'overview');
      return;
    }
    if (mode === 'preview') {
      openStudentPreview(std.id);
      return;
    }
    navigate(targetPath);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % (filtered.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filtered.length) % (filtered.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        handleSelect(filtered[selectedIndex]);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={() => setIsOpen(false)}
      className="fixed inset-0 z-[99999] flex items-start justify-center bg-slate-950/65 px-3 pt-[10vh] backdrop-blur-md sm:px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[640px] overflow-hidden rounded-[26px] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] shadow-2xl"
      >
        {/* Search Input Box */}
        <div className="flex items-center gap-3 border-b border-[var(--color-border)] bg-gradient-to-r from-indigo-500/8 via-violet-500/6 to-transparent px-4 py-3.5">
          <Search size={19} className="shrink-0 text-indigo-500" />
          <input
            ref={inputRef}
            type="text"
            placeholder={
              isTeacherOrAdmin
                ? 'Öğrenci, sayfa, kitap veya test ara... (Ctrl + K)'
                : 'Ders, ödev, kitap, sınav veya sayfa ara... (Ctrl + K)'
            }
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            className="min-w-0 flex-1 border-none bg-transparent text-sm font-bold text-[var(--color-text)] outline-none placeholder:text-[var(--color-text-muted)]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-text-muted)] hover:bg-[var(--color-bg)] hover:text-[var(--color-text)]"
            >
              <X size={15} />
            </button>
          )}
          <kbd className="rounded-lg border border-[var(--color-border)] bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-black text-[var(--color-text-muted)]">
            ESC
          </kbd>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-[var(--color-border)] bg-[var(--color-bg)]/60 px-4 py-2">
          {categories.map((cat) => {
            const isSel = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setSelectedIndex(0);
                }}
                className={`shrink-0 rounded-xl px-2.5 py-1 text-[11px] font-extrabold transition ${
                  isSel
                    ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-xs'
                    : 'text-[var(--color-text-muted)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Quick Shortcuts Grid when empty */}
        {!query.trim() && activeCategory === 'Tümü' && (
          <div className="border-b border-[var(--color-border)] bg-[var(--color-bg)]/40 px-4 py-3">
            <div className="mb-2 text-[10px] font-black uppercase tracking-wider text-[var(--color-text-muted)]">
              ⚡ Hızlı Erişim
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {quickShortcuts.map((qs) => {
                const QIcon = qs.icon;
                return (
                  <button
                    key={qs.id}
                    type="button"
                    onClick={() => handleSelect(qs)}
                    className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 py-2 text-left transition hover:-translate-y-0.5 hover:border-indigo-400/60"
                  >
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-2xs ${qs.tone}`}>
                      <QIcon size={12} />
                    </span>
                    <span className="truncate text-[11px] font-extrabold text-[var(--color-text)]">
                      {qs.title}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Results List */}
        <div className="max-h-[340px] overflow-y-auto p-2.5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs font-bold text-[var(--color-text-muted)]">
              <Search size={28} className="mx-auto mb-2 opacity-35" />
              Sonuç bulunamadı
            </div>
          ) : (
            <div className="space-y-1">
              {filtered.map((item, idx) => {
                const isSelected = idx === selectedIndex;
                const Icon = item.icon || BookOpen;

                return (
                  <div
                    key={item.id}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 transition ${
                      isSelected
                        ? 'border-indigo-500/35 bg-indigo-500/8'
                        : 'border-transparent hover:bg-[var(--color-bg)]'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                          isSelected
                            ? 'bg-indigo-500/18 text-indigo-600 dark:text-indigo-300'
                            : 'bg-[var(--color-bg)] text-[var(--color-text-secondary)]'
                        }`}
                        style={item.color ? { color: item.color } : undefined}
                      >
                        <Icon size={15} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="m-0 truncate text-xs font-extrabold text-[var(--color-text)] sm:text-[13px]">
                          {item.title}
                        </p>
                        {item.subtitle && (
                          <p className="m-0 truncate text-[11px] font-medium text-[var(--color-text-muted)]">
                            {item.subtitle}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Teacher/Admin 1-click student action chips */}
                    {item.student ? (
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={(e) => handleStudentAction(e, item.student, null, 'workspace')}
                          className="rounded-lg bg-sky-500/14 px-2 py-1 text-[10px] font-black text-sky-700 hover:bg-sky-500 hover:text-white dark:text-sky-300"
                          title="Öğrencinin tek ekran yönetim çalışma alanını aç"
                        >
                          Çalışma Alanı
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleStudentAction(e, item.student, '/student-v2', 'preview')}
                          className="rounded-lg bg-indigo-500/12 px-2 py-1 text-[10px] font-black text-indigo-600 hover:bg-indigo-500 hover:text-white dark:text-indigo-300"
                          title="Öğrenci gözüyle v2 panelini aç"
                        >
                          Önizle
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleStudentAction(e, item.student, `/meb-curriculum?studentId=${item.student.id}`)}
                          className="hidden rounded-lg bg-violet-500/12 px-2 py-1 text-[10px] font-black text-violet-600 hover:bg-violet-500 hover:text-white dark:text-violet-300 sm:inline-flex"
                          title="MEB Konu Takibini aç"
                        >
                          MEB
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleStudentAction(e, item.student, `/konu-takibi?studentId=${item.student.id}`)}
                          className="hidden rounded-lg bg-emerald-500/12 px-2 py-1 text-[10px] font-black text-emerald-600 hover:bg-emerald-500 hover:text-white dark:text-emerald-300 sm:inline-flex"
                          title="Konu & Soru Takibini aç"
                        >
                          Kaynak
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleStudentAction(e, item.student, `/coaching/${item.student.id}`)}
                          className="rounded-lg bg-amber-500/12 px-2 py-1 text-[10px] font-black text-amber-700 hover:bg-amber-500 hover:text-white dark:text-amber-300"
                          title="Koçluk dosyasını aç"
                        >
                          Koçluk
                        </button>
                      </div>
                    ) : (
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="rounded-full bg-[var(--color-bg)] px-2 py-0.5 text-[10px] font-extrabold text-[var(--color-text-muted)]">
                          {item.category}
                        </span>
                        {isSelected && <ArrowRight size={14} className="text-indigo-500" />}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between border-t border-[var(--color-border)] bg-[var(--color-bg)]/80 px-4 py-2 text-[11px] font-semibold text-[var(--color-text-muted)]">
          <span>
            Gezinmek için <strong>↑ ↓</strong> tuşlarını kullanın
          </span>
          <span>
            Seçmek için <strong>Enter ↵</strong>
          </span>
        </div>
      </div>
    </div>
  );
}