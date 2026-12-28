// The map of New York: coastlines, streets, bridges, neighborhoods and landmarks.
// Units are metres. x grows east, z grows south. Streets sit on a grid AX by AZ.
const AX = 96, AZ = 72, HALF = 8, WALK = 4;
const lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const LANDS = [
  { id: 'Manhattan', pts: [[-330, -980], [-290, -1290], [-215, -1480], [-60, -1590], [130, -1600], [250, -1480], [300, -1240], [345, -980], [345, -120], [372, 120], [432, 380], [430, 560], [370, 780], [290, 960], [170, 1120], [70, 1172], [-70, 1172], [-170, 1110], [-262, 930], [-318, 640], [-335, 200]] },
  { id: 'Brooklyn and Queens', pts: [[640, -960], [820, -1075], [1100, -1060], [1380, -1090], [1600, -960], [1650, -300], [1640, 700], [1600, 1500], [1500, 1960], [1380, 2050], [860, 2050], [700, 1960], [622, 1820], [548, 1500], [520, 1120], [536, 760], [560, 420], [600, 60], [590, -420]] },
  { id: 'Bronx', pts: [[-190, -1780], [-40, -1718], [280, -1706], [560, -1730], [820, -1745], [1120, -1800], [1190, -2100], [1150, -2420], [700, -2470], [100, -2460], [-170, -2400], [-240, -2080]] },
  { id: 'Staten Island', pts: [[-820, 1900], [-560, 1800], [-250, 1790], [20, 1822], [125, 1900], [80, 2100], [-120, 2330], [-460, 2470], [-790, 2420], [-900, 2160]] },
  { id: 'Liberty Island', pts: Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return [-470 + Math.cos(a) * 128, 1390 + Math.sin(a) * 104]; }) }
];
const LIB = [-470, 1390];
for (const l of LANDS) { l.x0 = Math.min(...l.pts.map(p => p[0])); l.x1 = Math.max(...l.pts.map(p => p[0])); l.z0 = Math.min(...l.pts.map(p => p[1])); l.z1 = Math.max(...l.pts.map(p => p[1])); }
// distance to the shore: positive on land, negative in the water
function shore(x, z) {
  let best = -9999;
  for (const l of LANDS) {
    if (x < l.x0 - 60 || x > l.x1 + 60 || z < l.z0 - 60 || z > l.z1 + 60) continue;
    let inside = false, d = 1e9; const p = l.pts;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, az] = p[i], [bx, bz] = p[j];
      if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
      const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1); d = Math.min(d, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    best = Math.max(best, inside ? d : -d);
  }
  return best;
}
const landOf = (x, z) => LANDS.find(l => { let s = false; const p = l.pts; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < (p[j][0] - p[i][0]) * (z - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) s = !s; return s; });

// big green or open areas with no streets inside, in grid blocks: k0, m0, k1, m1
const AREAS = [
  { id: 'central', name: 'Central Park', b: [-1, -14, 1, -5] }, { id: 'prospect', name: 'Prospect Park', b: [10, 13, 12, 17] }, { id: 'flushing', name: 'Flushing Meadows', b: [13, -5, 15, -2] },
  { id: 'airport', name: 'JFK Airport', b: [12, 4, 16, 8] }, { id: 'stadium', name: 'Bronx Stadium', b: [2, -28, 4, -26] }, { id: 'zoo', name: 'Bronx Zoo', b: [7, -31, 9, -28] },
  { id: 'coney', name: 'Coney Island', b: [10, 26, 14, 28] }, { id: 'washington', name: 'Washington Square', b: [0, 6, 1, 7] }, { id: 'battery', name: 'Battery Park', b: [-1, 14, 1, 15] }, { id: 'ballpark', name: 'Queens Ballpark', b: [13, -8, 15, -6] }
].map(a => ({ ...a, x0: a.b[0] * AX, z0: a.b[1] * AZ, x1: a.b[2] * AX, z1: a.b[3] * AZ }));
const areaAt = (x, z, m = 0) => AREAS.find(a => x > a.x0 + m && x < a.x1 - m && z > a.z0 + m && z < a.z1 - m);

