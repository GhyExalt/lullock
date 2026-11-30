// The closing breathing cue: slow breaths in and out, a circle that swells
// and settles with them, and a goodnight line after a few rounds. It loops
// gently — there is no end screen, only the breath.

const PHASES = [
  { name: "inhale", seconds: 4, words: "breathe in\u2026", from: 1, to: 1.4, tone: "in" },
  { name: "hold", seconds: 1, words: "hold\u2026", from: 1.4, to: 1.4, tone: null },
  { name: "exhale", seconds: 6, words: "breathe out\u2026", from: 1.4, to: 1, tone: "out" },
  { name: "rest", seconds: 1, words: "rest\u2026", from: 1, to: 1, tone: null },
];

function smooth(t) {
  return t * t * (3 - 2 * t);
}

export function createBreath(elements, sound) {
  let phaseIndex = 0;
  let phaseTime = 0;
  let breaths = 0;
  let running = false;
  let goodnightShown = false;

  function phase() {
    return PHASES[phaseIndex];
  }

  function applyPhase() {
    const p = phase();
    elements.words.textContent = p.words;
    if (p.tone === "in") sound.breatheIn(p.seconds);
    if (p.tone === "out") sound.breatheOut(p.seconds);
  }

  function start() {
    elements.panel.hidden = false;
    elements.goodnight.hidden = true;
    phaseIndex = 0;
    phaseTime = 0;
    breaths = 0;
    running = true;
    goodnightShown = false;
    applyPhase();
  }

  function stop() {
    elements.panel.hidden = true;
    running = false;
  }

  function update(dt) {
    if (!running) return { phase: "", t: 0 };
    phaseTime += dt;
    const p = phase();
    if (phaseTime >= p.seconds) {
      phaseTime -= p.seconds;
      phaseIndex = (phaseIndex + 1) % PHASES.length;
      if (phaseIndex === 0) {
        breaths += 1;
        if (breaths >= 4 && !goodnightShown) {
          elements.goodnight.hidden = false;
          goodnightShown = true;
        }
      }
      applyPhase();
    }
    const current = phase();
    const t = Math.min(1, phaseTime / current.seconds);
    const eased = smooth(t);
    const scale = current.from + (current.to - current.from) * eased;
    elements.circle.style.transform = `scale(${scale.toFixed(3)})`;
    return { phase: current.name, t };
  }

  return {
    start,
    stop,
    update,
    get breaths() {
      return breaths;
    },
  };
}
