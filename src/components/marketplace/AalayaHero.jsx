import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

const modules = import.meta.glob(
  "../../assets/marketplace/main page illustrations/*.{png,jpg,jpeg,webp}",
  { eager: true, query: "?url", import: "default" },
);
const byName = Object.fromEntries(Object.entries(modules).map(([path, url]) => [path.split("/").pop().toLowerCase(), url]));
const SLIDES = [
  ["Property 1=Families.png", "A family at home"],
  ["Property 1=Experiences.png", "Experiences"],
  ["Property 1=care.png", "Care"],
  ["Property 1=progtams.png", "Programmes"],
  ["Property 1=Children & Abode.png", "Children and the Abode"],
].map(([file, label]) => ({ url: byName[file.toLowerCase()], label })).filter((slide) => slide.url);

export default function AalayaHero() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || SLIDES.length < 2) return undefined;
    const timer = window.setInterval(() => setIndex((value) => (value + 1) % SLIDES.length), 5500);
    return () => window.clearInterval(timer);
  }, [paused]);

  if (!SLIDES.length) return null;
  const step = (direction) => setIndex((value) => (value + direction + SLIDES.length) % SLIDES.length);

  return (
    <div className="fm-hero aalaya-hero" role="group" aria-roledescription="carousel" aria-label="Aalaya illustrations"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      {SLIDES.map((slide, position) => (
        <img key={slide.label} src={slide.url} alt={position === index ? slide.label : ""} aria-hidden={position === index ? undefined : "true"} className={position === index ? "active" : ""} />
      ))}
      {SLIDES.length > 1 && (
        <>
          <div className="fm-hero-dots">
            {SLIDES.map((slide, position) => (
              <button key={slide.label} type="button" className={position === index ? "active" : ""} aria-label={`Show ${slide.label}`} aria-current={position === index ? "true" : undefined} onClick={() => setIndex(position)} />
            ))}
          </div>
          <div className="fm-hero-controls">
            <button type="button" aria-label="Previous illustration" onClick={() => step(-1)}><ArrowLeft size={18} /></button>
            <button type="button" aria-label="Next illustration" onClick={() => step(1)}><ArrowRight size={18} /></button>
          </div>
        </>
      )}
    </div>
  );
}
