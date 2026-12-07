import { useCallback, useEffect, useRef, useState } from "react";

export function useLoad(loader, key) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState({ key: null, data: null, error: "" });
  const full = `${key}|${version}`;
  const latest = useRef(loader);
  useEffect(() => { latest.current = loader; });
  useEffect(() => {
    let active = true;
    latest.current()
      .then((data) => active && setResult({ key: full, data, error: "" }))
      .catch((err) => active && setResult({ key: full, data: null, error: err?.message || "Unable to load this view." }));
    return () => { active = false; };
  }, [full]);
  const reload = useCallback(() => setVersion((value) => value + 1), []);
  return { loading: result.key !== full, data: result.data, error: result.error, reload };
}
