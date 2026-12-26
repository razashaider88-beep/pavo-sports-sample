// Shipping globe: real coastlines (Natural Earth, public domain) drawn with d3-geo.
import { geoOrthographic, geoPath, geoInterpolate, geoDistance, geoGraticule10 } from 'https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/+esm';
import { feature } from 'https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/+esm';

const HOME = [74.53, 32.49], KHI = [66.97, 24.8];
const CITY = { Dubai: [55.27, 25.2], London: [-.12, 51.5], Rotterdam: [4.4, 51.95], 'New York': [-74, 40.7], 'Los Angeles': [-118.2, 33.8], Sydney: [151.2, -33.9] };
const RED_SEA = [KHI, [60, 22], [52, 13.5], [43.5, 12.6], [38, 20], [33, 28.5], [32.4, 31.4]], GIB = [...RED_SEA, [24, 34], [11, 37.6], [-5.6, 36]];
const SEA = {
  Dubai: [KHI, [61, 24.4], [57, 25.9], [55.1, 25.3]],
  Rotterdam: [...GIB, [-10, 37.5], [-9.8, 43.5], [-5, 48.8], [1.5, 51], [4, 52]],
  London: [...GIB, [-10, 37.5], [-9.8, 43.5], [-5, 48.8], [1.2, 51.2], [.6, 51.5]],
  'New York': [...GIB, [-30, 39.5], [-60, 41], [-73.8, 40.4]],
  'Los Angeles': [KHI, [72, 14], [79.5, 5.5], [95, 5.8], [103.6, 1.1], [112, 12], [122, 21], [145, 35], [180, 44], [-150, 44], [-125, 36], [-118.4, 33.6]],
  Sydney: [KHI, [72, 14], [79.5, 5], [100, -14], [113, -34.5], [130, -38], [145, -40], [151.4, -36], [151.4, -33.9]],
};

export async function makeGlobe(canvas, calm) {
  const topo = await (await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/land-110m.json')).json();
  const land = feature(topo, topo.objects.land), grid = geoGraticule10(), x = canvas.getContext('2d');
  const proj = geoOrthographic().clipAngle(90), path = geoPath(proj, x);
  let W = 0, mode = 'express', t0 = performance.now(), rot = [-42, -24], grab = null, seen = false, raf = 0, idle = 0;
  const lines = () => Object.keys(CITY).map(n => mode === 'sea' ? [[HOME, KHI], SEA[n]] : [null, [HOME, CITY[n]]]);
  const spread = pts => { const out = []; for (let i = 0; i < pts.length - 1; i++) { const f = geoInterpolate(pts[i], pts[i + 1]), n = Math.max(2, Math.ceil(geoDistance(pts[i], pts[i + 1]) * 40)); for (let k = i ? 1 : 0; k <= n; k++) out.push(f(k / n)); } return out; };
  let routes = [];
  const build = () => { routes = lines().map(([road, r]) => ({ road, pts: spread(r) })); };
  const size = () => { const d = Math.min(2, devicePixelRatio), r = canvas.getBoundingClientRect(); if (!r.width) return; W = r.width; canvas.width = canvas.height = Math.round(W * d); x.setTransform(d, 0, 0, d, 0, 0); proj.translate([W / 2, W / 2]).scale(W / 2 - 4); };
  const line = c => { x.beginPath(); path({ type: 'LineString', coordinates: c }); x.stroke(); };
  const front = p => geoDistance(p, [-rot[0], -rot[1]]) < 1.45;
  const tag = (p, s, big) => {
    if (!front(p)) return; const [a, b] = proj(p);
    x.fillStyle = big ? '#d92d0a' : '#16181a'; x.beginPath(); x.arc(a, b, big ? 6 : 4, 0, 7); x.fill();
    x.font = `${big ? 700 : 600} ${W < 420 ? 13 : 15}px "Mona Sans",sans-serif`;
    const w = x.measureText(s).width, left = a + w + 14 > W || s === 'London'; x.textAlign = left ? 'right' : 'left';
    x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.92)'; x.lineJoin = 'round'; const tx = a + (left ? -10 : 10), ty = b + (s === 'Rotterdam' ? 16 : 5); x.strokeText(s, tx, ty); x.fillText(s, tx, ty);
  };
  const draw = now => {
    const g = calm ? 1 : Math.min(1, (now - t0) / 1500), e = 1 - (1 - g) ** 3;
    proj.rotate(rot); x.clearRect(0, 0, W, W);
    x.beginPath(); path({ type: 'Sphere' }); x.fillStyle = '#fff'; x.fill();
    x.beginPath(); path(grid); x.strokeStyle = '#eceef0'; x.lineWidth = 1; x.stroke();
    x.beginPath(); path(land); x.fillStyle = '#c3c9ce'; x.fill();
    x.lineCap = 'round';
    routes.forEach(r => {
      x.strokeStyle = '#d92d0a'; x.lineWidth = 2.5;
      if (r.road) { x.setLineDash([3, 5]); line(r.road); x.setLineDash([]); }
      const n = Math.max(2, Math.round(r.pts.length * e)); line(r.pts.slice(0, n));
      if (!calm && g === 1) { const k = ((now - t0) / (mode === 'sea' ? 9000 : 3600)) % 1, p = r.pts[Math.floor(k * (r.pts.length - 1))]; if (front(p)) { const [a, b] = proj(p); x.fillStyle = '#fff'; x.strokeStyle = '#d92d0a'; x.lineWidth = 2.5; x.beginPath(); x.arc(a, b, 4.5, 0, 7); x.fill(); x.stroke(); } }
    });
    Object.entries(CITY).forEach(([n, p]) => tag(p, n)); if (mode === 'sea') tag(KHI, 'Karachi'); tag(HOME, 'Sialkot', 1);
  };
  const loop = now => { raf = 0; if (!grab && !calm && now > idle) rot[0] = -34 + Math.sin((now - idle) / 9000 + Math.asin(Math.max(-1, Math.min(1, (base + 34) / 30)))) * 30; draw(now); if (seen && !calm) raf = requestAnimationFrame(loop); };
  let base = rot[0];
  const wake = () => { raf || (raf = requestAnimationFrame(loop)); };
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) wake(); }).observe(canvas);
  new ResizeObserver(() => { size(); wake(); }).observe(canvas);
  canvas.addEventListener('pointerdown', e => { grab = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!grab) return; rot[0] += (e.clientX - grab[0]) * .35; rot[1] = Math.max(-60, Math.min(60, rot[1] - (e.clientY - grab[1]) * .25)); grab = [e.clientX, e.clientY]; wake(); });
  ['pointerup', 'pointercancel'].forEach(n => canvas.addEventListener(n, () => { grab = null; rot[0] = ((rot[0] + 180) % 360 + 360) % 360 - 180; base = Math.max(-64, Math.min(-4, rot[0])); idle = base === rot[0] ? performance.now() + 2500 : Infinity; }));
  size(); build(); idle = performance.now(); wake();
  return m => { mode = m; t0 = performance.now(); build(); wake(); };
}
