// The content, the language button and the scroll.
const t = (en, es) => (en === es ? en : `<span lang="en">${en}</span><span lang="es">${es}</span>`);
const M = 'media/';
const GH = 'https://github.com/notsagxyz/';
const by = (x) => [t('Made with', 'Hecho con'), x];

export const PROJECTS = [
  { id: 'bugoblin', word: ['bug', 'oblin'], name: 'Bugoblin', video: M + 'bugoblin.mp4', img: M + 'bugoblin.webp', extra: ['bugoblin-1', 'bugoblin-2'],
    text: t('A goblin that breaks your site before your users do. A Chrome extension that clicks everything and leaves you a report with every bug.', 'Un goblin que rompe tu web antes que tus usuarios. Una extensión de Chrome que hace clic en todo y te deja un reporte con cada bug.'),
    facts: [[t('Runs in', 'Corre en'), 'Chrome'], by('JavaScript')],
    links: [[t('Play with him', 'Jugar con él'), 'https://notsagxyz.github.io/bugoblin/'], [t('Code', 'Código'), GH + 'bugoblin']] },
  { id: 'castaways', word: ['cast', 'aways'], name: 'Castaways Recompiled', video: M + 'castaways.mp4', img: M + 'castaways.webp', extra: ['castaways-1', 'castaways-2', 'castaways-3'],
    text: t('The Sims 2: Castaway for Wii, running natively on Windows. No emulator. You bring your own disc.', 'The Sims 2: Castaway, de Wii, corriendo nativo en Windows. Sin emulador. El disco lo ponés vos.'),
    facts: [[t('From', 'De'), 'Wii'], [t('To', 'A'), 'Windows'], [t('Speed', 'Velocidad'), '144 FPS'], by('C++')],
    links: [[t('Download', 'Descargar'), GH + 'Castaways-Recompiled/releases/latest'], [t('Code', 'Código'), GH + 'Castaways-Recompiled']] },
  { id: 'littlebig', word: ['little', 'big'], name: 'LittleBigRecomp', img: M + 'littlebigrecomp.webp', extra: ['littlebigrecomp-1'],
    text: t('LittleBigPlanet for PSP as a real Android app. Still in development. You bring your own ISO.', 'LittleBigPlanet de PSP como una app de Android de verdad. Todavía en desarrollo. El ISO lo ponés vos.'),
    facts: [[t('From', 'De'), 'PSP'], [t('To', 'A'), 'Android'], [t('Speed', 'Velocidad'), '60 fps'], by('C++')],
    links: [[t('Code', 'Código'), GH + 'LittleBigRecomp']] },
  { id: 'unlocked', word: ['unl', 'ocked'], name: 'Unlocked!', video: M + 'unlocked.mp4', img: M + 'unlocked.webp', extra: ['unlocked-1', 'unlocked-2'],
    text: t('A Minecraft mod that turns advancements into Steam achievement popups, with the same slide, sound and golden glow.', 'Un mod de Minecraft que convierte los avances en los logros de Steam, con el mismo movimiento, sonido y brillo dorado.'),
    facts: [['Minecraft', '1.20.1 – 26.3'], by('Java')],
    links: [['CurseForge', 'https://www.curseforge.com/minecraft/mc-mods/unlocked-steam-achievement-popups'], [t('Code', 'Código'), GH + 'Unlocked-Steam-Achievement']] },
  { id: 'stealth', word: ['ste', 'alth'], name: 'Stealth Prompter', img: M + 'stealth.webp', extra: ['stealth-1'],
    text: t('A teleprompter for Windows that stays hidden when you share or record your screen.', 'Un teleprompter para Windows que no se ve cuando compartís o grabás la pantalla.'),
    facts: [[t('Runs on', 'Corre en'), 'Windows 10, 11'], by('Rust, TypeScript')],
    links: [[t('Download', 'Descargar'), GH + 'Stealth-Prompter/releases/latest'], [t('Code', 'Código'), GH + 'Stealth-Prompter']] },
];

export const ABOUT = 'about' in document.body.dataset ? PROJECTS.length + 1 : 0; // only pages with <body data-about>
export const LAST = PROJECTS.length + (ABOUT ? 2 : 1); // 0 = opening, 1..5 = projects, then about, then contact
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const ease = (k) => k * k * k * (k * (k * 6 - 15) + 10);
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const isSmall = () => innerWidth <= 860;

