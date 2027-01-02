import type { Visibility } from "@silver-pilgrims/domain";
import { supabase } from "../../lib/supabase";
import type {
  AtlasCompanyPositionRecord,
  AtlasMapKey,
  AtlasPlacePrivateNoteRecord,
  AtlasPlaceRecord,
  MergedAtlasPlace,
} from "../../lib/types";
import type { AtlasPlace } from "./atlas-data";

export type {
  AtlasCompanyPositionRecord,
  AtlasMapKey,
  AtlasPlacePrivateNoteRecord,
  AtlasPlaceRecord,
  MergedAtlasPlace,
};

export interface CampaignAtlasState {
  places: AtlasPlaceRecord[];
  privateNotesByPlaceId: Record<string, string>;
  companyPosition: AtlasCompanyPositionRecord | null;
}

export interface UpsertAtlasPlaceInput {
  id?: string;
  campaign_id: string;
  map_key: AtlasMapKey;
  built_in_key?: string | null;
  name: string;
  category?: string;
  location_type?: string | null;
  safe_haven_status?: string | null;
  canon_status?: string;
  x?: number | null;
  y?: number | null;
  hex_q?: number | null;
  hex_r?: number | null;
  description?: string;
  visibility?: Visibility;
  is_hidden_built_in?: boolean;
  target_map?: string | null;
  image_url?: string | null;
  reference_map_url?: string | null;
  reference_map_title?: string | null;
  google_doc_url?: string | null;
  google_doc_title?: string | null;
  created_by?: string | null;
}

export interface UpsertCompanyPositionInput {
  campaign_id: string;
  map_key: AtlasMapKey;
  label?: string;
  x: number;
  y: number;
  hex_q?: number | null;
  hex_r?: number | null;
  is_visible_to_players?: boolean;
  updated_by?: string | null;
}

function nullableCoord(value: number | null | undefined): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/**
 * Pure merge helper that layers Supabase campaign places (and optional private
 * Loremaster notes) on top of the static built-in atlas-data.ts places.
 *
 * - Never mutates builtInPlaces or dbPlaces.
 * - Omits built-in places when overridden with is_hidden_built_in === true.
 * - Never invents x/y coordinates when a place is unpositioned (null stays null).
 */
export function mergeAtlasPlaces(
  builtInPlaces: AtlasPlace[],
  dbPlaces: AtlasPlaceRecord[],
  privateNotesByPlaceId: Record<string, string> = {},
): MergedAtlasPlace[] {
  const overridesByKey = new Map<string, AtlasPlaceRecord>();
  const customPlaces: AtlasPlaceRecord[] = [];

  for (const record of dbPlaces) {
    if (record.built_in_key !== null && record.built_in_key !== "") {
      overridesByKey.set(record.built_in_key, record);
    } else if (!record.is_hidden_built_in) {
      customPlaces.push(record);
    }
  }

  const merged: MergedAtlasPlace[] = [];

  for (const base of builtInPlaces) {
    const override = overridesByKey.get(base.name);
    if (!override) {
      merged.push({
        ...base,
        x: nullableCoord(base.x),
        y: nullableCoord(base.y),
        visibility: "campaign",
      });
      continue;
    }

    if (override.is_hidden_built_in) {
      continue;
    }

    const note = privateNotesByPlaceId[override.id];
    const next: MergedAtlasPlace = {
      ...base,
      name: override.name,
      category: override.category,
      x: nullableCoord(override.x),
      y: nullableCoord(override.y),
      description: override.description,
      canonStatus: override.canon_status || base.canonStatus,
      locationType: override.location_type ?? base.locationType,
      safeHavenStatus: override.safe_haven_status ?? base.safeHavenStatus,
      targetMap: override.target_map ?? base.targetMap,
      imageUrl: override.image_url ?? base.imageUrl,
      referenceMapUrl: override.reference_map_url ?? base.referenceMapUrl,
      referenceMapTitle: override.reference_map_title ?? base.referenceMapTitle,
      googleDocUrl: override.google_doc_url ?? base.googleDocUrl,
      googleDocTitle: override.google_doc_title ?? base.googleDocTitle,
      dbId: override.id,
      builtInKey: override.built_in_key,
      hexQ: override.hex_q,
      hexR: override.hex_r,
      visibility: override.visibility,
      isOverride: true,
    };
    if (note !== undefined) {
      next.loremasterNotes = note;
    }
    merged.push(next);
  }

  for (const record of customPlaces) {
    const note = privateNotesByPlaceId[record.id];
    const next: MergedAtlasPlace = {
      name: record.name,
      category: record.category,
      x: nullableCoord(record.x),
      y: nullableCoord(record.y),
      description: record.description,
      canonStatus: record.canon_status,
      locationType: record.location_type ?? undefined,
      safeHavenStatus: record.safe_haven_status ?? undefined,
      targetMap: record.target_map ?? undefined,
      imageUrl: record.image_url ?? undefined,
      referenceMapUrl: record.reference_map_url ?? undefined,
      referenceMapTitle: record.reference_map_title ?? undefined,
      googleDocUrl: record.google_doc_url ?? undefined,
      googleDocTitle: record.google_doc_title ?? undefined,
      dbId: record.id,
      builtInKey: null,
      hexQ: record.hex_q,
      hexR: record.hex_r,
      visibility: record.visibility,
      isCustom: true,
    };
    if (note !== undefined) {
      next.loremasterNotes = note;
    }
    merged.push(next);
  }

  return merged;
}

