import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";

import { apiRequest, SESSION_ENDED_EVENT } from "../api/client";
import { getStoredAuthUser } from "../api/authApi";
import { clearAccountSessionState, getStoredToken, getStoredUser } from "../utils/storage";
import "../styles/auth-status.css";

const VERIFY_TIMEOUT_MS = 8000;
const SYNC_DELAY_MS = 150;
const AUTH_KEYS = ["token", "refreshToken", "anandam_auth_user", null];
const SIGNED_OUT_PAGES = ["/", "/login", "/signup"];

const AuthContext = createContext(null);

function currentAccountId() {
  if (!getStoredToken()) return null;
  return (getStoredAuthUser() || getStoredUser())?.id ?? "signed-in";
}

function isPublicPath(path) {
  return SIGNED_OUT_PAGES.includes(path) || path.startsWith("/blog/") || path.startsWith("/forgot-password") || path.startsWith("/resort/onboarding");
}

export function AuthProvider({ children }) {
  const [ready, setReady] = useState(() => !getStoredToken());
  const [, setRevision] = useState(0);
  const accountRef = useRef(currentAccountId());
  const { pathname } = useLocation();

  useEffect(() => {
    accountRef.current = currentAccountId();
  }, [pathname]);

  useEffect(() => {
    if (!getStoredToken()) return undefined;
    let active = true;
    const finish = () => {
      if (!active) return;
      accountRef.current = currentAccountId();
      setReady(true);
    };
    const timer = window.setTimeout(finish, VERIFY_TIMEOUT_MS);
    apiRequest("/profile", { method: "GET" })
      .catch(() => {})
      .finally(() => {
        window.clearTimeout(timer);
        finish();
      });
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    let timer = 0;

    function handleSessionEnded() {
      accountRef.current = null;
      setRevision((value) => value + 1);
    }

    function sync() {
      const previous = accountRef.current;
      const next = currentAccountId();
      if (previous === next) return;
      accountRef.current = next;
      clearAccountSessionState();
      const path = window.location.pathname;

      if (previous && next) {
        window.location.reload();
      } else if (previous) {
        if (isPublicPath(path)) setRevision((value) => value + 1);
        else window.location.replace("/login");
      } else if (path === "/login" || path === "/signup") {
        window.location.reload();
      } else {
        setRevision((value) => value + 1);
      }
    }

    function handleStorage(event) {
      if (!AUTH_KEYS.includes(event.key)) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(sync, SYNC_DELAY_MS);
    }

    window.addEventListener(SESSION_ENDED_EVENT, handleSessionEnded);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(SESSION_ENDED_EVENT, handleSessionEnded);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  if (!ready) {
    return (
      <div className="anandam-auth-status" role="status">
        <span className="anandam-auth-status__spinner" aria-hidden="true" />
        Opening Anandum…
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ authenticated: Boolean(getStoredToken()) }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
