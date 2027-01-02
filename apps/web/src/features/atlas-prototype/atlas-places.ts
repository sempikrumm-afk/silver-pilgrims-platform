// Marker icon classification copied from the original Atlas index.html.

import type { AtlasPlace } from "./atlas-data";

export function matchPlaceStyle(text: string | undefined) {
  const raw = String(text || "").toLowerCase();
  if (!raw) return null;
  if (raw.includes("beacon")) return { icon: "✦", cls: "beacon", type: "beacon" };
  if (raw.includes("harbor") || raw.includes("port")) return { icon: "⚓", cls: "harbor", type: "harbor" };
  if (raw.includes("crossing") || raw.includes("ford")) return { icon: "⋈", cls: "crossing", type: "crossing" };
  if (raw.includes("stronghold") || raw.includes("fortress")) return { icon: "⬟", cls: "stronghold", type: "stronghold" };
  if (raw.includes("fortification")) return { icon: "⬢", cls: "fortification", type: "fortification" };
  if (raw.includes("ruin")) return { icon: "⌑", cls: "ruin", type: "ruin" };
  if (raw.includes("historical") || raw.includes("history")) return { icon: "✥", cls: "history", type: "historical-site" };
  if (raw.includes("exploration")) return { icon: "⌖", cls: "exploration", type: "exploration" };
  if (raw.includes("landmark")) return { icon: "◆", cls: "landmark", type: "landmark" };
  if (raw.includes("region")) return { icon: "◉", cls: "region", type: "region" };
  if (raw.includes("city") || raw.includes("capital")) return { icon: "♜", cls: "city", type: "city" };
  if (raw.includes("settlement") || raw.includes("town") || raw.includes("village")) return { icon: "⌂", cls: "settlement", type: "settlement" };
  return null;
}

export function getPlaceStyle(place: AtlasPlace) {
  const fromCategory = matchPlaceStyle(place.category);
  if (fromCategory) return { icon: fromCategory.icon, cls: fromCategory.cls };
  const fromLocationType = matchPlaceStyle(place.locationType);
  if (fromLocationType) return { icon: fromLocationType.icon, cls: fromLocationType.cls };
  return { icon: "◆", cls: "landmark" };
}
