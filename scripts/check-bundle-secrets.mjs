import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, extname } from "node:path";

const distDir = join(process.cwd(), "apps", "web", "dist");
const forbiddenPatterns = [
  { name: "service_role literal", regex: /SERVICE_ROLE_KEY|SUPABASE_SERVICE_ROLE/i },
  { name: "sb_secret key prefix", regex: /\bsb_secret_[A-Za-z0-9_-]{12,}/ },
  { name: "postgres connection URI", regex: /postgres(ql)?:\/\/[^/\s]+:[^@\s]+@/i },
];

// Decode any embedded JWT payloads in built assets to verify none carry role: "service_role".
const jwtRegex = /eyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;

function walk(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) results.push(...walk(full));
    else results.push(full);
  }
  return results;
}

const files = walk(distDir).filter((f) => [".js", ".mjs", ".html", ".css", ".json"].includes(extname(f)));
let violations = 0;

for (const file of files) {
  const content = readFileSync(file, "utf8");
  for (const pat of forbiddenPatterns) {
    if (pat.regex.test(content)) {
      console.error(`FAIL: ${file} matched forbidden pattern: ${pat.name}`);
      violations++;
    }
  }
  const jwts = content.match(jwtRegex) || [];
  for (const jwt of jwts) {
    try {
      const payload = JSON.parse(Buffer.from(jwt.split(".")[1], "base64url").toString("utf8"));
      if (payload.role === "service_role") {
        console.error(`FAIL: ${file} contains a JWT with role="service_role"`);
        violations++;
      }
    } catch {
      // Ignore non-JWT base64 fragments.
    }
  }
}

if (violations > 0) {
  process.exit(1);
}
console.log(`PASS: Scanned ${files.length} built asset(s) in apps/web/dist — zero service_role credentials detected.`);
