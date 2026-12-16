import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Target, BarChart3, BookOpen, Sparkles, LogIn, UserPlus,
  ArrowRight, Check, CheckCircle, Zap, BookMarked, ClipboardList,
  GraduationCap, Users, Trophy, TrendingUp, ChevronRight,
  Star, Shield, Clock, Brain, Flame, RotateCcw, FileText, Lock,
  LayoutDashboard, Map
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Landing.css';

const getRoleHomePath = (role) => {
  if (role === 'admin') return '/admin';
  if (role === 'teacher') return '/teacher';
  return '/student-v2';
};

function useCounter(end, duration = 1800, startVal = 0) {
  const [count, setCount] = useState(startVal);
  const [triggered, setTriggered] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) setTriggered(true);
    }, { threshold: 0.3 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  useEffect(() => {
    if (!triggered) return;
    let startTime = null;
    const step = (ts) => {
      if (!startTime) startTime = ts;
      const prog = Math.min((ts - startTime) / duration, 1);
      const ease = 1 - Math.pow(1 - prog, 3);
      setCount(Math.round(startVal + (end - startVal) * ease));
      if (prog < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [triggered, end, duration, startVal]);
  return [count, ref];
}

/* ---------- Dashboard mockup (hero visual) ---------- */
const APP_NAV = [
  { icon: LayoutDashboard, label: 'Panel', active: true },
  { icon: Map, label: 'Yol Haritası' },
  { icon: BarChart3, label: 'Analiz' },
  { icon: BookOpen, label: 'Soru Havuzu' },
  { icon: ClipboardList, label: 'Ödevler' },
  { icon: Trophy, label: 'Başarılar' },
];

const APP_BARS = [
  { h: 38 }, { h: 52 }, { h: 44 }, { h: 68 }, { h: 58 }, { h: 76 }, { h: 48 },
  { h: 84 }, { h: 62 }, { h: 92, hot: true }, { h: 70 }, { h: 88, hot: true },
  { h: 54 }, { h: 72 },
];

const APP_TASKS = [
  { txt: 'Matematik · Kesirler', tag: 'MAT', color: '#fbbf24', bg: 'rgba(245,158,11,0.14)', done: true },
  { txt: 'Türkçe · Paragraf Soruları', tag: 'TÜR', color: '#f472b6', bg: 'rgba(244,114,182,0.14)', done: true },
  { txt: 'Fen · Güneş Sistemi Tekrarı', tag: 'FEN', color: '#34d399', bg: 'rgba(16,185,129,0.14)', done: false },
  { txt: 'Sosyal · 20 Soru Deneme', tag: 'SOS', color: '#38bdf8', bg: 'rgba(56,189,248,0.14)', done: false },
];

function DashboardMockup() {
  return (
    <div className="lnd-hero-visual">
      <div className="lnd-app-wrap">
        <div className="lnd-app-glow" aria-hidden="true" />
        <div className="lnd-app-window" aria-hidden="true">
          <div className="lnd-app-topbar">
            <span className="lnd-app-dot lnd-app-dot-1" />
            <span className="lnd-app-dot lnd-app-dot-2" />
            <span className="lnd-app-dot lnd-app-dot-3" />
            <span className="lnd-app-url"><Lock size={10} /> app.e-test.pro/panel</span>
          </div>
          <div className="lnd-app-body">
            <aside className="lnd-app-side">
              <div className="lnd-app-brand">
                <span className="lnd-app-brand-mark"><Zap size={12} fill="currentColor" /></span>
                E-TEST PRO
              </div>
              {APP_NAV.map((item) => (
                <div key={item.label} className={`lnd-app-nav-item${item.active ? ' is-active' : ''}`}>
                  <item.icon size={14} /> {item.label}
                </div>
              ))}
              <div className="lnd-app-side-foot">
                <span className="lnd-app-ava">ZA</span>
                <div className="lnd-app-user">
                  <strong>Zeynep A.</strong>
                  <span>5-A · Öğrenci</span>
                </div>
              </div>
            </aside>
            <div className="lnd-app-main">
              <div className="lnd-app-head">
                <div>
                  <div className="lnd-app-hello">Merhaba, Zeynep 👋</div>
                  <div className="lnd-app-hello-sub">Bugün 2 görev seni bekliyor, harika gidiyorsun!</div>
                </div>
                <span className="lnd-app-date"><Clock size={11} /> Bu hafta</span>
              </div>
              <div className="lnd-app-stats">
                <div className="lnd-mini-stat">
                  <span className="lnd-mini-stat-label">Günlük Hedef</span>
                  <span className="lnd-mini-stat-value" style={{ color: '#a5b4fc' }}>12/15</span>
                  <span className="lnd-mini-stat-sub">3 görev kaldı</span>
                </div>
                <div className="lnd-mini-stat">
                  <span className="lnd-mini-stat-label">Doğru Oranı</span>
                  <span className="lnd-mini-stat-value" style={{ color: '#34d399' }}>%84</span>
                  <span className="lnd-mini-stat-sub is-up">+6% bu hafta</span>
                </div>
                <div className="lnd-mini-stat">
                  <span className="lnd-mini-stat-label">Çalışma Serisi</span>
                  <span className="lnd-mini-stat-value" style={{ color: '#fbbf24' }}>7 gün</span>
                  <span className="lnd-mini-stat-sub is-up">Seri devam ediyor</span>
                </div>
              </div>
              <div className="lnd-app-lower">
                <div className="lnd-mini-card">
                  <div className="lnd-mini-card-head">
                    <span className="lnd-mini-card-title">Haftalık Çalışma</span>
                    <span className="lnd-mini-card-badge">+18%</span>
                  </div>
                  <div className="lnd-bars">
                    {APP_BARS.map((b, i) => (
                      <span
                        key={i}
                        className={`lnd-bar${b.hot ? ' is-hot' : ''}`}
                        style={{ '--h': `${b.h}%`, '--d': `${i * 0.045}s` }}
                      />
                    ))}
                  </div>
                  <div className="lnd-bars-foot">
                    <span>Bu hafta</span>
                    <strong>12 sa 40 dk</strong>
                  </div>
                </div>
                <div className="lnd-mini-card">
                  <div className="lnd-mini-card-head">
                    <span className="lnd-mini-card-title">Bugünün Görevleri</span>
                    <span className="lnd-mini-card-badge">2/4</span>
                  </div>
                  <div className="lnd-tasks">
                    {APP_TASKS.map((t) => (
                      <div key={t.txt} className={`lnd-task${t.done ? ' is-done' : ''}`}>
                        <span className="lnd-task-check"><Check size={11} strokeWidth={3} /></span>
                        <span className="lnd-task-txt">{t.txt}</span>
                        <span className="lnd-task-tag" style={{ color: t.color, background: t.bg }}>{t.tag}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="lnd-float lnd-float-a" aria-hidden="true">
          <span className="lnd-float-icon" style={{ background: 'rgba(245,158,11,0.16)', color: '#fbbf24' }}>
            <Flame size={17} />
          </span>
          <span>
            <span className="lnd-float-title">7 günlük seri</span>
            <span className="lnd-float-sub" style={{ display: 'block' }}>Düzenli çalışmaya devam!</span>
          </span>
        </div>
        <div className="lnd-float lnd-float-b" aria-hidden="true">
          <span className="lnd-float-icon" style={{ background: 'rgba(16,185,129,0.16)', color: '#34d399' }}>
            <Trophy size={17} />
          </span>
          <span>
            <span className="lnd-float-title">Yeni rozet kazandın</span>
            <span className="lnd-float-sub" style={{ display: 'block' }}>Haftanın çalışkanı</span>
          </span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Feature previews ---------- */
function RoadmapPreview() {
  const steps = [
    { title: 'Doğal Sayılar', sub: '4 konu · 120 soru', state: 'done', pct: '%100' },
    { title: 'Kesirler', sub: '6 konu · 180 soru', state: 'done', pct: '%100' },
    { title: 'Ondalık Gösterim', sub: '3 konu · 90 soru', state: 'active', pct: '%68' },
    { title: 'Yüzdeler', sub: '5 konu · 140 soru', state: 'todo', pct: '%0' },
  ];
  return (
    <div className="lnd-preview">
      <div className="lnd-pv-head">
        <span className="lnd-pv-title"><Map size={14} /> 5. Sınıf Matematik</span>
        <span className="lnd-pv-chip">%68 tamamlandı</span>
      </div>
      <div className="lnd-steps">
        {steps.map((s, i) => (
          <div key={s.title} className={`lnd-step${s.state === 'done' ? ' is-done' : s.state === 'active' ? ' is-active' : ''}`}>
            <span className="lnd-step-dot">
              {s.state === 'done' ? <Check size={13} strokeWidth={3} /> : i + 1}
            </span>
            <span className="lnd-step-txt">
              <span className="lnd-step-title">{s.title}</span>
              <span className="lnd-step-sub">{s.sub}</span>
            </span>
            <span className="lnd-step-pct">{s.pct}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AnalysisPreview() {
  const kpis = [
    { num: '17', label: 'Doğru', color: '#34d399' },
    { num: '3', label: 'Yanlış', color: '#f87171' },
    { num: '1', label: 'Boş', color: '#94a3b8' },
  ];
  const subjects = [
    { name: 'Türkçe', val: 88 },
    { name: 'Matematik', val: 80 },
    { name: 'Fen Bilimleri', val: 72 },
    { name: 'Sosyal Bilgiler', val: 64 },
  ];
  return (
    <div className="lnd-preview">
      <div className="lnd-pv-head">
        <span className="lnd-pv-title"><BarChart3 size={14} /> Deneme Analizi</span>
        <span className="lnd-pv-chip">Anında sonuç</span>
      </div>
      <div className="lnd-pv-summary">
        {kpis.map((k) => (
          <div key={k.label} className="lnd-pv-kpi">
            <span className="lnd-pv-kpi-num" style={{ color: k.color }}>{k.num}</span>
            <span className="lnd-pv-kpi-label">{k.label}</span>
          </div>
        ))}
      </div>
      <div className="lnd-steps">
        {subjects.map((s, i) => (
          <div key={s.name} className="lnd-subj">
            <div className="lnd-subj-top">
              <span>{s.name}</span>
              <span>%{s.val}</span>
            </div>
            <div className="lnd-subj-track">
              <div className="lnd-subj-fill" style={{ '--w': `${s.val}%`, '--d': `${i * 0.12}s` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PoolPreview() {
  const filters = ['Tümü', 'Matematik', 'Türkçe', 'Fen', 'Sosyal'];
  const questions = [
    { subject: 'Matematik', title: 'Kesirlerde toplama işlemi — 12. soru', meta: '3 gün önce yanlış yapıldı' },
    { subject: 'Fen Bilimleri', title: 'Güneş Sistemi ve gezegenler — 7. soru', meta: '1 hafta önce yanlış yapıldı' },
    { subject: 'Türkçe', title: 'Paragrafta ana fikir — 21. soru', meta: 'Dün yanlış yapıldı' },
  ];
  return (
    <div className="lnd-preview">
      <div className="lnd-pv-head">
        <span className="lnd-pv-title"><RotateCcw size={14} /> Akıllı Tekrar Havuzu</span>
        <span className="lnd-pv-chip">28.500+ soru</span>
      </div>
      <div className="lnd-pv-filters">
        {filters.map((f, i) => (
          <span key={f} className={`lnd-pv-filter${i === 0 ? ' is-active' : ''}`}>{f}</span>
        ))}
      </div>
      <div className="lnd-q-list">
        {questions.map((q) => (
          <div key={q.title} className="lnd-q">
            <span className="lnd-q-ico"><BookOpen size={13} /></span>
            <span className="lnd-q-body">
              <span className="lnd-q-title">{q.title}</span>
              <span className="lnd-q-meta"><b>Yanlış</b> · {q.meta}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================
   Landing page
   ============================================================ */
export default function Landing() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [activeFeature, setActiveFeature] = useState(0);
  const [cycleKey, setCycleKey] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (currentUser) {
      navigate(getRoleHomePath(currentUser.role), { replace: true });
    }
  }, [currentUser, navigate]);

  useEffect(() => {
    const t = setInterval(() => setActiveFeature((p) => (p + 1) % 3), 4500);
    return () => clearInterval(t);
  }, [cycleKey]);

  const [studentCount, studentRef] = useCounter(1240);
  const [questionCount, questionRef] = useCounter(28500);
  const [successRate, successRef] = useCounter(97);

  const goTo = (path) => navigate(path);

  const scrollToSection = (id) => (e) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const features = [
    {
      id: 'roadmap',
      icon: Target,
      accent: '#fbbf24',
      accent2: '#f97316',
      accentBg: 'rgba(245,158,11,0.13)',
      accentBorder: 'rgba(245,158,11,0.4)',
      accentRing: 'rgba(245,158,11,0.08)',
      glow: 'rgba(245,158,11,0.35)',
      soft: 'rgba(245,158,11,0.12)',
      title: 'Yol Haritaları',
      desc: 'Adım adım yapılandırılmış çalışma planları ile hedeflerinize sistematik biçimde ulaşın. Her konu için özel süre ve hedef belirleme.',
      pills: ['Günlük Plan', 'Haftalık Hedef', 'Konu Takibi'],
    },
    {
      id: 'analysis',
      icon: BarChart3,
      accent: '#34d399',
      accent2: '#0d9488',
      accentBg: 'rgba(16,185,129,0.13)',
      accentBorder: 'rgba(16,185,129,0.4)',
      accentRing: 'rgba(16,185,129,0.08)',
      glow: 'rgba(16,185,129,0.35)',
      soft: 'rgba(16,185,129,0.12)',
      title: 'Anında Analiz',
      desc: 'Optik form, PDF ve online testlerden gelen verileri anında analiz edin. Doğru/yanlış dağılımı, konu bazlı zayıflıklar, başarı grafiği.',
      pills: ['Optik Form', 'PDF Test', 'Karne Grafikleri'],
    },
    {
      id: 'pool',
      icon: BookOpen,
      accent: '#38bdf8',
      accent2: '#6366f1',
      accentBg: 'rgba(56,189,248,0.13)',
      accentBorder: 'rgba(56,189,248,0.4)',
      accentRing: 'rgba(56,189,248,0.08)',
      glow: 'rgba(56,189,248,0.35)',
      soft: 'rgba(56,189,248,0.12)',
      title: 'Soru Havuzu',
      desc: 'Yanlış yaptığın soruları tekrar çöz, çoktan seçmeli ve açık uçlu soru formatları ile kapsamlı hazırlık yap. Akıllı tekrar sistemi.',
      pills: ['Yanlış Havuzu', 'Konu Filtreleme', 'Akıllı Tekrar'],
    },
  ];

  const teacherFeats = [
    { icon: ClipboardList, text: 'Ödev & Test Atama', color: '#818cf8' },
    { icon: BarChart3, text: 'Performans Grafikleri', color: '#34d399' },
    { icon: FileText, text: 'Optik Form Okuma', color: '#f472b6' },
    { icon: Users, text: 'Çoklu Öğrenci Yönetimi', color: '#fbbf24' },
    { icon: BookMarked, text: 'Kitap Test Modülü', color: '#38bdf8' },
    { icon: Brain, text: 'Koçluk Profili', color: '#a78bfa' },
  ];

  const studentFeats = [
    { icon: Target, text: 'Kişisel Yol Haritası', color: '#f59e0b' },
    { icon: Zap, text: 'Anlık Ödev Akışı', color: '#818cf8' },
    { icon: Trophy, text: 'Başarı Rozetleri', color: '#fbbf24' },
    { icon: TrendingUp, text: 'İlerleme Takibi', color: '#34d399' },
    { icon: RotateCcw, text: 'Yanlış Tekrarı', color: '#f472b6' },
    { icon: Clock, text: 'Günlük Program', color: '#38bdf8' },
  ];

  const whyCards = [
    { icon: Shield, title: 'Güvenli Veri', desc: 'SSL şifreleme ve güvenli altyapı ile verileriniz koruma altında.', color: '#818cf8', soft: 'rgba(129,140,248,0.14)' },
    { icon: Zap, title: 'Anında Erişim', desc: '7/24 kesintisiz, hızlı ve mobil uyumlu erişim.', color: '#fbbf24', soft: 'rgba(251,191,36,0.14)' },
    { icon: Star, title: 'Premium Tasarım', desc: 'Modern, sade ve odaklanmayı artıran kullanıcı deneyimi.', color: '#f472b6', soft: 'rgba(244,114,182,0.14)' },
    { icon: Flame, title: 'Sürekli Güncelleme', desc: 'Düzenli yeni özellikler ve içerik güncellemeleri.', color: '#34d399', soft: 'rgba(52,211,153,0.14)' },
  ];

  const marqueeItems = ['Optik Form', 'Yol Haritası', 'Soru Havuzu', 'Koçluk Sistemi', 'Ödev Takip', 'Analiz Paneli', 'Karne Raporu', 'PDF Test', 'Zayıf Konu Tespiti', 'Kitap Test'];

  const af = features[activeFeature];

  const teacherVars = {
    '--rc-bg1': 'rgba(99, 102, 241, 0.16)',
    '--rc-border': 'rgba(99, 102, 241, 0.26)',
    '--rc-border-hi': 'rgba(129, 140, 248, 0.5)',
    '--rc-glow': 'rgba(99, 102, 241, 0.38)',
    '--rc-accent': '#818cf8',
    '--rc-accent-2': '#a855f7',
  };
  const studentVars = {
    '--rc-bg1': 'rgba(16, 185, 129, 0.13)',
    '--rc-border': 'rgba(16, 185, 129, 0.26)',
    '--rc-border-hi': 'rgba(52, 211, 153, 0.5)',
    '--rc-glow': 'rgba(16, 185, 129, 0.32)',
    '--rc-accent': '#34d399',
    '--rc-accent-2': '#0d9488',
  };

  return (
    <div className="lnd">
      {/* Background layers */}
      <div className="lnd-bg" aria-hidden="true">
        <div className="lnd-grid-bg" />
        <div className="lnd-orb lnd-orb-1" />
        <div className="lnd-orb lnd-orb-2" />
        <div className="lnd-orb lnd-orb-3" />
        <div className="lnd-orb lnd-orb-4" />
        <div className="lnd-orb lnd-orb-5" />
      </div>

      {/* NAVBAR */}
      <nav className={`lnd-nav${scrolled ? ' is-scrolled' : ''}`}>
        <div className="lnd-nav-inner">
          <button type="button" className="lnd-logo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <span className="lnd-logo-mark"><Zap size={20} color="white" fill="white" /></span>
            <span style={{ textAlign: 'left' }}>
              <span className="lnd-logo-name" style={{ display: 'block' }}>E-TEST PRO</span>
              <span className="lnd-logo-sub" style={{ display: 'block' }}>Eğitim Portalı 2026</span>
            </span>
          </button>
          <div className="lnd-nav-links">
            <a href="#ozellikler" className="lnd-nav-link" onClick={scrollToSection('ozellikler')}>Özellikler</a>
            <a href="#paneller" className="lnd-nav-link" onClick={scrollToSection('paneller')}>Paneller</a>
            <a href="#neden" className="lnd-nav-link" onClick={scrollToSection('neden')}>Neden E-Test Pro?</a>
          </div>
          <div className="lnd-nav-actions">
            {currentUser ? (
              <button type="button" onClick={() => goTo(getRoleHomePath(currentUser.role))} className="lnd-btn lnd-btn-primary lnd-btn-sm">
                Panele Git <ArrowRight size={14} />
              </button>
            ) : (
              <>
                <button type="button" onClick={() => goTo('/login')} className="lnd-btn lnd-btn-ghost lnd-btn-sm">
                  <LogIn size={13} /> Giriş Yap
                </button>
                <button type="button" onClick={() => goTo('/login')} className="lnd-btn lnd-btn-primary lnd-btn-sm">
                  <UserPlus size={13} /> Kayıt Ol
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <main>
        {/* HERO */}
        <section className="lnd-hero">
          <div className="lnd-hero-inner">
            <div className="lnd-badge">
              <span className="lnd-badge-icon"><Sparkles size={12} /></span>
              <span>2026 Eğitim Platformu · v2</span>
              <span className="lnd-pulse-dot" />
            </div>
            <h1>
              Akıllı Eğitim,<br />
              Yol Haritaları &amp; <span className="lnd-grad-text">Canlı Analiz</span>
            </h1>
            <p className="lnd-hero-sub">
              Öğrenciler için <strong>adım adım yol haritaları</strong> ve test modülleri; öğretmenler için{' '}
              <strong>optik karne analizi</strong>, soru bankası ve ödev takip sistemi. Eğitimin yeni çağı tek platformda.
            </p>
            <div className="lnd-hero-cta">
              {currentUser ? (
                <button type="button" onClick={() => goTo(getRoleHomePath(currentUser.role))} className="lnd-btn lnd-btn-primary lnd-btn-lg">
                  Panele Git <ArrowRight size={19} />
                </button>
              ) : (
                <>
                  <button type="button" onClick={() => goTo('/login')} className="lnd-btn lnd-btn-primary lnd-btn-lg">
                    <UserPlus size={19} /> Hemen Kayıt Ol
                  </button>
                  <button type="button" onClick={() => goTo('/login')} className="lnd-btn lnd-btn-ghost lnd-btn-lg">
                    <LogIn size={19} /> Giriş Yap
                  </button>
                </>
              )}
            </div>
            <span className="lnd-hero-note">
              <Lock size={12} /> Ücretsiz başlayın · Kredi kartı gerekmez
            </span>
            <div className="lnd-proof">
              <div className="lnd-avatars" aria-hidden="true">
                {[
                  { t: 'ZA', bg: 'linear-gradient(135deg,#6366f1,#a855f7)' },
                  { t: 'MK', bg: 'linear-gradient(135deg,#f472b6,#fb7185)' },
                  { t: 'EY', bg: 'linear-gradient(135deg,#10b981,#0d9488)' },
                  { t: 'SD', bg: 'linear-gradient(135deg,#f59e0b,#f97316)' },
                ].map((a) => (
                  <span key={a.t} className="lnd-avatar" style={{ background: a.bg }}>{a.t}</span>
                ))}
              </div>
              <div className="lnd-proof-stars" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => <Star key={i} size={11} fill="currentColor" />)}
              </div>
              <span className="lnd-proof-text"><strong>1.240+</strong> öğrenci ve öğretmenin tercihi</span>
            </div>
          </div>
          <DashboardMockup />
        </section>

        {/* STATS */}
        <section className="lnd-section" aria-label="İstatistikler">
          <div className="lnd-stats">
            {[
              { ref: studentRef, count: studentCount, suffix: '+', label: 'Aktif Öğrenci', icon: GraduationCap, color: '#a5b4fc', soft: 'rgba(129,140,248,0.14)' },
              { ref: questionRef, count: questionCount, suffix: '+', label: 'Çözülen Soru', icon: FileText, color: '#34d399', soft: 'rgba(16,185,129,0.14)' },
              { ref: successRef, count: successRate, suffix: '%', label: 'Başarı Oranı', icon: Trophy, color: '#fbbf24', soft: 'rgba(245,158,11,0.14)' },
            ].map((s) => (
              <div key={s.label} ref={s.ref} className="lnd-stat" style={{ '--c': s.color }}>
                <div className="lnd-stat-icon" style={{ background: s.soft, color: s.color }}>
                  <s.icon size={19} />
                </div>
                <div className="lnd-stat-num">{s.count.toLocaleString('tr-TR')}{s.suffix}</div>
                <div className="lnd-stat-label">{s.label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* FEATURES */}
        <section id="ozellikler" className="lnd-features lnd-anchor">
          <div className="lnd-head">
            <div className="lnd-eyebrow"><Sparkles size={12} /> Temel Özellikler</div>
            <h2 className="lnd-h2">Her İhtiyacınız İçin<br /><span className="lnd-grad-text-soft">Güçlü Araçlar</span></h2>
            <p className="lnd-lead">Öğretmenden öğrenciye, analiz ekranından soru havuzuna kadar eğitimin her aşaması tek platformda.</p>
          </div>
          <div className="lnd-tabs" role="tablist" aria-label="Özellikler">
            {features.map((f, i) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={activeFeature === i}
                onClick={() => { setActiveFeature(i); setCycleKey((k) => k + 1); }}
                className={`lnd-tab${activeFeature === i ? ' is-active' : ''}`}
                style={{
                  '--accent': f.accent,
                  '--accent-bg': f.accentBg,
                  '--accent-border': f.accentBorder,
                  '--accent-ring': f.accentRing,
                  '--accent-glow': f.glow,
                }}
              >
                <f.icon size={15} /> {f.title}
              </button>
            ))}
          </div>
          <div
            className="lnd-showcase"
            key={af.id}
            style={{
              '--accent': af.accent,
              '--accent-2': af.accent2,
              '--accent-soft': af.soft,
              '--accent-border': af.accentBorder,
              '--accent-glow': af.glow,
            }}
          >
            <div className="lnd-show-content">
              <div className="lnd-show-icon"><af.icon size={28} /></div>
              <h3 className="lnd-show-title">{af.title}</h3>
              <p className="lnd-show-desc">{af.desc}</p>
              <div className="lnd-pills">
                {af.pills.map((pill) => (
                  <span key={pill} className="lnd-pill"><CheckCircle size={12} /> {pill}</span>
                ))}
              </div>
            </div>
            {af.id === 'roadmap' && <RoadmapPreview />}
            {af.id === 'analysis' && <AnalysisPreview />}
            {af.id === 'pool' && <PoolPreview />}
          </div>
        </section>

        {/* MARQUEE */}
        <div className="lnd-marquee" aria-hidden="true">
          <div className="lnd-marquee-track">
            {[0, 1].map((ri) => (
              <div key={ri} className="lnd-marquee-group">
                {marqueeItems.map((item) => (
                  <span key={item} className="lnd-marquee-item">
                    <Star size={10} fill="currentColor" /> {item}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ROLE PANELS */}
        <section id="paneller" className="lnd-roles lnd-anchor">
          <div className="lnd-head">
            <div className="lnd-eyebrow"><Users size={12} /> Kimler İçin?</div>
            <h2 className="lnd-h2">Öğretmen mi, <span className="lnd-grad-text-soft">öğrenci mi?</span></h2>
            <p className="lnd-lead">Her iki rol için özel olarak tasarlanmış paneller ile tam kontrol sizin elinizde.</p>
          </div>
          <div className="lnd-role-grid">
            <div className="lnd-role-card" style={teacherVars}>
              <div className="lnd-role-head">
                <div className="lnd-role-icon"><GraduationCap size={24} /></div>
                <div>
                  <div className="lnd-role-title">Öğretmen Paneli</div>
                  <div className="lnd-role-sub">Tam Kontrol &amp; Analiz</div>
                </div>
              </div>
              <div className="lnd-role-feats">
                {teacherFeats.map((f) => (
                  <div key={f.text} className="lnd-role-feat">
                    <span className="lnd-role-feat-ico" style={{ background: `${f.color}1f`, color: f.color }}>
                      <f.icon size={15} />
                    </span>
                    {f.text}
                    <ChevronRight size={14} className="lnd-chev" />
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => goTo('/login')} className="lnd-btn lnd-role-cta">
                <LogIn size={16} /> Öğretmen Olarak Giriş Yap
              </button>
            </div>

            <div className="lnd-role-card" style={studentVars}>
              <div className="lnd-role-head">
                <div className="lnd-role-icon"><Users size={24} /></div>
                <div>
                  <div className="lnd-role-title">Öğrenci Paneli</div>
                  <div className="lnd-role-sub">Kişisel Gelişim &amp; Takip</div>
                </div>
              </div>
              <div className="lnd-role-feats">
                {studentFeats.map((f) => (
                  <div key={f.text} className="lnd-role-feat">
                    <span className="lnd-role-feat-ico" style={{ background: `${f.color}1f`, color: f.color }}>
                      <f.icon size={15} />
                    </span>
                    {f.text}
                    <ChevronRight size={14} className="lnd-chev" />
                  </div>
                ))}
              </div>
              <button type="button" onClick={() => goTo('/login')} className="lnd-btn lnd-role-cta">
                <LogIn size={16} /> Öğrenci Olarak Giriş Yap
              </button>
            </div>
          </div>
        </section>

        {/* WHY */}
        <section id="neden" className="lnd-why lnd-anchor">
          <div className="lnd-head">
            <div className="lnd-eyebrow"><Shield size={12} /> Neden E-Test Pro?</div>
            <h2 className="lnd-h2">Güvenilir altyapı,<br /><span className="lnd-grad-text-soft">premium deneyim</span></h2>
            <p className="lnd-lead">Modern eğitim için tasarlanmış, hızlı ve güvenli bir platform.</p>
          </div>
          <div className="lnd-why-grid">
            {whyCards.map((b) => (
              <div key={b.title} className="lnd-why-card">
                <div className="lnd-why-icon" style={{ background: b.soft, color: b.color }}>
                  <b.icon size={20} />
                </div>
                <div className="lnd-why-title">{b.title}</div>
                <div className="lnd-why-sub">{b.desc}</div>
              </div>
            ))}
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="lnd-cta-wrap">
          <div className="lnd-cta">
            <div className="lnd-cta-inner">
              <h2 className="lnd-cta-title">Başlamaya hazır mısın?</h2>
              <p className="lnd-cta-sub">Hemen ücretsiz kaydol ve E-Test Pro&apos;nun tüm özelliklerini keşfet.</p>
              {!currentUser ? (
                <button type="button" onClick={() => goTo('/login')} className="lnd-btn lnd-btn-white lnd-btn-lg">
                  <UserPlus size={20} /> Ücretsiz Başla
                </button>
              ) : (
                <button type="button" onClick={() => goTo(getRoleHomePath(currentUser.role))} className="lnd-btn lnd-btn-white lnd-btn-lg">
                  Panele Git <ArrowRight size={20} />
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="lnd-footer">
        <div className="lnd-footer-inner">
          <div className="lnd-foot-left">
            <span className="lnd-logo-mark" style={{ width: 28, height: 28, borderRadius: 8 }}>
              <Zap size={13} color="white" fill="white" />
            </span>
            <span className="lnd-logo-name" style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)' }}>E-TEST PRO</span>
            <span className="lnd-foot-copy">© 2026 · Tüm hakları saklıdır</span>
          </div>
          <div className="lnd-foot-links">
            {['Gizlilik', 'Kullanım Koşulları', 'İletişim'].map((item) => (
              <span key={item} className="lnd-foot-link">{item}</span>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
