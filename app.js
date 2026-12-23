// Each project is one big flat screen with its footage and nothing on top.
// The liquid metal belongs to the opening, the about and the contact. Between two
// projects it only bursts through the screen, covers everything and is gone.
import { PROJECTS, LAST, ABOUT, stage, canvas, run, clamp, smooth, mix, isSmall, reduced } from './content.js';
import { sound } from './sound.js';

/* ---------- content of this version: big numbers on the right ---------- */

const t = (en, es) => `<span lang="en">${en}</span><span lang="es">${es}</span>`;
const STATS = [
  [[60, ' s', t('longest run', 'la corrida más larga')], [200, '%', t('zoom, he tries that too', 'de zoom, también lo prueba')], [0, '', t('accounts needed', 'cuentas necesarias')]],
  [[144, ' FPS', t('up from 50 on the Wii', 'contra 50 en la Wii')], [8, 'x', t('the resolution, at most', 'de resolución, como máximo')], [0, '', t('emulators', 'emuladores')]],
  [[60, ' fps', t('up from 30 on the PSP', 'contra 30 en la PSP')], [4, 'x', t('the resolution, at most', 'de resolución, como máximo')], [0, '', t('emulators', 'emuladores')]],
  [[300, ' ms', t('slide, same as Steam', 'de animación, igual que Steam')], [3, '', t('mod loaders', 'loaders de mods')]],
  [[6, '', t('apps that never see it', 'apps que no lo ven')], [0, '', t('accounts needed', 'cuentas necesarias')]],
];
const panels = [...document.querySelectorAll('.panel')];
STATS.forEach((s, i) => {
  panels[i + 1].querySelector('.show').outerHTML = `<ul class="stats">${s.map(([n, unit, label]) => `<li><b data-n="${n}" data-u="${unit}">${n}${unit}</b><span>${label}</span></li>`).join('')}</ul>`;
});
document.head.insertAdjacentHTML('beforeend', `<style>
  .stats { list-style: none; padding: 0; display: grid; gap: 1.1rem; min-width: 11rem; }
  .stats b { display: block; font-weight: 400; font-size: clamp(2rem, 3.4vw, 3.4rem); line-height: 1; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
  .stats li > span { color: #b5b5b5; font-size: .9375rem; }
  .text p, .side, .mail { color: #b5b5b5; }
  .about .text { max-width: 33rem; } .about .text .lead { color: #fff; margin: 0; max-width: 17em; } .about .text p + p { max-width: 29rem; }
  .about dl { width: min(25rem, 32vw); line-height: 1.4; } .about dl > div { padding: 10px 0; border-top: 1px solid #333; } .about dd { text-wrap: balance; }
  @media (max-width: 860px) { .about dl { width: 100%; } .about dl > div { padding: 7px 0; } }
  .lead { font-size: clamp(1.6rem, 2.6vw, 2.6rem); }
  @media (max-width: 860px) { .stats { order: -1; display: flex; gap: 1.6rem; } .stats b { font-size: 1.75rem; } .stats li > span { font-size: .8125rem; line-height: 1.3; display: block; margin-top: 4px; } }
</style>`);
function countUp(panel) {
  panel.querySelectorAll('b[data-n]').forEach((b) => {
    const n = +b.dataset.n, start = performance.now(), run = b.run = {};
    if (reduced || !n) return;
    (function step(now) {
      if (b.run !== run) return;
      const k = clamp((now - start) / 900);
      b.textContent = Math.round(n * (1 - Math.pow(1 - k, 4))) + b.dataset.u;
      if (k < 1) requestAnimationFrame(step);
    })(start);
  });
}

/* ---------- our own scrollbar: a ruler that bulges where you are ---------- */

document.head.insertAdjacentHTML('beforeend', `<style>
  html { scrollbar-width: none; } html::-webkit-scrollbar { display: none; }
  #rail { position: fixed; z-index: 8; right: 0; top: 50%; translate: 0 -50%; width: 44px; height: min(46svh, 440px); padding: 0; cursor: grab; touch-action: none; user-select: none; }
  #rail.held { cursor: grabbing; }
  #rail i { position: absolute; right: 12px; width: 30px; height: 1px; background: #fff; transform-origin: right; pointer-events: none; }
  #rail b { position: absolute; right: 12px; top: 0; width: 30px; height: 3px; margin-top: -1.5px; background: #fff; pointer-events: none; }
  #rail em { position: absolute; right: 50px; top: 0; translate: 0 -50%; padding: 3px 9px; background: #000; font-style: normal; font-size: .875rem; white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity .15s; }
  #rail:hover em, #rail.held em, #rail:focus-visible em { opacity: 1; }
  @media (max-width: 860px) { #rail { width: 26px; height: 34svh; top: 42%; } #rail i, #rail b { right: 5px; width: 14px; } #rail em { right: 30px; } }
</style>`);
const names = [t('Start', 'Inicio'), ...PROJECTS.map((p) => p.name), t('About', 'Sobre mí'), t('Contact', 'Contacto')];
const rail = document.createElement('div');
rail.id = 'rail'; rail.tabIndex = 0;
for (const [k, v] of Object.entries({ role: 'scrollbar', 'aria-controls': 'track', 'aria-orientation': 'vertical', 'aria-valuemin': 0, 'aria-valuemax': LAST, 'aria-label': 'Scroll' })) rail.setAttribute(k, v);
const STEPS = 5, lines = Array.from({ length: LAST * STEPS + 1 }, (_, i) => {
  const el = document.createElement('i'); el.style.top = `${i / (LAST * STEPS) * 100}%`; rail.append(el); return el;
});
const thumb = rail.appendChild(document.createElement('b')), tag = rail.appendChild(document.createElement('em'));
document.body.append(rail);
const scrollMax = () => document.getElementById('track').offsetHeight - innerHeight;
const toBeat = (i) => scrollTo({ top: scrollMax() * clamp(i, 0, LAST) / LAST, behavior: reduced ? 'instant' : 'smooth' });
const beatAt = (e) => { const box = rail.getBoundingClientRect(); return clamp((e.clientY - box.top) / box.height) * LAST; };
let held = null, tagged = -1, railAt = -1, railSpeed = -1;
function label(i, at) { if (i !== tagged) { tagged = i; tag.innerHTML = names[i]; } tag.style.top = `${at / LAST * 100}%`; }
rail.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); rail.setPointerCapture(e.pointerId); held = { y: e.clientY, moved: false }; rail.classList.add('held'); });
rail.addEventListener('pointermove', (e) => {
  const at = beatAt(e); label(Math.round(at), at);
  if (held && (held.moved ||= Math.abs(e.clientY - held.y) > 3)) scrollTo({ top: scrollMax() * at / LAST, behavior: 'instant' });
});
const release = (e) => { if (!held) return; held = null; rail.classList.remove('held'); toBeat(Math.round(beatAt(e))); };
rail.addEventListener('pointerup', release); rail.addEventListener('pointercancel', release);
rail.addEventListener('keydown', (e) => {
  const now = Math.round(scrollY / scrollMax() * LAST), to = { ArrowDown: now + 1, ArrowUp: now - 1, PageDown: now + 1, PageUp: now - 1, Home: 0, End: LAST }[e.key];
  if (to !== undefined) { e.preventDefault(); toBeat(to); }
});
function drawRail(p, speed) {
  const at = clamp(p, 0, LAST), fast = Math.min(1, speed / 2.5);
  if (Math.abs(at - railAt) < .0005 && Math.abs(fast - railSpeed) < .002) return;
  railAt = at; railSpeed = fast;
  lines.forEach((el, i) => {
    const d = i / STEPS - at, near = Math.exp(-d * d / (.12 + fast * .5)), main = i % STEPS === 0;
    el.style.transform = `scaleX(${(main ? .4 : .16) + near * (.45 + fast * .1)})`; el.style.opacity = (main ? .6 : .28) + near * .4;
  });
  thumb.style.top = `${at / LAST * 100}%`; thumb.style.transform = `scaleY(${1 + fast * 5})`;
  const i = Math.round(at);
  if (+rail.getAttribute('aria-valuenow') !== i || !rail.hasAttribute('aria-valuenow')) {
    rail.setAttribute('aria-valuenow', i); const s = document.createElement('div'); s.innerHTML = names[i];
    rail.setAttribute('aria-valuetext', (s.querySelector(`[lang="${document.documentElement.lang}"]`) || s).textContent);
  }
  if (!held && !rail.matches(':hover')) label(i, at);
}

