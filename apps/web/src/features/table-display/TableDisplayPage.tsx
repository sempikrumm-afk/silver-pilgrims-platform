import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { NormalizedPoint } from "@silver-pilgrims/domain";
import { supabase } from "../../lib/supabase";
import { getSignedAssetUrls } from "../../lib/storage";
import { extractEdgeFunctionError } from "../../lib/errors";
import type { AssetRow, AtlasMapKey, CampaignRow, MapRow, MapTokenRow } from "../../lib/types";
import { MapCanvas } from "../../components/MapCanvas";
import { AtlasPrototypePage } from "../atlas-prototype/AtlasPrototypePage";

interface TableDisplayPageProps {
  capabilityToken: string;
  onExit: () => void;
}

interface ActiveTvSession {
  deviceId: string;
  campaignId: string;
  campaignSlug: string;
  campaignName: string;
  tokenVersion: number;
}

export function TableDisplayPage({ capabilityToken, onExit }: TableDisplayPageProps) {
  const qc = useQueryClient();
  const [tvSession, setTvSession] = useState<ActiveTvSession | null>(null);
  const [revokedReason, setRevokedReason] = useState<string | null>(
    capabilityToken ? null : "Missing capability token. Open the /tv#… link provided by the Loremaster.",
  );
  const [connecting, setConnecting] = useState(Boolean(capabilityToken));
  const [previewPositions, setPreviewPositions] = useState<Map<string, NormalizedPoint>>(new Map());
  const [atlasRefreshSignal, setAtlasRefreshSignal] = useState(0);

  // Open an ephemeral read-only anonymous session directly from the #fragment capability token.
  // Zero login screen and zero pairing code.
  useEffect(() => {
    if (!capabilityToken) return;
    let cancelled = false;

    (async () => {
      setConnecting(true);
      setRevokedReason(null);
      try {
        const { data, error } = await supabase.functions.invoke("tv-open-session", {
          body: { token: capabilityToken, deviceName: "Table Display (Direct URL)" },
        });
        if (error || data?.error || !data?.accessToken) {
          throw new Error(await extractEdgeFunctionError(error, data, "This Table Display link is invalid or revoked."));
        }
        const { error: sessErr } = await supabase.auth.setSession({
          access_token: data.accessToken,
          refresh_token: data.refreshToken,
        });
        if (sessErr) throw sessErr;
        if (cancelled) return;
        setTvSession({
          deviceId: data.deviceId,
          campaignId: data.campaignId,
          campaignSlug: data.campaignSlug,
          campaignName: data.campaignName,
          tokenVersion: data.tokenVersion,
        });
      } catch (err) {
        if (!cancelled) {
          setTvSession(null);
          setRevokedReason(err instanceof Error ? err.message : "Could not connect Table Display.");
        }
      } finally {
        if (!cancelled) setConnecting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [capabilityToken]);

  const campaignId = tvSession?.campaignId;
  const active = Boolean(tvSession && !revokedReason);

  const { data: campaign, isSuccess: campaignLoaded } = useQuery({
    queryKey: ["table-campaign", campaignId],
    enabled: active,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select(
          "id, slug, name, lotr_rules_version, description, invite_enabled, table_display_enabled, table_display_token_version, active_map_id, public_table_state, created_by, created_at",
        )
        .eq("id", campaignId!)
        .maybeSingle();
      if (error) throw error;
      return data as CampaignRow | null;
    },
  });

  // Fail closed immediately if RLS hides the campaign row after rotation/revocation.
  useEffect(() => {
    if (active && campaignLoaded && campaign === null) {
      setRevokedReason("This Table Display link was rotated or disabled by the Loremaster.");
      setTvSession(null);
      qc.clear();
      void supabase.auth.signOut({ scope: "local" });
    }
  }, [active, campaignLoaded, campaign, qc]);

  const { data: maps = [] } = useQuery({
    queryKey: ["table-maps", campaignId],
    enabled: active && Boolean(campaign),
    queryFn: async () => {
      const { data, error } = await supabase.from("maps").select("*").eq("campaign_id", campaignId!);
      if (error) throw error;
      return (data ?? []) as MapRow[];
    },
  });

  const activeMap = maps.find((m) => m.id === campaign?.active_map_id) ?? maps[0] ?? null;

  const { data: tokens = [] } = useQuery({
    queryKey: ["table-tokens", campaignId, activeMap?.id],
    enabled: active && Boolean(campaign && activeMap?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("map_tokens")
        .select("*")
        .eq("campaign_id", campaignId!)
        .eq("map_id", activeMap!.id)
        .eq("is_visible_to_players", true)
        .order("z_index");
      if (error) throw error;
      return (data ?? []) as MapTokenRow[];
    },
  });

  const { data: assets = [] } = useQuery({
    queryKey: ["table-assets", campaignId],
    enabled: active && Boolean(campaign),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("assets")
        .select("*")
        .eq("campaign_id", campaignId!)
        .eq("visibility", "campaign");
      if (error) throw error;
      return (data ?? []) as AssetRow[];
    },
  });

  // Short 300s signed-URL TTL bounds post-revocation image access to <= 5 min.
  const { data: assetUrls = new Map<string, string>() } = useQuery({
    queryKey: ["table-asset-urls", campaignId, assets.map((a) => a.id).join(",")],
    enabled: active && assets.length > 0,
    staleTime: 4 * 60 * 1000,
    refetchInterval: 4 * 60 * 1000,
    queryFn: () => getSignedAssetUrls(assets, 300),
  });

  // Versioned TV Realtime subscriptions:
  //   - table:<campaignId>:v<tokenVersion>  -> stranded dead topic immediately on rotate!
  //   - tv:<deviceId>                        -> instant cooperative display:revoked signal
  //   - postgres_changes                     -> RLS re-checked on every event
  useEffect(() => {
    if (!tvSession || revokedReason) return;
    const { campaignId: cid, deviceId, tokenVersion } = tvSession;

    const handleDisconnect = async (msg: string) => {
      setRevokedReason(msg);
      setTvSession(null);
      setPreviewPositions(new Map());
      qc.clear();
      await supabase.removeAllChannels();
      await supabase.auth.signOut({ scope: "local" });
    };

    const dbChannel = supabase
      .channel(`tv-db:${cid}:${deviceId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "map_tokens", filter: `campaign_id=eq.${cid}` }, () => {
        qc.invalidateQueries({ queryKey: ["table-tokens", cid] });
        qc.invalidateQueries({ queryKey: ["table-assets", cid] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "maps", filter: `campaign_id=eq.${cid}` }, () => {
        qc.invalidateQueries({ queryKey: ["table-maps", cid] });
        qc.invalidateQueries({ queryKey: ["table-assets", cid] });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "campaigns", filter: `id=eq.${cid}` }, () => {
        qc.invalidateQueries({ queryKey: ["table-campaign", cid] });
        qc.invalidateQueries({ queryKey: ["table-maps", cid] });
        qc.invalidateQueries({ queryKey: ["table-assets", cid] });
      })
      .subscribe();

    const tableBc = supabase.channel(`table:${cid}:v${tokenVersion}`, { config: { private: true } });
    tableBc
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
        qc.invalidateQueries({ queryKey: ["table-tokens", cid] });
        qc.invalidateQueries({ queryKey: ["table-assets", cid] });
      })
      .on("broadcast", { event: "atlas:changed" }, () => {
        setAtlasRefreshSignal((n) => n + 1);
        qc.invalidateQueries({ queryKey: ["table-campaign", cid] });
      })
      .subscribe();

    const controlCh = supabase.channel(`tv:${deviceId}`, { config: { private: true } });
    controlCh
      .on("broadcast", { event: "display:revoked" }, () => {
        void handleDisconnect("This Table Display link was rotated or revoked by the Loremaster.");
      })
      .subscribe();

    return () => {
      supabase.removeChannel(dbChannel);
      supabase.removeChannel(tableBc);
      supabase.removeChannel(controlCh);
    };
  }, [tvSession, revokedReason, qc]);

  if (connecting) {
    return (
      <div className="page-container" style={{ paddingTop: "20vh", textAlign: "center" }}>
        <div className="eyebrow">Table Display</div>
        <h2 style={{ color: "var(--gold-bright)", fontWeight: "normal" }}>Connecting to campaign…</h2>
      </div>
    );
  }

  if (revokedReason || !tvSession) {
    return (
      <div className="page-container" style={{ maxWidth: 480, marginTop: "10vh" }}>
        <div className="card stack">
          <div className="eyebrow">Table Display</div>
          <h2>Display Disconnected</h2>
          <div className="status-banner error">
            {revokedReason || "This Table Display link is no longer active."}
          </div>
          <p className="muted">
            Ask your Loremaster for the current direct <code>/tv#…</code> link.
          </p>
          <button type="button" onClick={onExit}>← Back to Sign In</button>
        </div>
      </div>
    );
  }

  const publicState = campaign?.public_table_state ?? {};
  const displayMode = publicState.displayMode ?? "world_atlas";
  const atlasMapKey: AtlasMapKey = publicState.atlasMapKey === "dolAmroth" ? "dolAmroth" : "world";
  const showCustomMap = displayMode === "custom_map" && Boolean(activeMap);
  const imageUrl = activeMap ? assetUrls.get(activeMap.image_asset_id) ?? null : null;
  const hasSceneOverlay = Boolean(
    publicState.revealedSceneTitle?.trim() ||
      publicState.revealedSceneBody?.trim() ||
      publicState.publicMusicLabel?.trim(),
  );

  const sceneOverlay = hasSceneOverlay ? (
    <div
      style={{
        position: "absolute",
        left: 16,
        bottom: 16,
        zIndex: 1100,
        maxWidth: 420,
        padding: "10px 14px",
        background: "rgba(20, 27, 22, 0.94)",
        border: "1px solid var(--border)",
        borderRadius: 6,
        pointerEvents: "none",
      }}
    >
      {publicState.revealedSceneTitle && (
        <div style={{ color: "var(--gold-bright)", fontSize: "1rem", marginBottom: 4 }}>
          {publicState.revealedSceneTitle}
        </div>
      )}
      {publicState.revealedSceneBody && (
        <div style={{ color: "#e0d8c7", fontSize: "0.85rem", lineHeight: 1.45, whiteSpace: "pre-line" }}>
          {publicState.revealedSceneBody}
        </div>
      )}
      {publicState.publicMusicLabel && (
        <div className="muted" style={{ fontSize: "0.75rem", marginTop: publicState.revealedSceneTitle || publicState.revealedSceneBody ? 6 : 0 }}>
          ♪ {publicState.publicMusicLabel}
        </div>
      )}
    </div>
  ) : null;

  if (!showCustomMap) {
    return (
      <div className="table-shell" data-tv-mode="world_atlas" data-tv-map-key={atlasMapKey}>
        <AtlasPrototypePage
          embedded
          tvMode
          campaignId={tvSession.campaignId}
          isLoremaster={false}
          forcedMapKey={atlasMapKey}
          tokenVersion={tvSession.tokenVersion}
          hideCompanySeal={publicState.showCompanySeal === false}
          atlasRefreshSignal={atlasRefreshSignal}
        />
        {sceneOverlay}
      </div>
    );
  }

  return (
    <div className="table-shell" data-tv-mode="custom_map">
      <div className="table-topbar">
        <div>
          <div className="eyebrow">Adventures of the Silver Pilgrims · Table Display</div>
          <div style={{ fontSize: "1.2rem" }}>{activeMap?.title || campaign?.name || tvSession.campaignName}</div>
        </div>
        <div className="badge ok">{tokens.length} visible token{tokens.length === 1 ? "" : "s"}</div>
      </div>
      {imageUrl ? (
        <MapCanvas
          imageUrl={imageUrl}
          tokens={tokens}
          assetUrls={assetUrls}
          previewPositions={previewPositions}
          canEdit={false}
        />
      ) : (
        <div className="page-container" style={{ paddingTop: "20vh", textAlign: "center" }}>
          <h2 style={{ color: "var(--gold-bright)", fontWeight: "normal" }}>The Road Awaits</h2>
          <p className="muted">Waiting for the Loremaster to publish a campaign map.</p>
        </div>
      )}
      {sceneOverlay}
    </div>
  );
}
