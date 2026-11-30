// The night scene: sky, stars, moon, the Moon Dial ring with its lantern stars
// and crescent marks, and the veil that deepens the dark as the puzzle settles.
// Everything is drawn fresh each frame from the puzzle's state; nothing is
// loaded from a file.

import { SOLUTION_ANGLE, STAR_BASE_ANGLES } from "./puzzle.js";

const TAU = Math.PI * 2;

function mulberry32(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sparkle(ctx, x, y, size, color, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.quadraticCurveTo(x, y, x + size, y);
  ctx.quadraticCurveTo(x, y, x, y + size);
  ctx.quadraticCurveTo(x, y, x - size, y);
  ctx.quadraticCurveTo(x, y, x, y - size);
  ctx.fill();
  ctx.restore();
}

export function createScene(canvas) {
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;

  const rand = mulberry32(20261130);
  const skyStars = [];
  for (let i = 0; i < 70; i++) {
    skyStars.push({
      x: rand(),
      y: rand() * 0.85,
      r: 0.6 + rand() * 1.2,
      base: 0.3 + rand() * 0.6,
      speed: 0.2 + rand() * 0.5,
      phase: rand() * TAU,
    });
  }
  const fireflies = [];
  for (let i = 0; i < 4; i++) {
    fireflies.push({
      x: 0.15 + rand() * 0.7,
      y: 0.2 + rand() * 0.6,
      drift: 18 + rand() * 20,
      speed: 0.07 + rand() * 0.06,
      phase: rand() * TAU,
    });
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  function draw(state) {
    const cx = width / 2;
    const cy = height * 0.54;
    const ringR = Math.min(width, height) * 0.3;
    const time = state.time;
    const dim = state.dim;

    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#232847");
    sky.addColorStop(1, "#3a2f55");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    for (const star of skyStars) {
      const twinkle = 0.7 + 0.3 * Math.sin(time * star.speed + star.phase);
      const alpha = star.base * twinkle * (1 - dim * 0.55);
      ctx.fillStyle = `rgba(207, 205, 234, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(star.x * width, star.y * height, star.r, 0, TAU);
      ctx.fill();
    }

    const moonX = width * 0.18;
    const moonY = height * 0.2;
    const moonGlow = ctx.createRadialGradient(moonX, moonY, 10, moonX, moonY, 150);
    moonGlow.addColorStop(0, `rgba(242, 234, 216, ${(0.22 * (1 - dim * 0.3)).toFixed(3)})`);
    moonGlow.addColorStop(1, "rgba(242, 234, 216, 0)");
    ctx.fillStyle = moonGlow;
    ctx.fillRect(moonX - 150, moonY - 150, 300, 300);
    ctx.fillStyle = `rgba(242, 234, 216, ${(1 - dim * 0.25).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 44, 0, TAU);
    ctx.fill();

    for (const fly of fireflies) {
      const fx = fly.x * width + Math.sin(time * fly.speed + fly.phase) * fly.drift;
      const fy = fly.y * height + Math.cos(time * fly.speed * 0.8 + fly.phase) * fly.drift * 0.6;
      ctx.fillStyle = `rgba(232, 200, 138, ${(0.22 * (1 - dim * 0.4)).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2, 0, TAU);
      ctx.fill();
    }

    if (state.glow > 0.01) {
      const glow = ctx.createRadialGradient(cx, cy, ringR * 0.4, cx, cy, ringR * 1.7);
      glow.addColorStop(0, `rgba(232, 200, 138, ${(state.glow * 0.26).toFixed(3)})`);
      glow.addColorStop(1, "rgba(232, 200, 138, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(cx - ringR * 1.7, cy - ringR * 1.7, ringR * 3.4, ringR * 3.4);
    }

    const markAlpha = 0.3 + 0.45 * Math.max(0, 1 - Math.abs(state.error) / 1.2);
    ctx.strokeStyle = `rgba(185, 184, 230, ${markAlpha.toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    for (const base of STAR_BASE_ANGLES) {
      const a = base + SOLUTION_ANGLE;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR + 30, a - 0.09, a + 0.09);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(185, 184, 230, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR + 14, 0, TAU);
    ctx.stroke();

    ctx.strokeStyle = `rgba(185, 184, 230, ${(0.75 * (1 - dim * 0.2)).toFixed(3)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, ringR, 0, TAU);
    ctx.stroke();

    for (const base of STAR_BASE_ANGLES) {
      const a = base + state.angle;
      const x = cx + Math.cos(a) * ringR;
      const y = cy + Math.sin(a) * ringR;
      sparkle(ctx, x, y, 7, "#e8c88a", 0.9 * (1 - dim * 0.3));
    }

    if (state.pulse > 0.01) {
      ctx.strokeStyle = `rgba(185, 184, 230, ${((1 - state.pulse) * 0.45).toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR + state.pulse * 90, 0, TAU);
      ctx.stroke();
    }

    ctx.fillStyle = `rgba(6, 8, 20, ${(dim * 0.85).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }

  return { resize, draw };
}
