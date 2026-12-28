/* Orders: every cab has a real route from where it is, to a pickup, to a drop-off. Off screen it moves by the clock; on screen it is a real car in traffic. */
const TRIP = { sedan: 40, checker: 45, van: 50, suv: 60, limo: 70, decker: 85, hyper: 100 }; // seconds for an average order
const PACE = 8.6, DWELL = 2, DW = PACE * DWELL; // metres a second including red lights, and seconds at each stop
const plain = e => !e.bridge && !e.island && e.a.k < SP && e.b.k < SP && e.len - ins(e, e.a) - ins(e, e.b) > 26, far2 = (e, n) => e.a === n ? e.b : e.a, serves = (x, z) => { const q = zoneAt(x, z); return q && served(q); };
const midServed = e => serves((e.a.x + e.b.x) / 2, (e.a.z + e.b.z) / 2), curb = e => { const i = Math.max(ins(e, e.a), ins(e, e.b)); return rnd(i + 5, Math.max(i + 6, e.len - i - 11)); };
const placeIn = () => { const z = ZONES.find(q => q.id === pick(G.zones)) || ZONES[0]; return z.short || z.name; };
function placeName(e, d, s) { const [x, z] = lanePos(e, d, s, 1), l = LANDMARKS.find(l => dist(l.stop.x, l.stop.z, x, z) < 80); return l ? l.name : streetName(x, z); }
// a cab with nothing to do starts near the middle of one of your areas
function freshSpot() { for (let i = 0; i < 20; i++) { const here = !i && G.mode === 'company' && serves(co.x, co.z), z = here ? co : ZONES.find(q => q.id === pick(G.zones)) || ZONES[0], n = near(z.x, z.z, 0, here ? 150 : i > 12 ? 400 : 1800), e = n && n.out.find(e => plain(e) && midServed(e)); if (e) return { e, n: far2(e, n), s: curb(e) }; } return null; }
function planOrder(m, last) { // last: the street the cab is on, the corner ahead of it and how far along it is
  for (let i = 0; i < 16; i++) {
    const a = last && i < 11 ? last : freshSpot(); if (!a) continue; const n0 = far2(a.e, a.n), e1 = a.n.out.filter(e => e !== a.e && plain(e) && midServed(e)); if (!e1.length) continue; const p = pick(e1), n2 = far2(p, a.n), L = Math.max(150, TRIP[m] * PACE * rnd(.75, 1.25) - 110);
    const t = near(n2.x, n2.z, L * .45, L * .85), r = t && route(n2, t); if (!r || r.length < 2 || r[1] === a.n || r.some(n => n.k >= SP)) continue; const z = t.out.filter(e => plain(e) && far2(e, t) !== r.at(-2) && midServed(e)); if (!z.length) continue; const l = pick(z);
    return { r: [n0, a.n, ...r, far2(l, t)].flatMap(n => [n.k, n.m]), q: [a.s, curb(p), curb(l)].map(v => +v.toFixed(1)) };
  } return {};
}
const GEO = new WeakMap(); function geo(o) { // the streets of an order, with distances measured along them
  if (GEO.has(o)) return GEO.get(o); let q = null; if (Array.isArray(o.r) && o.r.length >= 8 && o.q) { const E = []; let D = 0, a = corner(o.r[0], o.r[1]); for (let i = 2; a && i < o.r.length; i += 2) { const b = corner(o.r[i], o.r[i + 1]), e = b && a.out.find(e => far2(e, a) === b && e.a.k < SP && e.b.k < SP); if (!e) { a = null; break; } E.push({ e, d: e.a === a ? 1 : -1, D }); D += e.len; a = b; } if (a && E.length > 2) { const [s0, ps, ds] = o.q; q = { E, s0, ps, ds, last: E.length - 1, A: E[1].D + ps - s0, B: E.at(-1).D + ds - s0 }; q.U = q.B + 2 * DW; } } GEO.set(o, q); return q;
}
function newOrder(m, start, id, prev) { const g0 = prev && geo(prev), l = g0 && g0.E[g0.last], o = { id, m, s: start, look: Math.floor(Math.random() * 26), ...planOrder(m, l && { e: l.e, n: l.d > 0 ? l.e.b : l.e.a, s: g0.ds }) }, q = geo(o); if (!q) { o.d = TRIP[m]; o.from = placeIn(); o.to = 'across town'; return o; } o.d = +(q.U / PACE).toFixed(1); const a = q.E[1], b = q.E[q.last]; o.from = placeName(a.e, a.d, q.ps); o.to = placeName(b.e, b.d, q.ds); if (o.to === o.from) o.to = `${q.last - 1} blocks away`; return o; }
const orderPay = o => Math.max(1, Math.round(each(o.m) * o.d)), orderEnd = o => o.s + o.d * 1000, orderNow = o => clamp((Date.now() - o.s) / o.d / 1000, 0, 1), carOf = o => cars.find(c => c.o === o && c.x < 1e5);
function orderAt(o) { const q = geo(o); if (!q) return null; const u = orderNow(o) * q.U, st = u < q.A ? 0 : u < q.A + DW ? 1 : u < q.B + DW ? 2 : 3, D = q.s0 + (st === 0 ? u : st === 1 ? q.A : st === 2 ? u - DW : q.B); let i = 0; while (i < q.last && q.E[i + 1].D <= D) i++; const v = q.E[i], s = D - v.D, [x, z] = lanePos(v.e, v.d, s, 1); return { i, s, st, x, z, left: st === 1 ? (q.A + DW - u) / PACE : (q.U - u) / PACE }; }
function syncOrders(now) {
  G.orders = G.orders.filter(o => o && EARN[o.m] && Number.isFinite(o.s) && o.d > 0); const ids = new Set(); for (const o of G.orders) { if (!o.id || ids.has(o.id)) o.id = 0; ids.add(o.id); } const free = () => { let i = 1; while (ids.has(i)) i++; ids.add(i); return i; };
  G.orders.forEach((o, i) => { if (!o.id) o.id = free(); if (!geo(o)) { if (o.tried) return; G.orders[i] = { ...newOrder(o.m, o.s, o.id), tried: 1 }; } });
  for (const t of TAXIS) { const want = G.fleet[t.id] || 0; let have = G.orders.filter(o => o.m === t.id).length; for (; have < want; have++) G.orders.push(newOrder(t.id, now, free())); for (; have > want; have--) G.orders.splice(G.orders.findLastIndex(o => o.m === t.id), 1); }
}
function earn() { // uses real time, so it works in the menu, while driving and after the phone was locked
  const now = Date.now(), d = (now - co.last) / 1000; if (d < .1 && d >= 0) return; if (d < 0) for (const o of [...G.orders, ...SB().trains]) o.s += d * 1000; if (d > 45) away(d, now); co.last = now; syncOrders(now);
  runTrains(now); G.orders.forEach((o, i) => { if (now < orderEnd(o)) return; const v = orderPay(o), c = carOf(o), move = !c && co.f !== o.id && Math.random() < .3; G.cash += v; G.earned += v; G.done = (G.done || 0) + 1; const n = G.orders[i] = newOrder(o.m, now, o.id, move ? null : o); paid(o, v, c); if (c) { if (c.fin && geo(n)?.E[0].e === c.e) Object.assign(c, { o: n, i: 0, pk: 0, at: 0, fin: 0, hold: 0, plan: null }); else c.x = 1e6; } });
}
function paid(o, v, c) { // show the money above the cab, or under the cash box
  if (G.mode === 'title' || sub || !$('away').hidden) return; if (c && G.mode === 'company' && inView(c.x * S, c.z * S, -20)) { pops.push({ x: c.x * S, y: c.z * S - 40, t: 0, text: '+' + money(v), big: 1 }); for (let i = 0; i < 14; i++) parts.push({ x: c.x * S, y: c.z * S - 20, vx: rnd(-120, 120), vy: rnd(-230, -70), g: 420, life: .9, r: rnd(3, 6), col: pick(['#ffd23e', '#7fe08a', '#fff']), conf: 1 }); }
  const e = el('div', 'paid', `+${money(v)}  ${o.to}`); $('paid').prepend(e); while ($('paid').children.length > 3) $('paid').lastChild.remove(); setTimeout(() => e.remove(), 2600); sfx('coin');
}
function away(d, now) {
  const T = co.last + Math.min(d, AWAY[G.co.away] * 3600) * 1000; let v = 0, n = 0; syncOrders(co.last); G.orders.forEach((o, i) => { let e = orderEnd(o); if (e <= T) { const D = TRIP[o.m] * 1000, more = Math.floor((T - e) / D), one = Math.round(each(o.m) * TRIP[o.m]); v += Math.round(each(o.m) * o.d) + more * one; n += 1 + more; o = G.orders[i] = newOrder(o.m, e + more * D, o.id); } o.s = Math.min(now, o.s + now - T); });
  const [tv, tn] = trainsAway(T, now), did = [n && `your cabs finished ${n.toLocaleString('en-US')} ${n > 1 ? 'orders' : 'order'}`, tn && `your trains finished ${tn.toLocaleString('en-US')} ${tn > 1 ? 'runs' : 'run'}`].filter(Boolean).join(' and '); v += tv; if (!n && !tn) return; G.cash += v; G.earned += v; G.done = (G.done || 0) + n; if (d < 120) return; const t = (T - co.last) / 1000, h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60); $('awayAmt').textContent = '+' + money(v); $('awayText').textContent = `${did[0].toUpperCase()}${did.slice(1)} in ${h ? h + ' h ' : ''}${m} min while you were away.${d > AWAY[G.co.away] * 3600 ? ` They stop after ${AWAY[G.co.away]} hours.` : ''}`; $('away').hidden = false; save();
}

