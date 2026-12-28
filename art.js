/* Everything you see is drawn here with canvas shapes. `g` is the current drawing target. */
const TAU = Math.PI * 2, $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.floor(Math.random() * a.length)];
const hash = (x, y, s = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
const INK = '#281a2b';
let g = $('c').getContext('2d');

function oval(x, y, rx, ry, col, a = 0, line) { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), a, 0, TAU); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } }
function poly(pts, col, line = 1.6, ink = INK) { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = ink; g.lineWidth = line; g.lineJoin = 'round'; g.stroke(); } }
function box(x, y, w, h, r, col, line = 1.6) { if (REC && LITS.has(col)) REC.push([g.getTransform(), c => { c.fillStyle = col; c.fillRect(x + 1, y + 1, w - 2, h - 2); }]); g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fillStyle = col; g.fill(); if (line) { g.strokeStyle = INK; g.lineWidth = line; g.stroke(); } }
function curve(pts, col, w) { g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length > 4) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else g.lineTo(pts[2], pts[3]); g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.stroke(); }
function lin(x0, y0, x1, y1, ...cols) { const q = g.createLinearGradient(x0, y0, x1, y1); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c)); if (REC && LITS.has(cols[0])) litGrad.add(q); return q; }
function rad(x, y, r, ...cols) { const q = g.createRadialGradient(x - r * .3, y - r * .35, r * .1, x, y, r); cols.forEach((c, i) => q.addColorStop(i / (cols.length - 1), c)); return q; }
function glow(x, y, r, rgb, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
const shade = (x, y, rx, ry) => oval(x, y, rx, ry, 'rgba(20,18,45,.28)');

/* A sprite is drawn once, the first time it is needed; ax, ay is the point that stands on the ground.
   Each one also has a night picture: tinted blue, with its lit windows and signs drawn again on top.
   Pictures that have not been used for a while are thrown away, to keep memory low on phones. */
let NIGHT = 0, FRAME = 0, bytes = 0, live = [], REC = null;
const LITS = new Set(['#ffe08a', '#ffe28a', '#ffe9a0', '#ffe6a4', '#ffd98a', '#ffe9b0', '#fff0b0', '#fff0a0', '#fff6dc', '#fff2c4', '#ffe6a4', '#fff3b0', '#ff9a4a', '#ff7a4a', '#ff5a4a', '#fff8dc', '#fff4b8', '#ff4a3a']);
const litGrad = new WeakSet();
function sprite(w, h, ax, ay, fn, q = 1.5) { return { w, h, ax, ay, fn, q, day: null, nite: null, used: 0 }; }
function paint(s, night) {
  const cv = document.createElement('canvas'), old = g, oldRec = REC; cv.width = Math.ceil(s.w * s.q); cv.height = Math.ceil(s.h * s.q); g = cv.getContext('2d'); g.scale(s.q, s.q); g.translate(s.ax, s.ay);
  if (night) { REC = []; const fr = g.fillRect; g.fillRect = function (...r) { const f = this.fillStyle; if (typeof f === 'string' ? LITS.has(f) : litGrad.has(f)) REC.push([this.getTransform(), c => { c.fillStyle = f; c.fillRect(...r); }]); fr.apply(this, r); }; }
  g.save(); s.fn(); g.restore();
  if (night) { const list = REC; REC = null; delete g.fillRect; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(10,14,58,.6)'; g.fillRect(0, 0, cv.width, cv.height); for (const [m, f] of list) { g.setTransform(m); f(g); } g.restore(); }
  g = old; REC = oldRec; bytes += cv.width * cv.height * 4; live.push([s, night ? 'nite' : 'day']); return cv;
}
function pic(s, night) { const k = night ? 'nite' : 'day'; s.used = FRAME; return s[k] || (s[k] = paint(s, night)); }
function tidy(limit = 120e6) { if (bytes < limit) return; live.sort((a, b) => a[0].used - b[0].used); while (live.length && bytes > limit * .75 && live[0][0].used < FRAME - 90) { const [s, k] = live.shift(), c = s[k]; bytes -= c.width * c.height * 4; c.width = c.height = 0; s[k] = null; } }
function put(s, x, y, k = 1, al = 1) {
  const X = x - s.ax * k, Y = y - s.ay * k, W = s.w * k, H = s.h * k; if (NIGHT < 1) { g.globalAlpha = al; g.drawImage(pic(s), X, Y, W, H); } if (NIGHT > 0) { g.globalAlpha = al * NIGHT; g.drawImage(pic(s, 1), X, Y, W, H); } g.globalAlpha = 1;
}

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
  rock: ['#8d93a3', '#c69a68', '#a9c4de', '#5a5368'].map((c, k) => sprite(56, 46, 28, 38, () => {
    shade(2, 1, 22, 7); poly([[-20, 0], [-22, -12], [-12, -26], [3, -30], [17, -22], [21, -6], [16, 2]], c, 2); poly([[-22, -12], [-12, -26], [3, -30], [-2, -16], [-14, -9]], 'rgba(255,255,255,.35)', 0); poly([[21, -6], [16, 2], [-20, 0], [-14, -9], [6, -7]], 'rgba(30,20,50,.28)', 0);
    curve([-2, -16, 6, -7], 'rgba(30,20,50,.5)', 1); curve([6, -7, 17, -22], 'rgba(30,20,50,.3)', 1); if (k === 0) for (let i = 0; i < 9; i++) oval(-15 + i * 2, -9 + hash(i, 1) * 5, 3, 2, '#5f9a4a'); if (k === 2) poly([[-13, -25], [3, -31], [17, -23], [8, -21], [2, -24], [-6, -20]], '#fff', 0);
  })),
  bush: ['#2f7444', '#8a5a2b', '#6b9fb5'].map((c, k) => sprite(50, 38, 25, 32, () => { shade(1, 1, 19, 6); leaves(0, -12, 18, 12, k === 1 ? ['#7a4f2a', '#a87738', '#cf9d4a', '#e8c46c'] : k === 2 ? ['#4a7a94', '#84b2c8', '#cfe6f2', '#fff'] : ['#24573c', '#37804a', '#5aa24a', '#94c852'], 80, 9 + k); if (!k) for (let i = 0; i < 7; i++) oval(-13 + i * 4.4, -8 - hash(i, 3) * 13, 2, 2, '#ff5a6e'); })),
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