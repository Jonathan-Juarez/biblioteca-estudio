export function getProjectorFontSize(text: string, baseSize: number, width = window.innerWidth) {
  const factor = Math.max(0.5, width / 1920);
  const scaledBase = Math.round(baseSize * factor);
  if (text.length <= 80) return scaledBase;
  if (text.length <= 150) return Math.max(24, Math.round(scaledBase * 0.82));
  if (text.length <= 250) return Math.max(20, Math.round(scaledBase * 0.68));
  if (text.length <= 400) return Math.max(16, Math.round(scaledBase * 0.55));
  return Math.max(14, Math.round(scaledBase * 0.45));
}
