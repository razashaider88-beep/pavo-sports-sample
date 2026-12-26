const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, small = matchMedia('(max-width:800px),(max-width:1100px) and (orientation:portrait)');
root.classList.toggle('still', calm);

/* header, menu, pages that are not built yet */
const site = $('.site'), nav = $('#menu'), burger = $('.burger'), drop = $('.drop'), note = $('.note');
const solid = () => site.classList.toggle('solid', scrollY > 60 || nav.classList.contains('open'));
const menu = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); burger.textContent = o ? 'Close' : 'Menu'; solid(); };
burger.onclick = () => menu(!nav.classList.contains('open'));
addEventListener('scroll', solid, { passive: true }); solid();
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (drop.open) { drop.open = false; $('.drop summary').focus(); } else if (nav.classList.contains('open')) { menu(false); burger.focus(); } });
addEventListener('click', e => { if (!drop.contains(e.target)) drop.open = false; if (e.target.closest('#menu a,#menu .soon')) { menu(false); drop.open = false; } });
let gone; $$('.soon').forEach(b => b.onclick = () => { note.textContent = b.textContent + ' page comes with the full website'; note.classList.add('up'); clearTimeout(gone); gone = setTimeout(() => { note.classList.remove('up'); note.textContent = ''; }, 3500); });

/* kit designer state */
const COLOURS = [['Flame', '#e8320e'], ['Maroon', '#6d0f1c'], ['Royal blue', '#1444bd'], ['Sky blue', '#5cb6e4'], ['Green', '#0b5f3d'], ['Gold', '#f0ac0c'], ['Black', '#17191b'], ['White', '#f4f4f2']];
const PATTERNS = ['Solid', 'Sash', 'Hoops', 'Stripes', 'Fade', 'Chevron'];
const kit = { a: '#e8320e', b: '#17191b', c: '#f4f4f2', pattern: 5, name: 'Your name', number: '17' };
const TOUR = [kit, { a: '#f4f4f2', b: '#e8320e', c: '#17191b', pattern: 1 }, { a: '#17191b', b: '#e8320e', c: '#f4f4f2', pattern: 3 }, { a: '#e8320e', b: '#6d0f1c', c: '#f0ac0c', pattern: 2 }];
$('#pats').innerHTML = PATTERNS.map((p, i) => `<label><input type="radio" name="pattern" value="${i}"${i === kit.pattern ? ' checked' : ''}><span>${p}</span></label>`).join('');
$$('.dots div').forEach(d => d.innerHTML = COLOURS.map(([n, h]) => `<label title="${n}"><input type="radio" name="${d.dataset.k}" value="${h}" aria-label="${n}"${h === kit[d.dataset.k] ? ' checked' : ''}><span style="background:${h}"></span></label>`).join(''));
const colour = h => COLOURS.find(c => c[1] === h)[0].toLowerCase();
const words = () => `${PATTERNS[kit.pattern]} pattern, ${colour(kit.a)} with ${colour(kit.b)}, ${colour(kit.c)} lettering` + (kit.name && kit.name !== 'Your name' ? `, name "${kit.name}"` : '') + (kit.number ? `, number ${kit.number}` : '');

/* jersey on the stage */
const show = $('.show'), stage = $('.stage'), canvas = $('.stage canvas'), beats = $$('.beat'), hold = $('.hold');
const TAU = Math.PI * 2;
const poses = () => {
  const asp = innerWidth / innerHeight, close = Math.max(3.1, asp * 2.35); let hero, form;
  if (small.matches) { // fit the jersey between the header and the text or the form below it
    const bar = site.offsetHeight, fit = (top, bottom, max) => { const h = Math.max(90, Math.min(max * H, .92 * innerWidth, bottom - top)); return { x: 0, y: (top + bottom) / 2 / H - .5, h: h / H }; };
    hero = fit(bar + .03 * H + .15 * innerWidth, H - $('h1').offsetHeight - 160, .56); form = { ...fit(bar + 10, H - $('#tool').offsetHeight - 10, .56), turn: -.25 };
  }
  return small.matches
    ? [hero, { x: 0, y: -.2 * close, h: close, turn: .1 }, { x: 0, y: -.13, h: Math.min(.6, 1.05 * asp), turn: Math.PI + .2 }, form]
    : [{ x: 0, y: -.005, h: .8 }, { x: .06, y: -.2 * close, h: close, turn: .12 }, { x: -.21, y: .06, h: .9, turn: Math.PI + .32 }, { x: -.2, y: .035, h: Math.min(.86, asp * .56), turn: -.32 }];
};
let H = innerHeight, P = poses(), tops = [];
const measure = () => { H = stage.offsetHeight; P = poses(); const y = show.getBoundingClientRect().top + scrollY; tops = beats.map(b => y + b.offsetTop); };
const flip = $('#flip'); let back = false, chapter = 0;
let jersey, spin = -.35, drag = 0, pull = 0, play = !calm, seen = true, grab = null, last = 0, tour = 0, turns = 0, cur = null, slow = 0, dpr = Math.min(devicePixelRatio || 1, 1.75);
const place = () => { let i = 0, w = 0; for (let n = 1; n < tops.length; n++) { const k = clamp((scrollY - (tops[n] - H * .85)) / (H * .75)); if (k > 0) { i = n - 1; w = k; } } return calm ? [i + Math.round(w), 0] : [i, ease(w)]; };
const wear = () => { if (!jersey) return; const k = tour ? { ...kit, ...TOUR[tour] } : kit; jersey.set(k); stage.style.setProperty('--red', k.a === '#17191b' ? '#17191b' : ''); };

