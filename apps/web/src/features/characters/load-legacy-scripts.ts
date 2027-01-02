let loadPromise: Promise<void> | null = null;

/**
 * Dynamically imports the single-source-of-truth LOTR 5E rules, data, dice,
 * approval-diff, Leech-Craft, creator, and sheet scripts exactly once in order.
 * Deliberately excludes js/sp-backend.js and js/sp-config.js (zero localStorage auth/data).
 */
export function ensureLegacyScriptsLoaded(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }
  if (window.SPMountCreate && window.SPMountSheet) {
    return Promise.resolve();
  }
  if (!loadPromise) {
    window.__SP_DEFER_AUTO_MOUNT__ = true;
    loadPromise = (async () => {
      // @ts-expect-error Untyped legacy IIFE script bundled by Vite
      await import("../../../../../js/lotrr-data.js");
      // @ts-expect-error Untyped legacy IIFE script bundled by Vite
      await import("../../../../../js/lotrr-rules.js");
      // @ts-expect-error Untyped legacy IIFE script bundled by Vite
      await import("../../../../../js/sp-changes.js");
      // @ts-expect-error Untyped legacy IIFE script bundled by Vite
      await import("../../../../../js/sp-leech-craft.js");
      // @ts-expect-error Untyped legacy IIFE script bundled by Vite
      await import("../../../../../js/sp-dice.js");
      // @ts-expect-error Untyped legacy IIFE script bundled by Vite
      await import("../../../../../js/sp-create.js");
      // @ts-expect-error Untyped legacy IIFE script bundled by Vite
      await import("../../../../../js/sp-sheet.js");
    })().catch((err) => {
      loadPromise = null;
      throw err;
    });
  }
  return loadPromise;
}
