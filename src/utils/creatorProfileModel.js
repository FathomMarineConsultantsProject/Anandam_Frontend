// Creator content fields are deliberately separate from role/auth fields.
export const CATEGORY_LABELS = ["Travel","Photography & Filmmaking","Sailing","Fitness & Wellness","Dance","Music","Other"];
export const EXPERIENCE_LABELS = ["Less than 1 year","1–3 years","3–5 years","5–10 years","10+ years"];
export const CONTENT_TYPES = ["VIDEO","ARTICLE","PODCAST","PROJECT","OTHER"];
export const SOCIALS = [
  { key:"instagramUrl", label:"Instagram" }, { key:"youtubeUrl", label:"YouTube" },
  { key:"facebookUrl", label:"Facebook" }, { key:"websiteUrl", label:"Website" },
];
export const STEP_FIELDS = {
  1:["fullName","phone","location","languages","about"],
  2:["creatorCategory","title","expertise","experience"],
  3:[...SOCIALS.map(s=>s.key),"extraLinks"],
};
export const LANGUAGES = ["English","Hindi","Marathi","Malayalam","Tamil","Telugu","Kannada","Bengali","Gujarati","Punjabi","Urdu","Spanish","French","German","Arabic","Mandarin","Tagalog","Indonesian","Portuguese","Russian","Japanese","Korean"];
export const EXPERTISE_SUGGESTIONS = ["Travel Photography","Wildlife Photography","Cinematic Filmmaking","Sailing","Fitness Coaching","Yoga","Dance","Music","Storytelling","Travel Writing","Nutrition","Wellness"];
const list = (v) => Array.isArray(v) ? v : [];
const str = v => typeof v === "string" ? v : "";
export function safeWebUrl(value) {
  const text = String(value ?? "").trim();
  if (!text) return "";
  // Do not interpret non-web protocols as a domain or allow credentials.
  if (/\s/.test(text) || text.startsWith("//")) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(text) ? text : "https://" + text);
    return ["http:","https:"].includes(u.protocol) && !u.username && !u.password &&
      u.hostname.includes(".") ? u.href : null;
  } catch { return null; }
}
export function safeImageUrl(value) {
  if (typeof value !== "string" || !/^https?:\/\//i.test(value)) return "";
  return safeWebUrl(value) || "";
}
export const itemImage = item => safeImageUrl(item?.imageUrl || item?.url || item?.photoUrl || item?.publicUrl || item?.image?.url);
export function optionRows(values, defaults) {
  return (Array.isArray(values) && values.length ? values : defaults).map(v =>
    typeof v === "string" ? {value:v,label:v} :
    {value:v.value ?? v.key ?? v.id ?? v.name ?? v.category ?? v.label,
     label:v.label ?? v.name ?? v.category ?? v.value ?? v.key ?? v.id}
  ).filter(v=>typeof v.value==="string" && typeof v.label==="string");
}
export function readCreatorState(reply) {
  if (!reply || !reply.record || typeof reply.record !== "object") throw new Error("Unexpected creator profile response. Please try again.");
  const r = reply.record;
  const links = r.links && !Array.isArray(r.links) ? r.links : {};
  const fields = {
    fullName:str(r.fullName || r.name), phone:str(r.phone ?? r.creatorPhone),
    email:str(r.email), location:str(r.location), languages:uniqueTags(r.languages), about:str(r.about),
    creatorCategory:str(r.creatorCategory ?? r.category), title:str(r.title ?? r.professionalTitle),
    expertise:uniqueTags(r.expertise), experience:str(r.experience ?? r.experienceRange),
    ...Object.fromEntries(SOCIALS.map(({key})=>[key,str(r[key] ?? links[key] ?? links[key.replace(/Url$/,"")])])),
    extraLinks:list(r.extraLinks).map(x=>({label:str(x?.label),url:str(x?.url)})),
    profileImageUrl:safeImageUrl(r.profileImageUrl || r.profilePhotoUrl || r.profilePictureUrl || r.profileImage?.url),
    featuredContent:list(r.featuredContent), gallery:list(r.gallery), achievements:list(r.achievements),
  };
  return { fields, options:reply.options || {}, missing:list(reply.missing), ready:reply.ready === true, record:r };
}
export function initialStep(state, profileMode = false) {
  if (profileMode || state.ready) return 4;
  return Object.keys(validateStep(1,state.fields)).length ? 1 :
    Object.keys(validateStep(2,state.fields)).length ? 2 : 3;
}
export function normalizePhone(value) {
  return String(value ?? "").trim().replace(/[\s()-]/g,"");
}
export function uniqueTags(values) {
  const seen = new Set();
  return list(values).map(v=>String(v).trim()).filter(v=>v && !seen.has(v.toLowerCase()) && seen.add(v.toLowerCase()));
}
export function validateStep(step, f) {
  const e = {};
  if(step===1) {
    if(!f.profileImageUrl) e.profileImageUrl="Upload a profile photo.";
    if(f.fullName.trim().length<2 || f.fullName.trim().length>100) e.fullName="Enter your full name (2–100 characters).";
    if(!/^\+?\d{7,15}$/.test(normalizePhone(f.phone))) e.phone="Enter a valid phone number (7–15 digits).";
    if(!f.location.trim() || f.location.trim().length>120) e.location="Enter your location (up to 120 characters).";
    if(!f.languages.length || f.languages.length>10) e.languages="Select at least one language, up to 10.";
    if(!f.about.trim() || f.about.trim().length>3000) e.about="Tell the community a little about yourself (up to 3000 characters).";
  }
  if(step===2) {
    if(!f.creatorCategory) e.creatorCategory="Select a creator category.";
    if(!f.title.trim() || f.title.trim().length>100) e.title="Enter your creator title (up to 100 characters).";
    if(!f.expertise.length || f.expertise.length>10) e.expertise="Add at least one area of expertise, up to 10.";
  }
  if(step===3) {
    for(const {key} of SOCIALS) if(f[key].trim() && !safeWebUrl(f[key])) e[key]="Enter a valid web address.";
    if(f.extraLinks.length>6) e.extraLinks="Add up to six extra links.";
    f.extraLinks.forEach((item,i)=>{
      if(!item.label.trim()) e[`extraLabel${i}`]="Enter a link label.";
      if(!item.url.trim() || !safeWebUrl(item.url)) e[`extraUrl${i}`]="Enter a valid web address.";
    });
  }
  return e;
}
export function normalizedField(key, value) {
  if (key==="phone") return normalizePhone(value);
  if (key==="languages" || key==="expertise") return uniqueTags(value);
  if (key==="extraLinks") return value.map(item=>({label:item.label.trim(),url:safeWebUrl(item.url)}));
  if (SOCIALS.some(s=>s.key===key)) return safeWebUrl(value);
  return typeof value==="string" ? value.trim() : value;
}
export function changedFields(step, current, saved) {
  return Object.fromEntries((STEP_FIELDS[step] || []).map(k=>[k,normalizedField(k,current[k])])
    .filter(([k,v])=> JSON.stringify(v)!==JSON.stringify(normalizedField(k,saved[k]))));
}
export const isPublished = record => record?.published === true || record?.isPublished === true ||
  String(record?.status || record?.publicationStatus || "").toUpperCase() === "PUBLISHED" ||
  Boolean(record?.publishedAt);
export function fieldStep(missing) {
  const names = missing.map(x=>String(typeof x==="object"?x.field||x.key||"":x).toLowerCase());
  if(names.some(x=>["fullname","name","phone","creatorphone","location","languages","about","profileimage","profileimageurl","profilepicture","profilephoto"].includes(x))) return 1;
  if(names.some(x=>["creatorcategory","category","title","professionaltitle","expertise"].includes(x))) return 2;
  return 4;
}