function frame(now) {
  requestAnimationFrame(frame);
  if (!seen || document.hidden) { last = now; return; }
  const ms = now - last, dt = Math.min(.05, ms / 1000); last = now;
  if (ms < 250) { slow = slow * .95 + ms * .05; if (slow > 34 && dpr > 1) { dpr = Math.max(1, dpr - .25); slow = 16; fit(); } }
  const [i, w] = place(), a = P[i], b = P[i + 1] || a, onHero = i === 0 && w < .5;
  if (i === 0 && play && grab === null) spin += dt * .62 * (1 - w);
  if (onHero && play) { const n = Math.floor((spin + drag - 1.75) / TAU) + 1; if (n !== turns) { turns = n; tour = (tour + 1) % TOUR.length; wear(); } }
  if (!onHero && tour) { tour = 0; wear(); }
  drag += (pull - drag) * (1 - Math.exp(-dt * 9));
  const near = t => t + TAU * Math.round((spin - t) / TAU), ta = i === 0 ? spin : near(a.turn), tb = b.turn === undefined ? ta : near(b.turn);
  const free = i === 0 ? 1 - w : i === 3 || (i === 2 && w > .9) ? 1 : 0; if ((!free || i !== chapter) && grab === null) { pull = drag = 0; if (back) { back = false; flip.textContent = 'See the back'; } }
  chapter = i;
  const want = { x: mix(a.x, b.x, w), y: mix(a.y, b.y, w), h: Math.exp(mix(Math.log(a.h), Math.log(b.h), w)), turn: mix(ta, tb, w) + drag * free, tilt: i === 0 ? .04 * (1 - w) : 0 };
  if (!cur || calm) cur = { ...want }; else { const e = 1 - Math.exp(-dt * 11); for (const k in want) cur[k] += (want[k] - cur[k]) * e; }
  jersey.draw(cur, calm ? 1 : dt);
  stage.style.setProperty('--part', i === 0 ? w.toFixed(3) : 1); stage.style.setProperty('--cloth', (i === 0 ? clamp(w * 2 - 1) : i === 1 ? clamp(1 - w * 2.4) : 0).toFixed(3));
}
const fit = () => { jersey.size(stage.clientWidth, stage.clientHeight, dpr); };
measure(); addEventListener('resize', () => { measure(); jersey && fit(); }); addEventListener('load', measure);
new IntersectionObserver(e => seen = e[0].isIntersecting).observe(stage);

/* kit designer: works before the 3D has loaded too */
const tool = $('#tool'), card = $('.kitcard');
const focusOn = el => { el.tabIndex < 0 && el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); };
const turnTo = o => { back = o; pull = drag - (drag % TAU) + (o ? Math.PI + .3 : 0); flip.textContent = o ? 'See the front' : 'See the back'; };
flip.onclick = () => turnTo(!back);
const carry = () => { $('[name=Kit]').value = $('.kitcard p').textContent = words(); const im = $('.kitcard img'); im.hidden = !jersey; if (jersey) { im.src = jersey.photo(); im.alt = 'Your kit: ' + words(); } card.hidden = false; };
let later; tool.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'nm') { kit.name = t.value.trim(); back || turnTo(true); } else if (t.id === 'no') { t.value = t.value.replace(/\D/g, ''); kit.number = t.value; } else kit[t.name] = t.name === 'pattern' ? +t.value : t.value;
  tour = 0; wear(); if (!card.hidden) { $('[name=Kit]').value = words(); clearTimeout(later); later = setTimeout(carry, 500); }
});
tool.addEventListener('submit', e => { e.preventDefault(); carry(); $('[name=Category]').value = 'Sports uniforms'; $('#quote').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); focusOn($('#quote h2')); });

