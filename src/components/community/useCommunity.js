import { useEffect, useRef, useState } from "react";
import { communityError } from "../../api/communityApi";

// Associate responses with the request key so old filter results cannot replace
// a newer grid. A same-key refresh keeps existing content while fetching.
export function useCommunityQuery(key, load, enabled = true) {
  const fn = useRef(load);
  fn.current = load;
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ key: null, data: null, error: "", loading: true });
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    setState(prev => ({ key, data: prev.key === key ? prev.data : null, error: "", loading: true }));
    Promise.resolve().then(() => fn.current()).then(data => {
      if (live) setState({ key, data, error: "", loading: false });
    }).catch(error => {
      if (live) setState(prev => ({ key, data: prev.key === key ? prev.data : null, error: communityError(error), code: error?.code || error?.data?.code, loading: false }));
    });
    return () => { live = false; };
  }, [key, revision, enabled]);
  const result = enabled && state.key === key ? state : { data: null, error: "", loading: enabled };
  return { ...result, reload: () => { if (enabled) { setState(prev => ({ ...prev, loading: true })); setRevision(prev => prev + 1); } } };
}
export function useNow(enabled = true) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { if (!enabled) return; const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, [enabled]);
  return now;
}
export function usePhotoPreview(file) {
  const [preview, setPreview] = useState("");
  useEffect(() => {
    if (!file) { setPreview(""); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return preview;
}
