// The backend creator.service.ts issues /signup?ref=<token>&as=creator.
// The URL identifies a signup intent, never a permission or account role.
export function creatorSignupIntent(search) {
  const q = new URLSearchParams(search);
  const fromInvitation = String(q.get("as") || "").trim().toLowerCase() === "creator";
  const refs = q.getAll("ref");
  const raw = refs.length === 1 ? refs[0] : "";
  // Tokens are generated with randomBytes(24).toString("base64url").
  // Reject malformed/ambiguous input rather than silently truncating it.
  const token = fromInvitation && /^[A-Za-z0-9_-]{1,80}$/.test(raw) ? raw : "";
  const selected = fromInvitation || String(q.get("role") || "").toUpperCase() === "CREATOR";
  return { selected, fromInvitation, token };
}

export function creatorSignupProblem(intent) {
  if (!intent?.fromInvitation || !intent.token) {
    return "Open the Join Anandüm link in your creator invitation email to create your creator account.";
  }
  return "";
}

export function creatorSignupPayload(base, intent) {
  const problem = creatorSignupProblem(intent);
  if (problem) throw new Error(problem);
  // Only PRACTITIONER is a valid authentication role. The server applies isCreator.
  return { ...base, accountType: "PRACTITIONER", ref: intent.token };
}

// Save the exact reference submitted at registration for this OTP challenge.
// The auth controller reads req.body.ref on /auth/register/verify, not the
// original challenge payload, so it needs to be sent a second time.
export function signupVerificationPayload(challenge, code) {
  return {
    challengeId: challenge.challengeId,
    code,
    ...(challenge.creatorRef ? { ref: challenge.creatorRef } : {}),
  };
}
