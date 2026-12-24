import { useSearchParams } from "react-router-dom";
import LibraryStoryCard from "../components/library/LibraryStoryCard";
import { libraryCollections, libraryHero, libraryStories } from "../data/libraryStories";
import LibraryStoryPage from "./LibraryStoryPage";
import "../styles/marketplaceLibrary.css";

export default function MarketplaceLibraryPage() {
  const [params, setParams] = useSearchParams();
  const requestedCategory = params.get("libraryCategory");
  const category = libraryCollections.some(({ id }) => id === requestedCategory)
    ? requestedCategory
    : "all";

  function changeCategory(next) {
    const updated = new URLSearchParams(params);
    updated.set("tab", "library");
    updated.delete("story");
    if (next === "all") updated.delete("libraryCategory");
    else updated.set("libraryCategory", next);
    setParams(updated);
  }

  // Also supports a direct render of this component outside the hub.
  if (params.has("story")) return <LibraryStoryPage />;

  const sections = category === "all"
    ? libraryCollections
    : libraryCollections.filter(({ id }) => id === category);

  return (
    <div className="an-library">
      <section className="an-library-hero" aria-labelledby="an-library-title">
        <div className="an-library-hero__copy">
          <h2 id="an-library-title">Stories to read on watch, and share with home</h2>
          <p>
            Real hymns from the Vedas in Sanskrit and English, the old tales of
            Chanakya, the soldiers who won the Param Vir Chakra, and the leaders
            who shaped India. Each ends with what we learn and something to try together.
          </p>
        </div>
        <img className="an-library-hero__art" src={libraryHero}
          alt="A reader resting on a stack of books in a cosy room" decoding="async" />
      </section>

      <nav className="an-library-filters" aria-label="Library categories">
        {[{ id: "all", title: "All" }, ...libraryCollections].map(({ id, title }) => (
          <button key={id} type="button"
            className={category === id ? "is-selected" : undefined}
            aria-pressed={category === id} onClick={() => changeCategory(id)}>
            {title}
          </button>
        ))}
      </nav>

      <div className="an-library-collections">
        {sections.map((section) => (
          <section key={section.id} className="an-library-collection"
            aria-labelledby={`an-library-category-${section.id}`}>
            <header className="an-library-collection__heading">
              <h2 id={`an-library-category-${section.id}`}>{section.title}</h2>
              <p>{section.description}</p>
            </header>
            <div className="an-library-grid">
              {libraryStories.filter((story) => story.collection === section.id)
                .map((story) => <LibraryStoryCard key={story.id} story={story} category={category} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
