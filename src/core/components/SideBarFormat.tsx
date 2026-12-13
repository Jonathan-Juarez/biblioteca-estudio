import { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { ChevronLeft, Menu, X } from 'lucide-react';
import { DonationAction } from './DonationAction';
import { AppIcons } from '../theme/app_icon';

const PRIMARY_ITEMS = [
  { to: '/app', label: 'Santa Biblia', Icon: AppIcons.Bible },
  { to: '/app/lesson', label: 'Escuela Sabática', Icon: AppIcons.Lesson },
  { to: '/app/himnario', label: 'Himnario', Icon: AppIcons.Himnario },
  { to: '/app/material', label: 'Material de Apoyo', Icon: AppIcons.Material },
  { to: '/app/fe-jesus', label: 'La Fe de Jesús', Icon: AppIcons.FeJesus },
];

const SECONDARY_ITEMS = [
  { to: '/app/dictionary', label: 'Diccionario', Icon: AppIcons.Dictionary },
  { to: '/app/settings', label: 'Configuración', Icon: AppIcons.Settings },
  { to: '/app/legal', label: 'Privacidad y Términos', Icon: AppIcons.Privacy },
];

// Sidebar responsivo con indicador activo deslizante y colapsable en escritorio
export function SideBarFormat() {
  const { pathname } = useLocation();
  const [collapsed, setCollapsed] = useState(() => (typeof window !== 'undefined' ? window.innerWidth <= 1024 : false));
  const [mobileOpen, setMobileOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const indicator = indicatorRef.current;
    const active = nav?.querySelector<HTMLElement>('.nav-link.active');
    if (!nav || !indicator || !active) { if (indicator) indicator.style.opacity = '0'; return; }
    indicator.style.opacity = '1';
    indicator.style.height = `${active.offsetHeight}px`;
    indicator.style.transform = `translateY(${active.offsetTop}px)`;
  }, [pathname, collapsed, mobileOpen]);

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
        <nav ref={navRef} className="sidebar-nav">
          <span ref={indicatorRef} className="sidebar-indicator" aria-hidden="true" />
          {PRIMARY_ITEMS.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} end={to === '/app'} title={label} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} />
              {(!collapsed || mobileOpen) && <span>{label}</span>}
            </NavLink>
          ))}
          <NavLink to="/app/ai" title="Uriel IA" onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link mobile-only-nav ${isActive ? 'active' : ''}`}>
            <AppIcons.Ai size={18} />
            {(!collapsed || mobileOpen) && <span>Uriel IA</span>}
          </NavLink>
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
