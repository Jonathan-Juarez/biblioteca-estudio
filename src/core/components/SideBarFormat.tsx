import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { ChevronLeft, Menu, X } from 'lucide-react';
import { DonationAction } from './DonationAction';
import { AppIcons } from '../theme/app_icon';

const PRIMARY_ITEMS = [
  { to: '/app', label: 'Biblia', Icon: AppIcons.Bible },
  { to: '/app/lesson', label: 'Escuela Sabática', Icon: AppIcons.Lesson },
  { to: '/app/himnario', label: 'Himnario', Icon: AppIcons.Himnario },
  { to: '/app/material', label: 'Material', Icon: AppIcons.Material },
];

const SECONDARY_ITEMS = [
  { to: '/app/fe-jesus', label: 'Fe de Jesús', Icon: AppIcons.FeJesus },
  { to: '/app/dictionary', label: 'Diccionario', Icon: AppIcons.Dictionary },
  { to: '/app/settings', label: 'Configuración', Icon: AppIcons.Settings },
  { to: '/app/privacidad', label: 'Privacidad', Icon: AppIcons.Privacy },
  { to: '/app/terminos', label: 'Términos', Icon: AppIcons.Terms },
];

interface SideBarFormatProps {
  aiOpen: boolean;
  onToggleAi: () => void;
}

// Sidebar responsivo: principales (Biblia, ES, Himnario, Uriel IA) seguidos de secundarios
export function SideBarFormat({ aiOpen, onToggleAi }: SideBarFormatProps) {
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 1024 : false));
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      <button type="button" aria-label="Abrir menú móvil" className="mobile-menu-fab" onClick={() => setMobileOpen(true)}>
        <Menu size={20} />
      </button>

      {mobileOpen && <div className="drawer-backdrop" onClick={() => setMobileOpen(false)} />}

      <aside className={`sidebar-floating ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-header">
          {(!collapsed || mobileOpen) && (
            <div className="sidebar-brand">
              <img src="/logo.png" alt="Biblioteca de Estudio" className="sidebar-logo" />
              <h2>Biblioteca</h2>
            </div>
          )}
          <button type="button" aria-label="Alternar menú" className="sidebar-toggle desktop-only-btn" onClick={() => setCollapsed((c) => !c)}>
            {collapsed ? <Menu size={18} /> : <ChevronLeft size={16} />}
          </button>
          <button type="button" aria-label="Cerrar menú móvil" className="sidebar-toggle mobile-only-btn" onClick={() => setMobileOpen(false)}>
            <X size={16} />
          </button>
        </div>
        <nav className="sidebar-nav">
          {PRIMARY_ITEMS.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} end={to === '/app'} title={label} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} />
              {(!collapsed || mobileOpen) && <span>{label}</span>}
            </NavLink>
          ))}
          <button type="button" title="Uriel IA" onClick={() => { onToggleAi(); setMobileOpen(false); }} className={`nav-link nav-btn mobile-only-nav ${aiOpen ? 'active' : ''}`}>
            <AppIcons.Ai size={18} />
            {(!collapsed || mobileOpen) && <span>Uriel IA</span>}
          </button>
          <hr className="divider" />
          {SECONDARY_ITEMS.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} title={label} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} />
              {(!collapsed || mobileOpen) && <span>{label}</span>}
            </NavLink>
          ))}
          <DonationAction className="nav-link donation-sidebar-action" onClick={() => setMobileOpen(false)} />
        </nav>
      </aside>
    </>
  );
}
