import { useCallback, useEffect, useRef, useState } from "react";
import type { Visibility } from "@silver-pilgrims/domain";
import { supabase } from "../../lib/supabase";
import { maps } from "./atlas-data";
import {
  createAtlasController,
  type AtlasCompanyMarker,
  type AtlasController,
  type AtlasEnginePlace,
  type AtlasMapClickInfo,
  type AtlasMapKey,
  type AtlasPlacementMode,
} from "./atlas-engine";
import {
  deleteAtlasPlace,
  fetchCampaignAtlasState,
  importWorkshopBackup,
  mergeAtlasPlaces,
  upsertAtlasPlace,
  upsertAtlasPlacePrivateNotes,
  upsertCompanyPosition,
  type AtlasCompanyPositionRecord,
  type MergedAtlasPlace,
} from "./atlas-supabase";
import "./atlas-prototype.css";

const PLACE_CATEGORIES = [
  "City",
  "Settlement",
  "Stronghold",
  "Fortification",
  "Ruin",
  "History",
  "Landmark",
  "Crossing",
  "Harbor",
  "Beacon",
  "Exploration",
  "Region",
] as const;

type AtlasPrototypePageProps = {
  embedded?: boolean;
  campaignId?: string;
  isLoremaster?: boolean;
  tvMode?: boolean;
  forcedMapKey?: AtlasMapKey;
  tokenVersion?: number;
  hideCompanySeal?: boolean;
  atlasRefreshSignal?: number;
  onAtlasChanged?: (mapKey: AtlasMapKey) => void;
  onPushMapToTv?: (mapKey: AtlasMapKey) => void;
  tvDisplayMapKey?: AtlasMapKey | null;
};

type PlaceEditorDraft = {
  id?: string;
  builtInKey?: string | null;
  isBuiltIn: boolean;
  name: string;
  category: string;
  description: string;
  visibility: Visibility;
  loremasterNotes: string;
  unpositioned: boolean;
  x: number | null;
  y: number | null;
  hexQ: number | null;
  hexR: number | null;
  locationType?: string | null;
  safeHavenStatus?: string | null;
  canonStatus?: string;
  targetMap?: string | null;
  referenceMapUrl?: string | null;
  referenceMapTitle?: string | null;
  googleDocUrl?: string | null;
  googleDocTitle?: string | null;
};

function toCompanyMarker(
  record: AtlasCompanyPositionRecord | null,
  isLoremaster: boolean,
): AtlasCompanyMarker | null {
  if (!record) return null;
  if (!record.is_visible_to_players && !isLoremaster) return null;
  return {
    label: record.label,
    x: record.x,
    y: record.y,
    hexQ: record.hex_q,
    hexR: record.hex_r,
    isVisibleToPlayers: record.is_visible_to_players,
  };
}

function samePlace(a: AtlasEnginePlace, b: AtlasEnginePlace): boolean {
  if (a.dbId && b.dbId) return a.dbId === b.dbId;
  if (a.builtInKey && b.builtInKey) return a.builtInKey === b.builtInKey;
  return a.name === b.name;
}

