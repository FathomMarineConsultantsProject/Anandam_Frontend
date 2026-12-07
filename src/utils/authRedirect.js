const AUTH_PAGES = ["/login", "/signup", "/welcome", "/forgot-password"];
const BASE = "http://anandam.invalid";

export const HOME_PATH = "/dashboard";

export function safeNextPath(value) {
  if (typeof value !== "string" || !value.startsWith("/")) return null;
  if (value.startsWith("//") || value.includes("\\")) return null;
  if ([...value].some((char) => char < " ")) return null;

  const url = new URL(value, BASE);
  if (url.origin !== BASE || url.pathname === "/") return null;

  const onAuthPage = AUTH_PAGES.some(
    (page) => url.pathname === page || url.pathname.startsWith(`${page}/`)
  );

  return onAuthPage ? null : `${url.pathname}${url.search}${url.hash}`;
}

export function withNext(path, next) {
  const safe = safeNextPath(next);
  return safe ? `${path}?next=${encodeURIComponent(safe)}` : path;
}

export function loginPathFor(location) {
  return withNext(
    "/login",
    `${location.pathname}${location.search || ""}${location.hash || ""}`
  );
}
