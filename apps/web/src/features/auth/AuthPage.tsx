import { useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";

interface AuthPageProps {
  onNavigatePair: () => void;
}

export function AuthPage({ onNavigatePair }: AuthPageProps) {
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName.trim() || email.split("@")[0] } },
        });
        if (error) throw error;
        setStatus({ kind: "ok", text: "Account created. If email confirmation is enabled, check your inbox." });
      }
    } catch (err) {
      setStatus({ kind: "error", text: err instanceof Error ? err.message : "Authentication failed." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-container" style={{ maxWidth: 480, marginTop: "6vh" }}>
      <div className="card stack">
        <div>
          <div className="eyebrow">The Lord of the Rings Roleplaying 5E</div>
          <h1 style={{ margin: "0.2rem 0 0", fontWeight: "normal", fontSize: "1.7rem" }}>
            Adventures of the Silver Pilgrims
          </h1>
          <p className="muted" style={{ marginTop: "0.35rem" }}>
            Sign in with your account to manage heroes, campaigns, and the live Atlas.
          </p>
        </div>

        <div className="row">
          <button type="button" className={mode === "signin" ? "primary" : ""} onClick={() => setMode("signin")}>
            Sign In
          </button>
          <button type="button" className={mode === "signup" ? "primary" : ""} onClick={() => setMode("signup")}>
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack">
          {mode === "signup" && (
            <div>
              <label htmlFor="auth-name">Display name</label>
              <input id="auth-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
            </div>
          )}
          <div>
            <label htmlFor="auth-email">Email</label>
            <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Please wait…" : mode === "signin" ? "Sign In" : "Register Account"}
          </button>
        </form>

        {status && <div className={`status-banner ${status.kind}`}>{status.text}</div>}

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: "0.8rem" }}>
          <p className="muted" style={{ margin: "0 0 0.45rem" }}>Setting up a living-room television or projector?</p>
          <button type="button" onClick={onNavigatePair}>Pair a Table Display ↗</button>
        </div>
      </div>
    </div>
  );
}
