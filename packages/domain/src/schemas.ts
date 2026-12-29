import { z } from "zod";

export const campaignRoleSchema = z.enum(["owner", "loremaster", "player", "viewer"]);
export type CampaignRole = z.infer<typeof campaignRoleSchema>;

export const visibilitySchema = z.enum(["campaign", "loremaster"]);
export type Visibility = z.infer<typeof visibilitySchema>;

export const entityTypeSchema = z.enum([
  "character",
  "npc",
  "location",
  "adversary",
  "event",
  "faction",
  "quest",
  "handout",
]);
export type EntityType = z.infer<typeof entityTypeSchema>;

export const tokenTypeSchema = z.enum(["company", "character", "npc", "adversary", "marker"]);
export type TokenType = z.infer<typeof tokenTypeSchema>;

export const tokenLayerSchema = z.enum(["world", "party", "actors", "gm"]);
export type TokenLayer = z.infer<typeof tokenLayerSchema>;

export const sourceOriginSchema = z.enum([
  "official_reference",
  "campaign_original",
  "adapted_supplementary",
]);
export type SourceOrigin = z.infer<typeof sourceOriginSchema>;

/** Strict URL allowlist — rejects javascript:, data:, vbscript:, and malformed URLs. */
export const safeHttpsUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((val) => {
    if (!val) return true;
    try {
      const parsed = new URL(val);
      return parsed.protocol === "https:";
    } catch {
      return false;
    }
  }, "URL must be a valid https:// address.");

/** Strictly allowlisted public table state — prevents accidental leakage of GM secrets. */
export const publicTableStateSchema = z
  .object({
    activeMapId: z.string().uuid().nullable().optional(),
    showCompanySeal: z.boolean().optional(),
    showGridOverlay: z.boolean().optional(),
    revealedSceneTitle: z.string().max(120).nullable().optional(),
    revealedSceneBody: z.string().max(2000).nullable().optional(),
    publicMusicLabel: z.string().max(100).nullable().optional(),
    publicMusicUrl: safeHttpsUrlSchema.nullable().optional(),
  })
  .strict();
export type PublicTableState = z.infer<typeof publicTableStateSchema>;

export const minimalCharacterInputSchema = z.object({
  name: z.string().trim().min(1, "Enter a hero name.").max(80),
  heroicCultureLabel: z.string().trim().min(1, "Choose a Heroic Culture.").max(80),
  callingLabel: z.string().trim().min(1, "Choose a Calling.").max(80),
  distinctiveFeatures: z.array(z.string().trim().min(1).max(60)).max(6).default([]),
  bioPublic: z.string().trim().max(2000).default(""),
});
export type MinimalCharacterInput = z.infer<typeof minimalCharacterInputSchema>;

export const mapTokenUpsertSchema = z.object({
  mapId: z.string().uuid(),
  entityId: z.string().uuid().nullable().optional(),
  tokenType: tokenTypeSchema,
  label: z.string().trim().min(1).max(80),
  iconAssetId: z.string().uuid().nullable().optional(),
  normX: z.number().finite().min(0).max(1),
  normY: z.number().finite().min(0).max(1),
  hexQ: z.number().int().nullable().optional(),
  hexR: z.number().int().nullable().optional(),
  layer: tokenLayerSchema.default("party"),
  sizeUnits: z.number().positive().max(10).default(1),
  isVisibleToPlayers: z.boolean().default(true),
  zIndex: z.number().int().default(0),
});
export type MapTokenUpsert = z.infer<typeof mapTokenUpsertSchema>;

export const ephemeralTokenPreviewSchema = z.object({
  tokenId: z.string().uuid(),
  mapId: z.string().uuid(),
  normX: z.number().finite().min(0).max(1),
  normY: z.number().finite().min(0).max(1),
  sentAt: z.number().int(),
});
export type EphemeralTokenPreview = z.infer<typeof ephemeralTokenPreviewSchema>;

export const ALLOWED_IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;
export const MAX_PORTRAIT_BYTES = 2 * 1024 * 1024;
export const MAX_MAP_BYTES = 20 * 1024 * 1024;

export function sanitizeSlug(input: string): string {
  return (
    input
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 56) || "item"
  );
}
