export function clampProgress(offset: number, span: number): number {
  if (span <= 0) return 0;
  const ratio = offset / span;
  if (ratio <= 0) return 0;
  if (ratio >= 1) return 1;
  return Number(ratio.toFixed(4));
}

export function computeSteepHours(progress: number): number {
  const clamped = Math.min(1, Math.max(0, progress));
  return Math.round(clamped * 16);
}
