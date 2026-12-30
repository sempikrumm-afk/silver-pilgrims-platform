import type { CampaignRole, PublicTableState, TokenLayer, TokenType, Visibility } from "@silver-pilgrims/domain";

export interface CampaignRow {
  id: string;
  slug: string;
  name: string;
  lotr_rules_version: string;
  description: string;
  invite_enabled: boolean;
  invite_updated_at?: string | null;
  table_display_enabled?: boolean;
  table_display_token_version?: number;
  table_display_rotated_at?: string | null;
  active_map_id: string | null;
  public_table_state: PublicTableState;
  created_by: string;
  created_at: string;
}

export interface MembershipRow {
  id: string;
  campaign_id: string;
  user_id: string;
  role: CampaignRole;
  campaigns?: CampaignRow;
}

export interface OptionCatalogRow {
  id: string;
  option_type: "heroic_culture" | "calling" | "distinctive_feature";
  code: string;
  label: string;
  source_origin: "official_reference" | "campaign_original" | "adapted_supplementary";
  source_citation: string;
}

export interface AssetRow {
  id: string;
  campaign_id: string;
  bucket: string;
  storage_path: string;
  mime_type: string;
  byte_size: number;
  width_px: number | null;
  height_px: number | null;
  visibility: Visibility;
}

export interface MapRow {
  id: string;
  campaign_id: string;
  slug: string;
  title: string;
  subtitle: string;
  intro: string;
  image_asset_id: string;
  map_type: "world" | "regional" | "settlement" | "dungeon" | "tactical";
  visibility: Visibility;
}

export interface CharacterRow {
  id: string;
  campaign_id: string;
  owner_user_id: string;
  name: string;
  heroic_culture_label: string;
  calling_label: string;
  distinctive_features: string[];
  portrait_asset_id: string | null;
  bio_public: string;
  level: number;
  wisdom_score: number;
  inspiration: number;
  exhaustion_level: number;
  shadow_temporary: number;
  shadow_scars: number;
  total_shadow: number;
  fellowship_points: number;
  is_miserable?: boolean;
  is_anguished?: boolean;
  status: string;
  is_company_member: boolean;
}

export interface MapTokenRow {
  id: string;
  campaign_id: string;
  map_id: string;
  entity_id: string | null;
  token_type: TokenType;
  label: string;
  icon_asset_id: string | null;
  norm_x: number;
  norm_y: number;
  layer: TokenLayer;
  size_units: number;
  is_visible_to_players: boolean;
  z_index: number;
}

export interface DisplayDeviceRow {
  id: string;
  campaign_id: string;
  name: string;
  paired_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  last_seen_at: string | null;
  device_kind?: "capability_url" | "paired_legacy";
  token_version?: number;
  created_at: string;
}
