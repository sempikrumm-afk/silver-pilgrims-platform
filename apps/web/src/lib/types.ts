import type { CampaignRole, PublicTableState, TokenLayer, TokenType, Visibility } from "@silver-pilgrims/domain";

export type TableDisplayMode = "world_atlas" | "custom_map";

export interface ExtendedPublicTableState extends PublicTableState {
  displayMode?: TableDisplayMode;
  atlasMapKey?: AtlasMapKey;
}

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
  public_table_state: ExtendedPublicTableState;
  fellowship_pool?: number;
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
  subculture_label?: string;
  calling_label: string;
  background_label?: string;
  distinctive_features: string[];
  standard_of_living?: string;
  theme?: string;
  portrait_asset_id: string | null;
  bio_public: string;
  level: number;
  wisdom_score: number;
  inspiration: number;
  exhaustion_level: number;
  shadow_temporary: number;
  shadow_scars: number;
  total_shadow: number;
  shadow_path?: string;
  shadow_flaws?: unknown[];
  fellowship_points: number;
  copper_coins?: number;
  silver_pennies?: number;
  gold_pieces?: number;
  hp_max?: number | null;
  hp_current?: number | null;
  hp_temporary?: number;
  sheet_data?: Record<string, unknown>;
  pending_changes?: Record<string, unknown> | null;
  is_miserable?: boolean;
  is_anguished?: boolean;
  status: string;
  is_company_member: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CampaignEventRow {
  id: string;
  campaign_id: string;
  actor_user_id: string | null;
  actor_name: string;
  event_type: string;
  visibility: Visibility;
  payload: Record<string, unknown>;
  created_at: string;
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

export type AtlasMapKey = "world" | "dolAmroth";

export interface AtlasPlaceRecord {
  id: string;
  campaign_id: string;
  map_key: AtlasMapKey;
  built_in_key: string | null;
  name: string;
  category: string;
  location_type: string | null;
  safe_haven_status: string | null;
  canon_status: string;
  x: number | null;
  y: number | null;
  hex_q: number | null;
  hex_r: number | null;
  description: string;
  visibility: Visibility;
  is_hidden_built_in: boolean;
  target_map: string | null;
  image_url?: string | null;
  reference_map_url: string | null;
  reference_map_title: string | null;
  google_doc_url: string | null;
  google_doc_title: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AtlasPlacePrivateNoteRecord {
  campaign_id: string;
  place_id: string;
  loremaster_notes: string;
  updated_at: string;
}

export interface AtlasCompanyPositionRecord {
  campaign_id: string;
  map_key: AtlasMapKey;
  label: string;
  x: number;
  y: number;
  hex_q: number | null;
  hex_r: number | null;
  is_visible_to_players: boolean;
  updated_by: string | null;
  updated_at: string;
}

export interface MergedAtlasPlace {
  name: string;
  category: string;
  x: number | null;
  y: number | null;
  description: string;
  canonStatus?: string;
  locationType?: string;
  safeHavenStatus?: string;
  targetMap?: string;
  imageUrl?: string;
  referenceMapUrl?: string;
  referenceMapTitle?: string;
  googleDocUrl?: string;
  googleDocTitle?: string;
  calibrationSample?: unknown;
  dbId?: string;
  builtInKey?: string | null;
  hexQ?: number | null;
  hexR?: number | null;
  visibility: Visibility;
  isOverride?: boolean;
  isCustom?: boolean;
  loremasterNotes?: string;
}
