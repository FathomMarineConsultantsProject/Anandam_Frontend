export const CATEGORIES = [
  { key: "all", label: "All of Aalaya", title: "The Aalaya collection", tagline: "The Art of Being Well.", blurb: "Hotels, resorts, retreats, ashrams and experiences chosen for seafarers and their families." },
  { key: "luxe", label: "Luxe", title: "Aalaya Luxe", tagline: "The Luxury of Being Well.", blurb: "Luxury hotels, five-star properties and boutique stays.", kind: "stay", types: ["HOTEL"] },
  { key: "resorts", label: "Resorts", title: "Aalaya Resorts", tagline: "Where Every Journey Restores You.", blurb: "Beach resorts, island escapes and family holiday destinations.", kind: "stay", types: ["RESORT"] },
  { key: "retreats", label: "Retreats", title: "Aalaya Retreats", tagline: "Destinations for the Inner Voyage.", blurb: "Wellness retreats, mindfulness programmes, yoga and personal transformation.", kind: "event", types: ["MULTI_DAY_RETREAT"] },
  { key: "spiritual", label: "Spiritual", title: "Aalaya Spiritual", tagline: "Find your abode of peace.", blurb: "Ashrams, spiritual centres and meditation journeys.", kind: "stay", types: ["ASHRAM"] },
  { key: "healing", label: "Healing", title: "Aalaya Healing", tagline: "The Art of Being Well.", blurb: "Ayurveda, holistic therapies, spas and rejuvenation centres.", kind: "stay", types: ["WELLNESS_CENTRE", "AYURVEDA_CENTRE", "SPA", "FITNESS_CENTRE"] },
  { key: "nature", label: "Nature", title: "Aalaya Nature", tagline: "Where the world slows down.", blurb: "Eco-resorts, forest retreats, mountain lodges and nature stays.", kind: "stay", types: ["NATURE_RESORT"] },
  { key: "residences", label: "Residences", title: "Aalaya Residences", tagline: "Private stays, beautifully held.", blurb: "Private villas, serviced residences, heritage homes and exclusive stays.", kind: "stay", types: ["HOME"] },
  { key: "experiences", label: "Experiences", title: "Aalaya Experiences", tagline: "Meaningful journeys.", blurb: "Day programmes, adventure, cultural experiences and curated journeys.", kind: "event", types: ["DAY_PROGRAMME", "EVENT"] },
  { key: "stillness", label: "Stillness", title: "Aalaya Stillness", tagline: "Discover the calm within.", blurb: "Silent retreats, digital detox, meditation and yoga centres.", kind: "stay", types: ["MEDITATION_CENTRE", "YOGA_CENTRE"] },
  { key: "together", label: "Together", title: "Aalaya Together", tagline: "Time that belongs to you both.", blurb: "Family holidays, couples' retreats and relationship enrichment. Stays open to groups and families.", kind: "stay", types: [] },
];

const CATEGORY_ALIASES = { homes: "residences", hotels: "luxe", wellness: "healing" };

export const AMENITY_FILTERS = [
  ["WIFI", "Wi-Fi"], ["PARKING", "Parking"], ["AIR_CONDITIONING", "Air conditioning"],
  ["RESTAURANT", "Restaurant"], ["SWIMMING_POOL", "Swimming pool"], ["YOGA_STUDIO", "Yoga studio"],
  ["MEDITATION_SPACE", "Meditation space"], ["BEACHFRONT", "Beachfront"], ["MOUNTAIN_SETTING", "Mountains"],
  ["FOREST_SETTING", "Forest"], ["RIVERSIDE", "Riverside"], ["STEP_FREE_ENTRANCE", "Step-free entrance"],
];

export const PRICE_BASIS = [["PER_PERSON", "Per person"], ["PER_PACKAGE", "Per package"], ["FREE", "Free"]];

const TYPE_LABELS = {
  HOME: "Home", HOTEL: "Hotel", ASHRAM: "Ashram", RESORT: "Resort", NATURE_RESORT: "Nature resort",
  WELLNESS_CENTRE: "Wellness centre", YOGA_CENTRE: "Yoga centre", AYURVEDA_CENTRE: "Ayurveda centre",
  MEDITATION_CENTRE: "Meditation centre", SPA: "Spa", FITNESS_CENTRE: "Fitness centre", OTHER: "Stay",
  MULTI_DAY_RETREAT: "Multi-day retreat", DAY_PROGRAMME: "Day programme", EVENT: "Event",
};

