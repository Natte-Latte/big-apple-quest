// The map of New York at its real size: coastlines, streets, bridges, neighborhoods and landmarks.
// Units are metres. x grows east across Manhattan, z grows downtown. Streets sit on a grid AX by AZ.
// The shapes come from nyc.js. Streets are kept as flags in small arrays, and become objects only where they are needed.
const AX = 96, AZ = 72, HALF = 8, WALK = 4, SP = 1e6; // SP marks corners that are not on the grid
const lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const [K0, K1, M0, M1] = NYC.grid, GW = K1 - K0, GH = M1 - M0, LIB = [-651, 9060];
const WORLD = { x0: -9400, x1: 27500, z0: -20700, z1: 36500 };

// ---------- land ----------
const RINGS = []; // every coastline, with lakes and bays as extra rings
for (const l of NYC.land) for (const r of l) { const v = r.split(' ').map(Number), p = []; let x = 0, z = 0; for (let i = 0; i < v.length; i += 2) p.push([x += v[i], z += v[i + 1]]); RINGS.push({ p }); }
RINGS.push({ p: Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return [LIB[0] + Math.cos(a) * 128, LIB[1] + Math.sin(a) * 104]; }) });
for (const r of RINGS) { r.x0 = r.z0 = 1e9; r.x1 = r.z1 = -1e9; for (const [x, z] of r.p) { r.x0 = Math.min(r.x0, x); r.x1 = Math.max(r.x1, x); r.z0 = Math.min(r.z0, z); r.z1 = Math.max(r.z1, z); } }
const BK = 160, BW = Math.ceil((WORLD.x1 - WORLD.x0) / BK) + 4, segs = [], bucket = new Map(), strips = [];
for (const { p } of RINGS) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
  const s = [p[j][0], p[j][1], p[i][0], p[i][1]]; segs.push(s);
  const x0 = Math.min(s[0], s[2]) - 82, x1 = Math.max(s[0], s[2]) + 82, z0 = Math.min(s[1], s[3]) - 82, z1 = Math.max(s[1], s[3]) + 82;
  for (let b = Math.floor(z0 / BK); b <= Math.floor(z1 / BK); b++) for (let a = Math.floor(x0 / BK); a <= Math.floor(x1 / BK); a++) { const cx = (a + .5) * BK, cz = (b + .5) * BK, dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((cx - s[0]) * dx + (cz - s[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(s[0] + dx * t - cx, s[1] + dz * t - cz) > 82 + BK * .71) continue; const q = a + b * 4096; if (!bucket.has(q)) bucket.set(q, []); bucket.get(q).push(s); }
  for (let b = Math.floor((z0 + 82) / BK); b <= Math.floor((z1 - 82) / BK); b++) (strips[b + 1000] ||= []).push(s);
}
function inLand(x, z) { let s = false; for (const [ax, az, bx, bz] of strips[Math.floor(z / BK) + 1000] || []) if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) s = !s; return s; }
const calm = new Map(); // squares with no coast near them are all land or all water
// distance to the shore: positive on land, negative in the water, never more than 80
function shore(x, z) {
  const a = Math.floor(x / BK), b = Math.floor(z / BK), q = a + b * 4096, l = bucket.get(q); if (!l) { let v = calm.get(q); if (v == null) calm.set(q, v = inLand((a + .5) * BK, (b + .5) * BK) ? 80 : -80); return v; }
  let d = 6400; for (const [ax, az, bx, bz] of l) { const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), u = x - ax - dx * t, v = z - az - dz * t, w = u * u + v * v; if (w < d) d = w; } return inLand(x, z) ? Math.sqrt(d) : -Math.sqrt(d);
}
// the part of the coastline inside a box, ready to draw; `f` turns metres into drawing units
function landShape(x0, z0, x1, z1, f = 1, out = new Path2D()) {
  for (const r of RINGS) { if (r.x1 < x0 || r.x0 > x1 || r.z1 < z0 || r.z0 > z1) continue; let p = r.p;
    if (r.x0 < x0 || r.x1 > x1 || r.z0 < z0 || r.z1 > z1) for (const [ax, lim, sg] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]]) { const q = []; for (let i = 0, a = p.at(-1); i < p.length; a = p[i++]) { const b = p[i], da = (a?.[ax] - lim) * sg, db = (b[ax] - lim) * sg; if (da >= 0 !== db >= 0) { const t = da / (da - db); q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } if (db >= 0) q.push(b); } p = q; if (!p.length) break; }
    if (p.length > 2) { p.forEach(([x, z], i) => i ? out.lineTo(x * f, z * f) : out.moveTo(x * f, z * f)); out.closePath(); } }
  return out;
}

