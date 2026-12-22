import React from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Award, TrendingUp, AlertCircle, BarChart3, ArrowLeft, ChevronRight } from 'lucide-react';
import { PageShell } from '../../components/v2';
import DevelopmentOverview from '../student-progress/components/DevelopmentOverview';
import './StudentProgressHub.css';

const HUB_SECTIONS = [
  {
    id: 'sonuclar',
    label: 'Test Sonuçlarım',
    hint: 'Çözülen testler, ders ve konu analizi',
    icon: Award,
    tone: 'indigo',
    path: '/student-results'
  },
  {
    id: 'denemeler',
    label: 'Denemelerim',
    hint: 'Deneme netleri, grafikler ve hata analizi',
    icon: TrendingUp,
    tone: 'emerald',
    path: '/student/exams'
  },
  {
    id: 'hatalar',
    label: 'Yanlışlarım & Tekrar',
    hint: 'Yanlışlar, tekrar zamanı ve hata defteri',
    icon: AlertCircle,
    tone: 'rose',
    path: '/wrong-answers'
  }
];

// Eski sekmeli bağlantıları (?tab=sonuclar vb.) ilgili detay ekranına yönlendir.
const LEGACY_TAB_ROUTES = {
  ozet: '/student/gelisim',
  sonuclar: '/student-results',
  denemeler: '/student/exams',
  hatalar: '/wrong-answers'
};

export default function StudentProgressHub() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedTab = searchParams.get('tab');
  const legacyTarget = requestedTab ? LEGACY_TAB_ROUTES[requestedTab] : null;

  if (legacyTarget) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('tab');
    const query = nextParams.toString();
    const isOverview = legacyTarget === '/student/gelisim';
    return (
      <Navigate
        to={`${legacyTarget}${query ? `?${query}` : ''}`}
        replace
        state={isOverview ? undefined : { from: '/student/gelisim' }}
      />
    );
  }

  const openSection = (path) => {
    navigate(path, { state: { from: '/student/gelisim' } });
  };

  return (
    <PageShell>
      <div className="spg spg-page">
        <header className="spg-hero">
          <button
            type="button"
            onClick={() => navigate('/student-v2')}
            className="spg-hero-back"
            aria-label="Ana Sayfaya Dön"
            title="Ana Sayfa"
          >
            <ArrowLeft size={17} />
          </button>
          <span className="spg-hero-ico" aria-hidden="true">
            <BarChart3 size={18} />
          </span>
          <div className="spg-hero-copy">
            <h1>Gelişim Merkezi</h1>
            <p>Haftalık karnen, ders gelişimin, test sonuçların ve hataların tek yerde</p>
          </div>
        </header>

        <nav className="spg-hub-nav" aria-label="Gelişim bölümleri">
          {HUB_SECTIONS.map((section) => {
            const Icon = section.icon;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => openSection(section.path)}
                className={`spg-hub-link is-${section.tone}`}
              >
                <span className="spg-hub-link-ico" aria-hidden="true">
                  <Icon />
                </span>
                <span className="spg-hub-link-copy">
                  <strong>{section.label}</strong>
                  <em>{section.hint}</em>
                </span>
                <ChevronRight className="spg-hub-link-arrow" aria-hidden="true" />
              </button>
            );
          })}
        </nav>

        <DevelopmentOverview />
      </div>
    </PageShell>
  );
}
