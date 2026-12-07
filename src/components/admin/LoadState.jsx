import { Loading, Notice } from "../booking/ui";

export function LoadState({ loading, error, reload }) {
  if (loading) return <Loading label="Loading…" />;
  if (error) return <Notice tone="error">{error} <button type="button" className="bk-link-button" onClick={reload}>Retry</button></Notice>;
  return null;
}
