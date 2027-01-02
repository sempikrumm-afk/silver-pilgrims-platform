import type { KeyboardEvent } from "react";
import "./CampaignSectionNav.css";

export type CampaignSectionKey =
  | "world-atlas"
  | "company"
  | "journeys"
  | "councils"
  | "workshop"
  | "encounters"
  | "chronicle"
  | "table-display";

export const CAMPAIGN_SECTION_KEYS: CampaignSectionKey[] = [
  "world-atlas",
  "company",
  "journeys",
  "councils",
  "workshop",
  "encounters",
  "chronicle",
  "table-display",
];

export function isCampaignSectionKey(value: string): value is CampaignSectionKey {
  return (CAMPAIGN_SECTION_KEYS as string[]).includes(value);
}

export function isPlayerSafeSection(section: CampaignSectionKey): boolean {
  return section === "world-atlas" || section === "company" || section === "journeys";
}

type CampaignSectionNavProps = {
  activeSection: CampaignSectionKey;
  onSelect: (section: CampaignSectionKey) => void;
  isLoremaster?: boolean;
};

const sections: { key: CampaignSectionKey; label: string; planned?: boolean }[] = [
  { key: "world-atlas", label: "World Atlas" },
  { key: "company", label: "Company" },
  { key: "journeys", label: "Journeys", planned: true },
  { key: "councils", label: "Councils", planned: true },
  { key: "workshop", label: "Workshop", planned: true },
  { key: "encounters", label: "Encounters", planned: true },
  { key: "chronicle", label: "Chronicle", planned: true },
  { key: "table-display", label: "Table Display" },
];

const playerSections = sections.filter(({ key }) => isPlayerSafeSection(key));

export function CampaignSectionNav({
  activeSection,
  onSelect,
  isLoremaster = true,
}: CampaignSectionNavProps) {
  const visibleSections = isLoremaster ? sections : playerSections;
  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const items = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        ".campaign-section-nav__item:not(:disabled)",
      ),
    );
    if (items.length < 2) return;

    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIndex = currentIndex;
    if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = items.length - 1;
    else if (currentIndex !== -1) {
      nextIndex =
        (currentIndex + (event.key === "ArrowRight" ? 1 : -1) + items.length) % items.length;
    } else {
      return;
    }
    event.preventDefault();
    items[nextIndex]?.focus();
  }

  return (
    <nav
      className="campaign-section-nav"
      aria-label="Campaign sections"
      onKeyDown={handleKeyDown}
    >
      <div className="campaign-section-nav__masthead" aria-hidden="true">
        <span className="campaign-section-nav__mark">SP</span>
        <span className="campaign-section-nav__rule" />
        <span className="campaign-section-nav__caption">The Silver Pilgrims</span>
      </div>
      <ul className="campaign-section-nav__list">
        {visibleSections.map(({ key, label, planned }, index) => (
          <li className="campaign-section-nav__entry" key={key}>
            <button
              className={`campaign-section-nav__item${activeSection === key ? " is-active" : ""}${planned ? " is-planned" : ""}`}
              type="button"
              aria-current={activeSection === key ? "page" : undefined}
              aria-label={planned ? `${label}, planned` : label}
              onClick={() => onSelect(key)}
            >
              <span className="campaign-section-nav__number" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="campaign-section-nav__label">{label}</span>
              {planned ? (
                <span className="campaign-section-nav__status">Planned</span>
              ) : (
                <span className="campaign-section-nav__current" aria-hidden="true" />
              )}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