/* ---------- WebGL ---------- */

const cv = canvas();
const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
function plain(why) { // no 3D here: show the content as a normal page
  document.body.classList.add('plain');
  PROJECTS.forEach((p, i) => panels[i + 1].insertAdjacentHTML('afterbegin', `<img src="${p.img}" alt="" loading="lazy">`));
  throw new Error(why);
}
if (!gl) plain('WebGL 2 is not available');
const HDR = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');

const VERT = `#version 300 es
in vec2 a; out vec2 vUv; void main(){ vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;
const HEAD = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o;`;

const SCENE = HEAD + `
uniform vec2 uSize, uMouse; uniform float uTime, uUp, uDolly, uBurst, uSpike, uBand, uSlot, uGrow, uSweep, uSmall, uFull, uCut;
uniform vec4 uForm;               // swell, ripple, twist, stretch
uniform vec3 uTintA, uTintB; uniform vec4 uWordA, uWordB, uWordC; // opacity, scale, height, width
uniform mat3 uTilt; uniform vec2 uHalf; uniform vec3 uAt, uShape; // screen: half size, place, and the shape of each picture
uniform sampler2D uShot0, uShot1, uShot2, uTextA, uTextB, uTextC;

mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k){ float h = clamp(.5 + .5 * (b - a) / k, 0., 1.); return mix(b, a, h) - k * h * (1. - h); }

float map(vec3 p){
  p /= uGrow;
  vec3 q = p;
  // one drop leans towards the pointer
  float d0 = length(q - vec3(uMouse * vec2(1.25, -.85), .55)) - .3;
  p.xy *= rot(uTime * .16 + uForm.z * .4); p.xz *= rot(uTime * .23);
  p.yz *= rot(p.x * uForm.z * .55);
  p.x /= uForm.w;
  float d = length(p) - (.86 - uBurst * .4), far = .4 + uForm.x + uBurst * 1.5;
  for (int i = 0; i < 4; i++) {
    float f = float(i) * 1.7;
    vec3 c = vec3(sin(uTime * .61 + f), cos(uTime * .53 + f * 1.3), sin(uTime * .47 + f * 2.7)) * far;
    d = smin(d, length(p - c) - (.44 - float(i) * .05), .5);
  }
  d = smin(d, d0, .6);
  d += uForm.y * sin(p.x * 3.1 + uTime * .9) * sin(p.y * 2.7 - uTime * .7) * sin(p.z * 2.9 + uTime * .8);
  // a hit raises spikes, like metal under a magnet
  if (uSpike > .01) { vec3 s = sin(p * 6.5 + uTime); d -= uSpike * .34 * pow(max(s.x * s.y * s.z, 0.), .8); }
  return d * .58 * uGrow;
}

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 shot(float id, vec2 uv){
  float k = mod(id, 3.), a = (k < .5 ? uShape.x : k < 1.5 ? uShape.y : uShape.z) / 1.7778;
  uv = (uv - .5) * vec2(min(1., 1. / a), min(1., a)) + .5; // fill the frame without stretching
  return pow((k < .5 ? textureLod(uShot0, uv, 0.) : k < 1.5 ? textureLod(uShot1, uv, 0.) : textureLod(uShot2, uv, 0.)).rgb, vec3(2.2));
}
// distance to the screen, and its picture in c
float screen(vec3 ro, vec3 rd, out vec3 c, out vec2 q){
  c = vec3(0.); q = vec2(9.);
  if (uBand < .01) return -1.;
  ro = uTilt * (ro - uAt); rd = uTilt * rd;
  float t = -ro.z / rd.z; if (t < .02) return -1.;
  vec2 size = uHalf * vec2(mix(1.25, 1., uBand), uBand);
  q = (ro.xy + rd.xy * t) / size;
  if (max(abs(q.x), abs(q.y)) > 1.) return -1.;
  float slow = 1. + .025 * sin(uTime * .35);
  c = ro.z > 0. ? shot(uSlot, vec2(q.x, -q.y) / slow * .5 + .5) * .92 : vec3(.01);
  c += exp(-pow((q.x + q.y * .35 - uSweep * 1.6) * 5., 2.)) * .05; // the passing light, on the glass
  c += (1. - uBand) * 1.6;
  return t;
}
// a black studio: long lights, two of them coloured, and one that sweeps by
vec3 room(vec3 r){
  float top = smoothstep(.5, .56, r.y) * smoothstep(.97, .9, r.y) * smoothstep(.72, .62, abs(r.x)) * smoothstep(.08, .14, abs(fract(r.x * 2.2 + .5) - .5));
  float left = smoothstep(.1, 0., abs(r.x + .74 + r.y * .15) - .045) * smoothstep(.85, .5, abs(r.y));
  float right = smoothstep(.08, 0., abs(r.x - .78 + r.y * .1) - .035) * smoothstep(.95, .4, abs(r.y));
  float sweep = smoothstep(.13, 0., abs(r.x * .8 + r.y * .6 - uSweep) - .03);
  float low = smoothstep(-.35, -1., r.y);
  return vec3(1.25) * top + uTintA * left * 2.3 + uTintB * right * 2.3 + vec3(2.4) * sweep + mix(uTintB, uTintA, r.x * .5 + .5) * low * .09;
}
float word(sampler2D s, vec4 w, vec2 uv){
  if (w.x < .01) return 0.;
  vec2 q = vec2(uv.x / w.w, (uv.y - w.z) / w.w) / w.y;
  q = vec2(q.x * .5 + .5, .5 - q.y * 2.);
  if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) return 0.;
  return texture(s, q).r * w.x;
}
void main(){
  vec2 uv = (gl_FragCoord.xy * 2. - uSize) / uSize.y;
  vec2 c2 = uv - vec2(0., uUp);
  // light out of focus behind everything
  float breath = .85 + .15 * sin(uTime * .8);
  vec3 col = uTintA * exp(-dot(c2 - vec2(-.75, -.15), c2 - vec2(-.75, -.15)) * 2.6) * .016 * breath
           + uTintB * exp(-dot(c2 - vec2(.8, .2), c2 - vec2(.8, .2)) * 2.6) * .018 * breath;
  vec3 ro = vec3(0., 0., uDolly), rd = normalize(vec3(c2 * (uSmall > .5 ? 1.75 : 1.), -2.55));
  vec3 bc; vec2 q; float tb = screen(ro, rd, bc, q);
  // the screen lights the dark around it with its own colours
  if (uBand > .01 && tb < 0.) {
    vec2 out_ = max(abs(q) - 1., 0.) * uHalf; vec3 spill = vec3(0.);
    for (int i = 0; i < 6; i++) { vec2 j = vec2(hash(gl_FragCoord.xy + float(i)), hash(gl_FragCoord.yx + float(i) * 7.)) - .5;
      spill += shot(uSlot, clamp(vec2(q.x, -q.y) * .5 + .5 + j * .5, .04, .96)); }
    col += spill / 6. * exp(-length(out_) * 2.4) * .055 * uBand;
  }
  float w = max(word(uTextA, uWordA, c2), max(word(uTextB, uWordB, c2), word(uTextC, uWordC, c2)));
  if (uFull > .01) {
    vec2 s = uv / max(uSize.x / uSize.y / 1.7778, 1.) / vec2(1.7778, 1.);
    col += shot(uCut, vec2(s.x * .5 + .5, .5 - s.y * .5)) * uFull;
  }
  col = mix(col, vec3(.95), w);

  // only march near the metal
  float R = (2.1 + uBurst * 1.6 + uForm.x * .6) * uGrow, b = dot(ro, rd), h = b * b - dot(ro, ro) + R * R;
  float t = 1e3; bool hit = false; float near = 1.;
  if (h > 0. && uGrow > .02) {
    h = sqrt(h); t = max(.05, -b - h); float end = -b + h;
    for (int i = 0; i < 72; i++) { float d = map(ro + rd * t); near = min(near, d / t); if (d < .0016 * t) { hit = true; break; } t += d; if (t > end) break; }
  }
  if (hit) {
    vec3 p = ro + rd * t; vec2 e = vec2(.003, -.003);
    vec3 n = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
    vec3 r = reflect(rd, n), rc;
    float fres = pow(1. - max(dot(n, -rd), 0.), 4.);
    vec3 m = room(r);
    m.r = mix(m.r, room(normalize(r + n * .05)).r, .8); m.b = mix(m.b, room(normalize(r - n * .05)).b, .8);
    // the footage, bent by the metal
    vec2 rq; float hitBand = screen(p + n * .02, r, rc, rq);
    if (hitBand > 0.) m = m * .45 + rc * 1.7 * uBand;
    m = m * mix(.8, 1.1, fres) + fres * mix(uTintB, uTintA, n.x * .5 + .5) * .3 + .004;
    float soft = smoothstep(0., .12, dot(n, -rd));
    m = mix(m, abs(vec3(.95) - min(m, 1.)), w); // letters flip where they cross the metal
    col = mix(col, m, soft);
  }
  if (tb > 0. && (tb < t || !hit)) col = mix(bc, abs(vec3(.95) - min(bc, 1.)), w * .999);
  o = vec4(max(col, 0.), 1.);
}`;

