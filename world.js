/* New York in 100 x 100 tiles: Midtown in the middle, Central Park north, Rockefeller Center west, Coney Island east, Liberty Island south. */
const N = 100, TS = 32, CITY = 0, PARK = 1, SAND = 2, SNOW = 3, PATH = 4, STONE = 5, WATER = 6, ISLE = 7, ROAD = 8, PLANK = 9, ICE = 10;
const ter = new Uint8Array(N * N), biomeAt = new Uint8Array(N * N);
const at = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? WATER : ter[y * N + x];
const mix = (a, b, t) => a + (b - a) * t;
function noise(x, y, s) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return mix(mix(hash(X, Y, s), hash(X + 1, Y, s), a), mix(hash(X, Y + 1, s), hash(X + 1, Y + 1, s), a), b); }

const BIOME = { [CITY]: 'Midtown', [PARK]: 'Central Park', [SAND]: 'Coney Island', [SNOW]: 'Rockefeller Center', [ISLE]: 'Liberty Island' };
const ARENA = { forest: [50, 12], sand: [88, 50], snow: [12, 50], hollow: [62, 87] };
const SHRINES = { town: ['Times Square', 50, 55], forest: ['Central Park', 46, 27], sand: ['Coney Island', 77, 53], snow: ['Rockefeller Center', 23, 53], south: ['Battery Park', 53, 68] };
const DOG = [40, 30], near = (x, y, p, r) => Math.hypot(x - p[0], y - p[1]) < r;

for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const i = y * N + x, isle = Math.hypot(x - 62, y - 87) + noise(x / 2, y / 2, 6) * 1.6;
  let b = x > 70 ? SAND : y < 35 && x > 26 + noise(x / 5, y / 5, 1) * 5 ? PARK : x < 34 ? SNOW : CITY; if (y > 77 && x < 71) b = isle < 14 ? ISLE : CITY;
  biomeAt[i] = b; let t = b;
  if (b === CITY && y < 78 && ((x - 49 + 120) % 12 < 3 || (y - 49 + 110) % 11 < 3)) t = ROAD;
  const pond = (px, py, r) => Math.hypot(x - px, (y - py) * 1.2) + noise(x / 3, y / 3, 3) * 2.4 < r;
  if (pond(60, 21, 6) || pond(35, 20, 5) || x > 65.6 + noise(1, y / 5, 8) && x < 71 || y > 77 && x < 71 && isle > 11.6) t = WATER;
  if (Math.min(x, y, N - 1 - x, N - 1 - y) + noise(x / 4, y / 4, 4) * 4 < 4.5) t = WATER;
  if (Math.hypot(x - 50, y - 50) < 5.6 || b === ISLE && Math.hypot(x - 62, y - 87) < 6.8) t = STONE;
  if (Math.hypot(x - 12, (y - 50) * 1.15) < 6.4) t = ICE;
  ter[i] = t;
}
(function paths() {
  const road = (x0, y0, x1, y1, s, amp = 2.4) => { const n = Math.hypot(x1 - x0, y1 - y0) * 2; for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(t * Math.PI * 3 + s) * amp * Math.sin(t * Math.PI), a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, X = Math.round(mix(x0, x1, t) + Math.cos(a) * w), Y = Math.round(mix(y0, y1, t) + Math.sin(a) * w); for (const [p, q] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const k = (Y + q) * N + X + p, o = ter[k]; if (o === STONE || o === ICE || o === ROAD) continue; ter[k] = o === WATER || biomeAt[k] === SAND ? PLANK : biomeAt[k] === PARK ? PATH : ROAD; } } };
  road(50, 34, 50, 12, 3); road(46, 27, 54, 27, 1, 0); road(48, 50, 18, 50, 1, 0); road(52, 50, 88, 50, 2, 0); road(54, 73, 61, 86, 5, 0);
})();

