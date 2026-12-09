import { NavLink } from 'react-router-dom';
import { AppIcons } from '../theme/app_icon';

const MOBILE_TABS = [
  { to: '/app', label: 'Biblia', Icon: AppIcons.Bible },
  { to: '/app/lesson', label: 'Lección', Icon: AppIcons.Lesson },
  { to: '/app/himnario', label: 'Himnos', Icon: AppIcons.Himnario },
  { to: '/app/material', label: 'Material', Icon: AppIcons.Material },
  { to: '/app/donar', label: 'Donar', Icon: AppIcons.Donation },
];

interface BottomBarFormatProps {
  aiOpen: boolean;
  onToggleAi: () => void;
}

// Barra inferior flotante móvil con las 4 acciones principales (Biblia, Lección, Himnos, Uriel IA)
export function BottomBarFormat({ aiOpen, onToggleAi }: BottomBarFormatProps) {
  return (
    <nav className="bottom-bar" aria-label="Navegación móvil">
      {MOBILE_TABS.map(({ to, label, Icon }) => (
        <NavLink key={to} to={to} end={to === '/app'} className={({ isActive }) => `bottom-tab ${isActive && !aiOpen ? 'active' : ''}`}>
          {({ isActive }) => (
            <>
              <Icon size={18} />
              {isActive && !aiOpen && <span>{label}</span>}
            </>
          )}
        </NavLink>
      ))}
      <button type="button" onClick={onToggleAi} className={`bottom-tab bottom-tab-btn ${aiOpen ? 'active' : ''}`}>
        <AppIcons.Ai size={18} />
        {aiOpen && <span>Uriel IA</span>}
      </button>
    </nav>
  );
}
