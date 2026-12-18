const UNITS: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86_400 };

/** Parses "15m", "7d", "3600s" into seconds. Returns NaN when invalid. */
export function parseDurationSeconds(input: string): number {
  const match = /^(\d+)([smhd])$/.exec(input.trim());
  if (!match) return NaN;
  return Number(match[1]) * (UNITS[match[2] as string] as number);
}
