import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function BackToResults({ fallback = "?tab=stays" }) {
  const from = useLocation().state?.from;
  return (
    <Link className="stay-back" to={`/marketplace${from || fallback}`}>
      <ArrowLeft size={17} aria-hidden="true" />{from ? "Back to results" : "Back to stays and retreats"}
    </Link>
  );
}
