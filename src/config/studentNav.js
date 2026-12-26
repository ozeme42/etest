import {
  AlertTriangle,
  BarChart2,
  BookMarked,
  BookOpen,
  Calendar,
  CalendarDays,
  GraduationCap,
  Headphones,
  Home,
  Map,
  ShieldCheck,
  Target,
  Wand2
} from 'lucide-react';

/**
 * Öğrenci paneli ana navigasyonu: 5 ana alan.
 * Diğer araçlar ikincil menüde ve arama paletinde erişilebilir kalır.
 */
export const STUDENT_MAIN_NAV = [
  {
    id: 'home',
    label: 'Ana Sayfa',
    shortLabel: 'Ana Sayfa',
    path: '/student-v2',
    icon: Home,
    tone: 'violet',
    grad: 'from-violet-500 to-fuchsia-500'
  },
  {
    id: 'goals',
    label: 'Hedefler',
    shortLabel: 'Hedefler',
    path: '/student/goals',
    icon: Target,
    tone: 'emerald',
    grad: 'from-emerald-400 to-teal-600'
  },
  {
    id: 'plan',
    label: 'Planım',
    shortLabel: 'Planım',
    path: '/my-program',
    icon: Calendar,
    tone: 'indigo',
    grad: 'from-indigo-500 to-violet-600'
  },
  {
    id: 'books',
    label: 'Kitaplar',
    shortLabel: 'Kitaplar',
    path: '/student/books',
    icon: BookOpen,
    tone: 'sky',
    grad: 'from-sky-400 to-blue-600'
  },
  {
    id: 'progress',
    label: 'Gelişim',
    shortLabel: 'Gelişim',
    path: '/student/gelisim',
    icon: BarChart2,
    tone: 'rose',
    grad: 'from-rose-500 to-pink-600'
  }
];

/**
 * Ana alanların dışında kalan araçlar. Koşullu öğeler (ödev, konu haritası, koçluk)
 * öğrencinin durumuna göre eklenir.
 */
export function getStudentSecondaryNav({ assignedRoadmapCount = 0, isCoachedStudent = false } = {}) {
  const items = [
    {
      id: 'macera',
      label: 'Macera Haritası',
      path: '/student/macera',
      icon: Map,
      tone: 'amber'
    },
    {
      id: 'study-room',
      label: 'Çalışma odası',
      path: '/study-room',
      icon: Headphones,
      tone: 'fuchsia'
    },
    {
      id: 'subjects',
      label: 'Dersler ve konular',
      path: '/student/dersler',
      icon: GraduationCap,
      tone: 'indigo'
    },
    ...(assignedRoadmapCount > 0
      ? [
          {
            id: 'roadmap',
            label: 'Konu takibim',
            path: '/student/konu-takibi',
            icon: Map,
            tone: 'emerald',
            badge: assignedRoadmapCount
          }
        ]
      : []),
    {
      id: 'meb',
      label: 'MEB konu takibi',
      path: '/student/meb-curriculum',
      icon: CalendarDays,
      tone: 'violet'
    },
    ...(isCoachedStudent
      ? [
          {
            id: 'homeworks',
            label: 'Ödevlerim',
            path: '/student/homeworks',
            icon: BookMarked,
            tone: 'rose',
            badgeKey: 'overdue'
          }
        ]
      : []),
    {
      id: 'wrong-answers',
      label: 'Yanlışlarım & tekrar',
      path: '/wrong-answers',
      icon: AlertTriangle,
      tone: 'amber'
    },
    ...(isCoachedStudent
      ? [
          {
            id: 'coaching',
            label: 'Koçluk dosyam',
            path: '/my-coaching',
            icon: ShieldCheck,
            tone: 'emerald'
          }
        ]
      : []),
    {
      id: 'setup',
      label: 'Kurulum ve ayarlarım',
      path: '/student/setup',
      icon: Wand2,
      tone: 'violet'
    }
  ];

  return items;
}
