/* Traffic laws, police chases and arrests. */
const LAW = { level: 0, cops: [], seen: 0, hide: 0, bust: 0, free: 6, cool: 0, bad: 0, badWhy: '', box: null, lastX: 0, lastZ: 0, call: 0 };
const HIDE = 5, WHY = { red: 'You ran a red light!', hit: 'You hit a car!', wrong: 'You drove on the wrong side!', walk: 'You drove on the sidewalk!', speed: 'You sped past a police car!' };
const COPS = [0, 1, 3, 4];
function offense(why) {
  if (G.mode !== 'drive' || LAW.free > 0 || LAW.cool > 0) return; if (LAW.level && why !== 'hit') return; if (LAW.level >= 3) return;
  if (!LAW.level) LAW.found = 0; LAW.level++; LAW.cool = 12; LAW.hide = 0; LAW.lastX = P.x; LAW.lastZ = P.z; LAW.call = 0; toast(LAW.level === 1 ? `${WHY[why]} Lose the police!` : `${WHY[why]} More police are coming!`); sfx('whoop');
  for (let i = cars.length; i--;) { const c = cars[i]; if (c.m === 'police' && LAW.cops.length < COPS[LAW.level] && dist(c.x, c.z, P.x, P.z) < 110) { cars.splice(i, 1); addCop(c.x, c.z, c.a, c.v); } } hud();
}
const addCop = (x, z, a, v = 12) => LAW.cops.push({ x, z, a, v, path: null, t: Math.random() * .3, stuck: 0, back: 0, life: 0 });
function clearLaw(msg) { LAW.level = 0; LAW.cops.forEach(c => { if (inView(c.x * S, c.z * S, 60)) { const o = edgeAt(c.x, c.z); if (o.e.island || o.e.a.k >= SP || o.e.b.k >= SP) return; const dir = Math.sin(c.a) * o.e.dx + Math.cos(c.a) * o.e.dz > 0 ? 1 : -1, s = clamp(dir > 0 ? o.s : o.e.len - o.s, 0, o.e.len - 10), n = makeCar(o.e, dir, s, 1), p = lanePos(o.e, dir, s, 1); n.m = 'police'; n.col = '#f2f4f8'; n.cab = false; n.x = c.x; n.z = c.z; n.a = c.a; n.v = 6; n.ox = c.x - p[0]; n.oz = c.z - p[1]; cars.push(n); } }); LAW.cops = []; LAW.bust = LAW.hide = LAW.bad = LAW.found = 0; LAW.free = 4; LAW.box = null; if (msg) { toast(msg); sfx('find'); } hud(); }

// is the taxi obeying the rules?
function watchTaxi(dt) {
  const v = speed(), k = Math.round(P.x / AX), m = Math.round(P.z / AZ), dx = P.x - k * AX, dz = P.z - m * AZ, n = nodes.get(k + ',' + m), ns = Math.abs(P.vz) > Math.abs(P.vx), inside = n && n.out.length > 2 && Math.abs(dx) < 8 && Math.abs(dz) < 8;
  if (inside && LAW.box !== n && v > 5 && sigState(n, ns) === 0 && wasRed(n, ns)) offense('red'); LAW.box = inside ? n : null;
  let bad = ''; if (v > 8 && !inside && !areaAt(P.x, P.z)) {
    const straight = ns ? Math.abs(P.vz) > 3 * Math.abs(P.vx) : Math.abs(P.vx) > 3 * Math.abs(P.vz), off = ns ? dx : dz, a = ns ? nodes.get(k + ',' + Math.floor(P.z / AZ)) : nodes.get(Math.floor(P.x / AX) + ',' + m), b = ns ? nodes.get(k + ',' + Math.ceil(P.z / AZ)) : nodes.get(Math.ceil(P.x / AX) + ',' + m), road = a && b || onBridge(P.x, P.z);
    if (road && straight && Math.abs(off) < 8 && off * (ns ? -Math.sign(P.vz) : Math.sign(P.vx)) < -1.4) bad = 'wrong'; else if (Math.abs(dx) > 9 && Math.abs(dz) > 9 && (Math.abs(dx) < 13 || Math.abs(dz) < 13) && shore(P.x, P.z) > 4 && nodes.has(k + ',' + m)) bad = 'walk';
  }
  if (bad) { const was = LAW.bad; LAW.bad += dt; LAW.badWhy = bad; if (!LAW.level && was < .9 && LAW.bad >= .9) { toast(bad === 'wrong' ? 'Wrong side of the road! Keep right.' : 'Get off the sidewalk!'); sfx('honk2'); } if (LAW.bad > 3.2) { LAW.bad = 0; offense(bad); } } else LAW.bad = Math.max(0, LAW.bad - dt * 1.5);
  if (v * 1.5 > 68 && !LAW.level && cars.some(c => c.m === 'police' && dist(c.x, c.z, P.x, P.z) < 26)) offense('speed');
}
const wasRed = (n, ns) => { const t = G.t; G.t -= .5; const r = sigState(n, ns) === 0; G.t = t; return r; };

