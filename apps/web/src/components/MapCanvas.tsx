import { useEffect, useRef } from "react";
import L from "leaflet";
import { leafletToNormalized, normalizedToLeaflet, type NormalizedPoint } from "@silver-pilgrims/domain";
import type { MapTokenRow } from "../lib/types";

function escapeText(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);
}

interface MapCanvasProps {
  imageUrl: string | null;
  tokens: readonly MapTokenRow[];
  assetUrls: ReadonlyMap<string, string>;
  previewPositions?: ReadonlyMap<string, NormalizedPoint>;
  canEdit: boolean;
  placingMode?: boolean;
  onMapClickNormalized?: (pos: NormalizedPoint) => void;
  onTokenDragPreview?: (token: MapTokenRow, pos: NormalizedPoint) => void;
  onTokenMoveCommit?: (token: MapTokenRow, pos: NormalizedPoint) => void;
}

export function MapCanvas({
  imageUrl,
  tokens,
  assetUrls,
  previewPositions,
  canEdit,
  placingMode = false,
  onMapClickNormalized,
  onTokenDragPreview,
  onTokenMoveCommit,
}: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const overlayRef = useRef<L.ImageOverlay | null>(null);
  const tokenLayerRef = useRef<L.LayerGroup | null>(null);
  const previewLayerRef = useRef<L.LayerGroup | null>(null);
  const sizeRef = useRef<{ width: number; height: number } | null>(null);
  const callbacksRef = useRef({ onMapClickNormalized, onTokenDragPreview, onTokenMoveCommit, placingMode });
  callbacksRef.current = { onMapClickNormalized, onTokenDragPreview, onTokenMoveCommit, placingMode };
  const dataRef = useRef({ tokens, assetUrls, canEdit });
  dataRef.current = { tokens, assetUrls, canEdit };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, {
      crs: L.CRS.Simple,
      minZoom: -3,
      maxZoom: 3,
      zoomSnap: 0.25,
      attributionControl: false,
    });
    map.setView([0, 0], 0);
    tokenLayerRef.current = L.layerGroup().addTo(map);
    previewLayerRef.current = L.layerGroup().addTo(map);
    map.on("click", (evt: L.LeafletMouseEvent) => {
      const size = sizeRef.current;
      if (!size || !callbacksRef.current.onMapClickNormalized) return;
      const norm = leafletToNormalized(evt.latlng.lat, evt.latlng.lng, size);
      callbacksRef.current.onMapClickNormalized(norm);
    });
    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => map.invalidateSize());
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      overlayRef.current = null;
      tokenLayerRef.current = null;
      previewLayerRef.current = null;
      sizeRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (overlayRef.current) {
      map.removeLayer(overlayRef.current);
      overlayRef.current = null;
    }
    sizeRef.current = null;
    if (!imageUrl) return;

    let cancelled = false;
    const img = new Image();
    img.onload = () => {
      if (cancelled || !mapRef.current) return;
      const size = { width: img.naturalWidth, height: img.naturalHeight };
      sizeRef.current = size;
      const bounds: L.LatLngBoundsExpression = [
        [0, 0],
        [size.height, size.width],
      ];
      overlayRef.current = L.imageOverlay(imageUrl, bounds).addTo(map);
      map.setMaxBounds(L.latLngBounds(bounds).pad(1.5));
      map.fitBounds(bounds, { padding: [18, 18], animate: false });
      renderMarkers();
    };
    img.src = imageUrl;

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageUrl]);

  function renderMarkers() {
    const size = sizeRef.current;
    const tokenLayer = tokenLayerRef.current;
    if (!size || !tokenLayer) return;
    const { tokens: curTokens, assetUrls: curAssetUrls, canEdit: curCanEdit } = dataRef.current;
    tokenLayer.clearLayers();

    for (const token of curTokens) {
      const latlng = normalizedToLeaflet({ normX: token.norm_x, normY: token.norm_y }, size);
      const portraitUrl = token.icon_asset_id ? curAssetUrls.get(token.icon_asset_id) : undefined;
      const isCompany = token.token_type === "company";
      const safeLabel = escapeText(token.label);
      const initial = escapeText(token.label.trim().charAt(0).toUpperCase() || "?");
      const inner = isCompany
        ? "✧"
        : portraitUrl
          ? `<img src="${escapeText(portraitUrl)}" alt="${safeLabel}" />`
          : initial;
      const classes = [
        "map-token-circle",
        isCompany ? "company" : "",
        !token.is_visible_to_players ? "is-hidden" : "",
      ]
        .filter(Boolean)
        .join(" ");

      const icon = L.divIcon({
        className: "",
        html: `<div class="map-token-wrap"><div class="${classes}">${inner}</div><div class="map-token-label">${safeLabel}${!token.is_visible_to_players ? " (hidden)" : ""}</div></div>`,
        iconSize: [72, 60],
        iconAnchor: [36, 22],
      });

      const marker = L.marker(latlng, {
        icon,
        draggable: curCanEdit,
        zIndexOffset: token.z_index + (isCompany ? 200 : 100),
      });

      if (curCanEdit) {
        let lastPreview = 0;
        marker.on("drag", (e: L.LeafletEvent) => {
          const now = Date.now();
          if (now - lastPreview < 65) return; // ~15Hz ephemeral throttle
          lastPreview = now;
          const pos = (e.target as L.Marker).getLatLng();
          callbacksRef.current.onTokenDragPreview?.(token, leafletToNormalized(pos.lat, pos.lng, size));
        });
        marker.on("dragend", (e: L.DragEndEvent) => {
          const pos = (e.target as L.Marker).getLatLng();
          callbacksRef.current.onTokenMoveCommit?.(token, leafletToNormalized(pos.lat, pos.lng, size));
        });
      }

      marker.addTo(tokenLayer);
    }
  }

  useEffect(() => {
    renderMarkers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokens, assetUrls, canEdit]);

  // Ephemeral non-authoritative drag preview ghosts
  useEffect(() => {
    const size = sizeRef.current;
    const previewLayer = previewLayerRef.current;
    if (!size || !previewLayer) return;
    previewLayer.clearLayers();
    if (!previewPositions || previewPositions.size === 0) return;

    previewPositions.forEach((pos, tokenId) => {
      const token = tokens.find((t) => t.id === tokenId);
      if (!token) return;
      const latlng = normalizedToLeaflet(pos, size);
      const isCompany = token.token_type === "company";
      const icon = L.divIcon({
        className: "",
        html: `<div class="map-token-wrap"><div class="map-token-circle is-preview ${isCompany ? "company" : ""}">${isCompany ? "✧" : escapeText(token.label.charAt(0).toUpperCase())}</div><div class="map-token-label">${escapeText(token.label)}…</div></div>`,
        iconSize: [72, 60],
        iconAnchor: [36, 22],
      });
      L.marker(latlng, { icon, interactive: false, zIndexOffset: 500 }).addTo(previewLayer);
    });
  }, [previewPositions, tokens]);

  return (
    <div
      ref={containerRef}
      style={{ width: "100%", height: "100%", cursor: placingMode ? "crosshair" : "grab" }}
      aria-label="Interactive campaign map"
    />
  );
}
