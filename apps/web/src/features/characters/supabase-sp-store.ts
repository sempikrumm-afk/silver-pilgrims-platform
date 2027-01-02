import type { CampaignRole } from "@silver-pilgrims/domain";
import { supabase } from "../../lib/supabase";
import type { CampaignEventRow, CharacterRow } from "../../lib/types";

export type LegacyRole = "lorekeeper" | "player";

export interface LegacySPSession {
  mode: "cloud";
  userId: string;
  email: string;
  displayName: string;
  role: LegacyRole;
  campaignId: string;
  campaignRole: CampaignRole;
}

export interface LegacyAbilityScores {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export interface LegacyCoins {
  g: number;
  s: number;
  c: number;
}

export interface LegacyMount {
  name: string;
  conMod: number;
  daysMounted: number;
  [key: string]: unknown;
}

export interface LegacyDutyBonuses {
  guide: number;
  scout: number;
  lookout: number;
  hunter: number;
  [key: string]: unknown;
}

export interface LegacyInventoryItem {
  id: string;
  name: string;
  category: string;
  qty?: number;
  load?: number;
  equipped?: boolean;
  [key: string]: unknown;
}

export interface LegacyCharacterSheet {
  speed: number;
  proficiencyBonus: number;
  ac: number;
  maxHp: number;
  currentHp: number;
  tempHp: number;
  inspiration: boolean;
  exhaustion: number;
  shadow: number;
  shadowScars: number;
  shadowFlaws: unknown[];
  shadowPath: string;
  coins: LegacyCoins;
  abilities: LegacyAbilityScores;
  savingThrows: Record<string, boolean>;
  shadowAdvantages: string[];
  skills: Record<string, boolean>;
  expertise: string[];
  dutyBonuses: LegacyDutyBonuses;
  mount: LegacyMount;
  inventory: LegacyInventoryItem[];
  notes: string;
  leechCraft?: Record<string, unknown>;
  pendingChange?: Record<string, unknown>;
  pendingChanges?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface LegacyCharacter {
  id: string;
  owner_id?: string;
  campaign_id?: string;
  name: string;
  culture: string;
  subculture: string;
  calling: string;
  background: string;
  level: number;
  standard_of_living: string;
  theme: string;
  portrait_url: string;
  portrait_asset_id?: string | null;
  bio_public?: string;
  distinctive_features?: string[];
  status?: string;
  is_active_company: boolean;
  created_at?: string;
  updated_at?: string;
  sheet: LegacyCharacterSheet;
}

export interface CreateFullCharacterArgs {
  p_campaign_id: string;
  p_name: string;
  p_heroic_culture_label: string;
  p_subculture_label: string;
  p_calling_label: string;
  p_background_label: string;
  p_distinctive_features: string[];
  p_standard_of_living: string;
  p_theme: string;
  p_bio_public: string;
  p_portrait_asset_id: string | null;
  p_sheet_data: Record<string, unknown>;
  p_is_company_member: boolean;
}

export interface LegacyCampaignState {
  id: string;
  campaign_name?: string;
  fellowshipPool: number;
  public_table_state?: Record<string, unknown>;
  updated_at: string;
}

export interface CampaignSPStoreOptions {
  campaignId: string;
  userId: string;
  userEmail: string;
  displayName: string;
  role: CampaignRole;
}

export interface LegacySPStore {
  getSession: () => Promise<LegacySPSession>;
  listCharacters: () => Promise<LegacyCharacter[]>;
  createStarterCharacter: (overrides?: Partial<LegacyCharacter>) => LegacyCharacter;
  saveCharacter: (character: LegacyCharacter) => Promise<LegacyCharacter>;
  postTableEvent: (eventType: string, payload?: Record<string, unknown>) => Promise<CampaignEventRow>;
  getCampaignState: () => Promise<LegacyCampaignState>;
  updateFellowshipPool: (delta: number, reason?: string) => Promise<LegacyCampaignState>;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

function deepClone<T>(value: T): T {
  return value === undefined ? value : JSON.parse(JSON.stringify(value));
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toFiniteInt(value: unknown, fallback: number): number {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num) : fallback;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function parseDistinctiveFeatures(character: LegacyCharacter): string[] {
  if (Array.isArray(character.distinctive_features)) {
    return character.distinctive_features.map((item) => String(item).trim()).filter(Boolean);
  }
  const bonds = character.sheet?.bonds;
  if (typeof bonds === "string" && bonds.trim()) {
    return bonds
      .split(/[,;]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function buildStarterSheet(): LegacyCharacterSheet {
  return {
    speed: 25,
    proficiencyBonus: 2,
    ac: 14,
    maxHp: 9,
    currentHp: 9,
    tempHp: 0,
    inspiration: false,
    exhaustion: 0,
    shadow: 0,
    shadowScars: 0,
    shadowFlaws: [],
    shadowPath: "Dragon-sickness",
    coins: { g: 0, s: 15, c: 0 },
    abilities: { str: 12, dex: 16, con: 12, int: 14, wis: 14, cha: 16 },
    savingThrows: { str: false, dex: true, con: false, int: true, wis: false, cha: false },
    shadowAdvantages: ["int", "wis", "cha"],
    skills: {
      acrobatics: false,
      animalHandling: false,
      athletics: false,
      deception: true,
      explore: false,
      hunting: false,
      insight: true,
      intimidation: false,
      investigation: true,
      medicine: false,
      nature: false,
      oldLore: true,
      perception: true,
      performance: false,
      persuasion: false,
      riddle: true,
      sleightOfHand: true,
      stealth: true,
      travel: false,
    },
    expertise: ["sleightOfHand", "stealth"],
    dutyBonuses: { guide: 2, scout: 2, lookout: 4, hunter: 2 },
    mount: { name: "", conMod: 0, daysMounted: 0 },
    inventory: [
      {
        id: "itm-1",
        name: "Bow",
        category: "Weapon",
        cost: "25 s",
        equipped: true,
        qty: 1,
        load: 2,
        damage: "1d6",
        ability: "dex",
        range: "80/320",
        properties: "Simple, Ammunition, Two-Handed",
      },
      {
        id: "itm-2",
        name: "Short Sword",
        category: "Weapon",
        cost: "10 s",
        equipped: true,
        qty: 1,
        load: 2,
        damage: "1d6",
        ability: "dex",
        range: "5 ft.",
        properties: "Martial, Finesse, Light",
      },
      {
        id: "itm-3",
        name: "Dagger",
        category: "Weapon",
        cost: "2 s",
        equipped: true,
        qty: 1,
        load: 1,
        damage: "1d4",
        ability: "dex",
        range: "20/60",
        properties: "Simple, Finesse, Light, Thrown",
      },
      {
        id: "itm-4",
        name: "Leather corslet",
        category: "Armor",
        cost: "45 s",
        equipped: true,
        qty: 1,
        load: 10,
        acBase: 12,
        maxDex: 3,
        properties: "Light Armour",
      },
      {
        id: "itm-5",
        name: "Travelling Gear & Rations",
        category: "Gear",
        equipped: false,
        qty: 7,
        load: 4,
      },
    ],
    notes: "",
  };
}

function makeTempId(): string {
  if (typeof globalThis.crypto !== "undefined" && typeof globalThis.crypto.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `char-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Maps Supabase campaign_members.role to the legacy SPStore role expected by
 * sp-create.js and sp-sheet.js approval workflows.
 */
export function mapRoleToLegacy(role: CampaignRole): LegacyRole {
  return role === "owner" || role === "loremaster" ? "lorekeeper" : "player";
}

/**
 * Builds the default starter character matching js/sp-backend.js createStarterCharacter().
 */
export function createStarterCharacterObject(overrides?: Partial<LegacyCharacter>): LegacyCharacter {
  const starterSheet = buildStarterSheet();
  const base: LegacyCharacter = {
    id: makeTempId(),
    name: "New Silver Pilgrim",
    culture: "Hobbits of the Shire",
    subculture: "Fallohide",
    calling: "Treasure Hunter",
    background: "Tookish Blood",
    level: 1,
    standard_of_living: "Common",
    theme: "ranger-dark",
    portrait_url: "",
    is_active_company: false,
    sheet: starterSheet,
  };
  if (!overrides) return base;
  const mergedSheet = overrides.sheet
    ? (deepClone({ ...starterSheet, ...overrides.sheet }) as LegacyCharacterSheet)
    : starterSheet;
  return {
    ...base,
    ...overrides,
    id: overrides.id ?? base.id,
    sheet: mergedSheet,
  };
}

/**
 * Maps a public.characters database row into the exact legacy object shape used by
 * js/sp-create.js and js/sp-sheet.js, preserving every nested sheet_data field.
 */
export function dbRowToLegacyCharacter(row: CharacterRow): LegacyCharacter {
  const defaults = buildStarterSheet();
  const rawSheet = deepClone(asRecord(row.sheet_data));
  const rawAbilities = asRecord(rawSheet.abilities);
  const rawCoins = asRecord(rawSheet.coins);
  const rawSavingThrows = asRecord(rawSheet.savingThrows);
  const rawSkills = asRecord(rawSheet.skills);
  const rawDutyBonuses = asRecord(rawSheet.dutyBonuses);
  const rawMount = asRecord(rawSheet.mount);

  const abilities: LegacyAbilityScores = {
    str: toFiniteInt(rawAbilities.str, defaults.abilities.str),
    dex: toFiniteInt(rawAbilities.dex, defaults.abilities.dex),
    con: toFiniteInt(rawAbilities.con, defaults.abilities.con),
    int: toFiniteInt(rawAbilities.int, defaults.abilities.int),
    wis:
      typeof row.wisdom_score === "number" && Number.isFinite(row.wisdom_score)
        ? row.wisdom_score
        : toFiniteInt(rawAbilities.wis, defaults.abilities.wis),
    cha: toFiniteInt(rawAbilities.cha, defaults.abilities.cha),
  };

  const coins: LegacyCoins = {
    g:
      typeof row.gold_pieces === "number" && Number.isFinite(row.gold_pieces)
        ? Math.max(0, row.gold_pieces)
        : Math.max(0, toFiniteInt(rawCoins.g, defaults.coins.g)),
    s:
      typeof row.silver_pennies === "number" && Number.isFinite(row.silver_pennies)
        ? Math.max(0, row.silver_pennies)
        : Math.max(0, toFiniteInt(rawCoins.s, defaults.coins.s)),
    c:
      typeof row.copper_coins === "number" && Number.isFinite(row.copper_coins)
        ? Math.max(0, row.copper_coins)
        : Math.max(0, toFiniteInt(rawCoins.c, defaults.coins.c)),
  };

  const rowHasFlaws = Array.isArray(row.shadow_flaws);
  const rawFlaws = Array.isArray(rawSheet.shadowFlaws) ? rawSheet.shadowFlaws : [];
  const shadowFlaws =
    rowHasFlaws && (row.shadow_flaws as unknown[]).length > 0
      ? deepClone(row.shadow_flaws as unknown[])
      : deepClone(rawFlaws);

  const maxHp =
    typeof row.hp_max === "number" && Number.isFinite(row.hp_max)
      ? Math.max(1, row.hp_max)
      : Math.max(1, toFiniteInt(rawSheet.maxHp, defaults.maxHp));
  const currentHp =
    typeof row.hp_current === "number" && Number.isFinite(row.hp_current)
      ? Math.max(0, row.hp_current)
      : Math.max(0, toFiniteInt(rawSheet.currentHp, maxHp));
  const tempHp =
    typeof row.hp_temporary === "number" && Number.isFinite(row.hp_temporary)
      ? Math.max(0, row.hp_temporary)
      : Math.max(0, toFiniteInt(rawSheet.tempHp, defaults.tempHp));
  const exhaustion = clamp(
    typeof row.exhaustion_level === "number" && Number.isFinite(row.exhaustion_level)
      ? row.exhaustion_level
      : toFiniteInt(rawSheet.exhaustion, defaults.exhaustion),
    0,
    6,
  );
  const shadow = Math.max(
    0,
    typeof row.shadow_temporary === "number" && Number.isFinite(row.shadow_temporary)
      ? row.shadow_temporary
      : toFiniteInt(rawSheet.shadow, defaults.shadow),
  );
  const shadowScars = Math.max(
    0,
    typeof row.shadow_scars === "number" && Number.isFinite(row.shadow_scars)
      ? row.shadow_scars
      : toFiniteInt(rawSheet.shadowScars, defaults.shadowScars),
  );
  const shadowPath =
    typeof row.shadow_path === "string" && row.shadow_path.length > 0
      ? row.shadow_path
      : typeof rawSheet.shadowPath === "string"
        ? rawSheet.shadowPath
        : "";

  const inspiration =
    typeof rawSheet.inspiration === "boolean"
      ? rawSheet.inspiration
      : Boolean(row.inspiration > 0);

  const sheet: LegacyCharacterSheet = {
    ...defaults,
    ...rawSheet,
    abilities,
    coins,
    savingThrows: { ...defaults.savingThrows, ...(rawSavingThrows as Record<string, boolean>) },
    skills: { ...defaults.skills, ...(rawSkills as Record<string, boolean>) },
    expertise: Array.isArray(rawSheet.expertise)
      ? deepClone(rawSheet.expertise as string[])
      : defaults.expertise,
    shadowAdvantages: Array.isArray(rawSheet.shadowAdvantages)
      ? deepClone(rawSheet.shadowAdvantages as string[])
      : defaults.shadowAdvantages,
    dutyBonuses: { ...defaults.dutyBonuses, ...rawDutyBonuses } as LegacyDutyBonuses,
    mount: { ...defaults.mount, ...rawMount } as LegacyMount,
    inventory: Array.isArray(rawSheet.inventory)
      ? deepClone(rawSheet.inventory as LegacyInventoryItem[])
      : defaults.inventory,
    notes: typeof rawSheet.notes === "string" ? rawSheet.notes : "",
    maxHp,
    currentHp,
    tempHp,
    exhaustion,
    shadow,
    shadowScars,
    shadowFlaws,
    shadowPath,
    inspiration,
  };

  if (row.pending_changes && typeof row.pending_changes === "object") {
    sheet.pendingChange = deepClone(row.pending_changes);
    if (!("pendingChanges" in rawSheet)) {
      sheet.pendingChanges = deepClone(row.pending_changes);
    }
  } else if (row.pending_changes === null) {
    delete sheet.pendingChange;
    if ("pendingChanges" in rawSheet) {
      sheet.pendingChanges = null;
    }
  }

  const portraitUrl =
    typeof rawSheet.portraitUrl === "string"
      ? rawSheet.portraitUrl
      : typeof rawSheet.portrait_url === "string"
        ? rawSheet.portrait_url
        : "";

  return {
    id: row.id,
    owner_id: row.owner_user_id,
    campaign_id: row.campaign_id,
    name: row.name,
    culture: row.heroic_culture_label,
    subculture: row.subculture_label ?? "",
    calling: row.calling_label,
    background: row.background_label ?? "",
    level: clamp(toFiniteInt(row.level, 1), 1, 10),
    standard_of_living: row.standard_of_living || "Common",
    theme: row.theme || "ranger-dark",
    portrait_url: portraitUrl,
    portrait_asset_id: row.portrait_asset_id,
    bio_public: row.bio_public ?? "",
    distinctive_features: Array.isArray(row.distinctive_features)
      ? [...row.distinctive_features]
      : [],
    status: row.status,
    is_active_company: Boolean(row.is_company_member),
    created_at: row.created_at,
    updated_at: row.updated_at,
    sheet,
  };
}

function serializeSheetData(character: LegacyCharacter): Record<string, unknown> {
  const sheetData = deepClone(asRecord(character.sheet));
  if (character.portrait_url) {
    sheetData.portraitUrl = character.portrait_url;
  }
  return sheetData;
}

/**
 * Maps a legacy character object into arguments for the create_full_character RPC.
 */
export function legacyCharacterToCreateArgs(
  character: LegacyCharacter,
  campaignId: string,
): CreateFullCharacterArgs {
  const sheetData = serializeSheetData(character);
  return {
    p_campaign_id: campaignId,
    p_name: String(character.name || "Unnamed Hero").trim().slice(0, 80),
    p_heroic_culture_label: String(character.culture || "Hobbits of the Shire").trim().slice(0, 80),
    p_subculture_label: String(character.subculture || "").trim(),
    p_calling_label: String(character.calling || "Treasure Hunter").trim().slice(0, 80),
    p_background_label: String(character.background || "").trim(),
    p_distinctive_features: parseDistinctiveFeatures(character),
    p_standard_of_living: String(character.standard_of_living || "Common").trim() || "Common",
    p_theme: String(character.theme || "ranger-dark").trim() || "ranger-dark",
    p_bio_public: typeof character.bio_public === "string" ? character.bio_public : "",
    p_portrait_asset_id: isUuid(character.portrait_asset_id) ? character.portrait_asset_id : null,
    p_sheet_data: sheetData,
    p_is_company_member: Boolean(character.is_active_company),
  };
}

/**
 * Maps a legacy character object into a patch for save_character_sheet(p_character_id, p_patch).
 * Only Loremasters include protected progression/origin/roster/wisdom fields.
 */
export function legacyCharacterToSavePatch(
  character: LegacyCharacter,
  options?: { isLoremaster?: boolean },
): Record<string, unknown> {
  const isLoremaster = Boolean(options?.isLoremaster);
  const sheet = asRecord(character.sheet);
  const coins = asRecord(sheet.coins);
  const abilities = asRecord(sheet.abilities);
  const sheetData = serializeSheetData(character);

  const rawPending =
    sheet.pendingChange !== undefined
      ? sheet.pendingChange
      : sheet.pendingChanges !== undefined
        ? sheet.pendingChanges
        : null;
  const pendingChanges =
    rawPending && typeof rawPending === "object" && !Array.isArray(rawPending)
      ? deepClone(rawPending as Record<string, unknown>)
      : null;

  const patch: Record<string, unknown> = {
    name: String(character.name || "Unnamed Hero").trim().slice(0, 80),
    distinctive_features: parseDistinctiveFeatures(character),
    bio_public: typeof character.bio_public === "string" ? character.bio_public : "",
    theme: String(character.theme || "ranger-dark").trim() || "ranger-dark",
    sheet_data: sheetData,
    pending_changes: pendingChanges,
    hp_max: sheet.maxHp != null ? Math.max(1, toFiniteInt(sheet.maxHp, 1)) : null,
    hp_current: sheet.currentHp != null ? Math.max(0, toFiniteInt(sheet.currentHp, 0)) : null,
    hp_temporary: Math.max(0, toFiniteInt(sheet.tempHp, 0)),
    exhaustion_level: clamp(toFiniteInt(sheet.exhaustion, 0), 0, 6),
    shadow_temporary: Math.max(0, toFiniteInt(sheet.shadow, 0)),
    shadow_scars: Math.max(0, toFiniteInt(sheet.shadowScars, 0)),
    shadow_path: typeof sheet.shadowPath === "string" ? sheet.shadowPath : "",
    shadow_flaws: Array.isArray(sheet.shadowFlaws) ? deepClone(sheet.shadowFlaws) : [],
    copper_coins: Math.max(0, toFiniteInt(coins.c, 0)),
    silver_pennies: Math.max(0, toFiniteInt(coins.s, 0)),
    gold_pieces: Math.max(0, toFiniteInt(coins.g, 0)),
  };

  if (isLoremaster) {
    patch.level = clamp(toFiniteInt(character.level, 1), 1, 10);
    patch.heroic_culture_label = String(character.culture || "Hobbits of the Shire").trim().slice(0, 80);
    patch.subculture_label = String(character.subculture || "").trim();
    patch.calling_label = String(character.calling || "Treasure Hunter").trim().slice(0, 80);
    patch.background_label = String(character.background || "").trim();
    patch.standard_of_living = String(character.standard_of_living || "Common").trim() || "Common";
    patch.is_company_member = Boolean(character.is_active_company);
    if (typeof character.status === "string" && character.status.trim()) {
      patch.status = character.status.trim();
    }
    if (abilities.wis != null) {
      patch.wisdom_score = clamp(toFiniteInt(abilities.wis, 10), 1, 30);
    }
  }

  return patch;
}

/**
 * Creates a campaign-scoped SPStore adapter backed exclusively by Supabase + RLS.
 * Zero localStorage fallback and zero legacy sp-config.js dependency.
 */
export function createCampaignSPStore(opts: CampaignSPStoreOptions): LegacySPStore {
  const { campaignId, userId, userEmail, displayName, role } = opts;
  const legacyRole = mapRoleToLegacy(role);
  const isLoremaster = legacyRole === "lorekeeper";
  const knownIds = new Set<string>();
  const unsavedStarterIds = new Set<string>();

  async function getSession(): Promise<LegacySPSession> {
    return {
      mode: "cloud",
      userId,
      email: userEmail,
      displayName: displayName || userEmail || "Traveller",
      role: legacyRole,
      campaignId,
      campaignRole: role,
    };
  }

  async function listCharacters(): Promise<LegacyCharacter[]> {
    const { data, error } = await supabase
      .from("characters")
      .select("*")
      .eq("campaign_id", campaignId)
      .order("updated_at", { ascending: false });
    if (error) throw error;
    const rows = (data ?? []) as CharacterRow[];
    for (const row of rows) {
      knownIds.add(row.id);
      unsavedStarterIds.delete(row.id);
    }
    return rows.map(dbRowToLegacyCharacter);
  }

  function createStarterCharacter(overrides?: Partial<LegacyCharacter>): LegacyCharacter {
    const starter = createStarterCharacterObject(overrides);
    if (!overrides?.id) {
      unsavedStarterIds.add(starter.id);
    }
    return starter;
  }

  async function existsOnServer(characterId: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("characters")
      .select("id")
      .eq("campaign_id", campaignId)
      .eq("id", characterId)
      .maybeSingle();
    if (error) throw error;
    return Boolean(data?.id);
  }

  async function saveCharacter(character: LegacyCharacter): Promise<LegacyCharacter> {
    const id = character.id;
    const shouldCreate =
      !isUuid(id) ||
      unsavedStarterIds.has(id) ||
      (!knownIds.has(id) && !(await existsOnServer(id)));

    if (shouldCreate) {
      const { data, error } = await supabase.rpc(
        "create_full_character",
        legacyCharacterToCreateArgs(character, campaignId),
      );
      if (error) throw error;
      const saved = data as CharacterRow;
      knownIds.add(saved.id);
      if (id) unsavedStarterIds.delete(id);
      return dbRowToLegacyCharacter(saved);
    }

    knownIds.add(id);
    const { data, error } = await supabase.rpc("save_character_sheet", {
      p_character_id: id,
      p_patch: legacyCharacterToSavePatch(character, { isLoremaster }),
    });
    if (error) throw error;
    return dbRowToLegacyCharacter(data as CharacterRow);
  }

  async function postTableEvent(
    eventType: string,
    payload?: Record<string, unknown>,
  ): Promise<CampaignEventRow> {
    const { data, error } = await supabase
      .from("campaign_events")
      .insert({
        campaign_id: campaignId,
        actor_user_id: userId,
        actor_name: displayName || userEmail || "Traveller",
        event_type: String(eventType || "note"),
        visibility: "campaign",
        payload: payload && typeof payload === "object" ? payload : {},
      })
      .select()
      .single();
    if (error) throw error;
    return data as CampaignEventRow;
  }

  async function getCampaignState(): Promise<LegacyCampaignState> {
    const { data, error } = await supabase
      .from("campaigns")
      .select("id, name, fellowship_pool, public_table_state, updated_at")
      .eq("id", campaignId)
      .single();
    if (error) throw error;
    return {
      id: data.id as string,
      campaign_name: data.name as string,
      fellowshipPool: Number(data.fellowship_pool ?? 0),
      public_table_state: asRecord(data.public_table_state),
      updated_at: data.updated_at as string,
    };
  }

  async function updateFellowshipPool(
    delta: number,
    reason?: string,
  ): Promise<LegacyCampaignState> {
    const { data, error } = await supabase.rpc("update_fellowship_pool", {
      p_campaign_id: campaignId,
      p_delta: Math.trunc(Number(delta || 0)),
      p_reason: String(reason || ""),
    });
    if (error) throw error;
    return {
      id: campaignId,
      fellowshipPool: Number(data ?? 0),
      updated_at: new Date().toISOString(),
    };
  }

  return {
    getSession,
    listCharacters,
    createStarterCharacter,
    saveCharacter,
    postTableEvent,
    getCampaignState,
    updateFellowshipPool,
  };
}