// ---------- neighborhoods, block by block ----------
const HOODS = NYC.hoods.map(h => ({ boro: { M: 'Manhattan', X: 'Bronx', K: 'Brooklyn', Q: 'Queens', S: 'Staten Island' }[h[0]], type: +h[1], name: h.slice(2) })), hoodGrid = new Uint16Array(GW * GH);
{ let m = 0; for (const row of NYC.cells.split('|')) { const o = m * GW; if (row === '=') hoodGrid.copyWithin(o, o - GW, o); else { let k = 0; for (const r of row.split('.')) if (r) { const v = parseInt(r.slice(0, 2), 36), n = parseInt(r.slice(2), 36); hoodGrid.fill(v, o + k, o + k + n); k += n; } } m++; } }
const cellAt = (k, m) => k < K0 || k >= K1 || m < M0 || m >= M1 ? null : HOODS[hoodGrid[(m - M0) * GW + k - K0] - 1] || null;
const hoodOf = (x, z) => cellAt(Math.floor(x / AX), Math.floor(z / AZ));
const atLiberty = (x, z) => Math.hypot((x - LIB[0]) / 1.2, z - LIB[1]) < 125;
const LANDID = {}; for (const id of ['Manhattan', 'Bronx', 'Brooklyn', 'Queens', 'Staten Island', 'Liberty Island']) LANDID[id] = { id };
const landOf = (x, z) => atLiberty(x, z) ? inLand(x, z) ? LANDID['Liberty Island'] : undefined : inLand(x, z) ? LANDID[hoodOf(x, z)?.boro || 'Manhattan'] : undefined;
const BIGPARK = { 7: 1, 8: 1, 9: 1, 5: 1 }, green = (k, m) => { const h = cellAt(k, m); return h && BIGPARK[h.type] ? h : null; };

// special places with their own ground, in grid blocks: k0, m0, k1, m1
const AREAS = [
  { id: 'flushing', name: 'Flushing Meadows', b: [113, -67, 115, -64] }, { id: 'airport', name: 'JFK Airport', b: [218, 35, 222, 39] }, { id: 'stadium', name: 'Bronx Stadium', b: [4, -132, 6, -130] }, { id: 'zoo', name: 'Bronx Zoo', b: [30, -190, 32, -187] },
  { id: 'coney', name: 'Coney Island', b: [106, 242, 110, 244] }, { id: 'washington', name: 'Washington Square', b: [6, 42, 7, 43] }, { id: 'battery', name: 'Battery Park', b: [9, 90, 11, 91] }, { id: 'ballpark', name: 'Queens Ballpark', b: [106, -80, 108, -78] }
].map(a => ({ ...a, x0: a.b[0] * AX, z0: a.b[1] * AZ, x1: a.b[2] * AX, z1: a.b[3] * AZ }));
const PARKS = new Map(); // park blocks are areas too, without a box
function areaAt(x, z, m = 0) {
  const a = AREAS.find(a => x > a.x0 + m && x < a.x1 - m && z > a.z0 + m && z < a.z1 - m); if (a) return a; const k = Math.floor(x / AX), n = Math.floor(z / AZ), h = green(k, n); if (!h || AREAS.some(a => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1)) return undefined;
  if (m) { const u = x - k * AX, v = z - n * AZ; if (u < m && hasV(k, n) || u > AX - m && hasV(k + 1, n) || v < m && hasH(k, n) || v > AZ - m && hasH(k, n + 1)) return undefined; }
  if (!PARKS.has(h)) PARKS.set(h, { id: h.type === 8 ? 'runway' : h.type === 7 ? 'cemetery' : 'park', name: h.name, park: 1 }); return PARKS.get(h);
}
// winding paths and tree lines shared by every park
const pathX = (n, z) => n * 288 + 144 + 40 * Math.sin(z / 90 + n * 2.1), pathZ = (n, x) => n * 288 + 108 + 32 * Math.sin(x / 110 + n * 1.7);
const onPath = (x, z, r = 5) => Math.abs(x - pathX(Math.floor(x / 288), z)) < r || Math.abs(z - pathZ(Math.floor(z / 288), x)) < r;

