import { describe, expect, it } from "vitest";
import type { CharacterRow } from "../../lib/types";
import {
  createCampaignSPStore,
  createStarterCharacterObject,
  dbRowToLegacyCharacter,
  legacyCharacterToCreateArgs,
  legacyCharacterToSavePatch,
  mapRoleToLegacy,
} from "./supabase-sp-store";

function makeSampleRow(overrides?: Partial<CharacterRow>): CharacterRow {
  return {
    id: "550e8400-e29b-41d4-a716-446655440001",
    campaign_id: "550e8400-e29b-41d4-a716-446655440000",
    owner_user_id: "550e8400-e29b-41d4-a716-446655440099",
    name: "Bilbo Baggins",
    heroic_culture_label: "Hobbits of the Shire",
    subculture_label: "Fallohide",
    calling_label: "Treasure Hunter",
    background_label: "Tookish Blood",
    distinctive_features: ["Curious", "Fair-spoken"],
    standard_of_living: "Prosperous",
    theme: "ranger-dark",
    portrait_asset_id: "550e8400-e29b-41d4-a716-446655440055",
    bio_public: "A respectable hobbit with a taste for maps.",
    level: 3,
    wisdom_score: 14,
    inspiration: 1,
    exhaustion_level: 1,
    shadow_temporary: 2,
    shadow_scars: 1,
    total_shadow: 3,
    shadow_path: "Dragon-sickness",
    shadow_flaws: ["Wary of sharing treasure"],
    fellowship_points: 2,
    copper_coins: 8,
    silver_pennies: 20,
    gold_pieces: 1,
    hp_max: 21,
    hp_current: 17,
    hp_temporary: 3,
    status: "active",
    is_company_member: true,
    created_at: "2027-01-01T00:00:00Z",
    updated_at: "2027-01-02T00:00:00Z",
    pending_changes: {
      at: "2027-01-02T01:00:00Z",
      kind: "Change of choices",
      lines: ["Level: 4"],
      patch: { top: { level: 4 } },
    },
    sheet_data: {
      speed: 25,
      proficiencyBonus: 2,
      ac: 15,
      maxHp: 21,
      currentHp: 17,
      tempHp: 3,
      inspiration: true,
      exhaustion: 1,
      shadow: 2,
      shadowScars: 1,
      shadowFlaws: ["Wary of sharing treasure"],
      shadowPath: "Dragon-sickness",
      coins: { g: 1, s: 20, c: 8 },
      abilities: { str: 9, dex: 17, con: 12, int: 14, wis: 14, cha: 15 },
      savingThrows: { str: false, dex: true, con: false, int: true, wis: false, cha: false },
      skills: {
        stealth: true,
        riddle: true,
        perception: true,
        oldLore: true,
        athletics: false,
      },
      expertise: ["stealth", "riddle"],
      inventory: [
        { id: "itm-1", name: "Short Sword", category: "Weapon", qty: 1, load: 2, equipped: true },
        { id: "itm-2", name: "Healer's Kit", category: "Gear", qty: 1, load: 3, uses: 7 },
      ],
      leechCraft: { lastCheck: 14, usesRemaining: 7, wiseLeechcraft: true },
      dutyBonuses: { guide: 2, scout: 4, lookout: 4, hunter: 2 },
      mount: { name: "Bill", conMod: 1, daysMounted: 3 },
      pendingChanges: { source: "legacy-field", count: 1 },
      notes: "Found a ring in the dark.",
      portraitUrl: "https://example.invalid/portraits/bilbo.webp",
      draftSnapshot: { cultureId: "hobbits", subcultureId: "fallohide" },
    },
    ...overrides,
  };
}

describe("mapRoleToLegacy", () => {
  it("maps owner and loremaster to lorekeeper", () => {
    expect(mapRoleToLegacy("owner")).toBe("lorekeeper");
    expect(mapRoleToLegacy("loremaster")).toBe("lorekeeper");
  });

  it("maps player and viewer to player", () => {
    expect(mapRoleToLegacy("player")).toBe("player");
    expect(mapRoleToLegacy("viewer")).toBe("player");
  });
});

