import { useNavigate } from "react-router-dom";
import { GITA_READER_CHAPTERS } from "../../data/bhagavadGitaStories";
import gitaMainImage from "../../assets/bagwatgita/bagwagita main img1.png";
import leavesLeft from "../../assets/bagwatgita/bg leave 1.png";
import leavesRight from "../../assets/bagwatgita/bg leave 2.png";
import lotusLogo from "../../assets/bagwatgita/Vector.png";
import "../../styles/bhagavad-gita.css";

// Static Bhagavad Gita section; all chapters are bundled on the frontend.
// URLs stay inside the existing Marketplace > Children & Abode tab.
export default function BhagavadGitaSection() {
  const navigate = useNavigate();
  const openChapter = (chapterNumber) => {
    navigate(`/marketplace?tab=children&gita=${chapterNumber}`);
    window.scrollTo({ top: 0, behavior: "auto" });
  };

  return (
    <section className="bgita-section" id="bhagavad-gita" aria-labelledby="bgita-chapter-section-title">
      <div className="bgita-quote-panel">
        <img className="bgita-leaves bgita-leaves--left" src={leavesLeft} alt="" aria-hidden="true" />
        <img className="bgita-leaves bgita-leaves--right" src={leavesRight} alt="" aria-hidden="true" />
        <div className="bgita-quote-content">
          <div className="bgita-lotus-row" aria-hidden="true"><span /><img src={lotusLogo} alt="" /><span /></div>
          <h2>A Quiet Home for the Bhagavad Gita, at Sea and at Home</h2>
          <p className="bgita-quote-description">Daily verses, study circles, satsang and festivals in the Hindu tradition, timed to ship's hours and shared with the family ashore.</p>
          <blockquote className="bgita-sanskrit-verse" lang="hi">
            <span className="bgita-quote-mark" aria-hidden="true">“</span>
            <span>कर्मण्येवाधिकारस्ते मा फलेषु कदाचन<br />मा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि</span>
            <span className="bgita-quote-mark" aria-hidden="true">”</span>
          </blockquote>
          <p className="bgita-translation">You have a right to perform your duties, but not to the fruits of your actions.</p>
          <p className="bgita-at-sea-note"><strong>For life on board:</strong> stand your watch with full attention. The weather, the port delays and the crew change date were never yours to hold.</p>
        </div>
      </div>

      <h2 id="bgita-chapter-section-title" className="bgita-path-title">The Gita Path: 18 Chapters, One Voyage</h2>
      <div className="bgita-story-panel">
        <img className="bgita-main-illustration" src={gitaMainImage} alt="Illustration of Krishna guiding Arjuna on a chariot" loading="lazy" />
        <h3>Bal Gita: stories for children</h3>
        <p className="bgita-story-description">Ten-minute illustrated stories of Krishna and Arjuna. Each story explores one simple idea, such as courage, honesty, doing your best, or letting go.</p>
        <button className="bgita-start-button" type="button" onClick={() => openChapter(1)}>Start reading</button>
        <div className="bgita-chapter-grid" aria-label="Choose one of the eighteen Bhagavad Gita stories">
          {GITA_READER_CHAPTERS.map((chapter) => (
            <button key={chapter.number} className="bgita-chapter-tile" type="button"
              onClick={() => openChapter(chapter.number)}
              aria-label={`Open chapter ${chapter.number}: ${chapter.title}`}>
              <span className="bgita-chapter-number">Chapter {chapter.number}</span>
              <span className="bgita-chapter-label">{chapter.title}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