// ---------- street network ----------
const inG = (k, m) => k >= K0 && k < K1 && m >= M0 && m < M1, gi = (k, m) => (m - M0) * GW + k - K0;
const nodeF = new Uint8Array(GW * GH), eH = new Uint8Array(GW * GH), eV = new Uint8Array(GW * GH); // corner here, street to the right, street down
const hasH = (k, m) => inG(k, m) && eH[gi(k, m)] === 1, hasV = (k, m) => inG(k, m) && eV[gi(k, m)] === 1;
for (let m = M0; m < M1; m++) { const z = m * AZ, xs = []; for (const [ax, az, bx, bz] of strips[Math.floor(z / BK) + 1000] || []) if (az > z !== bz > z) xs.push((bx - ax) * (z - az) / (bz - az) + ax); xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let k = Math.max(K0, Math.ceil(xs[i] / AX)); k <= Math.min(K1 - 1, Math.floor(xs[i + 1] / AX)); k++) nodeF[gi(k, m)] = 1; }
for (const n of [gi(-7, 125), gi(-7, 126), gi(-6, 125), gi(-6, 126), gi(-8, 125), gi(-8, 126), gi(-7, 127), gi(-6, 127), gi(-7, 124), gi(-6, 124)]) nodeF[n] = 0;
eH.fill(1); eV.fill(1);
for (const [ax, az, bx, bz] of segs) { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 6) || 1; for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, m = Math.round(z / AZ), k = Math.round(x / AX), nz = Math.abs(z - m * AZ) < 14, nx = Math.abs(x - k * AX) < 14; if (nz) { const f = Math.floor(x / AX); if (inG(f, m)) eH[gi(f, m)] = 0; } if (nx) { const f = Math.floor(z / AZ); if (inG(k, f)) eV[gi(k, f)] = 0; } if (nx && nz && inG(k, m)) nodeF[gi(k, m)] = 0; } }
{ // parks stay open, apart from a cross street every eight blocks and the streets around special places
  const forced = new Set(), box = AREAS.map(a => a.b); for (const [k0, m0, k1, m1] of box) { for (let k = k0; k < k1; k++) forced.add('h' + k + ',' + m0).add('h' + k + ',' + m1); for (let m = m0; m < m1; m++) forced.add('v' + k0 + ',' + m).add('v' + k1 + ',' + m); for (const d of [-1, 1]) for (let k = d < 0 ? k0 - 1 : k1; Math.abs(k - k0) < 60 && (green(k, m0) || green(k, m0 - 1)); k += d) forced.add('h' + k + ',' + m0); }
  for (let m = M0; m < M1; m++) for (let k = K0; k < K1; k++) { const i = gi(k, m), here = green(k, m); if (!nodeF[i] || k === K1 - 1 || m === M1 - 1 || !nodeF[i + 1]) eH[i] = 0; if (!nodeF[i] || k === K1 - 1 || m === M1 - 1 || !nodeF[i + GW]) eV[i] = 0; if (here) { if (eH[i] && m & 7 && green(k, m - 1) && !forced.has('h' + k + ',' + m)) eH[i] = 0; if (eV[i] && (k & 7 || here.name === 'Central Park') && green(k - 1, m) && !forced.has('v' + k + ',' + m)) eV[i] = 0; } }
  for (const [k0, m0, k1, m1] of box) for (let k = k0; k <= k1; k++) for (let m = m0; m <= m1; m++) { if (k < k1 && m > m0 && m < m1) eH[gi(k, m)] = 0; if (m < m1 && k > k0 && k < k1) eV[gi(k, m)] = 0; }
}
const deg = i => eH[i] + eH[i - 1] + eV[i] + eV[i - GW];
{ const q = []; for (let i = GW; i < nodeF.length - GW; i++) if (nodeF[i] && deg(i) < 2) q.push(i); while (q.length) { const i = q.pop(); if (!nodeF[i] || deg(i) > 1) continue; const o = eH[i] ? i + 1 : eH[i - 1] ? i - 1 : eV[i] ? i + GW : eV[i - GW] ? i - GW : -1; nodeF[i] = eH[i] = eH[i - 1] = eV[i] = eV[i - GW] = 0; if (o >= 0) q.push(o); } }
const part = new Int32Array(GW * GH), partSize = [0]; const flood = (i0, id) => { const q = [i0]; let n = 0; part[i0] = id; while (q.length) { const i = q.pop(); n++; for (const [ok, o] of [[eH[i], i + 1], [eH[i - 1], i - 1], [eV[i], i + GW], [eV[i - GW], i - GW]]) if (ok && part[o] !== id) { part[o] = id; q.push(o); } } return n; };
for (let i = GW; i < nodeF.length - GW; i++) if (nodeF[i] && !part[i]) partSize.push(flood(i, partSize.length));

