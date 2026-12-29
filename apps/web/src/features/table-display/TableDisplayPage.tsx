import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { NormalizedPoint } from "@silver-pilgrims/domain";
import { supabase } from "../../lib/supabase";
import { getSignedAssetUrls } from "../../lib/storage";
import type { AssetRow, CampaignRow, MapRow, MapTokenRow } from "../../lib/types";
import { MapCanvas } from "../../components/MapCanvas";

interface TableDisplayPageProps {
  slug?: string;
  mode: "pair" | "display";
  onPaired?: (slug: string, deviceId: string) => void;
  onExit: () => void;
}

export function TableDisplayPage({ slug, mode, onPaired, onExit }: TableDisplayPageProps) {
  const qc = useQueryClient();
  const [pairingCode, setPairingCode] = useState("");
  const [deviceId, setDeviceId] = useState<string | null>(() => sessionStorage.getItem("sp_display_device_id"));
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [revoked, setRevoked] = useState(false);
  const [previewPositions, setPreviewPositions] = useState<Map<string, NormalizedPoint>>(new Map());

  const { data: campaign } = useQuery({
    queryKey: ["table-campaign", slug],
    enabled: mode === "display" && Boolean(slug) && !revoked,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("id, slug, name, lotr_rules_version, description, invite_enabled, active_map_id, public_table_state, created_by, created_at")
        .eq("slug", slug!)
        .maybeSingle();
      if (error) throw error;
      return data as CampaignRow | null;
    },
  });

  const campaignId = campaign?.id;

  const { data: maps = [] } = useQuery({
    queryKey: ["table-maps", campaignId],
    enabled: Boolean(campaignId) && !revoked,
    queryFn: async () => {
      const { data, error } = await supabase.from("maps").select("*").eq("campaign_id", campaignId!);
      if (error) throw error;
      return (data ?? []) as MapRow[];
    },
  });

  const activeMap = maps.find((m) => m.id === campaign?.active_map_id) ?? maps[0] ?? null;

  const { data: tokens = [] } = useQuery({
    queryKey: ["table-tokens", campaignId, activeMap?.id],
    enabled: Boolean(campaignId && activeMap?.id) && !revoked,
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
    enabled: Boolean(campaignId) && !revoked,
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

  const { data: assetUrls = new Map<string, string>() } = useQuery({
    queryKey: ["table-asset-urls", campaignId, assets.map((a) => a.id).join(",")],
    enabled: assets.length > 0 && !revoked,
    staleTime: 10 * 60 * 1000,
    queryFn: () => getSignedAssetUrls(assets),
  });

  // Subscribe to authoritative Postgres Changes + public Broadcast previews + tv:<deviceId> revocation signal
  useEffect(() => {
    if (!campaignId || revoked) return;

    const dbChannel = supabase
      .channel(`tv-db:${campaignId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "map_tokens", filter: `campaign_id=eq.${campaignId}` }, () => {
        qc.invalidateQueries({ queryKey: ["table-tokens", campaignId] });
        qc.invalidateQueries({ queryKey: ["table-assets", campaignId] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "maps", filter: `campaign_id=eq.${campaignId}` }, () => {
        qc.invalidateQueries({ queryKey: ["table-maps", campaignId] });
        qc.invalidateQueries({ queryKey: ["table-assets", campaignId] });
      })
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "campaigns", filter: `id=eq.${campaignId}` }, () => {
        qc.invalidateQueries({ queryKey: ["table-campaign", slug] });
        qc.invalidateQueries({ queryKey: ["table-maps", campaignId] });
        qc.invalidateQueries({ queryKey: ["table-assets", campaignId] });
      })
      .subscribe();

    const tableBc = supabase.channel(`table:${campaignId}`, { config: { private: true } });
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
        qc.invalidateQueries({ queryKey: ["table-tokens", campaignId] });
        qc.invalidateQueries({ queryKey: ["table-assets", campaignId] });
      })
      .subscribe();

    let controlCh: ReturnType<typeof supabase.channel> | null = null;
    if (deviceId) {
      controlCh = supabase.channel(`tv:${deviceId}`, { config: { private: true } });
      controlCh
        .on("broadcast", { event: "display:revoked" }, async () => {
          // Cooperative immediate disconnect on revocation control signal (AC-16)
          setRevoked(true);
          setPairingCode("");
          sessionStorage.removeItem("sp_display_device_id");
          setDeviceId(null);
          qc.clear();
          await supabase.auth.signOut();
          setStatus({ kind: "error", text: "This Table Display was revoked by the Loremaster." });
        })
        .subscribe();
    }

    return () => {
      supabase.removeChannel(dbChannel);
      supabase.removeChannel(tableBc);
      if (controlCh) supabase.removeChannel(controlCh);
    };
  }, [campaignId, slug, deviceId, revoked, qc]);

  async function handleClaimPairing(e: FormEvent) {
    e.preventDefault();
    setStatus(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) {
        const { error: anonErr } = await supabase.auth.signInAnonymously();
        if (anonErr) throw anonErr;
      } else if (!sessionData.session.user.is_anonymous) {
        throw new Error("Sign out of your personal account on this browser before pairing as a TV display.");
      }

      const { data, error } = await supabase.functions.invoke("display-claim-pairing", {
        body: { pairingCode: pairingCode.trim().toUpperCase() },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message || "Pairing failed.");
      sessionStorage.setItem("sp_display_device_id", data.deviceId);
      setDeviceId(data.deviceId);
      setRevoked(false);
      onPaired?.(data.campaignSlug, data.deviceId);
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not pair device." });
    }
  }

  if (mode === "pair" || revoked) {
    return (
      <div className="page-container" style={{ maxWidth: 460, marginTop: "8vh" }}>
        <div className="card stack">
          <div className="eyebrow">Table Display Pairing</div>
          <h2>Connect a Television or Projector</h2>
          <p className="muted">
            Enter the 8-character pairing code from the Loremaster Console. No personal password is stored on this device.
          </p>
          {status && <div className={`status-banner ${status.kind}`}>{status.text}</div>}
          <form onSubmit={handleClaimPairing} className="stack">
            <input
              value={pairingCode}
              onChange={(e) => setPairingCode(e.target.value.toUpperCase())}
              placeholder="XXXXXXXX"
              maxLength={12}
              style={{ letterSpacing: "0.2em", textAlign: "center", fontSize: "1.2rem" }}
              required
            />
            <button type="submit" className="primary">Pair Display</button>
          </form>
          <button type="button" onClick={onExit}>← Back</button>
        </div>
      </div>
    );
  }

  const imageUrl = activeMap ? assetUrls.get(activeMap.image_asset_id) ?? null : null;

  return (
    <div className="table-shell">
      <div className="table-topbar">
        <div>
          <div className="eyebrow">Adventures of the Silver Pilgrims · Table Display</div>
          <div style={{ fontSize: "1.2rem" }}>{activeMap?.title || campaign?.name || "Awaiting Campaign…"}</div>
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
    </div>
  );
}
