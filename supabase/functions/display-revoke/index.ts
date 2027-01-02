import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/utils.ts";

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
    });
    const { data: authData, error: authError } = await userClient.auth.getUser();
    if (authError || !authData.user || authData.user.is_anonymous) {
      return jsonResponse({ error: "Loremaster authentication required." }, 401);
    }

    const body = await req.json().catch(() => ({}));
    const deviceId = String(body.deviceId ?? "").trim();
    if (!deviceId) return jsonResponse({ error: "deviceId is required." }, 400);

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: device, error: findError } = await admin
      .from("display_devices")
      .select("id, campaign_id, auth_user_id, revoked_at")
      .eq("id", deviceId)
      .maybeSingle();

    if (findError) {
      console.error("display-revoke device lookup error:", findError);
      return jsonResponse({ error: "Could not look up display device." }, 500);
    }
    if (!device) {
      return jsonResponse({ error: "Display device not found." }, 404);
    }

    const { data: membership, error: membershipError } = await admin
      .from("campaign_members")
      .select("role")
      .eq("campaign_id", device.campaign_id)
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (membershipError) {
      console.error("display-revoke membership query error:", membershipError);
      return jsonResponse({ error: "Could not verify campaign permissions." }, 500);
    }

    const role = String(membership?.role ?? "").trim().toLowerCase();
    if (!membership || !["owner", "loremaster"].includes(role)) {
      return jsonResponse({ error: "Only a Loremaster can revoke Table Displays." }, 403);
    }

    // 1. Broadcast cooperative immediate disconnect on private tv:<deviceId> via HTTP Broadcast API.
    // Reliable and fast inside oneshot Edge Runtime (verified live against local Supabase).
    let broadcastSent = false;
    try {
      const bcastResp = await fetch(`${supabaseUrl}/realtime/v1/api/broadcast`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
        body: JSON.stringify({
          messages: [
            {
              topic: `tv:${device.id}`,
              event: "display:revoked",
              payload: { deviceId: device.id, revokedAt: new Date().toISOString() },
              private: true,
            },
          ],
        }),
      });
      broadcastSent = bcastResp.ok;
      if (!bcastResp.ok) {
        console.warn("Revocation broadcast HTTP warning:", bcastResp.status, await bcastResp.text().catch(() => ""));
      }
    } catch (bcastErr) {
      console.warn("Revocation broadcast warning:", bcastErr);
    }

    // 2. Mark revoked and clear pairing/auth binding so all REST & Storage RLS deny immediately.
    const anonUserId = device.auth_user_id;
    const { error: revokeError } = await admin
      .from("display_devices")
      .update({
        revoked_at: new Date().toISOString(),
        pairing_code_hash: null,
        pairing_expires_at: null,
        auth_user_id: null,
      })
      .eq("id", device.id);

    if (revokeError) {
      return jsonResponse({ error: "Could not revoke device." }, 500);
    }

    // 3. Delete anonymous Auth user to invalidate all refresh tokens immediately.
    let refreshTokensInvalidated = false;
    if (anonUserId) {
      const { error: delErr } = await admin.auth.admin.deleteUser(anonUserId);
      if (!delErr) refreshTokensInvalidated = true;
    }

    return jsonResponse({
      deviceId: device.id,
      revoked: true,
      broadcastSent,
      refreshTokensInvalidated,
      note: "Cooperative displays disconnect immediately; cached Realtime sockets expire within the short JWT TTL (5 min).",
    });
  } catch (err) {
    console.error("display-revoke error:", err);
    return jsonResponse({ error: "Unexpected error." }, 500);
  }
});