// corners and streets as objects, made when somebody asks
const cornerAt = new Map(), special = new Map(), streets = new Map(), SPECIAL = [];
class Corner { constructor(k, m, x, z, id) { this.k = k; this.m = m; this.x = x; this.z = z; this.id = id; this._out = null; }
  get out() { if (this._out) return this._out; const { k, m } = this, o = this._out = []; if (k < SP) { if (hasH(k, m)) o.push(street(k, m, 0)); if (hasV(k, m)) o.push(street(k, m, 1)); if (hasH(k - 1, m)) o.push(street(k - 1, m, 0)); if (hasV(k, m - 1)) o.push(street(k, m - 1, 1)); } for (const e of special.get(this.id) || []) o.push(e); return o; } }
const corner = (k, m) => { if (!inG(k, m) || !nodeF[gi(k, m)]) return undefined; const i = gi(k, m); let n = cornerAt.get(i); if (!n) cornerAt.set(i, n = new Corner(k, m, k * AX, m * AZ, k + ',' + m)); return n; };
const nodes = { get(id) { const c = id.indexOf(','); return corner(+id.slice(0, c), +id.slice(c + 1)); }, has(id) { return !!this.get(id); } };
const mkEdge = (a, b, extra) => { const e = { a, b, len: Math.hypot(b.x - a.x, b.z - a.z), ...extra }; e.dx = (b.x - a.x) / e.len; e.dz = (b.z - a.z) / e.len; return e; };
function street(k, m, v) { const i = gi(k, m) * 2 + v; let e = streets.get(i); if (!e) streets.set(i, e = mkEdge(corner(k, m), corner(k + 1 - v, m + v))); return e; }
const link = (a, b, extra = {}) => { const e = mkEdge(a, b, extra); SPECIAL.push(e); for (const n of [a, b]) { if (!special.has(n.id)) special.set(n.id, []); special.get(n.id).push(e); n._out = null; } return e; };

