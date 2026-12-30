import { z } from "zod";

export const BACKUP_FORMAT_V2 = "silver-pilgrims-backup-v2" as const;

export const backupAssetEntrySchema = z.object({
  asset_id: z.string().uuid(),
  archive_path: z.string().min(1),
  original_storage_path: z.string().min(1),
  visibility: z.enum(["campaign", "loremaster"]),
  mime_type: z.enum(["image/png", "image/jpeg", "image/webp"]),
  byte_size: z.number().int().positive(),
  width_px: z.number().int().positive().nullable(),
  height_px: z.number().int().positive().nullable(),
  original_filename: z.string().default(""),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
});
export type BackupAssetEntry = z.infer<typeof backupAssetEntrySchema>;

export const backupManifestSchema = z.object({
  format: z.literal(BACKUP_FORMAT_V2),
  exported_at: z.string().datetime({ offset: true }),
  lotr_rules_version: z.string().min(1),
  source_campaign: z.object({
    id: z.string().uuid(),
    slug: z.string().min(1),
    name: z.string().min(1),
  }),
  credentials_excluded: z.literal(true),
  table_counts: z.record(z.string(), z.number().int().nonnegative()),
  tables_sha256: z.record(z.string(), z.string().regex(/^[0-9a-f]{64}$/)),
  assets: z.array(backupAssetEntrySchema),
  archive_digest_sha256: z.string().regex(/^[0-9a-f]{64}$/),
});
export type BackupManifest = z.infer<typeof backupManifestSchema>;

/** Invite code rules matching Postgres set_campaign_invite_code(). */
export const inviteCodeSchema = z
  .string()
  .transform((s) => s.trim().toUpperCase())
  .refine((s) => s.length >= 6 && s.length <= 40 && /^[A-Z0-9-]+$/.test(s), {
    message: "Invite code must be 6–40 letters, numbers, or hyphens.",
  });

/** Computes lowercase hex SHA-256 using Web Crypto (works in browser and Node 22). */
export async function sha256HexBytes(bytes: Uint8Array): Promise<string> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", copy);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Computes canonical archive digest over sorted table & asset hashes. */
export async function computeArchiveDigest(params: {
  tablesSha256: Record<string, string>;
  assets: readonly Pick<BackupAssetEntry, "asset_id" | "sha256">[];
}): Promise<string> {
  const sortedTables = Object.keys(params.tablesSha256)
    .sort()
    .map((k) => `${k}:${params.tablesSha256[k]}`);
  const sortedAssets = [...params.assets]
    .sort((a, b) => a.asset_id.localeCompare(b.asset_id))
    .map((a) => `${a.asset_id}:${a.sha256}`);
  const canonical = JSON.stringify({ tables: sortedTables, assets: sortedAssets });
  return sha256HexBytes(new TextEncoder().encode(canonical));
}
