export interface NormalizedPoint {
  normX: number;
  normY: number;
}

export interface PixelPoint {
  x: number;
  y: number;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

/** Leaflet L.CRS.Simple uses [lat, lng] with origin at bottom-left. */
export type LeafletLatLngTuple = [lat: number, lng: number];

export function clampNormalized(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError("Normalized coordinate must be a finite number.");
  return Math.min(1, Math.max(0, value));
}

export function isValidNormalizedPoint(point: NormalizedPoint): boolean {
  return (
    Number.isFinite(point.normX) &&
    Number.isFinite(point.normY) &&
    point.normX >= 0 &&
    point.normX <= 1 &&
    point.normY >= 0 &&
    point.normY <= 1
  );
}

/** Convert top-left image pixels to normalized [0..1] map coordinates. */
export function pixelToNormalized(pixel: PixelPoint, size: ImageDimensions): NormalizedPoint {
  if (size.width <= 0 || size.height <= 0) {
    throw new RangeError("Image dimensions must be positive.");
  }
  return {
    normX: clampNormalized(pixel.x / size.width),
    normY: clampNormalized(pixel.y / size.height),
  };
}

/** Convert normalized [0..1] map coordinates back to top-left image pixels. */
export function normalizedToPixel(point: NormalizedPoint, size: ImageDimensions): PixelPoint {
  if (size.width <= 0 || size.height <= 0) {
    throw new RangeError("Image dimensions must be positive.");
  }
  return {
    x: clampNormalized(point.normX) * size.width,
    y: clampNormalized(point.normY) * size.height,
  };
}

/** Convert normalized [0..1] (top-left origin) to Leaflet CRS.Simple [lat, lng] (bottom-left origin). */
export function normalizedToLeaflet(point: NormalizedPoint, size: ImageDimensions): LeafletLatLngTuple {
  if (size.width <= 0 || size.height <= 0) {
    throw new RangeError("Image dimensions must be positive.");
  }
  return [
    (1 - clampNormalized(point.normY)) * size.height,
    clampNormalized(point.normX) * size.width,
  ];
}

/** Convert Leaflet CRS.Simple [lat, lng] (bottom-left origin) to normalized [0..1] (top-left origin). */
export function leafletToNormalized(lat: number, lng: number, size: ImageDimensions): NormalizedPoint {
  if (size.width <= 0 || size.height <= 0) {
    throw new RangeError("Image dimensions must be positive.");
  }
  return {
    normX: clampNormalized(lng / size.width),
    normY: clampNormalized(1 - lat / size.height),
  };
}
