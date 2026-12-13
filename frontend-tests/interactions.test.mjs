import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const listeners = new Map();
const timers = new Map();
const frames = new Map();
let timerId = 0;
let frameId = 0;
let reducedMotion = false;

function makeClassList() {
  const values = new Set();
  return {
    add: (...names) => names.forEach((name) => values.add(name)),
    remove: (...names) => names.forEach((name) => values.delete(name)),
    toggle(name, force) {
      if (force === undefined ? !values.has(name) : force) values.add(name);
      else values.delete(name);
      return values.has(name);
    },
    contains: (name) => values.has(name),
  };
}

const body = { dataset: { theme: "normal" }, classList: makeClassList() };
const root = { dataset: {} };
const meta = { value: "", setAttribute(_name, value) { this.value = value; } };
const modeHint = { textContent: "", appended: [], append(node) { this.appended.push(node); } };
const button = {
  attributes: {}, listeners: {},
  setAttribute(name, value) { this.attributes[name] = value; },
  addEventListener(name, callback) { this.listeners[name] = callback; },
};
const transitionWord = { textContent: "" };

function makeContext() {
  return new Proxy({}, {
    get(target, property) {
      if (property === "setTransform") return () => {};
      if (property === "fillRect" || property === "clearRect" || property === "fillText" || property === "beginPath" || property === "arc" || property === "fill") return () => {};
      return target[property];
    },
    set(target, property, value) { target[property] = value; return true; },
  });
}

function makeCanvas() {
  return { width: 0, height: 0, style: {}, context: makeContext(), getContext() { return this.context; } };
}

const transitionCanvas = makeCanvas();
const rainCanvas = makeCanvas();
const field = {
  classList: makeClassList(),
  querySelector(selector) { return selector === "canvas" ? transitionCanvas : transitionWord; },
};

globalThis.window = {
  innerWidth: 1280,
  innerHeight: 800,
  devicePixelRatio: 1,
  addEventListener() {},
  matchMedia(query) {
    return {
      get matches() { return query.includes("prefers-reduced-motion") ? reducedMotion : false; },
      addEventListener() {},
      removeEventListener() {},
    };
  },
  setTimeout(callback) { const id = ++timerId; timers.set(id, callback); return id; },
  clearTimeout(id) { timers.delete(id); },
  localStorage: { value: null, getItem() { return this.value; }, setItem(_key, value) { this.value = value; } },
};
globalThis.document = {
  documentElement: root,
  body,
  hidden: false,
  addEventListener(name, callback) { listeners.set(name, callback); },
  removeEventListener(name) { listeners.delete(name); },
  createElement() { return { setAttribute() {}, textContent: "" }; },
  querySelector(selector) {
    if (selector === ".transition-field") return field;
    if (selector === ".matrix-rain") return rainCanvas;
    if (selector === 'meta[name="theme-color"]') return meta;
    return null;
  },
};
globalThis.requestAnimationFrame = (callback) => { const id = ++frameId; frames.set(id, callback); return id; };
globalThis.cancelAnimationFrame = (id) => frames.delete(id);

const { createAvatarSystem } = await import("../portfolio/static/portfolio/js/avatar.js");
const { createThemeSystem } = await import("../portfolio/static/portfolio/js/themes.js");
const { initializeProjectDialogs } = await import("../portfolio/static/portfolio/js/project-dialogs.js");
const { initializeSkillEffects } = await import("../portfolio/static/portfolio/js/skill-effects.js");
const skillStyles = await readFile(new URL("../portfolio/static/portfolio/css/site.css", import.meta.url), "utf8");

function makeAvatar() {
  const pupils = [{ value: "", setAttribute(_name, value) { this.value = value; } }, { value: "", setAttribute(_name, value) { this.value = value; } }];
  const head = { style: { value: "", removeProperty() { this.value = ""; } } };
  return {
    dataset: { emotion: "happy" },
    classList: makeClassList(),
    querySelector(selector) { return selector === ".face-head" ? head : null; },
    querySelectorAll(selector) { return selector === ".pupil" ? pupils : []; },
    getBoundingClientRect() { return { left: 0, top: 0, width: 300, height: 330 }; },
    pupils,
    head,
  };
}

function flushTimers() {
  const pending = [...timers.values()];
  timers.clear();
  pending.forEach((callback) => callback());
}

function flushFrames() {
  const pending = [...frames.values()];
  frames.clear();
  pending.forEach((callback) => callback(0));
}

test("avatar exposes all five emotional states and bounded eye tracking", () => {
  const element = makeAvatar();
  const avatar = createAvatarSystem(element);
  avatar.pause();

  for (const emotion of ["happy", "sad", "surprised", "excited", "curious"]) {
    avatar.setEmotion(emotion);
    assert.equal(element.dataset.emotion, emotion);
  }
  listeners.get("pointermove")({ clientX: 10000, clientY: -10000 });
  flushFrames();
  assert.match(element.pupils[0].value, /^translate\(3\.2 -2\.4\)$/);
  assert.ok(element.head.style.value.length === 0, "curious emotion keeps its own limited head tilt");

  avatar.nudge("surprised", 5000);
  assert.equal(element.dataset.emotion, "surprised");
  avatar.destroy();
  assert.equal(timers.size, 0);
});

