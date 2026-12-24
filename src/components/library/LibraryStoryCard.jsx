import { Link } from "react-router-dom";

export default function LibraryStoryCard({ story, category = "all" }) {
  const query = new URLSearchParams({ tab: "library", story: story.id });
  if (category !== "all") query.set("libraryCategory", category);

  return (
    <Link className="an-library-card" to={`/marketplace?${query}`}>
      <div className="an-library-card__art">
        <img src={story.image} alt="" loading="lazy" decoding="async" />
      </div>
      <div className="an-library-card__details">
        <h3>{story.cardTitle}</h3>
        <p>{story.description}</p>
      </div>
      <span className="an-library-card__time">{story.minutes} min read</span>
    </Link>
  );
}
