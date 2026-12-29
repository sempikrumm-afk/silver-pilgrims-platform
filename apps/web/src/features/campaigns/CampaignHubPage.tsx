import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { sanitizeSlug } from "@silver-pilgrims/domain";
import { supabase } from "../../lib/supabase";
import type { MembershipRow } from "../../lib/types";

interface CampaignHubPageProps {
  userEmail: string;
  onOpenCampaign: (slug: string) => void;
  onNavigatePair: () => void;
  onSignOut: () => void;
}

export function CampaignHubPage({ userEmail, onOpenCampaign, onNavigatePair, onSignOut }: CampaignHubPageProps) {
  const qc = useQueryClient();
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const { data: memberships = [], isLoading } = useQuery({
    queryKey: ["memberships"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_members")
        .select("id, campaign_id, user_id, role, campaigns(id, slug, name, lotr_rules_version, description, invite_enabled, active_map_id, public_table_state, created_by, created_at)");
      if (error) throw error;
      return (data ?? []) as unknown as MembershipRow[];
    },
  });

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
      await qc.invalidateQueries({ queryKey: ["memberships"] });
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
      const { data, error } = await supabase.functions.invoke("campaign-join-invite", {
        body: { code: inviteCode.trim() },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setInviteCode("");
      await qc.invalidateQueries({ queryKey: ["memberships"] });
      setStatus({ kind: "ok", text: `Joined "${data.name}" as ${data.role}.` });
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Could not join campaign." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <header className="topbar">
        <div>
          <div className="eyebrow">Silver Pilgrims Platform · LOTR Roleplaying 5E</div>
          <h1>Campaign Hub</h1>
        </div>
        <div className="row">
          <span className="muted">{userEmail}</span>
          <button type="button" onClick={onNavigatePair}>Pair TV</button>
          <button type="button" onClick={onSignOut}>Sign Out</button>
        </div>
      </header>

      <main className="page-container stack">
        {status && <div className={`status-banner ${status.kind}`}>{status.text}</div>}

        <section className="card stack">
          <h2>Your Campaigns</h2>
          {isLoading ? (
            <p className="muted">Loading campaigns…</p>
          ) : memberships.length === 0 ? (
            <p className="muted">You have not joined any campaigns yet. Create one below or enter an invite code.</p>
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

          <form onSubmit={handleJoinCampaign} className="card stack">
            <h2>Join via Invite Code</h2>
            <p className="muted">Enter the invite code supplied by your Loremaster to join as a Player.</p>
            <div>
              <label htmlFor="camp-invite">Invite code</label>
              <input id="camp-invite" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} placeholder="e.g. GONDOR42" required />
            </div>
            <button type="submit" className="primary" disabled={busy}>Join Campaign</button>
          </form>
        </div>
      </main>
    </div>
  );
}