test("avatar theme transitions are serialized and update the accessible switch state", () => {
  const avatar = {
    states: [],
    pause() {}, resume() {},
    setEmotion(state) { this.states.push(state); },
    nudge(state) { this.states.push(state); },
  };
  const themes = createThemeSystem({ button, modeHint, avatar });

  button.listeners.click();
  button.listeners.click();
  assert.equal(body.dataset.theme, "normal", "the theme remains stable until the transition reaches its midpoint");
  flushTimers();
  assert.equal(body.dataset.theme, "matrix");
  assert.equal(button.attributes["aria-pressed"], "true");
  assert.equal(button.attributes["aria-label"], "Switch to normal mode");

  button.listeners.click();
  flushTimers();
  assert.equal(body.dataset.theme, "normal");
  assert.equal(button.attributes["aria-pressed"], "false");
  assert.ok(avatar.states.includes("surprised"));
  assert.ok(avatar.states.includes("excited"));
  assert.equal(themes.switchTo instanceof Function, true);
});

test("reduced motion switches immediately", () => {
  reducedMotion = true;
  const avatar = { pause() {}, resume() {}, nudge() {}, setEmotion() {} };
  const themes = createThemeSystem({ button, modeHint, avatar });
  themes.switchTo("matrix");
  assert.equal(body.dataset.theme, "matrix");
  assert.equal(button.attributes["aria-pressed"], "true");
  reducedMotion = false;
});

test("project detail dialog opens, closes, and handles a backdrop click", () => {
  const projectButton = {
    dataset: { projectDialog: "project-details" },
    listeners: {},
    addEventListener(name, callback) { this.listeners[name] = callback; },
  };
  const closeButton = {
    listeners: {},
    addEventListener(name, callback) { this.listeners[name] = callback; },
  };
  const dialog = {
    open: false,
    listeners: {},
    showModal() { this.open = true; },
    close() { this.open = false; },
    querySelector() { return closeButton; },
    addEventListener(name, callback) { this.listeners[name] = callback; },
  };
  document.querySelectorAll = () => [projectButton];
  document.getElementById = () => dialog;
  initializeProjectDialogs();

  projectButton.listeners.click();
  assert.equal(dialog.open, true);
  closeButton.listeners.click();
  assert.equal(dialog.open, false);
  projectButton.listeners.click();
  dialog.listeners.click({ target: dialog });
  assert.equal(dialog.open, false);
});

test("skill buttons trigger a short tap/click reaction and respect reduced motion", () => {
  const names = ["python", "django", "backend-development", "frontend-development", "web-development"];
  const chips = names.map((skill) => ({
    dataset: { skillEffect: skill },
    listeners: {},
    classList: makeClassList(),
    addEventListener(name, callback) { this.listeners[name] = callback; },
    removeEventListener(name) { delete this.listeners[name]; },
  }));
  const cleanup = initializeSkillEffects({ querySelectorAll: () => chips });
  for (const chip of chips) {
    chip.listeners.click();
    flushFrames();
    assert.equal(chip.classList.contains("is-reacting"), true, `${chip.dataset.skillEffect} reacts on tap or click`);
    flushTimers();
    assert.equal(chip.classList.contains("is-reacting"), false, `${chip.dataset.skillEffect} returns to rest`);
  }
  cleanup();
  for (const chip of chips) assert.equal(chip.listeners.click, undefined);

  reducedMotion = true;
  const reducedChip = {
    listeners: {},
    classList: makeClassList(),
    addEventListener(name, callback) { this.listeners[name] = callback; },
    removeEventListener(name) { delete this.listeners[name]; },
  };
  initializeSkillEffects({ querySelectorAll: () => [reducedChip] });
  reducedChip.listeners.click();
  flushFrames();
  assert.equal(reducedChip.classList.contains("is-reacting"), false);
  reducedMotion = false;
});

test("each supplied skill has its own effect in both theme palettes", () => {
  const identities = {
    python: "python-weave-a",
    django: "django-structure",
    "backend-development": "backend-flow-a",
    "frontend-development": "frontend-layout-a",
    "web-development": "web-traffic",
  };
  for (const [skill, animation] of Object.entries(identities)) {
    assert.ok(skillStyles.includes(`data-skill-effect=\"${skill}\"]:is(:hover,:focus-visible,.is-reacting)`), `${skill} has its own active selector`);
    assert.ok(skillStyles.includes(`@keyframes ${animation}`), `${skill} has its own animation`);
  }
  assert.ok(skillStyles.includes("--skill-effect-color: #927bc5"), "the Minimal theme uses its purple accent");
  assert.ok(skillStyles.includes("--skill-effect-color: #65f17c"), "the Matrix theme uses its green accent");
});
