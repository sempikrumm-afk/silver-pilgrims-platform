/**
 * Single dedicated rules engine for The Lord of the Rings Roleplaying 5E (Free League).
 * No multi-ruleset selector and no separate D&D 5E rules engine are implemented.
 */
export const LOTR_RULES_VERSION = "1.0.0" as const;

export type AbilityKey = "str" | "dex" | "con" | "int" | "wis" | "cha";

export interface LotrSkillDefinition {
  readonly id: LotrSkillId;
  readonly label: string;
  readonly ability: AbilityKey;
}

/**
 * Official 19 skills from The Lord of the Rings Roleplaying (Free League) character sheet.
 * - Uses Old Lore (Int) — no generic Lore, Arcana, Religion, or Shadow-Lore.
 * - Medicine uses Intelligence (not Wisdom).
 * - Survival is split into Explore (Wis), Hunting (Wis), and Travel (Wis).
 */
export const LOTR_OFFICIAL_SKILLS = [
  { id: "acrobatics", label: "Acrobatics", ability: "dex" },
  { id: "animal_handling", label: "Animal Handling", ability: "wis" },
  { id: "athletics", label: "Athletics", ability: "str" },
  { id: "deception", label: "Deception", ability: "cha" },
  { id: "explore", label: "Explore", ability: "wis" },
  { id: "hunting", label: "Hunting", ability: "wis" },
  { id: "insight", label: "Insight", ability: "wis" },
  { id: "intimidation", label: "Intimidation", ability: "cha" },
  { id: "investigation", label: "Investigation", ability: "int" },
  { id: "medicine", label: "Medicine", ability: "int" },
  { id: "nature", label: "Nature", ability: "int" },
  { id: "old_lore", label: "Old Lore", ability: "int" },
  { id: "perception", label: "Perception", ability: "wis" },
  { id: "performance", label: "Performance", ability: "cha" },
  { id: "persuasion", label: "Persuasion", ability: "cha" },
  { id: "riddle", label: "Riddle", ability: "int" },
  { id: "sleight_of_hand", label: "Sleight of Hand", ability: "dex" },
  { id: "stealth", label: "Stealth", ability: "dex" },
  { id: "travel", label: "Travel", ability: "wis" },
] as const;

export type LotrSkillId = (typeof LOTR_OFFICIAL_SKILLS)[number]["id"];

export const LOTR_SKILL_IDS: readonly LotrSkillId[] = LOTR_OFFICIAL_SKILLS.map((s) => s.id);

export const LOTR_EXHAUSTION_MAX_LEVEL = 6 as const;

export function abilityModifier(score: number): number {
  return Math.floor((score - 10) / 2);
}

/**
 * Derive total Shadow and conditions from authoritative source columns.
 * No duplicate `shadow_permanent` column exists: total = shadowTemporary + shadowScars.
 *
 * NOTE (Core Rulebook Ch. 8 — verify exact printing threshold before Phase 2 freeze):
 * - Anguished triggers when totalShadow >= wisdomScore (capped at wisdomScore).
 * - Miserable threshold varies by printing/reference — passed explicitly or defaulted to
 *   Math.ceil(wisdomScore / 2) ONLY as a provisional v1.0.0 placeholder marked for verification.
 */
export interface ShadowDerivation {
  totalShadow: number;
  isAnguished: boolean;
  isMiserable: boolean;
  miserableThresholdVerified: boolean;
}

export function deriveShadowConditions(params: {
  shadowTemporary: number;
  shadowScars: number;
  wisdomScore: number;
  miserableThreshold?: number;
}): ShadowDerivation {
  const temp = Math.max(0, Math.floor(params.shadowTemporary));
  const scars = Math.max(0, Math.floor(params.shadowScars));
  const wis = Math.max(1, Math.floor(params.wisdomScore));
  const totalShadow = Math.min(wis, temp + scars);
  const threshold =
    params.miserableThreshold != null ? params.miserableThreshold : Math.ceil(wis / 2);
  return {
    totalShadow,
    isAnguished: totalShadow >= wis,
    isMiserable: totalShadow >= threshold,
    miserableThresholdVerified: params.miserableThreshold != null,
  };
}

/**
 * Fatigue Saving Throw outcome -> Exhaustion levels gained.
 * Distinguishes the Journey Fatigue Saving Throw (CON save vs. DC) from the
 * resulting 6-level Exhaustion condition.
 */
export function exhaustionLevelsFromFatigueSave(total: number, dc: number): number {
  if (total >= dc) return 0;
  const deficit = dc - total;
  if (deficit >= 10) return 3;
  if (deficit >= 5) return 2;
  return 1;
}

export function clampExhaustionLevel(level: number): number {
  return Math.max(0, Math.min(LOTR_EXHAUSTION_MAX_LEVEL, Math.floor(level)));
}
