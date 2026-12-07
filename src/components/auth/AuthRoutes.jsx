import { useState } from "react";
import { Navigate, useLocation, useSearchParams } from "react-router-dom";

import { HOME_PATH, loginPathFor, safeNextPath } from "../../utils/authRedirect";
import { getStoredToken } from "../../utils/storage";

export function ToSignIn() {
  const location = useLocation();
  return <Navigate to={loginPathFor(location)} replace />;
}

export function SignedOutOnly({ children }) {
  const [params] = useSearchParams();
  const [signedInOnArrival] = useState(() => Boolean(getStoredToken()));

  if (signedInOnArrival && getStoredToken()) {
    return <Navigate to={safeNextPath(params.get("next")) || HOME_PATH} replace />;
  }

  return children;
}
