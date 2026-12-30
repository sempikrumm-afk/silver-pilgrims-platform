import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import {
  BACKUP_FORMAT_V2,
  backupManifestSchema,
  computeArchiveDigest,
  sanitizeSlug,
  sha256HexBytes,
  type BackupAssetEntry,
  type BackupManifest,
} from "@silver-pilgrims/domain";
import { supabase } from "./supabase";

export interface BackupVerificationResult {
  manifest: BackupManifest;
  tables: Record<string, unknown>;
  assetBytes: Map<string, Uint8Array>;
}

function extFromMime(mime: string): string {
  if (mime === "image/png") return "png";
  if (mime === "image/webp") return "webp";
  return "jpg";
}

/**
 * Exports a complete versioned .spbackup.zip archive including:
 *   - All public & private campaign database rows (excluding invite/TV token hashes!)
 *   - Actual binary bytes of every uploaded asset in campaign-assets Storage
 *   - SHA-256 manifest covering every JSON file and binary asset
 */
export async function exportCampaignBackupZip(
  campaignId: string,
  onProgress?: (msg: string) => void,
): Promise<{ blob: Blob; filename: string; manifest: BackupManifest }> {
  onProgress?.("Reading campaign records…");

  const { data: campaign, error: cErr } = await supabase
    .from("campaigns")
    .select("id, slug, name, lotr_rules_version, description, active_map_id, public_table_state, theme_config, created_at")
    .eq("id", campaignId)
    .single();
  if (cErr || !campaign) throw new Error(cErr?.message || "Could not load campaign for backup.");

  const [privState, maps, mapNotes, entities, entityLinks, chars, charNotes, actionLog, tokens, assets] =
    await Promise.all([
      supabase.from("campaign_private_state").select("*").eq("campaign_id", campaignId).maybeSingle(),
      supabase.from("maps").select("*").eq("campaign_id", campaignId),
      supabase.from("map_private_notes").select("*").eq("campaign_id", campaignId),
      supabase.from("entities").select("*").eq("campaign_id", campaignId),
      supabase.from("entity_links").select("*").eq("campaign_id", campaignId),
      supabase.from("characters").select("*").eq("campaign_id", campaignId),
      supabase.from("character_private_notes").select("*").eq("campaign_id", campaignId),
      supabase.from("character_action_log").select("*").eq("campaign_id", campaignId),
      supabase.from("map_tokens").select("*").eq("campaign_id", campaignId),
      supabase.from("assets").select("*").eq("campaign_id", campaignId),
    ]);

  const errors = [privState.error, maps.error, mapNotes.error, entities.error, entityLinks.error, chars.error, charNotes.error, actionLog.error, tokens.error, assets.error].filter(Boolean);
  if (errors.length > 0) throw new Error(`Backup query failed: ${errors[0]!.message}`);

  const tableFiles: Record<string, unknown> = {
    "data/campaign.json": campaign,
    "data/campaign_private.json": privState.data ?? null,
    "data/maps.json": maps.data ?? [],
    "data/map_private_notes.json": mapNotes.data ?? [],
    "data/entities.json": entities.data ?? [],
    "data/entity_links.json": entityLinks.data ?? [],
    "data/characters.json": chars.data ?? [],
    "data/character_private_notes.json": charNotes.data ?? [],
    "data/character_action_log.json": actionLog.data ?? [],
    "data/map_tokens.json": tokens.data ?? [],
    "data/assets.json": assets.data ?? [],
  };

  const zipEntries: Record<string, Uint8Array> = {};
  const tablesSha256: Record<string, string> = {};
  const tableCounts: Record<string, number> = {};

  for (const [path, payload] of Object.entries(tableFiles)) {
    const bytes = strToU8(JSON.stringify(payload, null, 2));
    zipEntries[path] = bytes;
    tablesSha256[path] = await sha256HexBytes(bytes);
    tableCounts[path] = Array.isArray(payload) ? payload.length : payload ? 1 : 0;
  }

  const assetRows = assets.data ?? [];
  const manifestAssets: BackupAssetEntry[] = [];

  for (let i = 0; i < assetRows.length; i++) {
    const row = assetRows[i]!;
    onProgress?.(`Downloading asset ${i + 1} of ${assetRows.length}…`);
    const { data: signed, error: signErr } = await supabase.storage
      .from("campaign-assets")
      .createSignedUrl(row.storage_path, 300);
    if (signErr || !signed?.signedUrl) {
      throw new Error(`Could not download asset ${row.storage_path}: ${signErr?.message ?? "No URL"}`);
    }
    const resp = await fetch(signed.signedUrl);
    if (!resp.ok) throw new Error(`Asset download failed (${resp.status}) for ${row.storage_path}`);
    const bytes = new Uint8Array(await resp.arrayBuffer());
    const sha256 = await sha256HexBytes(bytes);
    const category = row.storage_path.includes("/maps/") ? "maps" : row.storage_path.includes("/portraits/") ? "portraits" : "files";
    const archivePath = `assets/${row.visibility}/${category}/${row.id}.${extFromMime(row.mime_type)}`;
    zipEntries[archivePath] = bytes;
    manifestAssets.push({
      asset_id: row.id,
      archive_path: archivePath,
      original_storage_path: row.storage_path,
      visibility: row.visibility,
      mime_type: row.mime_type,
      byte_size: bytes.byteLength,
      width_px: row.width_px ?? null,
      height_px: row.height_px ?? null,
      original_filename: row.original_filename ?? "",
      sha256,
    });
  }

  const archiveDigest = await computeArchiveDigest({ tablesSha256, assets: manifestAssets });
  const manifest: BackupManifest = {
    format: BACKUP_FORMAT_V2,
    exported_at: new Date().toISOString(),
    lotr_rules_version: campaign.lotr_rules_version,
    source_campaign: { id: campaign.id, slug: campaign.slug, name: campaign.name },
    credentials_excluded: true,
    table_counts: tableCounts,
    tables_sha256: tablesSha256,
    assets: manifestAssets,
    archive_digest_sha256: archiveDigest,
  };

  zipEntries["manifest.json"] = strToU8(JSON.stringify(manifest, null, 2));
  onProgress?.("Compressing archive…");
  const zipped = zipSync(zipEntries, { level: 6 });
  const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const filename = `silver-pilgrims_${sanitizeSlug(campaign.slug)}_${ts}.spbackup.zip`;
  return {
    blob: new Blob([zipped], { type: "application/zip" }),
    filename,
    manifest,
  };
}

