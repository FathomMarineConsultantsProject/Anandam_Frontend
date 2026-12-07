import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useLocation,
  useNavigate,
} from "react-router-dom";

import {
  activateMySiteAccess,
  getMySiteAccess,
} from "../api/siteAccessApi";

import {
  getStoredToken,
  getStoredUser,
} from "../utils/storage";


const SiteAccessContext =
  createContext(null);


/* =====================================================
   PROVIDER
   ===================================================== */

export function SiteAccessProvider({
  children,
}) {
  const navigate =
    useNavigate();

  const location =
    useLocation();


  const [
    access,
    setAccess,
  ] = useState(null);

  const [
    loadedFor,
    setLoadedFor,
  ] = useState(null);

  const [
    loadFailed,
    setLoadFailed,
  ] = useState(false);

  const account =
    getStoredToken()
      ? getStoredUser()?.id || "signed-in"
      : null;

  const loading =
    account !== null &&
    loadedFor !== account;

  const [
    activating,
    setActivating,
  ] = useState(false);

  const [
    modalOpen,
    setModalOpen,
  ] = useState(false);

  const [
    pendingPath,
    setPendingPath,
  ] = useState(null);

  const [
    error,
    setError,
  ] = useState("");


  /* ===================================================
     LOAD ACCESS STATUS
     =================================================== */

  const refreshAccess =
    useCallback(
      async () => {
        const token =
          getStoredToken();


        if (!token) {
          setAccess(null);
          setLoadedFor(null);

          return null;
        }

        const owner =
          getStoredUser()?.id || "signed-in";


        try {
          setError("");


          const result =
            await getMySiteAccess();


          setAccess(
            result || null
          );
          setLoadFailed(false);


          return result;

        } catch (loadError) {
          console.error(
            "Unable to load site access:",
            loadError
          );


          setLoadFailed(true);


          return null;

        } finally {
          setLoadedFor(owner);
        }
      },
      []
    );


  /* ===================================================
     LOAD WHEN LOGGED-IN ROUTE CHANGES
     =================================================== */

  useEffect(() => {
    refreshAccess();
  }, [
    location.pathname,
    refreshAccess,
  ]);


  /* ===================================================
     REFRESH WHEN TOKEN BALANCE CHANGES
     =================================================== */

  useEffect(() => {
    function handleTokenUpdate() {
      refreshAccess();
    }


    window.addEventListener(
      "anandam:tokens-updated",
      handleTokenUpdate
    );


    return () => {
      window.removeEventListener(
        "anandam:tokens-updated",
        handleTokenUpdate
      );
    };
  }, [
    refreshAccess,
  ]);


  /* ===================================================
     OPEN ACCESS MODAL
     =================================================== */

  const requestAccess =
    useCallback(
      (
        destination = null
      ) => {
        setPendingPath(
          destination
        );

        setError("");

        setModalOpen(
          true
        );
      },
      []
    );


  /* ===================================================
     CLOSE ACCESS MODAL
     =================================================== */

  const closeAccessModal =
    useCallback(
      () => {
        if (activating) {
          return;
        }


        setModalOpen(
          false
        );

        setPendingPath(
          null
        );

        setError("");
      },
      [
        activating,
      ]
    );


  /* ===================================================
     ACTIVATE / EXTEND ACCESS

     30       -> 30 days
     15       -> 15 days
     2        -> 2 days
     1        -> 1 day
     0.5      -> 12 hours
     0.25     -> 6 hours
     0.083333 -> about 2 hours
     =================================================== */

  const activateAccess =
    useCallback(
      async (
        tokenAmount = null
      ) => {
        try {
          setActivating(
            true
          );

          setError("");


          const updated =
            await activateMySiteAccess(
              tokenAmount
            );


          setAccess(
            updated
          );


          /*
            Refresh token balance shown
            elsewhere in Anandam.
          */

          window.dispatchEvent(
            new Event(
              "anandam:tokens-updated"
            )
          );


          const destination =
            pendingPath;


          setModalOpen(
            false
          );

          setPendingPath(
            null
          );


          if (destination) {
            navigate(
              destination
            );
          }


          return updated;

        } catch (activateError) {
          console.error(
            "Site access activation failed:",
            activateError
          );


          setError(
            activateError?.data?.message ||
            activateError?.response?.data?.message ||
            activateError?.message ||
            "Unable to activate Anandum access."
          );


          throw activateError;

        } finally {
          setActivating(
            false
          );
        }
      },
      [
        navigate,
        pendingPath,
      ]
    );


  /* ===================================================
     ACCESS STATE
     =================================================== */

  const active =
    Boolean(
      access?.active === true ||
      access?.hasAccess === true ||
      access?.accessType ===
        "ROLE_BYPASS"
    );


  const value =
    useMemo(
      () => ({
        access,

        active,

        loading,

        unavailable:
          loadFailed && !access,

        activating,

        modalOpen,

        pendingPath,

        error,

        setError,

        refreshAccess,

        requestAccess,

        closeAccessModal,

        activateAccess,
      }),
      [
        access,
        active,
        loading,
        loadFailed,
        activating,
        modalOpen,
        pendingPath,
        error,
        refreshAccess,
        requestAccess,
        closeAccessModal,
        activateAccess,
      ]
    );


  return (
    <SiteAccessContext.Provider
      value={value}
    >
      {children}
    </SiteAccessContext.Provider>
  );
}


/* =====================================================
   HOOK
   ===================================================== */

export function useSiteAccess() {
  const context =
    useContext(
      SiteAccessContext
    );


  if (!context) {
    throw new Error(
      "useSiteAccess must be used inside SiteAccessProvider."
    );
  }


  return context;
}


export default SiteAccessContext;