/* Everything you see is drawn here with canvas shapes. `g` is the current drawing target. */
const TAU = Math.PI * 2, $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];
const hash = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const INK = '#281a2b';
let g = $('c').getContext('2d');

function oval(x, y, rx, ry, col, a = 0, line) { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a, 0, TAU); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } }
function poly(pts, col, line = 1.6, ink = INK) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = ink; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(); } }
function box(x, y, w, h, r, col, line = 1.6) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } }
function curve(pts, col, w) { g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length > 4) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else g.lineTo(pts[2], pts[3]); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
function lin(x0, y0, x1, y1, ...cols) { const q = g.createLinearGradient(x0, y0, x1, y1); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c)); return q; }
function rad(x, y, r, ...cols) { const q = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c)); return q; }
function glow(x, y, r, rgb, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
const shade = (x, y, rx, ry) => oval(x, y, rx, ry, 'rgba(20,18,45,.28)');

/* A sprite is drawn once at double size; ax, ay is the point that stands on the ground. */
function sprite(w, h, ax, ay, fn) {
  const cv = document.createElement('canvas'), old = g; cv.width = w * 2; cv.height = h * 2;
  g = cv.getContext('2d'); g.scale(2, 2); g.translate(ax, ay); fn(); g = old; return { cv, w, h, ax, ay };
}
const put = (s, x, y) => g.drawImage(s.cv, x - s.ax, y - s.ay, s.w, s.h);

function leaves(cx, cy, rx, ry, cols, n, seed) {
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; oval(cx + Math.cos(a) * rx * .72, cy + Math.sin(a) * ry * .72, rx * .4 + 1.6, ry * .4 + 1.6, INK); }
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; oval(cx + Math.cos(a) * rx * .72, cy + Math.sin(a) * ry * .72, rx * .4, ry * .4, cols[0]); }
  oval(cx, cy, rx * .8, ry * .8, cols[0]);
  const all = []; for (let i = 0; i < n; i++) { const a = hash(i, seed) * TAU, r = Math.sqrt(hash(i, seed, 1)); all.push([Math.cos(a) * r, Math.sin(a) * r, hash(i, seed, 2)]); }
  all.sort((a, b) => b[1] - a[1]);
  for (const [x, y, h] of all) { const l = clamp((-x * .5 - y * .85 + 1) / 2 + (h - .5) * .35, 0, .99); oval(cx + x * rx, cy + y * ry, 3 + h * 2.6, 2 + h * 1.4, cols[Math.floor(l * cols.length)], h * TAU); }
}
function trunk(w, h, c1 = '#8a5a3a', c2 = '#4d2f2a') {
  g.beginPath(); g.moveTo(-w * 1.7, 2); g.quadraticCurveTo(-w * .7, -3, -w * .6, -h); g.lineTo(w * .6, -h); g.quadraticCurveTo(w * .7, -3, w * 1.7, 2); g.quadraticCurveTo(w * .5, 0, 0, 4); g.quadraticCurveTo(-w * .5, 0, -w * 1.7, 2);
  g.fillStyle = lin(-w, 0, w, 0, c1, c2); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke();
  for (let i = 0; i < 5; i++) curve([-w * .4 + i * w * .2, -h + i * 4 % 9, -w * .4 + i * w * .2, -6 - i * 3 % 7], 'rgba(40,20,25,.35)', 1);
}
const oak = (cols, s) => sprite(96, 116, 48, 108, () => { shade(4, 1, 30, 9); trunk(7, 44); curve([0, -30, -9, -38, -16, -48], '#5e3a2e', 4); leaves(0, -66, 34, 30, cols, 190, s); leaves(-14, -50, 17, 13, cols, 60, s + 3); leaves(17, -52, 16, 13, cols, 60, s + 5); });
const pine = (cols, snow, s) => sprite(84, 124, 42, 116, () => {
  shade(3, 1, 24, 8); trunk(5, 26);
  for (let t = 0; t < 4; t++) {
    const y = -18 - t * 21, w = 34 - t * 6.5, top = y - 36, pts = [[0, top]];
    for (let i = 0; i <= 8; i++) pts.push([w - i / 8 * w * 2, y + (i % 2 ? -6 : 2) + hash(i, t, s) * 4]);
    poly(pts, lin(-w, y, w, y, cols[2], cols[1], cols[0]), 1.8);
    for (let i = 0; i < 26; i++) { const k = hash(i, t, s + 1), x = (hash(i, t, s + 2) * 2 - 1) * w * k * .85, yy = top + k * 33; curve([x, yy, x * 1.12, yy + 5], x < 0 ? cols[3] : cols[1], 1.3); }
    if (snow) { g.beginPath(); g.moveTo(0, top - 1); for (let i = 0; i <= 6; i++) g.lineTo(-w * .62 + i / 6 * w * 1.24, top + 21 + (i % 2 ? 6 : -1)); g.closePath(); g.fillStyle = lin(-w, 0, w, 0, '#ffffff', '#c3d9f2'); g.fill(); }
  }
});
const ART = {
  oak: [oak(['#24573c', '#2f7444', '#469448', '#74b44b', '#a8d058'], 1), oak(['#2a5a34', '#3b7f3d', '#5b9f42', '#8dbd4a', '#c4d95c'], 2)],
  dark: [oak(['#173f42', '#1d5a50', '#2b7759', '#4b965c', '#7ab55e'], 4), pine(['#143a3f', '#1c5650', '#2d7559', '#4c955f'], 0, 5), oak(['#5b2f45', '#8f3d43', '#c05a3c', '#e28a3e', '#f6bd55'], 6)],
  snowy: [pine(['#1f4560', '#2d6175', '#458291', '#6aa5ab'], 1, 7), pine(['#263d62', '#35587c', '#4d7a9a', '#78a4bb'], 1, 8)],
  dead: [sprite(84, 96, 42, 90, () => { shade(3, 1, 20, 6); const b = (p, w) => { curve(p, INK, w + 2.5); curve(p, '#5a4a5e', w); curve(p.map((v, i) => i % 2 ? v : v - w * .2), '#8b7a8c', w * .3); }; b([0, -30, -8, -46, -28, -58], 6); b([0, -38, 10, -54, 27, -62], 6); b([-14, -50, -18, -62, -13, -76], 3.5); b([15, -54, 20, -66, 14, -80], 3.5); b([0, 0, -3, -30, 2, -56], 11); })],
  rock: ['#8d93a3', '#c69a68', '#a9c4de', '#5a5368'].map((c, k) => sprite(56, 46, 28, 38, () => {
    shade(2, 1, 22, 7); poly([[-20, 0], [-22, -12], [-12, -26], [3, -30], [17, -22], [21, -6], [16, 2]], c, 2); poly([[-22, -12], [-12, -26], [3, -30], [-2, -16], [-14, -9]], 'rgba(255,255,255,.35)', 0); poly([[21, -6], [16, 2], [-20, 0], [-14, -9], [6, -7]], 'rgba(30,20,50,.28)', 0);
    curve([-2, -16, 6, -7], 'rgba(30,20,50,.5)', 1); curve([6, -7, 17, -22], 'rgba(30,20,50,.3)', 1); if (k === 0) for (let i = 0; i < 9; i++) oval(-15 + i * 2, -9 + hash(i, 1) * 5, 3, 2, '#5f9a4a'); if (k === 2) poly([[-13, -25], [3, -31], [17, -23], [8, -21], [2, -24], [-6, -20]], '#fff', 0);
  })),
  crystal: [sprite(60, 66, 30, 58, () => { shade(0, 1, 22, 7); for (const [x, h, w, a] of [[-13, 26, 8, -.3], [13, 30, 8, .28], [0, 48, 11, 0]]) { g.save(); g.translate(x, 0); g.rotate(a); poly([[-w, -4], [-w, -h + 10], [0, -h], [w, -h + 10], [w, -4], [0, 2]], lin(-w, 0, w, 0, '#dffaff', '#7fc8f0', '#4a86d0')); poly([[-w, -h + 10], [0, -h], [0, 2], [-w, -4]], 'rgba(255,255,255,.35)', 0); g.restore(); } })],
  pillar: [0, 1].map(k => sprite(48, 90, 24, 82, () => { shade(3, 1, 20, 7); const h = k ? 34 : 66; box(-11, -h, 22, h - 5, 1, lin(-11, 0, 11, 0, '#b0a6bd', '#6b6080')); for (let i = -7; i < 10; i += 5) curve([i, -h + 4, i, -8], 'rgba(40,25,55,.35)', 1.4); box(-15, -8, 30, 9, 2, '#8a7f9c'); if (k) poly([[-11, -h + 1], [-7, -h - 7], [-1, -h - 2], [5, -h - 9], [11, -h + 1]], '#b0a6bd'); else box(-15, -h - 8, 30, 10, 2, '#c3b9d0'); for (let i = 0; i < 7; i++) oval(-10 + hash(i, 4) * 5, -12 - i * 5, 2.8, 2, '#4d7a55'); })),
  bush: ['#2f7444', '#8a5a2b', '#6b9fb5'].map((c, k) => sprite(50, 38, 25, 32, () => { shade(1, 1, 19, 6); leaves(0, -12, 18, 12, k === 1 ? ['#7a4f2a', '#a87738', '#cf9d4a', '#e8c46c'] : k === 2 ? ['#4a7a94', '#84b2c8', '#cfe6f2', '#fff'] : ['#24573c', '#37804a', '#5aa24a', '#94c852'], 80, 9 + k); if (!k) for (let i = 0; i < 7; i++) oval(-13 + i * 4.4, -8 - hash(i, 3) * 13, 2, 2, '#ff5a6e'); })),
  herb: [sprite(36, 40, 18, 34, () => { shade(0, 0, 9, 3); for (const s of [-1, 0, 1]) { curve([0, 0, s * 6, -8, s * 9, -18 - (s ? 0 : 6)], '#3f9a52', 2.4); for (let k = 0; k < 5; k++) oval(s * 9 + Math.cos(k * TAU / 5) * 3, -20 - (s ? 0 : 6) + Math.sin(k * TAU / 5) * 3, 2.6, 2.6, '#b79bff'); oval(s * 9, -20 - (s ? 0 : 6), 1.8, 1.8, '#fff2a0'); } })],
  chest: [0, 1].map(o => sprite(48, 48, 24, 40, () => { shade(0, 1, 20, 6); if (o) { box(-17, -33, 34, 14, 5, '#5a3327'); box(-15, -21, 30, 6, 1, '#2a1520'); } box(-17, -18, 34, 19, 3, lin(0, -18, 0, 1, '#b8763c', '#7a4529')); if (!o) box(-17, -30, 34, 14, 7, lin(0, -30, 0, -16, '#d8954e', '#a5652f')); for (const x of [-12, 8]) box(x, o ? -18 : -30, 4, o ? 19 : 31, 1, '#ffcf5e', 1); if (!o) box(-4, -20, 8, 9, 2, '#ffe08a'); })),
};

