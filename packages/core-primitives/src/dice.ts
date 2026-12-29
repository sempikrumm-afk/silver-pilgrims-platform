/** Deterministic RNG contract: returns a float in [0, 1). */
export type Rng = () => number;

export const defaultRng: Rng = () => Math.random();

/** Roll a single die with `sides` faces using an injectable RNG. */
export function rollDie(sides: number, rng: Rng = defaultRng): number {
  if (!Number.isInteger(sides) || sides < 2) {
    throw new RangeError(`Die must have at least 2 integer sides; received ${sides}.`);
  }
  const value = rng();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new RangeError("RNG must return a number in [0, 1).");
  }
  return Math.floor(value * sides) + 1;
}

export function rollDice(count: number, sides: number, rng: Rng = defaultRng): number[] {
  if (!Number.isInteger(count) || count < 1 || count > 100) {
    throw new RangeError(`Dice count must be between 1 and 100; received ${count}.`);
  }
  return Array.from({ length: count }, () => rollDie(sides, rng));
}

export function createSeededRng(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    // Mulberry32 deterministic PRNG for reproducible tests.
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
