import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";

const window = {};
runInNewContext(readFileSync(new URL("../../js/sp-leech-craft.js", import.meta.url), "utf8"), { window });
const LeechCraft = window.SPLeechCraft;

function hero(overrides = {}) {
  return {
    currentHp: 5,
    maxHp: 20,
    tempHp: 2,
    deathSaves: { successes: 0, failures: 0, stable: false },
    ...overrides
  };
}

test("successful Leech-Craft applies HP to the open sheet", () => {
  const sheet = hero();
  const result = LeechCraft.resolveCheck({ d20: 12, medicineModifier: 4, miserable: false });
  const applied = LeechCraft.applyHealing(sheet, result.healing, 20);

  assert.equal(result.total, 16);
  assert.equal(result.success, true);
  assert.equal(result.healing, 6);
  assert.equal(applied, 6);
  assert.equal(sheet.currentHp, 11);
});

test("failed Leech-Craft check applies no HP", () => {
  const sheet = hero();
  const result = LeechCraft.resolveCheck({ d20: 7, medicineModifier: 2, miserable: false });
  const applied = LeechCraft.applyHealing(sheet, result.healing, 20);

  assert.equal(result.total, 9);
  assert.equal(result.success, false);
  assert.equal(result.healing, 0);
  assert.equal(applied, 0);
  assert.equal(sheet.currentHp, 5);
});

test("minimum healing is 1 hit point", () => {
  const exactlyDC = LeechCraft.resolveCheck({ d20: 8, medicineModifier: 2 });
  const oneAboveDC = LeechCraft.resolveCheck({ d20: 9, medicineModifier: 2 });

  assert.equal(exactlyDC.total, 10);
  assert.equal(exactlyDC.success, true);
  assert.equal(exactlyDC.healing, 1);
  assert.equal(oneAboveDC.total, 11);
  assert.equal(oneAboveDC.healing, 1);
});

test("healing does not exceed the effective maximum HP", () => {
  const sheet = hero({ currentHp: 8, maxHp: 20 });
  const effectiveMaxWithExhaustion = 10;
  const applied = LeechCraft.applyHealing(sheet, 6, effectiveMaxWithExhaustion);

  assert.equal(applied, 2);
  assert.equal(sheet.currentHp, 10);
  assert.equal(sheet.maxHp, 20);
});

test("Healer's Kit replaces the d20 with 10 and keeps Medicine modifiers", () => {
  const result = LeechCraft.resolveCheck({ useKit: true, d20: 1, medicineModifier: 4, miserable: true });

  assert.equal(result.d20, 10);
  assert.equal(result.total, 14);
  assert.equal(result.success, true);
  assert.equal(result.healing, 4);
  assert.equal(result.failedByMiserable, false);
});

test("a low Healer's Kit result still fails the DC 10 check", () => {
  const result = LeechCraft.resolveCheck({ useKit: true, medicineModifier: -1 });

  assert.equal(result.total, 9);
  assert.equal(result.success, false);
  assert.equal(result.healing, 0);
});

test("a Healer's Kit use is consumed exactly once", () => {
  const kit = { name: "Healer's Kit", qty: 1, uses: 10 };
  const inventory = [kit];
  const first = LeechCraft.consumeHealerKitUse(inventory, kit);

  assert.equal(first.ok, true);
  assert.equal(first.left, 9);
  assert.equal(kit.uses, 9);
  assert.equal(kit.qty, 1);
  assert.equal(inventory.length, 1);

  const lastKit = { name: "Healer's Kit", qty: 1, uses: 1 };
  const lastInventory = [lastKit];
  const last = LeechCraft.consumeHealerKitUse(lastInventory, lastKit);
  assert.equal(last.ok, true);
  assert.equal(last.left, 0);
  assert.equal(last.removed, true);
  assert.equal(lastInventory.length, 0);
});

test("finishing one kit in a stack consumes one kit quantity, not two uses", () => {
  const kit = { name: "Healer's Kit", qty: 2, uses: 1 };
  const inventory = [kit];
  const result = LeechCraft.consumeHealerKitUse(inventory, kit);

  assert.equal(result.ok, true);
  assert.equal(kit.qty, 1);
  assert.equal(kit.uses, 10);
  assert.equal(result.left, 10);
});

