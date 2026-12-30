/**
 * Extracts user-facing error text from supabase.functions.invoke() responses.
 * @supabase/supabase-js replaces HTTP 4xx/5xx messages with a generic
 * "Edge Function returned a non-2xx status code", hiding the JSON `{ error }` payload.
 */
export async function extractEdgeFunctionError(
  error: unknown,
  data?: unknown,
  fallback = "Request failed.",
): Promise<string> {
  if (data && typeof data === "object" && "error" in data && typeof (data as { error: unknown }).error === "string") {
    return (data as { error: string }).error;
  }
  if (error && typeof error === "object") {
    const ctx = (error as { context?: unknown }).context;
    if (ctx && typeof ctx === "object" && "json" in ctx && typeof (ctx as Response).json === "function") {
      try {
        const cloned = typeof (ctx as Response).clone === "function" ? (ctx as Response).clone() : (ctx as Response);
        const body = await cloned.json();
        if (body && typeof body.error === "string" && body.error.trim()) return body.error;
      } catch {
        // fall through to error.message
      }
    }
    if ("message" in error && typeof (error as { message: unknown }).message === "string") {
      return (error as { message: string }).message;
    }
  }
  return fallback;
}

export function generateReadableInviteCode(prefix = "SP"): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // excludes ambiguous I, O, 0, 1
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `${prefix}-${chars.slice(0, 4)}-${chars.slice(4, 8)}`;
}
