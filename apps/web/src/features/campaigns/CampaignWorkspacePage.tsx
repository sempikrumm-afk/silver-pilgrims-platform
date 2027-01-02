import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { inviteCodeSchema, type NormalizedPoint } from "@silver-pilgrims/domain";
import { supabase } from "../../lib/supabase";
import { deleteAssetBestEffort, getSignedAssetUrls, uploadMapAsset, uploadPortraitAsset } from "../../lib/storage";
import { extractEdgeFunctionError, generateReadableInviteCode } from "../../lib/errors";
import { preparePortraitFile } from "../../lib/portrait";
import {
  exportCampaignBackupZip,
  restoreBackupIntoNewCampaign,
  verifyBackupZip,
  type BackupVerificationResult,
} from "../../lib/backup";
import type {
  AssetRow,
  AtlasMapKey,
  CampaignRow,
  CharacterRow,
  DisplayDeviceRow,
  ExtendedPublicTableState,
  MapRow,
  MapTokenRow,
} from "../../lib/types";
import type { CharacterRoute } from "../../app/App";
import { MapCanvas } from "../../components/MapCanvas";
import { AtlasPrototypePage } from "../atlas-prototype/AtlasPrototypePage";
import { CharacterCreatorView } from "../characters/CharacterCreatorView";
import { CharacterSheetView } from "../characters/CharacterSheetView";
import {
  CampaignSectionNav,
  isPlayerSafeSection,
  type CampaignSectionKey,
} from "./console-foundation/CampaignSectionNav";
import { hasLoremasterConsoleAccess, type CampaignMemberRole } from "./console-foundation/console-access";
import "./console-foundation/console-layout.css";

interface CampaignWorkspacePageProps {
  slug: string;
  userId: string;
  userEmail: string;
  userDisplayName: string;
  activeSection: CampaignSectionKey;
  characterRoute?: CharacterRoute;
  onSelectSection: (section: CampaignSectionKey) => void;
  onOpenCharacterCreator: () => void;
  onOpenCharacterSheet: (characterId: string) => void;
  onEditCharacterChoices: (characterId: string) => void;
  onBack: () => void;
}

const plannedSectionContent: Partial<Record<CampaignSectionKey, { title: string; description: string }>> = {
  journeys: {
    title: "Journeys",
    description: "Journey planning and active-Journey state are not available yet.",
  },
  councils: {
    title: "Councils",
    description: "Council scenes and social challenge tools are planned.",
  },
  workshop: {
    title: "Workshop",
    description: "Reusable campaign content and Workshop tools are planned.",
  },
  encounters: {
    title: "Encounters",
    description: "Encounter preparation and combat tools are planned.",
  },
  chronicle: {
    title: "Chronicle",
    description: "Campaign history and session records are planned.",
  },
};

