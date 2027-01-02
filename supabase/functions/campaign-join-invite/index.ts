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
      return jsonResponse({ error: "Sign in before joining a campaign." }, 401);
    }
    if (authData.user.is_anonymous) {
      return jsonResponse({ error: "Anonymous display devices cannot join as campaign members." }, 403);
    }

    const body = await req.json().catch(() => ({}));
    const code = String(body.code ?? "").trim().toUpperCase();
    if (code.length < 6) {
      return jsonResponse({ error: "Enter a valid invite code." }, 400);
    }

    const codeHash = await sha256Hex(code);
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: campaign, error: campError } = await admin
      .from("campaigns")
      .select("id, slug, name, invite_enabled")
      .eq("invite_code_hash", codeHash)
      .eq("invite_enabled", true)
      .maybeSingle();

    if (campError) {
      console.error("campaign-join-invite campaign lookup error:", campError);
      return jsonResponse({ error: "Could not verify invite code." }, 500);
    }
    if (!campaign) {
      return jsonResponse({ error: "Invite code is invalid or disabled." }, 404);
    }

    const { data: existing, error: existingError } = await admin
      .from("campaign_members")
      .select("role")
      .eq("campaign_id", campaign.id)
      .eq("user_id", authData.user.id)
      .maybeSingle();

    if (existingError) {
      console.error("campaign-join-invite membership lookup error:", existingError);
      return jsonResponse({ error: "Could not check existing campaign membership." }, 500);
    }

    if (!existing) {
      const { error: insertError } = await admin.from("campaign_members").insert({
        campaign_id: campaign.id,
        user_id: authData.user.id,
        role: "player",
      });
      if (insertError) {
        return jsonResponse({ error: "Could not join campaign." }, 500);
      }
    }

    return jsonResponse({
      campaignId: campaign.id,
      slug: campaign.slug,
      name: campaign.name,
      role: existing?.role ?? "player",
    });
  } catch (err) {
    console.error("campaign-join-invite error:", err);
    return jsonResponse({ error: "Unexpected error." }, 500);
  }
});
