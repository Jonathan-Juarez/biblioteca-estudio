import { ChevronLeft, ChevronRight } from '../theme/app_icon';

interface NavigationPillFormatProps {
  title: string;
  onOpen: () => void;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  prevLabel?: string;
  nextLabel?: string;
}

// Píldora flotante estándar de navegación (< Título >) con selector modal central
export function NavigationPillFormat({ title, onOpen, onPrev, onNext, prevDisabled, nextDisabled, prevLabel = 'Anterior', nextLabel = 'Siguiente' }: NavigationPillFormatProps) {
  return (
    <div className="chapter-pill-bar" data-tour="nav-pill">
      <button type="button" aria-label={prevLabel} className="chapter-pill-arrow" disabled={prevDisabled} onClick={onPrev}>
        <ChevronLeft size={18} />
      </button>
      <button type="button" className="chapter-pill-title" onClick={onOpen}>{title}</button>
      <button type="button" aria-label={nextLabel} className="chapter-pill-arrow" disabled={nextDisabled} onClick={onNext}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
