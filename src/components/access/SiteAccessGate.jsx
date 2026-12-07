import {
  useEffect,
} from "react";

import {
  Navigate,
  useLocation,
} from "react-router-dom";

import {
  useSiteAccess,
} from "../../context/SiteAccessContext";


function SiteAccessGate({
  children,
}) {
  const location =
    useLocation();


  const {
    active,
    loading,
    unavailable,
    refreshAccess,
    requestAccess,
  } =
    useSiteAccess();


  useEffect(() => {
    if (
      loading ||
      active ||
      unavailable
    ) {
      return;
    }


    requestAccess(
      `${location.pathname}${location.search}`
    );

  }, [
    active,
    loading,
    location.pathname,
    location.search,
    requestAccess,
    unavailable,
  ]);


  if (loading) {
    return (
      <div className="site-access-loading">
        Loading...
      </div>
    );
  }


  if (active) {
    return children;
  }


  if (unavailable) {
    return (
      <div className="site-access-loading" role="alert">
        <p>We couldn't check your access. Please check your connection.</p>
        <button type="button" onClick={refreshAccess}>
          Try again
        </button>
      </div>
    );
  }


  return (
    <Navigate
      to="/dashboard"
      replace
    />
  );
}


export default SiteAccessGate;