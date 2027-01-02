import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse, sha256Hex } from "../_shared/utils.ts";

function generateCapabilityToken(): string {
  const bytes = new Uint8Array(32); // 256-bit cryptographically random token
  crypto.getRandomValues(bytes);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

/**
 * Loremaster-only endpoint to enable, rotate, or disable the campaign's direct Table Display URL.
 * Immediately:
 *   1. Broadcasts display:revoked to every active capability TV device control channel (tv:<deviceId>).
 *   2. Increments campaigns.table_display_token_version (invalidating all old JWTs in RLS immediately
 *      AND moving future broadcasts to a new versioned topic table:<campaignId>:v<newVersion>).
 *   3. Marks all old capability_url display_devices revoked and clears auth_user_id.
 *   4. Deletes all revoked anonymous Auth users to invalidate refresh tokens immediately.
 */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user || authData.user.is_anonymous) {
      return jsonResponse({ error: "Loremaster authentication required." }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const campaignId = String(body.campaignId ?? "").trim();
    const disableOnly = Boolean(body.disable);
    if (!campaignId) return jsonResponse({ error: "campaignId is required." }, 400);

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: membership, error: membershipError } = await admin
      .from("campaign_members")
      .select("role")
      .eq("campaign_id", campaignId)
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (membershipError) {
      console.error("tv-rotate-link membership query error:", membershipError);
      return jsonResponse({ error: "Could not verify campaign permissions." }, 500);
    }

    const role = String(membership?.role ?? "").trim().toLowerCase();
    if (!membership || !["owner", "loremaster"].includes(role)) {
      return jsonResponse({ error: "Only a Loremaster can manage the Table Display link." }, 403);
    }

    const { data: campaign, error: campErr } = await admin
      .from("campaigns")
      .select("id, slug, table_display_token_version")
      .eq("id", campaignId)
      .single();

    if (campErr || !campaign) return jsonResponse({ error: "Campaign not found." }, 404);

    // 1. Collect all currently active capability TV sessions so we can notify & invalidate them.
    const { data: activeDevices } = await admin
      .from("display_devices")
      .select("id, auth_user_id")
      .eq("campaign_id", campaignId)
      .eq("device_kind", "capability_url")
      .is("revoked_at", null);

    const revokedAt = new Date().toISOString();
    let broadcastSent = false;
    if (activeDevices && activeDevices.length > 0) {
      try {
        const messages = activeDevices.map((d) => ({
          topic: `tv:${d.id}`,
          event: "display:revoked",
          payload: { deviceId: d.id, revokedAt, reason: disableOnly ? "disabled" : "rotated" },
          private: true,
        }));
        const bcastResp = await fetch(`${supabaseUrl}/realtime/v1/api/broadcast`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
          body: JSON.stringify({ messages }),
        });
        broadcastSent = bcastResp.ok;
      } catch (bcastErr) {
        console.warn("tv-rotate-link broadcast warning:", bcastErr);
      }
    }

    // 2. Atomically bump token_version and replace (or clear) the capability token hash.
    const newVersion = (campaign.table_display_token_version ?? 1) + 1;
    const rawToken = disableOnly ? null : generateCapabilityToken();
    const newHash = rawToken ? await sha256Hex(rawToken) : null;

    const { error: updateCampErr } = await admin
      .from("campaigns")
      .update({
        table_display_token_hash: newHash,
        table_display_enabled: !disableOnly,
        table_display_token_version: newVersion,
        table_display_rotated_at: revokedAt,
      })
      .eq("id", campaignId);

    if (updateCampErr) {
      console.error("tv-rotate-link campaign update error:", updateCampErr);
      return jsonResponse({ error: "Could not rotate Table Display link." }, 500);
    }

    // 3. Revoke all old capability_url display_devices rows immediately.
    const { error: revDevErr } = await admin
      .from("display_devices")
      .update({ revoked_at: revokedAt, auth_user_id: null })
      .eq("campaign_id", campaignId)
      .eq("device_kind", "capability_url")
      .is("revoked_at", null);

    if (revDevErr) console.warn("tv-rotate-link device revoke warning:", revDevErr);

    // 4. Delete anonymous Auth users so existing refresh tokens cannot mint new JWTs.
    let invalidatedUsers = 0;
    for (const d of activeDevices ?? []) {
      if (d.auth_user_id) {
        const { error: delErr } = await admin.auth.admin.deleteUser(d.auth_user_id);
        if (!delErr) invalidatedUsers++;
      }
    }

    return jsonResponse({
      campaignId,
      enabled: !disableOnly,
      tokenVersion: newVersion,
      token: rawToken,
      tvUrlPath: rawToken ? `/tv#${rawToken}` : null,
      revokedDevices: activeDevices?.length ?? 0,
      invalidatedUsers,
      broadcastSent,
      rotatedAt: revokedAt,
    });
  } catch (err) {
    console.error("tv-rotate-link error:", err);
    return jsonResponse({ error: "Unexpected error." }, 500);
  }
});
