import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { inviteCodeSchema, sanitizeSlug } from "@silver-pilgrims/domain";
import { supabase } from "../../lib/supabase";
import { extractEdgeFunctionError } from "../../lib/errors";
import type { MembershipRow } from "../../lib/types";

// Remembers whether we already auto-entered a user's single campaign in this tab session
// so clicking "← Campaigns" from inside the campaign keeps them on the Hub.
let autoEnteredForUserId: string | null = null;

function isExplicitHubPath(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.pathname === "/hub" || window.location.pathname === "/hub/";
}

interface CampaignHubPageProps {
  userEmail: string;
  initialInviteCode?: string;
  onOpenCampaign: (slug: string) => void;
  onSignOut: () => void;
}

export function CampaignHubPage({ userEmail, initialInviteCode, onOpenCampaign, onSignOut }: CampaignHubPageProps) {
  const qc = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [inviteCode, setInviteCode] = useState(initialInviteCode ?? "");
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(
    initialInviteCode ? { kind: "ok", text: `Invite code ${initialInviteCode} pre-filled. Click Join Campaign to enter.` } : null,
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setUserId(data.session?.user?.id ?? null);
    });
    return () => {
      active = false;
    };
  }, [userEmail]);

  const {
    data: memberships = [],
    isLoading,
    isError,
    isSuccess,
    error: membershipsError,
    refetch: refetchMemberships,
  } = useQuery({
    queryKey: ["memberships", userId],
    enabled: Boolean(userId),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_members")
        .select(
          "id, campaign_id, user_id, role, campaigns(id, slug, name, lotr_rules_version, description, invite_enabled, invite_updated_at, table_display_enabled, table_display_token_version, active_map_id, public_table_state, created_by, created_at)",
        );
      if (error) throw error;
      return (data ?? []) as unknown as MembershipRow[];
    },
  });

  // Automatically enter a returning user's only campaign once per tab session
  // unless they opened /hub directly or arrived via an invite link (/join?code=...).
  useEffect(() => {
    if (!userId || initialInviteCode || isLoading || isError || !isSuccess) return;
    if (isExplicitHubPath()) return;
    if (autoEnteredForUserId === userId) return;
    const onlyCampaignSlug = memberships.length === 1 ? memberships[0]?.campaigns?.slug : undefined;
    if (onlyCampaignSlug) {
      autoEnteredForUserId = userId;
      onOpenCampaign(onlyCampaignSlug);
    }
  }, [userId, initialInviteCode, isLoading, isError, isSuccess, memberships, onOpenCampaign]);

  async function handleCreateCampaign(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const slug = `${sanitizeSlug(newName)}-${Math.random().toString(36).slice(2, 6)}`;
      const { data, error } = await supabase.rpc("create_campaign", {
        p_name: newName,
        p_slug: slug,
        p_description: newDesc,
      });
      if (error) throw error;
      setNewName("");
      setNewDesc("");
      await qc.invalidateQueries({ queryKey: ["memberships", userId] });
      setStatus({ kind: "ok", text: `Campaign "${data.name}" created (LOTR 5E rules v${data.lotr_rules_version}).` });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not create campaign." });
    } finally {
      setBusy(false);
    }
  }

  async function handleJoinCampaign(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      const parsed = inviteCodeSchema.safeParse(inviteCode);
      if (!parsed.success) {
        throw new Error(parsed.error.issues[0]?.message ?? "Enter a valid invite code (min 6 characters).");
      }
      const { data, error } = await supabase.functions.invoke("campaign-join-invite", {
        body: { code: parsed.data },
      });
      if (error || data?.error) {
        throw new Error(await extractEdgeFunctionError(error, data, "Could not join campaign."));
      }
      setInviteCode("");
      await qc.invalidateQueries({ queryKey: ["memberships", userId] });
      setStatus({ kind: "ok", text: `Joined "${data.name}" as ${data.role}.` });
      if (initialInviteCode) {
        window.history.replaceState({}, "", "/");
      }
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not join campaign." });
    } finally {
      setBusy(false);
    }
  }

  function handleSignOutClick() {
    autoEnteredForUserId = null;
    onSignOut();
  }

  const loadingCampaigns = !userId || isLoading;
  const joinForm = (
    <form onSubmit={handleJoinCampaign} className="card stack">
      <h2>Join via Invite Code</h2>
      <p className="muted">Enter the invite code supplied by your Loremaster (or open a <code>/join?code=…</code> link).</p>
      <div>
        <label htmlFor="camp-invite">Invite code</label>
        <input
          id="camp-invite"
          value={inviteCode}
          onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
          placeholder="e.g. SP-ABCD-2345"
          required
        />
      </div>
      <button type="submit" className="primary" disabled={busy}>Join Campaign</button>
    </form>
  );
  const createForm = (
    <form onSubmit={handleCreateCampaign} className="card stack">
      <h2>Create a Campaign</h2>
      <p className="muted">Exclusively uses The Lord of the Rings Roleplaying 5E rules engine (v1.0.0).</p>
      <div>
        <label htmlFor="camp-name">Campaign name</label>
        <input id="camp-name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Adventures of the Silver Pilgrims" required />
      </div>
      <div>
        <label htmlFor="camp-desc">Description</label>
        <textarea id="camp-desc" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} placeholder="Optional campaign summary" />
      </div>
      <button type="submit" className="primary" disabled={busy}>Create Campaign</button>
    </form>
  );

  return (
    <div>
      <header className="topbar">
        <div>
          <div className="eyebrow">Silver Pilgrims Platform · LOTR Roleplaying 5E</div>
          <h1>Campaign Hub</h1>
        </div>
        <div className="row">
          <span className="muted">{userEmail}</span>
          <button type="button" onClick={handleSignOutClick}>Sign Out</button>
        </div>
      </header>

      <main className="page-container stack">
        {status && <div className={`status-banner ${status.kind}`}>{status.text}</div>}

        <section className="card stack">
          <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0 }}>Your Campaigns</h2>
            {!loadingCampaigns && !isError && memberships.length > 0 && (
              <span className="muted" style={{ fontSize: "0.85rem" }}>All Campaigns</span>
            )}
          </div>
          {loadingCampaigns ? (
            <p className="muted">Loading campaigns…</p>
          ) : isError ? (
            <div className="status-banner error row" style={{ justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <span>
                Could not load your campaigns:{" "}
                {membershipsError instanceof Error ? membershipsError.message : "Unexpected database error."}
              </span>
              <button type="button" className="small" onClick={() => void refetchMemberships()}>
                Retry
              </button>
            </div>
          ) : memberships.length === 0 ? (
            <p className="muted">You have not joined any campaigns yet. Enter an invite code from your Loremaster or create a new campaign below.</p>
          ) : (
            <div className="grid-2">
              {memberships.map((m) =>
                m.campaigns ? (
                  <article key={m.id} className="card" style={{ background: "var(--panel-elev)" }}>
                    <div className="row" style={{ justifyContent: "space-between" }}>
                      <span className="badge">{m.role}</span>
                      <span className="muted">v{m.campaigns.lotr_rules_version}</span>
                    </div>
                    <h3 style={{ marginTop: "0.45rem" }}>{m.campaigns.name}</h3>
                    <p className="muted">{m.campaigns.description || "A Middle-earth campaign."}</p>
                    <button type="button" className="primary" onClick={() => onOpenCampaign(m.campaigns!.slug)}>
                      Open Campaign →
                    </button>
                  </article>
                ) : null,
              )}
            </div>
          )}
        </section>

        <div className="grid-2">
          {!loadingCampaigns && !isError && memberships.length === 0 ? (
            <>
              {joinForm}
              {createForm}
            </>
          ) : (
            <>
              {createForm}
              {joinForm}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
