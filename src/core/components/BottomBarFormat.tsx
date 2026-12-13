import { useLayoutEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { AppIcons } from '../theme/app_icon';

const MOBILE_TABS = [
  { to: '/app', label: 'Biblia', Icon: AppIcons.Bible },
  { to: '/app/lesson', label: 'Lección', Icon: AppIcons.Lesson },
  { to: '/app/himnario', label: 'Himnos', Icon: AppIcons.Himnario },
  { to: '/app/material', label: 'Material', Icon: AppIcons.Material },
  { to: '/app/donar', label: 'Donar', Icon: AppIcons.Donation },
  { to: '/app/ai', label: 'Uriel IA', Icon: AppIcons.Ai },
];

// Barra inferior flotante móvil con los 6 accesos e indicador activo deslizante
export function BottomBarFormat() {
  const { pathname } = useLocation();
  const navRef = useRef<HTMLElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const indicator = indicatorRef.current;
    const sync = () => {
      const active = nav?.querySelector<HTMLElement>('.bottom-tab.active');
      if (!nav || !indicator || !active) { if (indicator) indicator.style.opacity = '0'; return; }
      indicator.style.opacity = '1';
      indicator.style.width = `${active.offsetWidth}px`;
      indicator.style.transform = `translateX(${active.offsetLeft}px)`;
    };
    sync();
    if (!nav || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(sync);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [pathname]);

  return (
    <nav ref={navRef} className="bottom-bar" aria-label="Navegación móvil">
      <span ref={indicatorRef} className="bottom-tab-indicator" aria-hidden="true" />
      {MOBILE_TABS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end={to === '/app'} className={({ isActive }) => `bottom-tab ${isActive ? 'active' : ''}`}>
          {({ isActive }) => (
            <>
              <Icon size={18} />
              {isActive && <span>{label}</span>}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}