describe("createStarterCharacterObject", () => {
  it("returns default LOTR 5E starter fields matching js/sp-backend.js", () => {
    const starter = createStarterCharacterObject();
    expect(starter.name).toBe("New Silver Pilgrim");
    expect(starter.culture).toBe("Hobbits of the Shire");
    expect(starter.subculture).toBe("Fallohide");
    expect(starter.calling).toBe("Treasure Hunter");
    expect(starter.background).toBe("Tookish Blood");
    expect(starter.level).toBe(1);
    expect(starter.standard_of_living).toBe("Common");
    expect(starter.theme).toBe("ranger-dark");
    expect(starter.is_active_company).toBe(false);
    expect(starter.sheet.abilities).toEqual({
      str: 12,
      dex: 16,
      con: 12,
      int: 14,
      wis: 14,
      cha: 16,
    });
    expect(starter.sheet.coins).toEqual({ g: 0, s: 15, c: 0 });
    expect(starter.sheet.expertise).toEqual(["sleightOfHand", "stealth"]);
    expect(starter.sheet.dutyBonuses).toEqual({ guide: 2, scout: 2, lookout: 4, hunter: 2 });
    expect(starter.sheet.mount).toEqual({ name: "", conMod: 0, daysMounted: 0 });
    expect(starter.sheet.inventory).toHaveLength(5);
  });

  it("applies overrides without mutating shared defaults", () => {
    const a = createStarterCharacterObject({
      name: "Strider",
      culture: "Rangers of the North",
      is_active_company: true,
    });
    a.sheet.abilities.str = 18;
    const b = createStarterCharacterObject();
    expect(a.name).toBe("Strider");
    expect(a.is_active_company).toBe(true);
    expect(b.sheet.abilities.str).toBe(12);
  });
});

describe("dbRowToLegacyCharacter", () => {
  it("maps top-level columns and preserves every nested sheet field", () => {
    const row = makeSampleRow();
    const legacy = dbRowToLegacyCharacter(row);

    expect(legacy.id).toBe(row.id);
    expect(legacy.owner_id).toBe(row.owner_user_id);
    expect(legacy.campaign_id).toBe(row.campaign_id);
    expect(legacy.culture).toBe("Hobbits of the Shire");
    expect(legacy.subculture).toBe("Fallohide");
    expect(legacy.calling).toBe("Treasure Hunter");
    expect(legacy.background).toBe("Tookish Blood");
    expect(legacy.standard_of_living).toBe("Prosperous");
    expect(legacy.theme).toBe("ranger-dark");
    expect(legacy.level).toBe(3);
    expect(legacy.is_active_company).toBe(true);
    expect(legacy.portrait_url).toBe("https://example.invalid/portraits/bilbo.webp");

    expect(legacy.sheet.abilities).toEqual({ str: 9, dex: 17, con: 12, int: 14, wis: 14, cha: 15 });
    expect(legacy.sheet.skills.stealth).toBe(true);
    expect(legacy.sheet.skills.riddle).toBe(true);
    expect(legacy.sheet.expertise).toEqual(["stealth", "riddle"]);
    expect(legacy.sheet.savingThrows.dex).toBe(true);
    expect(legacy.sheet.inventory).toHaveLength(2);
    expect(legacy.sheet.leechCraft).toEqual({ lastCheck: 14, usesRemaining: 7, wiseLeechcraft: true });
    expect(legacy.sheet.shadowFlaws).toEqual(["Wary of sharing treasure"]);
    expect(legacy.sheet.dutyBonuses).toEqual({ guide: 2, scout: 4, lookout: 4, hunter: 2 });
    expect(legacy.sheet.mount).toEqual({ name: "Bill", conMod: 1, daysMounted: 3 });
    expect(legacy.sheet.coins).toEqual({ g: 1, s: 20, c: 8 });
    expect(legacy.sheet.pendingChange).toEqual(row.pending_changes);
    expect(legacy.sheet.pendingChanges).toEqual({ source: "legacy-field", count: 1 });
    expect(legacy.sheet.notes).toBe("Found a ring in the dark.");
    expect(legacy.sheet.draftSnapshot).toEqual({ cultureId: "hobbits", subcultureId: "fallohide" });
  });

  it("clears pendingChange when DB pending_changes is null", () => {
    const row = makeSampleRow({
      pending_changes: null,
      sheet_data: {
        pendingChange: { kind: "Stale request" },
        pendingChanges: { source: "stale" },
      },
    });
    const legacy = dbRowToLegacyCharacter(row);
    expect(legacy.sheet.pendingChange).toBeUndefined();
    expect(legacy.sheet.pendingChanges).toBeNull();
  });
});

