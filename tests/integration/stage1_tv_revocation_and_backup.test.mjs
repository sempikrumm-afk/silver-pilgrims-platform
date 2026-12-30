import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL || "http://127.0.0.1:54321";
const ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

function makeClient(token) {
  const c = createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
  if (token) c.realtime.setAuth(token);
  return c;
}

test("Stage 1 Live Security: Direct /tv#<token>, Immediate Already-Authenticated Revocation, Versioned Realtime & Postgres Changes", async (t) => {
  assert.ok(ANON_KEY && SERVICE_ROLE_KEY, "Set SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY.");
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const suffix = Date.now().toString(36);
  const pw = "Stage1Pass!2026";
  let campId, lmId, pId, oldTvUserId, newTvUserId, lm, oldTv, oldTvRefresh;

  try {
    // Setup LM + Campaign + Portrait + Map + Visible Token
    const { data: lmU } = await admin.auth.admin.createUser({ email: `s1lm-${suffix}@test.local`, password: pw, email_confirm: true });
    lmId = lmU.user.id;
    const { data: pU } = await admin.auth.admin.createUser({ email: `s1p-${suffix}@test.local`, password: pw, email_confirm: true });
    pId = pU.user.id;

    const lmRaw = makeClient();
    const { data: lmSess } = await lmRaw.auth.signInWithPassword({ email: `s1lm-${suffix}@test.local`, password: pw });
    lm = makeClient(lmSess.session.access_token);

    const { data: camp, error: cErr } = await lm.rpc("create_campaign", { p_name: "Stage1 TV Test", p_slug: `s1-tv-${suffix}`, p_description: "" });
    assert.ifError(cErr);
    campId = camp.id;

    const pRaw = makeClient();
    const { data: pSess } = await pRaw.auth.signInWithPassword({ email: `s1p-${suffix}@test.local`, password: pw });
    const player = makeClient(pSess.session.access_token);

    // Test invite lifecycle: short rejected, valid join, invalid JSON body preserved
    const shortRes = await lm.rpc("set_campaign_invite_code", { p_campaign_id: campId, p_code: "ABC", p_enabled: true });
    assert.ok(shortRes.error, "Short invite must fail");
    const inviteCode = `SP-S1${suffix.slice(-4).toUpperCase()}`;
    const validInv = await lm.rpc("set_campaign_invite_code", { p_campaign_id: campId, p_code: inviteCode, p_enabled: true });
    assert.ifError(validInv.error);

    const badJoin = await player.functions.invoke("campaign-join-invite", { body: { code: "WRONGCODE" } });
    assert.ok(badJoin.error, "Invalid invite must return non-2xx");
    const badJson = await badJoin.error.context.clone().json();
    assert.equal(badJson.error, "Invite code is invalid or disabled.");

    const goodJoin = await player.functions.invoke("campaign-join-invite", { body: { code: inviteCode } });
    assert.ifError(goodJoin.error);
    assert.equal(goodJoin.data.role, "player");

    // Upload portrait + map + token
    const portraitPath = `campaigns/${campId}/campaign/portraits/${pId}/hero.png`;
    await player.storage.from("campaign-assets").upload(portraitPath, TINY_PNG, { contentType: "image/png" });
    const { data: portAsset } = await player.from("assets").insert({
      campaign_id: campId, storage_path: portraitPath, mime_type: "image/png", byte_size: TINY_PNG.length, width_px: 1, height_px: 1, visibility: "campaign", created_by: pId,
    }).select("*").single();
    const { data: hero } = await player.rpc("create_character", { p_campaign_id: campId, p_name: "Faramir", p_heroic_culture_label: "Bardings", p_calling_label: "Captain" });
    const { data: updatedHero, error: portRpcErr } = await player.rpc("set_character_portrait", { p_character_id: hero.id, p_portrait_asset_id: portAsset.id });
    assert.ifError(portRpcErr);
    assert.equal(updatedHero.portrait_asset_id, portAsset.id);

    const mapPath = `campaigns/${campId}/campaign/maps/s1.png`;
    await lm.storage.from("campaign-assets").upload(mapPath, TINY_PNG, { contentType: "image/png" });
    const { data: mapAsset } = await lm.from("assets").insert({
      campaign_id: campId, storage_path: mapPath, mime_type: "image/png", byte_size: TINY_PNG.length, width_px: 1, height_px: 1, visibility: "campaign", created_by: lmId,
    }).select("*").single();
    const { data: mapRow } = await lm.from("maps").insert({ campaign_id: campId, slug: "s1-map", title: "S1 Map", image_asset_id: mapAsset.id }).select("*").single();
    await lm.from("campaigns").update({ active_map_id: mapRow.id }).eq("id", campId);
    const { data: tok } = await lm.from("map_tokens").insert({
      campaign_id: campId, map_id: mapRow.id, entity_id: hero.id, token_type: "character", label: "Faramir", icon_asset_id: portAsset.id, norm_x: 0.3, norm_y: 0.4, is_visible_to_players: true,
    }).select("*").single();

    // 1. Enable direct TV link (v2)
    const { data: link1, error: l1Err } = await lm.functions.invoke("tv-rotate-link", { body: { campaignId: campId, disable: false } });
    assert.ifError(l1Err);
    assert.equal(link1.enabled, true);
    assert.ok(link1.token.length >= 32);
    const v1 = link1.tokenVersion;

    // 2. Open already-authenticated TV session directly from capability token
    const tvOpen = await makeClient().functions.invoke("tv-open-session", { body: { token: link1.token } });
    assert.ifError(tvOpen.error);
    const tvData = tvOpen.data;
    const jwtPayload = JSON.parse(Buffer.from(tvData.accessToken.split(".")[1], "base64url").toString("utf8"));
    const remainingSec = jwtPayload.exp - Math.floor(Date.now() / 1000);
    assert.ok(remainingSec > 200, `Expected short-lived valid JWT (>200s left), got ${remainingSec}s`);
    oldTvUserId = jwtPayload.sub;

    oldTv = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    await oldTv.auth.setSession({ access_token: tvData.accessToken, refresh_token: tvData.refreshToken });
    oldTvRefresh = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    await oldTvRefresh.auth.setSession({ access_token: tvData.accessToken, refresh_token: tvData.refreshToken });

    // Confirm TV works before rotation
    const { data: beforeToks } = await oldTv.from("map_tokens").select("*");
    assert.equal(beforeToks.length, 1);
    const { data: beforeSigned } = await oldTv.storage.from("campaign-assets").createSignedUrl(portraitPath, 300);
    assert.ok(beforeSigned?.signedUrl, "Active TV can sign campaign portrait");

    await oldTv.realtime.setAuth(tvData.accessToken);

    // Verify TV cannot join permanent members channel campaign:<campId> (use separate probe client)
    const tvProbe = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    await tvProbe.auth.setSession({ access_token: tvData.accessToken, refresh_token: tvData.refreshToken });
    const campJoinAttempt = await new Promise((resolve) => {
      const ch = tvProbe.channel(`campaign:${campId}`, { config: { private: true } });
      const timer = setTimeout(() => resolve({ s: "TIMEOUT", msg: "" }), 6000);
      ch.subscribe((s, e) => {
        if (s === "SUBSCRIBED" || s === "CHANNEL_ERROR") {
          clearTimeout(timer);
          resolve({ s, msg: e?.message ?? "" });
        }
      });
    });
    tvProbe.realtime.disconnect();
    assert.equal(campJoinAttempt.s, "CHANNEL_ERROR", `Anonymous TV must be blocked from campaign:<cid> (got ${JSON.stringify(campJoinAttempt)})`);

    // Subscribe non-cooperative TV socket to versioned Broadcast + postgres_changes + tv control
    const eventsAfterRevoke = { revokedControl: false, oldTopicBroadcasts: 0, pgChangesAfterRotate: 0 };
    let postRotatePhase = false;

    const oldVersionCh = oldTv.channel(`table:${campId}:v${v1}`, { config: { private: true } });
    oldVersionCh.on("broadcast", { event: "*" }, () => { if (postRotatePhase) eventsAfterRevoke.oldTopicBroadcasts++; });
    await new Promise((r, rej) => {
      const t = setTimeout(() => rej(new Error("oldVersionCh sub timeout")), 4000);
      oldVersionCh.subscribe((s) => { if (s === "SUBSCRIBED") { clearTimeout(t); r(); } });
    });

    const controlCh = oldTv.channel(`tv:${tvData.deviceId}`, { config: { private: true } });
    controlCh.on("broadcast", { event: "display:revoked" }, () => { eventsAfterRevoke.revokedControl = true; });
    await new Promise((r, rej) => {
      const t = setTimeout(() => rej(new Error("controlCh sub timeout")), 4000);
      controlCh.subscribe((s) => { if (s === "SUBSCRIBED") { clearTimeout(t); r(); } });
    });

    const pgCh = oldTv.channel(`tv-pg:${campId}`);
    pgCh.on("postgres_changes", { event: "*", schema: "public", table: "map_tokens", filter: `campaign_id=eq.${campId}` }, () => {
      if (postRotatePhase) eventsAfterRevoke.pgChangesAfterRotate++;
    });
    await new Promise((r, rej) => {
      const t = setTimeout(() => rej(new Error("pgCh sub timeout")), 4000);
      pgCh.subscribe((s) => { if (s === "SUBSCRIBED") { clearTimeout(t); r(); } });
    });

    // 3. ROTATE TV LINK while keeping oldTv's valid JWT & WebSocket open!
    const { data: link2, error: l2Err } = await lm.functions.invoke("tv-rotate-link", { body: { campaignId: campId, disable: false } });
    assert.ifError(l2Err);
    assert.equal(link2.tokenVersion, v1 + 1);
    assert.equal(link2.revokedDevices, 1);
    assert.equal(link2.invalidatedUsers, 1);
    assert.equal(link2.broadcastSent, true);
    postRotatePhase = true;

    // Wait briefly for display:revoked control signal
    await new Promise((r) => setTimeout(r, 400));
    assert.equal(eventsAfterRevoke.revokedControl, true, "Cooperative TV receives display:revoked immediately");

    // 4. Assert IMMEDIATELY (while old JWT exp is still > 200s away!)
    const { data: afterToks } = await oldTv.from("map_tokens").select("*");
    assert.equal(afterToks.length, 0, "Old valid JWT immediately denied on map_tokens");
    const { data: afterMaps } = await oldTv.from("maps").select("*");
    assert.equal(afterMaps.length, 0, "Old valid JWT immediately denied on maps");
    const { data: afterCamp } = await oldTv.from("campaigns").select("id");
    assert.equal(afterCamp.length, 0, "Old valid JWT immediately denied on campaigns");
    const { data: afterSigned } = await oldTv.storage.from("campaign-assets").createSignedUrl(portraitPath, 300);
    assert.equal(afterSigned?.signedUrl ?? null, null, "Old valid JWT immediately denied Storage sign");

    // Refresh token must be invalidated
    const refreshRes = await oldTvRefresh.auth.refreshSession();
    assert.ok(refreshRes.error, "Revoked TV refresh token must fail");

    // Old JWT attempting to join NEW versioned topic table:<cid>:v<v1+1> must fail immediately (separate probe so oldTv socket stays alive!)
    const tvNewProbe = makeClient(tvData.accessToken);
    await tvNewProbe.realtime.setAuth(tvData.accessToken);
    const newTopicAttempt = await new Promise((resolve) => {
      const ch = tvNewProbe.channel(`table:${campId}:v${link2.tokenVersion}`, { config: { private: true } });
      const timer = setTimeout(() => resolve({ s: "TIMEOUT", msg: "" }), 6000);
      ch.subscribe((s, e) => {
        if (s === "SUBSCRIBED" || s === "CHANNEL_ERROR") {
          clearTimeout(timer);
          resolve({ s, msg: e?.message ?? "" });
        }
      });
    });
    tvNewProbe.realtime.disconnect();
    assert.equal(newTopicAttempt.s, "CHANNEL_ERROR", `Revoked TV cannot subscribe to new versioned topic (got ${JSON.stringify(newTopicAttempt)})`);

    // Non-cooperative test: publish broadcast to v<new> AND mutate map_tokens in Postgres
    await lm.realtime.setAuth(lmSess.session.access_token);
    const lmNewTopic = lm.channel(`table:${campId}:v${link2.tokenVersion}`, { config: { private: true } });
    await new Promise((r, rej) => {
      const t = setTimeout(() => rej(new Error("lmNewTopic sub timeout")), 6000);
      lmNewTopic.subscribe((s, e) => {
        if (s === "SUBSCRIBED") { clearTimeout(t); r(); }
        if (s === "CHANNEL_ERROR") { clearTimeout(t); rej(new Error(e?.message || "lmNewTopic denied")); }
      });
    });
    await lmNewTopic.send({ type: "broadcast", event: "token:preview", payload: { tokenId: tok.id, normX: 0.9, normY: 0.9 } });
    await lm.from("map_tokens").update({ norm_x: 0.77, norm_y: 0.88 }).eq("id", tok.id);
    await new Promise((r) => setTimeout(r, 1500));

    assert.equal(eventsAfterRevoke.oldTopicBroadcasts, 0, "Old open socket on v<old> receives 0 future broadcasts");
    assert.equal(eventsAfterRevoke.pgChangesAfterRotate, 0, "Old open postgres_changes socket receives 0 events after revocation");

    // Re-opening old link returns 403; opening new link succeeds!
    const reopenOld = await makeClient().functions.invoke("tv-open-session", { body: { token: link1.token } });
    assert.ok(reopenOld.error, "Old capability link must be rejected");
    const openNew = await makeClient().functions.invoke("tv-open-session", { body: { token: link2.token } });
    assert.ifError(openNew.error);
    newTvUserId = JSON.parse(Buffer.from(openNew.data.accessToken.split(".")[1], "base64url").toString("utf8")).sub;
    const { data: newTvToks } = await makeClient(openNew.data.accessToken).from("map_tokens").select("*");
    assert.equal(newTvToks.length, 1);

    t.diagnostic(`All Stage 1 live TV revocation assertions passed (old JWT had ${remainingSec}s remaining; pgChangesAfterRotate=${eventsAfterRevoke.pgChangesAfterRotate}; oldTopicBroadcasts=${eventsAfterRevoke.oldTopicBroadcasts}).`);
  } finally {
    try { oldTv?.realtime.disconnect(); } catch {}
    try { oldTvRefresh?.realtime.disconnect(); } catch {}
    try { lm?.realtime.disconnect(); } catch {}
    if (campId) {
      try { await admin.from("campaigns").delete().eq("id", campId); } catch {}
    }
    for (const uid of [lmId, pId, oldTvUserId, newTvUserId].filter(Boolean)) {
      try { await admin.auth.admin.deleteUser(uid); } catch {}
    }
  }
});