const BRIGHT = HEAD + `uniform sampler2D uTex; uniform vec2 uPx;
void main(){ vec3 c = vec3(0.); for (int x = -1; x < 2; x += 2) for (int y = -1; y < 2; y += 2) c += min(texture(uTex, vUv + vec2(x, y) * uPx).rgb, 4.);
  c *= .25; float l = max(c.r, max(c.g, c.b)); o = vec4(c * smoothstep(1., 2.1, l), 1.); }`;
const BLUR = HEAD + `uniform sampler2D uTex; uniform vec2 uDir;
void main(){ vec3 c = texture(uTex, vUv).rgb * .1964; 
  c += (texture(uTex, vUv + uDir * 1.41).rgb + texture(uTex, vUv - uDir * 1.41).rgb) * .2969;
  c += (texture(uTex, vUv + uDir * 3.29).rgb + texture(uTex, vUv - uDir * 3.29).rgb) * .0945;
  c += (texture(uTex, vUv + uDir * 5.18).rgb + texture(uTex, vUv - uDir * 5.18).rgb) * .0104; o = vec4(c, 1.); }`;

const FINAL = HEAD + `
uniform sampler2D uTex, uGlow, uStreak, uGlyphs; uniform vec2 uSize, uShake; uniform float uTime, uUp, uZoom, uFlash, uShock, uShockAmp, uSplit, uCode, uCell, uTile, uNeg, uBars, uLens, uExpose;
uniform vec3 uTintA, uTintB;
float noise(vec2 p);
float mark(vec2 p, float k){ // six small signs, drawn in a square cell
  vec2 q = abs(p - .5); float box = step(max(q.x, q.y), .42);
  if (k < 1.) return box;
  if (k < 2.) return box * step(.09, abs(p.x - p.y));
  if (k < 3.) return smoothstep(.06, .03, abs(length(p - .5) - .3));
  if (k < 4.) return step(min(q.x, q.y), .07) * box;
  if (k < 5.) return box * step(.3, max(q.x, q.y));
  return step(length(p - .5), .17);
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
void main(){
  float asp = uSize.x / uSize.y; vec2 mid = vec2(.5, .5 + uUp * .5), uv = vUv + uShake;
  vec2 d = (uv - mid) * vec2(asp, 1.); uv += (uv - mid) * dot(d, d) * uLens; float len = length(d) + 1e-4;
  float ring = exp(-pow((len - uShock) / .07, 2.)) * uShockAmp;
  uv -= d / len / vec2(asp, 1.) * ring * .09;
  // columns slip up and down when it hits
  float column = floor(uv.x * 46.), slip = step(.55, hash(vec2(column, floor(uTime * 14.)))) * uBars;
  uv.y += (hash(vec2(column, 3.)) - .5) * slip * .22;
  // streaks towards the middle while the camera dives, colours pulled apart
  vec3 c = vec3(0.); vec2 to = mid - uv; float j = hash(gl_FragCoord.xy) ;
  for (int i = 0; i < 9; i++) {
    float k = (float(i) + j) / 9. * uZoom; vec2 s = uv + to * k, ca = (uv - mid) * uSplit * (.4 + float(i) / 9.) + vec2(slip * .012, 0.);
    c += vec3(texture(uTex, s + ca).r, texture(uTex, s).g, texture(uTex, s - ca).b);
  }
  c /= 9.;
  vec3 glow = texture(uGlow, uv).rgb, streak = texture(uStreak, uv).rgb;
  c += glow * .34 + streak * (.2 + uFlash * 1.1);
  c += ring * .35 * mix(uTintB, uTintA, uv.x);

  // characters that light up where the picture is bright
  vec2 cell = floor(gl_FragCoord.xy / uCell), in_ = fract(gl_FragCoord.xy / uCell);
  vec2 at = (cell + .5) * uCell / uSize;
  vec3 gc = texture(uGlow, at).rgb; float lum = max(gc.r, max(gc.g, gc.b));
  float pick = floor(hash(cell + floor(uTime * 5. + hash(cell) * 9.)) * 12.);
  float ch = texture(uGlyphs, vec2((pick + in_.x) / 12., 1. - in_.y)).r;
  float on = smoothstep(.06, .5, lum) * (.1 + uCode) * step(.25, hash(cell * 1.7));
  c += ch * on * (gc / (lum + .05) * .7 + .5);

  // the picture breaks into a mosaic of signs and comes back together
  if (uTile > .003) {
    float size = uCell * 1.45; vec2 id = floor(gl_FragCoord.xy / size), p = fract(gl_FragCoord.xy / size);
    float order = noise(id / vec2(11., 5.) + 4.) * .75 + hash(id) * .25;
    if (order < uTile) {
      vec3 tc = texture(uTex, (id + .5) * size / uSize).rgb * 1.15 + texture(uGlow, (id + .5) * size / uSize).rgb * .3;
      float l = dot(tc, vec3(.3, .59, .11));
      float k = l > .42 ? floor(hash(id + 7.) * 2.) : 2. + floor(hash(id + floor(uTime * 6.)) * 4.);
      c = tc * mark(p, k) * (l > .42 ? 1.1 : 2.2);
    }
  }

  // the flash: a line of light across the screen, then everything lifts
  float y = abs(vUv.y - mid.y), x = abs(vUv.x - .5);
  c += uFlash * uFlash * (exp(-y * 90.) * 2.2 + exp(-y * 9.) * .5 * exp(-x * 1.5)) * mix(vec3(1.), mix(uTintA, uTintB, vUv.x), .45);
  c += uFlash * .1;

  c = c / (1. + c * .22) * uExpose;
  c = pow(max(c, 0.), vec3(.4545));
  c = mix(c, 1. - c, uNeg);
  c *= .93 + .07 * sin(gl_FragCoord.y * 2.1); // screen lines
  c *= 1. - .42 * pow(length((vUv - .5) * vec2(1.05, 1.1)), 2.2) * 1.6;
  // keep the bottom corners calm for the words
  c *= mix(.32, 1., smoothstep(0., .42, vUv.y + (.5 - abs(vUv.x - .5)) * .55));
  c += (hash(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * .055;
  o = vec4(c, 1.);
}`;

