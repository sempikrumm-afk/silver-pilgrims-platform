import { describe, expect, it, vi } from "vitest";
import {
  JOURNEY_HEX_GRID,
  JOURNEY_IMPORTED_PERIL_AREAS,
  JOURNEY_IMPORTED_RIVERS,
  maps,
} from "./atlas-data";
import {
  getJourneyHexCenter,
  getJourneyHexCorners,
  getJourneyHexGridBounds,
} from "./atlas-hex";
import { getPlaceStyle } from "./atlas-places";

vi.mock("leaflet", () => ({ default: {} }));
import { pixelToAxialHex } from "./atlas-engine";

describe("Atlas prototype source data", () => {
  it("keeps both original maps and all 55 place records", () => {
    expect(maps.world.title).toBe("The Western Lands of Middle-earth");
    expect(maps.world.image).toBe("/atlas-prototype/maps/middle-earth.png");
    expect(maps.dolAmroth.title).toBe("Dol Amroth");
    expect(maps.dolAmroth.image).toBe("/atlas-prototype/maps/dol-amroth.jpg");
    expect(maps.world.places).toHaveLength(48);
    expect(maps.dolAmroth.places).toHaveLength(7);
    expect(maps.world.places.length + maps.dolAmroth.places.length).toBe(55);
    for (const place of [...maps.world.places, ...maps.dolAmroth.places]) {
      expect(place.name.length).toBeGreaterThan(0);
      expect(place.category.length).toBeGreaterThan(0);
      expect(place.description.length).toBeGreaterThan(0);
    }
  });

  it("preserves all original positioned markers and their coordinates", () => {
    const positioned = maps.world.places.filter(
      (place) => Number.isFinite(place.x) && Number.isFinite(place.y),
    );
    expect(positioned).toHaveLength(48);
    const checksum = positioned.map((place) => `${place.x},${place.y}`).join(";") + ";";
    expect(checksum).toBe(
      "573,1085;360,1150;803,1171;735,994;1019,1159;1083,1084;1004,956;664,1051;955,1200;1063,1163;922,1147;873,1025;910,1032;1139,1018;1118,1051;1123,971;822,1074;820,966;885,1235;1070,991;833,930;1129,1019;1106,996;1082,991;1024,988;1007,984;967,972;944,960;796,845;889,937;850,867;867,808;968,792;928,738;652,851;961,946;855,918;760,851;818,896;844,908;865,907;702,771;927,1078;1017,848;780,1130;1120,1020;835,886;807,337;",
    );

    // The original Dol Amroth records have no coordinates. The original engine
    // skips them as markers, so the prototype keeps the same data.
    expect(
      maps.dolAmroth.places.filter((place) => !Number.isFinite(place.x) || !Number.isFinite(place.y)),
    ).toHaveLength(7);

    const dolAmroth = positioned.find((place) => place.name === "Dol Amroth");
    expect(dolAmroth).toMatchObject({ x: 780, y: 1130, targetMap: "dolAmroth" });
    const rivendell = positioned.find((place) => place.name === "Rivendell");
    expect(rivendell).toMatchObject({ x: 807, y: 337 });

    // Original y-axis inversion: Leaflet latitude is image height - y.
    const worldHeight = 1631;
    expect(worldHeight - rivendell!.y!).toBe(1294);
    for (const place of positioned) {
      expect(place.x!).toBeGreaterThanOrEqual(0);
      expect(place.x!).toBeLessThanOrEqual(1191);
      expect(place.y!).toBeGreaterThanOrEqual(0);
      expect(place.y!).toBeLessThanOrEqual(worldHeight);
    }
  });

  it("keeps original category icons and information fields", () => {
    const styleFor = (name: string) => {
      const place = [...maps.world.places, ...maps.dolAmroth.places].find((item) => item.name === name);
      expect(place).toBeDefined();
      return getPlaceStyle(place!);
    };
    expect(styleFor("Minas Tirith")).toEqual({ icon: "♜", cls: "city" });
    expect(styleFor("Dol Amroth")).toEqual({ icon: "♜", cls: "city" });
    expect(styleFor("Pelargir")).toEqual({ icon: "♜", cls: "city" });
    expect(styleFor("Linhir")).toEqual({ icon: "⌂", cls: "settlement" });
    expect(styleFor("Isengard")).toEqual({ icon: "⬟", cls: "stronghold" });
    expect(styleFor("Osgiliath")).toEqual({ icon: "⌑", cls: "ruin" });
    expect(styleFor("Edhellond")).toEqual({ icon: "✥", cls: "history" });
    expect(styleFor("Helm's Deep")).toEqual({ icon: "◆", cls: "landmark" });
    expect(styleFor("Harlond")).toEqual({ icon: "⚓", cls: "harbor" });
    expect(styleFor("Amon Dîn")).toEqual({ icon: "✦", cls: "beacon" });
    expect(styleFor("Paths of the Dead")).toEqual({ icon: "⌖", cls: "exploration" });
    expect(styleFor("Anfalas")).toEqual({ icon: "◉", cls: "region" });
    expect(styleFor("Rammas Echor")).toEqual({ icon: "⬢", cls: "fortification" });
    expect(styleFor("Rivendell")).toEqual({ icon: "◆", cls: "landmark" });
  });

  it("keeps all 27 baseline rivers and their hex lists", () => {
    expect(JOURNEY_IMPORTED_RIVERS).toHaveLength(27);
    expect(new Set(JOURNEY_IMPORTED_RIVERS.map((river) => river.id)).size).toBe(27);
    expect(JOURNEY_IMPORTED_RIVERS.reduce((sum, river) => sum + river.hexes.length, 0)).toBe(353);
    for (const river of JOURNEY_IMPORTED_RIVERS) {
      expect(river.name.length).toBeGreaterThan(0);
      for (const key of river.hexes) {
        expect(key).toMatch(/^-?\d+,-?\d+$/);
      }
    }
    expect(JOURNEY_IMPORTED_RIVERS.find((river) => river.name === "Anduin")?.hexes.length).toBe(78);
    expect(JOURNEY_IMPORTED_PERIL_AREAS.length).toBe(31);
  });
});