/* Things standing on the map. Each has a solid circle (r) or box (bw, bh). */
const things = [], cells = new Map(), key = (x, y) => y * N + x;
function add(kind, x, y, o = {}) { const e = { kind, x, y, r: 0, v: 0, ...o }; things.push(e); const k = key(Math.floor(x / TS), Math.floor(y / TS)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(e); return e; }
const T = (x, y) => [x * TS + 16, y * TS + 16];
const NPCS = {
  rosa: { name: 'Captain Rosa', x: 47.6, y: 52.4, look: { hair: '#e8e6f2', long: 1, top: '#28509a', trim: '#ffcf5e', pants: '#2a3050', cap: '#22407c', skin: '#c98d66' } },
  mike: { name: 'Big Mike, mechanic', x: 46, y: 46.6, look: { hair: '#2a2238', beard: '#3a2c34', top: '#6a7890', trim: '#3a2a2a', pants: '#3a4668', apron: '#8a5a3a', skin: '#9a6248' } },
  juno: { name: 'Juno from the bodega', x: 53.6, y: 53.7, look: { hair: '#2a2238', long: 1, top: '#2f9d6f', trim: '#ffe08a', pants: '#5a3a4a', skin: '#d99a72' } },
  sal: { name: 'Sal the pizza chef', x: 54.2, y: 46.3, look: { hair: '#6b4a3a', beard: '#5b3a30', top: '#fff', trim: '#d8443c', pants: '#3a4668', apron: '#f4ecdc', chef: 1 } },
  pip: { name: 'Pip', x: 45.7, y: 53.4, look: { hair: '#ff9a4a', top: '#ffcf4f', trim: '#e0543f', pants: '#4a6a9c', cap: '#4fa05a' }, scale: .8 },
  tilda: { name: 'Tilda, pier angler', x: 47, y: 75.6, look: { hair: '#8a5a3a', long: 1, top: '#e07a5a', trim: '#fff0c8', pants: '#3a5a7a', hat: '#c9a45a' } }
};
const LAMPS = [];
(function build() {
  const solidBox = (kind, x, y, bw, bh, v = 0) => add(kind, x * TS, y * TS, { bw, bh, v });
  // landmarks
  solidBox('empire', 58.6, 48.6, 72, 40); solidBox('chrysler', 42.2, 48.6, 56, 38); solidBox('wtc', 58.6, 70.6, 50, 36); solidBox('belvedere', 50, 8.4, 84, 30); solidBox('fountain', 55.5, 29.4, 54, 18);
  solidBox('rock30', 18, 45, 72, 38); add('xmas', 10.5 * TS, 44.4 * TS, { r: 26 }); solidBox('wheel', 80.5, 46.6, 50, 14); solidBox('coaster', 82, 60, 122, 14); solidBox('bull', 50.5, 65.6, 34, 14);
  add('bridge', 66.4 * TS, 49.4 * TS); add('bridge', 71.3 * TS, 49.4 * TS); add('cables', 68.85 * TS, 49.35 * TS); add('statue', 65 * TS, 82.4 * TS, { r: 46 }); solidBox('stall', 56, 54.4, 34, 14); solidBox('stall', 84, 47, 34, 14); solidBox('stall', 53.5, 31.4, 34, 14); solidBox('taxi', 52.6, 58.4, 40, 12);
  for (const id in SHRINES) add('shrine', ...T(SHRINES[id][1], SHRINES[id][2]), { id, bw: 34, bh: 10 }); add('lostdog', ...T(...DOG));
  const big = [[58.6, 48.6, 4.6], [42.2, 48.6, 4.4], [58.6, 70.6, 4.6]], shr = Object.values(SHRINES);
  // city blocks: up to four buildings each
  for (let i = -2; i < 2; i++) for (let j = -2; j < 3; j++) for (const ox of [2.2, 6.6]) for (const oy of [3.9, 7.6]) {
    const x = 52 + i * 12 + ox, y = 52 + j * 11 + oy, d = Math.hypot(x - 50, y - 50); if (d < 6 || y > 51 && d < 9 || big.some(b => Math.hypot(x - b[0], y - b[1]) < b[2]) || shr.some(s => near(x, y, [s[1] + .5, s[2] + .5], 3.4)) || near(x, y, [47, 75], 5)) continue;
    let ok = true; for (let a = -1.6; a <= 1.6; a += .8) for (const b of [-.1, -1]) if (at(Math.floor(x + a), Math.floor(y + b)) !== CITY) ok = false; if (!ok) continue;
    const v = near(x, y, [46.6, 44.9], 1) ? 4 : near(x, y, [54.2, 44.9], 1) ? 2 : y > 51 && d < 14 ? Math.floor(hash(i, oy + ox, 3) * 2) * 2 : Math.floor(hash(i * 3 + ox, j * 5 + oy, 11) * 5); solidBox('house', x, y, 54, 34, v);
  }
  for (const [x, y] of [[46.4, 49], [54.6, 49], [46.6, 51.6], [54.4, 51.8], [48.4, 57], [52.6, 57], [48, 75.4], [57.3, 80], [60, 92], [68, 90]]) add('lamp', x * TS, y * TS, { r: 4 });
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + .3; if (a > 3.5 && a < 5.9) continue; add('pillar', (62.5 + Math.cos(a) * 8.4) * TS, (87.5 + Math.sin(a) * 7.4) * TS, { v: k % 2, r: 14 }); }
  const blocked = (x, y, r = 14) => solid(x * TS, y * TS, r), clear = (x, y) => Math.hypot(x - 50, y - 50) < 8 || Object.values(ARENA).some(p => near(x, y, p, 7.6)) || shr.some(s => near(x, y, [s[1], s[2]], 3)) || near(x, y, DOG, 2) || near(x, y, [47, 75], 3);
  let chests = 0, seen = new Set;
  for (let i = 0; i < 1700; i++) {
    const x = 5 + Math.floor(hash(i, 1, 20) * 90), y = 5 + Math.floor(hash(i, 2, 20) * 90), t = at(x, y); if (t > SNOW && t !== ISLE || clear(x, y) || seen.has(key(x, y)) || blocked(x + .5, y + .5)) continue;
    const h = hash(i, 3, 20), px = T(x, y); let k;
    if (h < .035 && chests < 26) { k = 'chest'; add(k, ...px, { id: 'c' + chests++, r: 14 }); } else if (h < .08) { k = 'ore'; add(k, ...px, { r: 14, hp: 3 }); } else if (h < .14 && t < SAND) { k = 'herb'; add(k, ...px); }
    if (k) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) seen.add(key(x + a, y + b));
  }
  const DENS = { [CITY]: .3, [PARK]: .2, [SAND]: .06, [SNOW]: .13, [ISLE]: .08 };
  for (let y = 3; y < N - 3; y++) for (let x = 3; x < N - 3; x++) {
    const t = at(x, y); if (t > SNOW && t !== ISLE || clear(x, y) || seen.has(key(x, y))) continue;
    const curb = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(x + a, y + b) === ROAD); if (t === CITY && !curb) continue;
    const h = hash(x, y, 7), d = DENS[t] * (t === CITY ? 1 : .5 + noise(x / 6, y / 6, 9)), fx = x + (t === CITY ? .5 : .2 + hash(x, y, 8) * .6), fy = y + (t === CITY ? .5 : .2 + hash(x, y, 9) * .6), px = fx * TS, py = fy * TS, v = hash(x, y, 10); if (h > d || blocked(fx, fy, 10)) continue;
    const put = (k, r, n = 1) => add(k, px, py, { r, v: Math.floor(v * 97) % n });
    if (t === CITY) v < .3 ? put('oak', 7, 2) : v < .52 ? put('lamp', 4) : v < .7 ? put('hydrant', 6) : v < .84 ? put('trash', 8) : v < .92 ? put('mailbox', 8) : put('steam', 0);
    else if (t === PARK) v < .68 ? put('oak', 7, 2) : v < .8 ? put('dark', 7, 3) : v < .85 ? put('lamp', 4) : v < .94 ? add('bush', px, py, { r: 9 }) : add('rock', px, py, { r: 15 });
    else if (t === SAND) v < .55 ? put('umbrella', 6, 3) : v < .75 ? put('sandcastle', 14) : v < .9 ? add('rock', px, py, { r: 15, v: 1 }) : put('trash', 8);
    else if (t === SNOW) v < .62 ? put('snowy', 8, 2) : v < .72 ? put('crystal', 12) : v < .84 ? put('lamp', 4) : v < .93 ? add('rock', px, py, { r: 15, v: 2 }) : add('bush', px, py, { r: 9, v: 2 });
    else v < .6 ? put('dead', 8) : add('rock', px, py, { r: 15, v: 3 });
  }
})();
function around(x, y, range, fn) { const a = Math.floor((x - range) / TS), b = Math.floor((x + range) / TS), c = Math.floor((y - range) / TS), d = Math.floor((y + range) / TS); for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const l = cells.get(key(i, j)); if (l && i >= 0 && i < N) for (const e of l) fn(e); } }
function solid(x, y, r = 7) {
  for (const [a, b] of [[-r, 0], [r, 0], [0, -r], [0, r]]) if (at(Math.floor((x + a) / TS), Math.floor((y + b) / TS)) === WATER) return true;
  let hit = false; around(x, y, 80, e => { if (hit) return; if (e.bw) hit = Math.abs(x - e.x) < e.bw + r && y > e.y - e.bh - r && y < e.y + r; else if (e.r && !e.gone) hit = Math.hypot(x - e.x, (y - e.y) * 1.25) < e.r + r; }); return hit;
}
const biome = (x, y) => biomeAt[clamp(Math.floor(y / TS), 0, N - 1) * N + clamp(Math.floor(x / TS), 0, N - 1)];