// ---------- bridges: each one spans the water at its real place ----------
const BRIDGES = [];
function bridge(name, style, x, z, only = '', reach = 6) {
  const k = Math.round(x / AX), m = Math.round(z / AZ); let best = null; const scan = (k, m, dk, dm) => { for (let i = 0; i < 46; i++, k += dk, m += dm) { if (!inG(k, m)) return null; const q = gi(k, m); if (nodeF[q] && partSize[part[q]] > 7) return [k, m, part[q]]; } return null; };
  for (let o = -reach; o <= reach; o++) for (const v of [0, 1]) { if (only && only !== 'hv'[v]) continue; const a = v ? scan(k + o, m, 0, -1) : scan(k, m + o, -1, 0), b = v ? scan(k + o, m + 1, 0, 1) : scan(k + 1, m + o, 1, 0); if (!a || !b || a[2] === b[2]) continue; const len = (b[0] - a[0]) * AX + (b[1] - a[1]) * AZ, s = len + Math.abs(o) * 60; if (BRIDGES.some(e => e.a === corner(a[0], a[1]) || e.b === corner(b[0], b[1]))) continue; if (!best || s < best.s) best = { s, a, b }; }
  if (!best) { BRIDGES.lost = [...BRIDGES.lost || [], name]; return; } const e = link(corner(best.a[0], best.a[1]), corner(best.b[0], best.b[1]), { bridge: true, name, style }); e.H = Math.min(22, e.len * .05); BRIDGES.push(e);
}
for (const b of [['Brooklyn Bridge', 'stone', 1953, 5471, 'h'], ['Manhattan Bridge', 'blue', 2328, 5086, 'h'], ['Williamsburg Bridge', 'grey', 3367, 3723, 'h'], ['Queensboro Bridge', 'truss', 2342, -1207, 'h'], ['Roosevelt Island Bridge', 'low', 2627, -1911, 'h'], ['Triborough Bridge', 'grey', 3144, -4635], ['Randalls Island Bridge', 'low', 1882, -6476], ['Bronx Kill Bridge', 'low', 2375, -7066],
  ['Willis Avenue Bridge', 'low', 1715, -6865], ['Third Avenue Bridge', 'low', 1247, -7012], ['Madison Avenue Bridge', 'low', 750, -7562], ['145th Street Bridge', 'low', 553, -8177], ['Macombs Dam Bridge', 'low', 27, -8952], ['Washington Bridge', 'low', -417, -10851], ['University Heights Bridge', 'low', -424, -13108], ['Broadway Bridge', 'low', -730, -14322], ['Henry Hudson Bridge', 'low', -1772, -14252],
  ['Whitestone Bridge', 'grey', 9180, -10648], ['Throgs Neck Bridge', 'grey', 11884, -12020], ['Verrazzano Bridge', 'grey', 3300, 16600, 'v', 8], ['Marine Parkway Bridge', 'truss', 17351, 13772], ['Cross Bay Bridge', 'low', 18355, 5661, '', 14], ['Rockaway Bridge', 'low', 21100, 9218, '', 14], ['City Island Bridge', 'low', 8906, -17479]]) bridge(...b);
function bridgeHeight(e, s) { const r = Math.min(120, e.len * .36); return e.H * smooth(9, r, s) * smooth(9, r, e.len - s); }
{ // forget streets that no bridge reaches
  const keep = new Set(), q = [part[gi(0, 0)]]; while (q.length) { const p = q.pop(); if (keep.has(p)) continue; keep.add(p); for (const e of BRIDGES) { const a = part[gi(e.a.k, e.a.m)], b = part[gi(e.b.k, e.b.m)]; if (a === p) q.push(b); if (b === p) q.push(a); } }
  for (let i = 0; i < nodeF.length; i++) if (nodeF[i] && !keep.has(part[i])) nodeF[i] = eH[i] = eV[i] = 0; for (let i = BRIDGES.length; i--;) if (!keep.has(part[gi(BRIDGES[i].a.k, BRIDGES[i].a.m)])) { SPECIAL.splice(SPECIAL.indexOf(BRIDGES[i]), 1); BRIDGES.splice(i, 1); }
}
let cornerCount = 0; for (const n of nodeF) cornerCount += n;

// ---------- ferry docks and Liberty Island's loop road ----------
const extraNode = (x, z, id) => new Corner(SP, SP, x, z, id), DOCKS = {};
{
  const end = (k, m, d) => { while (!corner(k, m)) m -= d; while (corner(k, m + d)) m += d; let z = m * AZ; while (shore(k * AX, z) > 0 || shore(k * AX, z + d * 14) > -8 || shore(k * AX, z + d * 40) > -8) z += d * 2; return [corner(k, m), z]; };
  const [south, sz] = end(9, 91, 1), d = extraNode(south.x, sz - 22, 'dock-battery'); link(south, d); DOCKS.battery = { name: 'Battery Park', node: d, x: south.x, z: sz + 14, a: 0 };
  const ring = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return extraNode(LIB[0] + Math.cos(a) * 92, LIB[1] + Math.sin(a) * 74, 'lib' + i); }); ring.forEach((n, i) => link(n, ring[(i + 1) % 16], { island: true }));
  const l = extraNode(LIB[0] + 112, LIB[1], 'dock-liberty'); link(ring[0], l, { island: true }); DOCKS.liberty = { name: 'Statue of Liberty', node: l, x: LIB[0] + 146, z: LIB[1], a: -Math.PI / 2 };
  const [top, tz] = end(-2, 204, -1), s = extraNode(top.x, tz + 22, 'dock-staten'); link(s, top); DOCKS.staten = { name: 'Staten Island', node: s, x: top.x, z: tz - 14, a: Math.PI };
}

