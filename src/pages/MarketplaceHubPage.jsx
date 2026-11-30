import { useSearchParams, useNavigate } from "react-router-dom";
import MarketplaceEntryPage from "./MarketplaceEntryPage";
import MarketplaceFamiliesPage from "./MarketplaceFamiliesPage";
import MarketplaceProgrammesPage from "./MarketplaceProgrammesPage";
import MarketplaceChildrenPage from "./MarketplaceChildrenPage";
import MarketplaceExperiencesPage from "./MarketplaceExperiencesPage";
import MarketplaceInvitePage from "./MarketplaceInvitePage";
import "../styles/marketplaceFamilies.css";

const TABS = [
  ["care", "Care"],
  ["families", "Families"],
  ["children", "Children & Abode"],
  ["experiences", "Experiences"],
  ["programmes", "Programmes"],
  ["gifts", "Gifts"],
  ["community", "Community"],
  ["invite", "Invite"],
];

export default function MarketplaceHubPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const tab = TABS.some(([value]) => value === params.get("tab"))
    ? params.get("tab") : "families";
  const changeTab = (next) => {
    const updated = new URLSearchParams(params);
    updated.set("tab", next);
    updated.delete("experience");
    updated.delete("id");
    setParams(updated);
  };

  // The experience editor and published story use a full-width Figma layout.
  if (tab === "experiences" && params.get("experience") && params.get("experience") !== "list") {
    return <MarketplaceExperiencesPage />;
  }
  return (
    <div className="fm-marketplace-shell">
      <header className="fm-marketplace-header">
        <h1>Marketplace</h1>
        <p>Explore wellness stays and find practitioners who support your wellbeing</p>
        {tab === "care" && <button type="button" className="mk-care-list-practice"
          onClick={() => navigate("/signup?role=PRACTITIONER")}>▣ &nbsp;List Your Practice</button>}
        {tab === "experiences" && <button type="button" className="ae-host-button" onClick={() => {
          const next = new URLSearchParams(params);
          next.set("tab", "experiences"); next.set("experience", "create");next.delete("id"); setParams(next);
        }}>Host An Experience</button>}
      </header>
      <nav className="fm-primary-tabs" aria-label="Marketplace sections">
        {TABS.map(([value, label]) => (
          <button type="button" key={value} className={tab === value ? "active" : ""}
            onClick={() => changeTab(value)} aria-current={tab === value ? "page" : undefined}>
            {label}
          </button>
        ))}
      </nav>
      {tab === "care" ? (
        // Keep existing practitioner marketplace implementation completely intact.
        <MarketplaceEntryPage />
      ) : tab === "families" ? (
        <MarketplaceFamiliesPage />
      ) : tab === "programmes" ? (
        <MarketplaceProgrammesPage />
      ) : tab === "children" ? (
        <MarketplaceChildrenPage />
      ) : tab === "experiences" ? (
        <MarketplaceExperiencesPage embedded />
      ) : tab === "invite" ? (
        <MarketplaceInvitePage />
      ) : (
        <section className="fm-unavailable"><h2>{TABS.find(([value]) => value === tab)?.[1]}</h2>
          <p>This marketplace section is coming soon.</p></section>
      )}
    </div>
  );
}
