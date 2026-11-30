// The Moon Dial: one ring, seven lantern stars, seven crescent marks. Turning
// the ring toward the marks is the whole puzzle; resting close to true settles
// it. No score, no timer, no fail state — the ring only ever turns slowly.

export const TAU = Math.PI * 2;
export const STAR_COUNT = 7;
export const SOLUTION_ANGLE = 2.1;
export const START_OFFSET = 2.6;
export const SETTLE_TOLERANCE = 0.05;
export const SETTLE_HOLD_SECONDS = 0.8;
export const MAX_TURN_RATE = 0.35;
export const KEY_TURN_RATE = 0.22;

export const STAR_BASE_ANGLES = Array.from(
  { length: STAR_COUNT },
  (_, i) => (i * TAU) / STAR_COUNT + 0.35,
);

export function wrapAngle(a) {
  let wrapped = (a + Math.PI) % TAU;
  if (wrapped < 0) wrapped += TAU;
  return wrapped - Math.PI;
}

export function createPuzzle() {
  let angle = SOLUTION_ANGLE + START_OFFSET;
  let target = angle;
  let holdTime = 0;
  let settled = false;

  function error() {
    return wrapAngle(angle - SOLUTION_ANGLE);
  }

  function progress() {
    return Math.max(0, 1 - Math.abs(error()) / Math.PI);
  }

  function nudge(delta) {
    if (!settled) target += delta;
  }

  function update(dt) {
    if (settled) return;
    const diff = target - angle;
    const step = Math.max(-MAX_TURN_RATE * dt, Math.min(MAX_TURN_RATE * dt, diff));
    angle += step;
    if (Math.abs(error()) < SETTLE_TOLERANCE) {
      holdTime += dt;
      if (holdTime >= SETTLE_HOLD_SECONDS) settled = true;
    } else {
      holdTime = 0;
    }
  }

  function snap(dt) {
    const diff = wrapAngle(SOLUTION_ANGLE - angle);
    angle += diff * Math.min(1, dt * 2.2);
    return Math.abs(wrapAngle(SOLUTION_ANGLE - angle)) < 0.002;
  }

  function reset() {
    angle = SOLUTION_ANGLE + START_OFFSET;
    target = angle;
    holdTime = 0;
    settled = false;
  }

  return {
    nudge,
    update,
    snap,
    reset,
    error,
    progress,
    get angle() {
      return angle;
    },
    get settled() {
      return settled;
    },
  };
}