/**
 * Loads campaign-scoped Atlas places, live Company position, and (only for
 * Loremasters) private place notes from Supabase under RLS.
 */
export async function fetchCampaignAtlasState(
  campaignId: string,
  mapKey: AtlasMapKey,
  isLoremaster: boolean,
): Promise<CampaignAtlasState> {
  const [placesRes, positionRes] = await Promise.all([
    supabase
      .from("atlas_places")
      .select("*")
      .eq("campaign_id", campaignId)
      .eq("map_key", mapKey)
      .order("created_at", { ascending: true }),
    supabase
      .from("atlas_company_positions")
      .select("*")
      .eq("campaign_id", campaignId)
      .eq("map_key", mapKey)
      .maybeSingle(),
  ]);

  if (placesRes.error) throw placesRes.error;
  if (positionRes.error) throw positionRes.error;

  const places = (placesRes.data ?? []) as AtlasPlaceRecord[];
  const companyPosition = (positionRes.data ?? null) as AtlasCompanyPositionRecord | null;
  const privateNotesByPlaceId: Record<string, string> = {};

  if (isLoremaster) {
    const notesRes = await supabase
      .from("atlas_place_private_notes")
      .select("campaign_id, place_id, loremaster_notes, updated_at")
      .eq("campaign_id", campaignId);

    if (notesRes.error) throw notesRes.error;
    for (const row of (notesRes.data ?? []) as AtlasPlacePrivateNoteRecord[]) {
      privateNotesByPlaceId[row.place_id] = row.loremaster_notes;
    }
  }

  return {
    places,
    privateNotesByPlaceId,
    companyPosition,
  };
}

/**
 * Creates or updates a campaign Atlas place (custom or built-in override).
 * Unpositioned places retain x: null and y: null.
 */
export async function upsertAtlasPlace(input: UpsertAtlasPlaceInput): Promise<AtlasPlaceRecord> {
  const payload = {
    campaign_id: input.campaign_id,
    map_key: input.map_key,
    built_in_key: input.built_in_key ?? null,
    name: input.name.trim(),
    category: (input.category ?? "Landmark").trim() || "Landmark",
    location_type: input.location_type ?? null,
    safe_haven_status: input.safe_haven_status ?? null,
    canon_status: input.canon_status ?? "campaign",
    x: nullableCoord(input.x),
    y: nullableCoord(input.y),
    hex_q: input.hex_q ?? null,
    hex_r: input.hex_r ?? null,
    description: input.description ?? "",
    visibility: input.visibility ?? "campaign",
    is_hidden_built_in: Boolean(input.is_hidden_built_in),
    target_map: input.target_map ?? null,
    image_url: input.image_url ?? null,
    reference_map_url: input.reference_map_url ?? null,
    reference_map_title: input.reference_map_title ?? null,
    google_doc_url: input.google_doc_url ?? null,
    google_doc_title: input.google_doc_title ?? null,
    created_by: input.created_by ?? null,
  };

  if (input.id) {
    const { data, error } = await supabase
      .from("atlas_places")
      .update(payload)
      .eq("campaign_id", input.campaign_id)
      .eq("id", input.id)
      .select("*")
      .single();
    if (error) throw error;
    return data as AtlasPlaceRecord;
  }

  if (payload.built_in_key) {
    // Check existing override first because partial unique indexes cannot be targeted
    // directly by PostgREST upsert onConflict without a full unique constraint.
    const existingRes = await supabase
      .from("atlas_places")
      .select("id")
      .eq("campaign_id", payload.campaign_id)
      .eq("map_key", payload.map_key)
      .eq("built_in_key", payload.built_in_key)
      .maybeSingle();
    if (existingRes.error) throw existingRes.error;
    if (existingRes.data?.id) {
      const { data, error } = await supabase
        .from("atlas_places")
        .update(payload)
        .eq("campaign_id", payload.campaign_id)
        .eq("id", existingRes.data.id)
        .select("*")
        .single();
      if (error) throw error;
      return data as AtlasPlaceRecord;
    }
  }

  const { data, error } = await supabase
    .from("atlas_places")
    .insert(payload)
    .select("*")
    .single();
  if (error) throw error;
  return data as AtlasPlaceRecord;
}

