import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { SideBarFormat } from './core/components/SideBarFormat';
import { BottomBarFormat } from './core/components/BottomBarFormat';
import { TourGuideFormat } from './core/components/TourGuideFormat';
import { settingsLocalSource } from './features/settings/data/sources/settings_local_source';
import { AiDrawer } from './features/ai/presentation/components/AiDrawer';
import { AiPage } from './features/ai/presentation/pages/AiPage';
import { BiblePage } from './features/bible/presentation/pages/BiblePage';
import { DictionaryPage } from './features/dictionary/presentation/pages/DictionaryPage';
import { FeJesusPage } from './features/fe_jesus/presentation/pages/FeJesusPage';
import { HimnarioPage } from './features/himnario/presentation/pages/HimnarioPage';
import { JaIdealsPage } from './features/ja_ideals/presentation/pages/JaIdealsPage';
import { LessonPage } from './features/lesson/presentation/pages/LessonPage';
import { MaterialApoyoPage } from './features/material_apoyo/presentation/pages/MaterialApoyoPage';
import { ProjectorPage } from './features/projector/presentation/pages/ProjectorPage';
import { SettingsPage } from './features/settings/presentation/pages/SettingsPage';
import { DonationPage } from './features/landing/presentation/pages/DonationPage';
import { LegalConsentDialog } from './features/settings/presentation/components/LegalDialogs';
import './App.css';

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

  return (
    <div className="app-shell">
      <SideBarFormat />
      <main className="main-content">
        <div className="page-content"><Outlet /></div>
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
        <Route path="/projector" element={<ProjectorPage />} />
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