/* ---------- people ---------- */
const CLASSES = {};
function person(x, y, o, dir = 0, flip = 1, step = 0, swing = 0, t = 0) {
  g.save(); g.translate(x, y); if (dir === 2) g.scale(flip, 1);
  const s = Math.sin(step), bob = Math.abs(Math.cos(step)) * (step ? 1.6 : 0) + Math.sin(t * 2.4) * .5, up = dir === 1, side = dir === 2, skin = o.skin || '#f7c9a0', L = 1.5;
  if (o.long && !up) oval(side ? -4 : 0, -30, side ? 9 : 13.5, 13, o.hair, 0, L);
  if (o.cape && !up) poly([[-9, -25 - bob], [9, -25 - bob], [12 - (side ? 14 : 0), -5 + s], [-12 - (side ? 4 : 0), -5 - s]], o.cape, L);
  for (const k of [-1, 1]) { const lx = side ? k * s * 5 : k * 4.4, ly = side ? -Math.max(0, k * s) * 2 : -Math.max(0, k * s) * 3.5; box(lx - 3, -12 + ly, 6, 9, 2, o.pants, L); box(lx - 3.6 + (side ? 1 : 0), -5 + ly, 7.6, 5.5, 2.4, '#5a3a30', L); }
  g.translate(0, -bob);
  const arm = (k, front) => { const ax = side ? 0 : k * 10, sw = side ? k * s * 5 : 0, lift = front && swing ? -7 * swing : 0; curve([ax * .9, -22, ax + k, -17, ax + sw + k, -13 + lift + (side ? 0 : k * s * 2)], INK, 7.4); curve([ax * .9, -22, ax + k, -17, ax + sw + k, -13 + lift + (side ? 0 : k * s * 2)], o.top, 4.8); oval(ax + sw + k, -12 + lift + (side ? 0 : k * s * 2), 2.9, 2.9, skin, 0, 1.2); };
  arm(-1); const w = o.robe ? 13 : 10; poly([[-7.5, -26], [7.5, -26], [w, o.robe ? -5 : -10], [-w, o.robe ? -5 : -10]], lin(-10, 0, 10, 0, o.top, o.top), L);
  poly([[1, -25], [7, -25], [w - 1, o.robe ? -6 : -11], [3, o.robe ? -6 : -11]], 'rgba(30,15,50,.22)', 0); g.fillStyle = o.trim; g.fillRect(-w + 2.6, -15.5, w * 2 - 5.2, 2.8); if (!up) { oval(side ? 4 : 0, -14, 2, 2, '#fff0b0', 0, .8); if (o.apron) box(-5, -14, 10, 9, 2, o.apron, 1); }
  if (o.pauldron) for (const k of [-1, 1]) oval(k * 8.5, -23.5, 4.6, 3.7, '#c5cbdc', 0, 1.3);
  if (o.cape && up) { poly([[-9, -26], [9, -26], [12, -4 + s], [0, -2], [-12, -4 - s]], o.cape, L); curve([-3, -21, -4, -6], 'rgba(0,0,0,.2)', 1.4); }
  arm(1, true);
  if (o.weapon) {
    const hx = side ? 6 : 12, a = o.weapon === 'sword' || o.weapon === 'bat' ? (swing ? -1.5 + (1 - swing) * 3 : .5) : 0; g.save(); g.translate(hx, -13 - (swing ? 3 : 0)); g.rotate(a * (up ? -1 : 1));
    if (o.weapon === 'sword') { poly([[-2.4, -4], [-2.4, -23], [0, -28], [2.4, -23], [2.4, -4]], lin(-3, 0, 3, 0, '#fff', o.steel || '#9fb2cc'), 1.3); box(-6, -5, 12, 3, 1, '#ffcf5e', 1.1); box(-1.4, -2, 2.8, 6, 1, '#6d3b2a', 1); }
    if (o.weapon === 'bat') { poly([[-1.6, 5], [-1.8, -8], [-3.8, -20], [-3.4, -28], [3.4, -28], [3.8, -20], [1.8, -8], [1.6, 5]], lin(-4, 0, 4, 0, o.steel || '#ffd9a0', '#b9773f'), 1.4); oval(0, 5, 2.8, 1.8, '#8a5230', 0, 1); }
    if (o.weapon === 'ball') { oval(0, -2, 5.4, 5.4, o.steel || '#fff', 0, 1.4); curve([-3, -5, -.6, -2, -3, 1], '#d8443c', 1.1); curve([3, -5, .6, -2, 3, 1], '#d8443c', 1.1); }
    if (o.weapon === 'staff') { curve([0, 11, 0, -22], INK, 4.6); curve([0, 11, 0, -22], '#96603c', 2.4); oval(0, -26, 5, 5, o.steel || '#7fe8ff', 0, 1.4); oval(-1.6, -27.6, 1.7, 1.7, '#fff'); }
    g.restore();
  }
  // head
  const hy = -35; if (o.long && up) oval(side ? -3 : 0, hy + 5, side ? 9 : 12.5, 12, o.hair, 0, L);
  oval(0, hy, 11.5, 11, skin, 0, L); if (!side) for (const k of [-1, 1]) oval(k * 11.2, hy + 1.6, 2.2, 2.8, skin, 0, 1.1);
  if (!up) {
    const eyes = side ? [5.6] : [-4.6, 4.6], blink = (t + 1) % 3.7 < .12; for (const e of eyes) { if (blink) curve([e - 2, hy + 1.6, e + 2, hy + 1.6], INK, 1.3); else { oval(e, hy + 1.4, 2.1, 3, INK); oval(e - .6, hy + .3, .9, 1, '#fff'); } oval(e + (side ? -2 : Math.sign(e) * 2.6), hy + 5.3, 2.2, 1.3, 'rgba(255,100,90,.38)'); }
    if (!o.beard) curve([side ? 6 : -1.7, hy + 6.2, side ? 7.6 : 0, hy + 7.6, side ? 9 : 1.7, hy + 6.2], '#7a3535', 1.1);
    if (o.beard) { g.beginPath(); g.moveTo(-10, hy + 3); g.quadraticCurveTo(-9, hy + 17, side ? 5 : 0, hy + 19); g.quadraticCurveTo(10, hy + 16, 10.5, hy + 3); g.quadraticCurveTo(0, hy + 8, -10, hy + 3); g.fillStyle = o.beard; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.2; g.stroke(); }
    g.beginPath(); g.moveTo(-12, hy + 2); g.quadraticCurveTo(-14, hy - 14, 0, hy - 13.5); g.quadraticCurveTo(14, hy - 14, 12, hy + (side ? -3 : 2)); g.quadraticCurveTo(9, hy - 5, 5, hy - 4); g.quadraticCurveTo(2, hy - 7, -2, hy - 3.5); g.quadraticCurveTo(-6, hy - 6.5, -8, hy - 2); g.closePath(); g.fillStyle = o.hair; g.fill(); g.strokeStyle = INK; g.lineWidth = L; g.stroke(); curve([-7, hy - 9, -2, hy - 12, 4, hy - 10], 'rgba(255,255,255,.35)', 1.8);
  } else { oval(0, hy - 1.4, 12.4, 12, o.hair, 0, L); curve([-6, hy - 8, 0, hy - 11, 5, hy - 8], 'rgba(255,255,255,.35)', 1.8); }
  if (o.cap || o.helmet) { const q = o.cap || o.helmet; g.beginPath(); g.moveTo(-12.6, hy - 3); g.quadraticCurveTo(-13, hy - 15, 0, hy - 15.5); g.quadraticCurveTo(13, hy - 15, 12.6, hy - 3); g.quadraticCurveTo(0, hy - 7, -12.6, hy - 3); g.fillStyle = q; g.fill(); g.strokeStyle = INK; g.lineWidth = L; g.stroke(); if (!up) { oval(side ? 12 : 0, hy - 4, side ? 8 : 10, 2.9, q, 0, L); label('NY', side ? 4 : 0, hy - 7.4, 6.5, '#fff'); } oval(0, hy - 15.6, 1.6, 1.2, '#fff', 0, .8); }
  if (o.tophat) { oval(0, hy - 8, 17, 4.6, o.tophat, 0, L); poly([[-10, hy - 9], [-11, hy - 27], [11, hy - 27], [10, hy - 9]], lin(-11, 0, 11, 0, '#5a4890', o.tophat), L); oval(0, hy - 27, 11, 2.8, '#6a58a4', 0, 1.2); g.fillStyle = o.trim; g.fillRect(-9.6, hy - 14, 19.2, 3.6); }
  if (o.chef) { box(-9, hy - 17, 18, 9, 2, '#fff', L); for (const x of [-7, 0, 7]) oval(x, hy - 20, 6.4, 6, '#fff', 0, 1.2); g.fillStyle = '#fff'; g.fillRect(-10, hy - 19, 20, 4); }
  if (o.hat) { oval(0, hy - 7, 18, 5, o.hat, 0, L); g.beginPath(); g.moveTo(-10, hy - 8); g.quadraticCurveTo(-9, hy - 19, 0, hy - 19); g.quadraticCurveTo(9, hy - 19, 10, hy - 8); g.closePath(); g.fillStyle = o.hat; g.fill(); g.strokeStyle = INK; g.stroke(); curve([-9, hy - 10, 0, hy - 8, 9, hy - 10], o.trim, 2.8); }
  g.restore();
}

