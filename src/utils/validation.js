const LOCAL_PART = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
const LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/;
const TLD = /^(?:[A-Za-z]{2,63}|xn--[A-Za-z0-9-]{2,59})$/;

export function emailProblem(value) {
  const email = String(value ?? "").trim().toLowerCase();
  if (!email) return "Email is required.";
  const invalid = "Enter a valid email address.";
  if (email.length > 254) return invalid;
  const at = email.lastIndexOf("@");
  if (at < 1 || at === email.length - 1) return invalid;
  const local = email.slice(0, at);
  const labels = email.slice(at + 1).split(".");
  if (local.length > 64 || !LOCAL_PART.test(local)) return invalid;
  if (labels.length < 2 || !labels.every((label) => LABEL.test(label))) return invalid;
  if (!TLD.test(labels[labels.length - 1])) return invalid;
  return null;
}

export const PASSWORD_RULES = [
  { id: "length", label: "At least 8 characters", test: (value) => value.length >= 8 },
  { id: "upper", label: "An uppercase letter", test: (value) => /[A-Z]/.test(value) },
  { id: "lower", label: "A lowercase letter", test: (value) => /[a-z]/.test(value) },
  { id: "number", label: "A number", test: (value) => /[0-9]/.test(value) },
  { id: "symbol", label: "A symbol, such as ! or #", test: (value) => /[^A-Za-z0-9\s]/.test(value) },
];

export function passwordChecks(value) {
  const password = String(value ?? "");
  return PASSWORD_RULES.map((rule) => ({ id: rule.id, label: rule.label, met: rule.test(password) }));
}

export function passwordProblem(value) {
  const password = String(value ?? "");
  if (!password) return "Password is required.";
  if (password.length > 128) return "Password must be 128 characters or fewer.";
  const missing = PASSWORD_RULES.find((rule) => !rule.test(password));
  if (!missing) return null;
  return {
    length: "Password must contain at least 8 characters.",
    upper: "Password must include an uppercase letter.",
    lower: "Password must include a lowercase letter.",
    number: "Password must include a number.",
    symbol: "Password must include a symbol.",
  }[missing.id];
}
