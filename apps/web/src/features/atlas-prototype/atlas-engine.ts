// Isolated mount of the original Atlas Leaflet engine.
// Adapted from the original index.html so it can run inside one React component.
// All DOM lookups and listeners stay inside the supplied root element.

import L from "leaflet";
import {
  JOURNEY_HEX_DEFAULT_STYLE,
  JOURNEY_HEX_GRID,
  JOURNEY_IMPORTED_DIFFICULT_GROUND,
  JOURNEY_IMPORTED_EVENT_TERRAIN,
  JOURNEY_IMPORTED_OVERRIDES,
  JOURNEY_IMPORTED_PERIL_AREAS,
  JOURNEY_IMPORTED_RIVERS,
  JOURNEY_MANUAL_CLASSES,
  JOURNEY_PERIL_COLORS,
  JOURNEY_TERRAIN_TYPES,
  maps,
  type AtlasMapConfig,
  type AtlasPlace,
  type JourneyRiver,
  type PerilArea,
} from "./atlas-data";
import { getPlaceStyle } from "./atlas-places";
import {
  createLandSampler,
  getJourneyHexCenter,
  getJourneyHexCorners,
  getJourneyHexGridBounds,
  getLandClassesWithLab,
  smoothJourneyClassifications,
  type HexData,
  type HexRecord,
  type LandSampler,
} from "./atlas-hex";

export type AtlasMapKey = "world" | "dolAmroth";
type AtlasMapId = AtlasMapKey;

export interface AtlasEnginePlace extends AtlasPlace {
  dbId?: string;
  builtInKey?: string | null;
  hexQ?: number | null;
  hexR?: number | null;
  visibility?: "campaign" | "loremaster";
  isOverride?: boolean;
  isCustom?: boolean;
  loremasterNotes?: string;
}

export interface AtlasMapClickInfo {
  mapKey: AtlasMapKey;
  x: number;
  y: number;
  hexQ: number | null;
  hexR: number | null;
}

export interface AtlasCompanyMarker {
  label: string;
  x: number;
  y: number;
  hexQ?: number | null;
  hexR?: number | null;
  isVisibleToPlayers: boolean;
}

export type AtlasPlacementMode = "none" | "company" | "place";

export interface AtlasMountOptions {
  isLoremaster?: boolean;
  onMapKeyChange?: (mapKey: AtlasMapKey) => void;
  onSelectPlace?: (place: AtlasEnginePlace | null) => void;
  onMapClick?: (coords: AtlasMapClickInfo) => void;
}

export interface AtlasController {
  destroy: () => void;
  setPlacesForMap: (mapKey: AtlasMapKey, places: AtlasEnginePlace[]) => void;
  setCompanyPosition: (mapKey: AtlasMapKey, position: AtlasCompanyMarker | null) => void;
  setPlacementMode: (mode: AtlasPlacementMode) => void;
  selectPlace: (place: AtlasEnginePlace | null) => void;
  setMapKey: (mapKey: AtlasMapKey) => void;
  getActiveMapKey: () => AtlasMapKey;
}

/**
 * Inverse of getJourneyHexCenter using the exact unmodified JOURNEY_HEX_GRID
 * constants and standard cube rounding to find the nearest axial hex.
 */
export function pixelToAxialHex(x: number, y: number): { hexQ: number; hexR: number } {
  const det =
    JOURNEY_HEX_GRID.qStepX * JOURNEY_HEX_GRID.rStepY -
    JOURNEY_HEX_GRID.rStepX * JOURNEY_HEX_GRID.qStepY;
  const dx = x - JOURNEY_HEX_GRID.originX;
  const dy = y - JOURNEY_HEX_GRID.originY;
  const qf = (dx * JOURNEY_HEX_GRID.rStepY - JOURNEY_HEX_GRID.rStepX * dy) / det;
  const rf = (JOURNEY_HEX_GRID.qStepX * dy - dx * JOURNEY_HEX_GRID.qStepY) / det;
  const sf = -qf - rf;
  let q = Math.round(qf);
  let r = Math.round(rf);
  const s = Math.round(sf);
  const qDiff = Math.abs(q - qf);
  const rDiff = Math.abs(r - rf);
  const sDiff = Math.abs(s - sf);
  if (qDiff > rDiff && qDiff > sDiff) {
    q = -r - s;
  } else if (rDiff > sDiff) {
    r = -q - s;
  }
  return { hexQ: q === 0 ? 0 : q, hexR: r === 0 ? 0 : r };
}

interface InfoContent {
  name: string;
  category?: string;
  description?: string;
  imageUrl?: string;
  targetMap?: string;
  referenceMapUrl?: string;
  referenceMapTitle?: string;
  googleDocUrl?: string;
  googleDocTitle?: string;
  calibrationSample?: unknown;
}

interface RiverState {
  id: string;
  name: string;
  hexes: string[];
}

type HexLayer = L.Polygon & { journeyHexData: HexData };

