import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.SUPABASE_URL || "http://127.0.0.1:54321";
const ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

// Minimal valid 1x1 PNG bytes for synthetic upload tests (never modifies legacy assets)
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

function makeClient(token) {
  return createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
  });
}

test("Phase 1 Live Integration: Auth, Multi-Campaign, Storage ACL, Tokens, TV Pairing & Revocation", async (t) => {
  assert.ok(ANON_KEY && SERVICE_ROLE_KEY, "Set SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY env vars.");
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  const suffix = Date.now().toString(36);
  const lmEmail = `lm-${suffix}@test.local`;
  const pAEmail = `pa-${suffix}@test.local`;
  const pBEmail = `pb-${suffix}@test.local`;
  const pw = "TestPass!2345";

  const createdUserIds = [];
  const createPermUser = async (email, displayName) => {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: pw,
      email_confirm: true,
      user_metadata: { display_name: displayName },
    });
    assert.ifError(error);
    createdUserIds.push(data.user.id);
    const client = makeClient();
    const { data: signIn, error: sErr } = await client.auth.signInWithPassword({ email, password: pw });
    assert.ifError(sErr);
    return { user: data.user, session: signIn.session, client: makeClient(signIn.session.access_token) };
  };

  let campA, campB, heroA, mapA, deviceId, tvClient;

  try {
    const lm = await createPermUser(lmEmail, "Test LM");
    const pA = await createPermUser(pAEmail, "Test Player A");
    const pB = await createPermUser(pBEmail, "Test Player B");

    // 1. Create two campaigns (AC-5)
    {
      const { data: a, error: eA } = await lm.client.rpc("create_campaign", { p_name: "Silver Test A", p_slug: `silver-a-${suffix}` });
      assert.ifError(eA);
      campA = a;
      const { data: b, error: eB } = await pB.client.rpc("create_campaign", { p_name: "Other Test B", p_slug: `other-b-${suffix}` });
      assert.ifError(eB);
      campB = b;
    }

    // 2. Invite code & Player A join (AC-3)
    const inviteCode = `TEST${suffix.slice(-4).toUpperCase()}`;
    {
      const { error } = await lm.client.rpc("set_campaign_invite_code", { p_campaign_id: campA.id, p_code: inviteCode, p_enabled: true });
      assert.ifError(error);

      const bad = await pA.client.functions.invoke("campaign-join-invite", { body: { code: "WRONGCODE" } });
      assert.ok(bad.error || bad.data?.error, "Invalid invite code must fail");

      const ok = await pA.client.functions.invoke("campaign-join-invite", { body: { code: inviteCode } });
      assert.ifError(ok.error);
      assert.equal(ok.data.role, "player");
    }

    // 3. Campaign A isolation vs Campaign B (AC-5)
    {
      const { data } = await pA.client.from("campaigns").select("id").eq("id", campB.id);
      assert.equal(data.length, 0, "Player A must not read Campaign B");
    }

    // 4. Portrait upload & LOTR 5E hero creation + LM private note (AC-4, AC-6, AC-10)
    {
      const portraitPath = `campaigns/${campA.id}/campaign/portraits/${pA.user.id}/portrait.png`;
      const { error: upErr } = await pA.client.storage.from("campaign-assets").upload(portraitPath, TINY_PNG, { contentType: "image/png" });
      assert.ifError(upErr);
      const { data: asset, error: aErr } = await pA.client
        .from("assets")
        .insert({
          campaign_id: campA.id,
          storage_path: portraitPath,
          mime_type: "image/png",
          byte_size: TINY_PNG.length,
          width_px: 1,
          height_px: 1,
          visibility: "campaign",
          created_by: pA.user.id,
        })
        .select("*")
        .single();
      assert.ifError(aErr);

      const { data: hero, error: hErr } = await pA.client.rpc("create_character", {
        p_campaign_id: campA.id,
        p_name: "Berethil",
        p_heroic_culture_label: "People of Gondor (Campaign)",
        p_calling_label: "Warden",
        p_distinctive_features: ["Steadfast"],
        p_portrait_asset_id: asset.id,
      });
      assert.ifError(hErr);
      heroA = hero;

      // LM writes private note; Player A reads 0 rows
      const { error: nErr } = await lm.client.from("character_private_notes").upsert({
        campaign_id: campA.id,
        character_id: heroA.id,
        loremaster_notes: "SECRET_GM_MARKER_XYZ",
      });
      assert.ifError(nErr);
      const { data: pNotes } = await pA.client.from("character_private_notes").select("*");
      assert.equal(pNotes.length, 0, "Player A must not read character_private_notes");
    }

    // 5. Storage negative tests (AC-15): Player A cannot read loremaster/ or Campaign B files
    {
      const lmSecretPath = `campaigns/${campA.id}/loremaster/handouts/secret.png`;
      const campBPath = `campaigns/${campB.id}/campaign/maps/b-map.png`;
      await lm.client.storage.from("campaign-assets").upload(lmSecretPath, TINY_PNG, { contentType: "image/png" });
      await pB.client.storage.from("campaign-assets").upload(campBPath, TINY_PNG, { contentType: "image/png" });

      const { data: deniedLm } = await pA.client.storage.from("campaign-assets").createSignedUrl(lmSecretPath, 60);
      assert.equal(deniedLm?.signedUrl ?? null, null, "Player A must not sign loremaster/ asset");

      const { data: deniedB } = await pA.client.storage.from("campaign-assets").createSignedUrl(campBPath, 60);
      assert.equal(deniedB?.signedUrl ?? null, null, "Player A must not sign Campaign B asset");
    }

    // 6. Map upload + normalized portrait token + Company seal + show/hide (AC-7, AC-8)
    {
      const mapPath = `campaigns/${campA.id}/campaign/maps/test-world.png`;
      const { error: mUpErr } = await lm.client.storage.from("campaign-assets").upload(mapPath, TINY_PNG, { contentType: "image/png" });
      assert.ifError(mUpErr);
      const { data: mapAsset, error: maErr } = await lm.client
        .from("assets")
        .insert({ campaign_id: campA.id, storage_path: mapPath, mime_type: "image/png", byte_size: TINY_PNG.length, width_px: 1, height_px: 1, visibility: "campaign", created_by: lm.user.id })
        .select("*")
        .single();
      assert.ifError(maErr);

      const { data: mapRow, error: mErr } = await lm.client
        .from("maps")
        .insert({ campaign_id: campA.id, slug: "world-test", title: "Middle-earth Test", image_asset_id: mapAsset.id })
        .select("*")
        .single();
      assert.ifError(mErr);
      mapA = mapRow;
      await lm.client.from("campaigns").update({ active_map_id: mapA.id }).eq("id", campA.id);

      const { error: tokErr } = await lm.client.from("map_tokens").insert([
        { campaign_id: campA.id, map_id: mapA.id, entity_id: heroA.id, token_type: "character", label: heroA.name, icon_asset_id: heroA.portrait_asset_id, norm_x: 0.42, norm_y: 0.61, is_visible_to_players: true },
        { campaign_id: campA.id, map_id: mapA.id, entity_id: null, token_type: "company", label: "The Silver Pilgrims", norm_x: 0.5, norm_y: 0.5, is_visible_to_players: false },
      ]);
      assert.ifError(tokErr);

      const { data: pTokens } = await pA.client.from("map_tokens").select("*");
      assert.equal(pTokens.length, 1, "Player A sees only visible token");
      assert.equal(pTokens[0].norm_x, 0.42);
    }

    // 7. Controlled action: LM grants 1 Inspiration, Player A spends via RPC (AC-17, AC-18)
    {
      const { error: directErr } = await pA.client.from("characters").update({ inspiration: 5 }).eq("id", heroA.id);
      assert.ok(directErr, "Direct player inspiration edit must be rejected");

      const { error: gErr } = await lm.client.from("characters").update({ inspiration: 1 }).eq("id", heroA.id);
      assert.ifError(gErr);

      const { data: spent, error: sErr } = await pA.client.rpc("action_spend_inspiration", { p_character_id: heroA.id, p_reason: "Integration test" });
      assert.ifError(sErr);
      assert.equal(spent.inspiration, 0);
    }

    // 8. Anonymous TV pairing, read-only enforcement & revocation (AC-9, AC-16)
    {
      const { data: pairing, error: pairCreateErr } = await lm.client.functions.invoke("display-create-pairing", {
        body: { campaignId: campA.id, name: "Living Room TV" },
      });
      assert.ifError(pairCreateErr);
      deviceId = pairing.deviceId;

      const rawTv = makeClient();
      const { data: anonAuth, error: anonErr } = await rawTv.auth.signInAnonymously();
      assert.ifError(anonErr);
      assert.equal(anonAuth.user.is_anonymous, true);
      tvClient = makeClient(anonAuth.session.access_token);

      const { data: claimed, error: claimErr } = await tvClient.functions.invoke("display-claim-pairing", {
        body: { pairingCode: pairing.pairingCode },
      });
      assert.ifError(claimErr);
      assert.equal(claimed.campaignId, campA.id);

      // TV reads visible token, zero hidden tokens, zero private notes, cannot join campaign
      const { data: tvTokens } = await tvClient.from("map_tokens").select("*");
      assert.equal(tvTokens.length, 1);
      const { data: tvPriv } = await tvClient.from("character_private_notes").select("*");
      assert.equal(tvPriv.length, 0);
      const tvJoin = await tvClient.functions.invoke("campaign-join-invite", { body: { code: inviteCode } });
      assert.ok(tvJoin.error || tvJoin.data?.error, "Anonymous TV must not join as member");

      // Revoke TV -> immediate REST denial + refresh token invalidation
      const { data: rev, error: revErr } = await lm.client.functions.invoke("display-revoke", { body: { deviceId } });
      assert.ifError(revErr);
      assert.equal(rev.revoked, true);
      assert.equal(rev.refreshTokensInvalidated, true);

      const { data: afterTokens } = await tvClient.from("map_tokens").select("*");
      assert.equal(afterTokens.length, 0, "Revoked TV must immediately lose REST access");
    }

    t.diagnostic("All live Phase 1 integration checks passed.");
  } finally {
    if (campA?.id) await admin.from("campaigns").delete().eq("id", campA.id);
    if (campB?.id) await admin.from("campaigns").delete().eq("id", campB.id);
    for (const uid of createdUserIds) {
      await admin.auth.admin.deleteUser(uid).catch(() => {});
    }
  }
});