describe("legacyCharacterToCreateArgs", () => {
  it("builds exact create_full_character RPC arguments without XP", () => {
    const char = createStarterCharacterObject({
      name: "Samwise",
      culture: "Hobbits of the Shire",
      subculture: "Harfoot",
      calling: "Warden",
      background: "Gardener",
      portrait_url: "https://example.invalid/sam.webp",
      portrait_asset_id: "not-a-uuid",
      is_active_company: true,
    });
    char.sheet.bonds = "Loyal, Steadfast";
    char.sheet.leechCraft = { prepared: true };

    const args = legacyCharacterToCreateArgs(char, "550e8400-e29b-41d4-a716-446655440000");

    expect(args.p_campaign_id).toBe("550e8400-e29b-41d4-a716-446655440000");
    expect(args.p_name).toBe("Samwise");
    expect(args.p_heroic_culture_label).toBe("Hobbits of the Shire");
    expect(args.p_subculture_label).toBe("Harfoot");
    expect(args.p_calling_label).toBe("Warden");
    expect(args.p_background_label).toBe("Gardener");
    expect(args.p_distinctive_features).toEqual(["Loyal", "Steadfast"]);
    expect(args.p_portrait_asset_id).toBeNull();
    expect(args.p_is_company_member).toBe(true);
    expect(args.p_sheet_data.portraitUrl).toBe("https://example.invalid/sam.webp");
    expect(args.p_sheet_data.leechCraft).toEqual({ prepared: true });
    expect("experience_points" in args).toBe(false);
    expect("p_experience_points" in args).toBe(false);
  });
});

describe("legacyCharacterToSavePatch", () => {
  it("excludes protected fields for players and preserves nested sheet data", () => {
    const legacy = dbRowToLegacyCharacter(makeSampleRow());
    legacy.sheet.currentHp = 12;
    legacy.sheet.notes = "Updated camp notes";

    const patch = legacyCharacterToSavePatch(legacy, { isLoremaster: false });

    expect(patch.hp_current).toBe(12);
    expect(patch.pending_changes).toEqual(legacy.sheet.pendingChange);
    expect((patch.sheet_data as Record<string, unknown>).leechCraft).toEqual({
      lastCheck: 14,
      usesRemaining: 7,
      wiseLeechcraft: true,
    });
    expect((patch.sheet_data as Record<string, unknown>).pendingChanges).toEqual({
      source: "legacy-field",
      count: 1,
    });

    for (const forbidden of [
      "level",
      "status",
      "is_company_member",
      "owner_user_id",
      "campaign_id",
      "experience_points",
      "heroic_culture_label",
      "subculture_label",
      "calling_label",
      "background_label",
      "standard_of_living",
      "wisdom_score",
    ]) {
      expect(forbidden in patch).toBe(false);
    }
  });

  it("includes Loremaster-only progression fields and clears pending_changes when removed", () => {
    const legacy = dbRowToLegacyCharacter(makeSampleRow());
    legacy.level = 4;
    legacy.is_active_company = false;
    legacy.sheet.abilities.wis = 16;
    delete legacy.sheet.pendingChange;
    delete legacy.sheet.pendingChanges;

    const patch = legacyCharacterToSavePatch(legacy, { isLoremaster: true });

    expect(patch.level).toBe(4);
    expect(patch.is_company_member).toBe(false);
    expect(patch.wisdom_score).toBe(16);
    expect(patch.heroic_culture_label).toBe("Hobbits of the Shire");
    expect(patch.calling_label).toBe("Treasure Hunter");
    expect(patch.pending_changes).toBeNull();
    expect("owner_user_id" in patch).toBe(false);
    expect("campaign_id" in patch).toBe(false);
    expect("experience_points" in patch).toBe(false);
  });
});

describe("createCampaignSPStore", () => {
  it("exposes all 7 SPStore methods and maps session roles", async () => {
    const lmStore = createCampaignSPStore({
      campaignId: "550e8400-e29b-41d4-a716-446655440000",
      userId: "user-1",
      userEmail: "lm@test.local",
      displayName: "Gandalf",
      role: "loremaster",
    });
    const viewerStore = createCampaignSPStore({
      campaignId: "550e8400-e29b-41d4-a716-446655440000",
      userId: "user-2",
      userEmail: "viewer@test.local",
      displayName: "Observer",
      role: "viewer",
    });

    for (const method of [
      "getSession",
      "listCharacters",
      "createStarterCharacter",
      "saveCharacter",
      "postTableEvent",
      "getCampaignState",
      "updateFellowshipPool",
    ] as const) {
      expect(typeof lmStore[method]).toBe("function");
    }

    expect(await lmStore.getSession()).toEqual({
      mode: "cloud",
      userId: "user-1",
      email: "lm@test.local",
      displayName: "Gandalf",
      role: "lorekeeper",
      campaignId: "550e8400-e29b-41d4-a716-446655440000",
      campaignRole: "loremaster",
    });
    expect((await viewerStore.getSession()).role).toBe("player");
  });
});
