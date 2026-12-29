import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { AuthPage } from "../features/auth/AuthPage";
import { CampaignHubPage } from "../features/campaigns/CampaignHubPage";
import { CampaignWorkspacePage } from "../features/campaigns/CampaignWorkspacePage";
import { TableDisplayPage } from "../features/table-display/TableDisplayPage";

type Route =
  | { kind: "home" }
  | { kind: "pair" }
  | { kind: "campaign"; slug: string }
  | { kind: "table"; slug: string };

function parseRoute(pathname: string): Route {
  if (pathname === "/pair") return { kind: "pair" };
  const tableMatch = /^\/c\/([^/]+)\/table\/?$/.exec(pathname);
  if (tableMatch) return { kind: "table", slug: decodeURIComponent(tableMatch[1]!) };
  const campMatch = /^\/c\/([^/]+)\/?$/.exec(pathname);
  if (campMatch) return { kind: "campaign", slug: decodeURIComponent(campMatch[1]!) };
  return { kind: "home" };
}

export function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute(window.location.pathname));
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  function navigate(path: string) {
    window.history.pushState({}, "", path);
    setRoute(parseRoute(path));
  }

  useEffect(() => {
    const onPop = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener("popstate", onPop);
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => {
      window.removeEventListener("popstate", onPop);
      sub.subscription.unsubscribe();
    };
  }, []);

  if (!ready) return <div className="page-container muted">Loading…</div>;

  if (route.kind === "pair") {
    return (
      <TableDisplayPage
        mode="pair"
        onPaired={(slug) => navigate(`/c/${encodeURIComponent(slug)}/table`)}
        onExit={() => navigate("/")}
      />
    );
  }

  if (route.kind === "table") {
    return <TableDisplayPage mode="display" slug={route.slug} onExit={() => navigate("/")} />;
  }

  if (!session || session.user.is_anonymous) {
    return <AuthPage onNavigatePair={() => navigate("/pair")} />;
  }

  if (route.kind === "campaign") {
    return (
      <CampaignWorkspacePage
        slug={route.slug}
        userId={session.user.id}
        onBack={() => navigate("/")}
      />
    );
  }

  return (
    <CampaignHubPage
      userEmail={session.user.email ?? "Signed-in user"}
      onOpenCampaign={(slug) => navigate(`/c/${encodeURIComponent(slug)}`)}
      onNavigatePair={() => navigate("/pair")}
      onSignOut={() => supabase.auth.signOut()}
    />
  );
}
