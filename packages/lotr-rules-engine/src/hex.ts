export interface AxialHex {
  q: number;
  r: number;
}

export const AXIAL_DIRECTIONS: readonly AxialHex[] = [
  { q: 1, r: 0 },
  { q: -1, r: 0 },
  { q: 0, r: 1 },
  { q: 0, r: -1 },
  { q: 1, r: -1 },
  { q: -1, r: 1 },
] as const;

export function hexKey(hex: AxialHex): string {
  return `${hex.q},${hex.r}`;
}

export function parseHexKey(key: string): AxialHex | null {
  const match = /^(-?\d+),(-?\d+)$/.exec(key);
  if (!match) return null;
  return { q: Number(match[1]), r: Number(match[2]) };
}

export function areHexesAdjacent(a: AxialHex, b: AxialHex): boolean {
  const dq = b.q - a.q;
  const dr = b.r - a.r;
  return AXIAL_DIRECTIONS.some((d) => d.q === dq && d.r === dr);
}

export function hexDistance(a: AxialHex, b: AxialHex): number {
  const dq = a.q - b.q;
  const dr = a.r - b.r;
  return (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
}