// streets close to a point
function edgesWithin(x, z, r, out = []) { for (let m = Math.floor((z - r) / AZ); m <= Math.ceil((z + r) / AZ); m++) for (let k = Math.floor((x - r) / AX); k <= Math.ceil((x + r) / AX); k++) { if (hasH(k, m)) out.push(street(k, m, 0)); if (hasV(k, m)) out.push(street(k, m, 1)); } for (const e of SPECIAL) if (Math.min(e.a.x, e.b.x) < x + r && Math.max(e.a.x, e.b.x) > x - r && Math.min(e.a.z, e.b.z) < z + r && Math.max(e.a.z, e.b.z) > z - r) out.push(e); return out; }
function closest(x, z, f) { for (let r = 100; r < 60000; r *= 2) { let b = null, bd = 1e9; for (const e of edgesWithin(x, z, r)) { const q = f(e); if (q && q.d < bd) { bd = q.d; b = q; } } if (b && bd <= r || b && r > 3000) return b; } return null; }

// ---------- neighborhoods ----------
const inTimes = (x, z) => Math.abs(x) < 97 && z > -160 && z < 90;
function hood(x, z) { if (atLiberty(x, z)) return 'Liberty Island'; const h = shore(x, z) > -14 && hoodOf(x, z); if (!h) return 'New York Harbor'; const a = areaAt(x, z); return a ? a.name : inTimes(x, z) ? 'Times Square' : h.name; }
// typical building height and style for each neighborhood
const STYLE = { 'Times Square': [70, 130, 'glass'], Midtown: [60, 180, 'tower'], 'Midtown South': [40, 110, 'tower'], 'East Midtown': [50, 160, 'tower'], 'Financial District': [60, 185, 'tower'], Tribeca: [24, 80, 'loft'], 'Hell\'s Kitchen': [24, 90, 'brick'], 'Murray HillManhattan': [26, 80, 'brick'], Gramercy: [22, 60, 'brick'], 'Stuyvesant Town': [36, 44, 'brick'], Chelsea: [22, 90, 'brick'], SoHo: [16, 30, 'loft'], Chinatown: [14, 30, 'brick'], 'Lower East Side': [14, 36, 'brick'], 'East Village': [13, 24, 'brick'], 'Greenwich Village': [13, 30, 'stone'], 'West Village': [12, 24, 'stone'], 'Upper West Side': [26, 70, 'stone'], 'Upper East Side': [26, 80, 'stone'], 'Morningside Heights': [22, 44, 'stone'], 'United Nations': [30, 90, 'glass'],
  'Long Island City': [30, 120, 'glass'], Queensbridge: [18, 60, 'loft'], 'Downtown Brooklyn': [40, 130, 'tower'], 'Fort Greene': [14, 44, 'stone'], 'Brooklyn Heights': [14, 34, 'stone'], 'Park Slope': [12, 22, 'stone'], Williamsburg: [13, 50, 'loft'], 'South Williamsburg': [13, 34, 'brick'], 'East Williamsburg': [12, 24, 'loft'], Greenpoint: [12, 40, 'loft'], 'Brighton Beach': [14, 34, 'brick'], 'Coney Island': [14, 40, 'brick'], Flushing: [16, 50, 'brick'], Jamaica: [14, 44, 'brick'], 'Rego Park': [14, 34, 'brick'], 'Forest Hills': [13, 32, 'brick'], 'Jackson Heights': [13, 26, 'brick'], Elmhurst: [12, 26, 'brick'], Corona: [12, 22, 'brick'], Astoria: [12, 26, 'brick'], 'Old Astoria': [12, 36, 'brick'], Sunnyside: [12, 24, 'brick'], Woodside: [12, 22, 'brick'], Ridgewood: [12, 18, 'brick'], 'Co': [40, 70, 'brick'] },
  LOWRISE = /Bay Ridge|Dyker|Marine Park|Canarsie|Flatlands|Midwood|Sheepshead|Madison|Gravesend|Mill Basin|Remsen|Bergen|Riverdale|Throgs|Pelham|Wakefield|Eastchester|Country/;
