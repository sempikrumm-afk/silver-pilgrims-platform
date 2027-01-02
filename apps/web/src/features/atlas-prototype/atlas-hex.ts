// Hex geometry and land classification copied from the original Atlas index.html.
// Coordinates stay in original image pixels. Hex conversions keep the original
// calibration, rotation, and smoothing rules unchanged.

import {
  JOURNEY_HEX_GRID,
  JOURNEY_LAND_CLASSES,
  type PerilArea,
} from "./atlas-data";

export interface Point {
  x: number;
  y: number;
}

export interface LandClass {
  id: string;
  label: string;
  color: string;
  rgb?: [number, number, number];
  lab?: [number, number, number];
}

export interface LandClassification {
  id: string;
  label: string;
  color: string;
  distance?: number;
  margin?: number;
  review?: boolean;
  manual?: boolean;
}

export interface TerrainData {
  id: string;
  label: string;
  dc: number;
  color: string;
  difficult: boolean;
  difficultyManual: boolean;
  manual: boolean;
}

export interface HexRecord {
  q: number;
  r: number;
  x: number;
  y: number;
  classification: LandClassification;
  landClass?: LandClass;
}

export interface HexData {
  q: number;
  r: number;
  x: number;
  y: number;
  id: string;
  landClass: LandClass | undefined;
  terrainData: TerrainData;
  perilArea: PerilArea | null;
  classificationConfidence: string;
  manual: boolean;
}

export function getJourneyHexCenter(q: number, r: number): Point {
  return {
    x:
      JOURNEY_HEX_GRID.originX +
      JOURNEY_HEX_GRID.qStepX * q +
      JOURNEY_HEX_GRID.rStepX * r,
    y:
      JOURNEY_HEX_GRID.originY +
      JOURNEY_HEX_GRID.qStepY * q +
      JOURNEY_HEX_GRID.rStepY * r,
  };
}

export function getJourneyHexCorners(center: Point): Array<[number, number]> {
  const corners: Array<[number, number]> = [];
  const rotation = JOURNEY_HEX_GRID.rotationDegrees || 0;
  for (let i = 0; i < 6; i++) {
    const angle = ((-90 + rotation + i * 60) * Math.PI) / 180;
    corners.push([
      center.x + JOURNEY_HEX_GRID.radius * Math.cos(angle),
      center.y + JOURNEY_HEX_GRID.radius * Math.sin(angle),
    ]);
  }
  return corners;
}

export function getJourneyHexGridBounds(width: number, height: number) {
  // Convert the four image corners back into axial q/r coordinates.
  // A two-cell margin includes cells whose polygons touch the map edges.
  const det =
    JOURNEY_HEX_GRID.qStepX * JOURNEY_HEX_GRID.rStepY -
    JOURNEY_HEX_GRID.rStepX * JOURNEY_HEX_GRID.qStepY;

  const imageCorners = [
    [0, 0],
    [width, 0],
    [0, height],
    [width, height],
  ];

  const axialCorners = imageCorners.map((point) => {
    const dx = point[0]! - JOURNEY_HEX_GRID.originX;
    const dy = point[1]! - JOURNEY_HEX_GRID.originY;
    return {
      q: (dx * JOURNEY_HEX_GRID.rStepY - JOURNEY_HEX_GRID.rStepX * dy) / det,
      r: (JOURNEY_HEX_GRID.qStepX * dy - dx * JOURNEY_HEX_GRID.qStepY) / det,
    };
  });

  const qValues = axialCorners.map((point) => point.q);
  const rValues = axialCorners.map((point) => point.r);

  return {
    minQ: Math.floor(Math.min(...qValues)) - 2,
    maxQ: Math.ceil(Math.max(...qValues)) + 2,
    minR: Math.floor(Math.min(...rValues)) - 2,
    maxR: Math.ceil(Math.max(...rValues)) + 2,
  };
}

