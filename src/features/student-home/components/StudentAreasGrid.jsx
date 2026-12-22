import React from 'react';
import {
  BookOpen,
  BarChart3,
  BookMarked,
  Headphones,
  ChevronRight,
  GraduationCap,
  CalendarDays,
  Compass,
  Map,
  Trophy
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

/**
 * Keşfet: öğrenme alanlarına renkli, kompakt hızlı geçiş ızgarası.
 */
export default function StudentAreasGrid({
  pendingHomeworksCount = 0,
  gradeLevel = 5,
  assignedRoadmapsCount = 0,
  assignedRoadmapTitle = '',
  isCoachedStudent = true,
  readingBooksCount = 0,
  onOpenBadges
}) {
  const navigate = useNavigate();

  const areas = [
    ...(assignedRoadmapsCount > 0
      ? [
          {
            title: 'Konu Yol Haritam',
            subtitle:
              assignedRoadmapsCount > 1
                ? `${assignedRoadmapsCount} yol haritası atandı`
                : assignedRoadmapTitle || `${gradeLevel}. sınıf yol haritası`,
            icon: Map,
            to: '/student/konu-takibi',
            tone: 'is-emerald',
            gradient: 'linear-gradient(135deg, #10b981, #059669)'
          }
        ]
      : [
          {
            title: 'Dersler ve Özetler',
            subtitle: `${gradeLevel}. sınıf konuları`,
            icon: GraduationCap,
            to: '/student/dersler',
            tone: 'is-emerald',
            gradient: 'linear-gradient(135deg, #10b981, #059669)'
          }
        ]),
    {
      title: 'MEB Konu Takibi',
      subtitle: `${gradeLevel}. sınıf haftalık müfredat`,
      icon: CalendarDays,
      to: '/student/meb-curriculum',
      tone: 'is-indigo',
      gradient: 'linear-gradient(135deg, #6366f1, #4f46e5)'
    },
    isCoachedStudent
      ? {
          title: 'Ödevler',
          subtitle:
            pendingHomeworksCount > 0
              ? `${pendingHomeworksCount} ödev bekliyor`
              : 'Atanan ödevler',
          icon: BookOpen,
          to: '/student/homeworks',
          tone: 'is-sky',
          gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)'
        }
      : {
          title: 'Kitaplarım',
          subtitle: 'Soru bankaların',
          icon: BookOpen,
          to: '/student/books',
          tone: 'is-sky',
          gradient: 'linear-gradient(135deg, #0ea5e9, #0284c7)'
        },
    {
      title: 'Gelişim',
      subtitle: 'Analiz ve hatalar',
      icon: BarChart3,
      to: '/student/gelisim',
      tone: 'is-violet',
      gradient: 'linear-gradient(135deg, #8b5cf6, #6d28d9)'
    },
    {
      title: 'Odak odası',
      subtitle: 'Çalışma sayacı',
      icon: Headphones,
      to: '/study-room',
      tone: 'is-fuchsia',
      gradient: 'linear-gradient(135deg, #d946ef, #a21caf)'
    },
    {
      title: 'Okuma',
      subtitle: readingBooksCount > 0 ? `${readingBooksCount} kitap` : 'Okuma takibi',
      icon: BookMarked,
      to: '/student/books?tab=okuma',
      tone: 'is-rose',
      gradient: 'linear-gradient(135deg, #fb7185, #e11d48)'
    },
    ...(onOpenBadges
      ? [
          {
            title: 'Rozetler',
            subtitle: 'Başarımlarını gör',
            icon: Trophy,
            tone: 'is-amber',
            gradient: 'linear-gradient(135deg, #f59e0b, #d97706)',
            onClick: onOpenBadges,
            wide: true
          }
        ]
      : [])
  ];

  return (
    <section aria-label="Hızlı geçişler" className="sh-card">
      <div className="sh-card-head">
        <div className="sh-sec-title">
          <span className="sh-sec-ico is-violet" aria-hidden="true">
            <Compass className="h-4 w-4" />
          </span>
          <div className="sh-sec-text">
            <h3 className="sh-title">Keşfet</h3>
            <p className="sh-sub">İhtiyacın olan bölüme doğrudan geç</p>
          </div>
        </div>
      </div>

      <div className="sh-areas">
        {areas.map((area) => {
          const Icon = area.icon;
          return (
            <button
              key={area.title}
              type="button"
              onClick={() => {
                if (area.onClick) {
                  area.onClick();
                  return;
                }
                navigate(area.to);
              }}
              className={`sh-area ${area.tone} ${area.wide ? 'is-wide' : ''}`}
            >
              <span
                className="sh-area-ico"
                style={{ background: area.gradient }}
                aria-hidden="true"
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="sh-area-info">
                <span className="sh-area-title">{area.title}</span>
                <span className="sh-area-sub">{area.subtitle}</span>
              </span>
              <ChevronRight className="sh-area-arrow h-4 w-4" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
