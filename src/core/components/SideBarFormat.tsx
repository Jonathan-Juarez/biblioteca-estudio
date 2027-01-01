import { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { BookMarked, BookOpen, ChevronLeft, Cross, Flag, FolderOpen, Library, Menu, Music, Settings, X } from '../theme/app_icon';
import { DonationAction } from './DonationAction';

const PRIMARY_ITEMS = [
  { to: '/app', label: 'Santa Biblia', Icon: BookOpen },
  { to: '/app/lesson', label: 'Escuela Sabática', Icon: BookMarked },
  { to: '/app/himnario', label: 'Himnario', Icon: Music },
  { to: '/app/material', label: 'Material de Apoyo', Icon: FolderOpen },
  { to: '/app/fe-jesus', label: 'La Fe de Jesús', Icon: Cross },
];

const SECONDARY_ITEMS = [
  { to: '/app/ideales-ja', label: 'Lemas', Icon: Flag },
  { to: '/app/dictionary', label: 'Diccionario', Icon: Library },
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
    if (!nav || !indicator) return;
    const update = () => {
      const active = nav.querySelector<HTMLElement>('.nav-link.active');
      if (!active) { indicator.style.opacity = '0'; return; }
      const navRect = nav.getBoundingClientRect();
      const activeRect = active.getBoundingClientRect();
      indicator.style.opacity = '1';
      indicator.style.width = `${activeRect.width}px`;
      indicator.style.height = `${activeRect.height}px`;
      indicator.style.transform = `translate(${activeRect.left - navRect.left}px, ${activeRect.top - navRect.top + nav.scrollTop}px)`;
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(nav);
    window.addEventListener('resize', update);
    return () => { ro.disconnect(); window.removeEventListener('resize', update); };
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
          {SECONDARY_ITEMS.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} title={label} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} />
              {(!collapsed || mobileOpen) && <span>{label}</span>}
            </NavLink>
          ))}
          <hr className="divider donation-sidebar-divider" />
          <div className="sidebar-footer-row">
            <DonationAction className="nav-link donation-sidebar-action" onClick={() => setMobileOpen(false)} />
            <NavLink to="/app/settings" title="Configuración" aria-label="Configuración" onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-link sidebar-settings-btn ${isActive ? 'active' : ''}`}>
              <Settings size={18} />
            </NavLink>
          </div>
        </nav>
      </aside>
    </>
  );
}