const canSee = c => { const dx = Math.abs(c.x - P.x), dz = Math.abs(c.z - P.z), d = Math.hypot(dx, dz); return d < 30 || d < 115 && (dx < 9 || dz < 9); };
function pushCop(c) { // keep a police car out of buildings and water
  const r = 1.7; let hit = 0; const kx = Math.floor(c.x / AX), kz = Math.floor(c.z / AZ); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of cell(kx + a, kz + b).solids) { const qx = s.r ? s.x : clamp(c.x, s.x0, s.x1), qz = s.r ? s.z : clamp(c.z, s.z0, s.z1), dx = c.x - qx, dz = c.z - qz, d = Math.hypot(dx, dz), q = r + (s.r || 0); if (d < q && d > .001) { c.x += dx / d * (q - d); c.z += dz / d * (q - d); hit = 1; } else if (d <= .001 && !s.r) { const m = [c.x - s.x0, s.x1 - c.x, c.z - s.z0, s.z1 - c.z], i = m.indexOf(Math.min(...m)); c.x += [-1, 1, 0, 0][i] * (m[i] + r); c.z += [0, 0, -1, 1][i] * (m[i] + r); hit = 1; } }
  for (const [x, z, a, b] of LAKES) { const dx = (c.x - x) / (a + r), dz = (c.z - z) / (b + r), d = Math.hypot(dx, dz); if (d < 1 && d > .001) { c.x = x + dx / d * (a + r); c.z = z + dz / d * (b + r); hit = 1; } }
  const h = shore(c.x, c.z); if (h < r + 1.2) { const b = onBridge(c.x, c.z, 1); if (b) { const o = -(c.x - b.a.x) * b.dz + (c.z - b.a.z) * b.dx, l = HALF - r, f = clamp(o, -l, l) - o; c.x -= b.dz * f; c.z += b.dx * f; } else { const gx = shore(c.x + .6, c.z) - shore(c.x - .6, c.z), gz = shore(c.x, c.z + .6) - shore(c.x, c.z - .6), n = Math.hypot(gx, gz) || 1; c.x += gx / n * (r + 1.2 - h); c.z += gz / n * (r + 1.2 - h); hit = 1; } } return hit;
}
function callCop() { // a new police car joins from a street just out of view
  for (let i = 0; i < 14; i++) { if (!localEdges.length) return; const e = pick(localEdges); if (e.island || e.a.k >= SP || e.b.k >= SP || e.len < 30) continue; const s = rnd(12, e.len - 12), x = e.a.x + e.dx * s, z = e.a.z + e.dz * s, d = dist(x, z, P.x, P.z); if (d < 60 || d > 190 || inView(x * S, z * S, 60) || LAW.cops.some(c => dist(c.x, c.z, x, z) < 20)) continue; const w = (P.x - x) * e.dx + (P.z - z) * e.dz > 0 ? 1 : -1; addCop(x, z, Math.atan2(e.dx * w, e.dz * w)); return; }
}
function moveCops(dt) {
  LAW.cool -= dt; LAW.free -= dt; watchTaxi(dt); if (!LAW.level) return;
  const sp = speed(), top = topSpeed(), seen = LAW.cops.some(canSee); if (seen) { LAW.hide = Math.max(0, LAW.hide - dt * 3); LAW.lastX = P.x; LAW.lastZ = P.z; LAW.found = 1; } else if (LAW.found || LAW.call > 9) LAW.hide += dt; LAW.call += dt; LAW.seen = seen;
  if (LAW.cops.length < COPS[LAW.level] && (seen || !LAW.found) && (LAW.next = (LAW.next || 0) - dt) < 0) { LAW.next = .5; callCop(); }
  if (LAW.hide > HIDE) { LAW.found = 0; clearLaw('You lost the police!'); return; }
  const max = Math.max(30, top * [0, .7, .8, .89][LAW.level]); let near = 0;
  for (let i = LAW.cops.length; i--;) {
    const c = LAW.cops[i], see = canSee(c), gx = see ? P.x : LAW.lastX, gz = see ? P.z : LAW.lastZ, d = dist(c.x, c.z, P.x, P.z), dg = dist(c.x, c.z, gx, gz); c.life += dt; if (d > 260) { LAW.cops.splice(i, 1); continue; }
    if ((c.t -= dt) < 0) { c.t = .7 + Math.random() * .3; const o = edgeAt(gx, gz), q = { e: o.e, x: o.e.a.x + o.e.dx * o.s, z: o.e.a.z + o.e.dz * o.s }; c.path = see && d < 34 ? null : findPath(c.x, c.z, q, c.a); }
    let tx = gx, tz = gz; if (see && d < 34) { tx += P.vx * .25; tz += P.vz * .25; } else if (c.path) { let p = c.path, b = 1e9, bi = 1, bs = 0; for (let j = 1; j < Math.min(p.length, 6); j++) { const [ax, az] = p[j - 1], [bx, bz] = p[j], l = dist(ax, az, bx, bz) || 1, s = clamp(((c.x - ax) * (bx - ax) + (c.z - az) * (bz - az)) / l, 0, l), e = dist(ax + (bx - ax) * s / l, az + (bz - az) * s / l, c.x, c.z); if (e < b) { b = e; bi = j; bs = s; } } let left = 13 + c.v * .12; for (let j = bi; j < p.length; j++) { const [ax, az] = p[j - 1], [bx, bz] = p[j], l = dist(ax, az, bx, bz), s0 = j === bi ? bs : 0; if (s0 + left <= l || j === p.length - 1) { const t = Math.min(1, (s0 + left) / (l || 1)); tx = ax + (bx - ax) * t; tz = az + (bz - az) * t; break; } left -= l - s0; } }
    const diff = wrap(Math.atan2(tx - c.x, tz - c.z) - c.a), turn = Math.abs(diff); let want = max * (turn > .9 ? .3 : turn > .4 ? .55 : 1); if (d < 26) want = Math.min(want, sp + 9); if (d < 9 && sp < 5) want = d < 5.5 ? 0 : 4; if (!see && dg < 16) want = 5;
    if (c.back > 0) { c.back -= dt; c.v = -8; c.a -= clamp(diff, -1, 1) * 1.4 * dt; } else { c.v += clamp(want - c.v, -55 * dt, 26 * dt); c.a += clamp(diff * 6, -3.7, 3.7) * dt * clamp(Math.abs(c.v) / 5, .15, 1); }
    const ox = c.x, oz = c.z; c.x += Math.sin(c.a) * c.v * dt; c.z += Math.cos(c.a) * c.v * dt; const hit = pushCop(c), went = dist(ox, oz, c.x, c.z) / dt; if (hit && went < c.v * .6) c.v *= .9; if (went < 1.5 && d > 11 && c.back <= 0) { c.stuck += dt; if (c.stuck > .8) { c.back = .7; c.stuck = 0; c.jam = (c.jam || 0) + 1; } } else if (went > 8) c.stuck = c.jam = 0; if (c.jam > 3 && !inView(c.x * S, c.z * S, 40)) { LAW.cops.splice(i, 1); continue; }
    for (const o of LAW.cops) if (o !== c) { const dx = c.x - o.x, dz = c.z - o.z, e = Math.hypot(dx, dz); if (e < 5 && e > .01) { c.x += dx / e * (5 - e) * .3; c.z += dz / e * (5 - e) * .3; } } for (const o of cars) { const dx = o.x - c.x, dz = o.z - c.z, e = Math.hypot(dx, dz); if (e < 4.6 && e > .01) { o.ox += dx / e * (4.6 - e) * .5; o.oz += dz / e * (4.6 - e) * .5; o.v *= .9; c.v *= .985; } }
    const A = circlesOf(P.x, P.z, P.a, G.cab), B = circlesOf(c.x, c.z, c.a, 'police'); let h = null; for (const p of A) for (const q of B) { const dx = p[0] - q[0], dz = p[1] - q[1], e = Math.hypot(dx, dz), o = A.r + B.r - .2 - e; if (o > 0 && (!h || o > h[2])) h = [dx / (e || 1), dz / (e || 1), o]; } if (h) { const [nx, nz, o] = h, rv = (P.vx - Math.sin(c.a) * c.v) * nx + (P.vz - Math.cos(c.a) * c.v) * nz; c.x -= nx * o * .7; c.z -= nz * o * .7; P.x += nx * o * .3; P.z += nz * o * .3; if (rv < 0) { P.vx -= nx * rv * .45; P.vz -= nz * rv * .45; c.v *= .75; crash(-rv * .5); } }
    if (d < 8.5) near++;
  }
  if (near && sp < 6) { LAW.bust += dt / 1.7; if (LAW.bust >= 1) arrest(); } else LAW.bust = Math.max(0, LAW.bust - dt * .8);
}
function arrest() {
  const fine = Math.floor(Math.min(G.cash, 2500 + rate() * 60, Math.max(40, G.cash * .12 * LAW.level))), had = riders.length; G.cash -= fine; G.arrests = (G.arrests || 0) + 1; G.mode = 'busted'; $('toast').classList.remove('on'); P.vx = P.vz = 0; for (const r of riders) r.looks.slice(0, 8).forEach((l, i) => { const p = edgeAt(P.x, P.z), s = i % 2 ? 1 : -1; peds.push({ x: P.x, z: P.z, look: l, go: [p.e.a.x + p.e.dx * p.s - p.e.dz * s * 10 + rnd(-3, 3), p.e.a.z + p.e.dz * p.s + p.e.dx * s * 10 + rnd(-3, 3)], wait: i * .1, life: 6 }); }); riders = []; boarding = null; sfx('jail'); inp.jx = inp.jy = 0;
  $('fine').textContent = fine ? `You paid a ${money(fine)} fine.` : 'You had no money, so you got a warning.'; $('leftText').hidden = !had; hud(); save(); setTimeout(() => { $('busted').hidden = false; }, 900);
}
function release() { $('busted').hidden = true; LAW.cops = []; LAW.level = 0; LAW.found = 0; LAW.bust = LAW.hide = LAW.bad = 0; LAW.free = 6; const o = edgeAt(P.x, P.z), e = o.e, s = clamp(o.s, Math.min(16, e.len / 2), Math.max(e.len - 16, e.len / 2)); P.x = e.a.x + e.dx * s - e.dz * 3.9; P.z = e.a.z + e.dz * s + e.dx * 3.9; P.a = Math.atan2(e.dx, e.dz); G.mode = 'drive'; navigate(); hud(); }