function normalizeJourneyRivers(riverList: JourneyRiver[]): RiverState[] {
  const seenIds = new Set<string>();
  return riverList
    .map((river, index) => {
      if (!river || typeof river.id !== "string" || !river.id || seenIds.has(river.id)) {
        return null;
      }
      seenIds.add(river.id);
      const hexes = Array.isArray(river.hexes)
        ? [...new Set(river.hexes.filter((key) => typeof key === "string" && /^-?\d+,-?\d+$/.test(key)))]
        : [];
      const name =
        String(river.name || "River " + (index + 1)).trim().slice(0, 70) ||
        "River " + (index + 1);
      return { id: river.id, name, hexes };
    })
    .filter((river): river is RiverState => Boolean(river));
}

function normalizePerilAreas(areaList: PerilArea[]): PerilArea[] {
  const seenIds = new Set<string>();
  return areaList
    .map((area, index) => {
      if (!area || typeof area.id !== "string" || seenIds.has(area.id)) return null;
      seenIds.add(area.id);
      const rating = Number(area.rating);
      const hexes = Array.isArray(area.hexes)
        ? [...new Set(area.hexes.filter((key) => typeof key === "string" && /^-?\d+,-?\d+$/.test(key)))]
        : [];
      return {
        id: area.id,
        name:
          String(area.name || "Perilous Area " + (index + 1)).trim().slice(0, 70) ||
          "Perilous Area " + (index + 1),
        rating: Number.isInteger(rating) && rating >= 1 ? rating : 1,
        color: JOURNEY_PERIL_COLORS.includes(area.color)
          ? area.color
          : JOURNEY_PERIL_COLORS[index % JOURNEY_PERIL_COLORS.length]!,
        hexes,
      };
    })
    .filter((area): area is PerilArea => Boolean(area));
}

function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] ?? character;
  });
}