export function AtlasPrototypePage({
  embedded = false,
  campaignId,
  isLoremaster = false,
  tvMode = false,
  forcedMapKey,
  tokenVersion: _tokenVersion,
  hideCompanySeal = false,
  atlasRefreshSignal = 0,
  onAtlasChanged,
  onPushMapToTv,
  tvDisplayMapKey = null,
}: AtlasPrototypePageProps) {
  const isLive = Boolean(campaignId);
  const isLm = Boolean(campaignId && isLoremaster && !tvMode);

  const rootRef = useRef<HTMLDivElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const controllerRef = useRef<AtlasController | null>(null);
  const activeMapKeyRef = useRef<AtlasMapKey>(forcedMapKey ?? "world");
  const fetchTokenRef = useRef(0);
  const selectedPlaceRef = useRef<MergedAtlasPlace | null>(null);
  const placementModeRef = useRef<AtlasPlacementMode>("none");
  const companyLabelRef = useRef("The Company");
  const companyVisibleRef = useRef(true);
  const latestCompanyPosRef = useRef<AtlasCompanyPositionRecord | null>(null);
  const hideCompanySealRef = useRef(hideCompanySeal);
  const forcedMapKeyRef = useRef<AtlasMapKey | undefined>(forcedMapKey);
  const mapClickHandlerRef = useRef<(coords: AtlasMapClickInfo) => void>(() => {});
  const instanceIdRef = useRef(Math.random().toString(36).slice(2, 10));

  const [activeMapKey, setActiveMapKey] = useState<AtlasMapKey>(forcedMapKey ?? "world");
  const [selectedPlace, setSelectedPlace] = useState<MergedAtlasPlace | null>(null);
  const [companyPosition, setCompanyPosition] = useState<AtlasCompanyPositionRecord | null>(null);
  const [placementMode, setPlacementMode] = useState<AtlasPlacementMode>("none");
  const [companyLabel, setCompanyLabel] = useState("The Company");
  const [companyVisible, setCompanyVisible] = useState(true);
  const [editorDraft, setEditorDraft] = useState<PlaceEditorDraft | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    activeMapKeyRef.current = activeMapKey;
  }, [activeMapKey]);

  useEffect(() => {
    hideCompanySealRef.current = hideCompanySeal;
    controllerRef.current?.setCompanyPosition(
      activeMapKeyRef.current,
      hideCompanySeal ? null : toCompanyMarker(latestCompanyPosRef.current, isLm),
    );
  }, [hideCompanySeal, isLm]);

  useEffect(() => {
    forcedMapKeyRef.current = forcedMapKey;
    if (forcedMapKey && controllerRef.current) {
      controllerRef.current.setMapKey(forcedMapKey);
    }
  }, [forcedMapKey]);

  useEffect(() => {
    selectedPlaceRef.current = selectedPlace;
  }, [selectedPlace]);

  useEffect(() => {
    placementModeRef.current = placementMode;
    controllerRef.current?.setPlacementMode(placementMode);
  }, [placementMode]);

  useEffect(() => {
    companyLabelRef.current = companyLabel;
  }, [companyLabel]);

  useEffect(() => {
    companyVisibleRef.current = companyVisible;
  }, [companyVisible]);

  const refreshAtlasState = useCallback(
    async (targetMapKey: AtlasMapKey) => {
      if (!campaignId) return;
      const token = ++fetchTokenRef.current;
      try {
        const state = await fetchCampaignAtlasState(campaignId, targetMapKey, isLm);
        if (token !== fetchTokenRef.current) return;
        if (activeMapKeyRef.current !== targetMapKey) return;

        const merged = mergeAtlasPlaces(
          maps[targetMapKey].places,
          state.places,
          isLm ? state.privateNotesByPlaceId : {},
        );

        latestCompanyPosRef.current = state.companyPosition;
        controllerRef.current?.setPlacesForMap(targetMapKey, merged);
        controllerRef.current?.setCompanyPosition(
          targetMapKey,
          hideCompanySealRef.current ? null : toCompanyMarker(state.companyPosition, isLm),
        );

        setCompanyPosition(state.companyPosition);
        if (state.companyPosition) {
          setCompanyLabel(state.companyPosition.label);
          setCompanyVisible(state.companyPosition.is_visible_to_players);
        }

        const currentSelected = selectedPlaceRef.current;
        if (currentSelected) {
          const updated = merged.find((place) => samePlace(place, currentSelected)) ?? null;
          setSelectedPlace(updated);
          if (!updated) {
            controllerRef.current?.selectPlace(null);
          }
        }
      } catch (err) {
        if (token !== fetchTokenRef.current) return;
        const message = err instanceof Error ? err.message : "Failed to load Atlas data.";
        setErrorMessage(message);
      }
    },
    [campaignId, isLm],
  );

  // Handle map clicks during Loremaster placement modes.
  useEffect(() => {
    mapClickHandlerRef.current = (coords: AtlasMapClickInfo) => {
      if (!isLm || !campaignId) return;
      const mode = placementModeRef.current;
      if (mode === "company") {
        setErrorMessage(null);
        setIsSaving(true);
        void upsertCompanyPosition({
          campaign_id: campaignId,
          map_key: coords.mapKey,
          label: companyLabelRef.current.trim() || "The Company",
          x: coords.x,
          y: coords.y,
          hex_q: coords.hexQ,
          hex_r: coords.hexR,
          is_visible_to_players: companyVisibleRef.current,
        })
          .then((saved) => {
            latestCompanyPosRef.current = saved;
            setCompanyPosition(saved);
            controllerRef.current?.setCompanyPosition(
              coords.mapKey,
              toCompanyMarker(saved, true),
            );
            setPlacementMode("none");
            onAtlasChanged?.(coords.mapKey);
            setStatusMessage(
              `Company moved to X ${Math.round(saved.x)}, Y ${Math.round(saved.y)}` +
                (saved.hex_q !== null && saved.hex_r !== null
                  ? ` (Hex ${saved.hex_q}, ${saved.hex_r})`
                  : "") +
                ".",
            );
          })
          .catch((err) => {
            setErrorMessage(
              err instanceof Error ? err.message : "Failed to save Company position.",
            );
          })
          .finally(() => setIsSaving(false));
        return;
      }

      if (mode === "place") {
        setEditorDraft((prev) =>
          prev
            ? {
                ...prev,
                unpositioned: false,
                x: coords.x,
                y: coords.y,
                hexQ: coords.hexQ,
                hexR: coords.hexR,
              }
            : {
                isBuiltIn: false,
                name: "",
                category: "Landmark",
                description: "",
                visibility: "campaign",
                loremasterNotes: "",
                unpositioned: false,
                x: coords.x,
                y: coords.y,
                hexQ: coords.hexQ,
                hexR: coords.hexR,
              },
        );
        setPlacementMode("none");
      }
    };
  }, [campaignId, isLm, onAtlasChanged]);

  // Mount/unmount isolated Leaflet engine controller.
  useEffect(() => {
    if (!rootRef.current) return;
    const controller = createAtlasController(rootRef.current, {
      isLoremaster: isLm,
      onMapKeyChange: (mapKey) => {
        setActiveMapKey(mapKey);
        setSelectedPlace(null);
        setEditorDraft(null);
        setPlacementMode("none");
        setStatusMessage(null);
        setErrorMessage(null);
      },
      onSelectPlace: (place) => {
        setSelectedPlace(place ? (place as MergedAtlasPlace) : null);
      },
      onMapClick: (coords) => {
        mapClickHandlerRef.current(coords);
      },
    });
    controllerRef.current = controller;
    if (forcedMapKeyRef.current) {
      controller.setMapKey(forcedMapKeyRef.current);
      setActiveMapKey(forcedMapKeyRef.current);
    } else {
      setActiveMapKey(controller.getActiveMapKey());
    }
    return () => {
      controllerRef.current = null;
      controller.destroy();
    };
  }, [isLm]);

  // Load live Atlas state when embedded in a campaign (and immediately on broadcast refresh signal).
  useEffect(() => {
    if (!isLive) return;
    void refreshAtlasState(activeMapKey);
  }, [isLive, activeMapKey, atlasRefreshSignal, refreshAtlasState]);

  // Subscribe to Realtime updates on atlas_places and atlas_company_positions.
  useEffect(() => {
    if (!campaignId) return;
    const channelName = `atlas:${campaignId}:${instanceIdRef.current}:${isLm ? "lm" : "pl"}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "atlas_places",
          filter: `campaign_id=eq.${campaignId}`,
        },
        () => {
          void refreshAtlasState(activeMapKeyRef.current);
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "atlas_company_positions",
          filter: `campaign_id=eq.${campaignId}`,
        },
        () => {
          void refreshAtlasState(activeMapKeyRef.current);
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [campaignId, isLm, refreshAtlasState]);

  const handleToggleCompanyMode = () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setEditorDraft(null);
    if (placementMode === "company") {
      setPlacementMode("none");
      return;
    }
    if (companyPosition) {
      setCompanyLabel(companyPosition.label);
      setCompanyVisible(companyPosition.is_visible_to_players);
    }
    setPlacementMode("company");
  };

  const handleToggleCompanyVisibility = async () => {
    if (!campaignId || !isLm || !companyPosition) return;
    setErrorMessage(null);
    setIsSaving(true);
    try {
      const nextVisible = !companyPosition.is_visible_to_players;
      const saved = await upsertCompanyPosition({
        campaign_id: campaignId,
        map_key: activeMapKey,
        label: companyPosition.label,
        x: companyPosition.x,
        y: companyPosition.y,
        hex_q: companyPosition.hex_q,
        hex_r: companyPosition.hex_r,
        is_visible_to_players: nextVisible,
      });
      latestCompanyPosRef.current = saved;
      setCompanyPosition(saved);
      setCompanyVisible(nextVisible);
      controllerRef.current?.setCompanyPosition(activeMapKey, toCompanyMarker(saved, true));
      onAtlasChanged?.(activeMapKey);
      setStatusMessage(
        nextVisible ? "Company marker visible to players." : "Company marker hidden from players.",
      );
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Failed to update Company visibility.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenAddPlace = () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setPlacementMode("none");
    setEditorDraft({
      isBuiltIn: false,
      name: "",
      category: "Landmark",
      description: "",
      visibility: "campaign",
      loremasterNotes: "",
      unpositioned: false,
      x: null,
      y: null,
      hexQ: null,
      hexR: null,
    });
  };

  const handleOpenEditPlace = (place: MergedAtlasPlace) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setPlacementMode("none");
    const isBuiltIn = !place.isCustom;
    const hasCoords = typeof place.x === "number" && typeof place.y === "number";
    setEditorDraft({
      id: place.dbId,
      builtInKey: isBuiltIn ? (place.builtInKey ?? place.name) : null,
      isBuiltIn,
      name: place.name,
      category: place.category || "Landmark",
      description: place.description || "",
      visibility: place.visibility ?? "campaign",
      loremasterNotes: place.loremasterNotes ?? "",
      unpositioned: !hasCoords,
      x: hasCoords ? place.x : null,
      y: hasCoords ? place.y : null,
      hexQ: place.hexQ ?? null,
      hexR: place.hexR ?? null,
      locationType: place.locationType ?? null,
      safeHavenStatus: place.safeHavenStatus ?? null,
      canonStatus: place.canonStatus,
      targetMap: place.targetMap ?? null,
      referenceMapUrl: place.referenceMapUrl ?? null,
      referenceMapTitle: place.referenceMapTitle ?? null,
      googleDocUrl: place.googleDocUrl ?? null,
      googleDocTitle: place.googleDocTitle ?? null,
    });
  };

  const handleSavePlace = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!campaignId || !isLm || !editorDraft) return;
    const trimmedName = editorDraft.name.trim();
    if (!trimmedName) {
      setErrorMessage("Place name is required.");
      return;
    }
    setErrorMessage(null);
    setIsSaving(true);
    try {
      const saved = await upsertAtlasPlace({
        id: editorDraft.id,
        campaign_id: campaignId,
        map_key: activeMapKey,
        built_in_key: editorDraft.isBuiltIn ? (editorDraft.builtInKey ?? trimmedName) : null,
        name: trimmedName,
        category: editorDraft.category,
        description: editorDraft.description,
        visibility: editorDraft.visibility,
        x: editorDraft.unpositioned ? null : editorDraft.x,
        y: editorDraft.unpositioned ? null : editorDraft.y,
        hex_q: editorDraft.unpositioned ? null : editorDraft.hexQ,
        hex_r: editorDraft.unpositioned ? null : editorDraft.hexR,
        location_type: editorDraft.locationType ?? null,
        safe_haven_status: editorDraft.safeHavenStatus ?? null,
        canon_status: editorDraft.canonStatus ?? "campaign",
        target_map: editorDraft.targetMap ?? null,
        reference_map_url: editorDraft.referenceMapUrl ?? null,
        reference_map_title: editorDraft.referenceMapTitle ?? null,
        google_doc_url: editorDraft.googleDocUrl ?? null,
        google_doc_title: editorDraft.googleDocTitle ?? null,
      });

      const trimmedNotes = editorDraft.loremasterNotes.trim();
      if (trimmedNotes.length > 0 || editorDraft.id) {
        await upsertAtlasPlacePrivateNotes(campaignId, saved.id, editorDraft.loremasterNotes);
      }

      const nextSelected: MergedAtlasPlace = {
        name: saved.name,
        category: saved.category,
        x: saved.x,
        y: saved.y,
        description: saved.description,
        canonStatus: saved.canon_status,
        locationType: saved.location_type ?? undefined,
        safeHavenStatus: saved.safe_haven_status ?? undefined,
        targetMap: saved.target_map ?? undefined,
        referenceMapUrl: saved.reference_map_url ?? undefined,
        referenceMapTitle: saved.reference_map_title ?? undefined,
        googleDocUrl: saved.google_doc_url ?? undefined,
        googleDocTitle: saved.google_doc_title ?? undefined,
        dbId: saved.id,
        builtInKey: saved.built_in_key,
        hexQ: saved.hex_q,
        hexR: saved.hex_r,
        visibility: saved.visibility,
        isCustom: saved.built_in_key === null,
        isOverride: saved.built_in_key !== null,
        loremasterNotes: editorDraft.loremasterNotes,
      };
      setSelectedPlace(nextSelected);
      selectedPlaceRef.current = nextSelected;
      setEditorDraft(null);
      setPlacementMode("none");
      await refreshAtlasState(activeMapKey);
      controllerRef.current?.selectPlace(nextSelected);
      onAtlasChanged?.(activeMapKey);
      setStatusMessage(`Saved "${saved.name}".`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to save place.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleHideBuiltIn = async () => {
    if (!campaignId || !isLm || !editorDraft || !editorDraft.isBuiltIn) return;
    setErrorMessage(null);
    setIsSaving(true);
    try {
      await upsertAtlasPlace({
        id: editorDraft.id,
        campaign_id: campaignId,
        map_key: activeMapKey,
        built_in_key: editorDraft.builtInKey ?? editorDraft.name,
        name: editorDraft.name.trim() || editorDraft.builtInKey || "Hidden Place",
        category: editorDraft.category,
        description: editorDraft.description,
        visibility: "loremaster",
        is_hidden_built_in: true,
        x: editorDraft.x,
        y: editorDraft.y,
        hex_q: editorDraft.hexQ,
        hex_r: editorDraft.hexR,
      });
      setEditorDraft(null);
      setSelectedPlace(null);
      selectedPlaceRef.current = null;
      controllerRef.current?.selectPlace(null);
      await refreshAtlasState(activeMapKey);
      onAtlasChanged?.(activeMapKey);
      setStatusMessage(`Hidden "${editorDraft.name}".`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to hide place.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteCustomPlace = async () => {
    if (!campaignId || !isLm || !editorDraft?.id || editorDraft.isBuiltIn) return;
    setErrorMessage(null);
    setIsSaving(true);
    try {
      await deleteAtlasPlace(campaignId, editorDraft.id);
      const removedName = editorDraft.name;
      setEditorDraft(null);
      setSelectedPlace(null);
      selectedPlaceRef.current = null;
      controllerRef.current?.selectPlace(null);
      await refreshAtlasState(activeMapKey);
      onAtlasChanged?.(activeMapKey);
      setStatusMessage(`Deleted "${removedName}".`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to delete place.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleImportWorkshopBackup = async (file: File | null) => {
    if (!file || !campaignId || !isLm) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSaving(true);
    try {
      const rawText = await file.text();
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        throw new Error("Could not parse JSON file. Select a valid Workshop backup (.json).");
      }
      const result = await importWorkshopBackup(campaignId, parsed, maps.world.places);
      await refreshAtlasState(activeMapKey);
      onAtlasChanged?.(activeMapKey);
      if (activeMapKey !== "world") {
        onAtlasChanged?.("world");
      }
      setStatusMessage(
        `Imported ${result.updatedCount} updated ${result.updatedCount === 1 ? "place" : "places"} and ` +
          `${result.addedCount} custom ${result.addedCount === 1 ? "place" : "places"} ` +
          `(GM notes kept private).`,
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Failed to import Workshop backup.");
    } finally {
      setIsSaving(false);
    }
  };

  const rootClasses = [
    "atlas-prototype-root",
    embedded ? "is-embedded" : "",
    tvMode ? "is-tv-mode" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={rootClasses} ref={rootRef}>
      <header className="atlas-prototype-header">
        <div>
          <div className="eyebrow">ADVENTURES OF THE SILVER PILGRIMS</div>
          <h1 data-atlas="title">The Western Lands of Middle-earth</h1>
          <div className="atlas-map-subtitle" data-atlas="subtitle">
            A Map of the Known Realms
          </div>
        </div>
        <div className="header-actions">
          {isLm && (
            <div className="atlas-lm-bar" role="toolbar" aria-label="Loremaster Atlas controls">
              <button
                type="button"
                data-atlas-lm="moveCompany"
                className={placementMode === "company" ? "is-active" : undefined}
                disabled={isSaving}
                onClick={handleToggleCompanyMode}
              >
                {placementMode === "company" ? "Cancel Move" : "Move Company"}
              </button>
              {companyPosition && (
                <button
                  type="button"
                  data-atlas-lm="toggleCompanyVisibility"
                  disabled={isSaving}
                  onClick={() => void handleToggleCompanyVisibility()}
                >
                  {companyPosition.is_visible_to_players ? "Hide Company" : "Show Company"}
                </button>
              )}
              <button
                type="button"
                data-atlas-lm="addPlace"
                disabled={isSaving}
                onClick={handleOpenAddPlace}
              >
                + Add Place
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".json,application/json"
                hidden
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  e.target.value = "";
                  void handleImportWorkshopBackup(file);
                }}
              />
              <button
                type="button"
                data-atlas-lm="importBackup"
                disabled={isSaving}
                title="Import silver-pilgrims-workshop-backup-v1 JSON (GM notes kept strictly private)"
                onClick={() => importInputRef.current?.click()}
              >
                Import Backup (.json)
              </button>
              {onPushMapToTv && (
                <button
                  type="button"
                  data-atlas-lm="pushToTv"
                  className={tvDisplayMapKey === activeMapKey ? "is-active" : undefined}
                  disabled={isSaving}
                  onClick={() => onPushMapToTv(activeMapKey)}
                >
                  {tvDisplayMapKey === activeMapKey ? "On TV" : "Push to TV"}
                </button>
              )}
            </div>
          )}
          <button data-atlas="back" hidden type="button">
            ← Return to the World Map
          </button>
        </div>
      </header>
      <main className="atlas-map-shell">
        <div className="atlas-map" data-atlas="map"></div>

        {isLm && (statusMessage || errorMessage) && (
          <div
            className={errorMessage ? "atlas-lm-toast is-error" : "atlas-lm-toast"}
            role="status"
          >
            <span>{errorMessage ?? statusMessage}</span>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => {
                setErrorMessage(null);
                setStatusMessage(null);
              }}
            >
              ×
            </button>
          </div>
        )}

        {isLm && placementMode === "company" && (
          <div className="atlas-lm-banner" data-atlas-lm="companyBanner">
            <strong>Move Company</strong>
            <p>Click anywhere on the map to set the Company marker.</p>
            <div className="atlas-lm-banner-row">
              <label>
                Label
                <input
                  type="text"
                  value={companyLabel}
                  onChange={(e) => setCompanyLabel(e.target.value)}
                  maxLength={80}
                />
              </label>
              <label className="atlas-inline-check">
                <input
                  type="checkbox"
                  checked={companyVisible}
                  onChange={(e) => setCompanyVisible(e.target.checked)}
                />
                Visible to players
              </label>
              <button type="button" onClick={() => setPlacementMode("none")}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {isLm && placementMode === "place" && (
          <div className="atlas-lm-banner" data-atlas-lm="placePickBanner">
            <strong>Select Map Position</strong>
            <p>Click anywhere on the map to capture coordinates for this place.</p>
            <button type="button" onClick={() => setPlacementMode("none")}>
              Cancel
            </button>
          </div>
        )}

        <aside aria-label="Map legend" className="atlas-map-legend">
          <strong>Settlements &amp; Sites</strong>
          <div className="legend-grid">
            <div className="legend-item"><span className="legend-symbol">♜</span>City</div>
            <div className="legend-item"><span className="legend-symbol">⌂</span>Settlement</div>
            <div className="legend-item"><span className="legend-symbol">⬟</span>Stronghold</div>
            <div className="legend-item"><span className="legend-symbol">⌑</span>Ruin</div>
            <div className="legend-item"><span className="legend-symbol">✥</span>History</div>
            <div className="legend-item"><span className="legend-symbol">◆</span>Landmark</div>
            <div className="legend-item"><span className="legend-symbol">⋈</span>Crossing</div>
            <div className="legend-item"><span className="legend-symbol">⚓</span>Harbor</div>
            <div className="legend-item"><span className="legend-symbol">✦</span>Beacon</div>
            <div className="legend-item"><span className="legend-symbol">⌖</span>Exploration</div>
            <div className="legend-item"><span className="legend-symbol">◉</span>Region</div>
            <div className="legend-item"><span className="legend-symbol">⬢</span>Fortification</div>
          </div>
          <div className="legend-divider"></div>
          <strong>Rivers &amp; Ways</strong>
          <div className="legend-item"><span className="legend-line" style={{ borderColor: "#7196a2" }}></span>River</div>
          <div className="legend-item"><span className="legend-line" style={{ borderColor: "#c1a36b" }}></span>Traveled road</div>
          <div className="legend-item"><span className="legend-line path" style={{ borderColor: "#b49a78" }}></span>Traveled path</div>
          <div className="legend-item"><span className="legend-line footpath" style={{ borderColor: "#c8b99b" }}></span>Footpath</div>
          <label className="legend-toggle">
            <input data-atlas="riverToggle" type="checkbox" />
            Show painted rivers
          </label>
          <div className="atlas-place-list-wrap" data-atlas="placeList" hidden></div>
        </aside>

        <aside aria-live="polite" className="atlas-info-panel">
          <div className="atlas-info-category" data-atlas="infoCategory">World Atlas</div>
          {isLm && selectedPlace && (
            <div className="atlas-visibility-row">
              <span
                className={
                  selectedPlace.visibility === "loremaster"
                    ? "atlas-visibility-badge is-loremaster"
                    : "atlas-visibility-badge is-campaign"
                }
              >
                {selectedPlace.visibility === "loremaster" ? "Loremaster Only" : "Players & TV"}
              </span>
              {selectedPlace.isCustom && (
                <span className="atlas-visibility-badge is-meta">Custom</span>
              )}
              {selectedPlace.isOverride && (
                <span className="atlas-visibility-badge is-meta">Edited</span>
              )}
            </div>
          )}
          <div className="atlas-info-image-wrap" data-atlas="infoImageWrap" hidden>
            <img alt="" data-atlas="infoImage" />
          </div>
          <h2 data-atlas="infoTitle">The Western Lands</h2>
          <div data-atlas="infoText">
            Welcome to the Western Lands of Middle-earth.
          </div>
          {isLm && selectedPlace && selectedPlace.loremasterNotes?.trim() && (
            <div className="atlas-private-notes" data-atlas-lm="privateNotes">
              <strong>Loremaster Notes (Private)</strong>
              <p>{selectedPlace.loremasterNotes}</p>
            </div>
          )}
          <div data-atlas="infoActions"></div>
          {isLm && selectedPlace && !editorDraft && (
            <div className="atlas-lm-info-actions">
              <button
                type="button"
                data-atlas-lm="editPlace"
                onClick={() => handleOpenEditPlace(selectedPlace)}
              >
                Edit Place / Notes
              </button>
            </div>
          )}
        </aside>

        {isLm && editorDraft && (
          <form
            className="atlas-place-editor"
            data-atlas-lm="placeEditor"
            onSubmit={(e) => void handleSavePlace(e)}
          >
            <div className="atlas-place-editor-header">
              <strong>
                {editorDraft.id
                  ? editorDraft.isBuiltIn
                    ? "Edit Built-In Place"
                    : "Edit Custom Place"
                  : editorDraft.isBuiltIn
                    ? "Edit Built-In Place"
                    : "Add Campaign Place"}
              </strong>
              <button
                type="button"
                aria-label="Close editor"
                onClick={() => {
                  setEditorDraft(null);
                  setPlacementMode("none");
                }}
              >
                ×
              </button>
            </div>
            <label>
              Name
              <input
                type="text"
                required
                maxLength={120}
                value={editorDraft.name}
                onChange={(e) => setEditorDraft({ ...editorDraft, name: e.target.value })}
              />
            </label>
            <label>
              Category
              <select
                value={editorDraft.category}
                onChange={(e) => setEditorDraft({ ...editorDraft, category: e.target.value })}
              >
                {PLACE_CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
                {!PLACE_CATEGORIES.includes(
                  editorDraft.category as (typeof PLACE_CATEGORIES)[number],
                ) && <option value={editorDraft.category}>{editorDraft.category}</option>}
              </select>
            </label>
            <label>
              Visibility
              <select
                value={editorDraft.visibility}
                onChange={(e) =>
                  setEditorDraft({
                    ...editorDraft,
                    visibility: e.target.value as Visibility,
                  })
                }
              >
                <option value="campaign">Players &amp; TV (Public)</option>
                <option value="loremaster">Loremaster Only (Secret)</option>
              </select>
            </label>
            <div className="atlas-coord-picker">
              <label className="atlas-inline-check">
                <input
                  type="checkbox"
                  checked={editorDraft.unpositioned}
                  onChange={(e) =>
                    setEditorDraft({
                      ...editorDraft,
                      unpositioned: e.target.checked,
                      x: e.target.checked ? null : editorDraft.x,
                      y: e.target.checked ? null : editorDraft.y,
                      hexQ: e.target.checked ? null : editorDraft.hexQ,
                      hexR: e.target.checked ? null : editorDraft.hexR,
                    })
                  }
                />
                Unpositioned (list only)
              </label>
              {!editorDraft.unpositioned && (
                <div className="atlas-coord-row">
                  <span>
                    {editorDraft.x !== null && editorDraft.y !== null
                      ? `X ${Math.round(editorDraft.x)}, Y ${Math.round(editorDraft.y)}` +
                        (editorDraft.hexQ !== null && editorDraft.hexR !== null
                          ? ` · Hex ${editorDraft.hexQ},${editorDraft.hexR}`
                          : "")
                      : "No coordinates yet"}
                  </span>
                  <button
                    type="button"
                    data-atlas-lm="pickPlaceCoords"
                    onClick={() => setPlacementMode("place")}
                  >
                    Pick on Map
                  </button>
                </div>
              )}
            </div>
            <label>
              Description (Player-safe)
              <textarea
                rows={3}
                value={editorDraft.description}
                onChange={(e) =>
                  setEditorDraft({ ...editorDraft, description: e.target.value })
                }
              />
            </label>
            <label>
              Loremaster Notes (Private)
              <textarea
                rows={3}
                value={editorDraft.loremasterNotes}
                onChange={(e) =>
                  setEditorDraft({ ...editorDraft, loremasterNotes: e.target.value })
                }
              />
            </label>
            <div className="atlas-place-editor-actions">
              <button type="submit" className="is-primary" disabled={isSaving}>
                {isSaving ? "Saving…" : "Save Place"}
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setEditorDraft(null);
                  setPlacementMode("none");
                }}
              >
                Cancel
              </button>
              {editorDraft.isBuiltIn && (
                <button
                  type="button"
                  className="is-danger"
                  disabled={isSaving}
                  onClick={() => void handleHideBuiltIn()}
                >
                  Hide Built-In
                </button>
              )}
              {!editorDraft.isBuiltIn && editorDraft.id && (
                <button
                  type="button"
                  className="is-danger"
                  disabled={isSaving}
                  onClick={() => void handleDeleteCustomPlace()}
                >
                  Delete
                </button>
              )}
            </div>
          </form>
        )}

        <div className="atlas-coordinate-readout" data-atlas="coordinateReadout">
          Click the map to find a location's coordinates.
        </div>
      </main>
    </div>
  );
}