/* ---------- your cabs as cars in traffic ---------- */
function addCabs() { // put a cab on the street when its route comes near the view
  if (G.mode === 'title' || G.far) return; for (const o of G.orders) { if (carOf(o)) continue; const p = orderAt(o); if (!p || dist(p.x, p.z, P.x, P.z) > 195 || G.mode !== 'company' && dist(p.x, p.z, P.x, P.z) < 14) continue; const q = geo(o), v = q.E[p.i], stop = p.st & 1, A = ins(v.e, v.e.a), B = ins(v.e, v.e.b), s = stop ? p.s : clamp(p.s, (v.d > 0 ? A : B) + .5, v.e.len - (v.d > 0 ? B : A) - .5); cars = cars.filter(c => c.o || dist(c.x, c.z, p.x, p.z) > 9);
    const c = makeCar(v.e, v.d, s, 1); Object.assign(c, { m: o.m, col: color(), cab: true, own: 1, lane: 1, top: 17, o, i: p.i, pk: p.st > 1 ? 1 : 0, at: stop, hold: stop ? p.left : 0, fin: 0, seen: Date.now(), v: stop ? 0 : 9 }); [c.x, c.z] = lanePos(v.e, v.d, s, 1); c.a = Math.atan2(v.e.dx * v.d, v.e.dz * v.d); cars.push(c); }
}
// follow the route; returns the highest speed allowed, or -1 to take the car off the street
function driveOrder(c, dt) {
  const o = c.o, q = geo(o), now = Date.now(); if (!q || !G.orders.includes(o) || now - c.seen > 1500 || !q.E[c.i]) return -1; c.seen = now; let lim = 99; const last = c.i === q.last, st = !c.pk && c.i === 1 ? q.ps : c.pk && last ? q.ds : null;
  if (!c.turn) { const n = q.E[c.i + 1], dx = c.e.dx * c.dir, dz = c.e.dz * c.dir; let lane = 1; if (st == null && n && dx * n.e.dz * n.d - dz * n.e.dx * n.d < -.5) lane = 0;
    if (lane !== c.lane && !c.plan?.go && !c.at && c.s > 11 && c.e.len - c.s > ins(c.e, c.dir > 0 ? c.e.b : c.e.a) + 14 && !cars.some(k => k !== c && k.e === c.e && k.dir === c.dir && k.lane === lane && Math.abs(k.s - c.s) < 9)) { const a = lanePos(c.e, c.dir, c.s, c.lane), b = lanePos(c.e, c.dir, c.s, lane); c.ox += a[0] - b[0]; c.oz += a[1] - b[1]; c.lane = lane; c.plan = null; }
    if (st != null) { const gap = st - c.s, wx = c.x - dz * 4.8, wz = c.z + dx * 4.8; if (gap > .5 && !c.at) lim = Math.max(1.4, gap * 1.1); else { lim = 0; if (!c.at) { c.at = 1; c.hold = DWELL; if (inView(c.x * S, c.z * S, 60)) { sfx('door'); peds.push(c.pk ? { x: c.x, z: c.z, look: o.look, go: [wx - dz * 3, wz + dx * 3], wait: .3, life: 3 } : { x: wx, z: wz, look: o.look, go: [c.x, c.z], wait: .3, life: 1.4 }); } } else if ((c.hold -= dt) <= 0) { if (c.pk) c.fin = 1; else { c.pk = 1; c.at = 0; } } } } }
  const D = q.E[c.i].D + (c.turn ? lerp(c.e.len - ins(c.e, c.dir > 0 ? c.e.b : c.e.a), c.e.len + c.turn.to, c.turn.t) : c.s) - q.s0, part = c.at ? DW * clamp(1 - c.hold / DWELL, 0, 1) : 0, u = Math.max(0, D) + (c.pk ? DW : 0) + part; o.s = c.fin ? now - o.d * 1000 - 5 : now - Math.min(.995, u / q.U) * o.d * 1000; return lim;
}

