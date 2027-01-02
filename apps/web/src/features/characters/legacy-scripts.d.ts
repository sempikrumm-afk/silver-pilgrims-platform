interface SPMountCreateOptions {
  store: import("./supabase-sp-store").LegacySPStore;
  rootEl: HTMLElement;
  characterId?: string | null;
  editMode?: boolean;
  onOpenSheet?: (characterId: string) => void;
  onBackToCompany?: () => void;
  onDraftSaved?: (character: { id: string }) => void;
}

interface SPMountSheetOptions {
  store: import("./supabase-sp-store").LegacySPStore;
  rootEl: HTMLElement;
  characterId: string;
  onEditChoices?: (characterId: string) => void;
  onBackToCompany?: () => void;
  onCharacterSaved?: (character: { id: string }) => void;
}

interface Window {
  __SP_DEFER_AUTO_MOUNT__?: boolean;
  SPStore?: import("./supabase-sp-store").LegacySPStore;
  LOTRR_DATA?: unknown;
  LOTRR_RULES?: unknown;
  SPChanges?: unknown;
  SPLeechCraft?: unknown;
  SPDice?: unknown;
  SPMountCreate?: (options: SPMountCreateOptions) => () => void;
  SPMountSheet?: (options: SPMountSheetOptions) => () => void;
}
