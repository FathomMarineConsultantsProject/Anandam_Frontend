
import { Fragment, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CalendarCheck, ShieldCheck, Users } from "lucide-react";
import { useSiteAccess } from "../../context/SiteAccessContext";
import { getStoredAuthUser } from "../../api/authApi";
import { getStoredUser } from "../../utils/storage";

import homeIcon from "../../assets/navbar/home.png";
import calendarIcon from "../../assets/navbar/calendar.png";
import moodIcon from "../../assets/navbar/mood.png";
import workIcon from "../../assets/navbar/work.png";
import fitnessIcon from "../../assets/navbar/fitness.png";
import blogIcon from "../../assets/navbar/write-blog-icon-1px 1.png";
import emergencyIcon from "../../assets/navbar/emergency.png";
import marketplaceIcon from "../../assets/navbar/hugeicons_store-02.png";
import myPropertyIcon from "../../assets/navbar/hugeicons_real-estate-01.png";

// NEW: Company Admin icon
import companyAdminIcon from "../../assets/superadmin dashbaord/Anandum_Super_Admin_Icon 1.png";

// Preserve the original items, sizing and paid/free navigation behavior.
const NAV_ITEMS = [
  {
    id: "home", label: "Home", icon: homeIcon, path: "/dashboard",
    iconSize: 20, iconScale: 1, freeAccess: true,
    matchPaths: ["/dashboard", "/app/breathing", "/app/brain-games", "/app/sleep-stories", "/app/daily-wisdom", "/app/wellbeing"],
  },
  {
    id: "day", label: "Day", icon: calendarIcon, path: "/app/perfect-day",
    iconSize: 20, iconScale: 1, freeAccess: false,
    matchPaths: ["/app/perfect-day"],
  },
  {
    id: "mood", label: "Mood", icon: moodIcon, path: "/mood",
    iconSize: 24, iconScale: 1, freeAccess: false,
    matchPaths: ["/mood", "/mood-quick"],
  },
  {
    id: "work-rest", label: "Work/rest", icon: workIcon, path: "/app/work-rest",
    iconSize: 24, iconScale: 1, freeAccess: false,
    matchPaths: ["/app/work-rest"],
  },
  {
    id: "fitness", label: "Fitness", icon: fitnessIcon, path: "/app/fitness",
    iconSize: 24, iconScale: 1.58, freeAccess: false,
    matchPaths: ["/app/fitness"],
  },
  {
    id: "blogs", label: "Blogs", icon: blogIcon, path: "/app/blogs",
    iconSize: 24, iconScale: 0.92, freeAccess: true,
    matchPaths: ["/app/blogs"],
  },
  {
    id: "marketplace", label: "Marketplace", icon: marketplaceIcon, path: "/marketplace",
    iconSize: 25, iconScale: 0.92, freeAccess: false,
    matchPaths: ["/marketplace"],
  },
  {
    id: "family", label: "Family", Icon: Users, path: "/family",
    freeAccess: true,
    matchPaths: ["/family"],
  },
  {
    id: "bookings", label: "Bookings", Icon: CalendarCheck, path: "/app/inquiries",
    freeAccess: true,
    matchPaths: ["/app/inquiries", "/app/earnings", "/marketplace/practitioner/availability"],
  },
  {
    id: "my-property", label: "My Property", icon: myPropertyIcon,
    path: "/app/my-property", iconSize: 24, iconScale: 1,
    freeAccess: true, roles: ["RESORT_OWNER", "SUPER_ADMIN"],
    matchPaths: ["/app/my-property"],
  },
  {
    id: "admin",
    label: "Admin",
    Icon: ShieldCheck,
    path: "/admin/platform",
    freeAccess: true,
    roles: ["SUPER_ADMIN"],
    matchPaths: ["/admin"],
  },

  // NEW: Company Admin navigation
  {
    id: "company-admin",
    label: "Admin",
    icon: companyAdminIcon,
    path: "/admin/company",
    iconSize: 24,
    iconScale: 1,
    freeAccess: true,
    roles: ["COMPANY_ADMIN"],
    matchPaths: ["/admin/company"],
  },

  {
    id: "emergency", label: "Emergency", icon: emergencyIcon, path: "/app/emergency",
    iconSize: 24, iconScale: 1, freeAccess: false,
    matchPaths: ["/app/emergency"],
  },
];

function getRole() {
  const user = getStoredAuthUser() || getStoredUser();
  return user?.role || null;
}

const matches = (item, pathname) => item.matchPaths.reduce(
  (best, path) => (pathname === path || pathname.startsWith(`${path}/`) ? Math.max(best, path.length) : best),
  0
);

function activeId(items, pathname) {
  const best = items.reduce((found, item) => (matches(item, pathname) > matches(found, pathname) ? item : found), items[0]);
  return matches(best, pathname) ? best.id : null;
}

function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { active, loading, requestAccess } = useSiteAccess();
  const [role, setRole] = useState(getRole);

  useEffect(() => {
    const syncRole = () => setRole(getRole());

    syncRole();

    window.addEventListener("focus", syncRole);
    window.addEventListener("storage", syncRole);
    window.addEventListener("anandam:profile-updated", syncRole);

    return () => {
      window.removeEventListener("focus", syncRole);
      window.removeEventListener("storage", syncRole);
      window.removeEventListener("anandam:profile-updated", syncRole);
    };
  }, []);

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(role));
  const current = activeId(visibleItems, location.pathname);
  const navRef = useRef(null);

  useEffect(() => {
    navRef.current?.querySelector(".is-active")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [current]);

  function handleNavigation(item) {
    if (!item.path) return;
    if (item.freeAccess) {
      if (location.pathname !== item.path) navigate(item.path);
      return;
    }
    if (loading) return;
    if (!active) {
      requestAccess(item.path);
      return;
    }
    if (location.pathname !== item.path) navigate(item.path);
  }

  return (
    <nav
      ref={navRef}
      className="anandam-side-nav"
      aria-label="Primary application navigation"
    >
      <div className="anandam-side-nav__items">
        {visibleItems.map((item, index) => {
          const activeItem = item.id === current;
          return (
            <Fragment key={item.id}>
              <div className="anandam-side-nav__entry">
                <button
                  type="button"
                  className={`anandam-side-nav__item${activeItem ? " is-active" : ""}`}
                  onClick={() => handleNavigation(item)}
                  aria-current={activeItem ? "page" : undefined}
                  title={item.label}
                >
                  <span className="anandam-side-nav__icon-wrap">
                    {item.Icon ? (
                      <item.Icon size={21} strokeWidth={1.6} aria-hidden="true" />
                    ) : (
                      <img
                        src={item.icon}
                        alt=""
                        aria-hidden="true"
                        className="anandam-side-nav__icon"
                        style={{
                          "--nav-icon-size": `${item.iconSize}px`,
                          "--nav-icon-scale": item.iconScale,
                        }}
                      />
                    )}
                  </span>
                  <span className="anandam-side-nav__label">{item.label}</span>
                </button>
              </div>
              {index < visibleItems.length - 1 && (
                <span className="anandam-side-nav__divider" aria-hidden="true" />
              )}
            </Fragment>
          );
        })}
      </div>
    </nav>
  );
}

export default BottomNav;
