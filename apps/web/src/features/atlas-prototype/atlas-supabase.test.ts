import { describe, expect, it } from "vitest";
import type { AtlasPlace } from "./atlas-data";
import { maps } from "./atlas-data";
import { mergeAtlasPlaces, parseWorkshopBackup, type AtlasPlaceRecord } from "./atlas-supabase";

function makeDbPlace(overrides?: Partial<AtlasPlaceRecord>): AtlasPlaceRecord {
  return {
    id: "d3000000-0000-0000-0000-000000000001",
    campaign_id: "b3000000-0000-0000-0000-00000000000a",
    map_key: "world",
    built_in_key: null,
    name: "Watcher Cairn",
    category: "Landmark",
    location_type: null,
    safe_haven_status: null,
    canon_status: "campaign",
    x: 812.5,
    y: 920.25,
    hex_q: 12,
    hex_r: 18,
    description: "An old stone cairn overlooking the ford.",
    visibility: "campaign",
    is_hidden_built_in: false,
    target_map: null,
    reference_map_url: null,
    reference_map_title: null,
    google_doc_url: null,
    google_doc_title: null,
    created_by: "a3000000-0000-0000-0000-000000000001",
    created_at: "2027-01-02T00:00:00Z",
    updated_at: "2027-01-02T00:00:00Z",
    ...overrides,
  };
}

describe("mergeAtlasPlaces", () => {
  const builtIns: AtlasPlace[] = [
    {
      name: "Rivendell",
      category: "Landmark",
      x: 807,
      y: 337,
      description: "The Last Homely House East of the Sea.",
      canonStatus: "established",
    },
    {
      name: "Osgiliath",
      category: "Ruin",
      x: 1120,
      y: 1020,
      description: "The ruined ancient capital of Gondor.",
      canonStatus: "established",
    },
    {
      name: "Unplaced Quay",
      category: "Harbor",
      x: null,
      y: null,
      description: "A built-in place without coordinates.",
    },
  ];

  it("preserves all built-in places without mutating inputs when dbPlaces is empty", () => {
    const snapshot = JSON.parse(JSON.stringify(builtIns));
    const merged = mergeAtlasPlaces(builtIns, []);

    expect(merged).toHaveLength(3);
    expect(merged[0]).toMatchObject({
      name: "Rivendell",
      x: 807,
      y: 337,
      visibility: "campaign",
    });
    expect(merged[0]?.isOverride).toBeUndefined();
    expect(merged[0]?.isCustom).toBeUndefined();
    expect(merged[2]?.x).toBeNull();
    expect(merged[2]?.y).toBeNull();
    expect(builtIns).toEqual(snapshot);
  });

  it("omits built-in places overridden with is_hidden_built_in === true", () => {
    const merged = mergeAtlasPlaces(builtIns, [
      makeDbPlace({
        id: "override-hide-osg",
        built_in_key: "Osgiliath",
        name: "Osgiliath",
        is_hidden_built_in: true,
      }),
    ]);

    expect(merged.map((p) => p.name)).toEqual(["Rivendell", "Unplaced Quay"]);
  });

  it("merges built-in overrides and attaches private Loremaster notes", () => {
    const override = makeDbPlace({
      id: "override-riv",
      built_in_key: "Rivendell",
      name: "Imladris (Rivendell)",
      category: "Stronghold",
      x: 807,
      y: 337,
      hex_q: 12,
      hex_r: -14,
      description: "Updated campaign lore for Rivendell.",
      location_type: "Sanctuary",
      safe_haven_status: "Active",
      visibility: "campaign",
      reference_map_url: "https://example.invalid/imladris",
      reference_map_title: "Valley Map",
    });

    const merged = mergeAtlasPlaces(builtIns, [override], {
      "override-riv": "Elrond holds a secret council at midsummer.",
    });

    const riv = merged[0]!;
    expect(riv).toMatchObject({
      name: "Imladris (Rivendell)",
      category: "Stronghold",
      x: 807,
      y: 337,
      hexQ: 12,
      hexR: -14,
      description: "Updated campaign lore for Rivendell.",
      locationType: "Sanctuary",
      safeHavenStatus: "Active",
      referenceMapUrl: "https://example.invalid/imladris",
      referenceMapTitle: "Valley Map",
      dbId: "override-riv",
      builtInKey: "Rivendell",
      visibility: "campaign",
      isOverride: true,
      loremasterNotes: "Elrond holds a secret council at midsummer.",
    });
  });

  it("appends custom public and loremaster-only places with notes", () => {
    const publicCustom = makeDbPlace({
      id: "custom-pub",
      name: "Watcher Cairn",
      visibility: "campaign",
    });
    const secretCustom = makeDbPlace({
      id: "custom-lm",
      name: "Hidden Orc Camp",
      category: "Stronghold",
      visibility: "loremaster",
      x: 950,
      y: 880,
      description: "Staging ground in the hills.",
    });

    const merged = mergeAtlasPlaces(builtIns, [publicCustom, secretCustom], {
      "custom-pub": "Barrow-wight beneath the stones.",
      "custom-lm": "Twenty goblins and a troll.",
    });

    expect(merged).toHaveLength(5);
    expect(merged[3]).toMatchObject({
      name: "Watcher Cairn",
      dbId: "custom-pub",
      builtInKey: null,
      visibility: "campaign",
      isCustom: true,
      loremasterNotes: "Barrow-wight beneath the stones.",
    });
    expect(merged[4]).toMatchObject({
      name: "Hidden Orc Camp",
      dbId: "custom-lm",
      builtInKey: null,
      visibility: "loremaster",
      isCustom: true,
      loremasterNotes: "Twenty goblins and a troll.",
    });
  });

  it("preserves null coordinates on unpositioned custom and overridden places without inventing coordinates", () => {
    const merged = mergeAtlasPlaces(maps.dolAmroth.places, [
      makeDbPlace({
        id: "custom-unplaced",
        map_key: "dolAmroth",
        built_in_key: null,
        name: "Unplaced Quay",
        category: "Harbor",
        x: null,
        y: null,
        hex_q: null,
        hex_r: null,
        description: "Location not yet pinned.",
      }),
    ]);

    expect(merged).toHaveLength(maps.dolAmroth.places.length + 1);
    for (const place of merged) {
      expect(place.x).toBeNull();
      expect(place.y).toBeNull();
    }
    expect(merged[merged.length - 1]).toMatchObject({
      name: "Unplaced Quay",
      dbId: "custom-unplaced",
      x: null,
      y: null,
      isCustom: true,
    });
  });

  it("does not leak hidden custom rows into merged output", () => {
    const merged = mergeAtlasPlaces(builtIns, [
      makeDbPlace({
        id: "hidden-custom",
        built_in_key: null,
        is_hidden_built_in: true,
      }),
    ]);

    expect(merged).toHaveLength(3);
  });
});