export const typeLabel = (type) => TYPE_LABELS[type] || "Stay";

export function categoryFor(key) {
  const resolved = CATEGORY_ALIASES[key] || key;
  return CATEGORIES.find((item) => item.key === resolved) || CATEGORIES[0];
}

export function readFilters(params) {
  const legacy = params.get("tab") === "programmes" ? "retreats" : "all";
  const guests = Math.floor(Number(params.get("guests")));
  const max = Math.floor(Number(params.get("max")));
  const date = params.get("date") || "";
  const basis = params.get("basis") || "";
  return {
    category: categoryFor(params.get("category") || legacy).key,
    q: (params.get("q") || "").trim().slice(0, 100),
    date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "",
    guests: guests > 0 && guests <= 50 ? guests : 0,
    max: max > 0 ? max : 0,
    amenities: (params.get("amenities") || "").split(",").filter((key) => AMENITY_FILTERS.some(([value]) => value === key)),
    basis: PRICE_BASIS.some(([value]) => value === basis) ? basis : "",
    included: params.get("included") === "1",
  };
}

export function stayQuery(filters, page = 1, limit = 12) {
  const category = categoryFor(filters.category);
  return {
    page,
    limit,
    search: filters.q,
    types: category.kind === "stay" ? category.types.join(",") : "",
    guests: filters.guests || "",
    maxPrice: filters.max || "",
    amenities: filters.amenities.join(","),
  };
}

export function eventQuery(filters, page = 1, limit = 12) {
  const category = categoryFor(filters.category);
  return {
    page,
    limit,
    search: filters.q,
    types: category.kind === "event" ? category.types.join(",") : "",
    date: filters.date,
    guests: filters.guests || "",
    maxPrice: filters.max || "",
    basis: filters.basis,
    accommodation: filters.included ? "true" : "",
  };
}

export function money(value, currency = "INR") {
  const amount = Number(value);
  if (value === null || value === undefined || value === "" || !Number.isFinite(amount)) return null;
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR", maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-IN")}`;
  }
}

export function nightlyPrice(rooms = [], guests = 0) {
  const priced = rooms
    .filter((room) => Number(room.basePrice) > 0 && (!guests || room.maxAdults == null || room.maxAdults >= guests))
    .sort((a, b) => Number(a.basePrice) - Number(b.basePrice))[0];
  return priced ? { prefix: "From", amount: money(priced.basePrice, priced.currency), unit: "night" } : { amount: "Price on request" };
}

export function eventPrice(event) {
  if (event.pricingType === "FREE") return { amount: "Free" };
  const amount = money(event.price, event.currency);
  if (!amount) return { amount: "Price on request" };
  const unit = event.pricingType === "PER_PERSON" ? "person" : event.pricingType === "PER_PACKAGE" ? "package" : "";
  return { amount, unit };
}

export function sessionDates(occurrence) {
  if (!occurrence?.startAt) return "Dates to be announced";
  const options = { day: "numeric", month: "short", year: "numeric", timeZone: occurrence.timeZone || "Asia/Kolkata" };
  const format = new Intl.DateTimeFormat("en-GB", options);
  const start = format.format(new Date(occurrence.startAt));
  const end = occurrence.endAt ? format.format(new Date(occurrence.endAt)) : start;
  return start === end ? start : `${start} to ${end}`;
}

export function placeLine(...parts) {
  return parts.filter(Boolean).join(", ") || "Location to be confirmed";
}

export function enquiryMailto({ email, listing, details }) {
  const body = [
    `Hello, I found ${listing} on Anandum and would like to check availability.`,
    "",
    ...details.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`),
    "",
    "Please confirm availability, the total price and your cancellation terms.",
  ].join("\n");
  return `mailto:${encodeURIComponent(email).replace("%40", "@")}?subject=${encodeURIComponent(`Availability request: ${listing}`)}&body=${encodeURIComponent(body)}`;
}
