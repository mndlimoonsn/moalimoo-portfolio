import { createAvatarSystem } from "./avatar.js";
import { createThemeSystem } from "./themes.js";
import { initializeProjectDialogs } from "./project-dialogs.js";
import { initializeSkillEffects } from "./skill-effects.js";

const avatarSystem = createAvatarSystem(document.querySelector(".avatar-character"));
createThemeSystem({
  button: document.querySelector("[data-avatar]"),
  modeHint: document.querySelector("[data-mode-hint]"),
  avatar: avatarSystem,
});
initializeProjectDialogs();
initializeSkillEffects();