function program(frag) {
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) plain(gl.getShaderInfoLog(s));
    gl.attachShader(pr, s);
  }
  gl.bindAttribLocation(pr, 0, 'a'); gl.linkProgram(pr);
  const U = {};
  for (let i = 0; i < gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS); i++) { const { name } = gl.getActiveUniform(pr, i); U[name] = gl.getUniformLocation(pr, name); }
  return { pr, U };
}
const P = { scene: program(SCENE), bright: program(BRIGHT), blur: program(BLUR), final: program(FINAL) };
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

function texture() {
  const tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tx);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 20, 20, 255]));
  return tx;
}
const upload = (tx, src) => { gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); };
function picture(url) { const tx = texture(), im = new Image(); tx.shape = 1.7778; im.onload = () => { upload(tx, im); tx.shape = im.naturalWidth / im.naturalHeight; }; im.src = url; return tx; }
const bindTex = (U, name, tx, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tx); gl.uniform1i(U[name], unit); };

function target() { const tx = texture(), fb = gl.createFramebuffer(); return { tx, fb, w: 1, h: 1 }; }
function fitTarget(T, w, h) {
  T.w = Math.max(1, Math.round(w)); T.h = Math.max(1, Math.round(h));
  gl.bindTexture(gl.TEXTURE_2D, T.tx);
  if (HDR) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, T.w, T.h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, T.w, T.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, T.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.tx, 0);
}
const into = (T) => { gl.bindFramebuffer(gl.FRAMEBUFFER, T ? T.fb : null); gl.viewport(0, 0, T ? T.w : cv.width, T ? T.h : cv.height); };
const fill = () => gl.drawArrays(gl.TRIANGLES, 0, 3);
const scene = target(), glowA = target(), glowB = target(), lineA = target(), lineB = target();

/* ---------- pictures, words, characters ---------- */

const shots = PROJECTS.map((p) => ({
  tx: [picture(p.img), picture(`img/${p.extra[0]}.webp`), picture(p.extra[1] ? `img/${p.extra[1]}.webp` : p.img)],
  video: null, src: p.video,
}));
function play(i, on) {
  const s = shots[i]; if (!s.src || reduced) return;
  if (on && !s.video) s.video = Object.assign(document.createElement('video'), { src: s.src, muted: true, loop: true, playsInline: true });
  if (!s.video) return;
  if (on) { if (s.video.paused) s.video.play().catch(() => {}); if (s.video.readyState > 2) { upload(s.tx[0], s.video); s.tx[0].shape = s.video.videoWidth / s.video.videoHeight; } } else if (!s.video.paused) s.video.pause();
}
await document.fonts.load('600 58px "Host Grotesk"').catch(() => {});
const words = ['notsag', ...PROJECTS.map((p) => p.word.join('')), 'whoami', 'hola', 'recomp'].map((text) => {
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 2048; c.height = 512;
  x.font = '600 400px "Host Grotesk", sans-serif'; x.letterSpacing = '-22px';
  const k = Math.min(1, 1980 / x.measureText(text).width);
  x.font = `600 ${400 * k}px "Host Grotesk", sans-serif`; x.letterSpacing = `${-22 * k}px`;
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText(text, 1024 - 11 * k, 256 + 130 * k);
  const tx = texture(); upload(tx, c); return tx;
});
const glyphs = texture();
{
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 12 * 48; c.height = 48;
  x.font = '500 38px "Host Grotesk", sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff';
  [...'notsag+=/01x'].forEach((ch, i) => x.fillText(ch, i * 48 + 24, 37));
  upload(glyphs, c);
}

