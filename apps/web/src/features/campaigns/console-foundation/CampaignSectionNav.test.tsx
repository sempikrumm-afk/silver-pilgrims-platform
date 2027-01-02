import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// App imports map views that use Leaflet, which needs a browser window at module load.
// Route parsing does not use Leaflet, so replace it in this Node-only server-render test.
vi.mock("leaflet", () => ({ default: {} }));

import { CampaignSectionNav, isCampaignSectionKey } from "./CampaignSectionNav";
import { hasLoremasterConsoleAccess } from "./console-access";
import { campaignSectionPath, parseRoute } from "../../../app/App";

describe("Loremaster Console access", () => {
  it("allows owners and authorized Loremasters", () => {
    expect(hasLoremasterConsoleAccess("owner")).toBe(true);
    expect(hasLoremasterConsoleAccess("loremaster")).toBe(true);
  });

  it("does not grant Console access to players, viewers, or unresolved roles", () => {
    expect(hasLoremasterConsoleAccess("player")).toBe(false);
    expect(hasLoremasterConsoleAccess("viewer")).toBe(false);
    expect(hasLoremasterConsoleAccess(undefined)).toBe(false);
    expect(hasLoremasterConsoleAccess(null)).toBe(false);
  });
});

describe("CampaignSectionNav", () => {
  it("renders all eight sections for Loremasters with five planned badges", () => {
    const markup = renderToStaticMarkup(
      createElement(CampaignSectionNav, {
        activeSection: "company",
        onSelect: () => undefined,
      }),
    );

    expect(markup.match(/class="campaign-section-nav__entry"/g)).toHaveLength(8);
    expect(markup.match(/>Planned<\/span>/g)).toHaveLength(5);
    for (const section of [
      "World Atlas",
      "Company",
      "Journeys",
      "Councils",
      "Workshop",
      "Encounters",
      "Chronicle",
      "Table Display",
    ]) {
      expect(markup).toContain(section);
    }
    expect(markup).toContain("aria-label=\"World Atlas\"");
    expect(markup).not.toContain("World Atlas, planned");
    expect(markup).not.toContain("disabled");
  });

  it("renders only the three player-safe sections for players and viewers", () => {
    const markup = renderToStaticMarkup(
      createElement(CampaignSectionNav, {
        activeSection: "company",
        onSelect: () => undefined,
        isLoremaster: false,
      }),
    );

    expect(markup.match(/class="campaign-section-nav__entry"/g)).toHaveLength(3);
    expect(markup.match(/>Planned<\/span>/g)).toHaveLength(1);
    for (const section of ["World Atlas", "Company", "Journeys"]) {
      expect(markup).toContain(section);
    }
    for (const section of ["Workshop", "Encounters", "Councils", "Chronicle", "Table Display"]) {
      expect(markup).not.toContain(section);
    }
    expect(markup).toContain("Journeys, planned");
  });
});

describe("Campaign route parsing", () => {
  it("recognizes all valid campaign section slugs", () => {
    for (const section of [
      "world-atlas",
      "company",
      "journeys",
      "councils",
      "workshop",
      "encounters",
      "chronicle",
      "table-display",
    ]) {
      expect(isCampaignSectionKey(section)).toBe(true);
      expect(parseRoute(`/c/the-silver-pilgrims/${section}`, "", "")).toEqual({
        kind: "campaign",
        slug: "the-silver-pilgrims",
        section,
      });
    }
  });

  it("defaults /c/:slug and unknown or trailing-slash sections to company", () => {
    expect(parseRoute("/c/the-silver-pilgrims", "", "")).toEqual({
      kind: "campaign",
      slug: "the-silver-pilgrims",
      section: "company",
    });
    expect(parseRoute("/c/the-silver-pilgrims/", "", "")).toEqual({
      kind: "campaign",
      slug: "the-silver-pilgrims",
      section: "company",
    });
    expect(parseRoute("/c/the-silver-pilgrims/not-a-section", "", "")).toEqual({
      kind: "campaign",
      slug: "the-silver-pilgrims",
      section: "company",
    });
    expect(parseRoute("/c/the-silver-pilgrims/world-atlas/", "", "")).toEqual({
      kind: "campaign",
      slug: "the-silver-pilgrims",
      section: "world-atlas",
    });
  });

  it("builds canonical campaign section paths", () => {
    expect(campaignSectionPath("the-silver-pilgrims", "company")).toBe("/c/the-silver-pilgrims");
    expect(campaignSectionPath("the-silver-pilgrims", "world-atlas")).toBe(
      "/c/the-silver-pilgrims/world-atlas",
    );
  });

  it("keeps join, TV, and legacy table routes working", () => {
    expect(parseRoute("/join", "?code=silver-2027", "")).toEqual({
      kind: "home",
      inviteCode: "SILVER-2027",
    });
    expect(parseRoute("/tv", "", "#secret-token")).toEqual({ kind: "tv", token: "secret-token" });
    expect(parseRoute("/c/the-silver-pilgrims/table", "", "")).toEqual({
      kind: "legacy-table",
      slug: "the-silver-pilgrims",
    });
  });
});
