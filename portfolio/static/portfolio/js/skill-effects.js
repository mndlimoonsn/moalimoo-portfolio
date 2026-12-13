export function initializeSkillEffects(container = document) {
  const chips = container.querySelectorAll(".skill-chip");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const timers = new Map();
  const handlers = new Map();

  function react(chip) {
    if (reducedMotion.matches) return;
    chip.classList.remove("is-reacting");
    requestAnimationFrame(() => chip.classList.add("is-reacting"));
    window.clearTimeout(timers.get(chip));
    timers.set(chip, window.setTimeout(() => {
      chip.classList.remove("is-reacting");
      timers.delete(chip);
    }, 850));
  }

  chips.forEach((chip) => {
    const handler = () => react(chip);
    handlers.set(chip, handler);
    chip.addEventListener("click", handler);
  });

  return () => {
    handlers.forEach((handler, chip) => chip.removeEventListener("click", handler));
    timers.forEach((timer) => window.clearTimeout(timer));
    timers.clear();
  };
}