test("no Healer's Kit prevents the Healer's Kit option", () => {
  const inventory = [{ name: "Torch", qty: 1 }];
  assert.equal(LeechCraft.findHealerKit(inventory), null);
  assert.equal(LeechCraft.canUseAction({
    allowed: true,
    confirmed: true,
    craftSlotAvailable: true,
    useKit: true,
    kitAvailable: false
  }), false);

  const result = LeechCraft.consumeHealerKitUse(inventory, null);
  assert.equal(result.ok, false);
  assert.equal(inventory.length, 1);
});

test("Wise Leechcraft correctly modifies the Medicine check", () => {
  const withWise = LeechCraft.withWiseLeechcraft(3, true, 2);
  const withoutWise = LeechCraft.withWiseLeechcraft(3, false, 2);
  const withNegativeWis = LeechCraft.withWiseLeechcraft(3, true, -2);

  assert.equal(withWise, 5);
  assert.equal(withoutWise, 3);
  assert.equal(withNegativeWis, 4);

  const kitResult = LeechCraft.resolveCheck({ useKit: true, medicineModifier: withWise });
  const rollResult = LeechCraft.resolveCheck({ d20: 10, medicineModifier: withWise });
  assert.equal(kitResult.total, 15);
  assert.equal(kitResult.healing, 5);
  assert.equal(rollResult.total, 15);
  assert.equal(rollResult.healing, 5);
});

test("Miserable fails a Medicine check on a natural d20 result of 1 or 2", () => {
  const failed = LeechCraft.resolveCheck({ d20: 2, medicineModifier: 10, miserable: true });
  const succeeded = LeechCraft.resolveCheck({ d20: 3, medicineModifier: 10, miserable: true });

  assert.equal(failed.total, 12);
  assert.equal(failed.success, false);
  assert.equal(failed.healing, 0);
  assert.equal(failed.failedByMiserable, true);
  assert.equal(succeeded.success, true);
  assert.equal(succeeded.healing, 3);
});

test("cancelled or invalid Leech-Craft actions do not consume resources", () => {
  const sheet = hero();
  const kit = { name: "Healer's Kit", qty: 1, uses: 10 };
  const inventory = [kit];
  const resourceUses = {};

  const blockedCases = [
    { allowed: true, confirmed: false, craftSlotAvailable: true, useKit: true, kitAvailable: true },
    { allowed: false, confirmed: true, craftSlotAvailable: true, useKit: true, kitAvailable: true },
    { allowed: true, confirmed: true, craftSlotAvailable: false, useKit: true, kitAvailable: true },
    { allowed: true, confirmed: true, craftSlotAvailable: true, useKit: true, kitAvailable: false }
  ];
  blockedCases.forEach((options) => assert.equal(LeechCraft.canUseAction(options), false));
  assert.equal(LeechCraft.canUseAction({
    allowed: true,
    confirmed: true,
    craftSlotAvailable: true,
    useKit: true,
    kitAvailable: true
  }), true);

  assert.equal(sheet.currentHp, 5);
  assert.equal(kit.uses, 10);
  assert.equal(kit.qty, 1);
  assert.equal(inventory.length, 1);
  assert.deepEqual(resourceUses, {});
});

test("Leech-Craft healing leaves other HP and recovery state unchanged", () => {
  const sheet = hero({ currentHp: 20 });
  const before = structuredClone(sheet);
  const appliedAtFull = LeechCraft.applyHealing(sheet, 6, 20);

  assert.equal(appliedAtFull, 0);
  assert.equal(sheet.currentHp, 20);
  assert.equal(sheet.maxHp, before.maxHp);
  assert.equal(sheet.tempHp, before.tempHp);
  assert.deepEqual(sheet.deathSaves, before.deathSaves);

  sheet.currentHp = 5;
  LeechCraft.applyHealing(sheet, 3, 20);
  assert.equal(sheet.currentHp, 8);
  assert.equal(sheet.maxHp, before.maxHp);
  assert.equal(sheet.tempHp, before.tempHp);
  assert.deepEqual(sheet.deathSaves, before.deathSaves);
});

test("Reliable Talent raises an eligible Leech-Craft d20 below 10 to 10", () => {
  assert.equal(LeechCraft.canUseReliableTalent("treasure-hunter", 10, true), true);
  assert.equal(LeechCraft.canUseReliableTalent("Treasure Hunter", 12, true), true);

  const bumped = LeechCraft.resolveCheck({ d20: 4, medicineModifier: 5, reliableTalent: true });
  assert.equal(bumped.rolledD20, 4);
  assert.equal(bumped.d20, 10);
  assert.equal(bumped.reliableTalent, true);
  assert.equal(bumped.total, 15);
  assert.equal(bumped.success, true);
  assert.equal(bumped.healing, 5);

  const highRoll = LeechCraft.resolveCheck({ d20: 14, medicineModifier: 5, reliableTalent: true });
  assert.equal(highRoll.d20, 14);
  assert.equal(highRoll.reliableTalent, false);
  assert.equal(highRoll.total, 19);
});

