import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const window = {};
runInNewContext(readFileSync(new URL("../../js/sp-changes.js", import.meta.url), "utf8"), { window });
const SPChanges = window.SPChanges;

function character() {
  return {
    id: "hero-1",
    name: "Test Hero",
    level: 3,
    sheet: {
      abilities: { str: 12, dex: 14, con: 12, int: 10, wis: 12, cha: 10 },
      skills: {},
      savingThrows: {},
      expertise: [],
      features: [],
      crafts: [],
      inventory: [],
      weaponProfs: "Simple Weapons",
      currentHp: 9,
      combatState: { mightyShotUsed: false },
      weaponCraft: { weaponName: "", ability: "int" },
    },
  };
}

test("combat choices are included in Loremaster approval patches", () => {
  const before = character();
  const after = structuredClone(before);
  after.sheet.hunterPrey = "goblin-cleaver";
  after.sheet.defensiveTactic = "stout";
  after.sheet.stoutResistanceSave = "wis";
  after.sheet.weaponCraft = { weaponName: "Bow", ability: "cha" };
  after.sheet.weaponProfs = "Simple Weapons, Weapon-Craft: Bow";

  const patch = SPChanges.diff(before, after);

  assert.deepEqual(JSON.parse(JSON.stringify(patch.values)), {
    hunterPrey: "goblin-cleaver",
    defensiveTactic: "stout",
    stoutResistanceSave: "wis",
    weaponCraft: { weaponName: "Bow", ability: "cha" },
    weaponProfs: "Simple Weapons, Weapon-Craft: Bow",
  });
});

test("approved choices apply without overwriting play state saved while waiting", () => {
  const before = character();
  const after = structuredClone(before);
  after.sheet.hunterPrey = "foe-hammer";
  after.sheet.weaponCraft = { weaponName: "Great Axe", ability: "int" };
  after.sheet.weaponProfs = "Simple Weapons, Weapon-Craft: Great Axe";
  const patch = SPChanges.diff(before, after);

  const fresh = structuredClone(before);
  fresh.sheet.currentHp = 4;
  fresh.sheet.combatState.mightyShotUsed = true;
  SPChanges.apply(fresh, patch);

  assert.equal(fresh.sheet.hunterPrey, "foe-hammer");
  assert.deepEqual(JSON.parse(JSON.stringify(fresh.sheet.weaponCraft)), { weaponName: "Great Axe", ability: "int" });
  assert.equal(fresh.sheet.weaponProfs, "Simple Weapons, Weapon-Craft: Great Axe");
  assert.equal(fresh.sheet.currentHp, 4);
  assert.equal(fresh.sheet.combatState.mightyShotUsed, true);
});

test("approval summary identifies the selected Weapon-Craft values", () => {
  const before = character();
  const after = structuredClone(before);
  after.sheet.weaponCraft = { weaponName: "Bow", ability: "wis" };
  const summary = SPChanges.summary(SPChanges.diff(before, after));

  assert.ok(summary.includes("Weapon-Craft: Bow (WIS)"));
});
