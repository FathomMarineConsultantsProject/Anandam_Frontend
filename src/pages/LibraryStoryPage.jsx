import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import LibraryStoryCard from "../components/library/LibraryStoryCard";
import { getLibraryStory, libraryCollections } from "../data/libraryStories";
import "../styles/marketplaceLibrary.css";

export default function LibraryStoryPage() {
  const [params] = useSearchParams();
  const story = getLibraryStory(params.get("story"));
  const requestedCategory = params.get("libraryCategory");
  const category = libraryCollections.some(({ id }) => id === requestedCategory)
    ? requestedCategory : "all";
  const exitQuery = new URLSearchParams({ tab: "library" });
  if (category !== "all") exitQuery.set("libraryCategory", category);
  const exitPath = `/marketplace?${exitQuery}`;
  const titleRef = useRef(null);
  const topRef = useRef(null);

  // Reset reading position on each story, including related-story navigation
  // and browser back/forward. Scrolls either the document or AppLayout's
  // scrolling ancestor; does not add a second layout/header/sidebar.
  const storyId = story?.id;
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    titleRef.current?.focus({ preventScroll: true });
  }, [storyId]);

  const related = (story?.related || []).map(getLibraryStory).filter(Boolean);

  return (
    <div ref={topRef} className="an-library-reader">
      <header className="an-library-reader__header">
        <Link className="an-library-reader__exit" to={exitPath}>
          <ArrowLeft size={16} aria-hidden="true" /> Exit story
        </Link>
        <h1 ref={titleRef} tabIndex={-1}>{story?.title || "Story not found"}</h1>
        {story && <p>{story.minutes} min read</p>}
      </header>

      {story ? (
        <article className="an-library-reader__panel">
          <div className="an-library-reader__illustration">
            <img src={story.image} alt={story.illustrationAlt} decoding="async" />
          </div>

          <div className="an-library-reader__prose">
            {story.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            {story.source && <p className="an-library-reader__source">{story.source}</p>}
          </div>

          <section className="an-library-reader__related" aria-labelledby="an-library-related-title">
            <h2 id="an-library-related-title">Read more stories</h2>
            <div className="an-library-related-grid">
              {related.map((item) => <LibraryStoryCard key={item.id} story={item} category={category} />)}
            </div>
          </section>
        </article>
      ) : (
        <div className="an-library-reader__panel">
          <p>This story is not available. Return to the Library to choose another story.</p>
        </div>
      )}
    </div>
  );
}
