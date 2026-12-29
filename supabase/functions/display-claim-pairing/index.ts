import { createClient } from "jsr:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse, sha256Hex } from "../_shared/utils.ts";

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
    if (authError || !authData.user) {
      return jsonResponse({ error: "Device session required." }, 401);
    }
    if (!authData.user.is_anonymous) {
      return jsonResponse({ error: "Table Display pairing requires an anonymous device session." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const code = String(body.pairingCode ?? "").trim().toUpperCase();
    if (code.length < 6) {
      return jsonResponse({ error: "Enter a valid pairing code." }, 400);
    }

    const codeHash = await sha256Hex(code);
    const nowIso = new Date().toISOString();
    const admin = createClient(supabaseUrl, serviceRoleKey);

    const { data: device, error: findError } = await admin
      .from("display_devices")
      .select("id, campaign_id, name, pairing_expires_at, revoked_at")
      .eq("pairing_code_hash", codeHash)
      .is("revoked_at", null)
      .is("auth_user_id", null)
      .gt("pairing_expires_at", nowIso)
      .maybeSingle();

    if (findError || !device) {
      return jsonResponse({ error: "Pairing code is invalid, already used, or expired." }, 404);
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const { error: updateError } = await admin
      .from("display_devices")
      .update({
        auth_user_id: authData.user.id,
        pairing_code_hash: null,
        pairing_expires_at: null,
        paired_at: nowIso,
        expires_at: expiresAt,
        last_seen_at: nowIso,
      })
      .eq("id", device.id)
      .is("auth_user_id", null);

    if (updateError) {
      return jsonResponse({ error: "Could not complete device pairing." }, 500);
    }

    const { data: campaign } = await admin
      .from("campaigns")
      .select("slug, name")
      .eq("id", device.campaign_id)
      .single();

    return jsonResponse({
      deviceId: device.id,
      campaignId: device.campaign_id,
      campaignSlug: campaign?.slug ?? "",
      campaignName: campaign?.name ?? "",
      name: device.name,
      expiresAt,
    });
  } catch (err) {
    console.error("display-claim-pairing error:", err);
    return jsonResponse({ error: "Unexpected error." }, 500);
  }
});
