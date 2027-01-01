import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { SideBarFormat } from './core/components/SideBarFormat';
import { BottomBarFormat } from './core/components/BottomBarFormat';
import { TourGuideFormat } from './core/components/TourGuideFormat';
import { settingsLocalSource } from './features/settings/data/sources/settings_local_source';
import { AiDrawer } from './features/ai/presentation/components/AiDrawer';
import { BiblePage } from './features/bible/presentation/pages/BiblePage';
import { LegalConsentDialog } from './features/settings/presentation/components/LegalDialogs';
import './App.css';

// Carga diferida por ruta secundaria para acelerar el arranque inicial
const AiPage = lazy(() => import('./features/ai/presentation/pages/AiPage').then((m) => ({ default: m.AiPage })));
const DictionaryPage = lazy(() => import('./features/dictionary/presentation/pages/DictionaryPage').then((m) => ({ default: m.DictionaryPage })));
const FeJesusPage = lazy(() => import('./features/fe_jesus/presentation/pages/FeJesusPage').then((m) => ({ default: m.FeJesusPage })));
const HimnarioPage = lazy(() => import('./features/himnario/presentation/pages/HimnarioPage').then((m) => ({ default: m.HimnarioPage })));
const JaIdealsPage = lazy(() => import('./features/ja_ideals/presentation/pages/JaIdealsPage').then((m) => ({ default: m.JaIdealsPage })));
const LessonPage = lazy(() => import('./features/lesson/presentation/pages/LessonPage').then((m) => ({ default: m.LessonPage })));
const MaterialApoyoPage = lazy(() => import('./features/material_apoyo/presentation/pages/MaterialApoyoPage').then((m) => ({ default: m.MaterialApoyoPage })));
const ProjectorPage = lazy(() => import('./features/projector/presentation/pages/ProjectorPage').then((m) => ({ default: m.ProjectorPage })));
const SettingsPage = lazy(() => import('./features/settings/presentation/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const DonationPage = lazy(() => import('./features/landing/presentation/pages/DonationPage').then((m) => ({ default: m.DonationPage })));

// Shell principal con barra lateral, bottombar, atajo global de fuente y panel Uriel IA
function AppLayout() {
  const [aiOpen, setAiOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isAiPage = pathname === '/app/ai';
  const handleOpenAi = () => {
    if (window.innerWidth <= 600) navigate('/app/ai');
    else setAiOpen(true);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || e.getModifierState('Control') || e.getModifierState('Meta') || e.getModifierState('Alt') || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) return;
      if (e.key !== '+' && e.key !== '=' && e.key !== '-') return;
      e.preventDefault();
      const delta = e.key === '-' ? -2 : 2;
      const cur = settingsLocalSource.read();
      settingsLocalSource.write({ ...cur, fontSize: Math.max(16, Math.min(60, cur.fontSize + delta)) });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Activa respaldo automático en segundo plano si existe sesión o retorno OAuth de Supabase
  useEffect(() => {
    const hasSession = Object.keys(localStorage).some((k) => k.startsWith('sb-') && k.endsWith('-auth-token'));
    const isOAuthReturn = window.location.search.includes('code=') || window.location.hash.includes('access_token=');
    if (!hasSession && !isOAuthReturn) return;
    let stop = () => {};
    void import('./features/sync/data/sources/cloud_backup_source').then(({ cloudBackupSource }) => {
      stop = cloudBackupSource.startAutoSync();
    });
    return () => stop();
  }, []);

  return (
    <div className="app-shell">
      <SideBarFormat />
      <main className="main-content">
        <div className="page-content">
          <Suspense fallback={<div className="skeleton-card" aria-busy="true" aria-label="Cargando sección"><div className="skeleton-line short" /><div className="skeleton-line" /></div>}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      {!isAiPage && <AiDrawer open={aiOpen} onOpen={handleOpenAi} onClose={() => setAiOpen(false)} />}
      <BottomBarFormat />
      <TourGuideFormat />
      <LegalConsentDialog />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/app" replace />} />
        <Route path="/donar" element={<Navigate to="/app/donar" replace />} />
        <Route path="/privacidad" element={<Navigate to="/app/settings" replace />} />
        <Route path="/terminos" element={<Navigate to="/app/settings" replace />} />
        <Route path="/projector" element={<Suspense fallback={null}><ProjectorPage /></Suspense>} />
        <Route path="/app" element={<AppLayout />}>
          <Route index element={<BiblePage />} />
          <Route path="donar" element={<DonationPage />} />
          <Route path="legal" element={<Navigate to="/app/settings" replace />} />
          <Route path="privacidad" element={<Navigate to="/app/settings" replace />} />
          <Route path="terminos" element={<Navigate to="/app/settings" replace />} />
          <Route path="lesson" element={<LessonPage />} />
          <Route path="dictionary" element={<DictionaryPage />} />
          <Route path="himnario" element={<HimnarioPage />} />
          <Route path="ideales-ja" element={<JaIdealsPage />} />
          <Route path="fe-jesus" element={<FeJesusPage />} />
          <Route path="material" element={<MaterialApoyoPage />} />
          <Route path="ai" element={<AiPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
