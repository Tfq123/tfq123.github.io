// Every sound is made here, there are no audio files. It starts off: the button
// in the header turns it on, and the browser only allows it after a click anyway.
import { clamp } from './content.js';

const NOTES = [0, 3, 5, 7, 10, 12, 3, 0]; // one per stop, all from the same scale
const PLATE = [[1, 1, 2.1], [1.58, .6, 1.6], [2.24, .5, 1.3], [2.92, .32, 1], [3.76, .22, .7], [5.1, .14, .45]]; // how a metal plate rings: pitch, level, seconds
const pitch = (note) => 2 ** (note / 12);

export function synth(ctx) {
  const gain = (v, ...to) => { const g = ctx.createGain(); g.gain.value = v; to.forEach((n) => g.connect(n)); return g; };
  const filter = (type, f, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const osc = (type, f, to, from = 0, until) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(from); if (until) o.stop(until); return o; };
  const near = (param, v, time = .06) => param.setTargetAtTime(v, ctx.currentTime, time);
  const ping = (param, t, peak, decay) => { param.setValueAtTime(0, t); param.linearRampToValueAtTime(peak, t + .004); param.exponentialRampToValueAtTime(.0001, t + decay); };

  const hiss = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), h = hiss.getChannelData(0);
  for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;
  const noise = (to, from = 0, until) => { const n = ctx.createBufferSource(); n.buffer = hiss; n.loop = true; n.connect(to); n.start(from, Math.random()); if (until) n.stop(until); return n; };

  const out = gain(0, ctx.destination), limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -12; limit.ratio.value = 12; limit.attack.value = .002; limit.release.value = .2; limit.connect(out);
  // a big dark room
  const room = ctx.createConvolver(), size = Math.floor(ctx.sampleRate * 2.6), air = ctx.createBuffer(2, size, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = air.getChannelData(c); let low = 0; for (let i = 0; i < size; i++) { low += (Math.random() * 2 - 1 - low) * .22; d[i] = low * (1 - i / size) ** 3; } }
  room.buffer = air; room.connect(gain(.7, limit));

  // the metal: a low hum with a few high notes that come and go
  const bed = gain(0, limit, gain(.35, room)), body = filter('lowpass', 240, .8, bed), hum = [];
  for (const [type, f, v] of [['sawtooth', 55, .26], ['sawtooth', 55.23, .26], ['triangle', 109.8, .34], ['sine', 164.8, .1]]) hum.push([osc(type, f, gain(v, body)), f]);
  [[297, .031, .07], [491, .022, .11], [731, .014, .083]].forEach(([f, v, slow]) => { const g = gain(v, bed); hum.push([osc('sine', f, g), f]); osc('sine', slow, gain(v, g.gain)); });
  // the rush of air while the metal goes through
  const rush = gain(0, limit, gain(.4, room)), rushA = filter('bandpass', 400, 2.5, rush), rushB = filter('bandpass', 700, 7, rush);
  noise(rushA); noise(rushB);
  // the divider of Stealth
  const side = ctx.createStereoPanner(), slide = gain(0, side), slideTone = filter('bandpass', 900, 3, slide);
  side.connect(limit); side.connect(gain(.25, room)); noise(slideTone);

  let was = null, ticked = 0;
  return {
    level(v) { near(out.gain, v, v ? .02 : .05); },
    frame({ metal, dive, speed, here, divider, dt }) {
      const go = clamp(speed / .9), note = pitch(metal > .5 ? NOTES[here] : 0);
      near(bed.gain, .02 + metal * .11); near(body.frequency, 240 + dive * 1100 + go * 260);
      hum.forEach(([o, f]) => near(o.frequency, f * note, .5));
      near(rush.gain, dive * go * .42, .04); near(rushA.frequency, 260 + dive * 1900); near(rushB.frequency, 480 + dive * 3400);
      const v = divider === null || was === null ? 0 : Math.abs(divider - was) / Math.max(dt, .001); was = divider;
      near(slide.gain, Math.min(1, v * 1.1) * .3); if (divider !== null) { near(slideTone.frequency, 600 + clamp(divider) * 1500); near(side.pan, clamp(divider) * 1.4 - .7); }
    },
    // the blow: a deep drop, a crack and the plate ringing
    hit(power, at = 0, cuts = false) {
      const t = ctx.currentTime + .004, root = 220 * pitch(NOTES[at] ?? 0), full = power > .9;
      const low = gain(0, limit), drop = osc('sine', 150, low, t, t + 1.1);
      drop.frequency.setValueAtTime(full ? 170 : 130, t); drop.frequency.exponentialRampToValueAtTime(43, t + .28); ping(low.gain, t, .85 * power, full ? 1 : .4);
      const crack = gain(0, limit, room); noise(filter('lowpass', full ? 3800 : 1800, .7, crack), t, t + .3); ping(crack.gain, t, .34 * power, full ? .2 : .09);
      const ring = gain(power, gain(.5, limit), room);
      PLATE.forEach(([k, v, long]) => { const g = gain(0, ring), end = long * (full ? 1 : .55); osc('sine', root * k * (1 + (Math.random() - .5) * .006), g, t, t + end + .05); ping(g.gain, t, v * .085, end); });
      // the three quick cuts of the picture
      if (cuts) [.21, .42].forEach((d, i) => { const g = gain(0, limit, gain(.3, room)); osc('square', root * (i ? 3 : 4), filter('bandpass', 1700, 1.5, g), t + d, t + d + .08); ping(g.gain, t + d, .07, .06); });
    },
    tick() {
      if (ctx.currentTime - ticked < .045) return; ticked = ctx.currentTime;
      const g = gain(0, limit); osc('sine', 2300, g, ticked, ticked + .04); ping(g.gain, ticked, .022, .03);
    },
  };
}

const Context = window.AudioContext || window.webkitAudioContext;
let ctx, fx, on = false, resting, notch = -1;
const awake = () => on && fx && ctx.state === 'running';

const button = document.createElement('button');
button.type = 'button'; button.id = 'sound';
button.innerHTML = '<span class="name"><span lang="en">Sound</span><span lang="es">Sonido</span></span><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
if (Context) document.getElementById('lang').before(button);
const show = () => { button.setAttribute('aria-pressed', on); button.classList.toggle('live', !!awake()); };

function wake() {
  if (!ctx) { ctx = new Context(); fx = synth(ctx); ctx.onstatechange = show; }
  clearTimeout(resting); fx.level(.75);
  return ctx.resume();
}
function rest() { if (!ctx) return; fx.level(0); clearTimeout(resting); resting = setTimeout(() => ctx.suspend(), 350); }

button.onclick = () => {
  // someone who left it on last time hears nothing until the first click: that click must not turn it off
  on = !awake();
  try { localStorage.setItem('sound', on ? 'on' : 'off'); } catch { /* blocked */ }
  if (on) wake().then(() => { if (awake()) fx.hit(.5, 0); }); else rest();
  show();
};
try { on = localStorage.getItem('sound') === 'on'; } catch { /* blocked */ }
show();
const first = (e) => { if (on && !button.contains(e.target) && !document.hidden && ctx?.state !== 'running') wake(); };
for (const type of ['pointerup', 'keydown']) addEventListener(type, first);
document.addEventListener('visibilitychange', () => { if (!ctx || !on) return; if (document.hidden) rest(); else wake(); });

export const sound = {
  frame(now) {
    const step = Math.round(now.at * 8), moved = step !== notch; notch = step;
    if (!awake()) return;
    fx.frame(now); if (moved) fx.tick();
  },
  hit(...a) { if (awake()) fx.hit(...a); },
};
