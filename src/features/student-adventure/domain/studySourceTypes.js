import { BookOpen, FileText, Globe, Link2, PlayCircle, Sparkles } from 'lucide-react';

export const STUDY_SOURCE_TYPES = [
  {
    key: 'derslig',
    label: 'Derslig',
    shortLabel: 'Derslig',
    badgeClass: 'border-violet-500/35 bg-violet-500/14 text-violet-700 dark:text-violet-300',
    icon: Sparkles
  },
  {
    key: 'eba',
    label: 'EBA / MEB',
    shortLabel: 'EBA',
    badgeClass: 'border-rose-500/35 bg-rose-500/14 text-rose-700 dark:text-rose-300',
    icon: Globe
  },
  {
    key: 'youtube',
    label: 'Video / YouTube',
    shortLabel: 'Video',
    badgeClass: 'border-red-500/35 bg-red-500/14 text-red-700 dark:text-red-300',
    icon: PlayCircle
  },
  {
    key: 'book',
    label: 'Kitap / Fasikül',
    shortLabel: 'Kitap',
    badgeClass: 'border-amber-500/35 bg-amber-500/14 text-amber-800 dark:text-amber-300',
    icon: BookOpen
  },
  {
    key: 'pdf',
    label: 'PDF / Ders Notu',
    shortLabel: 'PDF',
    badgeClass: 'border-emerald-500/35 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300',
    icon: FileText
  },
  {
    key: 'custom',
    label: 'Diğer / Özel',
    shortLabel: 'Özel',
    badgeClass: 'border-slate-500/30 bg-slate-500/12 text-slate-700 dark:text-slate-300',
    icon: Link2
  }
];

export function getStudySourceTypeMeta(typeKey) {
  return STUDY_SOURCE_TYPES.find((t) => t.key === typeKey) || STUDY_SOURCE_TYPES[STUDY_SOURCE_TYPES.length - 1];
}