import('./kit.js').then(m => m.makeKit(canvas, kit)).then(k => {
  jersey = k; fit(); stage.classList.add('live'); requestAnimationFrame(t => { last = t; frame(t); });
  canvas.addEventListener('webglcontextlost', () => { stage.classList.remove('live'); show.classList.add('flat'); });
  hold.onclick = () => { play = !play; hold.textContent = play ? 'Pause' : 'Play'; };
  canvas.addEventListener('pointerdown', e => { grab = e.clientX; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (grab === null) return; pull += (e.clientX - grab) * .009; grab = e.clientX; });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => grab = null));
  wear();
}).catch(e => { console.error('3D jersey did not load', e); show.classList.add('flat'); });

/* categories */
const cats = $$('.cats li');
const openCat = li => cats.forEach(c => { c.classList.toggle('open', c === li); c.querySelector('button').setAttribute('aria-expanded', c === li); });
cats.forEach(li => li.querySelector('button').onclick = () => openCat(li));
const goCat = (hash, go) => { const li = cats.find(c => '#' + c.id === hash); if (!li) return false; const list = $('.cats'); list.classList.add('snap'); openCat(li); list.offsetHeight; if (go) { (small.matches ? li : $('#categories')).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); li.querySelector('button').focus({ preventScroll: true }); } requestAnimationFrame(() => list.classList.remove('snap')); return true; };
addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a && goCat(a.hash, true)) { e.preventDefault(); history.replaceState(null, '', a.hash); } });
goCat(location.hash, true);

/* production reel */
const floor = $('.floor'), steps = $$('.steps li'), media = $$('.media>*'), rail = $$('.rail i'), stop = $('.stop'); let live = !calm, at = -1, near = false;
const films = media.filter(m => m.tagName === 'VIDEO'), roll = () => { films.forEach(v => near && live && media.indexOf(v) === at ? v.play().catch(() => {}) : v.pause()); stop.hidden = at < 2; };
const reel = () => { const r = floor.getBoundingClientRect(), vh = innerHeight; near = r.top < vh && r.bottom > 0; const p = clamp((-r.top + vh * .3) / (r.height - vh * .75), 0, .9999) * steps.length, n = Math.floor(p); rail.forEach((l, i) => l.style.setProperty('--f', clamp(p - i).toFixed(3))); if (n !== at) { at = n; media.forEach((m, i) => m.classList.toggle('on', i <= n)); steps.forEach((s, i) => { s.classList.toggle('on', i === n); s.classList.toggle('past', i < n); }); } };
let was = ''; const reelTick = () => { reel(); const k = at + '' + near; if (k !== was) { was = k; roll(); } };
new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); films.forEach(v => { v.src = `https://assets.mixkit.co/videos/${v.dataset.id}/${v.dataset.id}-${small.matches ? 360 : 720}.mp4`; v.preload = 'auto'; }); roll(); }, { rootMargin: '900px' }).observe(floor);
stop.textContent = live ? 'Pause video' : 'Play video'; stop.onclick = () => { live = !live; stop.textContent = live ? 'Pause video' : 'Play video'; roll(); };
addEventListener('scroll', reelTick, { passive: true }); addEventListener('resize', reelTick); reelTick();

/* shipping globe */
const SAY = { express: 'Samples and small orders, door to door.', air: 'Medium orders with a fixed date, from Sialkot or Lahore airport to yours.', sea: 'Large orders at the lowest cost per piece. By road to Karachi, then by ship.' };
let setGlobe, mode = 'express'; $$('.modes button').forEach(b => b.onclick = () => { mode = b.dataset.m; $$('.modes button').forEach(o => o.setAttribute('aria-pressed', o === b)); $('.route').textContent = SAY[mode]; setGlobe && setGlobe(mode); });
let globeOn; const startGlobe = () => { if (globeOn) return; globeOn = true; import('./globe.js').then(m => m.makeGlobe($('.globe canvas'), calm)).then(f => { setGlobe = f; f(mode); }).catch(err => { console.error('Globe did not load', err); $('.globe').hidden = true; }); };
new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); startGlobe(); }, { rootMargin: '700px' }).observe($('.ship'));
addEventListener('load', () => setTimeout(startGlobe, 2500)); // ready before the visitor scrolls there

/* enquiry */
$('#f').addEventListener('submit', e => { e.preventDefault(); const t = [...new FormData(e.target)].filter(x => x[1]).map(x => x.join(': ')).join('\n'); open('https://wa.me/923227314472?text=' + encodeURIComponent('Hello Pavo Sports, please send me a price.\n\n' + t), '_blank', 'noopener'); });
