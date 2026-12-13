export function getProjectorFontSize(text: string, baseSize: number, width = window.innerWidth, height = window.innerHeight) {
  const factor = Math.max(0.55, Math.min(width / 1200, height / 680));
  const scaledBase = Math.round(baseSize * factor);
  if (text.length <= 80) return scaledBase;
  if (text.length <= 150) return Math.max(26, Math.round(scaledBase * 0.84));
  if (text.length <= 250) return Math.max(22, Math.round(scaledBase * 0.72));
  if (text.length <= 400) return Math.max(18, Math.round(scaledBase * 0.6));
  return Math.max(15, Math.round(scaledBase * 0.5));
}