test("Reliable Talent does not apply when its requirements are not met", () => {
  assert.equal(LeechCraft.canUseReliableTalent("scholar", 10, true), false);
  assert.equal(LeechCraft.canUseReliableTalent("treasure-hunter", 9, true), false);
  assert.equal(LeechCraft.canUseReliableTalent("treasure-hunter", 10, false), false);

  const unbumped = LeechCraft.resolveCheck({ d20: 4, medicineModifier: 5, reliableTalent: false });
  assert.equal(unbumped.d20, 4);
  assert.equal(unbumped.reliableTalent, false);
  assert.equal(unbumped.total, 9);
  assert.equal(unbumped.success, false);
  assert.equal(unbumped.healing, 0);
});

test("Miserable still fails an eligible Reliable Talent check on a natural 1 or 2", () => {
  const result = LeechCraft.resolveCheck({ d20: 2, medicineModifier: 10, miserable: true, reliableTalent: true });

  assert.equal(result.rolledD20, 2);
  assert.equal(result.failedByMiserable, true);
  assert.equal(result.success, false);
  assert.equal(result.healing, 0);
});

test("Foresight reroll uses the new roll and commits only the final result", () => {
  const firstRoll = LeechCraft.resolveCheck({ d20: 18, medicineModifier: 4, miserable: false });
  const reroll = LeechCraft.resolveCheck({ d20: 3, medicineModifier: 4, miserable: false });

  assert.equal(firstRoll.healing, 12);
  assert.equal(reroll.total, 7);
  assert.equal(reroll.success, false);
  assert.equal(reroll.healing, 0);

  const sheet = hero({ resourceUses: {}, inventory: [] });
  const committed = LeechCraft.commitAction({
    sheet,
    allowed: true,
    craftSlotAvailable: true,
    useKit: false,
    healing: reroll.healing,
    effectiveMax: 20
  });

  assert.equal(committed.ok, true);
  assert.equal(committed.applied, 0);
  assert.equal(sheet.currentHp, 5);
  assert.equal(sheet.resourceUses.craftSlots, 1);
});

test("Rerolling does not consume another Craft slot or Healer's Kit use", () => {
  const kit = { name: "Healer's Kit", qty: 1, uses: 10 };
  const sheet = hero({ resourceUses: {}, inventory: [kit] });
  const firstRoll = LeechCraft.resolveCheck({ d20: 14, medicineModifier: 4 });
  const reroll = LeechCraft.resolveCheck({ d20: 12, medicineModifier: 4 });

  assert.equal(firstRoll.healing, 8);
  assert.equal(reroll.healing, 6);
  assert.equal(sheet.currentHp, 5);
  assert.deepEqual(sheet.resourceUses, {});
  assert.equal(kit.uses, 10);

  const committed = LeechCraft.commitAction({
    sheet,
    allowed: true,
    craftSlotAvailable: true,
    useKit: false,
    healing: reroll.healing,
    effectiveMax: 20
  });

  assert.equal(committed.ok, true);
  assert.equal(committed.applied, 6);
  assert.equal(sheet.currentHp, 11);
  assert.equal(sheet.resourceUses.craftSlots, 1);
  assert.equal(kit.uses, 10);
});

test("A final Healer's Kit action consumes one kit use once", () => {
  const kit = { name: "Healer's Kit", qty: 1, uses: 10 };
  const sheet = hero({ resourceUses: {}, inventory: [kit] });
  const result = LeechCraft.resolveCheck({ useKit: true, medicineModifier: 4 });

  assert.equal(sheet.currentHp, 5);
  assert.equal(kit.uses, 10);

  const committed = LeechCraft.commitAction({
    sheet,
    allowed: true,
    craftSlotAvailable: true,
    useKit: true,
    healing: result.healing,
    effectiveMax: 20
  });

  assert.equal(committed.ok, true);
  assert.equal(committed.applied, 4);
  assert.equal(sheet.currentHp, 9);
  assert.equal(sheet.resourceUses.craftSlots, 1);
  assert.equal(kit.uses, 9);
});