/* ---------- creatures: drawn standing at 0,0 ---------- */
const eye = (x, y, r = 2.4, c = INK) => { oval(x, y, r * 1.35, r * 1.6, '#fff', 0, .9); oval(x + r * .3, y + .4, r * .75, r, c); };
const legs = (n, w, len, y, t, col, th) => { for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const x = s * w * .55, yy = y + (k - (n - 1) / 2) * w * .42, m = Math.sin(t * 11 + k * 2 + s) * 3; curve([x, yy, x + s * len * .7, yy - 6, x + s * len, yy + 6 + m], INK, th + 2); curve([x, yy, x + s * len * .7, yy - 6, x + s * len, yy + 6 + m], col, th); } };
const BEAST = {
  slime(t) { const q = Math.sin(t * 5) * .1; g.scale(1 + q, 1 - q); g.beginPath(); g.moveTo(-16, 0); g.quadraticCurveTo(-18, -24, 0, -25); g.quadraticCurveTo(18, -24, 16, 0); g.quadraticCurveTo(0, 5, -16, 0); g.fillStyle = rad(0, -12, 20, '#d2ffb0', '#66c95e', '#2d8a62'); g.fill(); g.strokeStyle = INK; g.lineWidth = 1.7; g.stroke(); oval(-7, -18, 4, 2.6, 'rgba(255,255,255,.75)', -.5); oval(6, -6, 2, 2, 'rgba(255,255,255,.35)'); oval(-9, -4, 1.4, 1.4, 'rgba(255,255,255,.35)'); eye(-4, -11); eye(6, -11); curve([-1, -5, 1, -3, 4, -5], INK, 1.4); poly([[-2, -25], [-6, -33], [2, -28], [8, -34], [5, -25]], '#7fd05a', 1.2); },
  imp(t) { const f = Math.sin(t * 14) * 7; g.translate(0, -8 + Math.sin(t * 4) * 3); for (const s of [-1, 1]) poly([[s * 7, -16], [s * 25, -28 + f], [s * 22, -16 + f * .5], [s * 17, -11 + f * .3], [s * 8, -9]], '#5f9fe0', 1.5); curve([-6, -4, -17, -2, -19, -11], INK, 4); curve([-6, -4, -17, -2, -19, -11], '#7fc0f2', 2); oval(0, -11, 9.5, 10.5, rad(0, -13, 12, '#e4f8ff', '#8fc9f5', '#4a7fc8'), 0, 1.6); oval(0, -22, 9.5, 8.5, '#a8daf8', 0, 1.6); for (const s of [-1, 1]) poly([[s * 4, -28], [s * 10, -38], [s * 9.4, -25]], '#eefcff', 1.3); eye(-3.5, -22, 2, '#2a3aa0'); eye(4.5, -22, 2, '#2a3aa0'); poly([[-2, -17], [4, -17], [1, -14]], '#fff', .9); },
  yeti(t, m) { const s = Math.sin(t * 7) * (m ? 4 : 1); for (const k of [-1, 1]) oval(k * 9 + s * k * .5, -3, 8.5, 5, '#8aa8c8', 0, 1.7); for (const k of [-1, 1]) { const p = [k * 16, -34, k * 28, -24, k * 25, -11 + s * k]; curve(p, INK, 14); curve(p, '#d9e8f6', 11); oval(k * 25, -9 + s * k, 6, 5.6, '#7f98bd', 0, 1.6); } leaves(0, -25, 19, 21, ['#93b3d3', '#b6cee6', '#dcebf8', '#fff'], 90, 3); oval(1, -32, 11, 9.5, '#7f98bd', 0, 1.6); eye(-3, -34, 2, '#b02a4a'); eye(6, -34, 2, '#b02a4a'); curve([-5, -27, 1, -24, 7, -27], INK, 1.8); for (const x of [-3, 5]) poly([[x - 1.6, -26], [x, -30], [x + 1.6, -26]], '#fff', .8); for (const k of [-1, 1]) curve([k * 11, -45, k * 19, -49, k * 18, -57], '#e8d8b8', 4.6); },
  shade(t) { g.translate(0, -5 + Math.sin(t * 3) * 3); g.globalAlpha = .88; g.beginPath(); g.moveTo(-14, -20); g.quadraticCurveTo(-13, -42, 1, -43); g.quadraticCurveTo(15, -42, 15, -20); for (let i = 0; i < 5; i++) g.lineTo(15 - i * 7 - 3, (i % 2 ? -5 : 5) + Math.sin(t * 6 + i) * 2.4); g.closePath(); g.fillStyle = lin(0, -43, 0, 4, '#7a5bb0', '#3a2a68', '#1c1840'); g.fill(); g.strokeStyle = '#150f2b'; g.lineWidth = 1.8; g.stroke(); oval(2, -28, 9, 10, '#120c28'); g.shadowColor = '#ff5a8a'; g.shadowBlur = 9; oval(-1.6, -29, 2.2, 3, '#ff86a8'); oval(6, -29, 2.2, 3, '#ff86a8'); g.shadowBlur = 0; for (const k of [-1, 1]) curve([k * 13, -23, k * 22, -20, k * 21, -11 + Math.sin(t * 5) * 3], '#4c3a85', 5); g.globalAlpha = 1; },
  /* bosses */
  drake(t, m, a) { g.scale(1.45, 1.45); const f = Math.sin(t * 5) * 12; for (const s of [-1, 1]) poly([[-2, -38], [-24 * s - 8, -76 + f], [-46 * s - 8, -60 + f], [-39 * s - 6, -46 + f * .6], [-27 * s - 6, -40 + f * .4], [-18 * s - 4, -28]], s > 0 ? '#5c9fd8' : '#4a7fbe', 2); let p = [-18, -16, -44, -8, -50, -26 + Math.sin(t * 3) * 6]; curve(p, INK, 14); curve(p, '#7fbbe8', 10.6); poly([[-55, -24], [-50, -40], [-43, -26]], '#e4fbff', 1.6); for (const x of [-14, 12]) { curve([x, -14, x - 3, 0], INK, 12); curve([x, -14, x - 3, 0], '#6aa8dc', 9); for (const d of [-4, 0, 4]) curve([x - 3 + d, 0, x - 1 + d, 3], '#fff', 2); } oval(-1, -24, 25, 17, rad(-3, -30, 28, '#e4fbff', '#8ccaf0', '#3f74b8'), 0, 2.2); oval(4, -17, 16, 8, '#dff4ff'); for (let i = 0; i < 4; i++) curve([-7 + i * 7, -23, -6 + i * 7, -11], '#9cc8e6', 1.4); for (let i = 0; i < 5; i++) poly([[-23 + i * 8, -37], [-20 + i * 8, -49], [-15 + i * 8, -38]], '#e4fbff', 1.4); p = [16, -30, 32, -34, 30, -54]; curve(p, INK, 17); curve(p, '#8ccaf0', 13.4); poly([[24, -64], [15, -79], [31, -70]], '#fff', 1.6); oval(32, -60, 12, 10, '#a5daf6', 0, 2); poly([[36, -66], [57, -59 - a * 5], [54, -53 - a * 5], [36, -54]], '#a5daf6', 1.8); if (a) poly([[37, -53], [53, -48], [38, -46]], '#6aa8dc', 1.6); for (const x of [43, 48]) poly([[x, -55 - a * 4], [x + 2, -50 - a * 4], [x + 4, -55 - a * 4]], '#fff', .8); poly([[34, -69], [30, -83], [41, -70]], '#fff', 1.6); eye(35, -62, 2.6, '#ff8a2b'); },
  king(t, m, a) { g.translate(0, -8 + Math.sin(t * 2) * 4); g.scale(1.55, 1.55); g.beginPath(); g.moveTo(-15, -56); for (let i = 0; i < 8; i++) g.lineTo(-37 + i * 10.5, (i % 2 ? -5 : 7) + Math.sin(t * 4 + i) * 3); g.lineTo(15, -56); g.closePath(); g.fillStyle = lin(0, -56, 0, 6, '#6d2f5a', '#331b4c', '#150f2b'); g.fill(); g.strokeStyle = '#120a20'; g.lineWidth = 2.2; g.stroke(); poly([[-14, -55], [14, -55], [18, -26], [0, -16], [-18, -26]], lin(-18, 0, 18, 0, '#7f7a9c', '#3a3458'), 2); for (let i = 0; i < 3; i++) curve([-11, -46 + i * 8, 0, -41 + i * 8, 11, -46 + i * 8], '#ffcf7d', 1.6); g.shadowColor = '#ff6a3c'; g.shadowBlur = 16; oval(0, -36, 5, 6, '#ff9a4a', 0, 1.6); g.shadowBlur = 0; for (const s of [-1, 1]) { poly([[s * 11, -58], [s * 30, -63], [s * 25, -46], [s * 13, -45]], '#8f8aac', 2); const q = [s * 21, -48, s * 34, -38, s * 31, -25 - a * 15]; curve(q, INK, 9); curve(q, '#4c4670', 6); } g.save(); g.translate(31, -25 - a * 15); g.rotate(.25 - a * .9); poly([[-4, 6], [-5, -44], [0, -55], [5, -44], [4, 6]], lin(-5, 0, 5, 0, '#ffd0b0', '#c23a5a', '#5a1f4a'), 2); box(-10, 3, 20, 4, 2, '#ffcf7d', 1.6); g.restore(); oval(0, -68, 13, 14, '#17102c', 0, 2); g.shadowColor = '#ff5a3c'; g.shadowBlur = 12; for (const s of [-1, 1]) poly([[s * 2, -68], [s * 9, -72], [s * 8, -65]], '#ffb06a', 0); g.shadowBlur = 0; poly([[-15, -76], [-19, -96], [-9, -85], [0, -101], [9, -85], [19, -96], [15, -76]], lin(0, -100, 0, -76, '#fff0a8', '#d08a35'), 2); oval(0, -82, 3, 3.6, '#d43f55', 0, 1.2); },
  /* companions */
  fox(t, m) { const s = Math.sin(t * 14) * (m ? 4 : 0); for (const [x, k] of [[-6, 1], [6, -1]]) curve([x, -6, x + s * k, 0], '#5a2f2a', 4); g.beginPath(); g.moveTo(-8, -9); g.quadraticCurveTo(-24, -24, -23, -7 + Math.sin(t * 6) * 3); g.quadraticCurveTo(-16, -3, -7, -6); g.fillStyle = '#ff9a4a'; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.4; g.stroke(); oval(-21, -10 + Math.sin(t * 6) * 2, 3.4, 4, '#fff4e0'); oval(0, -9, 10, 6, '#ff8a3a', 0, 1.4); oval(10, -14, 7, 6.4, '#ff9a4a', 0, 1.4); for (const x of [6, 12]) poly([[x - 2, -18], [x, -26], [x + 4, -19]], '#ff8a3a', 1.2); oval(14, -11, 4, 2.7, '#fff4e0'); oval(17, -12, 1.3, 1.1, INK); oval(11, -15, 1.4, 1.8, INK); },
  owl(t) { g.translate(0, -26 + Math.sin(t * 3) * 3); const f = Math.sin(t * 9) * 7; for (const s of [-1, 1]) poly([[s * 6, -5], [s * 21, -8 + f], [s * 16, 2 + f * .5], [s * 6, 4]], '#8a6a9c', 1.4); oval(0, 0, 9, 10.5, '#b79acb', 0, 1.5); oval(0, 3, 5.6, 6.4, '#f5e8f2'); for (const s of [-1, 1]) { poly([[s * 3, -9], [s * 9, -15], [s * 8, -6]], '#8a6a9c', 1.2); oval(s * 3.7, -4, 3.7, 3.7, '#fff', 0, 1.1); oval(s * 3.4, -4, 1.7, 1.9, INK); } poly([[-1.8, -1.6], [1.8, -1.6], [0, 2]], '#ffb13b', .9); },
  dollop(t) { g.scale(.62, .62); BEAST.slime(t); for (const s of [-1, 1]) oval(s * 4, -36, 4.4, 4, '#ff7fa5', s * .5, 1.2); oval(0, -36, 2.2, 2.2, '#ffe27a'); }
};