// ---------- street network ----------
const nodes = new Map(), edges = [];
const nid = (k, m) => k + ',' + m;
for (let k = -10; k <= 17; k++) for (let m = -35; m <= 35; m++) {
  const x = k * AX, z = m * AZ; if (shore(x, z) < 15 || landOf(x, z)?.id === 'Liberty Island' || areaAt(x, z, 2)) continue; nodes.set(nid(k, m), { id: nid(k, m), k, m, x, z, out: [] });
}
const link = (a, b, extra = {}) => { const e = { a, b, len: Math.hypot(b.x - a.x, b.z - a.z), ...extra }; e.dx = (b.x - a.x) / e.len; e.dz = (b.z - a.z) / e.len; edges.push(e); a.out.push(e); b.out.push(e); return e; };
for (const n of nodes.values()) for (const [a, b] of [[1, 0], [0, 1]]) { const o = nodes.get(nid(n.k + a, n.m + b)); if (!o) continue; const mx = (n.x + o.x) / 2, mz = (n.z + o.z) / 2; if (shore(mx, mz) > 13 && !areaAt(mx, mz, 2)) link(n, o); }
const drop = n => { for (const e of n.out) { const o = e.a === n ? e.b : e.a; o.out.splice(o.out.indexOf(e), 1); edges.splice(edges.indexOf(e), 1); } nodes.delete(n.id); };
for (let again = true; again;) { again = false; for (const n of [...nodes.values()]) if (n.out.length < 2) { drop(n); again = true; } }

// ---------- bridges ----------
const BRIDGES = [];
function bridge(name, style, a, b) { const e = link(a, b, { bridge: true, name, style }); e.H = Math.min(22, e.len * .05); BRIDGES.push(e); }
const inLand = (n, l) => landOf(n.x, n.z)?.id === l, rowOf = (l, m) => [...nodes.values()].filter(n => n.m === m && inLand(n, l)).sort((a, b) => a.k - b.k), colOf = (l, k) => [...nodes.values()].filter(n => n.k === k && inLand(n, l)).sort((a, b) => a.m - b.m);
for (const [name, style, m] of [['Brooklyn Bridge', 'stone', 10], ['Manhattan Bridge', 'blue', 7], ['Williamsburg Bridge', 'grey', 3], ['Queensboro Bridge', 'truss', -4]]) bridge(name, style, rowOf('Manhattan', m).at(-1), rowOf('Brooklyn and Queens', m)[0]);
bridge('Triborough Bridge', 'grey', colOf('Bronx', 8).at(-1), colOf('Brooklyn and Queens', 8)[0]);
for (const k of [0, 2]) bridge(k ? 'Third Avenue Bridge' : 'Harlem River Bridge', 'low', colOf('Bronx', k).at(-1), colOf('Manhattan', k)[0]);
bridge('Verrazzano Bridge', 'grey', rowOf('Staten Island', 26).at(-1), rowOf('Brooklyn and Queens', 26)[0]);
function bridgeHeight(e, s) { const r = Math.min(120, e.len * .36); return e.H * smooth(9, r, s) * smooth(9, r, e.len - s); }

// ---------- ferry docks and Liberty Island's loop road ----------
const mk = (x, z, n) => { const o = { id: n, x, z, out: [], k: 99, m: 99 }; nodes.set(n, o); return o; };
const DOCKS = {};
{
  const south = colOf('Manhattan', 0).at(-1), d = mk(0, 1150, 'dock-battery'); link(south, d); DOCKS.battery = { name: 'Battery Park', node: d, x: 0, z: 1186, a: 0 };
  const ring = Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return mk(LIB[0] + Math.cos(a) * 92, LIB[1] + Math.sin(a) * 74, 'lib' + i); }); ring.forEach((n, i) => link(n, ring[(i + 1) % 16], { island: true }));
  const l = mk(LIB[0] + 112, LIB[1], 'dock-liberty'); link(ring[0], l, { island: true }); DOCKS.liberty = { name: 'Statue of Liberty', node: l, x: LIB[0] + 146, z: LIB[1], a: -Math.PI / 2 };
  const top = colOf('Staten Island', -3)[0], s = mk(top.x, 1812, 'dock-staten'); link(s, top); DOCKS.staten = { name: 'Staten Island', node: s, x: top.x, z: 1776, a: Math.PI };
}
const nodeList = [...nodes.values()];