/* ---------- watching one cab ---------- */
const watched = () => co.f ? G.orders.find(o => o.id === co.f) : null;
function watchCab(id) { const o = G.orders.find(o => o.id === id); if (!o || G.mode !== 'company') return; const c = carOf(o), p = c || orderAt(o); if (!p) { toast('This cab is between orders.'); return; } if (!$('panel').hidden) close(); co.f = id; $('toast').classList.remove('on'); if (G.far || co.k < FARK * 1.12 || dist(p.x, p.z, co.x, co.z) > 100) fillCity(p.x, p.z); sfx('tap'); farSig = ''; hudTick(); }
function nextCab(d) { const l = [...G.orders].filter(geo).sort((a, b) => a.id - b.id), i = l.findIndex(o => o.id === co.f); if (l.length) watchCab(l[(i + d + l.length) % l.length].id); }
function stopWatching() { if (co.f) { co.f = 0; hudTick(); } }
function followCab() { const o = watched(); if (!o) { co.f = 0; return; } const p = carOf(o) || orderAt(o); if (p) { co.x = p.x; co.z = p.z; } }
function orderLine(o, c) { // the streets still to drive, and the next stop
  const q = geo(o), p = c ? { i: c.i, s: c.s, st: c.pk ? 2 : 0 } : orderAt(o); if (!q || !p) return null; const st = p.st < 2 ? 0 : 1, end = st ? q.last : 1, l = [c ? [c.x, c.z] : [p.x, p.z]]; for (let i = p.i; i <= end; i++) { const v = q.E[i], s = i === p.i ? p.s : 0, e = i === end ? (st ? q.ds : q.ps) : v.e.len - ins(v.e, v.d > 0 ? v.e.b : v.e.a); if (e > s + 1 && !(i === p.i && c?.turn)) { if (i > p.i) l.push(lanePos(v.e, v.d, Math.min(ins(v.e, v.d > 0 ? v.e.a : v.e.b), e), 1)); l.push(lanePos(v.e, v.d, e, 1)); } } const v = q.E[end], s = st ? q.ds : q.ps, [x, z] = lanePos(v.e, v.d, s, 1), dx = v.e.dx * v.d, dz = v.e.dz * v.d; return { l, x, z, wx: x - dz * 4.8, wz: z + dx * 4.8, st };
}
function drawWatch() { const o = watched(), q = o && orderLine(o, carOf(o)); if (!q) return; g.lineJoin = g.lineCap = 'round'; for (const [w, c] of [[16, 'rgba(36,26,48,.55)'], [9, q.st ? '#ff7ab8' : '#ffd23e']]) { g.beginPath(); q.l.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](x * S, z * S)); g.lineWidth = w; g.strokeStyle = c; g.stroke(); } oval(q.x * S, q.z * S, 24, 17, 'rgba(255,255,255,.35)', 0, 4); }
function watchSign() { const o = watched(), c = o && carOf(o), q = o && !(c && c.at) && orderLine(o, c); if (q) bubble(q.wx * S, q.wz * S - 58 + Math.sin(G.t * 4) * 4, q.st ? 'Drop off' : 'Pick up', q.st ? '#ff9ac8' : '#ffd23e'); }
function pickups(add) { for (const c of cars) if (c.o && !c.pk && !c.at && c.i < 2) { const q = geo(c.o), v = q?.E[1]; if (!v) continue; const [x, z] = lanePos(v.e, v.d, q.ps, 1), X = x - v.e.dz * v.d * 4.8, Z = z + v.e.dx * v.d * 4.8; if (inView(X * S, Z * S, 40)) add({ y: Z * S, x: X * S, wait: c.o.look, mv: 0, i: 0 }); } }
const cabSpots = () => G.orders.map(o => { const p = carOf(o) || orderAt(o); return p && { o, x: p.x, z: p.z }; }).filter(Boolean);
function tapCab(x, z, r) { const b = cabSpots().map(p => [dist(p.x, p.z, x, z), p.o.id]).sort((a, b) => a[0] - b[0])[0]; if (!b || b[0] > r) return false; watchCab(b[1]); return true; }