/* ---------- Stealth Prompter: the same call, with the script and without it ---------- */

const STEALTH = PROJECTS.findIndex((p) => p.id === 'stealth') + 1;
const call = Object.assign(new Image(), { src: 'img/stealth-call.webp' });
const COPY = {
  en: ['What you see', 'What they see', 'Welcome to Stealth. Your script is right here on the screen. The people on the call see none of it.'],
  es: ['Lo que ves vos', 'Lo que ven ellos', 'Esto es Stealth. Tu guion está acá mismo, en la pantalla. Los de la llamada no ven nada de esto.'],
};
const desk = document.createElement('canvas'), dx = desk.getContext('2d'), deskTx = texture();
deskTx.shape = 1280 / 720;
shots[STEALTH - 1].tx.fill(deskTx);
const WING = new Path2D('M256 106L414 334L318 296L256 356L194 296L98 334Z'), TAIL = new Path2D('M256 364L306 318L256 402L206 318Z');
// where the divider stands: first only your side, then it sweeps to theirs, waits, and comes back
const divider = (s) => { s %= 9.4; return 1.06 - 1.12 * (smooth(2.4, 4, s) - smooth(7.4, 8.8, s)); };
function drawDesk(time) {
  if (!call.complete || !call.naturalWidth) return;
  const small = isSmall(), W = small ? 854 : 1280;
  if (desk.width !== W) { desk.width = W; desk.height = W * .5625; }
  const [mine, theirs, script] = COPY[document.documentElement.lang] || COPY.en, x = (reduced ? .5 : divider(time)) * 1280;
  dx.setTransform(W / 1280, 0, 0, W / 1280, 0, 0);
  dx.drawImage(call, 0, 0, 1280, 720);
  const box = [110, 196, 1060, 404], side = (from, to, paint) => { if (to <= from) return; dx.save(); dx.beginPath(); dx.rect(from, 0, to - from, 720); dx.clip(); paint(); dx.restore(); };
  const badge = (text, right, back, ink) => {
    const size = small ? 54 : 38; dx.font = `600 ${size}px "Host Grotesk", sans-serif`; dx.textAlign = 'left'; dx.textBaseline = 'middle';
    const w = dx.measureText(text).width + size * 1.1, h = size * 1.6, l = right ? 1280 - 28 - w : 28;
    dx.fillStyle = back; dx.beginPath(); dx.roundRect(l, 26, w, h, 14); dx.fill(); dx.fillStyle = ink; dx.fillText(text, l + size * .55, 26 + h / 2 + 2);
  };
  side(0, Math.min(1280, x), () => {
    dx.shadowColor = 'rgb(0 0 0 / .55)'; dx.shadowBlur = 50; dx.shadowOffsetY = 16;
    dx.fillStyle = '#26262c'; dx.beginPath(); dx.roundRect(...box, 34); dx.fill();
    dx.shadowColor = 'transparent'; dx.strokeStyle = '#4b4b55'; dx.lineWidth = 2; dx.stroke();
    dx.fillStyle = '#6b6b74'; dx.beginPath(); dx.roundRect(605, 212, 70, 7, 4); dx.fill();
    // the script scrolls by itself, as in the app
    dx.beginPath(); dx.rect(box[0], box[1] + 34, box[2], box[3] - 50); dx.clip();
    dx.font = '500 66px "Host Grotesk", sans-serif'; dx.textAlign = 'left'; dx.textBaseline = 'alphabetic'; dx.fillStyle = '#fff';
    const s = time % 9.4; // back at the top by the time the divider returns
    let line = '', y = 300 - (reduced || s > 6 ? 0 : Math.max(0, s - .8) * 24);
    for (const wordy of script.split(' ')) { const next = line ? `${line} ${wordy}` : wordy; if (dx.measureText(next).width > box[2] - 110) { dx.fillText(line, box[0] + 55, y); y += 84; line = wordy; } else line = next; }
    dx.fillText(line, box[0] + 55, y);
  });
  side(0, Math.min(1280, x), () => badge(mine, false, '#2a2354', '#fff'));
  side(Math.max(0, x), 1280, () => {
    dx.strokeStyle = '#7c6cff'; dx.lineWidth = 5; dx.setLineDash([16, 12]); dx.beginPath(); dx.roundRect(...box, 34); dx.stroke();
    badge(theirs, true, '#ece9fb', '#221b4d');
  });
  if (x > -60 && x < 1340) {
    dx.shadowColor = '#7c6cff'; dx.shadowBlur = 40; dx.fillStyle = '#8d7fff'; dx.fillRect(x - 5, 0, 10, 720); dx.shadowBlur = 0; dx.shadowColor = 'transparent';
    dx.save(); dx.translate(x - 62, 370 - 62); dx.scale(124 / 512, 124 / 512);
    dx.fillStyle = '#12101f'; dx.strokeStyle = '#8d7fff'; dx.lineWidth = 14; dx.beginPath(); dx.roundRect(24, 24, 464, 464, 112); dx.fill(); dx.stroke();
    dx.fillStyle = '#e6e4f4'; dx.fill(WING); dx.fillStyle = '#7c6cff'; dx.fill(TAIL); dx.restore();
  }
  upload(deskTx, desk);
}

/* ---------- tracking marks: boxes, coordinates and arcs over the letters ---------- */