export async function deleteAtlasPlace(campaignId: string, placeId: string): Promise<void> {
  const { error } = await supabase
    .from("atlas_places")
    .delete()
    .eq("campaign_id", campaignId)
    .eq("id", placeId);
  if (error) throw error;
}

export async function upsertAtlasPlacePrivateNotes(
  campaignId: string,
  placeId: string,
  loremasterNotes: string,
): Promise<AtlasPlacePrivateNoteRecord> {
  const { data, error } = await supabase
    .from("atlas_place_private_notes")
    .upsert(
      {
        campaign_id: campaignId,
        place_id: placeId,
        loremaster_notes: loremasterNotes,
      },
      { onConflict: "campaign_id,place_id" },
    )
    .select("campaign_id, place_id, loremaster_notes, updated_at")
    .single();
  if (error) throw error;
  return data as AtlasPlacePrivateNoteRecord;
}

export async function upsertCompanyPosition(
  input: UpsertCompanyPositionInput,
): Promise<AtlasCompanyPositionRecord> {
  const { data, error } = await supabase
    .from("atlas_company_positions")
    .upsert(
      {
        campaign_id: input.campaign_id,
        map_key: input.map_key,
        label: (input.label ?? "The Company").trim() || "The Company",
        x: input.x,
        y: input.y,
        hex_q: input.hex_q ?? null,
        hex_r: input.hex_r ?? null,
        is_visible_to_players: input.is_visible_to_players ?? true,
        updated_by: input.updated_by ?? null,
      },
      { onConflict: "campaign_id,map_key" },
    )
    .select("*")
    .single();
  if (error) throw error;
  return data as AtlasCompanyPositionRecord;
}

export interface ParsedWorkshopPlace {
  publicPlace: Omit<UpsertAtlasPlaceInput, "campaign_id" | "created_by">;
  privateNotes: string | null;
}

export interface WorkshopImportPlan {
  overrides: ParsedWorkshopPlace[];
  additions: ParsedWorkshopPlace[];
}

export interface WorkshopImportResult {
  updatedCount: number;
  addedCount: number;
  privateNotesCount: number;
}