/**
 * Verifies every JSON file digest, every asset binary SHA-256, and the canonical archive digest
 * BEFORE any database or Storage write is attempted.
 */
export async function verifyBackupZip(zipBytes: Uint8Array): Promise<BackupVerificationResult> {
  const entries = unzipSync(zipBytes);
  const manifestBytes = entries["manifest.json"];
  if (!manifestBytes) throw new Error("Archive is missing manifest.json.");

  const rawManifest = JSON.parse(strFromU8(manifestBytes));
  const manifest = backupManifestSchema.parse(rawManifest);

  const tables: Record<string, unknown> = {};
  for (const [path, expectedHash] of Object.entries(manifest.tables_sha256)) {
    const fileBytes = entries[path];
    if (!fileBytes) throw new Error(`Archive is missing data file: ${path}`);
    const actualHash = await sha256HexBytes(fileBytes);
    if (actualHash !== expectedHash) {
      throw new Error(`Integrity mismatch in ${path} (expected ${expectedHash.slice(0, 8)}…, got ${actualHash.slice(0, 8)}…).`);
    }
    tables[path] = JSON.parse(strFromU8(fileBytes));
  }

  const assetBytes = new Map<string, Uint8Array>();
  for (const asset of manifest.assets) {
    const bytes = entries[asset.archive_path];
    if (!bytes) throw new Error(`Archive is missing binary asset: ${asset.archive_path}`);
    if (bytes.byteLength !== asset.byte_size) {
      throw new Error(`Byte size mismatch for asset ${asset.asset_id}.`);
    }
    const actualHash = await sha256HexBytes(bytes);
    if (actualHash !== asset.sha256) {
      throw new Error(`SHA-256 checksum mismatch for asset ${asset.asset_id}. Archive may be corrupted or tampered.`);
    }
    assetBytes.set(asset.asset_id, bytes);
  }

  const expectedArchiveDigest = await computeArchiveDigest({
    tablesSha256: manifest.tables_sha256,
    assets: manifest.assets,
  });
  if (expectedArchiveDigest !== manifest.archive_digest_sha256) {
    throw new Error("Canonical archive digest mismatch.");
  }

  return { manifest, tables, assetBytes };
}

/**
 * Restores a verified .spbackup.zip archive into a brand-new campaign (never overwriting existing data).
 * Cleans up uploaded Storage objects & deletes the newly created campaign on failure.
 */