/* ---------- ground painting, cached in blocks ---------- */
const CH = 14, CPX = CH * TS, CS = 1.6, chunks = new Map();
const COL = { [CITY]: ['#b9b3b8', '#c6c0c2', '#a29ba4', '#d6d0cf'], [PARK]: ['#69a94c', '#79b852', '#579546', '#a0d060'], [SAND]: ['#ecc987', '#f4d79a', '#dcb270', '#fbe7b4'], [SNOW]: ['#dbe8f5', '#eef6fd', '#c3d6ea', '#ffffff'], [PATH]: ['#d3b083', '#dfbf93', '#bd986b', '#ecd4ab'], [STONE]: ['#b8a8a4', '#c8b8b0', '#9c8c90', '#dccfc4'], [ISLE]: ['#5f8a5c', '#6d9964', '#4d7552', '#8bb56f'], [ROAD]: ['#565a6c', '#5f6376', '#4a4e60', '#6d7186'], [PLANK]: ['#b98756', '#c99866', '#966843', '#dbb181'], [ICE]: ['#b4e0f4', '#cdeefb', '#94c8e6', '#ffffff'] };
function paint(cx, cy) {
  const cv = document.createElement('canvas'), old = g; cv.width = cv.height = Math.ceil(CPX * CS) + 1; g = cv.getContext('2d'); g.scale(CS, CS); g.translate(-cx * CPX, -cy * CPX);
  const x0 = cx * CH - 2, y0 = cy * CH - 2, x1 = x0 + CH + 4, y1 = y0 + CH + 4, each = fn => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) fn(x, y, at(x, y)); }, bio = (x, y) => x < 0 || y < 0 || x >= N || y >= N ? CITY : biomeAt[y * N + x];
  g.fillStyle = COL[CITY][0]; g.fillRect(cx * CPX, cy * CPX, CPX, CPX);
  const blobs = (type, col, r, dy = 0, ok) => { g.fillStyle = col; g.beginPath(); each((x, y, t) => { if (t !== type || ok && !ok(x, y)) return; const X = x * TS + 16 + (hash(x, y, 30) - .5) * 9, Y = y * TS + 16 + dy + (hash(x, y, 31) - .5) * 9, R = r + hash(x, y, 32) * 5; g.moveTo(X + R, Y); g.arc(X, Y, R, 0, TAU); }); g.fill(); };
  const mottle = type => each((x, y, t) => { if (t !== type) return; for (let k = 0; k < 3; k++) { g.globalAlpha = .4; oval((x + hash(x, y, 40 + k)) * TS, (y + hash(x, y, 50 + k)) * TS, 7 + hash(x, y, 60 + k) * 12, 5 + hash(x, y, 70 + k) * 6, COL[t][1 + k % 2]); } g.globalAlpha = 1; });
  // sidewalk slabs
  each((x, y, t) => { if (t === CITY) for (let k = 0; k < 4; k++) { const h = hash(x, y, 80 + k), X = x * TS + k % 2 * 16, Y = y * TS + (k >> 1) * 16; g.fillStyle = COL[CITY][h < .55 ? 0 : h < .85 ? 1 : 2]; g.fillRect(X + .6, Y + .6, 15, 15); if (h > .95) curve([X + 3, Y + 4, X + 8, Y + 7, X + 6, Y + 12], '#857e8a', 1); if (h < .03) oval(X + 8, Y + 8, 1.6, 1.3, '#8c8490'); } });
  for (const t of [PARK, SAND, SNOW, ISLE]) { blobs(t, COL[t][2], 24, 2); blobs(t, COL[t][0], 22); mottle(t); }
  blobs(PATH, COL[PATH][2], 21, 2); blobs(PATH, COL[PATH][0], 19); mottle(PATH);
  blobs(WATER, '#e8cf98', 28, 0, (x, y) => bio(x, y) === SAND || bio(x, y) === PARK); blobs(WATER, '#8d8894', 25, -1); blobs(WATER, '#5d5a72', 23, -1); blobs(WATER, '#2b6d9c', 21, 0); blobs(WATER, '#3f94bd', 18, 3);
  each((x, y, t) => { if (t !== WATER) return; const deep = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => at(x + a, y + b) === WATER); if (!deep) return; oval(x * TS + 16, y * TS + 18, 23, 20, 'rgba(33,92,146,.42)'); if (bio(x, y) === PARK && hash(x, y, 90) < .25) { oval(x * TS + 14, y * TS + 16, 9, 6, '#3f9a5c', 0, 1); if (hash(x, y, 91) < .5) oval(x * TS + 14, y * TS + 13, 3, 3, '#ffb0cc', 0, .8); } });
  blobs(ICE, '#fff', 25); blobs(ICE, COL[ICE][2], 21); blobs(ICE, COL[ICE][0], 19); each((x, y, t) => { if (t === ICE) { const X = x * TS, Y = y * TS, h = hash(x, y, 81); curve([X + h * 20, Y + 6, X + 16, Y + 12 + h * 10, X + 32 - h * 9, Y + 27], 'rgba(255,255,255,.75)', 1.3); if (h > .6) curve([X + 3, Y + 25, X + 14, Y + 16, X + 29, Y + 13], 'rgba(110,170,215,.55)', 1); } });
  // plaza paving
  blobs(STONE, '#7f7480', 22, 2); each((x, y, t) => { if (t === STONE) { g.fillStyle = COL[STONE][2]; g.fillRect(x * TS, y * TS, TS, TS); for (let k = 0; k < 4; k++) { const X = x * TS + k % 2 * 16 + 1, Y = y * TS + (k >> 1) * 16 + 1, h = hash(x, y, 80 + k); box(X, Y, 14.5, 14.5, 2, h < .06 ? '#e8806a' : h < .1 ? '#ffd27a' : COL[STONE][h < .5 ? 0 : h < .85 ? 1 : 3], 0); } } });
  // streets: curb, lane lines and crosswalks
  const road = (x, y) => at(x, y) === ROAD; each((x, y, t) => { if (t !== ROAD) return; const X = x * TS, Y = y * TS; g.fillStyle = COL[ROAD][0]; g.fillRect(X, Y, TS + .5, TS + .5); for (let k = 0; k < 4; k++) oval(X + hash(x, y, 40 + k) * TS, Y + hash(x, y, 50 + k) * TS, 1 + hash(x, y, 60 + k) * 5, 1 + hash(x, y, 70 + k) * 2, COL[ROAD][1 + k % 2]); if (hash(x, y, 77) < .06) curve([X + 6, Y + 5, X + 15, Y + 14, X + 12, Y + 26], '#3d4152', 1.3); });
  each((x, y, t) => { if (t !== ROAD) return; const X = x * TS, Y = y * TS; for (const [a, b, r] of [[1, 0, [X + 29, Y, 3, TS]], [-1, 0, [X, Y, 3, TS]], [0, 1, [X, Y + 29, TS, 3]], [0, -1, [X, Y, TS, 3]]]) if (at(x + a, y + b) === CITY) { g.fillStyle = '#e4dfdc'; g.fillRect(...r); }
    const v = road(x, y - 1) && road(x, y + 1), h = road(x - 1, y) && road(x + 1, y), mx = (x - 49 + 120) % 12, my = (y - 49 + 110) % 11; if (bio(x, y) !== CITY) return; g.fillStyle = '#f6c945';
    if (mx === 1 && my > 3 && my < 10 && v) { g.fillRect(X + 13, Y + 4, 2, 24); g.fillRect(X + 18, Y + 4, 2, 24); } if (my === 1 && mx > 3 && mx < 11 && h) { g.fillRect(X + 4, Y + 13, 24, 2); g.fillRect(X + 4, Y + 18, 24, 2); }
    g.fillStyle = 'rgba(255,255,255,.82)'; if (mx < 3 && (my === 3 || my === 10)) for (const q of [3, 14, 24]) g.fillRect(X + q, Y + 5, 6, 22); if (my < 3 && (mx === 3 || mx === 11)) for (const q of [3, 14, 24]) g.fillRect(X + 5, Y + q, 22, 6); });
  each((x, y, t) => { if (t !== PLANK) return; const X = x * TS, Y = y * TS; g.fillStyle = COL[PLANK][2]; g.fillRect(X - 1, Y - 1, TS + 2, TS + 6); for (let k = 0; k < 4; k++) { const h = hash(x, y, 83 + k); g.fillStyle = COL[PLANK][h < .5 ? 0 : h < .85 ? 1 : 3]; g.fillRect(X + k * 8 + .5, Y, 7, TS); curve([X + k * 8 + 3, Y + h * 10, X + k * 8 + 4, Y + 14 + h * 10], 'rgba(90,50,30,.3)', 1); oval(X + k * 8 + 4, Y + 3, .9, .9, '#6b4430'); } });
  // small details
  each((x, y, t) => {
    for (let k = 0; k < 4; k++) {
      const h = hash(x, y, 100 + k), X = (x + hash(x, y, 110 + k)) * TS, Y = (y + hash(x, y, 120 + k)) * TS;
      if (t === PARK || t === ISLE) { if (h < .6) for (const d of [-3, 0, 3]) curve([X + d, Y, X + d * 1.2, Y - 3, X + d * 1.7, Y - 6 - (d ? 0 : 2)], COL[t][d ? 2 : 3], 1.4); else if (h > .92) { const c = pickAt(['#fff', '#ffe25a', '#ff9fc0', '#b8a0ff'], hash(x, y, 130 + k)); for (let i = 0; i < 5; i++) oval(X + Math.cos(i * TAU / 5) * 2.4, Y + Math.sin(i * TAU / 5) * 2, 1.7, 1.5, c); oval(X, Y, 1.3, 1.2, '#f59a3c'); } }
      else if (t === SAND) { if (h < .32) curve([X - 9, Y, X, Y - 4, X + 9, Y], COL[t][2], 1.5); else if (h > .94) { oval(X, Y, 4, 3, '#fff3dc', 0, .9); curve([X - 2, Y, X + 2, Y], '#c98f6a', .8); } }
      else if (t === SNOW) { if (h < .22) curve([X - 8, Y, X, Y - 3, X + 8, Y], '#b7cce3', 1.6); else if (h > .85) { curve([X - 3, Y, X + 3, Y], '#fff', .9); curve([X, Y - 3, X, Y + 3], '#fff', .9); } }
      else if (t === PATH && h < .3) oval(X, Y, 2.6, 1.9, h < .15 ? '#ad8658' : '#eed8b2', 0, .7);
    }
  });
  g = old; return cv;
}
const pickAt = (a, h) => a[Math.floor(h * a.length) % a.length];
function ground(x0, y0, w, h) {
  const ax = Math.floor(x0 / CPX), ay = Math.floor(y0 / CPX), bx = Math.floor((x0 + w) / CPX), by = Math.floor((y0 + h) / CPX);
  for (let y = ay; y <= by; y++) for (let x = ax; x <= bx; x++) { const k = x + ',' + y; let c = chunks.get(k); if (!c) { c = paint(x, y); } else chunks.delete(k); chunks.set(k, c); g.drawImage(c, x * CPX, y * CPX, CPX + .7, CPX + .7); }
  if (chunks.size > 14) { const k = chunks.keys().next().value, c = chunks.get(k); c.width = 0; chunks.delete(k); }
}
/* A small picture of the whole world for the maps. */
const mapPic = document.createElement('canvas'); mapPic.width = mapPic.height = N * 4;
{ const m = mapPic.getContext('2d'); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = at(x, y); m.fillStyle = t === WATER ? '#3a86b5' : COL[t][hash(x, y, 5) < .3 ? 1 : 0]; m.fillRect(x * 4, y * 4, 4, 4); } for (const e of things) { const c = { oak: '#3f8044', dark: '#235a42', snowy: '#4d8296', house: '#a8433f', dead: '#352a45', pillar: '#c3b9d0', empire: '#fff', chrysler: '#fff', wtc: '#4a86bd', statue: '#5fc0a8', belvedere: '#e8e0d8', rock30: '#e8d8b8', wheel: '#ff5a5a', coaster: '#ff5a5a', xmas: '#1f7a4a' }[e.kind]; if (c) { m.fillStyle = c; const s = e.bw ? 11 : 3; m.fillRect(e.x / 8 - s / 2, e.y / 8 - s * .7, s, s * .8); } } }