function makePlaceIcon(place: AtlasEnginePlace) {
  const style = getPlaceStyle(place);
  const lmClass = place.visibility === "loremaster" ? " is-loremaster-only" : "";
  return L.divIcon({
    className: "",
    html: '<div class="place-icon ' + style.cls + lmClass + '">' + style.icon + "</div>",
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function makeCompanyIcon(position: AtlasCompanyMarker, showHiddenBadge: boolean) {
  const hiddenClass = showHiddenBadge ? " is-hidden-from-players" : "";
  const badgeHtml = showHiddenBadge ? '<span class="company-marker-badge">Hidden</span>' : "";
  return L.divIcon({
    className: "",
    html:
      '<div class="company-map-marker' + hiddenClass + '">' +
      '<div class="company-marker-seal">✧</div>' +
      '<span class="company-marker-label">' + escapeHtml(position.label) + "</span>" +
      badgeHtml +
      "</div>",
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

function getLineStyle(line: NonNullable<AtlasMapConfig["lines"]>[number]) {
  const category = String(line.category || "").toLowerCase();
  if (category.includes("river")) {
    return { color: line.color || "#4a91bd", weight: line.weight || 4, dashArray: null };
  }
  if (category.includes("footpath")) {
    return { color: line.color || "#d0b18a", weight: line.weight || 2, dashArray: line.dashArray || "2 7" };
  }
  if (category.includes("path")) {
    return { color: line.color || "#b78a58", weight: line.weight || 3, dashArray: line.dashArray || "9 7" };
  }
  return { color: line.color || "#d6ad50", weight: line.weight || 4, dashArray: line.dashArray || null };
}

export function mountAtlasPrototype(root: HTMLElement, options?: AtlasMountOptions): () => void {
  return createAtlasController(root, options).destroy;
}

export function createAtlasController(root: HTMLElement, options: AtlasMountOptions = {}): AtlasController {
  function field<T extends HTMLElement>(name: string): T {
    const element = root.querySelector<T>('[data-atlas="' + name + '"]');
    if (!element) throw new Error("Atlas prototype element not found: " + name);
    return element;
  }

  const mapElement = field<HTMLDivElement>("map");
  const titleElement = field<HTMLElement>("title");
  const subtitleElement = field<HTMLElement>("subtitle");
  const backButton = field<HTMLButtonElement>("back");
  const riverToggle = field<HTMLInputElement>("riverToggle");
  const infoCategory = field<HTMLDivElement>("infoCategory");
  const infoTitle = field<HTMLHeadingElement>("infoTitle");
  const infoText = field<HTMLDivElement>("infoText");
  const infoImageWrap = field<HTMLDivElement>("infoImageWrap");
  const infoImage = field<HTMLImageElement>("infoImage");
  const infoActions = field<HTMLDivElement>("infoActions");
  const coordinateReadout = field<HTMLDivElement>("coordinateReadout");
  const placeList = field<HTMLDivElement>("placeList");

  let destroyed = false;
  let imageLoadToken = 0;

  const map = L.map(mapElement, {
    crs: L.CRS.Simple,
    minZoom: -3,
    maxZoom: 3,
    zoomSnap: 0.25,
    zoomDelta: 0.5,
    maxBoundsViscosity: 0.15,
  });

  // Dedicated non-interactive panes keep painted rivers (420) and river name
  // labels (430) above hex overlays (400) and strictly below POI markers (600).
  const riverPane = map.createPane("riverPane");
  riverPane.style.zIndex = "420";
  riverPane.style.pointerEvents = "none";
  const riverLabelPane = map.createPane("riverLabelPane");
  riverLabelPane.style.zIndex = "430";
  riverLabelPane.style.pointerEvents = "none";
  const companyPane = map.createPane("companyPane");
  companyPane.style.zIndex = "650";
  const riverRenderer = L.svg({ pane: "riverPane" });

  const markerLayer = L.layerGroup().addTo(map);
  const companyLayer = L.layerGroup().addTo(map);
  const lineLayer = L.featureGroup().addTo(map);
  const riverLayer = L.layerGroup().addTo(map);
  const riverLabelLayer = L.layerGroup().addTo(map);
  const journeyOverlayLayer = L.featureGroup().addTo(map);
  const journeyHexRenderer = L.canvas({ padding: 0.5 });

  let imageOverlay: L.ImageOverlay | null = null;
  let activeMapId: AtlasMapId | null = null;
  let activeImageSize: { width: number; height: number } | null = null;
  let activeLandSampler: LandSampler | null = null;
  let selectedJourneyHexLayer: HexLayer | null = null;
  let showRivers = false;
  let placementMode: AtlasPlacementMode = "none";

  const placesOverrideByMap: Partial<Record<AtlasMapId, AtlasEnginePlace[]>> = {};
  const companyByMap: Partial<Record<AtlasMapId, AtlasCompanyMarker | null>> = {};

  const mapViewCache: Partial<Record<AtlasMapId, { center: [number, number]; zoom: number }>> = {};
  const journeyClassifiedHexes = new Map<string, HexRecord & { landClass?: ReturnType<typeof getLandClassesWithLab>[number] }>();
  const landClasses = getLandClassesWithLab();

  // The prototype uses the embedded baseline only. It does not read or write
  // browser storage, so no mutable global state is shared between mounts.
  const rivers = normalizeJourneyRivers(JOURNEY_IMPORTED_RIVERS);
  const riverHexIndex = new Map<string, RiverState[]>();
  rivers.forEach((river) => {
    river.hexes.forEach((key) => {
      let list = riverHexIndex.get(key);
      if (!list) {
        list = [];
        riverHexIndex.set(key, list);
      }
      list.push(river);
    });
  });

  const perilAreas = normalizePerilAreas(JOURNEY_IMPORTED_PERIL_AREAS);
  const perilHexIndex = new Map<string, string>();
  perilAreas.forEach((area) => {
    area.hexes.forEach((key) => {
      if (!perilHexIndex.has(key)) perilHexIndex.set(key, area.id);
    });
  });

  const manualOverrides = new Map<string, string>(
    Object.entries(JOURNEY_IMPORTED_OVERRIDES).filter(([key, value]) => {
      return /^-?\d+,-?\d+$/.test(key) && ["dark", "border", "wild", "impassable"].includes(value);
    }),
  );
  const terrainOverrides = new Map<string, string>(
    Object.entries(JOURNEY_IMPORTED_EVENT_TERRAIN).filter(([key, value]) => {
      return /^-?\d+,-?\d+$/.test(key) && ["road", "open", "hard"].includes(value);
    }),
  );
  const difficultOverrides = new Map<string, string>(
    Object.entries(JOURNEY_IMPORTED_DIFFICULT_GROUND).filter(([key, value]) => {
      return /^-?\d+,-?\d+$/.test(key) && ["yes", "no"].includes(value);
    }),
  );

  function getMapPlaces(mapId: AtlasMapId): AtlasEnginePlace[] {
    return placesOverrideByMap[mapId] ?? maps[mapId].places;
  }

  function emitMapClick(x: number, y: number, hexQ: number | null, hexR: number | null) {
    if (!activeMapId) return;
    options.onMapClick?.({
      mapKey: activeMapId,
      x,
      y,
      hexQ,
      hexR,
    });
  }

  function getJourneyRiversForHex(q: number, r: number): RiverState[] {
    return riverHexIndex.get(q + "," + r) || [];
  }

  function getRiverLabelCenter(river: RiverState) {
    const points = (river.hexes || [])
      .map((key) => {
        const parts = key.split(",").map(Number);
        if (parts.length !== 2 || !parts.every(Number.isFinite)) return null;
        return getJourneyHexCenter(parts[0]!, parts[1]!);
      })
      .filter((point): point is { x: number; y: number } => Boolean(point));
    if (!points.length) return null;
    let sumX = 0;
    let sumY = 0;
    points.forEach((point) => {
      sumX += point.x;
      sumY += point.y;
    });
    const meanX = sumX / points.length;
    const meanY = sumY / points.length;
    let best = points[0]!;
    let bestDist = Infinity;
    points.forEach((point) => {
      const distance = Math.hypot(point.x - meanX, point.y - meanY);
      if (distance < bestDist) {
        bestDist = distance;
        best = point;
      }
    });
    return best;
  }

  function renderJourneyRivers() {
    riverLayer.clearLayers();
    riverLabelLayer.clearLayers();
    const shouldShow = activeMapId === "world" && activeImageSize && showRivers;
    if (!shouldShow || !activeImageSize) return;
    const height = activeImageSize.height;
    rivers.forEach((river) => {
      if (!river.hexes.length) return;
      const hexSet = new Set(river.hexes);
      const centers = new Map<string, { x: number; y: number }>();
      river.hexes.forEach((key) => {
        const parts = key.split(",").map(Number);
        if (parts.length !== 2 || !parts.every(Number.isFinite)) return;
        const center = getJourneyHexCenter(parts[0]!, parts[1]!);
        centers.set(key, center);
        const latLngs = getJourneyHexCorners(center).map((point): [number, number] => [height - point[1], point[0]]);
        L.polygon(latLngs, {
          renderer: riverRenderer,
          pane: "riverPane",
          stroke: false,
          color: "#7fc2e0",
          weight: 0,
          opacity: 0,
          fill: true,
          fillColor: "#4a91bd",
          fillOpacity: 0.22,
          interactive: false,
          bubblingMouseEvents: false,
        }).addTo(riverLayer);
      });
      const drawnPairs = new Set<string>();
      const neighborOffsets = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
        [1, -1],
        [-1, 1],
      ];
      river.hexes.forEach((key) => {
        const parts = key.split(",").map(Number);
        const start = centers.get(key);
        if (!start) return;
        neighborOffsets.forEach((offset) => {
          const nextKey = parts[0]! + offset[0]! + "," + (parts[1]! + offset[1]!);
          if (!hexSet.has(nextKey)) return;
          const pairKey = key < nextKey ? key + "|" + nextKey : nextKey + "|" + key;
          if (drawnPairs.has(pairKey)) return;
          drawnPairs.add(pairKey);
          const end = centers.get(nextKey);
          if (!end) return;
          L.polyline(
            [
              [height - start.y, start.x],
              [height - end.y, end.x],
            ],
            {
              renderer: riverRenderer,
              pane: "riverPane",
              color: "#5fa7cc",
              weight: 4,
              opacity: 0.8,
              lineCap: "round",
              lineJoin: "round",
              interactive: false,
              bubblingMouseEvents: false,
            },
          ).addTo(riverLayer);
        });
      });
      const labelCenter = getRiverLabelCenter(river);
      if (labelCenter && river.name) {
        const labelIcon = L.divIcon({
          className: "",
          html: '<span class="river-map-label">' + escapeHtml(river.name) + "</span>",
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        });
        L.marker([height - labelCenter.y, labelCenter.x], {
          icon: labelIcon,
          pane: "riverLabelPane",
          interactive: false,
          keyboard: false,
          bubblingMouseEvents: false,
        }).addTo(riverLabelLayer);
      }
    });
  }

  function getJourneyTerrainData(q: number, r: number) {
    const key = q + "," + r;
    const type = terrainOverrides.get(key) || "open";
    const difficultyOverride = difficultOverrides.get(key);
    const difficult =
      difficultyOverride === "yes" ? true : difficultyOverride === "no" ? false : type === "hard";
    const terrain = JOURNEY_TERRAIN_TYPES[type] || JOURNEY_TERRAIN_TYPES.open!;
    return {
      id: terrain.id,
      label: terrain.label,
      dc: terrain.dc,
      color: terrain.color,
      difficult,
      difficultyManual: difficultyOverride != null,
      manual: terrainOverrides.has(key),
    };
  }

  function getJourneyPerilAreaForHex(q: number, r: number) {
    const areaId = perilHexIndex.get(q + "," + r);
    return areaId ? perilAreas.find((area) => area.id === areaId) || null : null;
  }

  function applyJourneyManualOverride(record: HexRecord) {
    const key = record.q + "," + record.r;
    if (!manualOverrides.has(key)) return;
    const id = manualOverrides.get(key);
    if (id === "auto") return;
    const chosen = id ? JOURNEY_MANUAL_CLASSES[id] : undefined;
    if (!chosen) return;
    record.landClass = { id: chosen.id, label: chosen.label, color: chosen.color };
    record.classification = {
      ...record.classification,
      id: chosen.id,
      label: chosen.label,
      color: chosen.color,
      manual: true,
      review: false,
    };
  }

  function findNearestMappedRegion(x: number, y: number, mapId: AtlasMapId) {
    const regions = getMapPlaces(mapId).filter((place) => {
      return (
        String(place.category || "").toLowerCase().includes("region") &&
        Number.isFinite(Number(place.x)) &&
        Number.isFinite(Number(place.y))
      );
    });
    if (!regions.length) return null;
    let nearest: { place: AtlasPlace; distance: number } | null = null;
    for (const place of regions) {
      const dx = Number(place.x) - Number(x);
      const dy = Number(place.y) - Number(y);
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (!nearest || distance < nearest.distance) nearest = { place, distance };
    }
    return nearest;
  }

  function getJourneyHexDetailDescription(hexData: HexData) {
    const nearest = findNearestMappedRegion(hexData.x, hexData.y, activeMapId || "world");
    const regionText = nearest ? "Near " + nearest.place.name + " (approx.)" : "Region not mapped";
    const landText = hexData.landClass
      ? hexData.landClass.label +
        (hexData.manual
          ? " · manual"
          : hexData.classificationConfidence
            ? " · " + hexData.classificationConfidence.toLowerCase()
            : "")
      : "Unclassified";
    const terrain = hexData.terrainData || {
      label: "Open",
      dc: 15,
      difficult: false,
      manual: false,
      difficultyManual: false,
    };
    const perilText = hexData.perilArea
      ? hexData.perilArea.name + " (" + hexData.perilArea.rating + " events)"
      : "None";
    const hexRivers = getJourneyRiversForHex(hexData.q, hexData.r);
    const riverText = hexRivers.length
      ? hexRivers.map((river) => river.name || "Unnamed river").join(", ")
      : "None";
    return (
      "Hex " + hexData.q + ", " + hexData.r + " · " + regionText +
      "\n" + landText + " · " + terrain.label + " (DC " + terrain.dc + (terrain.manual ? ", manual" : "") + ")" +
      "\nDifficult ground: " + (terrain.difficult ? "Yes" : "No") + " · Peril: " + perilText +
      "\nRiver: " + riverText
    );
  }

  function getJourneyHexBaseStyle() {
    // Transparent fill keeps the entire hex interior clickable in the Atlas,
    // while zero opacity and no stroke keep the cartographic map unobstructed.
    return {
      ...JOURNEY_HEX_DEFAULT_STYLE,
      color: "transparent",
      weight: 0,
      opacity: 0,
      fill: true,
      fillColor: "#000000",
      fillOpacity: 0.001,
    };
  }

  function drawJourneyHexGrid() {
    if (activeMapId !== "world" || !activeImageSize || !activeLandSampler) {
      return;
    }

    journeyOverlayLayer.clearLayers();
    selectedJourneyHexLayer = null;
    journeyClassifiedHexes.clear();

    const width = activeImageSize.width;
    const height = activeImageSize.height;
    const bounds = getJourneyHexGridBounds(width, height);
    const records: HexRecord[] = [];

    // First pass: sample each hex and create a complete set of candidate cells.
    for (let r = bounds.minR; r <= bounds.maxR; r++) {
      for (let q = bounds.minQ; q <= bounds.maxQ; q++) {
        const center = getJourneyHexCenter(q, r);
        if (center.x < 0 || center.x > width || center.y < 0 || center.y > height) continue;
        const classification = activeLandSampler(center.x, center.y);
        if (!classification) continue;
        records.push({
          q,
          r,
          x: center.x,
          y: center.y,
          classification,
        });
      }
    }

    // Smooth only isolated classification errors, then count the final categories.
    smoothJourneyClassifications(records, landClasses);
    records.forEach((record) => {
      applyJourneyManualOverride(record);
      journeyClassifiedHexes.set(record.q + "," + record.r, record);
    });

    // Second pass: draw clickable hexes using the smoothed land and terrain data.
    records.forEach((record) => {
      const q = record.q;
      const r = record.r;
      const center = { x: record.x, y: record.y };
      const hexData: HexData = {
        q,
        r,
        x: Math.round(center.x),
        y: Math.round(center.y),
        id: "q" + q + "-r" + r,
        landClass: record.landClass,
        terrainData: getJourneyTerrainData(q, r),
        perilArea: getJourneyPerilAreaForHex(q, r),
        classificationConfidence: record.classification.manual
          ? "Manually assigned"
          : record.classification.review
            ? "Needs review"
            : "Provisional",
        manual: Boolean(record.classification.manual),
      };

      const latLngs = getJourneyHexCorners(center).map((point): [number, number] => {
        return [height - point[1], point[0]];
      });

      const hexLayer = L.polygon(latLngs, {
        renderer: journeyHexRenderer,
        ...getJourneyHexBaseStyle(),
        interactive: true,
        bubblingMouseEvents: false,
        smoothFactor: 0,
      }) as HexLayer;
      hexLayer.journeyHexData = hexData;

      hexLayer.on("mouseover", () => {
        if (selectedJourneyHexLayer !== hexLayer) {
          const baseStyle = getJourneyHexBaseStyle();
          hexLayer.setStyle({
            ...baseStyle,
            color: "transparent",
            weight: 0,
            opacity: 0,
            fill: true,
            fillColor: baseStyle.fillColor || "#ead6a8",
            fillOpacity: 0.1,
          });
        }
        coordinateReadout.textContent =
          "Hex q:" + q + " / r:" + r + " — center X: " + hexData.x + " | Y: " + hexData.y +
          (hexData.landClass ? " — " + hexData.landClass.label : "") +
          (hexData.perilArea
            ? " — Peril: " + hexData.perilArea.name + " (" + hexData.perilArea.rating + ")"
            : "");
      });

      hexLayer.on("mouseout", () => {
        if (selectedJourneyHexLayer !== hexLayer) {
          hexLayer.setStyle(getJourneyHexBaseStyle());
          coordinateReadout.textContent = selectedJourneyHexLayer
            ? "Selected hex q:" + selectedJourneyHexLayer.journeyHexData.q +
              " / r:" + selectedJourneyHexLayer.journeyHexData.r
            : "Atlas: select a hex to inspect its nearest mapped region and all Journey terrain classifications.";
        }
      });

      hexLayer.on("click", (event) => {
        if (event.originalEvent) L.DomEvent.stopPropagation(event.originalEvent);
        if (placementMode !== "none" && activeImageSize) {
          const x = Math.round(event.latlng.lng);
          const y = Math.round(activeImageSize.height - event.latlng.lat);
          coordinateReadout.textContent =
            "Placement target — X: " + x + " | Y: " + y + " (Hex q:" + q + " / r:" + r + ")";
          emitMapClick(x, y, q, r);
          return;
        }
        if (selectedJourneyHexLayer && selectedJourneyHexLayer !== hexLayer) {
          selectedJourneyHexLayer.setStyle(getJourneyHexBaseStyle());
        }
        selectedJourneyHexLayer = hexLayer;
        hexLayer.setStyle({
          ...getJourneyHexBaseStyle(),
          color: "#f2d48e",
          weight: 2.1,
          opacity: 1,
          fillOpacity: 0.3,
        });

        coordinateReadout.textContent =
          "Selected hex q:" + q + " / r:" + r + " — X: " + hexData.x + " | Y: " + hexData.y;

        const detailDescription = getJourneyHexDetailDescription(hexData);
        showInfo({
          name: "Hex " + q + ", " + r,
          category: "Atlas — Geographic & Journey Details",
          description: detailDescription,
        });
        options.onSelectPlace?.(null);
      });

      journeyOverlayLayer.addLayer(hexLayer);
    });

    journeyOverlayLayer.bringToFront();
  }

  function showInfo(place: InfoContent) {
    infoCategory.textContent = place.category || "Location";
    infoTitle.textContent = place.name;
    infoText.textContent = place.description || "No description has been added yet.";

    if (place.imageUrl && /^https?:\/\//i.test(place.imageUrl)) {
      infoImage.onerror = () => {
        infoImageWrap.hidden = true;
      };
      infoImage.onload = () => {
        infoImageWrap.hidden = false;
      };
      infoImage.src = place.imageUrl;
      infoImage.alt = place.name || "Map location";
      infoImageWrap.hidden = false;
    } else {
      infoImage.removeAttribute("src");
      infoImageWrap.hidden = true;
    }

    infoActions.replaceChildren();

    if (place.targetMap) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Explore Detailed Map →";
      button.addEventListener("click", () => {
        showMap(place.targetMap as AtlasMapId);
      });
      infoActions.appendChild(button);
    }

    if (place.referenceMapUrl && /^https?:\/\//i.test(place.referenceMapUrl)) {
      const mapLink = document.createElement("a");
      mapLink.href = place.referenceMapUrl;
      mapLink.target = "_blank";
      mapLink.rel = "noopener noreferrer";
      mapLink.className = "info-resource-link";
      mapLink.textContent = place.referenceMapTitle || "Open reference map";
      infoActions.appendChild(mapLink);
    }
    if (place.googleDocUrl && /^https?:\/\//i.test(place.googleDocUrl)) {
      const docLink = document.createElement("a");
      docLink.href = place.googleDocUrl;
      docLink.target = "_blank";
      docLink.rel = "noopener noreferrer";
      docLink.className = "info-resource-link";
      docLink.textContent = place.googleDocTitle || "Open Google document";
      infoActions.appendChild(docLink);
    }

    if (place.calibrationSample) {
      const copyButton = document.createElement("button");
      copyButton.type = "button";
      copyButton.textContent = "Copy calibration sample";
      copyButton.addEventListener("click", async () => {
        const sampleText = JSON.stringify(place.calibrationSample);
        try {
          await navigator.clipboard.writeText(sampleText);
          copyButton.textContent = "Sample copied";
        } catch {
          copyButton.textContent = "Copy unavailable — select the sample in the panel";
        }
      });
      infoActions.appendChild(copyButton);
    }
  }

  function renderUnpositionedPlaceList(config: AtlasMapConfig) {
    placeList.replaceChildren();
    const mapId: AtlasMapId = activeMapId || (config === maps.dolAmroth ? "dolAmroth" : "world");
    const unpositioned = getMapPlaces(mapId).filter(
      (place) => !Number.isFinite(place.x) || !Number.isFinite(place.y),
    );
    if (!unpositioned.length) {
      placeList.hidden = true;
      return;
    }
    const heading = document.createElement("strong");
    heading.textContent = "Places of " + config.title;
    placeList.appendChild(heading);
    const list = document.createElement("div");
    list.className = "atlas-place-list";
    unpositioned.forEach((place) => {
      const button = document.createElement("button");
      button.type = "button";
      const isLmOnly = place.visibility === "loremaster";
      if (isLmOnly) button.classList.add("is-loremaster-only");
      button.textContent = isLmOnly ? place.name + " (LM)" : place.name;
      button.addEventListener("click", () => {
        showInfo(place);
        options.onSelectPlace?.(place);
      });
      list.appendChild(button);
    });
    placeList.appendChild(list);
    placeList.hidden = false;
  }

  function renderMarkers() {
    markerLayer.clearLayers();
    if (!activeMapId || !activeImageSize) return;
    const height = activeImageSize.height;
    getMapPlaces(activeMapId).forEach((place) => {
      // Do not display a marker until its coordinates have been entered.
      if (typeof place.x !== "number" || typeof place.y !== "number" || !Number.isFinite(place.x) || !Number.isFinite(place.y)) {
        return;
      }

      // Image coordinates start at the top-left.
      // Leaflet's vertical coordinate is reversed.
      const markerPosition: [number, number] = [height - place.y, place.x];
      const marker = L.marker(markerPosition, { icon: makePlaceIcon(place) });
      marker.addTo(markerLayer);
      marker.bindTooltip(place.visibility === "loremaster" ? place.name + " (LM Only)" : place.name);
      marker.on("click", (event) => {
        if (event.originalEvent) L.DomEvent.stopPropagation(event.originalEvent);
        if (placementMode !== "none" && activeImageSize) {
          const x = Math.round(place.x as number);
          const y = Math.round(place.y as number);
          const hex = activeMapId === "world" ? pixelToAxialHex(x, y) : { hexQ: null, hexR: null };
          emitMapClick(x, y, hex.hexQ, hex.hexR);
          return;
        }
        showInfo(place);
        options.onSelectPlace?.(place);
      });
    });
  }

  function renderCompanyMarker() {
    companyLayer.clearLayers();
    if (!activeMapId || !activeImageSize) return;
    const position = companyByMap[activeMapId];
    if (!position) return;
    if (!position.isVisibleToPlayers && !options.isLoremaster) return;
    if (!Number.isFinite(position.x) || !Number.isFinite(position.y)) return;

    const showHiddenBadge = Boolean(options.isLoremaster && !position.isVisibleToPlayers);
    const height = activeImageSize.height;
    const markerPosition: [number, number] = [height - position.y, position.x];
    const marker = L.marker(markerPosition, {
      icon: makeCompanyIcon(position, showHiddenBadge),
      pane: "companyPane",
      zIndexOffset: 500,
    });
    const hexLabel =
      typeof position.hexQ === "number" && typeof position.hexR === "number"
        ? " · Hex " + position.hexQ + ", " + position.hexR
        : "";
    const hiddenLabel = showHiddenBadge ? " (Hidden from players)" : "";
    marker.bindTooltip(position.label + hexLabel + hiddenLabel);
    marker.on("click", (event) => {
      if (event.originalEvent) L.DomEvent.stopPropagation(event.originalEvent);
      if (placementMode !== "none" && activeImageSize) {
        const x = Math.round(position.x);
        const y = Math.round(position.y);
        const hex = activeMapId === "world" ? pixelToAxialHex(x, y) : { hexQ: null, hexR: null };
        emitMapClick(x, y, hex.hexQ, hex.hexR);
        return;
      }
      const lines = [
        "Coordinates: X " + Math.round(position.x) + " | Y " + Math.round(position.y),
      ];
      if (typeof position.hexQ === "number" && typeof position.hexR === "number") {
        lines.push("Hex: " + position.hexQ + ", " + position.hexR);
      }
      if (showHiddenBadge) {
        lines.push("Visibility: Hidden from players & Table Display.");
      } else {
        lines.push("Visibility: Visible to players & Table Display.");
      }
      showInfo({
        name: position.label,
        category: "The Company",
        description: lines.join("\n"),
      });
      options.onSelectPlace?.(null);
    });
    marker.addTo(companyLayer);
  }

  function showMap(mapId: AtlasMapId) {
    const previousMapId = activeMapId;
    const previousConfig = activeMapId ? maps[activeMapId] : null;
    // Save the current map framing before replacing its image or switching maps.
    if (activeMapId && previousConfig && activeImageSize) {
      const center = map.getCenter();
      mapViewCache[activeMapId] = { center: [center.lat, center.lng], zoom: map.getZoom() };
    }

    const config = maps[mapId];
    if (!config) return;

    imageLoadToken += 1;
    const currentLoadToken = imageLoadToken;
    activeMapId = mapId;
    if (previousMapId !== mapId) {
      options.onMapKeyChange?.(mapId);
    }

    titleElement.textContent = config.title;
    subtitleElement.textContent = config.subtitle;
    backButton.hidden = mapId === "world";

    markerLayer.clearLayers();
    companyLayer.clearLayers();
    lineLayer.clearLayers();
    riverLayer.clearLayers();
    riverLabelLayer.clearLayers();
    journeyOverlayLayer.clearLayers();
    selectedJourneyHexLayer = null;
    activeLandSampler = null;

    if (imageOverlay) {
      map.removeLayer(imageOverlay);
      imageOverlay = null;
    }

    activeImageSize = null;
    renderUnpositionedPlaceList(config);

    showInfo({
      name: config.title,
      category: mapId === "world" ? "World Atlas" : "Settlement Map",
      description: config.intro,
    });
    options.onSelectPlace?.(null);

    const image = new Image();

    image.onload = () => {
      if (destroyed || currentLoadToken !== imageLoadToken) return;

      const width = image.naturalWidth;
      const height = image.naturalHeight;

      activeImageSize = { width, height };
      activeLandSampler = createLandSampler(image, width, height, landClasses);

      const bounds: [[number, number], [number, number]] = [
        [0, 0],
        [height, width],
      ];

      imageOverlay = L.imageOverlay(config.image, bounds).addTo(map);

      // Allow the image edges to be brought into the centre of the viewport.
      // The padded limit prevents the map from drifting indefinitely into empty space.
      map.setMaxBounds(L.latLngBounds(bounds).pad(2));
      map.options.maxBoundsViscosity = 1;

      const savedView = mapViewCache[mapId];
      if (
        savedView &&
        Array.isArray(savedView.center) &&
        savedView.center.every(Number.isFinite) &&
        Number.isFinite(savedView.zoom)
      ) {
        map.setView(savedView.center, savedView.zoom, { animate: false });
      } else {
        map.fitBounds(bounds, { padding: [12, 12], animate: false });
      }

      renderMarkers();
      renderCompanyMarker();

      // Draw rivers, roads, and paths. Each point uses image-pixel coordinates.
      (config.lines || []).forEach((line) => {
        if (!Array.isArray(line.points) || line.points.length < 2) return;
        const latLngs = line.points
          .filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y))
          .map((point) => [height - point.y, point.x] as [number, number]);
        if (latLngs.length < 2) return;
        const style = getLineStyle(line);
        const polyline = L.polyline(latLngs, {
          color: style.color,
          weight: style.weight,
          opacity: line.opacity == null ? 0.9 : line.opacity,
          dashArray: style.dashArray ?? undefined,
          lineCap: "round",
          lineJoin: "round",
        }).addTo(lineLayer);
        polyline.bindTooltip(line.name || line.category || "Map feature");
        polyline.on("click", (event) => {
          if (placementMode !== "none" && activeImageSize) {
            if (event.originalEvent) L.DomEvent.stopPropagation(event.originalEvent);
            const x = Math.round(event.latlng.lng);
            const y = Math.round(activeImageSize.height - event.latlng.lat);
            const hex = activeMapId === "world" ? pixelToAxialHex(x, y) : { hexQ: null, hexR: null };
            emitMapClick(x, y, hex.hexQ, hex.hexR);
            return;
          }
          showInfo({
            name: line.name || "Unnamed map feature",
            category: line.category || "Geography",
            description: line.description || "No description has been added yet.",
          });
          options.onSelectPlace?.(null);
        });
      });
      lineLayer.bringToFront();
      renderJourneyRivers();

      if (mapId === "world") {
        drawJourneyHexGrid();
      }
    };

    image.onerror = () => {
      if (destroyed || currentLoadToken !== imageLoadToken) return;
      showInfo({
        name: "Map image not found",
        category: "File error",
        description:
          "Check that the image exists in the maps folder and that its filename and capitalization match the code.",
      });
      options.onSelectPlace?.(null);
    };

    image.src = config.image;
  }

  const handleMapClick = (event: L.LeafletMouseEvent) => {
    if (!activeImageSize) return;
    const x = Math.round(event.latlng.lng);
    const y = Math.round(activeImageSize.height - event.latlng.lat);
    const hex = activeMapId === "world" ? pixelToAxialHex(x, y) : { hexQ: null, hexR: null };
    coordinateReadout.textContent =
      "Image coordinates — X: " + x + " | Y: " + y +
      (hex.hexQ !== null && hex.hexR !== null ? " (Hex q:" + hex.hexQ + " / r:" + hex.hexR + ")" : "");
    emitMapClick(x, y, hex.hexQ, hex.hexR);
  };
  map.on("click", handleMapClick);

  const handleBack = () => showMap("world");
  const handleRiverToggle = () => {
    showRivers = riverToggle.checked;
    renderJourneyRivers();
  };
  backButton.addEventListener("click", handleBack);
  riverToggle.checked = false;
  riverToggle.addEventListener("change", handleRiverToggle);

  showMap("world");

  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      imageLoadToken += 1;
      map.off("click", handleMapClick);
      mapElement.classList.remove("is-placing");
      backButton.removeEventListener("click", handleBack);
      riverToggle.removeEventListener("change", handleRiverToggle);
      map.remove();
    },
    setPlacesForMap(mapKey, places) {
      if (destroyed) return;
      placesOverrideByMap[mapKey] = places;
      if (activeMapId === mapKey) {
        renderUnpositionedPlaceList(maps[mapKey]);
        renderMarkers();
      }
    },
    setCompanyPosition(mapKey, position) {
      if (destroyed) return;
      companyByMap[mapKey] = position;
      if (activeMapId === mapKey) {
        renderCompanyMarker();
      }
    },
    setPlacementMode(mode) {
      if (destroyed) return;
      placementMode = mode;
      mapElement.classList.toggle("is-placing", mode !== "none");
      if (mode === "company") {
        coordinateReadout.textContent = "Move Company: click anywhere on the map to set position.";
      } else if (mode === "place") {
        coordinateReadout.textContent = "Place Pin: click anywhere on the map to capture coordinates.";
      } else {
        coordinateReadout.textContent = "Click the map to find a location's coordinates.";
      }
    },
    selectPlace(place) {
      if (destroyed) return;
      if (!place) {
        if (activeMapId) {
          const config = maps[activeMapId];
          showInfo({
            name: config.title,
            category: activeMapId === "world" ? "World Atlas" : "Settlement Map",
            description: config.intro,
          });
        }
        options.onSelectPlace?.(null);
        return;
      }
      showInfo(place);
      options.onSelectPlace?.(place);
    },
    setMapKey(mapKey) {
      if (destroyed) return;
      if (activeMapId === mapKey) return;
      showMap(mapKey);
    },
    getActiveMapKey() {
      return activeMapId || "world";
    },
  };
}