export function rgbToLab(rgb: readonly number[]): [number, number, number] {
  function linearize(value: number) {
    value /= 255;
    return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  }
  const r = linearize(rgb[0]!);
  const g = linearize(rgb[1]!);
  const b = linearize(rgb[2]!);
  const x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175;
  const z = (r * 0.0193339 + g * 0.119192 + b * 0.9503041) / 1.08883;
  function pivot(value: number) {
    return value > 0.008856451679 ? Math.cbrt(value) : 7.787037037 * value + 16 / 116;
  }
  const fx = pivot(x);
  const fy = pivot(y);
  const fz = pivot(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

export function getLandClassesWithLab(): LandClass[] {
  return JOURNEY_LAND_CLASSES.map((landClass) => ({
    ...landClass,
    lab: rgbToLab(landClass.rgb!),
  }));
}

export type LandSampler = (x: number, y: number) => LandClassification | null;

export function createLandSampler(
  image: HTMLImageElement,
  width: number,
  height: number,
  landClasses: LandClass[],
): LandSampler {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });

  if (!context) {
    return () => null;
  }

  try {
    context.drawImage(image, 0, 0, width, height);
    const pixels = context.getImageData(0, 0, width, height).data;

    return function classifyMapPoint(x, y) {
      // The lower-left map legend is not geographical land.
      if (x < 455 && y > 1210) return null;

      const sampleDistance = JOURNEY_HEX_GRID.radius * 0.36;
      const offsets = [
        [0, 0],
        [0, -sampleDistance],
        [sampleDistance * 0.866, -sampleDistance * 0.5],
        [sampleDistance * 0.866, sampleDistance * 0.5],
        [0, sampleDistance],
        [-sampleDistance * 0.866, sampleDistance * 0.5],
        [-sampleDistance * 0.866, -sampleDistance * 0.5],
      ];

      const samples: Array<[number, number, number]> = [];
      let landSamples = 0;
      offsets.forEach((offset) => {
        const sampleX = Math.max(0, Math.min(width - 1, Math.round(x + offset[0]!)));
        const sampleY = Math.max(0, Math.min(height - 1, Math.round(y + offset[1]!)));
        const index = (sampleY * width + sampleX) * 4;
        const rgb: [number, number, number] = [
          pixels[index] ?? 0,
          pixels[index + 1] ?? 0,
          pixels[index + 2] ?? 0,
        ];
        samples.push(rgb);
        if (rgb[0] - rgb[1] > 8 && rgb[0] > rgb[2] + 5) landSamples++;
      });

      // Sea and non-geographical areas are excluded from the journey grid.
      if (landSamples < 3) return null;

      const median = ([0, 1, 2] as const).map((channel) => {
        const values = samples
          .map((sample) => sample[channel])
          .sort((a, b) => a - b);
        return values[Math.floor(values.length / 2)]!;
      });
      const lab = rgbToLab(median);
      const distances = landClasses
        .map((landClass) => {
          const classLab = landClass.lab ?? rgbToLab(landClass.rgb ?? [0, 0, 0]);
          const dl = lab[0] - classLab[0];
          const da = lab[1] - classLab[1];
          const db = lab[2] - classLab[2];
          return { landClass, distance: Math.sqrt(dl * dl + da * da + db * db) };
        })
        .sort((a, b) => a.distance - b.distance);

      const nearest = distances[0]!;
      const second = distances[1]!;
      return {
        id: nearest.landClass.id,
        label: nearest.landClass.label,
        color: nearest.landClass.color,
        distance: nearest.distance,
        margin: second.distance - nearest.distance,
        review: nearest.distance > 20 || second.distance - nearest.distance < 4,
      };
    };
  } catch (error) {
    console.warn("Journey land classification could not read the map image.", error);
    return () => null;
  }
}

export function smoothJourneyClassifications(
  records: HexRecord[],
  landClasses: LandClass[],
) {
  const directions = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, -1],
    [-1, 1],
  ];
  let current = new Map<string, string>();
  records.forEach((record) => {
    current.set(record.q + "," + record.r, record.classification.id);
  });

  // Two conservative passes remove isolated pixel-sampling errors without
  // allowing a single neighboring cell to move a regional boundary.
  for (let pass = 0; pass < 2; pass++) {
    const next = new Map(current);
    records.forEach((record) => {
      const key = record.q + "," + record.r;
      const neighbors: string[] = [];
      directions.forEach((direction) => {
        const neighbor = current.get(
          record.q + direction[0]! + "," + (record.r + direction[1]!),
        );
        if (neighbor) neighbors.push(neighbor);
      });
      if (neighbors.length < 4) return;
      const tally: Record<string, number> = {};
      neighbors.forEach((id) => {
        tally[id] = (tally[id] || 0) + 1;
      });
      const winner = Object.keys(tally).sort((a, b) => tally[b]! - tally[a]!)[0];
      if (winner !== undefined && winner !== current.get(key) && tally[winner]! >= 4) {
        next.set(key, winner);
      }
    });
    current = next;
  }

  records.forEach((record) => {
    const id = current.get(record.q + "," + record.r);
    const landClass = landClasses.find((item) => item.id === id);
    if (landClass) record.landClass = landClass;
  });
}