describe("Atlas prototype hex calibration", () => {
  it("uses the exact original grid constants", () => {
    expect(JOURNEY_HEX_GRID).toEqual({
      originX: 548.26085,
      originY: 599.68008,
      qStepX: 21.23628,
      qStepY: 0.03166,
      rStepX: 10.61089,
      rStepY: 18.33642,
      radius: 12.23727,
      rotationDegrees: 0.08543,
    });
  });

  it("keeps the original axial center and corner calculations", () => {
    expect(getJourneyHexCenter(0, 0)).toEqual({ x: 548.26085, y: 599.68008 });
    const center = getJourneyHexCenter(17, 20);
    expect(center.x).toBeCloseTo(1121.49541, 6);
    expect(center.y).toBeCloseTo(966.9467, 6);

    const corners = getJourneyHexCorners(center);
    expect(corners).toHaveLength(6);
    const expected = [
      [1121.5136561884212, 954.7094436028533],
      [1132.1023080067632, 960.8438734641217],
      [1132.084061818342, 973.0811298612683],
      [1121.4771638115787, 979.1839563971466],
      [1110.8885119932368, 973.0495265358783],
      [1110.906758181658, 960.8122701387316],
    ];
    corners.forEach((corner, index) => {
      expect(corner[0]).toBeCloseTo(expected[index]![0]!, 9);
      expect(corner[1]).toBeCloseTo(expected[index]![1]!, 9);
      expect(Math.hypot(corner[0] - center.x, corner[1] - center.y)).toBeCloseTo(
        JOURNEY_HEX_GRID.radius,
        9,
      );
    });
  });

  it("keeps the original grid bounds for both original map sizes", () => {
    expect(getJourneyHexGridBounds(1191, 1631)).toEqual({
      minQ: -56,
      maxQ: 49,
      minR: -35,
      maxR: 59,
    });
    expect(getJourneyHexGridBounds(900, 590)).toEqual({
      minQ: -28,
      maxQ: 35,
      minR: -35,
      maxR: 2,
    });
  });

  it("inverts getJourneyHexCenter accurately via pixelToAxialHex", () => {
    const samples: Array<[number, number]> = [
      [0, 0],
      [17, 20],
      [-12, 8],
      [5, -14],
      [-20, -10],
    ];
    for (const [q, r] of samples) {
      const center = getJourneyHexCenter(q, r);
      expect(pixelToAxialHex(center.x, center.y)).toEqual({ hexQ: q, hexR: r });
      // Nearby offset inside the hex radius should still resolve to the same hex.
      expect(pixelToAxialHex(center.x + 3, center.y - 2)).toEqual({ hexQ: q, hexR: r });
    }
  });
});