// flashing lights on the ground and on the roof
function copLights() { if (!LAW.cops.length) return; g.globalCompositeOperation = 'lighter'; for (const c of LAW.cops) { const x = c.x * S, y = c.z * S; if (!inView(x, y, 200)) continue; const f = Math.sin(G.t * 9 + c.life) > 0, rx = Math.cos(c.a) * 9, rz = -Math.sin(c.a) * 9; dot(f ? 'red' : 'blue', x, y, 130, 100, .3 + .35 * NIGHT); dot('red', x - rx, y - 22 - rz, 20, 20, f ? 1 : .2); dot('blue', x + rx, y - 22 + rz, 20, 20, f ? .2 : 1); if (NIGHT > .05) beams(x, y, c.a, 55, .5 * NIGHT); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
// the stop line ahead shows the color of your traffic light
function stopLines() { if (G.mode !== 'drive') return; const ns = Math.abs(Math.cos(P.a)) > .7, d = ns ? Math.sign(Math.cos(P.a)) : Math.sign(Math.sin(P.a)), k = ns ? Math.round(P.x / AX) : (d > 0 ? Math.ceil((P.x + 6) / AX) : Math.floor((P.x - 6) / AX)), m = ns ? (d > 0 ? Math.ceil((P.z + 6) / AZ) : Math.floor((P.z - 6) / AZ)) : Math.round(P.z / AZ), n = nodes.get(k + ',' + m); if (!n || n.out.length < 3 || Math.abs(ns ? P.x - n.x : P.z - n.z) > 9) return;
  const s = sigState(n, ns), col = ['#ff3b30', '#ffc21f', '#3fe07a'][s], cx = (ns ? n.x - d * 4 : n.x - d * 12.5) * S, cy = (ns ? n.z - d * 12.5 : n.z + d * 4) * S, w = 60; g.globalAlpha = s === 2 ? .75 : .7 + .3 * Math.sin(G.t * 8); g.fillStyle = col; if (ns) g.fillRect(cx - w / 2, cy - 7, w, 14); else g.fillRect(cx - 7, cy - w / 2, 14, w); g.globalCompositeOperation = 'lighter'; dot(['red', 'warm', 'green'][s], cx, cy, ns ? 62 : 40, ns ? 40 : 62, .55); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
function lawHud() { const w = $('wanted'); w.hidden = !LAW.level || G.mode !== 'drive'; if (w.hidden) return; const b = LAW.bust > .05, hid = !b && LAW.hide > .1; w.className = b ? 'bust' : hid ? 'hid' : ''; $('wstars').textContent = '★'.repeat(LAW.level) + '☆'.repeat(3 - LAW.level); $('wtext').textContent = b ? 'Drive! They’re arresting you' : hid ? 'Hidden! Stay out of sight' : 'Police! Get out of sight'; $('wbar').style.width = (b ? LAW.bust : LAW.hide / HIDE) * 100 + '%'; }
