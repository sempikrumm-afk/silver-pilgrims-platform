import { useEffect, useRef } from "react";
import { mountAtlasPrototype } from "./atlas-engine";
import "./atlas-prototype.css";

type AtlasPrototypePageProps = {
  embedded?: boolean;
};

export function AtlasPrototypePage({ embedded = false }: AtlasPrototypePageProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!rootRef.current) return;
    return mountAtlasPrototype(rootRef.current);
  }, []);

  return (
    <div className={embedded ? "atlas-prototype-root is-embedded" : "atlas-prototype-root"} ref={rootRef}>
      <header className="atlas-prototype-header">
        <div>
          <div className="eyebrow">ADVENTURES OF THE SILVER PILGRIMS</div>
          <h1 data-atlas="title">The Western Lands of Middle-earth</h1>
          <div className="atlas-map-subtitle" data-atlas="subtitle">
            A Map of the Known Realms
          </div>
        </div>
        <div className="header-actions">
          <button data-atlas="back" hidden type="button">
            ← Return to the World Map
          </button>
        </div>
      </header>
      <main className="atlas-map-shell">
        <div className="atlas-map" data-atlas="map"></div>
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
          <div className="atlas-info-image-wrap" data-atlas="infoImageWrap" hidden>
            <img alt="" data-atlas="infoImage" />
          </div>
          <h2 data-atlas="infoTitle">The Western Lands</h2>
          <div data-atlas="infoText">
            Welcome to the Western Lands of Middle-earth.
          </div>
          <div data-atlas="infoActions"></div>
        </aside>
        <div className="atlas-coordinate-readout" data-atlas="coordinateReadout">
          Click the map to find a location's coordinates.
        </div>
      </main>
    </div>
  );
}
