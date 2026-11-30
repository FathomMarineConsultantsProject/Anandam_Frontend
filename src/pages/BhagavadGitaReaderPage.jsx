import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { GITA_READER_CHAPTERS, getGitaStory } from "../data/bhagavadGitaStories";
import storyImage from "../assets/bagwatgita/story image.png";
import universeImage from "../assets/bagwatgita/universe in one img picture.png";
import chakraImage from "../assets/bagwatgita/background chakra image.png";
import lotusLeft from "../assets/bagwatgita/lotus image1.png";
import lotusRight from "../assets/bagwatgita/lotus img 2.png";
import "../styles/bhagavad-gita.css";

// The children's stories use the artwork already present in src/assets/bagwatgita.
// Chapter 11 depicts Krishna's universal form; the other stories use the
// Krishna-and-Arjuna illustration, matching the supplied Figma reference.
function illustrationForChapter(number) {
  return number === 11 ? universeImage : storyImage;
}

export default function BhagavadGitaReaderPage() {
  const [params, setParams] = useSearchParams();
  const pageRef = useRef(null);
  const menuRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const chapterNumber = Number(params.get("gita"));
  const chapter = useMemo(() => getGitaStory(chapterNumber), [chapterNumber]);

  useEffect(() => {
    setMenuOpen(false);
    pageRef.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [chapterNumber]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onPointer = (event) => {
      if (!menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const onKey = (event) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const goTo = (number) => {
    if (!Number.isInteger(number) || number < 1 || number > 18) return;
    const updated = new URLSearchParams(params);
    updated.set("tab", "children");
    updated.set("gita", String(number));
    setParams(updated);
  };

  const exit = () => {
    const updated = new URLSearchParams(params);
    updated.set("tab", "children");
    updated.delete("gita");
    setParams(updated);
  };

  return (
    <main className="bgita-reader-page" ref={pageRef} aria-label="Bhagavad Gita stories for children">
      <article className="bgita-figma-reader-card">
        <div className="bgita-reader-toolbar">
          <button className="bgita-exit" type="button" onClick={exit}>
            <ArrowLeft size={17} strokeWidth={1.6} /> Exit story
          </button>
          <span className="bgita-reader-chapter-label">{chapter ? `Chapter ${chapter.number}` : "Stories"}</span>
          <div className="bgita-menu-wrap" ref={menuRef}>
            <button className="bgita-chapters-trigger" type="button" aria-expanded={menuOpen}
              aria-haspopup="true" onClick={() => setMenuOpen((open) => !open)}>
              Chapters <ChevronDown size={17} className={menuOpen ? "bgita-menu-up" : ""} />
            </button>
            {menuOpen && (
              <div className="bgita-chapters-menu" role="group" aria-label="Choose a chapter">
                {GITA_READER_CHAPTERS.map((story) => (
                  <button key={story.number} type="button"
                    className={story.number === chapterNumber ? "is-active" : ""}
                    aria-current={story.number === chapterNumber ? "page" : undefined}
                    onClick={() => goTo(story.number)}>
                    <span>Chapter {story.number}</span>
                    <strong>{story.title}</strong>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {chapter ? (
          <>
            <h1 className="bgita-figma-reader-title">{chapter.title}</h1>

            <div className="bgita-figma-story-stage">
              <img className="bgita-figma-mandala" src={chakraImage} alt="" aria-hidden="true" />
              <img className="bgita-figma-story-art"
                src={illustrationForChapter(chapter.number)}
                alt={chapter.number === 11
                  ? "Krishna's universal form illustration"
                  : "Krishna speaking with Arjuna on the chariot"} />

              <div className="bgita-figma-story-copy">
                {chapter.storyParagraphs.map((paragraph, index) => (
                  <p key={`${chapter.number}-${index}`}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="bgita-figma-navigation">
              {chapter.number > 1 && (
                <button className="bgita-figma-previous" type="button"
                  onClick={() => goTo(chapter.number - 1)}>
                  Previous chapter
                </button>
              )}
              {chapter.number < 18 ? (
                <button className="bgita-figma-next" type="button"
                  onClick={() => goTo(chapter.number + 1)}>
                  Next chapter
                </button>
              ) : (
                <button className="bgita-figma-next" type="button" onClick={exit}>
                  Back to chapters
                </button>
              )}
            </div>
          </>
        ) : (
          <div className="bgita-figma-error">
            <h1>Chapter not found</h1>
            <p>Please choose a story from chapters 1–18.</p>
            <button type="button" className="bgita-figma-next" onClick={exit}>Back to chapters</button>
          </div>
        )}

        <img className="bgita-reader-flowers bgita-reader-flowers--left" src={lotusLeft}
          alt="" aria-hidden="true" />
        <img className="bgita-reader-flowers bgita-reader-flowers--right" src={lotusRight}
          alt="" aria-hidden="true" />
      </article>
    </main>
  );
}