export async function restoreBackupIntoNewCampaign(params: {
  verified: BackupVerificationResult;
  userId: string;
  nameOverride?: string;
  onProgress?: (msg: string) => void;
}): Promise<{ campaignId: string; slug: string; name: string; restoredAssets: number; restoredCharacters: number }> {
  const { verified, userId, onProgress } = params;
  const srcCampaign = verified.tables["data/campaign.json"] as {
    name: string;
    slug: string;
    description?: string;
    active_map_id?: string | null;
    public_table_state?: Record<string, unknown>;
  };
  const newName = (params.nameOverride?.trim() || `${srcCampaign.name} (Restored)`).slice(0, 120);
  const newSlug = `${sanitizeSlug(newName)}-${Math.random().toString(36).slice(2, 6)}`;

  onProgress?.("Creating target campaign…");
  const { data: newCamp, error: cErr } = await supabase.rpc("create_campaign", {
    p_name: newName,
    p_slug: newSlug,
    p_description: srcCampaign.description ?? "",
  });
  if (cErr || !newCamp) throw new Error(cErr?.message || "Could not create restore campaign.");

  const uploadedPaths: string[] = [];
  try {
    const assetIdMap = new Map<string, string>();
    const mapIdMap = new Map<string, string>();
    const entityIdMap = new Map<string, string>();

    // 1. Restore actual binary assets + public.assets rows
    for (let i = 0; i < verified.manifest.assets.length; i++) {
      const a = verified.manifest.assets[i]!;
      onProgress?.(`Restoring asset ${i + 1} of ${verified.manifest.assets.length}…`);
      const bytes = verified.assetBytes.get(a.asset_id)!;
      const ext = extFromMime(a.mime_type);
      const category = a.archive_path.includes("/maps/") ? "maps" : a.archive_path.includes("/portraits/") ? "portraits" : "files";
      const targetPath =
        category === "portraits"
          ? `campaigns/${newCamp.id}/${a.visibility}/portraits/${userId}/${crypto.randomUUID()}.${ext}`
          : `campaigns/${newCamp.id}/${a.visibility}/${category}/${crypto.randomUUID()}.${ext}`;

      const uploadCopy = new Uint8Array(bytes.byteLength);
      uploadCopy.set(bytes);
      const { error: upErr } = await supabase.storage
        .from("campaign-assets")
        .upload(targetPath, uploadCopy, { contentType: a.mime_type, upsert: false });
      if (upErr) throw new Error(`Asset upload failed during restore: ${upErr.message}`);
      uploadedPaths.push(targetPath);

      const { data: assetRow, error: aErr } = await supabase
        .from("assets")
        .insert({
          campaign_id: newCamp.id,
          bucket: "campaign-assets",
          storage_path: targetPath,
          mime_type: a.mime_type,
          byte_size: bytes.byteLength,
          width_px: a.width_px,
          height_px: a.height_px,
          visibility: a.visibility,
          original_filename: a.original_filename,
          checksum_sha256: a.sha256,
          created_by: userId,
        })
        .select("id")
        .single();
      if (aErr || !assetRow) throw new Error(aErr?.message || "Could not insert restored asset row.");
      assetIdMap.set(a.asset_id, assetRow.id);
    }

    // 2. Restore private campaign state
    const privState = verified.tables["data/campaign_private.json"] as Record<string, unknown> | null;
    if (privState) {
      await supabase
        .from("campaign_private_state")
        .update({
          loremaster_ui_state: privState.loremaster_ui_state ?? {},
          pending_event_gm_state: privState.pending_event_gm_state ?? {},
          active_encounter_gm_state: privState.active_encounter_gm_state ?? {},
          gm_notes: privState.gm_notes ?? "",
        })
        .eq("campaign_id", newCamp.id);
    }

    // 3. Restore maps & private map notes
    onProgress?.("Restoring maps & characters…");
    const oldMaps = (verified.tables["data/maps.json"] as Array<Record<string, unknown>>) ?? [];
    for (const m of oldMaps) {
      const mappedAssetId = assetIdMap.get(String(m.image_asset_id));
      if (!mappedAssetId) continue;
      const { data: newMap, error: mErr } = await supabase
        .from("maps")
        .insert({
          campaign_id: newCamp.id,
          slug: String(m.slug),
          title: String(m.title),
          subtitle: String(m.subtitle ?? ""),
          intro: String(m.intro ?? ""),
          image_asset_id: mappedAssetId,
          map_type: String(m.map_type ?? "world"),
          grid_config: m.grid_config ?? null,
          visibility: String(m.visibility ?? "campaign"),
          sort_order: Number(m.sort_order ?? 0),
        })
        .select("id")
        .single();
      if (mErr || !newMap) throw new Error(mErr?.message || "Could not restore map.");
      mapIdMap.set(String(m.id), newMap.id);
    }

    const oldMapNotes = (verified.tables["data/map_private_notes.json"] as Array<Record<string, unknown>>) ?? [];
    for (const mn of oldMapNotes) {
      const newMapId = mapIdMap.get(String(mn.map_id));
      if (!newMapId) continue;
      await supabase.from("map_private_notes").upsert({
        campaign_id: newCamp.id,
        map_id: newMapId,
        loremaster_notes: String(mn.loremaster_notes ?? ""),
      });
    }

    // 4. Restore characters (via create_character RPC to guarantee entity subtype lock) + GM overrides + private notes
    const oldChars = (verified.tables["data/characters.json"] as Array<Record<string, unknown>>) ?? [];
    const oldCharNotes = (verified.tables["data/character_private_notes.json"] as Array<Record<string, unknown>>) ?? [];
    let restoredCharacters = 0;

    for (const ch of oldChars) {
      const newPortraitId = ch.portrait_asset_id ? assetIdMap.get(String(ch.portrait_asset_id)) ?? null : null;
      const { data: created, error: chErr } = await supabase.rpc("create_character", {
        p_campaign_id: newCamp.id,
        p_name: String(ch.name),
        p_heroic_culture_label: String(ch.heroic_culture_label),
        p_calling_label: String(ch.calling_label),
        p_distinctive_features: Array.isArray(ch.distinctive_features) ? ch.distinctive_features : [],
        p_bio_public: String(ch.bio_public ?? ""),
        p_portrait_asset_id: newPortraitId,
      });
      if (chErr || !created) throw new Error(chErr?.message || "Could not restore character.");
      entityIdMap.set(String(ch.id), created.id);

      await supabase
        .from("characters")
        .update({
          level: ch.level ?? 1,
          experience_points: ch.experience_points ?? 0,
          wisdom_score: ch.wisdom_score ?? 10,
          inspiration: ch.inspiration ?? 0,
          exhaustion_level: ch.exhaustion_level ?? 0,
          shadow_temporary: ch.shadow_temporary ?? 0,
          shadow_scars: ch.shadow_scars ?? 0,
          shadow_path: ch.shadow_path ?? "",
          shadow_path_step: ch.shadow_path_step ?? 0,
          shadow_flaws: ch.shadow_flaws ?? [],
          fellowship_points: ch.fellowship_points ?? 0,
          heir_name: ch.heir_name ?? "",
          heir_investment: ch.heir_investment ?? "",
          heir_notes: ch.heir_notes ?? "",
          copper_coins: ch.copper_coins ?? 0,
          silver_pennies: ch.silver_pennies ?? 0,
          gold_pieces: ch.gold_pieces ?? 0,
          hp_max: ch.hp_max ?? null,
          hp_current: ch.hp_current ?? null,
          hp_temporary: ch.hp_temporary ?? 0,
          status: ch.status ?? "active",
          is_company_member: ch.is_company_member ?? true,
        })
        .eq("id", created.id);
      restoredCharacters++;
    }

    for (const cn of oldCharNotes) {
      const newCharId = entityIdMap.get(String(cn.character_id));
      if (!newCharId) continue;
      await supabase.from("character_private_notes").upsert({
        campaign_id: newCamp.id,
        character_id: newCharId,
        loremaster_notes: String(cn.loremaster_notes ?? ""),
      });
    }

    // 5. Restore tokens & active_map_id
    const oldTokens = (verified.tables["data/map_tokens.json"] as Array<Record<string, unknown>>) ?? [];
    for (const t of oldTokens) {
      const newMapId = mapIdMap.get(String(t.map_id));
      if (!newMapId) continue;
      const newEntityId = t.entity_id ? entityIdMap.get(String(t.entity_id)) ?? null : null;
      const newIconId = t.icon_asset_id ? assetIdMap.get(String(t.icon_asset_id)) ?? null : null;
      await supabase.from("map_tokens").insert({
        campaign_id: newCamp.id,
        map_id: newMapId,
        entity_id: newEntityId,
        token_type: String(t.token_type),
        label: String(t.label),
        icon_asset_id: newIconId,
        norm_x: Number(t.norm_x),
        norm_y: Number(t.norm_y),
        layer: String(t.layer ?? "party"),
        size_units: Number(t.size_units ?? 1),
        is_visible_to_players: Boolean(t.is_visible_to_players),
        z_index: Number(t.z_index ?? 0),
        updated_by: userId,
      });
    }

    const activeMapId = srcCampaign.active_map_id ? mapIdMap.get(String(srcCampaign.active_map_id)) ?? null : null;
    await supabase
      .from("campaigns")
      .update({ active_map_id: activeMapId, public_table_state: srcCampaign.public_table_state ?? {} })
      .eq("id", newCamp.id);

    onProgress?.("Restore complete.");
    return {
      campaignId: newCamp.id,
      slug: newCamp.slug,
      name: newCamp.name,
      restoredAssets: uploadedPaths.length,
      restoredCharacters,
    };
  } catch (err) {
    // Compensating cleanup for non-transactional Storage uploads + new campaign row
    if (uploadedPaths.length > 0) {
      await supabase.storage.from("campaign-assets").remove(uploadedPaths).catch(() => {});
    }
    await supabase.from("campaigns").delete().eq("id", newCamp.id);
    throw err;
  }
}