/* ---------- order cards ---------- */
function showOrders() {
  const w = watched(); $('watch').hidden = !w; $('orders').hidden = !!w; if (w) { const p = orderAt(w), t = typeOf(w.m); $('wName').textContent = `${t.name} ${w.id}  ·  ${money(orderPay(w))}`; $('wText').textContent = !p ? '' : [`Going to pick up at ${w.from}`, `Picking up at ${w.from}`, `Driving to ${w.to}`, `Dropping off at ${w.to}`][p.st]; $('wDone').style.width = orderNow(w) * 100 + '%'; return; }
  const B = $('orders'), l = [...G.orders].sort((a, b) => orderEnd(a) - orderEnd(b)).slice(0, HH < 480 ? 1 : 3); while (B.children.length < l.length) { const r = el('button', 'ord'); r.append(el('b'), el('span'), el('i')); r.lastChild.append(el('u')); r.onclick = () => watchCab(r.cab); B.append(r); } while (B.children.length > l.length) B.lastChild.remove();
  l.sort((a, b) => a.id - b.id).forEach((o, i) => { const r = B.children[i], [a, b, c] = r.children; r.cab = o.id; r.setAttribute('aria-label', `Watch the cab going to ${o.to}`); a.textContent = money(orderPay(o)); b.textContent = `${o.from} → ${o.to}`; c.firstChild.style.width = orderNow(o) * 100 + '%'; });
}
