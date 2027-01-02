import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { AuthPage } from "../features/auth/AuthPage";
import { CampaignHubPage } from "../features/campaigns/CampaignHubPage";
import { CampaignWorkspacePage } from "../features/campaigns/CampaignWorkspacePage";
import { TableDisplayPage } from "../features/table-display/TableDisplayPage";
import { AtlasPrototypePage } from "../features/atlas-prototype/AtlasPrototypePage";
import {
  isCampaignSectionKey,
  type CampaignSectionKey,
} from "../features/campaigns/console-foundation/CampaignSectionNav";

export type CharacterRoute =
  | { mode: "new" }
  | { mode: "sheet"; characterId: string }
  | { mode: "edit"; characterId: string };

type Route =
  | { kind: "home"; inviteCode?: string }
  | { kind: "tv"; token: string }
  | { kind: "campaign"; slug: string; section: CampaignSectionKey; characterRoute?: CharacterRoute }
  | { kind: "legacy-table"; slug: string }
  | { kind: "atlas-prototype" };

export function campaignSectionPath(slug: string, section: CampaignSectionKey): string {
  const base = `/c/${encodeURIComponent(slug)}`;
  return section === "company" ? base : `${base}/${section}`;
}

export function characterCreatePath(slug: string): string {
  return `/c/${encodeURIComponent(slug)}/characters/new`;
}

export function characterSheetPath(slug: string, characterId: string): string {
  return `/c/${encodeURIComponent(slug)}/characters/${encodeURIComponent(characterId)}`;
}

export function characterEditPath(slug: string, characterId: string): string {
  return `/c/${encodeURIComponent(slug)}/characters/${encodeURIComponent(characterId)}/edit`;
}

export function parseRoute(pathname: string, search: string, hash: string): Route {
  if (import.meta.env.DEV && (pathname === "/atlas-prototype" || pathname === "/atlas-prototype/")) {
    return { kind: "atlas-prototype" };
  }
  if (pathname === "/tv" || pathname === "/tv/") {
    return { kind: "tv", token: hash.startsWith("#") ? hash.slice(1).trim() : "" };
  }
  const tableMatch = /^\/c\/([^/]+)\/table\/?$/.exec(pathname);
  if (tableMatch) {
    const hashTok = hash.startsWith("#") ? hash.slice(1).trim() : "";
    if (hashTok.length >= 32) return { kind: "tv", token: hashTok };
    return { kind: "legacy-table", slug: decodeURIComponent(tableMatch[1]!) };
  }
  if (pathname === "/join" || pathname === "/join/") {
    const params = new URLSearchParams(search);
    return { kind: "home", inviteCode: (params.get("code") ?? "").trim().toUpperCase() };
  }
  const charNewMatch = /^\/c\/([^/]+)\/characters\/new\/?$/.exec(pathname);
  if (charNewMatch) {
    return {
      kind: "campaign",
      slug: decodeURIComponent(charNewMatch[1]!),
      section: "company",
      characterRoute: { mode: "new" },
    };
  }
  const charEditMatch = /^\/c\/([^/]+)\/characters\/([^/]+)\/edit\/?$/.exec(pathname);
  if (charEditMatch) {
    return {
      kind: "campaign",
      slug: decodeURIComponent(charEditMatch[1]!),
      section: "company",
      characterRoute: { mode: "edit", characterId: decodeURIComponent(charEditMatch[2]!) },
    };
  }
  const charSheetMatch = /^\/c\/([^/]+)\/characters\/([^/]+)\/?$/.exec(pathname);
  if (charSheetMatch) {
    return {
      kind: "campaign",
      slug: decodeURIComponent(charSheetMatch[1]!),
      section: "company",
      characterRoute: { mode: "sheet", characterId: decodeURIComponent(charSheetMatch[2]!) },
    };
  }
  const campMatch = /^\/c\/([^/]+)(?:\/([^/]+))?\/?$/.exec(pathname);
  if (campMatch) {
    const rawSection = campMatch[2] ? decodeURIComponent(campMatch[2]) : "";
    return {
      kind: "campaign",
      slug: decodeURIComponent(campMatch[1]!),
      section: isCampaignSectionKey(rawSection) ? rawSection : "company",
    };
  }
  return { kind: "home" };
}

export function App() {
  const [route, setRoute] = useState<Route>(() =>
    parseRoute(window.location.pathname, window.location.search, window.location.hash),
  );
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  function navigate(path: string) {
    window.history.pushState({}, "", path);
    setRoute(parseRoute(window.location.pathname, window.location.search, window.location.hash));
  }

  useEffect(() => {
    const onLocChange = () =>
      setRoute(parseRoute(window.location.pathname, window.location.search, window.location.hash));
    window.addEventListener("popstate", onLocChange);
    window.addEventListener("hashchange", onLocChange);
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      window.removeEventListener("popstate", onLocChange);
      window.removeEventListener("hashchange", onLocChange);
      sub.subscription.unsubscribe();
    };
  }, []);

  // Development-only prototype route. It is not reachable in production builds.
  if (route.kind === "atlas-prototype") {
    return <AtlasPrototypePage />;
  }

  if (!ready) return <div className="page-container muted">Loading…</div>;

  // Direct zero-pairing Table Display URL (/tv#<capability-token>)
  if (route.kind === "tv") {
    return <TableDisplayPage capabilityToken={route.token} onExit={() => navigate("/")} />;
  }

  if (route.kind === "legacy-table") {
    return (
      <div className="page-container" style={{ maxWidth: 520, marginTop: "8vh" }}>
        <div className="card stack">
          <div className="eyebrow">Table Display</div>
          <h2>Direct TV Link Required</h2>
          <p className="muted">
            Table Displays now open directly via the secret <code>/tv#…</code> link from the Loremaster Console
            (no pairing code required).
          </p>
          <button type="button" onClick={() => navigate("/")}>← Back to Campaigns</button>
        </div>
      </div>
    );
  }

  if (!session || session.user.is_anonymous) {
    return <AuthPage />;
  }

  if (route.kind === "campaign") {
    const meta = (session.user.user_metadata ?? {}) as Record<string, unknown>;
    const displayName =
      (typeof meta.display_name === "string" && meta.display_name.trim()) ||
      (typeof meta.full_name === "string" && meta.full_name.trim()) ||
      (typeof meta.name === "string" && meta.name.trim()) ||
      session.user.email?.split("@")[0] ||
      "Traveller";
    return (
      <CampaignWorkspacePage
        slug={route.slug}
        userId={session.user.id}
        userEmail={session.user.email ?? ""}
        userDisplayName={displayName}
        activeSection={route.section}
        characterRoute={route.characterRoute}
        onSelectSection={(section) => navigate(campaignSectionPath(route.slug, section))}
        onOpenCharacterCreator={() => navigate(characterCreatePath(route.slug))}
        onOpenCharacterSheet={(characterId) => navigate(characterSheetPath(route.slug, characterId))}
        onEditCharacterChoices={(characterId) => navigate(characterEditPath(route.slug, characterId))}
        onBack={() => navigate("/")}
      />
    );
  }

  return (
    <CampaignHubPage
      userEmail={session.user.email ?? "Signed-in user"}
      initialInviteCode={route.inviteCode}
      onOpenCampaign={(slug) => navigate(`/c/${encodeURIComponent(slug)}`)}
      onSignOut={() => supabase.auth.signOut()}
    />
  );
}
