import { describe, expect, it } from "vitest";
import {
  clampNormalized,
  leafletToNormalized,
  normalizedToLeaflet,
  normalizedToPixel,
  pixelToNormalized,
  publicTableStateSchema,
  safeHttpsUrlSchema,
  minimalCharacterInputSchema,
} from "./index.js";

describe("normalized coordinate conversions", () => {
  const worldSize = { width: 1191, height: 1631 };

  it("round-trips pixel -> normalized -> pixel accurately", () => {
    const original = { x: 573, y: 1085 };
    const norm = pixelToNormalized(original, worldSize);
    expect(norm.normX).toBeGreaterThan(0);
    expect(norm.normX).toBeLessThan(1);
    const back = normalizedToPixel(norm, worldSize);
    expect(back.x).toBeCloseTo(original.x, 5);
    expect(back.y).toBeCloseTo(original.y, 5);
  });

  it("keeps the same cartographic spot across different image resolutions", () => {
    const norm = pixelToNormalized({ x: 803, y: 1171 }, worldSize);
    const doubled = { width: 2382, height: 3262 };
    const at2x = normalizedToPixel(norm, doubled);
    expect(at2x.x).toBeCloseTo(1606, 4);
    expect(at2x.y).toBeCloseTo(2342, 4);
  });

  it("round-trips Leaflet CRS.Simple [lat, lng] with flipped Y origin", () => {
    const pt = { normX: 0.25, normY: 0.8 };
    const [lat, lng] = normalizedToLeaflet(pt, worldSize);
    expect(lat).toBeCloseTo(0.2 * 1631, 5);
    expect(lng).toBeCloseTo(0.25 * 1191, 5);
    const back = leafletToNormalized(lat, lng, worldSize);
    expect(back.normX).toBeCloseTo(pt.normX, 6);
    expect(back.normY).toBeCloseTo(pt.normY, 6);
  });

  it("clamps out-of-range coordinates safely to [0, 1]", () => {
    expect(clampNormalized(-0.4)).toBe(0);
    expect(clampNormalized(1.7)).toBe(1);
    expect(() => clampNormalized(Number.NaN)).toThrow(RangeError);
  });
});

describe("domain security schemas", () => {
  it("rejects non-https URLs in safeHttpsUrlSchema", () => {
    expect(safeHttpsUrlSchema.safeParse("https://example.com/img.png").success).toBe(true);
    expect(safeHttpsUrlSchema.safeParse("").success).toBe(true);
    expect(safeHttpsUrlSchema.safeParse("javascript:alert(1)").success).toBe(false);
    expect(safeHttpsUrlSchema.safeParse("http://insecure.example/img.png").success).toBe(false);
    expect(safeHttpsUrlSchema.safeParse("data:image/png;base64,abc").success).toBe(false);
  });

  it("rejects unknown/private keys in publicTableStateSchema (strict)", () => {
    expect(publicTableStateSchema.safeParse({ showCompanySeal: true }).success).toBe(true);
    expect(
      publicTableStateSchema.safeParse({ showCompanySeal: true, loremasterNotes: "secret!" }).success,
    ).toBe(false);
  });

  it("validates minimal LOTR 5E hero input without D&D race/class/background", () => {
    const parsed = minimalCharacterInputSchema.safeParse({
      name: "Beregond of Lossarnach",
      heroicCultureLabel: "Gondorian",
      callingLabel: "Warden",
      distinctiveFeatures: ["Steadfast", "Keen-eyed"],
    });
    expect(parsed.success).toBe(true);
  });
});
