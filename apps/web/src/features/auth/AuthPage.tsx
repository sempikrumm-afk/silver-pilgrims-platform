import { useState, type FormEvent } from "react";
import { supabase } from "../../lib/supabase";

export function AuthPage() {
  const [mode, setMode] = useState<"signin" | "signup" | "magic">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [status, setStatus] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const redirectTo = typeof window !== "undefined" ? window.location.href : undefined;

  async function handleGoogleSignIn() {
    setBusy(true);
    setStatus(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });
      if (error) throw error;
    } catch (err) {
      setStatus({
        kind: "error",
        text: err instanceof Error ? err.message : "Google sign-in is not configured in this environment yet.",
      });
      setBusy(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirectTo },
        });
        if (error) throw error;
        setStatus({ kind: "ok", text: "Magic sign-in link sent. Check your email inbox (or local Mailpit on port 54324)." });
      } else {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match. Please enter the same password in both fields.");
        }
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
            Sign in to access your campaigns, heroes, and the live Middle-earth Atlas.
          </p>
        </div>

        <button type="button" onClick={handleGoogleSignIn} disabled={busy} style={{ width: "100%" }}>
          Continue with Google
        </button>

        <div className="muted" style={{ textAlign: "center", fontSize: "0.78rem" }}>
          — or use email —
        </div>

        <div className="row">
          <button type="button" className={mode === "signin" ? "primary small" : "small"} onClick={() => setMode("signin")}>
            Password Sign In
          </button>
          <button type="button" className={mode === "magic" ? "primary small" : "small"} onClick={() => setMode("magic")}>
            Magic Link
          </button>
          <button type="button" className={mode === "signup" ? "primary small" : "small"} onClick={() => setMode("signup")}>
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
          {mode !== "magic" && (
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
          )}
          {mode === "signup" && (
            <div>
              <label htmlFor="auth-confirm-password">Confirm password</label>
              <input
                id="auth-confirm-password"
                type="password"
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>
          )}
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Please wait…" : mode === "signin" ? "Sign In" : mode === "magic" ? "Send Magic Link" : "Register Account"}
          </button>
        </form>

        {status && <div className={`status-banner ${status.kind}`}>{status.text}</div>}

        <div style={{ borderTop: "1px solid var(--border)", paddingTop: "0.75rem" }}>
          <p className="muted" style={{ margin: 0 }}>
            Opening a television display? Bookmark the direct <code>/tv#…</code> link from your Loremaster Console — no sign-in or pairing code required.
          </p>
        </div>
      </div>
    </div>
  );
}
