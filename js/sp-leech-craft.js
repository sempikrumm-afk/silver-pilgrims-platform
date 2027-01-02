// Leech-Craft checks, Healer's Kit use, and self-healing. No DOM or storage access.
(function () {
  "use strict";

  function withWiseLeechcraft(baseBonus, hasWiseLeechcraft, wisModifier) {
    var bonus = Number(baseBonus) || 0;
    if (hasWiseLeechcraft) bonus += Math.max(1, Number(wisModifier) || 0);
    return bonus;
  }

  function inventoryList(inventory) {
    return Array.isArray(inventory) ? inventory : [];
  }

  function kitUses(kit) {
    if (!kit || kit.uses == null) return 10;
    var uses = Number(kit.uses);
    return Number.isFinite(uses) ? uses : 10;
  }

  function kitQuantity(kit) {
    var qty = Number(kit && kit.qty != null ? kit.qty : 1);
    return Number.isFinite(qty) && qty > 0 ? qty : 1;
  }

  function findHealerKit(inventory) {
    return inventoryList(inventory).find(function (item) {
      return Boolean(item) && /healer.s kit/i.test(item.name || "") && canConsumeHealerKit(item);
    }) || null;
  }

  function canConsumeHealerKit(kit) {
    if (!kit) return false;
    return kitUses(kit) > 0 || kitQuantity(kit) > 1;
  }

  function consumeHealerKitUse(inventory, kit) {
    if (!kit) return { ok: false, left: 0, removed: false };
    var list = inventoryList(inventory);
    var index = list.indexOf(kit);
    if (index < 0) return { ok: false, left: 0, removed: false };
    var uses = kitUses(kit);
    var qty = kitQuantity(kit);
    if (uses <= 0) {
      if (qty > 1) {
        kit.qty = qty - 1;
        uses = 10;
      } else {
        return { ok: false, left: 0, removed: false };
      }
    }
    uses -= 1;
    if (uses <= 0) {
      if (qty > 1) {
        kit.qty = qty - 1;
        kit.uses = 10;
        return { ok: true, left: 10, removed: false };
      }
      list.splice(index, 1);
      kit.uses = 0;
      return { ok: true, left: 0, removed: true };
    }
    kit.uses = uses;
    return { ok: true, left: uses, removed: false };
  }

  function canUseAction(options) {
    var opts = options || {};
    if (!opts.allowed || opts.confirmed !== true) return false;
    if (!opts.craftSlotAvailable) return false;
    if (opts.useKit && !opts.kitAvailable) return false;
    return true;
  }

  function canUseReliableTalent(calling, level, proficient) {
    var slug = String(calling || "").trim().toLowerCase().replace(/\s+/g, "-");
    return Boolean(proficient) && slug === "treasure-hunter" && Number(level || 1) >= 10;
  }

  function resolveCheck(options) {
    var opts = options || {};
    var useKit = Boolean(opts.useKit);
    var magicalSuccess = Boolean(opts.magicalSuccess);
    var medicineModifier = Number(opts.medicineModifier) || 0;
    var rolledD20 = useKit ? 10 : Number(opts.d20);
    var failedByMiserable = !useKit && Boolean(opts.miserable) && rolledD20 <= 2;
    var reliableTalent = !useKit && !magicalSuccess && Boolean(opts.reliableTalent) && rolledD20 < 10;
    var d20 = magicalSuccess ? 20 : reliableTalent ? 10 : rolledD20;
    var total = d20 + medicineModifier;
    var success = !failedByMiserable && (magicalSuccess || total >= 10);
    return {
      useKit: useKit,
      magicalSuccess: magicalSuccess,
      rolledD20: rolledD20,
      d20: d20,
      total: total,
      success: success,
      failedByMiserable: failedByMiserable,
      reliableTalent: reliableTalent,
      healing: success ? Math.max(1, total - 10) : 0
    };
  }

  function applyHealing(sheet, amount, effectiveMax) {
    if (!sheet) return 0;
    var max = Math.max(0, Number(effectiveMax) || 0);
    var before = Number(sheet.currentHp || 0);
    var healing = Math.max(0, Number(amount) || 0);
    if (healing <= 0) return 0;
    var next = Math.max(0, Math.min(max, before + healing));
    sheet.currentHp = next;
    return Math.max(0, next - before);
  }

  function commitAction(options) {
    var opts = options || {};
    var sheet = opts.sheet;
    if (!sheet) return { ok: false, reason: "invalid-sheet" };
    if (!opts.allowed) return { ok: false, reason: "not-allowed" };
    if (!opts.craftSlotAvailable) return { ok: false, reason: "no-craft-slot" };
    var useKit = Boolean(opts.useKit);
    var kit = useKit ? findHealerKit(sheet.inventory) : null;
    if (useKit && !kit) return { ok: false, reason: "no-healer-kit" };
    sheet.resourceUses = sheet.resourceUses && typeof sheet.resourceUses === "object" ? sheet.resourceUses : {};
    var previousSlots = Number(sheet.resourceUses.craftSlots || 0);
    sheet.resourceUses.craftSlots = previousSlots + 1;
    var consumed = null;
    if (useKit) {
      consumed = consumeHealerKitUse(sheet.inventory, kit);
      if (!consumed.ok) {
        sheet.resourceUses.craftSlots = previousSlots;
        return { ok: false, reason: "no-healer-kit-use" };
      }
    }
    var applied = applyHealing(sheet, Number(opts.healing || 0), Number(opts.effectiveMax));
    return { ok: true, applied: applied, kit: consumed, craftSlotsSpent: 1 };
  }

  window.SPLeechCraft = {
    withWiseLeechcraft: withWiseLeechcraft,
    findHealerKit: findHealerKit,
    canConsumeHealerKit: canConsumeHealerKit,
    consumeHealerKitUse: consumeHealerKitUse,
    canUseAction: canUseAction,
    canUseReliableTalent: canUseReliableTalent,
    resolveCheck: resolveCheck,
    applyHealing: applyHealing,
    commitAction: commitAction
  };
})();