const LENS = .035;
const letters = ['notsag', ...PROJECTS.map((p) => p.word.join('')), 'whoami', 'hola', 'recomp'].map((text) => {
  const x = document.createElement('canvas').getContext('2d');
  x.font = '600 400px "Host Grotesk", sans-serif'; x.letterSpacing = '-22px';
  const k = Math.min(1, 1980 / x.measureText(text).width), size = 400 * k;
  x.font = `600 ${size}px "Host Grotesk", sans-serif`; x.letterSpacing = `${-22 * k}px`;
  const left = 1024 - 11 * k - x.measureText(text).width / 2;
  return [...text].map((ch, i) => {
    const from = left + x.measureText(text.slice(0, i)).width, m = x.measureText(ch), base = 256 + 130 * k;
    return [from - m.actualBoundingBoxLeft, base - m.actualBoundingBoxAscent, from + m.actualBoundingBoxRight, base + m.actualBoundingBoxDescent];
  });
});
const over = document.createElement('canvas'), hx = over.getContext('2d');
over.setAttribute('aria-hidden', 'true');
over.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2';
cv.after(over);
let shown = 0, word = -1;
function hud({ i, rest: off, since, dt, wide, small, dolly, form, tintA, tintB, start, at, half, tilt, project, high, size, under }) {
  const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(devicePixelRatio, 2);
  if (over.width !== Math.round(W * dpr)) { over.width = Math.round(W * dpr); }
  if (over.height !== Math.round(H * dpr)) { over.height = Math.round(H * dpr); }
  hx.setTransform(dpr, 0, 0, dpr, 0, 0); hx.clearRect(0, 0, W, H);
  if (i !== word) { word = i; shown = 0; }
  if (off > .06 || start > .06 || since < .45) { shown = Math.max(0, shown - dt * 6); } else shown = Math.min(3, shown + dt);
  if (!shown) return;
  if (reduced) shown = 3;
  const cx = W / 2, cy = H * (.5 - (small ? .36 : .16) / 2);
  const css = (c, a) => `rgb(${c.map((v) => 60 + v * 195).join(' ')} / ${a})`;
  // the picture is slightly bent like a lens, so bend the marks as well
  const bend = (x, y) => { const dx = x - cx, dy = y - cy, k = 1 - (dx * dx + dy * dy) / (H * H) * LENS; return [cx + dx * k, cy + dy * k]; };
  hx.font = '11px ui-monospace, Consolas, monospace'; hx.lineWidth = 1;
  const mark = (chars, up_, shown) => {
    const u = wide * H / 2 * size, wy = cy - up_ * H / 2, boxes = chars.map(([a, b, c, d]) => [...bend(cx + (a / 1024 - 1) * u, wy + (b / 256 - 1) * u / 4), ...bend(cx + (c / 1024 - 1) * u, wy + (d / 256 - 1) * u / 4)]);
    const rest = smooth(1.6, 2.6, shown), fade = 1 - (project ? 1 : .45) * rest; // over a project the letters are left clean
    const mids = boxes.map(([a, b, c, d]) => [(a + c) / 2, (b + d) / 2]);
    boxes.forEach(([a, b, c, d], n) => {
      const k = smooth(0, .3, shown - n * .06); if (!k) return;
      hx.strokeStyle = css(tintA, fade * k);
      const w = (c - a + 8) * k, h = (d - b + 8) * k;
      hx.strokeRect(Math.round((a + c) / 2 - w / 2) + .5, Math.round((b + d) / 2 - h / 2) + .5, Math.round(w), Math.round(h));
      hx.fillStyle = css(tintB, fade * k); hx.fillRect(mids[n][0] - 2.5, mids[n][1] - 2.5, 5, 5);
      if (!small && k === 1) { hx.fillStyle = `rgb(255 255 255 / ${.8 * fade})`; hx.fillText(`x:${Math.round(mids[n][0])}`, a - 4, b - 10); }
    });
    // dashed arcs jump from letter to letter
    hx.setLineDash([4, 4]);
    for (let n = 0; n < mids.length - 1; n++) {
      const k = smooth(0, .4, shown - .3 - n * .08); if (!k) continue;
      const [ax, ay] = mids[n], [bx, by] = mids[n + 1], up = n % 2 ? 1 : -1, r = Math.abs(bx - ax) / 2;
      hx.strokeStyle = `rgb(255 255 255 / ${.7 * fade})`; hx.beginPath();
      for (let j = 0; j <= 20 * k; j++) { const q = j / 20; hx.lineTo(mix(ax, bx, q), mix(ay, by, q) + Math.sin(Math.PI * q) * r * 1.1 * up); }
      hx.stroke();
    }
    hx.setLineDash([]);
  };
  mark(letters[i], high, shown);
  if (i === SECOND && second > .85) mark(letters.at(-1), under, reduced ? 3 : second - .85);
  if (project) {
    // the corners of the screen, found through the same camera
    const k = smooth(.2, .7, shown), out = 1 + (1 - k) * .25;
    const far = (x, y) => { // turn back from screen space to the room
      const wx = tilt[0] * x + tilt[3] * y + at[0], wy2 = tilt[1] * x + tilt[4] * y + at[1], wz = tilt[2] * x + tilt[5] * y;
      const per = 2.55 / (small ? 1.75 : 1) / (dolly - wz) * H / 2; return bend(cx + wx * per, cy - wy2 * per);
    };
    hx.strokeStyle = `rgb(255 255 255 / ${.85 * k})`; hx.fillStyle = `rgb(255 255 255 / ${.8 * k})`;
    for (const [sx, sy] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
      const w = half * 1.025 * out, h = half * .5625 * 1.045 * out, a = far(sx * w, sy * h), b = far(sx * (w - .2), sy * h), c = far(sx * w, sy * (h - .2));
      hx.beginPath(); hx.moveTo(...b); hx.lineTo(...a); hx.lineTo(...c); hx.stroke();
      if (!small && sx > 0 && sy > 0) hx.fillText(`x:${Math.round(a[0])} y:${Math.round(a[1])}`, a[0] + 9, a[1] + 9);
    }
    return;
  }
  const fade = 1 - .45 * smooth(1.6, 2.6, shown);
  // two drops of metal, followed for real
  const a1 = clock * .16 + form[2] * .4, a2 = clock * .23, far = .4 + form[0];
  for (const n of [0, 2]) {
    const g = n * 1.7; let x = Math.sin(clock * .61 + g) * far * form[3], y = Math.cos(clock * .53 + g * 1.3) * far, z = Math.sin(clock * .47 + g * 2.7) * far;
    [x, z] = [x * Math.cos(a2) + z * Math.sin(a2), z * Math.cos(a2) - x * Math.sin(a2)];
    [x, y] = [x * Math.cos(a1) + y * Math.sin(a1), y * Math.cos(a1) - x * Math.sin(a1)];
    const per = 2.55 / (small ? 1.75 : 1) / (dolly - z) * H / 2, px = cx + x * per, py = cy - y * per, s = per * .42 * smooth(.4, .8, shown);
    if (s < 1) continue;
    hx.strokeStyle = `rgb(255 255 255 / ${.75 * fade})`;
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { hx.beginPath(); hx.moveTo(px + sx * s, py + sy * (s - 9)); hx.lineTo(px + sx * s, py + sy * s); hx.lineTo(px + sx * (s - 9), py + sy * s); hx.stroke(); }
    hx.fillStyle = `rgb(255 255 255 / ${.85 * fade})`; if (!small) hx.fillText(`x:${Math.round(px)} y:${Math.round(py)}`, px + s + 7, py - s + 9);
  }
}

