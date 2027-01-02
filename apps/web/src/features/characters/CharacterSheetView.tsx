import { useEffect, useRef, useState } from "react";
import type { CampaignRole } from "@silver-pilgrims/domain";
import { CHARACTER_SHEET_MARKUP } from "./character-markup";
import { ensureLegacyScriptsLoaded } from "./load-legacy-scripts";
import { createCampaignSPStore } from "./supabase-sp-store";
import "./sheet.css";

export interface CharacterSheetViewProps {
  campaignId: string;
  userId: string;
  userEmail: string;
  displayName: string;
  role: CampaignRole;
  characterId: string;
  onEditChoices: (characterId: string) => void;
  onBackToCompany: () => void;
  onDataChanged?: () => void;
}

export function CharacterSheetView({
  campaignId,
  userId,
  userEmail,
  displayName,
  role,
  characterId,
  onEditChoices,
  onBackToCompany,
  onDataChanged,
}: CharacterSheetViewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const onEditChoicesRef = useRef(onEditChoices);
  const onBackRef = useRef(onBackToCompany);
  const onDataChangedRef = useRef(onDataChanged);
  onEditChoicesRef.current = onEditChoices;
  onBackRef.current = onBackToCompany;
  onDataChangedRef.current = onDataChanged;

  useEffect(() => {
    const rootEl = rootRef.current;
    if (!rootEl) return;

    let cancelled = false;
    let teardown: (() => void) | null = null;
    setLoadError(null);

    const store = createCampaignSPStore({
      campaignId,
      userId,
      userEmail,
      displayName,
      role,
    });
    window.SPStore = store;

    rootEl.setAttribute("data-bg", "mirkwood-night");
    rootEl.setAttribute("data-outline", "lorien-gold");
    rootEl.innerHTML = CHARACTER_SHEET_MARKUP;

    const backBtn = rootEl.querySelector("[data-sp-back-company]");
    const handleBack = (e: Event) => {
      e.preventDefault();
      onDataChangedRef.current?.();
      onBackRef.current();
    };
    backBtn?.addEventListener("click", handleBack);

    ensureLegacyScriptsLoaded()
      .then(() => {
        if (cancelled) return;
        const mountSheet = window.SPMountSheet;
        if (!mountSheet) {
          throw new Error("Character Sheet failed to initialize.");
        }
        teardown = mountSheet({
          store,
          rootEl,
          characterId,
          onEditChoices: (id) => {
            onDataChangedRef.current?.();
            onEditChoicesRef.current(id);
          },
          onBackToCompany: () => {
            onDataChangedRef.current?.();
            onBackRef.current();
          },
          onCharacterSaved: () => {
            onDataChangedRef.current?.();
          },
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Could not load Character Sheet.");
        }
      });

    return () => {
      cancelled = true;
      backBtn?.removeEventListener("click", handleBack);
      if (teardown) teardown();
      rootEl.innerHTML = "";
    };
  }, [campaignId, userId, userEmail, displayName, role, characterId]);

  if (loadError) {
    return (
      <div className="console-placeholder-panel">
        <section className="card stack">
          <h2>Character Sheet Unavailable</h2>
          <p className="muted">{loadError}</p>
          <button type="button" onClick={onBackToCompany}>← Back to Company</button>
        </section>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className="sp-char-root sp-char-sheet"
      data-bg="mirkwood-night"
      data-outline="lorien-gold"
      data-testid="sp-character-sheet"
    />
  );
}
