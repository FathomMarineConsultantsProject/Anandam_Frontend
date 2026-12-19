
import { apiRequest } from "./client";

const unwrap = (response) => response?.data ?? response;

export async function getFleetPlans() {
  const response = await apiRequest("/company/plans");
  return unwrap(response);
}

export async function getFleetQuote(body) {
  const response = await apiRequest("/company/quote", {
    method: "POST",
    body: JSON.stringify(body),
  });

  const data = unwrap(response);
  const quote = data?.quote ?? data;

  if (
    quote?.annualAmount == null ||
    quote?.contractAmount == null
  ) {
    throw new Error(
      "The server returned an incomplete fleet quotation."
    );
  }

  return quote;
}

export async function submitFleetProposal(body) {
  const response = await apiRequest("/company/proposals", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return unwrap(response);
}