function styleOf(h) { if (!h) return [8, 13, 'house']; if (h.style) return h.style; const n = h.name; return h.style = STYLE[n + h.boro] || STYLE[n] && !(n === 'Murray Hill') && STYLE[n] || (h.boro === 'Manhattan' ? [16, 36, 'brick'] : h.boro === 'Staten Island' || h.boro === 'Queens' || LOWRISE.test(n) ? [8, 13, 'house'] : h.boro === 'Bronx' ? [14, 34, 'brick'] : [12, 24, 'brick']); }
const zone = (x, z) => inTimes(x, z) ? STYLE['Times Square'] : styleOf(hoodOf(x, z));

// ---------- landmarks at their real places ----------
const RESERVED = new Set(['-1,-2', '0,-2', '-1,-1', '0,-1', '-1,0', '0,0', '0,1']);
const LANDMARKS = [
  ['times', 'Times Square', 0, -36], ['empire', 'Empire State Building', 502, 905], ['chrysler', 'Chrysler Building', 1083, 176], ['central', 'Grand Central', 898, 139], ['rock', 'Rockefeller Center', 464, -382], ['radio', 'Radio City', 298, -455],
  ['garden', 'The Garden', -179, 1016], ['vessel', 'Hudson Yards', -960, 1055], ['flatiron', 'Flatiron Building', 600, 1777], ['un', 'United Nations', 1700, 132], ['met', 'Metropolitan Museum', 494, -3027], ['gugg', 'Guggenheim Museum', 640, -3548], ['natural', 'Natural History Museum', -420, -2770],
  ['castle', 'Belvedere Castle', 66, -2790], ['apollo', 'Harlem Theater', -179, -6539], ['arch', 'Washington Square Arch', 6.5 * AX, 42.5 * AZ], ['wtc', 'One World Trade Center', 379, 5505], ['oculus', 'The Oculus', 604, 5546], ['bull', 'Charging Bull', 762, 6195], ['liberty', 'Statue of Liberty', ...LIB],
  ['coney', 'Coney Island', 106 * AX + 190, 242 * AZ + 78], ['arena', 'Brooklyn Arena', 4805, 6874], ['globe', 'The Unisphere', 114 * AX, -65.5 * AZ], ['ballpark', 'Queens Ballpark', 107 * AX, -79 * AZ], ['airport', 'JFK Airport', 218 * AX + 148, 35 * AZ + 132], ['sign', 'Long Island Sign', 2700, 73], ['stadium', 'Bronx Stadium', 5 * AX, -131 * AZ], ['zoo', 'Bronx Zoo', 31 * AX, -188.5 * AZ], ['light', 'Staten Island Lighthouse', -1694, 24012]
].map(([id, name, x, z]) => ({ id, name, x, z }));
for (const l of LANDMARKS) { // city landmarks fill a whole block, the closest free one with solid ground
  if (['times', 'liberty', 'arch', 'coney', 'globe', 'ballpark', 'airport', 'stadium', 'zoo'].includes(l.id)) continue; const k0 = Math.floor(l.x / AX), m0 = Math.floor(l.z / AZ); let b = null, bd = 1e9;
  for (let m = m0 - 5; m <= m0 + 5; m++) for (let k = k0 - 5; k <= k0 + 5; k++) { const cx = (k + .5) * AX, cz = (m + .5) * AZ, d = Math.hypot(cx - l.x, cz - l.z); if (d >= bd || RESERVED.has(k + ',' + m) || !!green(k, m) !== (l.id === 'castle') || l.id === 'castle' && m & 7 || AREAS.some(a => cx > a.x0 && cx < a.x1 && cz > a.z0 && cz < a.z1) || shore(cx, cz) < 50 || !hasH(k, l.id === 'castle' ? m : m + 1)) continue; bd = d; b = [k, m]; }
  RESERVED.add(b.join()); l.x = (b[0] + .5) * AX; l.z = (b[1] + .5) * AZ; l.moved = Math.round(bd);
}

