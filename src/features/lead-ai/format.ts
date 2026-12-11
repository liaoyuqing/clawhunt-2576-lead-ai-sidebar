export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export function formatScoreDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  return String(delta);
}

export function isLowConfidence(confidence: number): boolean {
  return confidence < 0.6;
}
