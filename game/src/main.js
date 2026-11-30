// Lullock boot: wires the Moon Dial puzzle, the night scene, the sound and the
// breathing cue into one slow session, and runs the frame loop.

import { createScene } from "./scene.js";
import { createPuzzle, KEY_TURN_RATE } from "./puzzle.js";
import { createSound } from "./sound.js";
import { createBreath } from "./breath.js";

const canvas = document.getElementById("night");
const subtitle = document.getElementById("subtitle");
const hint = document.getElementById("hint");
const veil = document.getElementById("veil");
const breathPanel = document.getElementById("breath");
const breathCircle = document.getElementById("breath-circle");
const breathWords = document.getElementById("breath-words");
const goodnight = document.getElementById("goodnight");
const againButton = document.getElementById("again");
const soundButton = document.getElementById("sound");

const scene = createScene(canvas);
const puzzle = createPuzzle();
const sound = createSound();
const breath = createBreath(
  { panel: breathPanel, circle: breathCircle, words: breathWords, goodnight },
  sound,
);

let phase = "start";
let dim = 0.12;
let dimTarget = 0.12;
let pulse = 0;
let time = 0;
let last = performance.now();
let started = false;
const keys = new Set();
let dragging = false;
let lastPointerAngle = 0;

function center() {
  return { x: canvas.clientWidth / 2, y: canvas.clientHeight * 0.54 };
}

function pointerAngle(event) {
  const c = center();
  return Math.atan2(event.clientY - c.y, event.clientX - c.x);
}

function begin() {
  if (started) return;
  started = true;
  sound.ensure();
  veil.hidden = true;
  phase = "puzzle";
}

veil.addEventListener("pointerdown", begin);

canvas.addEventListener("pointerdown", (event) => {
  begin();
  dragging = true;
  lastPointerAngle = pointerAngle(event);
  try {
    canvas.setPointerCapture(event.pointerId);
  } catch {
    // The pointer is already gone; the drag simply does not start.
  }
});

canvas.addEventListener("pointermove", (event) => {
  if (!dragging || phase !== "puzzle") return;
  const a = pointerAngle(event);
  let delta = a - lastPointerAngle;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  delta = Math.max(-0.3, Math.min(0.3, delta));
  puzzle.nudge(delta);
  lastPointerAngle = a;
});

function endDrag() {
  dragging = false;
}

canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);

window.addEventListener("keydown", (event) => {
  begin();
  const key = event.key.toLowerCase();
  if (key === "arrowleft" || key === "arrowright" || key === "a" || key === "d") {
    keys.add(key);
    event.preventDefault();
  }
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

soundButton.addEventListener("click", () => {
  sound.ensure();
  const muted = sound.toggleMute();
  soundButton.textContent = muted ? "sound: off" : "sound: on";
});

againButton.addEventListener("click", () => {
  puzzle.reset();
  breath.stop();
  pulse = 0;
  phase = "puzzle";
  document.body.dataset.breath = "";
  document.body.dataset.breathT = "0";
});

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;

  if (phase === "puzzle") {
    let dir = 0;
    if (keys.has("arrowleft") || keys.has("a")) dir -= 1;
    if (keys.has("arrowright") || keys.has("d")) dir += 1;
    if (dir !== 0) puzzle.nudge(dir * KEY_TURN_RATE * dt);
    puzzle.update(dt);
    dimTarget = 0.12 + 0.62 * puzzle.progress();
    if (puzzle.settled) {
      phase = "settling";
      pulse = 0;
      sound.chime();
    }
  } else if (phase === "settling") {
    const done = puzzle.snap(dt);
    dimTarget = 0.85;
    pulse = Math.min(1, pulse + dt / 1.2);
    if (done && pulse >= 1) {
      phase = "breathing";
      breath.start();
    }
  } else if (phase === "breathing") {
    const b = breath.update(dt);
    dimTarget = 0.88;
    document.body.dataset.breath = b.phase;
    document.body.dataset.breathT = b.t.toFixed(2);
  }

  dim += (dimTarget - dim) * Math.min(1, dt * 0.4);
  sound.setQuiet(1 - 0.75 * dim);

  const error = puzzle.error();
  const glow = phase === "puzzle" ? Math.max(0, 1 - Math.abs(error) / 0.6) : 0;
  scene.draw({
    angle: puzzle.angle,
    error,
    progress: puzzle.progress(),
    dim,
    glow,
    pulse: phase === "settling" ? pulse : 0,
    time,
    phase,
  });

  document.body.dataset.phase = phase;
  document.body.dataset.dim = dim.toFixed(2);
  document.body.dataset.progress = puzzle.progress().toFixed(2);
  const fade = phase === "puzzle" ? 1 - puzzle.progress() * 0.9 : 0;
  subtitle.style.opacity = fade.toFixed(2);
  hint.style.opacity = fade.toFixed(2);

  requestAnimationFrame(frame);
}

scene.resize();
window.addEventListener("resize", scene.resize);
requestAnimationFrame(frame);
