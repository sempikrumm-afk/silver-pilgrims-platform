import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, generatePairingCode, jsonResponse, sha256Hex } from "../_shared/utils.ts";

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
    const campaignId = String(body.campaignId ?? "").trim();
    const deviceName = String(body.name ?? "Table Display").trim().slice(0, 80) || "Table Display";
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
      console.error("display-create-pairing membership query error:", membershipError);
      return jsonResponse({ error: "Could not verify campaign permissions." }, 500);
    }

    const role = String(membership?.role ?? "").trim().toLowerCase();
    if (!membership || !["owner", "loremaster"].includes(role)) {
      return jsonResponse({ error: "Only a Loremaster can pair Table Displays." }, 403);
    }

    const pairingCode = generatePairingCode(8);
    const pairingCodeHash = await sha256Hex(pairingCode);
    const pairingExpiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const { data: device, error: insertError } = await admin
      .from("display_devices")
      .insert({
        campaign_id: campaignId,
        name: deviceName,
        pairing_code_hash: pairingCodeHash,
        pairing_expires_at: pairingExpiresAt,
        device_kind: "paired_legacy",
        created_by: authData.user.id,
      })
      .select("id, campaign_id, name, pairing_expires_at")
      .single();

    if (insertError || !device) {
      return jsonResponse({ error: "Could not create pairing record." }, 500);
    }

    return jsonResponse({
      deviceId: device.id,
      campaignId: device.campaign_id,
      name: device.name,
      pairingCode,
      pairingExpiresAt: device.pairing_expires_at,
    });
  } catch (err) {
    console.error("display-create-pairing error:", err);
    return jsonResponse({ error: "Unexpected error." }, 500);
  }
});
