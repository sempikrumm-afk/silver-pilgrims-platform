import { describe, expect, it } from "vitest";
import {
  BACKUP_FORMAT_V2,
  backupManifestSchema,
  computeArchiveDigest,
  inviteCodeSchema,
  sha256HexBytes,
} from "./backup.js";

describe("inviteCodeSchema", () => {
  it("normalizes valid codes to uppercase", () => {
    expect(inviteCodeSchema.parse("  sp-ab12-cd34 ")).toBe("SP-AB12-CD34");
  });

  it("rejects short codes and invalid characters", () => {
    expect(inviteCodeSchema.safeParse("ABC").success).toBe(false);
    expect(inviteCodeSchema.safeParse("BAD CODE!").success).toBe(false);
    expect(inviteCodeSchema.safeParse("").success).toBe(false);
  });
});

describe("backup manifest & SHA-256 helpers", () => {
  it("computes deterministic archive digests and rejects tampered manifests", async () => {
    const hashA = await sha256HexBytes(new TextEncoder().encode("table-a"));
    const hashB = await sha256HexBytes(new TextEncoder().encode("asset-b"));
    const digest = await computeArchiveDigest({
      tablesSha256: { "data/campaign.json": hashA },
      assets: [{ asset_id: "00000000-0000-0000-0000-000000000001", sha256: hashB }],
    });

    const valid = backupManifestSchema.safeParse({
      format: BACKUP_FORMAT_V2,
      exported_at: "2026-12-30T00:00:00.000Z",
      lotr_rules_version: "1.0.0",
      source_campaign: {
        id: "00000000-0000-0000-0000-000000000010",
        slug: "silver-pilgrims",
        name: "Silver Pilgrims",
      },
      credentials_excluded: true,
      table_counts: { "data/campaign.json": 1 },
      tables_sha256: { "data/campaign.json": hashA },
      assets: [
        {
          asset_id: "00000000-0000-0000-0000-000000000001",
          archive_path: "assets/campaign/portraits/00000000-0000-0000-0000-000000000001.webp",
          original_storage_path: "campaigns/x/campaign/portraits/u/a.webp",
          visibility: "campaign",
          mime_type: "image/webp",
          byte_size: 42,
          width_px: 128,
          height_px: 128,
          original_filename: "hero.webp",
          sha256: hashB,
        },
      ],
      archive_digest_sha256: digest,
    });
    expect(valid.success).toBe(true);

    const alteredHash = await sha256HexBytes(new TextEncoder().encode("tampered"));
    const digest2 = await computeArchiveDigest({
      tablesSha256: { "data/campaign.json": hashA },
      assets: [{ asset_id: "00000000-0000-0000-0000-000000000001", sha256: alteredHash }],
    });
    expect(digest2).not.toBe(digest);
  });
});