test("Elven-skill magical success resolves Leech-Craft as 20 plus Medicine modifiers", () => {
  const result = LeechCraft.resolveCheck({ d20: 3, medicineModifier: 5, magicalSuccess: true });
  const kitResult = LeechCraft.resolveCheck({ useKit: true, medicineModifier: -1, magicalSuccess: true });

  assert.equal(result.d20, 20);
  assert.equal(result.total, 25);
  assert.equal(result.success, true);
  assert.equal(result.healing, 15);
  assert.equal(result.magicalSuccess, true);
  assert.equal(kitResult.total, 19);
  assert.equal(kitResult.success, true);
  assert.equal(kitResult.healing, 9);
});

test("multiple Healer's Kit quantities use each kit in turn and then remove the item", () => {
  const kit = { name: "Healer's Kit", qty: 2 };
  const inventory = [kit];

  for (let i = 0; i < 10; i += 1) {
    const result = LeechCraft.consumeHealerKitUse(inventory, kit);
    assert.equal(result.ok, true);
  }
  assert.equal(kit.qty, 1);
  assert.equal(kit.uses, 10);
  assert.equal(inventory.length, 1);

  for (let i = 0; i < 9; i += 1) {
    const result = LeechCraft.consumeHealerKitUse(inventory, kit);
    assert.equal(result.ok, true);
  }
  assert.equal(kit.uses, 1);

  const last = LeechCraft.consumeHealerKitUse(inventory, kit);
  assert.equal(last.ok, true);
  assert.equal(last.removed, true);
  assert.equal(last.left, 0);
  assert.equal(inventory.length, 0);
});

test("invalid, detached, and exhausted Healer's Kit records are handled safely", () => {
  assert.equal(LeechCraft.findHealerKit(null), null);
  assert.equal(LeechCraft.findHealerKit({}), null);

  const exhausted = { name: "Healer's Kit", qty: 1, uses: 0 };
  assert.equal(LeechCraft.canConsumeHealerKit(exhausted), false);
  assert.equal(LeechCraft.findHealerKit([exhausted]), null);

  const valid = { name: "Healer's Kit", qty: 1, uses: 3 };
  assert.equal(LeechCraft.findHealerKit([exhausted, valid]), valid);

  const exhaustedInventory = [exhausted];
  const failed = LeechCraft.consumeHealerKitUse(exhaustedInventory, exhausted);
  assert.equal(failed.ok, false);
  assert.equal(exhausted.uses, 0);
  assert.equal(exhaustedInventory.length, 1);

  const detached = { name: "Healer's Kit", qty: 1, uses: 5 };
  const detachedResult = LeechCraft.consumeHealerKitUse([], detached);
  assert.equal(detachedResult.ok, false);
  assert.equal(detached.uses, 5);

  const malformedKit = { name: "Healer's Kit", qty: "2", uses: "not-a-number" };
  const malformedInventory = [malformedKit];
  assert.equal(LeechCraft.findHealerKit(malformedInventory), malformedKit);
  const malformedResult = LeechCraft.consumeHealerKitUse(malformedInventory, malformedKit);
  assert.equal(malformedResult.ok, true);
  assert.equal(malformedResult.left, 9);
  assert.equal(Number(malformedKit.qty), 2);
  assert.equal(malformedKit.uses, 9);
});

test("commitAction rejects invalid actions without spending resources", () => {
  const sheet = hero({ resourceUses: {}, inventory: [] });
  const noSlot = LeechCraft.commitAction({
    sheet,
    allowed: true,
    craftSlotAvailable: false,
    useKit: false,
    healing: 5,
    effectiveMax: 20
  });
  const noKit = LeechCraft.commitAction({
    sheet,
    allowed: true,
    craftSlotAvailable: true,
    useKit: true,
    healing: 5,
    effectiveMax: 20
  });
  const notAllowed = LeechCraft.commitAction({
    sheet,
    allowed: false,
    craftSlotAvailable: true,
    useKit: false,
    healing: 5,
    effectiveMax: 20
  });

  assert.equal(noSlot.ok, false);
  assert.equal(noSlot.reason, "no-craft-slot");
  assert.equal(noKit.ok, false);
  assert.equal(noKit.reason, "no-healer-kit");
  assert.equal(notAllowed.ok, false);
  assert.equal(notAllowed.reason, "not-allowed");
  assert.equal(sheet.currentHp, 5);
  assert.deepEqual(sheet.resourceUses, {});
});
