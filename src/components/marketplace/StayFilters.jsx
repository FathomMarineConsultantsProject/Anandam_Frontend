import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import { AMENITY_FILTERS, PRICE_BASIS } from "../../utils/stays";

export default function StayFilters({ filters, showStays, showEvents, onApply, onClose }) {
  const dialogRef = useRef(null);
  const [draft, setDraft] = useState({
    max: filters.max || "",
    amenities: filters.amenities,
    basis: filters.basis,
    included: filters.included,
  });

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog.open) dialog.showModal();
  }, []);

  const toggle = (key) => setDraft((current) => ({
    ...current,
    amenities: current.amenities.includes(key) ? current.amenities.filter((item) => item !== key) : [...current.amenities, key],
  }));

  return (
    <dialog ref={dialogRef} className="stay-filters" aria-labelledby="stay-filters-title" onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <form onSubmit={(event) => { event.preventDefault(); onApply(draft); }}>
        <header>
          <h2 id="stay-filters-title">Filters</h2>
          <button type="button" className="stay-icon-button" onClick={onClose} aria-label="Close filters"><X size={18} aria-hidden="true" /></button>
        </header>
        <div className="stay-filters__body">
          <label className="stay-field">
            <span>Highest listed price (₹)</span>
            <input type="number" min="1" step="1" inputMode="numeric" placeholder="Any price" value={draft.max} onChange={(event) => setDraft({ ...draft, max: event.target.value })} />
            <small>{showStays && showEvents ? "Per night for stays; per person or package for retreats and experiences." : showStays ? "Per night." : "Per person or per package, as the host lists it."}</small>
          </label>

          {showStays && (
            <fieldset>
              <legend>Stay features</legend>
              <div className="stay-checks">
                {AMENITY_FILTERS.map(([key, label]) => (
                  <label key={key}><input type="checkbox" checked={draft.amenities.includes(key)} onChange={() => toggle(key)} />{label}</label>
                ))}
              </div>
            </fieldset>
          )}

          {showEvents && (
            <fieldset>
              <legend>Retreats and experiences</legend>
              <label className="stay-field">
                <span>Pricing basis</span>
                <select value={draft.basis} onChange={(event) => setDraft({ ...draft, basis: event.target.value })}>
                  <option value="">Any</option>
                  {PRICE_BASIS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <div className="stay-checks">
                <label><input type="checkbox" checked={draft.included} onChange={(event) => setDraft({ ...draft, included: event.target.checked })} />Accommodation included</label>
              </div>
            </fieldset>
          )}
        </div>
        <footer>
          <button type="button" className="stay-text-button" onClick={() => setDraft({ max: "", amenities: [], basis: "", included: false })}>Clear all</button>
          <button type="submit" className="stay-button">Show results</button>
        </footer>
      </form>
    </dialog>
  );
}
