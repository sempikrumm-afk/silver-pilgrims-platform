import { rollDie, type Rng } from "./dice.js";

export type RollMode = "normal" | "advantage" | "disadvantage";

export interface CheckResolution {
  mode: RollMode;
  dice: number[];
  chosenDie: number;
  modifier: number;
  total: number;
  dc: number;
  success: boolean;
  margin: number;
}

/** Combine advantage/disadvantage sources; both cancel out to normal. */
export function resolveRollMode(hasAdvantage: boolean, hasDisadvantage: boolean): RollMode {
  if (hasAdvantage && hasDisadvantage) return "normal";
  if (hasAdvantage) return "advantage";
  if (hasDisadvantage) return "disadvantage";
  return "normal";
}

export function chooseD20(first: number, second: number | null, mode: RollMode): number {
  if (!Number.isInteger(first) || first < 1 || first > 20) {
    throw new RangeError("First d20 result must be an integer between 1 and 20.");
  }
  if (mode === "normal") return first;
  if (second == null || !Number.isInteger(second) || second < 1 || second > 20) {
    throw new RangeError("Advantage/disadvantage requires two integer d20 results (1–20).");
  }
  return mode === "advantage" ? Math.max(first, second) : Math.min(first, second);
}

export function resolveCheck(params: {
  dc: number;
  modifier: number;
  mode: RollMode;
  physicalDice?: [number] | [number, number];
  rng?: Rng;
}): CheckResolution {
  const d1 = params.physicalDice ? params.physicalDice[0] : rollDie(20, params.rng);
  const d2 =
    params.mode === "normal"
      ? null
      : params.physicalDice?.[1] != null
        ? params.physicalDice[1]
        : rollDie(20, params.rng);
  const chosenDie = chooseD20(d1, d2, params.mode);
  const total = chosenDie + params.modifier;
  const margin = total - params.dc;
  return {
    mode: params.mode,
    dice: d2 == null ? [d1] : [d1, d2],
    chosenDie,
    modifier: params.modifier,
    total,
    dc: params.dc,
    success: total >= params.dc,
    margin,
  };
}