// ---------- neighborhoods ----------
function hood(x, z) {
  const l = landOf(x, z); if (!l) return 'New York Harbor'; const a = areaAt(x, z); if (a) return a.name;
  if (l.id === 'Manhattan') return z > 740 ? 'Financial District' : z > 560 ? x > 60 ? 'Chinatown' : 'SoHo' : z > 380 ? x > 60 ? 'East Village' : 'Greenwich Village' : z > 210 ? x < -40 ? 'Chelsea' : 'Gramercy' : z > -370 ? Math.abs(x) < 97 && z > -160 && z < 90 ? 'Times Square' : 'Midtown' : z > -1010 ? x < 0 ? 'Upper West Side' : 'Upper East Side' : 'Harlem';
  if (l.id === 'Brooklyn and Queens') return z < 300 ? x < 830 ? 'Long Island City' : z < -600 ? 'Astoria' : x > 1220 ? 'Flushing' : 'Jackson Heights' : z < 620 && x < 900 ? 'Williamsburg' : z < 900 ? x < 760 ? 'DUMBO' : x < 1100 ? 'Downtown Brooklyn' : 'East New York' : z > 1700 ? 'Brighton Beach' : x < 780 ? 'Bay Ridge' : 'Flatbush';
  return l.id;
}
// typical building height, footprint and style for a place
function zone(x, z) {
  const h = hood(x, z);
  return { 'Times Square': [70, 130, 'glass'], Midtown: [55, 170, 'tower'], 'Financial District': [55, 175, 'tower'], Gramercy: [22, 60, 'brick'], Chelsea: [20, 48, 'brick'], SoHo: [16, 28, 'loft'], Chinatown: [13, 24, 'brick'], 'East Village': [13, 22, 'brick'], 'Greenwich Village': [12, 20, 'stone'], 'Upper West Side': [26, 66, 'stone'], 'Upper East Side': [26, 72, 'stone'], Harlem: [14, 30, 'brick'], 'Long Island City': [24, 90, 'glass'], 'Downtown Brooklyn': [24, 88, 'tower'], DUMBO: [16, 34, 'loft'], Williamsburg: [12, 32, 'loft'], Bronx: [14, 34, 'brick'], Flushing: [12, 30, 'brick'], 'Brighton Beach': [12, 30, 'brick'] }[h] || [8, 13, 'house'];
}

