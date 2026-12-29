import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { NormalizedPoint } from "@silver-pilgrims/domain";
import { supabase } from "../../lib/supabase";
import { getSignedAssetUrls, uploadMapAsset, uploadPortraitAsset } from "../../lib/storage";
import type {
  AssetRow,
  CampaignRow,
  CharacterRow,
  DisplayDeviceRow,
  MapRow,
  MapTokenRow,
  OptionCatalogRow,
} from "../../lib/types";
import { MapCanvas } from "../../components/MapCanvas";

interface CampaignWorkspacePageProps {
  slug: string;
  userId: string;
  onBack: () => void;
}

export function CampaignWorkspacePage({ slug, userId, onBack }: CampaignWorkspacePageProps) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [activeTab, setActiveTab] = useState<"company" | "map" | "displays">("company");

  // Character form state (minimal Phase 1 LOTR 5E hero)
  const [heroName, setHeroName] = useState("");
  const [heroCulture, setHeroCulture] = useState("");
  const [heroCalling, setHeroCalling] = useState("");
  const [heroFeatures, setHeroFeatures] = useState<string[]>([]);
  const [heroBio, setHeroBio] = useState("");
  const [heroPortraitFile, setHeroPortraitFile] = useState<File | null>(null);
  const portraitInputRef = useRef<HTMLInputElement | null>(null);

  // LM controls
  const [inviteInput, setInviteInput] = useState("");
  const [selectedNoteCharId, setSelectedNoteCharId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [placingTarget, setPlacingTarget] = useState<{ kind: "company" } | { kind: "character"; character: CharacterRow } | null>(null);
  const [deviceName, setDeviceName] = useState("Table TV");
  const [latestPairingCode, setLatestPairingCode] = useState<{ code: string; name: string; expiresAt: string } | null>(null);

  // Ephemeral drag previews (non-authoritative)
  const [previewPositions, setPreviewPositions] = useState<Map<string, NormalizedPoint>>(new Map());
  const publicChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const lmChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const { data: campaign, isLoading: campLoading } = useQuery({
    queryKey: ["campaign", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaigns")
        .select("id, slug, name, lotr_rules_version, description, invite_enabled, active_map_id, public_table_state, created_by, created_at")
        .eq("slug", slug)
        .single();
      if (error) throw error;
      return data as CampaignRow;
    },
  });

  const campaignId = campaign?.id;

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
      return data.role as "owner" | "loremaster" | "player" | "viewer";
    },
  });

  const isLm = myRole === "owner" || myRole === "loremaster";

  const { data: options = [] } = useQuery({
    queryKey: ["phase1-options"],
    queryFn: async () => {
      const { data, error } = await supabase.from("phase1_option_catalog").select("*").order("sort_order");
      if (error) throw error;
      return (data ?? []) as OptionCatalogRow[];
    },
  });

  const { data: characters = [] } = useQuery({
    queryKey: ["characters", campaignId],
    enabled: Boolean(campaignId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("characters_with_conditions")
        .select("id, campaign_id, owner_user_id, name, heroic_culture_label, calling_label, distinctive_features, portrait_asset_id, bio_public, level, wisdom_score, inspiration, exhaustion_level, shadow_temporary, shadow_scars, total_shadow, fellowship_points, is_miserable, is_anguished, status, is_company_member")
        .eq("campaign_id", campaignId!)
        .order("created_at");
      if (error) throw error;
      return (data ?? []) as CharacterRow[];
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

  const { data: assetUrls = new Map<string, string>() } = useQuery({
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
        .select("id, campaign_id, name, paired_at, expires_at, revoked_at, last_seen_at, created_at")
        .eq("campaign_id", campaignId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as DisplayDeviceRow[];
    },
  });

  // Authoritative Realtime Postgres Changes + separated private Broadcast channels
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

    const publicBc = supabase.channel(`table:${campaignId}`, { config: { private: true } });
    publicBc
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
      .subscribe();
    publicChannelRef.current = publicBc;

    let lmBc: ReturnType<typeof supabase.channel> | null = null;
    if (isLm) {
      lmBc = supabase.channel(`lm:${campaignId}`, { config: { private: true } });
      lmBc.subscribe();
      lmChannelRef.current = lmBc;
    }

    return () => {
      supabase.removeChannel(dbChannel);
      supabase.removeChannel(publicBc);
      if (lmBc) supabase.removeChannel(lmBc);
      publicChannelRef.current = null;
      lmChannelRef.current = null;
    };
  }, [campaignId, slug, isLm, qc]);

  const cultures = options.filter((o) => o.option_type === "heroic_culture");
  const callings = options.filter((o) => o.option_type === "calling");
  const features = options.filter((o) => o.option_type === "distinctive_feature");

  async function handleCreateHero(e: FormEvent) {
    e.preventDefault();
    if (!campaignId) return;
    setStatus(null);
    try {
      let portraitAssetId: string | null = null;
      if (heroPortraitFile) {
        const asset = await uploadPortraitAsset({ campaignId, userId, file: heroPortraitFile });
        portraitAssetId = asset.id;
      }
      const { error } = await supabase.rpc("create_character", {
        p_campaign_id: campaignId,
        p_name: heroName.trim(),
        p_heroic_culture_label: heroCulture,
        p_calling_label: heroCalling,
        p_distinctive_features: heroFeatures,
        p_bio_public: heroBio.trim(),
        p_portrait_asset_id: portraitAssetId,
      });
      if (error) throw error;
      setHeroName("");
      setHeroBio("");
      setHeroFeatures([]);
      setHeroPortraitFile(null);
      if (portraitInputRef.current) portraitInputRef.current.value = "";
      await qc.invalidateQueries({ queryKey: ["characters", campaignId] });
      await qc.invalidateQueries({ queryKey: ["assets", campaignId] });
      setStatus({ kind: "ok", text: "Hero saved to the cloud database." });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not save hero." });
    }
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
      await qc.invalidateQueries({ queryKey: ["map-tokens", campaignId, activeMap.id] });
      setStatus({ kind: "ok", text: `Placed "${payload.label}" at normalized (${pos.normX.toFixed(3)}, ${pos.normY.toFixed(3)}).` });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not place token." });
    }
  }

  function handleDragPreview(token: MapTokenRow, pos: NormalizedPoint) {
    // Hidden tokens preview ONLY on Loremaster-only private channel (AC-11)!
    const targetChannel = token.is_visible_to_players ? publicChannelRef.current : lmChannelRef.current;
    targetChannel?.send({
      type: "broadcast",
      event: "token:preview",
      payload: { tokenId: token.id, mapId: token.map_id, normX: pos.normX, normY: pos.normY, sentAt: Date.now() },
    });
  }

  async function handleMoveCommit(token: MapTokenRow, pos: NormalizedPoint) {
    const targetChannel = token.is_visible_to_players ? publicChannelRef.current : lmChannelRef.current;
    targetChannel?.send({ type: "broadcast", event: "token:preview_end", payload: { tokenId: token.id } });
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
      // Zero-data invalidation signal: Postgres RLS suppresses UPDATE events when a row becomes hidden.
      publicChannelRef.current?.send({
        type: "broadcast",
        event: "tokens:changed",
        payload: { sentAt: Date.now() },
      });
      qc.invalidateQueries({ queryKey: ["map-tokens", campaignId, token.map_id] });
    }
  }

  async function deleteToken(token: MapTokenRow) {
    const { error } = await supabase.from("map_tokens").delete().eq("id", token.id);
    if (error) setStatus({ kind: "error", text: error.message });
    else {
      publicChannelRef.current?.send({
        type: "broadcast",
        event: "tokens:changed",
        payload: { sentAt: Date.now() },
      });
      qc.invalidateQueries({ queryKey: ["map-tokens", campaignId, token.map_id] });
    }
  }

  async function handleSetInviteCode() {
    if (!campaignId) return;
    const { error } = await supabase.rpc("set_campaign_invite_code", {
      p_campaign_id: campaignId,
      p_code: inviteInput.trim(),
      p_enabled: inviteInput.trim().length >= 6,
    });
    if (error) setStatus({ kind: "error", text: error.message });
    else {
      await qc.invalidateQueries({ queryKey: ["campaign", slug] });
      setStatus({ kind: "ok", text: `Invite code updated (${inviteInput.trim().toUpperCase()}).` });
    }
  }

  async function handleCreatePairing() {
    if (!campaignId) return;
    const { data, error } = await supabase.functions.invoke("display-create-pairing", {
      body: { campaignId, name: deviceName },
    });
    if (error || data?.error) {
      setStatus({ kind: "error", text: data?.error || error?.message || "Could not create pairing code." });
      return;
    }
    setLatestPairingCode({ code: data.pairingCode, name: data.name, expiresAt: data.pairingExpiresAt });
    qc.invalidateQueries({ queryKey: ["display-devices", campaignId] });
  }

  async function handleRevokeDevice(deviceId: string) {
    const { data, error } = await supabase.functions.invoke("display-revoke", { body: { deviceId } });
    if (error || data?.error) {
      setStatus({ kind: "error", text: data?.error || error?.message || "Could not revoke display." });
      return;
    }
    setStatus({ kind: "ok", text: "Display revoked. Cooperative TV disconnected immediately; cached socket access expires within 5 min." });
    qc.invalidateQueries({ queryKey: ["display-devices", campaignId] });
  }

  if (campLoading) return <div className="page-container muted">Loading campaign…</div>;
  if (!campaign) return <div className="page-container"><p className="muted">Campaign not found or access denied.</p><button onClick={onBack}>← Back to Hub</button></div>;

  const activeMapUrl = activeMap ? assetUrls.get(activeMap.image_asset_id) ?? null : null;

  return (
    <div>
      <header className="topbar">
        <div>
          <div className="eyebrow">
            {isLm ? "Loremaster Console" : "Player Portal"} · LOTR Roleplaying 5E v{campaign.lotr_rules_version}
          </div>
          <h1>{campaign.name}</h1>
        </div>
        <div className="row">
          <span className="badge">{myRole ?? "member"}</span>
          <a href={`/c/${campaign.slug}/table`} target="_blank" rel="noreferrer">
            <button type="button">Table Display ↗</button>
          </a>
          <button type="button" onClick={onBack}>← Campaigns</button>
        </div>
      </header>

      <div className="workspace-layout">
        <aside className="workspace-sidebar stack">
          {status && <div className={`status-banner ${status.kind}`}>{status.text}</div>}

          <div className="row">
            <button type="button" className={activeTab === "company" ? "primary small" : "small"} onClick={() => setActiveTab("company")}>
              Company
            </button>
            {isLm && (
              <>
                <button type="button" className={activeTab === "map" ? "primary small" : "small"} onClick={() => setActiveTab("map")}>
                  Map & Tokens
                </button>
                <button type="button" className={activeTab === "displays" ? "primary small" : "small"} onClick={() => setActiveTab("displays")}>
                  TV & Invites
                </button>
              </>
            )}
          </div>

          {activeTab === "company" && (
            <div className="stack">
              <section className="card stack">
                <h3>Company Roster ({characters.length})</h3>
                {characters.length === 0 ? (
                  <p className="muted">No heroes yet.</p>
                ) : (
                  characters.map((c) => {
                    const img = c.portrait_asset_id ? assetUrls.get(c.portrait_asset_id) : null;
                    const isMine = c.owner_user_id === userId;
                    return (
                      <div key={c.id} className="hero-row">
                        <div className="hero-identity">
                          {img ? (
                            <img className="portrait-thumb" src={img} alt={c.name} />
                          ) : (
                            <div className="portrait-thumb">{c.name.charAt(0).toUpperCase()}</div>
                          )}
                          <div style={{ minWidth: 0 }}>
                            <strong>{c.name}</strong>
                            <div className="muted">{c.heroic_culture_label} · {c.calling_label}</div>
                            <div className="muted">
                              Inspiration: {c.inspiration} · Exhaustion: {c.exhaustion_level} · Shadow: {c.total_shadow}
                              {c.is_anguished ? " (Anguished)" : c.is_miserable ? " (Miserable)" : ""}
                            </div>
                          </div>
                        </div>
                        <div className="stack" style={{ gap: 4 }}>
                          {(isMine || isLm) && (
                            <button type="button" className="small" disabled={c.inspiration < 1} onClick={() => handleSpendInspiration(c)}>
                              Spend Insp.
                            </button>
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

              <form onSubmit={handleCreateHero} className="card stack">
                <h3>Create LOTR 5E Hero</h3>
                <p className="muted">Minimal Phase 1 form using the approved option catalogue. Full 19-skill sheet arrives in Phase 2.</p>
                <div>
                  <label htmlFor="hero-name">Hero name</label>
                  <input id="hero-name" value={heroName} onChange={(e) => setHeroName(e.target.value)} required />
                </div>
                <div>
                  <label htmlFor="hero-culture">Heroic Culture</label>
                  <select id="hero-culture" value={heroCulture} onChange={(e) => setHeroCulture(e.target.value)} required>
                    <option value="">Choose Heroic Culture…</option>
                    {cultures.map((o) => <option key={o.id} value={o.label}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="hero-calling">Calling</label>
                  <select id="hero-calling" value={heroCalling} onChange={(e) => setHeroCalling(e.target.value)} required>
                    <option value="">Choose Calling…</option>
                    {callings.map((o) => <option key={o.id} value={o.label}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label>Distinctive Features</label>
                  <div className="chip-grid">
                    {features.map((f) => {
                      const active = heroFeatures.includes(f.label);
                      return (
                        <button
                          key={f.id}
                          type="button"
                          className={`chip ${active ? "selected" : ""}`}
                          onClick={() =>
                            setHeroFeatures((prev) =>
                              active ? prev.filter((x) => x !== f.label) : [...prev, f.label].slice(0, 6),
                            )
                          }
                        >
                          {f.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label htmlFor="hero-portrait">Portrait (PNG/JPEG/WebP, max 2 MB)</label>
                  <input
                    ref={portraitInputRef}
                    id="hero-portrait"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => setHeroPortraitFile(e.target.files?.[0] ?? null)}
                  />
                </div>
                <div>
                  <label htmlFor="hero-bio">Public description (optional)</label>
                  <textarea id="hero-bio" value={heroBio} onChange={(e) => setHeroBio(e.target.value)} />
                </div>
                <button type="submit" className="primary">Save Hero</button>
              </form>
            </div>
          )}

          {isLm && activeTab === "map" && (
            <div className="stack">
              <section className="card stack">
                <h3>Map Upload</h3>
                <p className="muted">Upload a campaign map (e.g. a copy of <code>middle-earth.png</code>). Stored in Supabase Storage with normalized [0..1] token positioning.</p>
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

          {isLm && activeTab === "displays" && (
            <div className="stack">
              <section className="card stack">
                <h3>Campaign Invite Code</h3>
                <p className="muted">Status: {campaign.invite_enabled ? "Enabled" : "Disabled"} (hashed with SHA-256 in Postgres).</p>
                <input value={inviteInput} onChange={(e) => setInviteInput(e.target.value)} placeholder="New code (min 6 chars)" />
                <button type="button" className="primary small" onClick={handleSetInviteCode}>Save Invite Code</button>
              </section>

              <section className="card stack">
                <h3>Pair Table Display (TV / Projector)</h3>
                <p className="muted">Uses anonymous device sessions bound to this campaign with 5-minute JWT TTL and zero private payloads.</p>
                <input value={deviceName} onChange={(e) => setDeviceName(e.target.value)} placeholder="Device name" />
                <button type="button" className="primary small" onClick={handleCreatePairing}>Generate Pairing Code</button>
                {latestPairingCode && (
                  <div className="status-banner ok">
                    <strong>{latestPairingCode.name}:</strong> code <code style={{ fontSize: "1.15rem" }}>{latestPairingCode.code}</code>{" "}
                    (enter at <code>/pair</code>)
                  </div>
                )}
                {devices.map((d) => (
                  <div key={d.id} className="hero-row">
                    <div>
                      <strong>{d.name}</strong>
                      <div className="muted">
                        {d.revoked_at ? "Revoked" : d.paired_at ? "Paired" : "Awaiting code"}
                      </div>
                    </div>
                    {!d.revoked_at && (
                      <button type="button" className="small danger" onClick={() => handleRevokeDevice(d.id)}>
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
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
            <div className="page-container muted">
              {isLm
                ? "Upload a map image in Map & Tokens to place portrait tokens and the Company seal."
                : "The Loremaster has not uploaded a campaign map yet."}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
