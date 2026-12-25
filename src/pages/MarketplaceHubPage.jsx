
import { useSearchParams, useNavigate } from "react-router-dom";

import MarketplaceEntryPage from "./MarketplaceEntryPage";
import MarketplaceStaysPage from "./MarketplaceStaysPage";
import MarketplaceChildrenPage from "./MarketplaceChildrenPage";
import MarketplaceExperiencesPage from "./MarketplaceExperiencesPage";
import MarketplaceInvitePage from "./MarketplaceInvitePage";
import MarketplaceFleetCarePage from "./MarketplaceFleetCarePage";
import MarketplaceGiftsPage from "./MarketplaceGiftsPage";
import MarketplaceLibraryPage from "./MarketplaceLibraryPage";
import LibraryStoryPage from "./LibraryStoryPage";

// NEW: Creators Marketplace
import MarketplaceCreatorsPage from "./MarketplaceCreatorsPage";
import CreatorProfilePage from "./CreatorProfilePage";

import SharedTokensNotice from "../components/marketplace/SharedTokensNotice";
import "../styles/marketplaceFamilies.css";
import { getStoredAuthUser } from "../api/authApi";

const TABS = [
  ["care", "Care"],
  ["stays", "Aalaya"],
  ["children", "Children & Abode"],
  ["experiences", "Member Stories"],
  ["gifts", "Gifts"],
  ["creators", "Creators"],
  ["library", "Library"],
  ["invite", "Invite"],
  ["fleet-care", "Fleet Care"],
];

const OLD_TABS = {
  families: "stays",
  programmes: "stays",
};

export default function MarketplaceHubPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const requested =
    OLD_TABS[params.get("tab")] || params.get("tab");

  const tabs =
    getStoredAuthUser()?.role === "PRACTITIONER"
      ? TABS.map(([value, label]) => [
          value,
          value === "care" ? "My Practice" : label,
        ])
      : TABS;

  const tab = tabs.some(([value]) => value === requested)
    ? requested
    : "stays";

  const changeTab = (next) => {
    const updated = new URLSearchParams(params);

    updated.set("tab", next);

    [
      "experience",
      "id",
      "category",
      "q",
      "date",
      "guests",
      "max",
      "amenities",
      "basis",
      "included",
      "story",
      "libraryCategory",

      // Creators-related parameters
      "creator",
      "creatorCategory",
    ].forEach((key) => updated.delete(key));

    setParams(updated);
  };

  // Existing experience editor and published story.
  if (
    tab === "experiences" &&
    params.get("experience") &&
    params.get("experience") !== "list"
  ) {
    return <MarketplaceExperiencesPage />;
  }

  // Existing Library story reader.
  if (tab === "library" && params.has("story")) {
    return <LibraryStoryPage />;
  }

  // NEW: Full-width Creator Profile page.
  // Matches the individual creator profile Figma design.
  if (tab === "creators" && params.get("creator")) {
    return (
      <CreatorProfilePage
        creatorId={params.get("creator")}
        onBack={() => {
          const updated = new URLSearchParams(params);

          updated.set("tab", "creators");
          updated.delete("creator");

          setParams(updated);
        }}
        onSelectCreator={(creatorId) => {
          const updated = new URLSearchParams(params);

          updated.set("tab", "creators");
          updated.set("creator", String(creatorId));

          setParams(updated);
        }}
      />
    );
  }

  return (
    <div
      className={`fm-marketplace-shell${
        tab === "library"
          ? " an-library-marketplace-shell"
          : ""
      }${
        tab === "creators"
          ? " an-creators-marketplace-shell"
          : ""
      }`}
    >
      <SharedTokensNotice />

      <header className="fm-marketplace-header">
        <h1>
          {tab === "stays"
            ? "Aalaya by Anandüm"
            : "Marketplace"}
        </h1>

        <p>
          {tab === "stays"
            ? "Destinations for the Inner Voyage. Hotels, resorts, retreats and ashrams for seafarers and their families."
            : "Find places to stay, retreats and practitioners who support your wellbeing"}
        </p>

        {tab === "care" && (
          <button
            type="button"
            className="mk-care-list-practice"
            onClick={() =>
              navigate("/signup?role=PRACTITIONER")
            }
          >
            ▣ &nbsp;List Your Practice
          </button>
        )}

        {tab === "experiences" && (
          <button
            type="button"
            className="ae-host-button"
            onClick={() => {
              const next = new URLSearchParams(params);

              next.set("tab", "experiences");
              next.set("experience", "create");
              next.delete("id");

              setParams(next);
            }}
          >
            Host An Experience
          </button>
        )}
      </header>

      <nav
        className="fm-primary-tabs"
        aria-label="Marketplace sections"
      >
        {tabs.map(([value, label]) => (
          <button
            type="button"
            key={value}
            className={tab === value ? "active" : ""}
            onClick={() => changeTab(value)}
            aria-current={
              tab === value ? "page" : undefined
            }
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "care" ? (
        <MarketplaceEntryPage />
      ) : tab === "stays" ? (
        <MarketplaceStaysPage />
      ) : tab === "children" ? (
        <MarketplaceChildrenPage />
      ) : tab === "experiences" ? (
        <MarketplaceExperiencesPage embedded />
      ) : tab === "gifts" ? (
        <MarketplaceGiftsPage />
      ) : tab === "creators" ? (
        <MarketplaceCreatorsPage
          embedded
          onSelectCreator={(creatorId) => {
            const updated = new URLSearchParams(params);

            updated.set("tab", "creators");
            updated.set("creator", String(creatorId));

            setParams(updated);
          }}
        />
      ) : tab === "library" ? (
        <MarketplaceLibraryPage />
      ) : tab === "fleet-care" ? (
        <MarketplaceFleetCarePage />
      ) : (
        <MarketplaceInvitePage />
      )}
    </div>
  );
}
