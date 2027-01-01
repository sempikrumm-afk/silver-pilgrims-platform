import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CampaignSectionNav } from "./CampaignSectionNav";
import { hasLoremasterConsoleAccess } from "./console-access";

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
  it("renders all eight sections and identifies unfinished sections as planned", () => {
    const markup = renderToStaticMarkup(
      createElement(CampaignSectionNav, {
        activeSection: "company",
        onSelect: () => undefined,
      }),
    );

    expect(markup.match(/class="campaign-section-nav__entry"/g)).toHaveLength(8);
    expect(markup.match(/>Planned<\/span>/g)).toHaveLength(6);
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
    expect(markup).not.toContain("disabled");
  });
});
