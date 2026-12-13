const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const motionOkay = () => !reducedMotion.matches;

export function createAvatarSystem(avatar) {
  let emotionTimer;
  let resetEmotionTimer;
  let blinkTimer;
  let pointerFrame = 0;
  let paused = false;

  function setEmotion(emotion) {
    if (!avatar) return;
    avatar.dataset.emotion = emotion;
    avatar.querySelector(".face-head")?.style.removeProperty("transform");
    window.clearTimeout(resetEmotionTimer);
    if (emotion !== "happy" && emotion !== "surprised") {
      resetEmotionTimer = window.setTimeout(() => setEmotion("happy"), emotion === "excited" ? 1100 : 2100);
    }
  }

  function nudge(emotion, hold = 1750) {
    setEmotion(emotion);
    if (emotion === "surprised") {
      window.clearTimeout(resetEmotionTimer);
      resetEmotionTimer = window.setTimeout(() => setEmotion("happy"), hold);
    }
  }

  function scheduleBlink() {
    window.clearTimeout(blinkTimer);
    if (!avatar || paused || document.hidden || !motionOkay()) return;
    blinkTimer = window.setTimeout(() => {
      avatar.classList.add("is-blinking");
      window.setTimeout(() => avatar.classList.remove("is-blinking"), 145);
      scheduleBlink();
    }, 3000 + Math.random() * 3600);
  }

  function scheduleEmotion() {
    window.clearTimeout(emotionTimer);
    if (!avatar || paused || document.hidden || !motionOkay()) return;
    emotionTimer = window.setTimeout(() => {
      const current = avatar.dataset.emotion;
      const choices = ["happy", "happy", "curious", "curious", "excited", "sad"];
      let next = choices[Math.floor(Math.random() * choices.length)];
      if (next === current || current === "surprised") next = "happy";
      setEmotion(next);
      scheduleEmotion();
    }, 5200 + Math.random() * 4600);
  }

  function trackPointer(event) {
    if (!avatar || !motionOkay() || window.matchMedia("(hover: none)").matches) return;
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = requestAnimationFrame(() => {
      const bounds = avatar.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (event.clientX - (bounds.left + bounds.width / 2)) / (bounds.width * .52)));
      const y = Math.max(-1, Math.min(1, (event.clientY - (bounds.top + bounds.height * .44)) / (bounds.height * .55)));
      avatar.querySelectorAll(".pupil").forEach((pupil) => {
        pupil.setAttribute("transform", `translate(${x * 3.2} ${y * 2.4})`);
      });
      const head = avatar.querySelector(".face-head");
      if (head && !["sad", "curious", "surprised"].includes(avatar.dataset.emotion)) {
        head.style.transform = `rotate(${x * 2.2}deg) translate(${x * 1.5}px, ${y * 1.2}px)`;
      }
    });
  }

  function pause() {
    paused = true;
    window.clearTimeout(emotionTimer);
    window.clearTimeout(resetEmotionTimer);
    window.clearTimeout(blinkTimer);
  }

  function resume() {
    paused = false;
    scheduleEmotion();
    scheduleBlink();
  }

  function onVisibilityChange() {
    if (document.hidden) pause();
    else resume();
  }

  function onMotionChange() {
    if (!motionOkay()) pause();
    else resume();
  }

  document.addEventListener("pointermove", trackPointer, { passive: true });
  document.addEventListener("visibilitychange", onVisibilityChange);
  reducedMotion.addEventListener?.("change", onMotionChange);
  resume();

  return {
    setEmotion,
    nudge,
    pause,
    resume,
    destroy() {
      pause();
      document.removeEventListener("pointermove", trackPointer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotion.removeEventListener?.("change", onMotionChange);
    },
  };
}
