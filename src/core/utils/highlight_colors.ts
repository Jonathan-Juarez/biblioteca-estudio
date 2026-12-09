// Paleta exacta de 16 colores de subrayado migrada de highlight_dialog.py
export const HIGHLIGHT_PALETTE = [
  { color: '#ff6b6b', label: 'Rojo Coral' },
  { color: '#ffb7b2', label: 'Rojo Suave' },
  { color: '#ff9ebb', label: 'Rosa' },
  { color: '#ffcb77', label: 'Naranja Suave' },
  { color: '#f3a63b', label: 'Naranja' },
  { color: '#ffd700', label: 'Oro' },
  { color: '#e1f833', label: 'Limón' },
  { color: '#8efca4', label: 'Menta Brillante' },
  { color: '#90ee90', label: 'Verde Suave' },
  { color: '#a7f3d0', label: 'Verde Hielo' },
  { color: '#4ecdc4', label: 'Turquesa' },
  { color: '#87cefa', label: 'Azul Cielo' },
  { color: '#4f8eff', label: 'Azul Eléctrico' },
  { color: '#c3a6ff', label: 'Amatista' },
  { color: '#dda0dd', label: 'Lavanda' },
  { color: '#d8b4fe', label: 'Orquídea' },
] as const;

// Mapeo para compatibilidad con subrayados anteriores por nombre
export const LEGACY_COLOR_MAP: Record<string, string> = {
  yellow: '#ffd700',
  green: '#8efca4',
  blue: '#87cefa',
  pink: '#ff9ebb',
};

export function resolveHighlightHex(color?: string): string | null {
  if (!color) return null;
  return LEGACY_COLOR_MAP[color] ?? (color.startsWith('#') ? color : null);
}
