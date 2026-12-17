import { Heart } from '../theme/app_icon';
import { NavLink } from 'react-router-dom';

interface DonationActionProps {
  className: string;
  onClick?: () => void;
}

export function DonationAction({ className, onClick }: DonationActionProps) {
  return (
    <NavLink className={({ isActive }) => `${className} ${isActive ? 'active' : ''}`} onClick={onClick} to="/app/donar">
      <Heart size={16} aria-hidden="true" />
      <span>Donar</span>
    </NavLink>
  );
}