/* ---------- motion ---------- */


let quality = 1, slow = 0, quick = 0;
function resize() {
  const small = isSmall(), dpr = Math.min(devicePixelRatio, small ? 1.5 : 1.25);
  cv.width = Math.round(cv.clientWidth * dpr); cv.height = Math.round(cv.clientHeight * dpr);
  const w = cv.width * quality * (small ? .7 : 1), h = cv.height * quality * (small ? .7 : 1);
  fitTarget(scene, w, h); fitTarget(glowA, w / 4, h / 4); fitTarget(glowB, w / 4, h / 4); fitTarget(lineA, w / 8, h / 4); fitTarget(lineB, w / 8, h / 4);
}
//             swell ripple twist stretch
const FORMS = [[.3, .12, .5, 1.05], [.6, .2, 0, 1], [.15, .07, 2.1, 1.3], [.75, .06, .6, 1], [.1, .28, .3, 1], [.02, .03, 3.2, 1.55], [.5, .22, .9, 1.1], [0, .05, 0, 1.05]];
const TINTS = [[[1, .36, .08], [.12, .38, 1]], [[.55, 1, .12], [1, .3, .55]], [[.1, .5, 1], [.55, .25, 1]], [[1, .5, .1], [.5, .2, 1]], [[1, .68, .15], [.05, .8, .75]], [[.42, .28, 1], [.5, .85, 1]], [[.2, 1, .45], [.1, .42, 1]], [[1, .36, .08], [.12, .38, 1]]];
const project = (i) => i >= 1 && i <= PROJECTS.length ? 1 : 0;
const SECOND = PROJECTS.findIndex((p) => p.id === 'littlebig') + 1; // its name goes on under the screen: littlebig, recomp
let second = 0, watched = 0;
const hit = { at: -9, last: -9, power: 0, flash: 0 };
let heat = 0, expose = 1; // many hits in a row turn the light down
let lastHere = 0, blip = 4; // when the next small glitch comes
function strike(now, power = 1, at = lastHere) {
  // bright hits stay at least 1.2 s apart, so fast scrolling never strobes
  const calm = now - hit.last < 1.2;
  hit.flash = reduced || calm ? 0 : power;
  if (hit.flash) hit.last = now;
  heat += power;
  hit.at = now; hit.power = reduced ? 0 : calm ? Math.min(power, .35) : power;
  sound.hit(calm ? Math.min(power, .35) : power, at, hit.power > .9 && !!project(at));
}
document.querySelector('.cta').addEventListener('pointerenter', () => strike(performance.now() / 1000, .45));

