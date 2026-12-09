import { NavLink } from 'react-router-dom';
import { AppIcons } from '../theme/app_icon';

const MOBILE_TABS = [
  { to: '/app', label: 'Biblia', Icon: AppIcons.Bible },
  { to: '/app/lesson', label: 'Lección', Icon: AppIcons.Lesson },
  { to: '/app/himnario', label: 'Himnos', Icon: AppIcons.Himnario },
  { to: '/app/material', label: 'Material', Icon: AppIcons.Material },
  { to: '/app/donar', label: 'Donar', Icon: AppIcons.Donation },
  { to: '/app/ai', label: 'Uriel IA', Icon: AppIcons.Ai },
];

// Barra inferior flotante móvil con accesos principales y pestaña dedicada para Uriel IA
export function BottomBarFormat() {
  return (
    <nav className="bottom-bar" aria-label="Navegación móvil">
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