// closest street point to a place, on the correct side of the road
function roadPoint(x, z, ok = () => true) {
  const best = closest(x, z, e => { if (e.bridge || !ok(e)) return null; const s = clamp((x - e.a.x) * e.dx + (z - e.a.z) * e.dz, Math.min(14, e.len / 2), Math.max(e.len - 14, e.len / 2)), px = e.a.x + e.dx * s, pz = e.a.z + e.dz * s; return { e, s, x: px, z: pz, d: Math.hypot(px - x, pz - z) }; });
  const e = best.e, sd = (x - best.x) * -e.dz + (z - best.z) * e.dx > 0 ? 1 : -1; best.side = sd; best.sx = best.x + -e.dz * sd * 5.6; best.sz = best.z + e.dx * sd * 5.6; best.wx = best.x + -e.dz * sd * 9.8; best.wz = best.z + e.dx * sd * 9.8; return best;
}
for (const l of LANDMARKS) l.stop = l.id === 'liberty' ? roadPoint(LIB[0] + 92, LIB[1] + 10, e => e.island) : l.id === 'times' ? roadPoint(6, -36) : roadPoint(l.x, l.z);

// ---------- shortest way through the streets ----------
const gCost = new Float32Array(GW * GH), gSeen = new Int32Array(GW * GH), gPrev = new Int32Array(GW * GH), gDone = new Int32Array(GW * GH); let gRun = 0; const hopTo = new Map(); for (const e of BRIDGES) { const a = gi(e.a.k, e.a.m), b = gi(e.b.k, e.b.m); hopTo.set(a, [...hopTo.get(a) || [], [b, e.len]]); hopTo.set(b, [...hopTo.get(b) || [], [a, e.len]]); }
const heapF = [], heapI = []; const push = (f, i) => { let c = heapF.length; heapF.push(f); heapI.push(i); while (c) { const p = c - 1 >> 1; if (heapF[p] <= f) break; heapF[c] = heapF[p]; heapI[c] = heapI[p]; c = p; } heapF[c] = f; heapI[c] = i; }, popMin = () => { const top = heapI[0], f = heapF.pop(), i = heapI.pop(), n = heapF.length; if (n) { let p = 0; for (; ;) { let c = p * 2 + 1; if (c >= n) break; if (c + 1 < n && heapF[c + 1] < heapF[c]) c++; if (heapF[c] >= f) break; heapF[p] = heapF[c]; heapI[p] = heapI[c]; p = c; } heapF[p] = f; heapI[p] = i; } return top; };
function route(from, to) {
  if (from === to) return [from]; const fs = from.k === SP, ts = to.k === SP;
  if (fs || ts) { const isl = n => /^lib|liberty/.test(n.id); if (isl(from) !== isl(to)) return null; if (isl(from)) return walkIsland(from, to); const next = n => { const e = n.out[0]; return e.a === n ? e.b : e.a; }; if (fs) { const r = route(next(from), to); return r && [from, ...r]; } const r = route(from, next(to)); return r && [...r, to]; }
  const A = gi(from.k, from.m), B = gi(to.k, to.m), bk = to.k, bm = to.m; gRun++; heapF.length = heapI.length = 0; const est = i => Math.abs(i % GW + K0 - bk) * AX + Math.abs((i / GW | 0) + M0 - bm) * AZ;
  gCost[A] = 0; gSeen[A] = gRun; gPrev[A] = -1; push(est(A), A); const step = (i, o, w) => { const p = gPrev[i], c = gCost[i] + w + (p >= 0 && o - i !== i - p ? 14 : 0); if (gSeen[o] === gRun && gCost[o] <= c) return; gSeen[o] = gRun; gCost[o] = c; gPrev[o] = i; push(c + est(o) * 1.0005, o); };
  while (heapF.length) { const i = popMin(); if (gDone[i] === gRun) continue; gDone[i] = gRun; if (i === B) { const r = []; for (let q = i; q >= 0; q = gPrev[q]) r.push(corner(q % GW + K0, (q / GW | 0) + M0)); return r.reverse(); }
    if (eH[i]) step(i, i + 1, AX); if (eH[i - 1]) step(i, i - 1, AX); if (eV[i]) step(i, i + GW, AZ); if (eV[i - GW]) step(i, i - GW, AZ); const h = hopTo.get(i); if (h) for (const [o, w] of h) step(i, o, w); }
  return null;
}
function walkIsland(from, to) { const prev = new Map([[from, null]]), q = [from]; while (q.length) { const n = q.shift(); if (n === to) { const p = [n]; let c = n; while (c = prev.get(c)) p.unshift(c); return p; } for (const e of n.out) { const o = e.a === n ? e.b : e.a; if (!prev.has(o)) { prev.set(o, n); q.push(o); } } } return null; }
