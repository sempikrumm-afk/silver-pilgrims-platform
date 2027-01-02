import { useEffect, useRef, useState } from "react";
import type { CampaignRole } from "@silver-pilgrims/domain";
import { CHARACTER_CREATOR_MARKUP } from "./character-markup";
import { ensureLegacyScriptsLoaded } from "./load-legacy-scripts";
import { createCampaignSPStore } from "./supabase-sp-store";
import "./creator.css";

export interface CharacterCreatorViewProps {
  campaignId: string;
  userId: string;
  userEmail: string;
  displayName: string;
  role: CampaignRole;
  characterId?: string | null;
  editMode?: boolean;
  onOpenSheet: (characterId: string) => void;
  onBackToCompany: () => void;
  onDataChanged?: () => void;
}

export function CharacterCreatorView({
  campaignId,
  userId,
  userEmail,
  displayName,
  role,
  characterId = null,
  editMode = false,
  onOpenSheet,
  onBackToCompany,
  onDataChanged,
}: CharacterCreatorViewProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const onOpenSheetRef = useRef(onOpenSheet);
  const onBackRef = useRef(onBackToCompany);
  const onDataChangedRef = useRef(onDataChanged);
  onOpenSheetRef.current = onOpenSheet;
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
    rootEl.innerHTML = CHARACTER_CREATOR_MARKUP;

    ensureLegacyScriptsLoaded()
      .then(() => {
        if (cancelled) return;
        const mountCreate = window.SPMountCreate;
        if (!mountCreate) {
          throw new Error("Character Creator failed to initialize.");
        }
        teardown = mountCreate({
          store,
          rootEl,
          characterId,
          editMode,
          onOpenSheet: (id) => {
            onDataChangedRef.current?.();
            onOpenSheetRef.current(id);
          },
          onBackToCompany: () => {
            onDataChangedRef.current?.();
            onBackRef.current();
          },
          onDraftSaved: () => {
            onDataChangedRef.current?.();
          },
        });
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Could not load Character Creator.");
        }
      });

    return () => {
      cancelled = true;
      if (teardown) teardown();
      rootEl.innerHTML = "";
    };
  }, [campaignId, userId, userEmail, displayName, role, characterId, editMode]);

  if (loadError) {
    return (
      <div className="console-placeholder-panel">
        <section className="card stack">
          <h2>Character Creator Unavailable</h2>
          <p className="muted">{loadError}</p>
          <button type="button" onClick={onBackToCompany}>← Back to Company</button>
        </section>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className="sp-char-root sp-char-create"
      data-bg="mirkwood-night"
      data-outline="lorien-gold"
      data-testid="sp-character-creator"
    />
  );
}
