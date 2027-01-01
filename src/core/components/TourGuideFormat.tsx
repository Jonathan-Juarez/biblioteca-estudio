import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { appStorage } from '../storage/app_storage';

interface TourStep { target: string; title: string; body: string; }
interface SectionTour { id: string; steps: TourStep[]; }

const TOUR_KEY = 'be_tour_seen';
const LEGAL_KEY = 'be_legal_accepted';

const SECTION_TOURS: Record<string, SectionTour> = {
  '/app': {
    id: 'bible',
    steps: [
      { target: '[data-tour="nav-pill"]', title: 'Cambia de libro y capítulo', body: 'Usa las flechas o toca el centro para elegir libro, capítulo y versículo.' },
      { target: '[data-tour="bible-tools"]', title: 'Audio, temas y proyección', body: 'Escucha el capítulo, arma Temas Bíblicos (concordancia de citas para proyectar en cadena) o abre tu Centro de Estudio.' },
    ],
  },
  '/app/lesson': {
    id: 'lesson',
    steps: [
      { target: '[data-tour="nav-pill"]', title: 'Navega por trimestre y día', body: 'Toca la píldora para cambiar de trimestre o lección, y usa las flechas o desliza para cambiar de día.' },
    ],
  },
  '/app/himnario': {
    id: 'himnario',
    steps: [
      { target: '[data-tour="hymn-search"]', title: 'Busca entre los 613 himnos', body: 'Toca la lupa para buscar cualquier himno por número, título o frase de la letra.' },
      { target: '[data-tour="hymn-local"]', title: 'Proyección local y audio offline', body: 'Proyecta las diapositivas de letra. En la flecha puedes vincular tus carpetas de MP3 (Cantado o Instrumental) sin subir archivos al servidor y elegir el modo abajo.' },
      { target: '[data-tour="hymn-youtube"]', title: 'Proyección con YouTube', body: 'Proyecta el video del himno desde YouTube. En la flecha puedes ver el enlace original, cambiarlo o restablecerlo.' },
    ],
  },
  '/app/material': {
    id: 'material',
    steps: [
      { target: '[data-tour="nav-pill"]', title: 'Explora por categoría', body: 'Toca el selector para cambiar de categoría o buscar un estudio específico.' },
      { target: '[data-tour="material-new"]', title: 'Crea tu propio material', body: 'Guarda tus sermones y estudios personales organizados por categoría.' },
    ],
  },
  '/app/fe-jesus': {
    id: 'fe_jesus',
    steps: [
      { target: '[data-tour="nav-pill"]', title: 'Cambia de nivel y lección', body: 'Toca el selector para alternar entre Básico, Avanzado o Jóvenes y avanzar por lección.' },
    ],
  },
  '/app/ideales-ja': {
    id: 'ja_ideals',
    steps: [
      { target: '[data-tour="ja-division"]', title: 'Elige tu división', body: 'Alterna entre DIA (Interamericana) y DSA (Sudamericana) para ajustar votos y leyes.' },
      { target: '[data-tour="ja-chips"]', title: 'Arma tu lista de proyección', body: 'Activa uno o varios chips y arrástralos para cambiar el orden antes de presionar Proyectar.' },
    ],
  },
};

// Mini-guía contextual por sección que señala controles clave la primera vez
export function TourGuideFormat() {
  const { pathname } = useLocation();
  const [legalAccepted, setLegalAccepted] = useState(() => appStorage.getJson<boolean>(LEGAL_KEY, false));
  const [seenMap, setSeenMap] = useState<Record<string, boolean>>(() => appStorage.getJson(TOUR_KEY, {}));
  const [stepIndex, setStepIndex] = useState(0);
  const [activeSteps, setActiveSteps] = useState<TourStep[]>([]);
  const layerRef = useRef<HTMLDivElement>(null);

  const normalizedPath = pathname === '/app/' ? '/app' : pathname;
  const tour = SECTION_TOURS[normalizedPath];
  const isActive = Boolean(legalAccepted && tour && !seenMap[tour.id] && activeSteps.length > 0);
  const step = activeSteps[stepIndex];

  useEffect(() => {
    const onAccepted = () => setLegalAccepted(true);
    window.addEventListener('be:legal-accepted', onAccepted);
    return () => window.removeEventListener('be:legal-accepted', onAccepted);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setStepIndex(0);
      if (!legalAccepted || !tour || seenMap[tour.id]) { setActiveSteps([]); return; }
      const visible = tour.steps.filter((item) => {
        const el = document.querySelector<HTMLElement>(item.target);
        const rect = el?.getBoundingClientRect();
        return Boolean(rect && rect.width > 0 && rect.height > 0);
      });
      setActiveSteps(visible);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [normalizedPath, legalAccepted, tour, seenMap]);

  const markSeen = useCallback(() => {
    if (!tour) return;
    setSeenMap((prev) => {
      const next = { ...prev, [tour.id]: true };
      appStorage.setJson(TOUR_KEY, next);
      return next;
    });
  }, [tour]);

  useEffect(() => {
    if (!isActive) return;
    const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') markSeen(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isActive, markSeen]);

  const syncPosition = useCallback(() => {
    const layer = layerRef.current;
    if (!isActive || !step || !layer) return;
    const target = document.querySelector<HTMLElement>(step.target);
    if (!target) return;
    const rect = target.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardWidth = Math.min(vw - 24, 320);
    const placeAbove = rect.top + rect.height / 2 > vh / 2;
    const left = Math.max(12, Math.min(vw - cardWidth - 12, rect.left + rect.width / 2 - cardWidth / 2));
    layer.style.setProperty('--tour-spot-top', `${Math.max(4, rect.top - 4)}px`);
    layer.style.setProperty('--tour-spot-left', `${Math.max(4, rect.left - 4)}px`);
    layer.style.setProperty('--tour-spot-w', `${rect.width + 8}px`);
    layer.style.setProperty('--tour-spot-h', `${rect.height + 8}px`);
    layer.style.setProperty('--tour-card-left', `${left}px`);
    layer.style.setProperty('--tour-card-top', placeAbove ? 'auto' : `${Math.min(vh - 180, rect.bottom + 12)}px`);
    layer.style.setProperty('--tour-card-bottom', placeAbove ? `${Math.max(12, vh - rect.top + 12)}px` : 'auto');
  }, [isActive, step]);

  useLayoutEffect(() => {
    syncPosition();
    if (!isActive) return;
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncPosition) : null;
    observer?.observe(document.body);
    window.addEventListener('resize', syncPosition);
    window.addEventListener('scroll', syncPosition, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncPosition);
      window.removeEventListener('scroll', syncPosition, true);
    };
  }, [isActive, syncPosition]);

  if (!isActive || !step) return null;

  const isLast = stepIndex >= activeSteps.length - 1;
  const handleNext = () => { if (isLast) markSeen(); else setStepIndex((i) => i + 1); };

  return (
    <div ref={layerRef} className="tour-layer" role="dialog" aria-modal="true" aria-label={step.title}>
      <div className="tour-backdrop" />
      <div className="tour-spotlight" aria-hidden="true" />
      <div className="tour-card">
        <div className="row-between">
          <strong>{step.title}</strong>
          {activeSteps.length > 1 && <span className="status-badge">{stepIndex + 1} / {activeSteps.length}</span>}
        </div>
        <p>{step.body}</p>
        <div className="row-between">
          <button type="button" className="btn-tertiary" onClick={markSeen}>Omitir guía</button>
          <button type="button" className="btn-primary" onClick={handleNext}>{isLast ? 'Entendido' : 'Siguiente'}</button>
        </div>
      </div>
    </div>
  );
}
