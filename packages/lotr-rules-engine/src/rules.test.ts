import { describe, expect, it } from "vitest";
import { createSeededRng, resolveCheck, rollDie } from "@silver-pilgrims/core-primitives";
import {
  LOTR_OFFICIAL_SKILLS,
  LOTR_RULES_VERSION,
  LOTR_SKILL_IDS,
  areHexesAdjacent,
  deriveShadowConditions,
  exhaustionLevelsFromFatigueSave,
  hexDistance,
  parseHexKey,
} from "./index.js";

describe("LOTR Roleplaying 5E rules engine", () => {
  it("exposes version 1.0.0 and exactly the official 19 skills", () => {
    expect(LOTR_RULES_VERSION).toBe("1.0.0");
    expect(LOTR_OFFICIAL_SKILLS).toHaveLength(19);
    expect(LOTR_SKILL_IDS).toContain("old_lore");
    expect(LOTR_SKILL_IDS).toContain("explore");
    expect(LOTR_SKILL_IDS).toContain("hunting");
    expect(LOTR_SKILL_IDS).toContain("travel");
    expect(LOTR_SKILL_IDS).toContain("riddle");

    const medicine = LOTR_OFFICIAL_SKILLS.find((s) => s.id === "medicine");
    expect(medicine?.ability).toBe("int");

    // Excluded skills must never appear
    const ids = new Set<string>(LOTR_SKILL_IDS);
    for (const forbidden of ["lore", "shadow_lore", "arcana", "religion", "survival", "history", "traditions"]) {
      expect(ids.has(forbidden)).toBe(false);
    }
  });

  it("derives total Shadow, Miserable, and Anguished without duplicate permanent columns", () => {
    const calm = deriveShadowConditions({ shadowTemporary: 1, shadowScars: 1, wisdomScore: 14 });
    expect(calm.totalShadow).toBe(2);
    expect(calm.isMiserable).toBe(false);
    expect(calm.isAnguished).toBe(false);
    expect(calm.miserableThresholdVerified).toBe(false);

    const anguished = deriveShadowConditions({ shadowTemporary: 12, shadowScars: 5, wisdomScore: 14 });
    expect(anguished.totalShadow).toBe(14);
    expect(anguished.isAnguished).toBe(true);
    expect(anguished.isMiserable).toBe(true);
  });

  it("maps Journey Fatigue Saving Throws to resulting Exhaustion levels", () => {
    expect(exhaustionLevelsFromFatigueSave(15, 15)).toBe(0);
    expect(exhaustionLevelsFromFatigueSave(14, 15)).toBe(1);
    expect(exhaustionLevelsFromFatigueSave(10, 15)).toBe(2);
    expect(exhaustionLevelsFromFatigueSave(5, 15)).toBe(3);
  });

  it("supports deterministic seeded RNG checks via core-primitives", () => {
    const rngA = createSeededRng(42);
    const rngB = createSeededRng(42);
    expect(rollDie(20, rngA)).toBe(rollDie(20, rngB));

    const check = resolveCheck({ dc: 15, modifier: 4, mode: "advantage", physicalDice: [8, 13] });
    expect(check.chosenDie).toBe(13);
    expect(check.total).toBe(17);
    expect(check.success).toBe(true);
    expect(check.margin).toBe(2);
  });

  it("computes axial hex adjacency and distance", () => {
    expect(areHexesAdjacent({ q: 0, r: 0 }, { q: 1, r: -1 })).toBe(true);
    expect(areHexesAdjacent({ q: 0, r: 0 }, { q: 1, r: 1 })).toBe(false);
    expect(hexDistance({ q: 0, r: 0 }, { q: 3, r: -1 })).toBe(3);
    expect(parseHexKey("-11,53")).toEqual({ q: -11, r: 53 });
    expect(parseHexKey("bad")).toBeNull();
  });
});