// ---------- landmarks: x, z is the middle, and `stop` is worked out below ----------
const blk = (k, m, ox = 0, oz = 0) => [(k + .5) * AX + ox, (m + .5) * AZ + oz];
const LANDMARKS = [
  ['times', 'Times Square', 0, -36], ['empire', 'Empire State Building', ...blk(0, 3)], ['chrysler', 'Chrysler Building', ...blk(2, -1)], ['central', 'Grand Central', ...blk(1, -1)], ['rock', 'Rockefeller Center', ...blk(0, -4)], ['radio', 'Radio City', ...blk(-1, -4)],
  ['garden', 'The Garden', ...blk(-2, 2)], ['vessel', 'Hudson Yards', ...blk(-3, 1)], ['flatiron', 'Flatiron Building', ...blk(0, 5)], ['un', 'United Nations', ...blk(2, -3)], ['met', 'Metropolitan Museum', ...blk(1, -8)], ['gugg', 'Guggenheim Museum', ...blk(1, -11)], ['natural', 'Natural History Museum', ...blk(-2, -9)],
  ['castle', 'Belvedere Castle', 0, -760], ['apollo', 'Harlem Theater', ...blk(-1, -16)], ['arch', 'Washington Square Arch', ...blk(0, 6)], ['wtc', 'One World Trade Center', ...blk(-2, 11)], ['oculus', 'The Oculus', ...blk(-2, 12)], ['bull', 'Charging Bull', ...blk(0, 13)], ['liberty', 'Statue of Liberty', ...LIB],
  ['coney', 'Coney Island', 1150, 1950], ['arena', 'Brooklyn Arena', ...blk(8, 11)], ['globe', 'The Unisphere', 1344, -252], ['ballpark', 'Queens Ballpark', 1344, -504], ['airport', 'JFK Airport', 1300, 420], ['sign', 'Long Island Sign', ...blk(6, -2)], ['stadium', 'Bronx Stadium', 288, -1944], ['zoo', 'Bronx Zoo', 768, -2124], ['light', 'Staten Island Lighthouse', ...blk(-6, 29)]
].map(([id, name, x, z]) => ({ id, name, x, z }));
const RESERVED = new Set(['0,3', '2,-1', '1,-1', '0,-4', '-1,-4', '-2,2', '-3,1', '0,5', '2,-3', '1,-8', '1,-11', '-2,-9', '-1,-16', '-2,11', '-2,12', '0,13', '8,11', '6,-2', '-6,29', '-1,-2', '0,-2', '-1,-1', '0,-1', '-1,0', '0,0', '0,1']);

// closest street point to a place, on the correct side of the road
function roadPoint(x, z, ok = () => true) {
  let best = null, bd = 1e9;
  for (const e of edges) { if (e.bridge || !ok(e)) continue; const s = clamp((x - e.a.x) * e.dx + (z - e.a.z) * e.dz, Math.min(14, e.len / 2), Math.max(e.len - 14, e.len / 2)), px = e.a.x + e.dx * s, pz = e.a.z + e.dz * s, d = Math.hypot(px - x, pz - z); if (d < bd) { bd = d; best = { e, s, x: px, z: pz }; } }
  const e = best.e, sd = (x - best.x) * -e.dz + (z - best.z) * e.dx > 0 ? 1 : -1; best.side = sd; best.sx = best.x + -e.dz * sd * 5.6; best.sz = best.z + e.dx * sd * 5.6; best.wx = best.x + -e.dz * sd * 9.8; best.wz = best.z + e.dx * sd * 9.8; best.d = bd; return best;
}
for (const l of LANDMARKS) { l.stop = l.id === 'liberty' ? roadPoint(LIB[0] + 92, LIB[1] + 10) : l.id === 'times' ? roadPoint(6, -36) : roadPoint(l.x, l.z); }

// shortest way through the streets
function route(from, to, bridges = true) {
  const dist = new Map([[from, 0]]), prev = new Map(), open = [from], done = new Set, est = n => Math.hypot(n.x - to.x, n.z - to.z);
  while (open.length) { let bi = 0, bv = 1e9; for (let i = 0; i < open.length; i++) { const v = dist.get(open[i]) + est(open[i]); if (v < bv) { bv = v; bi = i; } } const n = open.splice(bi, 1)[0]; if (n === to) { const path = [n]; let q = n; while (prev.has(q)) path.unshift(q = prev.get(q)); return path; } done.add(n);
    for (const e of n.out) { const o = e.a === n ? e.b : e.a; if (done.has(o)) continue; const d = dist.get(n) + e.len; if (d < (dist.get(o) ?? 1e9)) { if (!dist.has(o)) open.push(o); dist.set(o, d); prev.set(o, n); } } }
  return null;
}
const nearestNode = (x, z) => { let b = null, d = 1e9; for (const n of nodeList) { const q = Math.hypot(n.x - x, n.z - z); if (q < d) { d = q; b = n; } } return b; };
