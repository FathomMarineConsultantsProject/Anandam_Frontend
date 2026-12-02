// Preset avatars are saved as "3" (profile page) or "avatar-3" (onboarding).
export function parseAvatarNumber(avatarId) {
  const match = /^(?:avatar[-_ ]?)?(\d{1,2})$/i.exec(String(avatarId ?? "").trim());
  const number = match ? Number(match[1]) : 0;
  return number >= 1 && number <= 10 ? number : null;
}