const ICON = {
  bat: '<path d="M20.5 2.500q2 2 0 4L9 17l-3-3L16.5 2.500q2-2 4 0z" fill="#ffd090"/><path d="M8 15l-5 6" stroke="#b9773f" stroke-width="3" stroke-linecap="round"/>',
  ball: '<circle cx="12" cy="12" r="9.5" fill="#fff"/><path d="M6 5q5 7 0 14M18 5q-5 7 0 14" fill="none" stroke="#e0493f" stroke-width="1.8"/>',
  staff: '<path d="M4 21L14 9" stroke="#b9794a" stroke-width="3.4" stroke-linecap="round"/><circle cx="17" cy="6" r="4.4" fill="#8fecff"/>',
  armor: '<path d="M8 3q4 3 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5z" fill="#6fb0f0"/><path d="M12 5v16M9 15h6" stroke="#28509a" stroke-width="1.6" fill="none"/>',
  charm: '<rect x="2" y="6" width="20" height="13" rx="2" fill="#ffcf2e"/><path d="M2 9h20" stroke="#2a2238" stroke-width="2.4"/><path d="M6 15h7" stroke="#2f62c0" stroke-width="2.6"/>',
  dodge: '<path d="M3 8h9M2 13h7M4 18h6" stroke="#b8d8ff" stroke-width="2.4" stroke-linecap="round"/><path d="M13 4l8 8-8 8" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  fire: '<path d="M12 1q8 8 7 14a7 7 0 0 1-14 0q0-4 4-7 0 3 2 4 3-4 1-11z" fill="#ff8a3a"/><path d="M12 12q4 4 3 7a3 3 0 0 1-6 0q0-3 3-7z" fill="#ffe27a"/>',
  frost: '<path d="M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3l3 3 3-3M9 21l3-3 3 3" stroke="#b8f0ff" stroke-width="2.2" stroke-linecap="round" fill="none"/>',
  storm: '<path d="M14 1L4 14h7l-2 9 11-14h-7z" fill="#ffe25a"/>',
  potion: '<path d="M3 6q9-4 18 0l-9 16z" fill="#ffcf5e"/><path d="M3 6q9-4 18 0" stroke="#c9803f" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="9" cy="9" r="2" fill="#d8443c"/><circle cx="14.5" cy="10" r="2" fill="#d8443c"/><circle cx="12" cy="15" r="1.7" fill="#d8443c"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2" fill="#8fa9cf"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#8fa9cf" stroke-width="2.4"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;