// Reloading always starts from the opening, so the browser must not remember the
// scroll. Coming back from a link does return to where you were.
history.scrollRestoration = 'manual';
const PLACE = 'place:' + location.pathname;
addEventListener('pagehide', () => { try { sessionStorage.setItem(PLACE, scrollY); } catch { /* blocked */ } });
function returnToPlace() {
  if (performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
  try { scrollTo({ top: +sessionStorage.getItem(PLACE) || 0, behavior: 'instant' }); } catch { /* blocked */ }
}

function page() {
  const media = (p) => p.video
    ? `<video src="${p.video}" poster="${p.img}" muted loop playsinline preload="none"></video>`
    : `<img src="${p.img}" alt="" loading="lazy">`;
  document.body.insertAdjacentHTML('afterbegin', `
  <header class="top">
    <a class="brand" href="./">notsag</a>
    <div><a href="https://github.com/notsagxyz">GitHub</a>${ABOUT ? `<a href="#about" id="to-about">${t('About', 'Sobre mí')}</a>` : ''}<a href="#contact" id="to-contact">${t('Contact', 'Contacto')}</a><button type="button" id="lang"></button></div>
  </header>
  <main id="track"><div id="stage">
    <section class="panel hero">
      <p class="lead">${t('I port console games to PC and Android. I also make tools and mods.', 'Porto juegos de consola a PC y Android. También hago herramientas y mods.')}</p>
      <p class="side">${t('From Argentina', 'Desde Argentina')}</p>
    </section>
    ${PROJECTS.map((p) => `<section class="panel">
      <div class="text"><h2>${p.name}</h2><p>${p.text}</p><p class="links">${p.links.map(([a, b]) => `<a href="${b}">${a}</a>`).join('')}</p></div>
      <div class="show">${media(p)}<dl>${p.facts.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div>
    </section>`).join('')}
    ${ABOUT ? `<section class="panel about" id="about">
      <div class="text"><p class="lead">${t("I'm notsag. I port console games to PC and Android, and I make tools and mods.", 'Soy notsag. Porto juegos de consola a PC y Android, y hago herramientas y mods.')}</p>
        <p>${t('Bugoblin is my newest project, and my favorite so far. I am also into front-end, QA, cybersecurity and cats.', 'Bugoblin es mi proyecto más nuevo, y mi favorito hasta ahora. También me gustan el front-end, el QA, la ciberseguridad y los gatos.')}</p></div>
      <dl><div><dt>${t('From', 'De')}</dt><dd>Argentina</dd></div>
        <div><dt>${t('Speaks', 'Habla')}</dt><dd>${t('Spanish, intermediate English', 'Español, inglés intermedio')}</dd></div>
        <div><dt>${t('Writes', 'Programa en')}</dt><dd>C++, Java, JavaScript, TypeScript, Rust</dd></div></dl>
    </section>` : ''}
    <section class="panel contact" id="contact">
      <div><p class="lead">${t('Got a game to port, a bug to hunt or an idea?', '¿Tenés un juego para portar, un bug para cazar o una idea?')}</p>
        <a class="cta" href="mailto:gastonmaid2018@gmail.com">${t('Contact me', 'Contactame')}</a><span class="mail">gastonmaid2018@gmail.com</span></div>
      <p class="side links"><a href="https://github.com/notsagxyz">GitHub</a><a href="https://ko-fi.com/notsag">Ko-fi</a></p>
    </section>
  </div></main>`);
  const root = document.documentElement, button = document.getElementById('lang');
  const set = (l) => { root.lang = l; button.textContent = l === 'en' ? 'ES' : 'EN'; button.setAttribute('aria-label', l === 'en' ? 'Cambiar a español' : 'Switch to English'); };
  let saved; try { saved = localStorage.getItem('lang'); } catch { /* blocked */ }
  set(saved === 'es' ? 'es' : 'en');
  button.onclick = () => { set(root.lang === 'en' ? 'es' : 'en'); try { localStorage.setItem('lang', root.lang); } catch { /* blocked */ } };
}
page();

export const stage = document.getElementById('stage');
export function canvas() {
  const c = document.createElement('canvas');
  c.id = 'gl'; c.setAttribute('aria-hidden', 'true');
  stage.prepend(c);
  return c;
}

// Calls draw({ p, now, dt, mouse }) every frame. p goes from 0 to LAST and
// always comes to rest on a whole number.
export function run({ draw, resize, per = 110, speed = 5, text = .27 }) {
  const track = document.getElementById('track'), panels = [...document.querySelectorAll('.panel')];
  track.style.height = `calc(100svh + ${LAST * per}svh)`;
  returnToPlace();
  const max = () => track.offsetHeight - innerHeight;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  let p = -1, on = -2, last = performance.now(), lastY = -1, moved = 0;
  const go = (i) => scrollTo({ top: max() * i / LAST, behavior: reduced ? 'instant' : 'smooth' });
  document.getElementById('to-contact').onclick = (e) => { e.preventDefault(); go(LAST); };
  const toAbout = document.getElementById('to-about');
  if (toAbout) toAbout.onclick = (e) => { e.preventDefault(); go(ABOUT); };
  addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) go(clamp(Math.round(p) + d, 0, LAST)); });
  if (matchMedia('(hover: hover)').matches && !reduced) addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  if (resize) { new ResizeObserver(resize).observe(stage); resize(); }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (scrollY !== lastY) { lastY = scrollY; moved = now; }
    const raw = clamp(scrollY / Math.max(1, max())) * LAST;
    const target = reduced || now - moved > 170 ? Math.round(raw) : raw;
    p = reduced ? target : p + (target - p) * (1 - Math.exp(-(p < 0 ? 2.2 : speed) * dt));
    if (Math.abs(target - p) < .0004) p = target;
    const near = Math.round(p), show = Math.abs(p - near) < text && p > -.3 ? Math.max(0, near) : -1;
    if (show !== on) {
      on = show;
      panels.forEach((el, i) => {
        el.classList.toggle('on', i === on);
        const v = el.querySelector('video');
        if (v && v.offsetParent) { if (i === on && !reduced) v.play().catch(() => {}); else v.pause(); }
      });
    }
    const k = 1 - Math.exp(-5 * dt);
    mouse.x += (mouse.tx - mouse.x) * k; mouse.y += (mouse.ty - mouse.y) * k;
    draw({ p, now: reduced ? 0 : now, dt, mouse });
  }
  requestAnimationFrame(frame);
}
