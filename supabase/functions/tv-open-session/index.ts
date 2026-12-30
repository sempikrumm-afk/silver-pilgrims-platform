import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse, sha256Hex } from "../_shared/utils.ts";

/**
 * Direct Table Display session exchange (/tv#<capability-token>).
 * No pairing code or user login required.
 * Validates the SHA-256 hash of the 256-bit capability token and binds a short-lived
 * anonymous Auth session (jwt_expiry = 300s) to the campaign's CURRENT table_display_token_version.
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const body = await req.json().catch(() => ({}));
    const rawToken = String(body.token ?? "").trim();
    if (rawToken.length < 32 || rawToken.length > 128) {
      return jsonResponse({ error: "Invalid Table Display link." }, 403);
    }

    const tokenHash = await sha256Hex(rawToken);
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: campaign, error: campErr } = await admin
      .from("campaigns")
      .select("id, slug, name, table_display_enabled, table_display_token_version, created_by")
      .eq("table_display_token_hash", tokenHash)
      .eq("table_display_enabled", true)
      .maybeSingle();

    if (campErr || !campaign) {
      return jsonResponse({ error: "This Table Display link is invalid, disabled, or has been rotated." }, 403);
    }

    // Create a fresh anonymous device session server-side using ONLY the anon client.
    const anonClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: anonAuth, error: anonErr } = await anonClient.auth.signInAnonymously();
    if (anonErr || !anonAuth.user || !anonAuth.session) {
      console.error("tv-open-session signInAnonymously error:", anonErr);
      return jsonResponse({ error: "Could not initialize Table Display session." }, 500);
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
    const label = String(body.deviceName ?? "Table Display (Direct URL)").trim().slice(0, 80) || "Table Display (Direct URL)";

    const { data: device, error: devErr } = await admin
      .from("display_devices")
      .insert({
        campaign_id: campaign.id,
        name: label,
        auth_user_id: anonAuth.user.id,
        paired_at: now.toISOString(),
        expires_at: expiresAt,
        last_seen_at: now.toISOString(),
        device_kind: "capability_url",
        token_version: campaign.table_display_token_version,
        created_by: campaign.created_by,
      })
      .select("id")
      .single();

    if (devErr || !device) {
      await admin.auth.admin.deleteUser(anonAuth.user.id).catch(() => {});
      console.error("tv-open-session display_devices insert error:", devErr);
      return jsonResponse({ error: "Could not register Table Display session." }, 500);
    }

    return jsonResponse({
      accessToken: anonAuth.session.access_token,
      refreshToken: anonAuth.session.refresh_token,
      expiresAt: anonAuth.session.expires_at,
      deviceId: device.id,
      campaignId: campaign.id,
      campaignSlug: campaign.slug,
      campaignName: campaign.name,
      tokenVersion: campaign.table_display_token_version,
    });
  } catch (err) {
    console.error("tv-open-session error:", err);
    return jsonResponse({ error: "Unexpected error." }, 500);
  }
});
