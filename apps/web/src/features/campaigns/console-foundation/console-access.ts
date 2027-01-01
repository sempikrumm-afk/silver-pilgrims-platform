export type CampaignMemberRole = "owner" | "loremaster" | "player" | "viewer";

export function hasLoremasterConsoleAccess(
  role: CampaignMemberRole | null | undefined,
): boolean {
  return role === "owner" || role === "loremaster";
}