function asObj(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function cleanStr(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function cleanHttpUrl(value: unknown): string | null {
  const s = cleanStr(value);
  if (!s) return null;
  return /^https?:\/\//i.test(s) ? s : null;
}

function parseFiniteNum(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function parseFiniteInt(value: unknown): number | null {
  const n = parseFiniteNum(value);
  return n !== null ? Math.round(n) : null;
}

function extractPrivateNotes(entry: Record<string, unknown>): string | null {
  const candidates = [
    entry.loremasterNotes,
    entry.loremaster_notes,
    entry.gmNotes,
    entry.gm_notes,
    entry.privateNotes,
    entry.private_notes,
    entry.secretNotes,
    entry.secret_notes,
  ];
  const parts: string[] = [];
  for (const raw of candidates) {
    const text = cleanStr(raw);
    if (text && !parts.includes(text)) {
      parts.push(text);
    }
  }
  return parts.length > 0 ? parts.join("\n\n") : null;
}

function parseVisibility(entry: Record<string, unknown>): Visibility {
  if (entry.visibility === "loremaster" || entry.visibility === "lm" || entry.visibility === "gm") {
    return "loremaster";
  }
  if (entry.gmOnly === true || entry.isSecret === true || entry.secret === true || entry.hiddenFromPlayers === true) {
    return "loremaster";
  }
  return "campaign";
}

function parseWorkshopEntry(
  rawEntry: unknown,
  builtInKeyHint: string | null,
  builtInByName: Map<string, AtlasPlace>,
  builtInByLower: Map<string, AtlasPlace>,
): ParsedWorkshopPlace | null {
  const entry = asObj(rawEntry);
  if (!entry) return null;

  const rawKey =
    builtInKeyHint ??
    cleanStr(entry.builtInKey) ??
    cleanStr(entry.built_in_key) ??
    cleanStr(entry.originalName) ??
    cleanStr(entry.targetName) ??
    null;

  let matchedBuiltIn: AtlasPlace | undefined;
  if (rawKey) {
    matchedBuiltIn = builtInByName.get(rawKey) ?? builtInByLower.get(rawKey.toLowerCase());
  }

  const name =
    cleanStr(entry.name) ??
    cleanStr(entry.title) ??
    matchedBuiltIn?.name ??
    rawKey ??
    null;
  if (!name) return null;

  const x = parseFiniteNum(entry.x ?? asObj(entry.coords)?.x);
  const y = parseFiniteNum(entry.y ?? asObj(entry.coords)?.y);
  const finalX = x !== null && y !== null ? x : matchedBuiltIn ? nullableCoord(matchedBuiltIn.x) : null;
  const finalY = x !== null && y !== null ? y : matchedBuiltIn ? nullableCoord(matchedBuiltIn.y) : null;

  const hexQ = parseFiniteInt(entry.hexQ ?? entry.hex_q ?? asObj(entry.hex)?.q);
  const hexR = parseFiniteInt(entry.hexR ?? entry.hex_r ?? asObj(entry.hex)?.r);

  const mapKeyRaw = cleanStr(entry.mapKey ?? entry.map_key);
  const mapKey: AtlasMapKey = mapKeyRaw === "dolAmroth" ? "dolAmroth" : "world";

  const publicDesc =
    typeof entry.description === "string"
      ? entry.description
      : typeof entry.publicDescription === "string"
        ? entry.publicDescription
        : matchedBuiltIn?.description ?? "";

  const isHidden = Boolean(entry.isHidden ?? entry.is_hidden_built_in ?? entry.hidden);
  const visibility: Visibility = isHidden ? "loremaster" : parseVisibility(entry);
  const resolvedBuiltInKey = matchedBuiltIn ? matchedBuiltIn.name : rawKey;

  const imageUrl = cleanHttpUrl(entry.imageUrl ?? entry.image_url ?? entry.artworkUrl ?? entry.artwork_url);
  const refMapUrl = cleanHttpUrl(entry.referenceMapUrl ?? entry.reference_map_url);
  const docUrl = cleanHttpUrl(entry.googleDocUrl ?? entry.google_doc_url);

  return {
    publicPlace: {
      map_key: mapKey,
      built_in_key: resolvedBuiltInKey,
      name: name.slice(0, 120),
      category: (cleanStr(entry.category ?? entry.type) ?? matchedBuiltIn?.category ?? "Landmark").slice(0, 80),
      location_type: cleanStr(entry.locationType ?? entry.location_type ?? entry.region) ?? matchedBuiltIn?.locationType ?? null,
      safe_haven_status: cleanStr(entry.safeHavenStatus ?? entry.safe_haven_status) ?? matchedBuiltIn?.safeHavenStatus ?? null,
      canon_status: cleanStr(entry.canonStatus ?? entry.canon_status) ?? matchedBuiltIn?.canonStatus ?? "campaign",
      x: finalX,
      y: finalY,
      hex_q: finalX !== null && finalY !== null ? hexQ : null,
      hex_r: finalX !== null && finalY !== null ? hexR : null,
      description: publicDesc,
      visibility,
      is_hidden_built_in: Boolean(resolvedBuiltInKey && isHidden),
      target_map: cleanStr(entry.targetMap ?? entry.target_map) ?? matchedBuiltIn?.targetMap ?? null,
      image_url: imageUrl,
      reference_map_url: refMapUrl,
      reference_map_title: cleanStr(entry.referenceMapTitle ?? entry.reference_map_title),
      google_doc_url: docUrl,
      google_doc_title: cleanStr(entry.googleDocTitle ?? entry.google_doc_title),
    },
    privateNotes: extractPrivateNotes(entry),
  };
}

/**
 * Defensively parses a `silver-pilgrims-workshop-backup-v1` JSON payload into
 * player-safe public places (`atlas_places`) and strictly separated private
 * Loremaster notes (`atlas_place_private_notes`).
 *
 * - Supports object-map or array structures for both placeOverrides and additions.
 * - Never invents coordinates for unpositioned places (null stays null).
 * - Never places loremasterNotes/gmNotes/privateNotes into public place columns.
 */
export function parseWorkshopBackup(
  raw: unknown,
  builtInWorldPlaces: AtlasPlace[],
): WorkshopImportPlan {
  const root = asObj(raw);
  if (!root) {
    throw new Error("Invalid backup file: expected a JSON object.");
  }

  const worldData = asObj(root.worldData) ?? root;
  const rawOverrides = worldData.placeOverrides;
  const rawAdditions = worldData.additions;

  if (rawOverrides === undefined && rawAdditions === undefined) {
    throw new Error(
      "Invalid Workshop backup: missing worldData.placeOverrides and worldData.additions.",
    );
  }

  const builtInByName = new Map<string, AtlasPlace>();
  const builtInByLower = new Map<string, AtlasPlace>();
  for (const place of builtInWorldPlaces) {
    builtInByName.set(place.name, place);
    builtInByLower.set(place.name.trim().toLowerCase(), place);
  }

  const overrides: ParsedWorkshopPlace[] = [];
  if (Array.isArray(rawOverrides)) {
    for (const item of rawOverrides) {
      const parsed = parseWorkshopEntry(item, null, builtInByName, builtInByLower);
      if (parsed && parsed.publicPlace.built_in_key) overrides.push(parsed);
      else if (parsed) overrides.push({ ...parsed, publicPlace: { ...parsed.publicPlace, built_in_key: parsed.publicPlace.name } });
    }
  } else {
    const ovMap = asObj(rawOverrides);
    if (ovMap) {
      for (const [key, item] of Object.entries(ovMap)) {
        const parsed = parseWorkshopEntry(item, key.trim() || null, builtInByName, builtInByLower);
        if (parsed) overrides.push(parsed);
      }
    }
  }

  const additions: ParsedWorkshopPlace[] = [];
  if (Array.isArray(rawAdditions)) {
    for (const item of rawAdditions) {
      const parsed = parseWorkshopEntry(item, null, builtInByName, builtInByLower);
      if (parsed) {
        additions.push({
          ...parsed,
          publicPlace: { ...parsed.publicPlace, built_in_key: null },
        });
      }
    }
  } else {
    const addMap = asObj(rawAdditions);
    if (addMap) {
      for (const item of Object.values(addMap)) {
        const parsed = parseWorkshopEntry(item, null, builtInByName, builtInByLower);
        if (parsed) {
          additions.push({
            ...parsed,
            publicPlace: { ...parsed.publicPlace, built_in_key: null },
          });
        }
      }
    }
  }

  return { overrides, additions };
}

/**
 * Imports a parsed `silver-pilgrims-workshop-backup-v1` backup into Postgres:
 * public fields go to `atlas_places`, and all GM/Loremaster notes go strictly
 * to `atlas_place_private_notes`.
 */
export async function importWorkshopBackup(
  campaignId: string,
  raw: unknown,
  builtInWorldPlaces: AtlasPlace[],
  createdBy?: string | null,
): Promise<WorkshopImportResult> {
  const plan = parseWorkshopBackup(raw, builtInWorldPlaces);

  // Deduplicate additions against existing custom places in this campaign by (map_key, lower(name))
  const existingRes = await supabase
    .from("atlas_places")
    .select("id, map_key, name, built_in_key")
    .eq("campaign_id", campaignId)
    .is("built_in_key", null);
  if (existingRes.error) throw existingRes.error;
  const existingCustomByKey = new Map<string, string>();
  for (const row of existingRes.data ?? []) {
    const k = `${row.map_key}:${String(row.name || "").trim().toLowerCase()}`;
    existingCustomByKey.set(k, row.id as string);
  }

  let updatedCount = 0;
  let addedCount = 0;
  let privateNotesCount = 0;

  for (const item of plan.overrides) {
    const saved = await upsertAtlasPlace({
      ...item.publicPlace,
      campaign_id: campaignId,
      created_by: createdBy ?? null,
    });
    updatedCount += 1;
    if (item.privateNotes !== null) {
      await upsertAtlasPlacePrivateNotes(campaignId, saved.id, item.privateNotes);
      privateNotesCount += 1;
    }
  }

  for (const item of plan.additions) {
    const lookupKey = `${item.publicPlace.map_key}:${item.publicPlace.name.trim().toLowerCase()}`;
    const existingId = existingCustomByKey.get(lookupKey);
    const saved = await upsertAtlasPlace({
      ...item.publicPlace,
      id: existingId,
      campaign_id: campaignId,
      built_in_key: null,
      created_by: createdBy ?? null,
    });
    existingCustomByKey.set(lookupKey, saved.id);
    if (existingId) updatedCount += 1;
    else addedCount += 1;
    if (item.privateNotes !== null) {
      await upsertAtlasPlacePrivateNotes(campaignId, saved.id, item.privateNotes);
      privateNotesCount += 1;
    }
  }

  return { updatedCount, addedCount, privateNotesCount };
}