let before = -1, speed = 0, slot = 0, clock = 0, active = -1;
run({
  resize, per: 125, speed: 4, text: .24,
  draw({ p, now, dt, mouse }) {
    const s = now / 1000, small = isSmall();
    // hold a steady rate: draw fewer pixels on slower machines
    if (dt > .024) { slow++; quick = 0; } else if (++quick > 90) slow = 0;
    if (slow > 45 && quality > .5) { quality *= .8; slow = 0; resize(); }

    const q = clamp(p, 0, LAST), k = Math.min(LAST - 1, Math.floor(q)), f = q - k;
    if (before < -.22 && p >= -.22) strike(s, 1);
    if (p >= 0 && before >= 0 && Math.floor(before + .5) !== Math.floor(p + .5)) strike(s, 1, clamp(Math.floor(p + .5), 0, LAST));
    speed += (Math.min(3, Math.abs(p - before) / Math.max(dt, .001)) - speed) * Math.min(1, dt * 8); before = p;
    heat *= Math.exp(-dt * .9); const aim = 1 / (1 + Math.max(0, heat - 1.05) * 2.4 + Math.max(0, speed - 1.1) * 1.8);
    expose += (aim - expose) * Math.min(1, dt * (aim < expose ? 14 : 1.4));
    clock += dt * (1 + speed * 1.6);

    drawRail(p, speed);
    const on = panels.findIndex((el) => el.classList.contains('on'));
    if (on !== active) { active = on; if (on > 0) countUp(panels[on]); }

    const since = s - hit.at, kick = hit.power * Math.exp(-since * 3.4), flash = hit.flash * Math.exp(-since * 5.2);
    const dive = Math.pow(Math.sin(Math.PI * f), 2.2), start = clamp(-p), here = f < .5 ? k : k + 1, e = smooth(.15, .85, f);
    const lerp = (A) => A[k].map((v, i) => mix(v, A[k + 1][i], e));
    const form = lerp(FORMS), tintA = mix3(TINTS[k][0], TINTS[k + 1][0], e), tintB = mix3(TINTS[k][1], TINTS[k + 1][1], e);
    const proj = clamp(here - 1, 0, PROJECTS.length - 1);
    shots.forEach((_, i) => play(i, i === proj && project(here)));
    // the screen closes to a line before the hit and opens again after it
    const band = f < .5 ? project(k) * (1 - smooth(.34, .5, f)) : project(k + 1) * smooth(.5, .86, f);
    // the metal lives outside the projects; between them it only passes through
    const grow = Math.max(mix(1 - project(k), 1 - project(k + 1), smooth(.45, .8, f)) * (project(k) ? smooth(.2, .5, f) : 1), smooth(.14, .46, f) * (1 - smooth(.54, .84, f)));

    into(scene); let { pr, U } = P.scene; gl.useProgram(pr);
    gl.uniform2f(U.uSize, scene.w, scene.h); gl.uniform2f(U.uMouse, mouse.x, mouse.y);
    gl.uniform1f(U.uTime, clock); gl.uniform1f(U.uUp, small ? .36 : .16); gl.uniform1f(U.uSmall, small ? 1 : 0);
    gl.uniform1f(U.uDolly, 7.4 - dive * 4.9 + start * 2.5 - kick * .5);
    gl.uniform1f(U.uBurst, start * 1.3 + dive * .28); gl.uniform1f(U.uSpike, reduced ? 0 : kick * .9 + dive * .25);
    // the next project fills the screen for an instant: three cuts, no more
    gl.uniform1f(U.uFull, reduced ? 0 : hit.power > .9 && since < .62 && project(here) ? .32 * (1 - since / .62) : 0); gl.uniform1f(U.uCut, Math.floor(since / .21));
    gl.uniform1f(U.uBand, band); gl.uniform1f(U.uGrow, grow); gl.uniform1f(U.uSlot, slot);
    const at = small ? [0, -.75, 0] : [.2, -.33, 0], half = Math.min(small ? 2.3 : 2.32, cv.width / cv.height * (small ? 4.5 : 1.7));
    gl.uniform2f(U.uHalf, half, half * .5625); gl.uniform3f(U.uAt, ...at); gl.uniform3f(U.uShape, ...shots[proj].tx.map((tx) => tx.shape));
    // a light passes over the metal every few seconds
    gl.uniform1f(U.uSweep, -1.6 + ((s * .42) % 1.7) * 3.2);
    gl.uniform4f(U.uForm, ...form); gl.uniform3f(U.uTintA, ...tintA); gl.uniform3f(U.uTintB, ...tintB);
    // flat, but never still: it leans one way on odd projects, the other on even ones
    const lean = Math.sin(s * .5) * .035 + mouse.y * .12, turn = (small ? .1 : .2) * (here % 2 ? 1 : -1) + Math.sin(s * .37) * .05 - mouse.x * .16;
    const cx = Math.cos(lean), sx = Math.sin(lean), cy = Math.cos(turn), sy = Math.sin(turn);
    const tilt = [cy, 0, -sy, sx * sy, cx, sx * cy, cx * sy, -sx, cx * cy];
    gl.uniformMatrix3fv(U.uTilt, true, tilt);
    const wide = Math.min(small ? cv.width / cv.height * .94 : cv.width / cv.height * .86, 1.72), out = smooth(.08, .46, f), back = smooth(.52, .88, f);
    // behind a project the word is smaller and sits on the top edge of the screen
    const high = (i) => project(i) ? (small ? .125 : .445) : 0, size = (i) => project(i) ? (small ? .8 : .64) : 1;
    gl.uniform4f(U.uWordA, (1 - smooth(.6, 1, out)) * (1 - smooth(.2, .7, start)), (1 + out * out * 3.4 + start * 2 + kick * .05) * size(k), high(k) * (1 - out), wide);
    gl.uniform4f(U.uWordB, smooth(0, .5, back), (1 + (1 - back) * (1 - back) * 2.6) * size(k + 1), high(k + 1) * back, wide);
    // the demo starts over each time you arrive
    if (here === STEALTH) { if (since > .3) watched += dt; drawDesk(watched); } else watched = 0;
    // the second half waits for the first, then lands
    const waited = second;
    second = here === SECOND && Math.abs(p - SECOND) < .06 && since > .45 ? Math.min(4, second + dt) : Math.max(0, second - dt * 6);
    if (here !== SECOND) second = 0;
    if (waited < .72 && second >= .72) sound.hit(.6, SECOND);
    const land = reduced ? (second ? 1 : 0) : smooth(.55, .85, second), under = small ? -.4 : -.612;
    gl.uniform4f(U.uWordC, land, (1 + (1 - land) * (1 - land) * 1.6) * size(SECOND), under, wide);
    bindTex(U, 'uTextC', words.at(-1), 5);
    shots[proj].tx.forEach((tx, i) => bindTex(U, `uShot${i}`, tx, i));
    bindTex(U, 'uTextA', words[k], 3); bindTex(U, 'uTextB', words[k + 1], 4);
    fill();

    into(glowA); ({ pr, U } = P.bright); gl.useProgram(pr); bindTex(U, 'uTex', scene.tx, 0); gl.uniform2f(U.uPx, 1 / scene.w, 1 / scene.h); fill();
    ({ pr, U } = P.blur); gl.useProgram(pr);
    const blur = (from, to, x, y) => { into(to); bindTex(U, 'uTex', from.tx, 0); gl.uniform2f(U.uDir, x / to.w, y / to.h); fill(); };
    blur(glowA, lineA, 1, 0); blur(lineA, lineB, 3, 0); blur(lineB, lineA, 8, 0); blur(lineA, lineB, 18, 0);
    for (const r of [1, 2.4, 4.5]) { blur(glowA, glowB, r, 0); blur(glowB, glowA, 0, r); }

    into(null); ({ pr, U } = P.final); gl.useProgram(pr);
    bindTex(U, 'uTex', scene.tx, 0); bindTex(U, 'uGlow', glowA.tx, 1); bindTex(U, 'uStreak', lineB.tx, 2); bindTex(U, 'uGlyphs', glyphs, 3);
    gl.uniform2f(U.uSize, cv.width, cv.height); gl.uniform1f(U.uTime, s % 1000); gl.uniform1f(U.uUp, small ? .36 : .16);
    gl.uniform2f(U.uShake, Math.sin(s * 71) * kick * .007, Math.cos(s * 83) * kick * .009);
    gl.uniform1f(U.uZoom, reduced ? 0 : dive * .3 + kick * .1); gl.uniform1f(U.uSplit, reduced ? 0 : .0015 + dive * .018 + kick * .016);
    gl.uniform1f(U.uFlash, flash); gl.uniform1f(U.uShock, since * 1.5); gl.uniform1f(U.uShockAmp, hit.power * Math.exp(-since * 2.2));
    if (s > blip) { blip = s + 3.5 + Math.random() * 3; if (project(here)) slot++; }
    if (here !== lastHere) { lastHere = here; slot = 0; blip = s + 4.5; }
    if ((shots[proj].src && !reduced) || here === SECOND || here === STEALTH) slot = 0; // real video stays; only stills take turns, and not when they repeat the name
    const small_ = reduced ? 0 : Math.max(0, .24 - Math.abs(blip - s - .3)) * 1.1, broken = reduced ? 0 : hit.power * clamp(1.25 - since * 1.5) + smooth(.25, .5, f) * (f < .5 ? .75 : 0);
    gl.uniform1f(U.uTile, Math.max(small_, clamp(broken))); gl.uniform1f(U.uBars, reduced ? 0 : hit.power * clamp(1 - since * 2.6) + small_ * 1.2 + (second > .6 && second < 1 ? (1 - second) * 1.4 : 0));
    gl.uniform1f(U.uNeg, hit.flash > .9 && heat < 1.3 && expose > .85 && since > .05 && since < .15 ? .8 : 0); gl.uniform1f(U.uExpose, expose); gl.uniform1f(U.uLens, LENS + dive * .1);
    gl.uniform1f(U.uCode, Math.min(.8, kick * .8 + dive * .3 + (here === ABOUT ? .5 : 0))); gl.uniform1f(U.uCell, 13 * cv.width / cv.clientWidth);
    gl.uniform3f(U.uTintA, ...tintA); gl.uniform3f(U.uTintB, ...tintB); fill();

    sound.frame({ metal: grow, dive, speed, here, dt, at: q, divider: here === STEALTH && !reduced ? divider(watched) : null });
    hud({ i: here, rest: Math.abs(p - Math.round(p)), since, dt, wide, small, dolly: 7.4 + start * 2.5 - kick * .5, form, tintA, tintB, start, at, half, tilt, project: project(here), high: high(here), size: size(here), under });
  },
});
function mix3(a, b, e) { return a.map((v, i) => mix(v, b[i], e)); }
