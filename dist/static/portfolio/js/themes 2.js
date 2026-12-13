const root = document.documentElement;
const body = document.body;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

export function createThemeSystem({ button, modeHint, avatar }) {
  const field = document.querySelector(".transition-field");
  const fieldCanvas = field?.querySelector("canvas");
  const rainCanvas = document.querySelector(".matrix-rain");
  let transitioning = false;
  let rainContext;
  let rainColumns = [];
  let rainFrame = 0;
  let rainLastDraw = 0;
  let transitionFrame = 0;

  function setTheme(theme) {
    root.dataset.theme = theme;
    body.dataset.theme = theme;
    button?.setAttribute("aria-pressed", String(theme === "matrix"));
    button?.setAttribute("aria-label", theme === "matrix" ? "Switch to normal mode" : "Switch to Matrix mode");
    if (modeHint) {
      modeHint.textContent = theme === "matrix" ? "Back to daylight " : "Two sides ";
      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "↗";
      modeHint.append(arrow);
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "matrix" ? "#050907" : "#f6f5f1");
    try { localStorage.setItem("portfolio-theme", theme); } catch { /* The preference still works for this page. */ }
    updateRainState();
  }

  function savedTheme() {
    try { return localStorage.getItem("portfolio-theme"); } catch { return null; }
  }

  function drawTransition(theme) {
    const ctx = fieldCanvas?.getContext("2d", { alpha: true });
    if (!ctx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = Math.floor(window.innerWidth * ratio);
    const height = Math.floor(window.innerHeight * ratio);
    fieldCanvas.width = width;
    fieldCanvas.height = height;
    const size = Math.max(13, Math.floor(17 * ratio));
    const drops = Array.from({ length: Math.ceil(width / size) }, () => Math.random() * -height / size);
    const particles = Array.from({ length: 38 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: (4 + Math.random() * 18) * ratio,
      lavender: Math.random() > .33,
    }));
    const glyphs = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZアカサタナハマヤラワ";
    const start = performance.now();
    cancelAnimationFrame(transitionFrame);

    const draw = (now) => {
      const elapsed = now - start;
      if (theme === "matrix") {
        ctx.fillStyle = "rgba(2, 9, 4, .17)";
        ctx.fillRect(0, 0, width, height);
        ctx.font = `${size}px monospace`;
        drops.forEach((drop, index) => {
          const x = index * size;
          const y = drop * size;
          ctx.fillStyle = Math.random() > .96 ? "#e4ffe5" : `rgba(94,255,112,${.35 + Math.random() * .65})`;
          ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], x, y);
          drops[index] += .9 + Math.random() * 1.8;
          if (y > height && Math.random() > .88) drops[index] = Math.random() * -12;
        });
      } else {
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = `rgba(250,248,255,${.08 + Math.sin(elapsed / 90) * .025})`;
        ctx.fillRect(0, 0, width, height);
        particles.forEach(({ x, y, radius, lavender }) => {
          ctx.fillStyle = lavender ? "rgba(214,198,245,.56)" : "rgba(255,235,222,.55)";
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = .68;
        ctx.font = `${24 * ratio}px sans-serif`;
        ctx.fillStyle = "#9b86c8";
        ctx.fillText("✳", width * .19, height * .32);
        ctx.fillText("✦", width * .77, height * .69);
        ctx.globalAlpha = 1;
      }
      if (elapsed < 850) transitionFrame = requestAnimationFrame(draw);
    };
    transitionFrame = requestAnimationFrame(draw);
  }

  function switchTo(theme) {
    if (transitioning) return;
    transitioning = true;
    avatar.pause();
    avatar.nudge(theme === "matrix" ? "surprised" : "excited", 950);

    if (reducedMotion.matches) {
      setTheme(theme);
      avatar.setEmotion(theme === "matrix" ? "curious" : "happy");
      transitioning = false;
      avatar.resume();
      return;
    }

    field?.classList.toggle("is-soft", theme === "normal");
    field?.classList.add("is-active");
    body.classList.add("is-transitioning");
    const word = field?.querySelector(".transition-word");
    if (word) word.textContent = theme === "matrix" ? "WAKE UP" : "BACK TO YOURSELF";
    drawTransition(theme);
    window.setTimeout(() => setTheme(theme), 340);
    window.setTimeout(() => {
      body.classList.remove("is-transitioning");
      field?.classList.remove("is-active", "is-soft");
      if (fieldCanvas) fieldCanvas.getContext("2d")?.clearRect(0, 0, fieldCanvas.width, fieldCanvas.height);
      transitioning = false;
      avatar.setEmotion(theme === "matrix" ? "curious" : "excited");
      avatar.resume();
    }, 790);
  }

  function createRain() {
    if (!rainCanvas) return;
    rainContext = rainCanvas.getContext("2d", { alpha: true });
    if (!rainContext) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.35);
    rainCanvas.width = Math.floor(width * ratio);
    rainCanvas.height = Math.floor(height * ratio);
    rainCanvas.style.width = `${width}px`;
    rainCanvas.style.height = `${height}px`;
    rainContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    rainContext.fillStyle = "#050907";
    rainContext.fillRect(0, 0, width, height);
    const size = width < 600 ? 13 : 16;
    rainColumns = Array.from({ length: Math.ceil(width / size) }, () => Math.random() * -height / size);
  }

  function drawRain(now) {
    if (!rainContext || body.dataset.theme !== "matrix" || document.hidden || reducedMotion.matches) {
      rainFrame = 0;
      return;
    }
    if (now - rainLastDraw > 55) {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const size = width < 600 ? 13 : 16;
      rainContext.fillStyle = "rgba(5, 9, 7, .12)";
      rainContext.fillRect(0, 0, width, height);
      rainContext.font = `${size}px monospace`;
      const glyphs = "01アカサタナハマヤラワ";
      rainColumns.forEach((drop, index) => {
        rainContext.fillStyle = `rgba(66, 227, 88, ${.25 + Math.random() * .5})`;
        rainContext.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], index * size, drop * size);
        rainColumns[index] += .14 + Math.random() * .13;
        if (drop * size > height && Math.random() > .975) rainColumns[index] = Math.random() * -10;
      });
      rainLastDraw = now;
    }
    rainFrame = requestAnimationFrame(drawRain);
  }

  function updateRainState() {
    if (!rainContext) createRain();
    cancelAnimationFrame(rainFrame);
    rainFrame = 0;
    if (body.dataset.theme === "matrix" && !document.hidden && !reducedMotion.matches) {
      rainFrame = requestAnimationFrame(drawRain);
    }
  }

  button?.addEventListener("click", () => switchTo(body.dataset.theme === "matrix" ? "normal" : "matrix"));
  window.addEventListener("resize", () => { createRain(); updateRainState(); }, { passive: true });
  document.addEventListener("visibilitychange", updateRainState);
  reducedMotion.addEventListener?.("change", updateRainState);
  setTheme(savedTheme() === "matrix" ? "matrix" : "normal");
  createRain();
  updateRainState();

  return { switchTo };
}
