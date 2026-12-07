import { useState } from "react";
import { Link } from "react-router-dom";
import { Building2, ChevronLeft, ChevronRight } from "lucide-react";

export default function StayCard({ to, state, onOpen, images, title, place, kind, detail, price }) {
  const [index, setIndex] = useState(0);
  const photo = images[index % (images.length || 1)];
  const step = (amount) => setIndex((current) => (current + amount + images.length) % images.length);

  return (
    <li className="stay-card">
      <div className="stay-card__media">
        <Link to={to} state={state} onClick={onOpen} tabIndex={-1} aria-hidden="true">
          {photo ? (
            <img src={photo} alt="" loading="lazy" />
          ) : (
            <span className="stay-card__no-photo"><Building2 size={30} />No photo yet</span>
          )}
        </Link>
        {images.length > 1 && (
          <>
            <button type="button" className="stay-card__arrow is-previous" onClick={() => step(-1)} aria-label={`Previous photo of ${title}`}>
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button type="button" className="stay-card__arrow is-next" onClick={() => step(1)} aria-label={`Next photo of ${title}`}>
              <ChevronRight size={16} aria-hidden="true" />
            </button>
            <span className="stay-card__count">{(index % images.length) + 1}/{images.length}</span>
          </>
        )}
      </div>
      <Link className="stay-card__body" to={to} state={state} onClick={onOpen}>
        <span className="stay-card__title">{title}</span>
        <span className="stay-card__line">{kind} · {place}</span>
        {detail && <span className="stay-card__line">{detail}</span>}
        <span className="stay-card__price">
          {price.prefix && `${price.prefix} `}<strong>{price.amount}</strong>{price.unit && ` per ${price.unit}`}
        </span>
      </Link>
    </li>
  );
}