export function CampaignWorkspacePage({
  slug,
  userId,
  userEmail,
  userDisplayName,
  activeSection: requestedSection,
  characterRoute,
  onSelectSection,
  onOpenCharacterCreator,
  onOpenCharacterSheet,
  onEditCharacterChoices,
  onBack,
}: CampaignWorkspacePageProps) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [activeTableTab, setActiveTableTab] = useState<"map" | "displays" | "backups">("map");

  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingCharId, setReplacingCharId] = useState<string | null>(null);

  // LM controls
  const [inviteInput, setInviteInput] = useState("");
  const [lastSavedInvite, setLastSavedInvite] = useState<string | null>(null);
  const [inviteStatus, setInviteStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [selectedNoteCharId, setSelectedNoteCharId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [placingTarget, setPlacingTarget] = useState<{ kind: "company" } | { kind: "character"; character: CharacterRow } | null>(null);
  const [latestTvUrl, setLatestTvUrl] = useState<string | null>(null);
  const [tvStatus, setTvStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);

  // Backup / Restore state
  const [backupProgress, setBackupProgress] = useState<string | null>(null);
  const [backupStatus, setBackupStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [verifiedRestore, setVerifiedRestore] = useState<BackupVerificationResult | null>(null);
  const [restoreName, setRestoreName] = useState("");

  // Ephemeral drag previews (non-authoritative)
  const [previewPositions, setPreviewPositions] = useState<Map<string, NormalizedPoint>>(new Map());
  const [atlasRefreshSignal, setAtlasRefreshSignal] = useState(0);
  const membersChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const tvChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const lmChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const { data: campaign, isLoading: campLoading } = useQuery({
    queryKey: ["campaign", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select(
          "id, slug, name, lotr_rules_version, description, invite_enabled, invite_updated_at, table_display_enabled, table_display_token_version, table_display_rotated_at, active_map_id, public_table_state, created_by, created_at",
        )
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data as CampaignRow;
    },
  });

  const campaignId = campaign?.id;
  const tvVersion = campaign?.table_display_token_version ?? 1;
  const tvEnabled = Boolean(campaign?.table_display_enabled);

  const { data: myRole } = useQuery({
    queryKey: ["membership-role", campaignId, userId],
    enabled: Boolean(campaignId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_members")
        .select("role")
        .eq("campaign_id", campaignId!)
        .eq("user_id", userId)
        .single();
      if (error) throw error;
      return data.role as CampaignMemberRole;
    },
  });

  const isLm = hasLoremasterConsoleAccess(myRole);
  const activeSection: CampaignSectionKey =
    isLm || isPlayerSafeSection(requestedSection) ? requestedSection : "company";

  const { data: characters = [] } = useQuery({
    queryKey: ["characters", campaignId],
    enabled: Boolean(campaignId),
    queryFn: async () => {
      const [condRes, pendingRes] = await Promise.all([
        supabase
          .from("characters_with_conditions")
          .select(
            "id, campaign_id, owner_user_id, name, heroic_culture_label, calling_label, distinctive_features, portrait_asset_id, bio_public, level, wisdom_score, inspiration, exhaustion_level, shadow_temporary, shadow_scars, total_shadow, fellowship_points, is_miserable, is_anguished, status, is_company_member",
          )
          .eq("campaign_id", campaignId!)
          .order("created_at"),
        supabase
          .from("characters")
          .select("id, pending_changes")
          .eq("campaign_id", campaignId!),
      ]);
      if (condRes.error) throw condRes.error;
      if (pendingRes.error) throw pendingRes.error;
      const pendingById = new Map<string, Record<string, unknown> | null>();
      for (const row of pendingRes.data ?? []) {
        pendingById.set(
          row.id as string,
          (row.pending_changes as Record<string, unknown> | null) ?? null,
        );
      }
      return (condRes.data ?? []).map((row) => ({
        ...(row as CharacterRow),
        pending_changes: pendingById.get(row.id as string) ?? null,
      }));
    },
  });

  const { data: maps = [] } = useQuery({
    queryKey: ["maps", campaignId],
    enabled: Boolean(campaignId),
    queryFn: async () => {
      const { data, error } = await supabase.from("maps").select("*").eq("campaign_id", campaignId!).order("sort_order");
      if (error) throw error;
      return (data ?? []) as MapRow[];
    },
  });

  const activeMap = useMemo(
    () => maps.find((m) => m.id === campaign?.active_map_id) ?? maps[0] ?? null,
    [maps, campaign?.active_map_id],
  );

  const { data: tokens = [] } = useQuery({
    queryKey: ["map-tokens", campaignId, activeMap?.id],
    enabled: Boolean(campaignId && activeMap?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("map_tokens")
        .select("*")
        .eq("campaign_id", campaignId!)
        .eq("map_id", activeMap!.id)
        .order("z_index");
      if (error) throw error;
      return (data ?? []) as MapTokenRow[];
    },
  });

  const { data: assets = [] } = useQuery({
    queryKey: ["assets", campaignId],
    enabled: Boolean(campaignId),
    queryFn: async () => {
      const { data, error } = await supabase.from("assets").select("*").eq("campaign_id", campaignId!);
      if (error) throw error;
      return (data ?? []) as AssetRow[];
    },
  });

  const { data: assetUrls = new Map<string, string>(), error: assetSignError } = useQuery({
    queryKey: ["asset-urls", campaignId, assets.map((a) => a.id).join(",")],
    enabled: assets.length > 0,
    staleTime: 10 * 60 * 1000,
    queryFn: () => getSignedAssetUrls(assets),
  });

  const { data: devices = [] } = useQuery({
    queryKey: ["display-devices", campaignId],
    enabled: Boolean(campaignId && isLm),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("display_devices")
        .select("id, campaign_id, name, paired_at, expires_at, revoked_at, last_seen_at, device_kind, token_version, created_at")
        .eq("campaign_id", campaignId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as DisplayDeviceRow[];
    },
  });

  // Authoritative Realtime Postgres Changes + separated private Broadcast channels:
  //   - campaign:<cid>        -> permanent members (LM & Players), unaffected by TV link rotation
  //   - table:<cid>:v<ver>    -> active TV displays at exact current token_version (dead on rotate)
  //   - lm:<cid>              -> Loremaster-only (hidden token drag previews)
  useEffect(() => {
    if (!campaignId) return;

    const dbChannel = supabase
      .channel(`db:${campaignId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "characters", filter: `campaign_id=eq.${campaignId}` }, () => {
        qc.invalidateQueries({ queryKey: ["characters", campaignId] });
        qc.invalidateQueries({ queryKey: ["assets", campaignId] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "map_tokens", filter: `campaign_id=eq.${campaignId}` }, () => {
        qc.invalidateQueries({ queryKey: ["map-tokens", campaignId] });
        qc.invalidateQueries({ queryKey: ["assets", campaignId] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "maps", filter: `campaign_id=eq.${campaignId}` }, () => {
        qc.invalidateQueries({ queryKey: ["maps", campaignId] });
        qc.invalidateQueries({ queryKey: ["assets", campaignId] });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "campaigns", filter: `id=eq.${campaignId}` }, () => {
        qc.invalidateQueries({ queryKey: ["campaign", slug] });
        qc.invalidateQueries({ queryKey: ["maps", campaignId] });
        qc.invalidateQueries({ queryKey: ["assets", campaignId] });
      })
      .subscribe();

    const membersBc = supabase.channel(`campaign:${campaignId}`, { config: { private: true } });
    membersBc
      .on("broadcast", { event: "token:preview" }, ({ payload }) => {
        if (!payload?.tokenId) return;
        setPreviewPositions((prev) => {
          const next = new Map(prev);
          next.set(payload.tokenId, { normX: payload.normX, normY: payload.normY });
          return next;
        });
      })
      .on("broadcast", { event: "token:preview_end" }, ({ payload }) => {
        if (!payload?.tokenId) return;
        setPreviewPositions((prev) => {
          const next = new Map(prev);
          next.delete(payload.tokenId);
          return next;
        });
      })
      .on("broadcast", { event: "tokens:changed" }, () => {
        qc.invalidateQueries({ queryKey: ["map-tokens", campaignId] });
      })
      .on("broadcast", { event: "atlas:changed" }, () => {
        setAtlasRefreshSignal((n) => n + 1);
      })
      .subscribe();
    membersChannelRef.current = membersBc;

    let tvBc: ReturnType<typeof supabase.channel> | null = null;
    if (isLm && tvEnabled) {
      tvBc = supabase.channel(`table:${campaignId}:v${tvVersion}`, { config: { private: true } });
      tvBc.subscribe();
      tvChannelRef.current = tvBc;
    } else {
      tvChannelRef.current = null;
    }

    let lmBc: ReturnType<typeof supabase.channel> | null = null;
    if (isLm) {
      lmBc = supabase.channel(`lm:${campaignId}`, { config: { private: true } });
      lmBc.subscribe();
      lmChannelRef.current = lmBc;
    }

    return () => {
      supabase.removeChannel(dbChannel);
      supabase.removeChannel(membersBc);
      if (tvBc) supabase.removeChannel(tvBc);
      if (lmBc) supabase.removeChannel(lmBc);
      membersChannelRef.current = null;
      tvChannelRef.current = null;
      lmChannelRef.current = null;
    };
  }, [campaignId, slug, isLm, tvEnabled, tvVersion, qc]);

  function broadcastPublicEvent(event: string, payload: Record<string, unknown>) {
    membersChannelRef.current?.send({ type: "broadcast", event, payload });
    // Only send to the CURRENT active TV version topic (old revoked versions stay completely silent!).
    tvChannelRef.current?.send({ type: "broadcast", event, payload });
  }

  const notifyAtlasChanged = useCallback((mapKey: AtlasMapKey) => {
    membersChannelRef.current?.send({
      type: "broadcast",
      event: "atlas:changed",
      payload: { mapKey },
    });
    tvChannelRef.current?.send({
      type: "broadcast",
      event: "atlas:changed",
      payload: { mapKey },
    });
  }, []);

  async function handleSetTableDisplay(patch: Partial<ExtendedPublicTableState>, label: string) {
    if (!campaign || !isLm) return;
    setTvStatus(null);
    const nextState: ExtendedPublicTableState = {
      ...(campaign.public_table_state ?? {}),
      ...patch,
    };
    const { error } = await supabase
      .from("campaigns")
      .update({ public_table_state: nextState })
      .eq("id", campaign.id);
    if (error) {
      setTvStatus({ kind: "error", text: error.message });
      return;
    }
    await qc.invalidateQueries({ queryKey: ["campaign", slug] });
    notifyAtlasChanged(nextState.atlasMapKey === "dolAmroth" ? "dolAmroth" : "world");
    setTvStatus({ kind: "ok", text: label });
  }

  async function handleReplacePortraitSelected(file: File | null) {
    const targetId = replacingCharId;
    setReplacingCharId(null);
    if (replaceInputRef.current) replaceInputRef.current.value = "";
    if (!file || !targetId || !campaignId) return;

    setStatus(null);
    let uploaded: AssetRow | null = null;
    try {
      const prepared = await preparePortraitFile(file);
      URL.revokeObjectURL(prepared.previewUrl);
      uploaded = await uploadPortraitAsset({ campaignId, userId, file: prepared.file });
      const { error } = await supabase.rpc("set_character_portrait", {
        p_character_id: targetId,
        p_portrait_asset_id: uploaded.id,
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["characters", campaignId] });
      await qc.invalidateQueries({ queryKey: ["assets", campaignId] });
      await qc.invalidateQueries({ queryKey: ["map-tokens", campaignId] });
      broadcastPublicEvent("tokens:changed", { sentAt: Date.now() });
      setStatus({ kind: "ok", text: "Character portrait updated (roster & map token synced)." });
    } catch (err) {
      if (uploaded) await deleteAssetBestEffort(uploaded).catch(() => {});
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not update portrait." });
    }
  }

  async function handleRemovePortrait(char: CharacterRow) {
    setStatus(null);
    const { error } = await supabase.rpc("set_character_portrait", {
      p_character_id: char.id,
      p_portrait_asset_id: null,
    });
    if (error) {
      setStatus({ kind: "error", text: error.message });
      return;
    }
    await qc.invalidateQueries({ queryKey: ["characters", campaignId] });
    await qc.invalidateQueries({ queryKey: ["map-tokens", campaignId] });
    broadcastPublicEvent("tokens:changed", { sentAt: Date.now() });
    setStatus({ kind: "ok", text: `Removed portrait for ${char.name}.` });
  }

  async function handleSpendInspiration(char: CharacterRow) {
    setStatus(null);
    try {
      const { error } = await supabase.rpc("action_spend_inspiration", {
        p_character_id: char.id,
        p_reason: "Player-initiated spend from Company roster",
      });
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["characters", campaignId] });
      setStatus({ kind: "ok", text: `${char.name} spent 1 Inspiration (logged in audit trail).` });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not spend Inspiration." });
    }
  }

  async function handleGrantInspiration(char: CharacterRow) {
    if (!isLm) return;
    const { error } = await supabase.from("characters").update({ inspiration: char.inspiration + 1 }).eq("id", char.id);
    if (error) setStatus({ kind: "error", text: error.message });
    else qc.invalidateQueries({ queryKey: ["characters", campaignId] });
  }

  async function openPrivateNotes(charId: string) {
    if (!campaignId || !isLm) return;
    setSelectedNoteCharId(charId);
    const { data } = await supabase
      .from("character_private_notes")
      .select("loremaster_notes")
      .eq("campaign_id", campaignId)
      .eq("character_id", charId)
      .maybeSingle();
    setNoteDraft(data?.loremaster_notes ?? "");
  }

  async function savePrivateNotes() {
    if (!campaignId || !selectedNoteCharId || !isLm) return;
    const { error } = await supabase.from("character_private_notes").upsert({
      campaign_id: campaignId,
      character_id: selectedNoteCharId,
      loremaster_notes: noteDraft,
    });
    if (error) setStatus({ kind: "error", text: error.message });
    else setStatus({ kind: "ok", text: "Private Loremaster note saved (blocked from players & TVs by RLS)." });
  }

  async function handleUploadMap(file: File | undefined) {
    if (!file || !campaignId || !isLm) return;
    try {
      const title = file.name.replace(/\.[^.]+$/, "") || "Middle-earth";
      const { asset } = await uploadMapAsset({ campaignId, userId, title, file });
      const { data: mapRow, error } = await supabase
        .from("maps")
        .insert({
          campaign_id: campaignId,
          slug: `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now().toString(36)}`,
          title,
          image_asset_id: asset.id,
          map_type: "world",
          visibility: "campaign",
        })
        .select("*")
        .single();
      if (error) throw error;
      await supabase.from("campaigns").update({ active_map_id: mapRow.id }).eq("id", campaignId);
      await qc.invalidateQueries({ queryKey: ["campaign", slug] });
      await qc.invalidateQueries({ queryKey: ["maps", campaignId] });
      await qc.invalidateQueries({ queryKey: ["assets", campaignId] });
      setStatus({ kind: "ok", text: `Uploaded map "${title}" and set as active Table Display map.` });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not upload map." });
    }
  }

  async function handlePlaceTokenAt(pos: NormalizedPoint) {
    if (!placingTarget || !campaignId || !activeMap || !isLm) return;
    try {
      const payload: {
        campaign_id: string;
        map_id: string;
        entity_id: string | null;
        token_type: "company" | "character";
        label: string;
        icon_asset_id: string | null;
        norm_x: number;
        norm_y: number;
        layer: "world" | "party";
        is_visible_to_players: boolean;
        z_index: number;
      } =
        placingTarget.kind === "company"
          ? {
              campaign_id: campaignId,
              map_id: activeMap.id,
              entity_id: null,
              token_type: "company",
              label: "The Silver Pilgrims",
              icon_asset_id: null,
              norm_x: pos.normX,
              norm_y: pos.normY,
              layer: "world",
              is_visible_to_players: true,
              z_index: 50,
            }
          : {
              campaign_id: campaignId,
              map_id: activeMap.id,
              entity_id: placingTarget.character.id,
              token_type: "character",
              label: placingTarget.character.name,
              icon_asset_id: placingTarget.character.portrait_asset_id,
              norm_x: pos.normX,
              norm_y: pos.normY,
              layer: "party",
              is_visible_to_players: true,
              z_index: 100,
            };

      const { error } = await supabase.from("map_tokens").insert(payload);
      if (error) throw error;
      setPlacingTarget(null);
      broadcastPublicEvent("tokens:changed", { sentAt: Date.now() });
      await qc.invalidateQueries({ queryKey: ["map-tokens", campaignId, activeMap.id] });
      setStatus({ kind: "ok", text: `Placed "${payload.label}" at normalized (${pos.normX.toFixed(3)}, ${pos.normY.toFixed(3)}).` });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not place token." });
    }
  }

  function handleDragPreview(token: MapTokenRow, pos: NormalizedPoint) {
    const payload = { tokenId: token.id, mapId: token.map_id, normX: pos.normX, normY: pos.normY, sentAt: Date.now() };
    if (token.is_visible_to_players) broadcastPublicEvent("token:preview", payload);
    else lmChannelRef.current?.send({ type: "broadcast", event: "token:preview", payload });
  }

  async function handleMoveCommit(token: MapTokenRow, pos: NormalizedPoint) {
    const endPayload = { tokenId: token.id };
    if (token.is_visible_to_players) broadcastPublicEvent("token:preview_end", endPayload);
    else lmChannelRef.current?.send({ type: "broadcast", event: "token:preview_end", payload: endPayload });
    const { error } = await supabase
      .from("map_tokens")
      .update({ norm_x: pos.normX, norm_y: pos.normY, updated_by: userId })
      .eq("id", token.id);
    if (error) setStatus({ kind: "error", text: error.message });
    else qc.invalidateQueries({ queryKey: ["map-tokens", campaignId, token.map_id] });
  }

  async function toggleTokenVisibility(token: MapTokenRow) {
    const { error } = await supabase
      .from("map_tokens")
      .update({ is_visible_to_players: !token.is_visible_to_players, updated_by: userId })
      .eq("id", token.id);
    if (error) setStatus({ kind: "error", text: error.message });
    else {
      // Zero-data invalidation ping: Postgres RLS suppresses UPDATE events when a row becomes hidden.
      broadcastPublicEvent("tokens:changed", { sentAt: Date.now() });
      qc.invalidateQueries({ queryKey: ["map-tokens", campaignId, token.map_id] });
    }
  }

  async function deleteToken(token: MapTokenRow) {
    const { error } = await supabase.from("map_tokens").delete().eq("id", token.id);
    if (error) setStatus({ kind: "error", text: error.message });
    else {
      broadcastPublicEvent("tokens:changed", { sentAt: Date.now() });
      qc.invalidateQueries({ queryKey: ["map-tokens", campaignId, token.map_id] });
    }
  }

  // Fixed Invite Code workflow (never silently disables invites on short input!)
  async function handleSaveInviteCode(rawOverride?: string) {
    if (!campaignId) return;
    setInviteStatus(null);
    const parsed = inviteCodeSchema.safeParse(rawOverride ?? inviteInput);
    if (!parsed.success) {
      setInviteStatus({ kind: "error", text: parsed.error.issues[0]?.message ?? "Invite code must be at least 6 characters." });
      return;
    }
    const { error } = await supabase.rpc("set_campaign_invite_code", {
      p_campaign_id: campaignId,
      p_code: parsed.data,
      p_enabled: true,
    });
    if (error) {
      setInviteStatus({ kind: "error", text: error.message });
      return;
    }
    setInviteInput(parsed.data);
    setLastSavedInvite(parsed.data);
    await qc.invalidateQueries({ queryKey: ["campaign", slug] });
    setInviteStatus({ kind: "ok", text: `Invites enabled with code ${parsed.data}.` });
  }

  async function handleDisableInvites() {
    if (!campaignId) return;
    setInviteStatus(null);
    const { error } = await supabase.rpc("set_campaign_invite_code", {
      p_campaign_id: campaignId,
      p_code: "",
      p_enabled: false,
    });
    if (error) {
      setInviteStatus({ kind: "error", text: error.message });
      return;
    }
    setLastSavedInvite(null);
    setInviteInput("");
    await qc.invalidateQueries({ queryKey: ["campaign", slug] });
    setInviteStatus({ kind: "ok", text: "Campaign invites disabled." });
  }

  async function copyText(label: string, text: string, target: "invite" | "tv") {
    try {
      await navigator.clipboard.writeText(text);
      const setter = target === "invite" ? setInviteStatus : setTvStatus;
      setter({ kind: "ok", text: `${label} copied to clipboard.` });
    } catch {
      const setter = target === "invite" ? setInviteStatus : setTvStatus;
      setter({ kind: "error", text: "Clipboard copy blocked by browser; select and copy the text manually." });
    }
  }

  async function handleRotateTvLink(disable = false) {
    if (!campaignId) return;
    setTvStatus(null);
    const { data, error } = await supabase.functions.invoke("tv-rotate-link", {
      body: { campaignId, disable },
    });
    if (error || data?.error) {
      setTvStatus({ kind: "error", text: await extractEdgeFunctionError(error, data, "Could not update Table Display link.") });
      return;
    }
    const fullUrl = data.tvUrlPath ? `${window.location.origin}${data.tvUrlPath}` : null;
    setLatestTvUrl(fullUrl);
    await qc.invalidateQueries({ queryKey: ["campaign", slug] });
    await qc.invalidateQueries({ queryKey: ["display-devices", campaignId] });
    setTvStatus({
      kind: "ok",
      text: disable
        ? `Table Display disabled (${data.revokedDevices ?? 0} session(s) revoked immediately).`
        : `New TV link active (v${data.tokenVersion}). ${data.revokedDevices ?? 0} prior session(s) invalidated immediately.`,
    });
  }

  async function handleRevokeDevice(deviceId: string) {
    setTvStatus(null);
    const { data, error } = await supabase.functions.invoke("display-revoke", { body: { deviceId } });
    if (error || data?.error) {
      setTvStatus({ kind: "error", text: await extractEdgeFunctionError(error, data, "Could not revoke display.") });
      return;
    }
    setTvStatus({ kind: "ok", text: "Display session revoked immediately." });
    qc.invalidateQueries({ queryKey: ["display-devices", campaignId] });
  }

  async function handleExportBackup() {
    if (!campaignId) return;
    setBackupStatus(null);
    setBackupProgress("Preparing backup…");
    try {
      const { blob, filename, manifest } = await exportCampaignBackupZip(campaignId, setBackupProgress);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setBackupStatus({
        kind: "ok",
        text: `Exported ${filename} (${manifest.assets.length} asset(s), SHA-256 ${manifest.archive_digest_sha256.slice(0, 12)}…).`,
      });
    } catch (err) {
      setBackupStatus({ kind: "error", text: err instanceof Error ? err.message : "Backup export failed." });
    } finally {
      setBackupProgress(null);
    }
  }

  async function handleSelectRestoreFile(file: File | null) {
    setBackupStatus(null);
    setVerifiedRestore(null);
    if (!file) return;
    setBackupProgress("Verifying archive integrity & SHA-256 checksums…");
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const verified = await verifyBackupZip(bytes);
      setVerifiedRestore(verified);
      setRestoreName(`${verified.manifest.source_campaign.name} (Restored)`);
      setBackupStatus({
        kind: "ok",
        text: `Verified ${verified.manifest.format}: ${verified.manifest.assets.length} binary asset(s) & all table digests match.`,
      });
    } catch (err) {
      setBackupStatus({ kind: "error", text: err instanceof Error ? err.message : "Archive failed verification." });
    } finally {
      setBackupProgress(null);
    }
  }

  async function handleConfirmRestore() {
    if (!verifiedRestore) return;
    setBackupStatus(null);
    setBackupProgress("Restoring backup into a new campaign…");
    try {
      const result = await restoreBackupIntoNewCampaign({
        verified: verifiedRestore,
        userId,
        nameOverride: restoreName,
        onProgress: setBackupProgress,
      });
      setVerifiedRestore(null);
      await qc.invalidateQueries({ queryKey: ["memberships"] });
      setBackupStatus({
        kind: "ok",
        text: `Restored "${result.name}" (${result.restoredCharacters} hero(es), ${result.restoredAssets} asset(s)). Return to Campaigns to open it.`,
      });
    } catch (err) {
      setBackupStatus({ kind: "error", text: err instanceof Error ? err.message : "Restore failed; partial uploads cleaned up." });
    } finally {
      setBackupProgress(null);
    }
  }

  if (campLoading) return <div className="page-container muted">Loading campaign…</div>;
  if (!campaign) return <div className="page-container"><p className="muted">Campaign not found or access denied.</p><button onClick={onBack}>← Back to Hub</button></div>;

  const activeMapUrl = activeMap ? assetUrls.get(activeMap.image_asset_id) ?? null : null;
  const activeShareInvite = lastSavedInvite ? `${window.location.origin}/join?code=${encodeURIComponent(lastSavedInvite)}` : null;
  const myOwnedCount = characters.filter((c) => c.owner_user_id === userId).length;
  const atPlayerCap = !isLm && myOwnedCount >= 6;
  const invalidateCharacters = () => {
    if (campaignId) void qc.invalidateQueries({ queryKey: ["characters", campaignId] });
  };
  const backToCompanyRoster = () => {
    invalidateCharacters();
    onSelectSection("company");
  };

  return (
    <div>
      {/* Hidden file input reused for replacing any existing hero's portrait */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        style={{ display: "none" }}
        onChange={(e) => void handleReplacePortraitSelected(e.target.files?.[0] ?? null)}
      />

      <header className="topbar">
        <div>
          <div className="eyebrow">
            {isLm ? "Loremaster Console" : "Player Portal"} · LOTR Roleplaying 5E v{campaign.lotr_rules_version}
          </div>
          <h1>{campaign.name}</h1>
        </div>
        <div className="row">
          <span className="badge">{myRole ?? "member"}</span>
          <button type="button" onClick={onBack}>← Campaigns</button>
        </div>
      </header>

      <div className="console-shell">
        <CampaignSectionNav
          activeSection={characterRoute ? "company" : activeSection}
          onSelect={onSelectSection}
          isLoremaster={isLm}
        />

        {characterRoute ? (
          <main className="console-character-panel">
            {!campaignId || !myRole ? (
              <div className="page-container muted">Loading character workspace…</div>
            ) : characterRoute.mode === "sheet" ? (
              <CharacterSheetView
                campaignId={campaignId}
                userId={userId}
                userEmail={userEmail}
                displayName={userDisplayName}
                role={myRole}
                characterId={characterRoute.characterId}
                onEditChoices={(id) => onEditCharacterChoices(id)}
                onBackToCompany={backToCompanyRoster}
                onDataChanged={invalidateCharacters}
              />
            ) : (
              <CharacterCreatorView
                campaignId={campaignId}
                userId={userId}
                userEmail={userEmail}
                displayName={userDisplayName}
                role={myRole}
                characterId={characterRoute.mode === "edit" ? characterRoute.characterId : null}
                editMode={characterRoute.mode === "edit"}
                onOpenSheet={(id) => {
                  invalidateCharacters();
                  onOpenCharacterSheet(id);
                }}
                onBackToCompany={backToCompanyRoster}
                onDataChanged={invalidateCharacters}
              />
            )}
          </main>
        ) : activeSection === "world-atlas" ? (
          <main className="console-atlas-panel">
            <AtlasPrototypePage
              embedded
              campaignId={campaignId}
              isLoremaster={isLm}
              tokenVersion={tvVersion}
              atlasRefreshSignal={atlasRefreshSignal}
              onAtlasChanged={notifyAtlasChanged}
              onPushMapToTv={
                isLm
                  ? (mapKey) =>
                      void handleSetTableDisplay(
                        { displayMode: "world_atlas", atlasMapKey: mapKey },
                        mapKey === "dolAmroth"
                          ? "Table Display switched to Dol Amroth."
                          : "Table Display switched to World Map.",
                      )
                  : undefined
              }
              tvDisplayMapKey={
                (campaign.public_table_state?.displayMode ?? "world_atlas") === "world_atlas"
                  ? campaign.public_table_state?.atlasMapKey === "dolAmroth"
                    ? "dolAmroth"
                    : "world"
                  : null
              }
            />
          </main>
        ) : plannedSectionContent[activeSection] ? (
          <main className="console-placeholder-panel">
            <section className="card stack">
              <div className="eyebrow">Planned section</div>
              <h2>{plannedSectionContent[activeSection]?.title}</h2>
              <p className="muted">{plannedSectionContent[activeSection]?.description}</p>
              <p className="muted">This Stage 1 foundation does not add functionality here.</p>
            </section>
          </main>
        ) : (
        <div className="workspace-layout console-detail-layout">
        <aside className="workspace-sidebar stack">
          {status && <div className={`status-banner ${status.kind}`}>{status.text}</div>}
          {assetSignError && (
            <div className="status-banner error">
              Image loading error: {assetSignError instanceof Error ? assetSignError.message : "Could not sign asset URLs."}
            </div>
          )}

          {isLm && activeSection === "table-display" && (
            <div className="row" role="group" aria-label="Table Display tools">
              <button
                type="button"
                className={activeTableTab === "map" ? "primary small" : "small"}
                aria-pressed={activeTableTab === "map"}
                onClick={() => setActiveTableTab("map")}
              >
                Map &amp; Tokens
              </button>
              <button
                type="button"
                className={activeTableTab === "displays" ? "primary small" : "small"}
                aria-pressed={activeTableTab === "displays"}
                onClick={() => setActiveTableTab("displays")}
              >
                TV &amp; Invites
              </button>
              <button
                type="button"
                className={activeTableTab === "backups" ? "primary small" : "small"}
                aria-pressed={activeTableTab === "backups"}
                onClick={() => setActiveTableTab("backups")}
              >
                Backups
              </button>
            </div>
          )}

          {(!isLm || activeSection === "company") && (
            <div className="stack">
              <section className="card stack">
                <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
                  <h3 style={{ margin: 0 }}>Company Roster ({characters.length})</h3>
                  {!isLm && <span className="badge">{myOwnedCount} / 6</span>}
                </div>
                <button
                  type="button"
                  className="primary"
                  disabled={atPlayerCap}
                  title={atPlayerCap ? "You have reached the 6-character limit for this campaign." : "Launch the full LOTR 5E character creator"}
                  onClick={onOpenCharacterCreator}
                >
                  + Create LOTR 5E Hero
                </button>
                {atPlayerCap && (
                  <p className="muted" style={{ margin: 0 }}>
                    You already own 6 characters in this campaign (maximum reached).
                  </p>
                )}
                {characters.length === 0 ? (
                  <p className="muted">No heroes yet.</p>
                ) : (
                  characters.map((c) => {
                    const img = c.portrait_asset_id ? assetUrls.get(c.portrait_asset_id) : null;
                    const isMine = c.owner_user_id === userId;
                    const hasPending = Boolean(
                      c.pending_changes &&
                        typeof c.pending_changes === "object" &&
                        Object.keys(c.pending_changes).length > 0,
                    );
                    return (
                      <div key={c.id} className="hero-row">
                        <div className="hero-identity">
                          {img ? (
                            <img className="portrait-thumb" src={img} alt={c.name} />
                          ) : (
                            <div className="portrait-thumb">{c.name.charAt(0).toUpperCase()}</div>
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div className="row" style={{ gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                              <button
                                type="button"
                                style={{
                                  background: "none",
                                  border: 0,
                                  padding: 0,
                                  fontWeight: 700,
                                  textAlign: "left",
                                  color: "var(--gold-bright)",
                                }}
                                onClick={() => onOpenCharacterSheet(c.id)}
                              >
                                {c.name}
                              </button>
                              {hasPending && isLm && (
                                <span className="badge" data-pending-badge="lm" style={{ background: "rgba(184, 134, 48, 0.25)", border: "1px solid #d5a24a", color: "#f6d58f" }}>
                                  Pending Approval
                                </span>
                              )}
                              {hasPending && !isLm && isMine && (
                                <span className="badge" data-pending-badge="player" style={{ opacity: 0.9 }}>
                                  Pending LM Review
                                </span>
                              )}
                            </div>
                            <div className="muted">{c.heroic_culture_label} · {c.calling_label}</div>
                            <div className="muted">
                              Inspiration: {c.inspiration} · Exhaustion: {c.exhaustion_level} · Shadow: {c.total_shadow}
                              {c.is_anguished ? " (Anguished)" : c.is_miserable ? " (Miserable)" : ""}
                            </div>
                          </div>
                        </div>
                        <div className="stack" style={{ gap: 4 }}>
                          {hasPending && isLm ? (
                            <button
                              type="button"
                              className="primary small"
                              data-review-request={c.id}
                              onClick={() => onOpenCharacterSheet(c.id)}
                            >
                              Review Request
                            </button>
                          ) : (
                            <button type="button" className="primary small" onClick={() => onOpenCharacterSheet(c.id)}>
                              Open Sheet
                            </button>
                          )}
                          {(isMine || isLm) && (
                            <>
                              <button type="button" className="small" disabled={c.inspiration < 1} onClick={() => handleSpendInspiration(c)}>
                                Spend Insp.
                              </button>
                              <button
                                type="button"
                                className="small"
                                onClick={() => {
                                  setReplacingCharId(c.id);
                                  replaceInputRef.current?.click();
                                }}
                              >
                                {c.portrait_asset_id ? "Replace Art" : "Upload Art"}
                              </button>
                              {c.portrait_asset_id && (
                                <button type="button" className="small danger" onClick={() => handleRemovePortrait(c)}>
                                  Remove Art
                                </button>
                              )}
                            </>
                          )}
                          {isLm && (
                            <>
                              <button type="button" className="small" onClick={() => handleGrantInspiration(c)}>+1 Insp.</button>
                              <button type="button" className="small" onClick={() => openPrivateNotes(c.id)}>GM Notes</button>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </section>

              {isLm && selectedNoteCharId && (
                <section className="card stack">
                  <h3>Private Loremaster Notes</h3>
                  <p className="muted">Stored in <code>character_private_notes</code>. Blocked from players and Table Displays by RLS.</p>
                  <textarea value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} />
                  <div className="row">
                    <button type="button" className="primary small" onClick={savePrivateNotes}>Save Note</button>
                    <button type="button" className="small" onClick={() => setSelectedNoteCharId(null)}>Close</button>
                  </div>
                </section>
              )}
            </div>
          )}

          {isLm && activeSection === "table-display" && activeTableTab === "map" && (
            <div className="stack">
              <section className="card stack">
                <h3>Map Upload</h3>
                <p className="muted">Optional custom battle or settlement map for Table Display. Your live Middle-earth &amp; Dol Amroth atlas is always available under World Atlas.</p>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => handleUploadMap(e.target.files?.[0])} />
              </section>

              <section className="card stack">
                <h3>Place Tokens on Map</h3>
                {placingTarget && (
                  <div className="status-banner">
                    Click anywhere on the map to place <strong>{placingTarget.kind === "company" ? "The Silver Pilgrims seal" : placingTarget.character.name}</strong>.{" "}
                    <button type="button" className="small" onClick={() => setPlacingTarget(null)}>Cancel</button>
                  </div>
                )}
                <button type="button" className="small" disabled={!activeMap} onClick={() => setPlacingTarget({ kind: "company" })}>
                  + Place Company Seal (✧)
                </button>
                {characters.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="small"
                    disabled={!activeMap}
                    onClick={() => setPlacingTarget({ kind: "character", character: c })}
                  >
                    + Place {c.name}
                  </button>
                ))}
              </section>

              <section className="card stack">
                <h3>Placed Tokens ({tokens.length})</h3>
                {tokens.map((t) => (
                  <div key={t.id} className="hero-row">
                    <div>
                      <strong>{t.label}</strong>{" "}
                      <span className={`badge ${t.is_visible_to_players ? "ok" : "hidden"}`}>
                        {t.is_visible_to_players ? "Visible" : "Hidden"}
                      </span>
                      <div className="muted">norm ({t.norm_x.toFixed(3)}, {t.norm_y.toFixed(3)})</div>
                    </div>
                    <div className="row">
                      <button type="button" className="small" onClick={() => toggleTokenVisibility(t)}>
                        {t.is_visible_to_players ? "Hide" : "Show"}
                      </button>
                      <button type="button" className="small danger" onClick={() => deleteToken(t)}>Remove</button>
                    </div>
                  </div>
                ))}
              </section>
            </div>
          )}

          {isLm && activeSection === "table-display" && activeTableTab === "displays" && (
            <div className="stack">
              <section className="card stack">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3 style={{ margin: 0 }}>Campaign Invite Code</h3>
                  <span className={`badge ${campaign.invite_enabled ? "ok" : "hidden"}`}>
                    {campaign.invite_enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <p className="muted" style={{ margin: 0 }}>
                  Codes are hashed with SHA-256 in Postgres.
                  {campaign.invite_updated_at ? ` Last updated ${new Date(campaign.invite_updated_at).toLocaleString()}.` : ""}
                </p>
                {inviteStatus && <div className={`status-banner ${inviteStatus.kind}`}>{inviteStatus.text}</div>}
                <input
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value.toUpperCase())}
                  placeholder="Min 6 chars (letters, numbers, hyphens)"
                />
                <div className="row">
                  <button
                    type="button"
                    className="small"
                    onClick={() => {
                      const code = generateReadableInviteCode("SP");
                      setInviteInput(code);
                      void handleSaveInviteCode(code);
                    }}
                  >
                    Generate &amp; Enable
                  </button>
                  <button type="button" className="primary small" onClick={() => void handleSaveInviteCode()}>
                    Save Code
                  </button>
                  {campaign.invite_enabled && (
                    <button type="button" className="small danger" onClick={() => void handleDisableInvites()}>
                      Disable
                    </button>
                  )}
                </div>
                {lastSavedInvite && activeShareInvite && (
                  <div className="stack" style={{ gap: 4 }}>
                    <div className="status-banner ok">
                      <div><strong>Active code:</strong> <code>{lastSavedInvite}</code></div>
                      <div className="muted" style={{ wordBreak: "break-all" }}>Link: {activeShareInvite}</div>
                    </div>
                    <div className="row">
                      <button type="button" className="small" onClick={() => void copyText("Invite code", lastSavedInvite, "invite")}>
                        Copy Code
                      </button>
                      <button type="button" className="small" onClick={() => void copyText("Invite link", activeShareInvite, "invite")}>
                        Copy Invite Link
                      </button>
                    </div>
                  </div>
                )}
              </section>

              <section className="card stack">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3 style={{ margin: 0 }}>TV Display Mode</h3>
                  <span className="badge ok">
                    {(campaign.public_table_state?.displayMode ?? "world_atlas") === "custom_map"
                      ? "Custom Map"
                      : campaign.public_table_state?.atlasMapKey === "dolAmroth"
                        ? "Dol Amroth"
                        : "World Map"}
                  </span>
                </div>
                <p className="muted" style={{ margin: 0 }}>
                  Choose what the live Table Display shows (switches immediately without reloading the TV).
                </p>
                <div className="row" style={{ flexWrap: "wrap" }}>
                  <button
                    type="button"
                    data-tv-push="world"
                    className={
                      (campaign.public_table_state?.displayMode ?? "world_atlas") === "world_atlas" &&
                      campaign.public_table_state?.atlasMapKey !== "dolAmroth"
                        ? "primary small"
                        : "small"
                    }
                    onClick={() =>
                      void handleSetTableDisplay(
                        { displayMode: "world_atlas", atlasMapKey: "world" },
                        "Table Display switched to World Map.",
                      )
                    }
                  >
                    World Map
                  </button>
                  <button
                    type="button"
                    data-tv-push="dolAmroth"
                    className={
                      (campaign.public_table_state?.displayMode ?? "world_atlas") === "world_atlas" &&
                      campaign.public_table_state?.atlasMapKey === "dolAmroth"
                        ? "primary small"
                        : "small"
                    }
                    onClick={() =>
                      void handleSetTableDisplay(
                        { displayMode: "world_atlas", atlasMapKey: "dolAmroth" },
                        "Table Display switched to Dol Amroth.",
                      )
                    }
                  >
                    Dol Amroth
                  </button>
                  <button
                    type="button"
                    data-tv-push="custom_map"
                    disabled={!activeMap}
                    title={!activeMap ? "Upload a custom map first" : "Show uploaded custom map & tokens on TV"}
                    className={campaign.public_table_state?.displayMode === "custom_map" ? "primary small" : "small"}
                    onClick={() =>
                      void handleSetTableDisplay(
                        { displayMode: "custom_map" },
                        "Table Display switched to Custom Map.",
                      )
                    }
                  >
                    Custom Map
                  </button>
                </div>
                <label className="row" style={{ gap: 8, cursor: "pointer", fontSize: "0.85rem" }}>
                  <input
                    type="checkbox"
                    style={{ width: "auto", margin: 0 }}
                    checked={campaign.public_table_state?.showCompanySeal !== false}
                    onChange={(e) =>
                      void handleSetTableDisplay(
                        { showCompanySeal: e.target.checked },
                        e.target.checked
                          ? "Company seal enabled on TV."
                          : "Company seal hidden on TV.",
                      )
                    }
                  />
                  Show Company seal on TV
                </label>
              </section>

              <section className="card stack">
                <div className="row" style={{ justifyContent: "space-between" }}>
                  <h3 style={{ margin: 0 }}>Direct Table Display Link</h3>
                  <span className={`badge ${tvEnabled ? "ok" : "hidden"}`}>
                    {tvEnabled ? `Active · v${tvVersion}` : "Disabled"}
                  </span>
                </div>
                <p className="muted" style={{ margin: 0 }}>
                  Open straight on your TV — no login or pairing code required. Rotating increments the link version,
                  immediately invalidates existing JWTs &amp; refresh tokens, and strands old Realtime sockets on a dead topic.
                </p>
                {tvStatus && <div className={`status-banner ${tvStatus.kind}`}>{tvStatus.text}</div>}
                <div className="row">
                  <button type="button" className="primary small" onClick={() => void handleRotateTvLink(false)}>
                    {tvEnabled ? "Rotate TV Link" : "Enable & Generate TV Link"}
                  </button>
                  {tvEnabled && (
                    <button type="button" className="small danger" onClick={() => void handleRotateTvLink(true)}>
                      Disable TV Link
                    </button>
                  )}
                </div>
                {latestTvUrl && (
                  <div className="stack" style={{ gap: 4 }}>
                    <div className="status-banner ok" style={{ wordBreak: "break-all" }}>
                      <strong>Bookmark on TV (shown once):</strong><br />
                      <code>{latestTvUrl}</code>
                    </div>
                    <button type="button" className="small" onClick={() => void copyText("Direct TV URL", latestTvUrl, "tv")}>
                      Copy TV Link
                    </button>
                  </div>
                )}
                {devices.filter((d) => !d.revoked_at).length > 0 && (
                  <div className="stack" style={{ gap: 6 }}>
                    <label>Active TV Sessions</label>
                    {devices.filter((d) => !d.revoked_at).map((d) => (
                      <div key={d.id} className="hero-row">
                        <div>
                          <strong>{d.name}</strong>
                          <div className="muted">v{d.token_version ?? 1} · {d.device_kind ?? "capability_url"}</div>
                        </div>
                        <button type="button" className="small danger" onClick={() => void handleRevokeDevice(d.id)}>
                          Revoke
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {isLm && activeSection === "table-display" && activeTableTab === "backups" && (
            <div className="stack">
              <section className="card stack">
                <h3>Export Full Campaign Backup</h3>
                <p className="muted">
                  Downloads a versioned <code>.spbackup.zip</code> containing all campaign records, private Loremaster notes,
                  actual uploaded binary assets (portraits &amp; maps), and a SHA-256 integrity manifest.
                  Invite codes and TV capability tokens are excluded for security.
                </p>
                <button type="button" className="primary small" disabled={Boolean(backupProgress)} onClick={() => void handleExportBackup()}>
                  {backupProgress ? backupProgress : "Export Full Backup (.spbackup.zip)"}
                </button>
              </section>

              <section className="card stack">
                <h3>Verify &amp; Restore Backup</h3>
                <p className="muted">
                  Verifies every JSON file and binary asset SHA-256 checksum before restoring into a brand-new campaign
                  (never overwrites existing data).
                </p>
                <input
                  type="file"
                  accept=".zip,application/zip"
                  disabled={Boolean(backupProgress)}
                  onChange={(e) => void handleSelectRestoreFile(e.target.files?.[0] ?? null)}
                />
                {backupStatus && <div className={`status-banner ${backupStatus.kind}`}>{backupStatus.text}</div>}
                {verifiedRestore && (
                  <div className="stack" style={{ gap: 6 }}>
                    <div className="muted">
                      Source: <strong>{verifiedRestore.manifest.source_campaign.name}</strong><br />
                      Characters: {verifiedRestore.manifest.table_counts["data/characters.json"] ?? 0} · Maps: {verifiedRestore.manifest.table_counts["data/maps.json"] ?? 0} · Tokens: {verifiedRestore.manifest.table_counts["data/map_tokens.json"] ?? 0} · Assets: {verifiedRestore.manifest.assets.length}
                    </div>
                    <div>
                      <label htmlFor="restore-name">New campaign name</label>
                      <input id="restore-name" value={restoreName} onChange={(e) => setRestoreName(e.target.value)} />
                    </div>
                    <button type="button" className="primary small" disabled={Boolean(backupProgress)} onClick={() => void handleConfirmRestore()}>
                      Restore into New Campaign
                    </button>
                  </div>
                )}
              </section>
            </div>
          )}
        </aside>

        <main className="workspace-map">
          {activeMapUrl ? (
            <MapCanvas
              imageUrl={activeMapUrl}
              tokens={tokens}
              assetUrls={assetUrls}
              previewPositions={previewPositions}
              canEdit={isLm}
              placingMode={Boolean(placingTarget)}
              onMapClickNormalized={handlePlaceTokenAt}
              onTokenDragPreview={handleDragPreview}
              onTokenMoveCommit={handleMoveCommit}
            />
          ) : (
            <div className="page-container" style={{ paddingTop: "16vh", textAlign: "center" }}>
              <p className="muted">
                {isLm
                  ? activeSection === "table-display"
                    ? "No custom map uploaded yet. Your Table Display shows the live World Atlas by default — upload an image in Map & Tokens to switch to a custom battle or regional map."
                    : "Open World Atlas for the live Middle-earth & Dol Amroth maps, or select a hero on the left to view their character sheet."
                  : "Open World Atlas to explore Middle-earth, or select a hero on the left to open their character sheet."}
              </p>
            </div>
          )}
        </main>
      </div>
        )}
      </div>
    </div>
  );
}