describe("parseWorkshopBackup", () => {
  it("parses object-map placeOverrides and array additions while separating private GM notes", () => {
    const raw = {
      format: "silver-pilgrims-workshop-backup-v1",
      worldData: {
        placeOverrides: {
          rivendell: {
            description: "Updated public lore for the Last Homely House.",
            imageUrl: "https://example.invalid/rivendell.jpg",
            loremasterNotes: "Elrond secretly expects Rangers at dawn.",
          },
        },
        additions: [
          {
            name: "Weathertop Watch",
            category: "Ruin",
            region: "Eriador",
            x: 680,
            y: 350,
            description: "Ancient broken watchtower.",
            gmNotes: "Witch-king scout marker.",
            visibility: "loremaster",
          },
          {
            name: "Unplaced Camp",
            category: "Settlement",
            description: "No coords yet.",
            privateNotes: "Hidden supply cache.",
          },
        ],
      },
    };

    const plan = parseWorkshopBackup(raw, maps.world.places);

    expect(plan.overrides).toHaveLength(1);
    expect(plan.overrides[0]!.publicPlace).toMatchObject({
      built_in_key: "Rivendell",
      name: "Rivendell",
      x: 807,
      y: 337,
      description: "Updated public lore for the Last Homely House.",
      image_url: "https://example.invalid/rivendell.jpg",
      visibility: "campaign",
    });
    expect("loremasterNotes" in plan.overrides[0]!.publicPlace).toBe(false);
    expect("gmNotes" in plan.overrides[0]!.publicPlace).toBe(false);
    expect(plan.overrides[0]!.privateNotes).toBe("Elrond secretly expects Rangers at dawn.");

    expect(plan.additions).toHaveLength(2);
    expect(plan.additions[0]!.publicPlace).toMatchObject({
      built_in_key: null,
      name: "Weathertop Watch",
      category: "Ruin",
      location_type: "Eriador",
      x: 680,
      y: 350,
      description: "Ancient broken watchtower.",
      visibility: "loremaster",
    });
    expect(plan.additions[0]!.privateNotes).toBe("Witch-king scout marker.");

    // Unpositioned addition must keep null x/y (never invent coordinates)
    expect(plan.additions[1]!.publicPlace.x).toBeNull();
    expect(plan.additions[1]!.publicPlace.y).toBeNull();
    expect(plan.additions[1]!.privateNotes).toBe("Hidden supply cache.");
  });

  it("rejects non-object or missing worldData backups cleanly", () => {
    expect(() => parseWorkshopBackup(null, maps.world.places)).toThrow(/JSON object/i);
    expect(() => parseWorkshopBackup({ format: "wrong" }, maps.world.places)).toThrow(
      /placeOverrides/i,
    );
  });
});
