import avatar1 from "../assets/profile/avatar 1.png";
import avatar2 from "../assets/profile/avatar 2.png";
import avatar3 from "../assets/profile/avatar 3.png";
import avatar4 from "../assets/profile/avatar 4.png";
import avatar5 from "../assets/profile/avatar 5.png";
import avatar6 from "../assets/profile/avatar 6.png";
import avatar7 from "../assets/profile/avatar 7.png";
import avatar8 from "../assets/profile/avatar 8.png";
import avatar9 from "../assets/profile/avatar 9.png";
import avatar10 from "../assets/profile/avatar 10.png";
import { parseAvatarNumber } from "./avatarId";

const PRESETS = [avatar1, avatar2, avatar3, avatar4, avatar5, avatar6, avatar7, avatar8, avatar9, avatar10];

export function getPresetAvatar(avatarId) {
  const number = parseAvatarNumber(avatarId);
  return number ? PRESETS[number - 1] : null;
}

// Chosen preset, otherwise the uploaded photo, otherwise initials (null).
export function getPractitionerImage(practitioner) {
  if (practitioner?.user?.avatarMode === "AVATAR") {
    const preset = getPresetAvatar(practitioner.user.avatarId);
    if (preset) return preset;
  }
  return practitioner?.profileImageUrl || null;
}
