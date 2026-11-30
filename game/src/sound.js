// Soft WebAudio, generated, no files: a low pad that quiets as the night
// deepens, a chime when the ring settles, and a tone that rises and falls
// with the breath. Everything starts on a player gesture.

export function createSound() {
  let ctx = null;
  let master = null;
  let breathOsc = null;
  let breathGain = null;
  let muted = false;
  let lastLevel = 0.5;

  function ensure() {
    if (ctx) {
      if (ctx.state === "suspended") void ctx.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);

    const padGain = ctx.createGain();
    padGain.gain.value = 0.5;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = "lowpass";
    lowpass.frequency.value = 500;
    padGain.connect(lowpass);
    lowpass.connect(master);

    const voices = [
      { type: "sine", freq: 110.0, gain: 0.05 },
      { type: "sine", freq: 164.81, gain: 0.04 },
      { type: "triangle", freq: 220.0, gain: 0.015 },
    ];
    for (const voice of voices) {
      const osc = ctx.createOscillator();
      osc.type = voice.type;
      osc.frequency.value = voice.freq;
      const g = ctx.createGain();
      g.gain.value = voice.gain;
      osc.connect(g);
      g.connect(padGain);
      osc.start();
    }

    const lfo = ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.12;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    lfo.start();

    breathOsc = ctx.createOscillator();
    breathOsc.type = "sine";
    breathOsc.frequency.value = 196.0;
    breathGain = ctx.createGain();
    breathGain.gain.value = 0;
    breathOsc.connect(breathGain);
    breathGain.connect(master);
    breathOsc.start();

    setQuiet(lastLevel);
  }

  function setQuiet(level) {
    lastLevel = level;
    if (!ctx || !master) return;
    const target = muted ? 0 : 0.5 * level;
    master.gain.setTargetAtTime(target, ctx.currentTime, 0.6);
  }

  function chime() {
    if (!ctx || !master) return;
    const notes = [659.25, 830.61, 987.77];
    notes.forEach((freq, i) => {
      const start = ctx.currentTime + i * 0.14;
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, start);
      g.gain.linearRampToValueAtTime(0.1, start + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 2.8);
      osc.connect(g);
      g.connect(master);
      osc.start(start);
      osc.stop(start + 3);
    });
  }

  function breatheIn(seconds) {
    if (!ctx || !breathOsc || !breathGain) return;
    const now = ctx.currentTime;
    breathOsc.frequency.cancelScheduledValues(now);
    breathOsc.frequency.setValueAtTime(breathOsc.frequency.value, now);
    breathOsc.frequency.linearRampToValueAtTime(262.0, now + seconds);
    breathGain.gain.setTargetAtTime(0.06, now, 0.8);
  }

  function breatheOut(seconds) {
    if (!ctx || !breathOsc || !breathGain) return;
    const now = ctx.currentTime;
    breathOsc.frequency.cancelScheduledValues(now);
    breathOsc.frequency.setValueAtTime(breathOsc.frequency.value, now);
    breathOsc.frequency.linearRampToValueAtTime(196.0, now + seconds);
    breathGain.gain.setTargetAtTime(0.04, now, 0.8);
  }

  function toggleMute() {
    muted = !muted;
    setQuiet(lastLevel);
    return muted;
  }

  return {
    ensure,
    setQuiet,
    chime,
    breatheIn,
    breatheOut,
    toggleMute,
    get muted() {
      return muted;
    },
  };
}
