/* ---------- saved progress ---------- */
const SAVE = 'bigapple1';
let S = null, mode = 'title', muted = false, now = 0;           // mode: title, play, talk, panel
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
const fresh = cls => ({ cls, lvl: 1, xp: 0, gold: 30, hp: 999, mp: 999, x: 50.5 * TS, y: 53 * TS, str: 0, vit: 0, spi: 0, pts: 0, gear: { weapon: item('weapon', 1, 0, cls), armor: null, charm: null }, bag: [], pots: 3, herbs: 0, ore: 0, fish: [0, 0, 0], shards: {}, main: 0, quests: {}, pets: [], pet: null, found: ['town'], chests: [], time: 90, last: 'town', kills: 0 });
function save() { if (S && mode !== 'title') store.set(SAVE, JSON.stringify(S)); }

/* ---------- items ---------- */
const RAR = [['Common', '#8fa3bf'], ['Fresh', '#5fd07a'], ['Rare', '#5fa8ff'], ['Legendary', '#ffb13b']];
const NAMES = { knight: ['Stickball Bat', 'Slugger Bat', 'Skyscraper Bat'], ranger: ['Handball', 'Fastball', 'Meteor Ball'], mage: ['Stage Cane', 'Spotlight Staff', 'Broadway Scepter'], armor: ['Hoodie', 'Puffer Jacket', 'Firefighter Coat'], charm: ['MetroCard', 'Subway Token', 'Taxi Medallion'] };
const PRE = [['Corner Store', 'Thrifted', 'Borrowed'], ['Brooklyn', 'Queens', 'Uptown'], ['Fifth Avenue', 'Midnight', 'Neon'], ['Legendary', 'Statue-Green', 'Golden Apple']];
function item(slot, lvl, rar, cls) { const list = NAMES[slot === 'weapon' ? cls || S.cls : slot]; return { slot, lvl, rar, plus: 0, name: pick(PRE[rar]) + ' ' + list[Math.min(2, Math.floor(lvl / 6))], pow: Math.round((slot === 'weapon' ? 4 + lvl * 2.2 : slot === 'armor' ? 3 + lvl * 1.7 : 3 + lvl * .7) * [1, 1.2, 1.45, 1.8][rar]) }; }
const power = i => i ? Math.round(i.pow * (1 + i.plus * .12)) : 0, price = i => Math.round((8 + i.lvl * 5) * [1, 1.8, 3.2, 6][i.rar]);
const effect = i => i.slot === 'weapon' ? '+' + power(i) + ' attack' : i.slot === 'armor' ? '+' + power(i) + ' defense' : '+' + power(i) + '% critical chance, +' + power(i) * 2 + ' magic';
const rollRar = (luck = 0) => { const r = Math.random() - luck; return r < .03 ? 3 : r < .15 ? 2 : r < .45 ? 1 : 0; };
const maxHp = () => 60 + S.lvl * 12 + S.vit * 14, maxMp = () => 40 + S.lvl * 3 + S.spi * 8 + power(S.gear.charm) * 2, attack = () => 6 + S.lvl * 1.5 + S.str * 2.4 + power(S.gear.weapon), defense = () => S.vit + power(S.gear.armor), crit = () => .06 + S.spi * .008 + power(S.gear.charm) / 100, need = () => Math.round(20 + 14 * Math.pow(S.lvl, 1.5));
function gain(i) { if (S.bag.length >= 24) { S.gold += price(i); say('Bag full. Sold for $' + price(i)); return; } S.bag.push(i); say('Found ' + i.name, RAR[i.rar][1]); }

/* ---------- monsters ---------- */
const MOB = {
  slime: { n: 'Sewer Slime', r: 13, v: 42, hp: .8, atk: .8, h: 30 }, rat: { n: 'Subway Rat', r: 15, v: 82, hp: 1, atk: 1, h: 34 }, pigeon: { n: 'Mad Pigeon', r: 14, v: 36, hp: 1.1, atk: .9, h: 40, shoot: '#e8ecf5' },
  crab: { n: 'Coney Crab', r: 15, v: 60, hp: 1.1, atk: 1, h: 30 }, hotdog: { n: 'Rogue Hot Dog', r: 14, v: 40, hp: 1.1, atk: .9, h: 44, shoot: '#ffd23e' },
  imp: { n: 'Icicle Imp', r: 13, v: 64, hp: .85, atk: .9, h: 46, shoot: '#a8ecff' }, yeti: { n: 'Yeti', r: 22, v: 48, hp: 1.9, atk: 1.35, h: 60 },
  ghost: { n: 'Harbor Ghost', r: 15, v: 58, hp: 1, atk: 1, h: 52, shoot: '#ff7aa8' }, guard: { n: 'Stone Guard', r: 14, v: 70, hp: 1.4, atk: 1.2, h: 52 },
  ratking: { n: 'The Rat King', boss: 'forest', lvl: 5, r: 38, v: 42, hp: 34, atk: 1.2, h: 105, col: '#ffcf5e' }, queen: { n: 'Claudia, Crab Queen', boss: 'sand', lvl: 9, r: 40, v: 46, hp: 44, atk: 1.2, h: 95, col: '#ffcf7d' },
  drake: { n: 'The Rink Dragon', boss: 'snow', lvl: 13, r: 40, v: 44, hp: 48, atk: 1.2, h: 120, col: '#a8ecff' }, king: { n: 'The Blackout King', boss: 'hollow', lvl: 16, r: 36, v: 52, hp: 62, atk: 1.25, h: 165, col: '#ff7aa8' }
};
const LAIR = { forest: 'ratking', sand: 'queen', snow: 'drake', hollow: 'king' };
const camps = [];
for (let i = 0; i < 700 && camps.length < 190; i++) {
  const x = 6 + hash(i, 1, 200) * 88, y = 6 + hash(i, 2, 200) * 88, px = x * TS, py = y * TS, d = Math.hypot(x - 50, y - 50), b = biome(px, py), h = hash(i, 3, 200);
  if (d < 11 || solid(px, py, 16) || Object.values(ARENA).some(p => near(x, y, p, 8)) || Object.values(SHRINES).some(s => near(x, y, [s[1], s[2]], 5)) || near(x, y, [47, 75], 5) || camps.some(c => Math.hypot(c.x - px, c.y - py) < 90)) continue;
  const far = clamp((d - 13) / 32, 0, 1), kind = b === CITY ? h < .45 ? 'slime' : h < .8 ? 'rat' : 'pigeon' : b === PARK ? h < .25 ? 'slime' : h < .6 ? 'rat' : 'pigeon' : b === SAND ? h < .55 ? 'crab' : 'hotdog' : b === SNOW ? h < .6 ? 'imp' : 'yeti' : h < .5 ? 'ghost' : 'guard';
  camps.push({ x: px, y: py, kind, lvl: Math.round({ [CITY]: 1 + far * 2, [PARK]: 1 + far * 4, [SAND]: 5 + far * 4, [SNOW]: 9 + far * 4, [ISLE]: 14 + h * 2 }[b]), wait: 0, mob: null });
}
const cabs = [38, 60, 71].flatMap(r => [0, 1, 2, 3].map(i => ({ dir: i % 2 ? 1 : -1, x: (35 + i * 7.5) * TS, y: (r + (i % 2 ? 2.55 : 1.15)) * TS, v: 0 })));
for (const [x, y, kind] of [[56, 78, 'ghost'], [57.5, 85, 'guard'], [55, 88, 'ghost'], [60, 95, 'guard'], [67, 92, 'ghost'], [70, 87, 'guard']]) if (!solid(x * TS, y * TS, 10)) camps.push({ x: x * TS, y: y * TS, kind, lvl: 15, wait: 0, mob: null });
let P, pet, mobs = [], shots = [], zones = [], drops = [], fx = [], texts = [], shake = 0, hitstop = 0, target = null;
function spawn(kind, x, y, lvl, camp) {
  const k = MOB[kind], hp = Math.round((22 + 14 * lvl) * k.hp), m = { kind, k, x, y, hx: x, hy: y, lvl, hp, max: hp, atk: (6 + 2.6 * lvl) * k.atk, st: 'idle', t: rnd(0, 2), flip: 1, hit: 0, ice: 0, kx: 0, ky: 0, a: 0, age: rnd(0, 9), swing: 0, camp, n: 0 };
  mobs.push(m); if (camp) camp.mob = m; return m;
}
function resetWorld() { mobs = []; shots = []; zones = []; drops = []; fx = []; texts = []; for (const c of camps) { c.mob = null; c.wait = 0; } P = { x: S.x, y: S.y, dir: 0, flip: 1, a: Math.PI / 2, step: 0, swing: 0, cd: 0, combo: 0, roll: 0, rcd: 0, rx: 0, ry: 0, inv: 1, scd: [0, 0, 0], pcd: 0, dead: 0, hit: 0 }; pet = { x: S.x - 20, y: S.y, flip: 1, cd: 2, moving: false }; S.hp = Math.min(S.hp, maxHp()); S.mp = Math.min(S.mp, maxMp()); }

/* ---------- effects ---------- */
const text = (x, y, s, col = '#fff', big = 0) => texts.push({ x: x + rnd(-6, 6), y, s, col, t: .9, big });
function burst(x, y, col, n, sp = 100, up = 30) { if (fx.length < 260) for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(.3, 1) * sp; fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7 - up, t: rnd(.3, .7), r: rnd(1.5, 4), col, g: 120 }); } }
const ring = (x, y, r, rgb, t = .45) => fx.push({ x, y, ring: r, rgb, t, d: t });

/* ---------- fighting ---------- */
function hurt(m, d, a = 0, push = 0) {
  if (m.dead) return; const c = Math.random() < crit(); d = Math.max(1, Math.round(d * rnd(.9, 1.1) * (c ? 1.8 : 1))); m.hp -= d; m.hit = .12; text(m.x, m.y - m.k.h, d, c ? '#ffd23e' : '#fff', c);
  if (!m.k.boss) { m.kx += Math.cos(a) * push; m.ky += Math.sin(a) * push; if (m.st === 'idle') m.st = 'chase'; if (push > 150 && m.st === 'wind' && m.kind !== 'yeti') { m.st = 'chase'; m.t = .5; } }
  burst(m.x, m.y - m.k.h * .4, m.k.shoot || m.k.col || '#ffe9b0', 4, 90); sfx('hit'); if (c) { shake = Math.max(shake, .12); hitstop = .04; }
  if (m.hp <= 0) kill(m);
}
function kill(m) {
  m.dead = true; S.kills++; burst(m.x, m.y - 14, '#fff', 8, 120); burst(m.x, m.y - 14, m.k.shoot || m.k.col || '#b8f08a', 10, 150); sfx('die'); if (m.camp) { m.camp.mob = null; m.camp.wait = 50; }
  const night = dark() > .35, xp = Math.round((6 + 4 * m.lvl) * (m.k.boss ? 9 : 1) * (night ? 1.25 : 1)); giveXp(xp, m.x, m.y - m.k.h - 12);
  const drop = (kind, o = {}) => drops.push({ kind, x: m.x, y: m.y, vx: rnd(-70, 70), vy: rnd(-70, 70), t: 0, ...o });
  for (let i = 0; i < (m.k.boss ? 12 : 1 + Math.floor(Math.random() * 3)); i++) drop('coin', { n: 1 + Math.floor(m.lvl * rnd(.4, 1)) }); if (Math.random() < .14) drop('heart');
  if (Math.random() < .13 || m.k.boss) drop('item', { it: item(pick(['weapon', 'weapon', 'armor', 'armor', 'charm']), m.lvl + (m.k.boss ? 1 : 0), m.k.boss ? Math.random() < .35 ? 3 : 2 : rollRar()) });
  questEvent('kill', m.kind);
  if (m.k.boss) { zones = []; shots = shots.filter(s => s.mine); shake = .8; ring(m.x, m.y, 220, '255,220,150', .9); sfx('win'); for (const o of mobs) if (o.minion && !o.dead) o.dead = true; if (m.k.boss === 'hollow') { S.main = 3; say('The Blackout King is beaten! Light the torch at the Statue of Liberty'); } else { S.shards[m.k.boss] = 1; say('You won back a Torch Spark! ' + Object.keys(S.shards).length + ' of 3'); } save(); }
}
function giveXp(n, x = P.x, y = P.y - 50) {
  S.xp += n; text(x, y, '+' + n + ' XP', '#ffd66e'); let up = 0;
  while (S.xp >= need()) { S.xp -= need(); S.lvl++; S.pts += 2; up = 1; }
  if (up) { S.hp = maxHp(); S.mp = maxMp(); ring(P.x, P.y, 90, '255,210,90', .8); burst(P.x, P.y - 20, '#ffd66e', 26, 170, 60); sfx('level'); say('Level ' + S.lvl + '!' + (S.lvl === 3 ? ' You learned Italian Ice' : S.lvl === 6 ? ' You learned Third Rail' : ' 2 points to spend in Menu, Hero')); save(); }
}
function hurtMe(d) {
  if (P.inv > 0 || P.dead) return; d = Math.max(1, Math.round(d * 40 / (40 + defense()) * rnd(.9, 1.1))); S.hp -= d; P.inv = .55; P.hit = .2; shake = .22; text(P.x, P.y - 50, '-' + d, '#ff7a6a', 1); burst(P.x, P.y - 18, '#ff7a6a', 8); sfx('ouch');
  if (S.hp <= 0) { S.hp = 0; P.dead = 2; const g0 = Math.floor(S.gold * .1); S.gold -= g0; say('You fell. Lost $' + g0); sfx('fail'); }
}
function revive() { const s = SHRINES[S.last]; S.x = s[1] * TS + 16; S.y = s[2] * TS + 50; S.hp = 999; S.mp = 999; resetWorld(); save(); }
const RANGE = { knight: 74, ranger: 250, mage: 220 };
function closest(r, from = P, skip) { let b = null, bd = r; for (const m of mobs) { if (m.dead || skip && skip.has(m)) continue; const d = Math.hypot(m.x - from.x, m.y - from.y) - m.k.r * .6; if (d < bd) { bd = d; b = m; } } return b; }
const shoot = (x, y, a, v, o) => shots.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 1.1, r: 6, seen: new Set, ...o });
function face(a) { P.a = a; const c = Math.cos(a), s = Math.sin(a); if (Math.abs(c) > .6) { P.dir = 2; P.flip = c < 0 ? -1 : 1; } else P.dir = s > 0 ? 0 : 1; }
function strike() {
  if (P.cd > 0 || P.roll > 0 || P.dead) return; const m = closest(RANGE[S.cls]); if (m) face(Math.atan2(m.y - P.y, m.x - P.x)); P.swing = 1; P.combo = P.idle < .7 ? (P.combo + 1) % 3 : 0; P.idle = 0; const fin = P.combo === 2, a = P.a;
  if (S.cls === 'knight') {
    P.cd = fin ? .46 : .33; const R = fin ? 66 : 54; fx.push({ slash: R, x: P.x, y: P.y - 14, a, t: .17, d: .17, rev: P.combo === 1, fin }); sfx('swing'); P.lx = Math.cos(a) * 130; P.ly = Math.sin(a) * 130;
    for (const o of mobs) if (!o.dead) { const d = Math.hypot(o.x - P.x, o.y - P.y), da = Math.abs(Math.atan2(Math.sin(Math.atan2(o.y - P.y, o.x - P.x) - a), Math.cos(Math.atan2(o.y - P.y, o.x - P.x) - a))); if (d < R + o.k.r && (da < 1.25 || d < o.k.r + 12)) hurt(o, attack() * (fin ? 1.5 : 1), a, fin ? 260 : 130); }
    around(P.x, P.y, R + 30, e => { if (e.kind === 'ore' && !e.gone && Math.hypot(e.x - P.x, e.y - P.y) < R + 20) mine(e); });
  } else if (S.cls === 'ranger') { P.cd = .36; for (const d of fin ? [-.16, 0, .16] : [0]) shoot(P.x + Math.cos(a) * 12, P.y - 16, a + d, 420, { mine: 1, kind: 'ball', dmg: attack() * .78, t: .65 }); sfx('bow'); }
  else { P.cd = .44; shoot(P.x + Math.cos(a) * 12, P.y - 18, a, 300, { mine: 1, kind: 'orb', dmg: attack() * .85, t: .8, boom: fin ? 52 : 30, r: fin ? 10 : 7 }); sfx('orb'); }
}
function mine(e) { e.hp--; burst(e.x, e.y - 12, '#ffcf7d', 7); sfx('clink'); if (e.hp <= 0) { const n = 1 + (Math.random() < .5); S.ore += n; e.gone = 1; e.back = now + 120; text(e.x, e.y - 30, '+' + n + ' scrap', '#ffcf7d'); questEvent('ore', '', n); } }
function dodge() { if (P.rcd > 0 || P.dead) return; const [x, y] = input(), l = Math.hypot(x, y); P.rx = l ? x / l : Math.cos(P.a); P.ry = l ? y / l : Math.sin(P.a); P.roll = .24; P.rcd = .75; P.inv = Math.max(P.inv, .32); sfx('dodge'); burst(P.x, P.y, '#e8dcc0', 6, 60, 10); }
const SKILL = [{ n: 'Hot Sauce Blast', i: 'fire', lvl: 1, mp: 12, cd: 3, x: 'A fireball that explodes' }, { n: 'Italian Ice', i: 'frost', lvl: 3, mp: 18, cd: 8, x: 'Freezes everything around you' }, { n: 'Third Rail', i: 'storm', lvl: 6, mp: 24, cd: 9, x: 'Lightning that jumps between five foes' }];
function cast(i) {
  const k = SKILL[i]; if (P.scd[i] > 0 || P.dead) return; if (S.lvl < k.lvl) return say(k.n + ' unlocks at level ' + k.lvl); if (S.mp < k.mp) return say('Not enough magic');
  const m = closest(270); if (m) face(Math.atan2(m.y - P.y, m.x - P.x)); if (i === 2 && !m) return say('No foes nearby'); S.mp -= k.mp; P.scd[i] = k.cd; P.swing = 1; const pw = attack() + S.spi * 2;
  if (i === 0) { shoot(P.x, P.y - 16, P.a, 270, { mine: 1, kind: 'fire', dmg: pw * 2.1, boom: 66, r: 11, t: 1 }); sfx('fire'); }
  if (i === 1) { ring(P.x, P.y, 125, '170,235,255', .6); burst(P.x, P.y, '#d8f6ff', 36, 260, 10); sfx('ice'); for (const o of mobs) if (Math.hypot(o.x - P.x, o.y - P.y) < 125 + o.k.r) { o.ice = o.k.boss ? .8 : 2.6; hurt(o, pw * 1.3); } }
  if (i === 2) { const seen = new Set; let f = { x: P.x, y: P.y - 20, k: { h: 20 } }, n = m, q = 0; while (n && q++ < 5) { seen.add(n); fx.push({ bolt: [f.x, f.y - f.k.h * .3, n.x, n.y - n.k.h * .4], t: .3, d: .3 }); hurt(n, pw * 1.9); f = n; n = closest(170, n, seen); } shake = .2; sfx('zap'); }
}
function drink() { if (P.pcd > 0 || P.dead) return; if (!S.pots) return say('No pizza left. Buy a slice from Juno'); if (S.hp >= maxHp()) return say('Health is already full'); S.pots--; P.pcd = 4; const h = Math.round(maxHp() * .5); S.hp = Math.min(maxHp(), S.hp + h); S.mp = Math.min(maxMp(), S.mp + 20); text(P.x, P.y - 50, '+' + h, '#7dff9a', 1); burst(P.x, P.y - 16, '#7dff9a', 14, 80, 60); sfx('heal'); }

/* ---------- movement ---------- */
const keys = {}, stick = { on: false, id: 0, x: 0, y: 0, dx: 0, dy: 0 }; let holding = false;
function input() { let x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); if (stick.on) { x = stick.dx / 46; y = stick.dy / 46; } const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : l < .15 ? [0, 0] : [x, y]; }
const HOLLOW = [62.5 * TS, 87.5 * TS, 12.4 * TS], sealed = (x, y) => S.main < 2 && Math.hypot(x - HOLLOW[0], y - HOLLOW[1]) < HOLLOW[2];
function move(e, dx, dy, r = 7) { const bad = (x, y) => solid(x, y, r) || sealed(x, y); let ok = false; if (dx && !bad(e.x + dx, e.y)) { e.x += dx; ok = true; } if (dy && !bad(e.x, e.y + dy)) { e.y += dy; ok = true; } if (!ok && bad(e.x, e.y)) { e.x += dx; e.y += dy; } return ok; }

function update(dt) {
  now += dt; S.time = (S.time + dt) % 360; shake = Math.max(0, shake - dt);
  if (P.dead) { P.dead -= dt; if (P.dead <= 0) { P.dead = 0; revive(); } return; }
  for (const k of ['cd', 'rcd', 'inv', 'pcd', 'hit']) P[k] = Math.max(0, P[k] - dt); P.scd = P.scd.map(v => Math.max(0, v - dt)); P.swing = Math.max(0, P.swing - dt * 5); P.idle = (P.idle || 0) + dt;
  S.mp = Math.min(maxMp(), S.mp + (2.6 + S.spi * .15) * dt); if (closest(260) === null) S.hp = Math.min(maxHp(), S.hp + maxHp() * .012 * dt);
  const [ix, iy] = input();
  if (P.roll > 0) { P.roll -= dt; move(P, P.rx * 330 * dt, P.ry * 330 * dt); }
  else { const v = 126 * (P.swing > .3 ? .55 : 1); if (ix || iy) { move(P, ix * v * dt, iy * v * dt); if (P.swing < .1) face(Math.atan2(iy, ix)); P.step += dt * 11 * Math.hypot(ix, iy); } else P.step = 0; }
  if (P.lx || P.ly) { move(P, P.lx * dt, P.ly * dt); const q = Math.exp(-12 * dt); P.lx *= q; P.ly *= q; if (Math.abs(P.lx) + Math.abs(P.ly) < 4) P.lx = P.ly = 0; }
  if (S.main < 2 && Math.hypot(P.x - HOLLOW[0], P.y - HOLLOW[1]) < HOLLOW[2] + 26 && now > (P.warn || 0)) { P.warn = now + 6; say('The blackout seals Liberty Island. Bring three Torch Sparks to Captain Rosa'); }
  S.x = P.x; S.y = P.y; if (holding || keys.j || keys[' ']) strike();
  // wake up camps and bosses
  for (const c of camps) { if (c.wait > 0) c.wait -= dt; const d = Math.hypot(c.x - P.x, c.y - P.y); if (!c.mob && c.wait <= 0 && d < 560 && (d > 300 || now < 1)) spawn(c.kind, c.x, c.y, c.lvl, c); }
  for (const id in ARENA) { const [ax, ay] = ARENA[id], x = ax * TS + 16, y = ay * TS + 16, done = id === 'hollow' ? S.main !== 2 : S.shards[id]; if (!done && Math.hypot(x - P.x, y - P.y) < 330 && !mobs.some(m => m.k.boss === id)) { const b = spawn(LAIR[id], x, y - 20, MOB[LAIR[id]].lvl); b.st = 'chase'; b.t = 2; say(b.k.n + (S.lvl < b.lvl - 2 ? ' is level ' + b.lvl + '. You may want to come back stronger' : ' appears!')); sfx('boss'); } }
  for (const m of mobs) if (!m.dead) think(m, dt);
  mobs = mobs.filter(m => { if (m.dead) return false; const d = Math.hypot(m.x - P.x, m.y - P.y); if (d > (m.k.boss ? 560 : 760)) { if (m.camp) m.camp.mob = null; return false; } return true; });
  for (const s of shots) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.t -= dt; if (s.kind === 'fire' || s.kind === 'orb') fx.length < 260 && fx.push({ x: s.x, y: s.y, vx: rnd(-15, 15), vy: rnd(-15, 15), t: .3, r: s.r * .5, col: s.kind === 'fire' ? '#ffb13b' : '#a8f0ff', g: 0 });
    if (s.mine) { for (const m of mobs) if (!m.dead && !s.seen.has(m) && Math.hypot(m.x - s.x, m.y - m.k.h * .35 - s.y) < m.k.r + s.r + 4) { s.t = 0; if (!s.boom) hurt(m, s.dmg, Math.atan2(s.vy, s.vx), 110); break; } around(s.x, s.y, 30, e => { if (e.kind === 'ore' && !e.gone && s.t > 0 && Math.hypot(e.x - s.x, e.y - 14 - s.y) < 20) { s.t = 0; mine(e); } }); if (s.t <= 0 && s.boom) { ring(s.x, s.y, s.boom, s.kind === 'fire' ? '255,160,70' : '160,235,255', .35); burst(s.x, s.y, s.kind === 'fire' ? '#ff9a4a' : '#a8f0ff', s.kind === 'fire' ? 22 : 8, 170); if (s.kind === 'fire') { shake = .16; sfx('boom'); } for (const m of mobs) if (!m.dead && Math.hypot(m.x - s.x, m.y - m.k.h * .3 - s.y) < s.boom + m.k.r) hurt(m, s.dmg, Math.atan2(m.y - s.y, m.x - s.x), 180); } }
    else if (Math.hypot(P.x - s.x, P.y - 16 - s.y) < s.r + 10) { if (P.inv <= 0) s.t = 0; hurtMe(s.dmg); }
  }
  shots = shots.filter(s => s.t > 0);
  for (const z of zones) { z.t -= dt; if (z.t <= 0) { ring(z.x, z.y, z.r, z.rgb, .35); burst(z.x, z.y, `rgb(${z.rgb})`, 14, 170); shake = Math.max(shake, .15); sfx('boom'); if (Math.hypot(P.x - z.x, (P.y - z.y) * 1.3) < z.r) hurtMe(z.dmg); } } zones = zones.filter(z => z.t > 0);
  for (const d of drops) { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; const q = Math.exp(-5 * dt); d.vx *= q; d.vy *= q; const l = Math.hypot(P.x - d.x, P.y - d.y) || 1; if (d.t > .5 && l < 80) { d.x += (P.x - d.x) / l * 260 * dt; d.y += (P.y - d.y) / l * 260 * dt; } if (d.t > .4 && l < 16) { d.got = 1; if (d.kind === 'coin') { S.gold += d.n; sfx('coin'); } else if (d.kind === 'heart') { const h = Math.round(maxHp() * .15); S.hp = Math.min(maxHp(), S.hp + h); text(P.x, P.y - 50, '+' + h, '#7dff9a'); sfx('heal'); } else { gain(d.it); sfx('item'); } } } drops = drops.filter(d => !d.got && d.t < 60);
  for (const f of fx) { f.t -= dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += (f.g || 0) * dt; } } fx = fx.filter(f => f.t > 0); for (const t of texts) { t.t -= dt; t.y -= 34 * dt; } texts = texts.filter(t => t.t > 0);
  around(P.x, P.y, 500, e => { if (e.gone && e.back && now > e.back) { e.gone = 0; e.hp = 3; } });
  for (const k of cabs) { const ahead = (P.x - k.x) * k.dir, stop = ahead > -10 && ahead < 100 && Math.abs(P.y - k.y + 4) < 34; k.v += ((stop ? 0 : 92) - k.v) * Math.min(1, dt * 6); k.x += k.dir * k.v * dt; if (k.x > 65 * TS) k.x = 34.5 * TS; if (k.x < 34.5 * TS) k.x = 65 * TS; }
  if (S.pet) petThink(dt); nearby();
}
function think(m, dt) {
  m.age += dt; m.hit -= dt; m.swing = Math.max(0, m.swing - dt * 3); if (m.ice > 0) { m.ice -= dt; return; } m.t -= dt;
  const dx = P.x - m.x, dy = P.y - m.y, d = Math.hypot(dx, dy) || 1, k = m.k, go = (a, v) => { m.moving = v > 1; move(m, Math.cos(a) * v * dt, Math.sin(a) * v * dt, Math.min(k.r * .5, 10)); if (Math.abs(Math.cos(a)) > .2 && v > 1) m.flip = Math.cos(a) < 0 ? -1 : 1; };
  if (Math.abs(m.kx) + Math.abs(m.ky) > 4) { move(m, m.kx * dt, m.ky * dt, 7); const q = Math.exp(-8 * dt); m.kx *= q; m.ky *= q; }
  for (const o of mobs) if (o !== m && !o.dead) { const ax = m.x - o.x, ay = m.y - o.y, l = Math.hypot(ax, ay) || 1, r = (k.r + o.k.r) * .8; if (l < r && !k.boss) move(m, ax / l * (r - l) * .3, ay / l * (r - l) * .3, 7); }
  if (k.boss) return bossThink(m, dt, d, dx, dy, go);
  m.moving = false;
  if (m.st === 'idle') { if (d < 165) { m.st = 'chase'; m.t = .3; } else { if (m.t <= 0) { m.t = rnd(1, 3); m.a = Math.hypot(m.hx - m.x, m.hy - m.y) > 60 ? Math.atan2(m.hy - m.y, m.hx - m.x) : rnd(0, TAU); m.w = Math.random() < .6; } if (m.w) go(m.a, k.v * .35); } }
  else if (m.st === 'chase') {
    if (Math.hypot(m.hx - m.x, m.hy - m.y) > 420 || d > 380) { m.st = 'home'; m.t = 6; return; }
    const a = Math.atan2(dy, dx); if (k.shoot) { go(d < 95 ? a + Math.PI : a, d < 95 ? k.v : d > 165 ? k.v : 0); if (m.t <= 0 && d < 210) { m.st = 'wind'; m.t = .5; m.a = a; } } else { go(a, k.v); if (m.t <= 0 && d < 46 + k.r) { m.st = 'wind'; m.t = m.kind === 'yeti' ? .65 : .42; m.a = a; } } if (d) m.flip = dx < 0 ? -1 : 1;
  } else if (m.st === 'wind') { m.swing = 1; if (m.t <= 0) { if (k.shoot) { const a = Math.atan2(P.y - 16 - (m.y - k.h * .4), dx); for (const o of m.kind === 'hotdog' ? [-.3, 0, .3] : [0]) shoot(m.x, m.y - k.h * .4, a + o, 165, { col: k.shoot, dmg: m.atk, t: 1.8, r: 6 }); sfx('spit'); m.st = 'chase'; m.t = rnd(1.5, 2.3); } else { m.st = 'lunge'; m.t = .26; m.bit = 0; } } }
  else if (m.st === 'lunge') { go(m.a, 235); if (!m.bit && d < k.r + 13) { m.bit = 1; hurtMe(m.atk); } if (m.t <= 0) { m.st = 'chase'; m.t = rnd(.7, 1.3); } }
  else if (m.st === 'home') { go(Math.atan2(m.hy - m.y, m.hx - m.x), k.v * 1.4); m.hp = Math.min(m.max, m.hp + m.max * .3 * dt); if (m.t <= 0 || Math.hypot(m.hx - m.x, m.hy - m.y) < 20) { m.st = 'idle'; m.t = 1; } }
}
function bossThink(m, dt, d, dx, dy, go) {
  const a = Math.atan2(dy, dx), mad = m.hp < m.max / 2, rgb = { ratking: '255,205,95', queen: '255,190,90', drake: '150,225,255', king: '255,100,150' }[m.kind]; m.moving = false;
  if (mad && !m.mad) { m.mad = 1; ring(m.x, m.y, 170, rgb, .7); shake = .4; say(m.k.n + ' is furious!'); sfx('boss'); }
  if (m.st === 'charge') { go(m.a, 300); if (!m.bit && d < m.k.r + 14) { m.bit = 1; hurtMe(m.atk * 1.3); } if (m.t <= 0) { m.st = 'chase'; m.t = mad ? .7 : 1.2; } return; }
  if (m.st === 'wind') { m.swing = 1; if (m.t > 0) return; const act = m.act; m.st = 'chase'; m.t = mad ? 1 : 1.7;
    if (act === 0) { const n = mad ? 16 : 11, o = rnd(0, 1); for (let i = 0; i < n; i++) shoot(m.x, m.y - 26, (i + o) / n * TAU, 120, { col: m.k.col, dmg: m.atk, t: 3, r: 8 }); sfx('spit'); }
    if (act === 1) { m.st = 'charge'; m.t = .62; m.a = a; m.bit = 0; sfx('dodge'); }
    if (act === 2) { zones.push({ x: P.x, y: P.y, r: 48, t: .85, d: .85, dmg: m.atk * 1.2, rgb }); for (let i = 0; i < (mad ? 5 : 3); i++) zones.push({ x: P.x + rnd(-110, 110), y: P.y + rnd(-110, 110), r: 42, t: 1 + i * .13, d: 1 + i * .13, dmg: m.atk * 1.2, rgb }); }
    if (act === 3) { for (let i = 0; i < 2; i++) { const q = rnd(0, TAU), o = spawn({ ratking: 'rat', queen: 'crab', drake: 'imp', king: 'ghost' }[m.kind], m.x + Math.cos(q) * 60, m.y + Math.sin(q) * 60, m.lvl - 2); o.st = 'chase'; o.minion = 1; burst(o.x, o.y, m.k.col, 12); } }
    if (act === 4) for (let i = -2; i < 3; i++) shoot(m.x + m.flip * 40, m.y - 60, a + i * .17, 210, { col: m.k.col, dmg: m.atk, t: 2, r: 8 }); return; }
  if (d > m.k.r + 30) go(a, m.k.v * (mad ? 1.35 : 1)); if (Math.abs(dx) > 20) m.flip = dx < 0 ? -1 : 1; if (d < m.k.r + 9) hurtMe(m.atk * .8);
  if (m.t <= 0) { m.st = 'wind'; m.t = mad ? .45 : .65; const list = { ratking: [0, 1, 2, 3], queen: [1, 0, 3, 1], drake: [4, 2, 1, 4], king: [4, 1, 2, 0, 3] }[m.kind]; m.act = list[m.n++ % list.length]; if (m.act === 3 && mobs.filter(o => o.minion).length > 3) m.act = 0; }
}
const PETS = { fox: { n: 'Pretzel the shiba', x: 'Bites nearby foes' }, owl: { n: 'Hoot the park owl', x: 'Drops acorns on foes' }, dollop: { n: 'Dollop the sewer slime', x: 'Heals you every few seconds' } };
function petThink(dt) {
  pet.cd -= dt; const m = S.pet === 'dollop' ? null : closest(S.pet === 'owl' ? 210 : 150), bite = m && S.pet === 'fox', tx = bite ? m.x : P.x - 26 * (P.flip || 1), ty = bite ? m.y : P.y + 8, d = Math.hypot(tx - pet.x, ty - pet.y);
  if (Math.hypot(P.x - pet.x, P.y - pet.y) > 420) { pet.x = P.x; pet.y = P.y; } pet.moving = d > 9; if (pet.moving) { const v = Math.min(d * 5, 185); pet.x += (tx - pet.x) / d * v * dt; pet.y += (ty - pet.y) / d * v * dt; if (Math.abs(tx - pet.x) > 3) pet.flip = tx < pet.x ? -1 : 1; }
  if (pet.cd <= 0) { if (bite && d < m.k.r + 14) { hurt(m, attack() * .45, 0, 40); pet.cd = 1; } else if (m && S.pet === 'owl') { shoot(pet.x, pet.y - 26, Math.atan2(m.y - m.k.h * .35 - pet.y + 26, m.x - pet.x), 330, { mine: 1, kind: 'acorn', dmg: attack() * .42 }); pet.cd = 1.2; } else if (S.pet === 'dollop' && S.hp < maxHp()) { const h = Math.round(maxHp() * .05); S.hp = Math.min(maxHp(), S.hp + h); text(P.x, P.y - 50, '+' + h, '#7dff9a'); burst(pet.x, pet.y - 10, '#7dff9a', 6, 50, 40); pet.cd = 4; } }
}
const dark = () => { const t = S ? S.time : 80; return clamp((Math.cos((t - 135) / 360 * TAU) * -1 - .1) * 1.4, 0, 1); };   // 0 noon, 1 midnight

/* ---------- drawing ---------- */
const c = $('c'), main = c.getContext('2d'), lightC = document.createElement('canvas'); g = main;
let W, H, Z, D, cam = { x: 50 * TS, y: 50 * TS };
function resize() { D = Math.min(devicePixelRatio || 1, 2); c.width = innerWidth * D; c.height = innerHeight * D; Z = clamp(Math.sqrt(innerWidth * innerHeight) / 500, .85, 2.2); W = innerWidth / Z; H = innerHeight / Z; lightC.width = Math.ceil(W / 4); lightC.height = Math.ceil(H / 4); } addEventListener('resize', resize); resize();
const lit = () => S && S.main >= 4;
function beast(kind, x, y, flip, t, moving, swing, scale = 1) { g.save(); g.translate(x, y); g.scale(flip * scale, scale); BEAST[kind](t, moving, swing); g.restore(); }
function drawThing(e, t) {
  if (e.kind === 'lostdog') { if (S && !S.pets.includes('fox')) { shade(e.x, e.y, 10, 4); beast('fox', e.x, e.y, 1, t, 0, 0); } return; } if (e.gone) return;
  const v = e.kind === 'chest' ? +(S && S.chests.includes(e.id)) : e.kind === 'statue' ? +!!lit() : e.v; const a = ART[e.kind][v] || ART[e.kind][0];
  if (P && mode !== 'title' && a.h > 90 && e.kind !== 'bridge' && e.kind !== 'cables' && P.y < e.y - 4 && P.y > e.y - a.ay + 22 && Math.abs(P.x - e.x) < a.w * .38) { g.globalAlpha = .5; put(a, e.x, e.y); g.globalAlpha = 1; } else put(a, e.x, e.y);
  if (e.kind === 'steam') for (let i = 0; i < 4; i++) { const q = (t * .35 + i / 4) % 1; g.globalAlpha = (1 - q) * .4; oval(e.x + Math.sin(q * 5 + i) * 6 + q * 8, e.y - 4 - q * 50, 5 + q * 12, 4 + q * 9, '#f4f1f8'); g.globalAlpha = 1; }
  if (e.kind === 'shrine' && S && S.found.includes(e.id)) glow(e.x, e.y - 24, 46, '110,250,150', .3 + Math.sin(t * 2) * .1);
  if (e.kind === 'xmas') for (let i = 0; i < 14; i++) { const k = hash(i, 5), y = -40 - k * 145; if (Math.sin(t * 3 + i * 2) > 0) oval(e.x + (hash(i, 6) * 2 - 1) * (1 - k) * 44, e.y + y, 3.2, 3.2, ['#ff7a7a', '#fff3a0', '#8fdcff'][i % 3]); }
}
function draw(t) {
  const title = mode === 'title', fx0 = title ? 50.5 * TS + Math.sin(t * .1) * 60 : P.x, fy0 = title ? 47.5 * TS + H * .1 : P.y - 14 - (P.look > now ? 150 : 0); cam.x += (fx0 - cam.x) * (title ? 1 : .16); cam.y += (fy0 - cam.y) * (title ? 1 : .16); if (Math.hypot(fx0 - cam.x, fy0 - cam.y) > 400) { cam.x = fx0; cam.y = fy0; }
  const s = shake * 16, X = cam.x - W / 2 + rnd(-s, s), Y = cam.y - H / 2 + rnd(-s, s), inView = (e, m = 60) => e.x > X - m && e.x < X + W + m && e.y > Y - 30 && e.y < Y + H + m * 2.4;
  g = main; g.setTransform(D * Z, 0, 0, D * Z, -X * D * Z, -Y * D * Z); ground(X, Y, W, H);
  for (let y = Math.floor(Y / TS); y <= (Y + H) / TS; y++) for (let x = Math.floor(X / TS); x <= (X + W) / TS; x++) if (at(x, y) === WATER) { const h = hash(x, y, 60), q = (t * .35 + h * 5) % 1; g.globalAlpha = Math.sin(q * Math.PI) * .55; curve([x * TS + h * 20, y * TS + 8 + h * 14, x * TS + h * 20 + 7, y * TS + 5 + h * 14, x * TS + h * 20 + 14, y * TS + 8 + h * 14], '#d8f4ff', 1.6); g.globalAlpha = 1; }
  if (S && S.main < 2) { g.save(); g.beginPath(); g.arc(HOLLOW[0], HOLLOW[1], HOLLOW[2], 0, TAU); g.strokeStyle = `rgba(200,110,255,${.4 + Math.sin(t * 3) * .15})`; g.lineWidth = 9; g.stroke(); g.setLineDash([14, 20]); g.lineDashOffset = -t * 30; g.strokeStyle = '#ffd0ff'; g.lineWidth = 2.5; g.stroke(); g.restore(); }
  for (const z of zones) { const q = 1 - z.t / z.d; oval(z.x, z.y, z.r, z.r * .77, `rgba(${z.rgb},.22)`); oval(z.x, z.y, z.r * q, z.r * .77 * q, `rgba(${z.rgb},.45)`); g.beginPath(); g.ellipse(z.x, z.y, z.r, z.r * .77, 0, 0, TAU); g.strokeStyle = `rgb(${z.rgb})`; g.lineWidth = 2; g.stroke(); }
  // everything that stands up, back to front
  const list = []; around(cam.x, cam.y + 150, Math.max(W, H) / 2 + 270, e => { const a = (ART[e.kind] || [])[0], hw = a ? a.w / 2 : 40; if (e.x > X - hw && e.x < X + W + hw && e.y > Y - 24 && e.y < Y + H + (a ? a.ay : 60)) list.push([e.y, () => drawThing(e, t)]); });
  for (const k of cabs) if (inView(k)) list.push([k.y, () => { g.save(); g.translate(k.x, 0); g.scale(k.dir, 1); put(ART.taxi[k.dir > 0 ? 0 : 1], 0, k.y); g.restore(); }]);
  for (const id in NPCS) { const n = NPCS[id], e = { x: n.x * TS, y: n.y * TS }; if (inView(e)) list.push([e.y, () => { shade(e.x, e.y, 12, 4.5); g.save(); g.translate(e.x, e.y); g.scale(n.scale || 1, n.scale || 1); const near = S && P && Math.hypot(P.x - e.x, P.y - e.y) < 90; person(0, 0, n.look, near && Math.abs(P.x - e.x) > 26 ? 2 : 0, near && P.x < e.x ? -1 : 1, 0, 0, t + n.x); g.restore(); const mk = S && npcMark(id); if (mk) { const by = e.y - 62 * (n.scale || 1) - (n.look.hat ? 8 : 0) + Math.sin(t * 4) * 3; g.font = '900 26px system-ui'; g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(mk, e.x, by); g.fillStyle = '#ffd23e'; g.fillText(mk, e.x, by); } }]); }
  if (!title) {
    for (const m of mobs) if (inView(m, 90)) list.push([m.y, () => { shade(m.x, m.y + 1, m.k.r * 1.1, m.k.r * .4); if (m.st === 'wind' && !m.k.boss) { g.beginPath(); g.ellipse(m.x, m.y, m.k.r + 8, (m.k.r + 8) * .5, 0, 0, TAU); g.strokeStyle = '#ff5a4a'; g.lineWidth = 2.5; g.stroke(); } const jump = m.kind === 'slime' && m.moving ? Math.abs(Math.sin(m.age * 6)) * 9 : 0, sh = m.hit > 0 ? rnd(-2, 2) : 0; if (m.hit > 0 && !m.k.boss) { g.save(); g.filter = 'brightness(1.8)'; beast(m.kind, m.x + sh, m.y - jump, m.flip, m.age, m.moving, m.swing); g.restore(); } else beast(m.kind, m.x + sh, m.y - jump, m.flip, m.age, m.moving, m.swing);
      if (m.ice > 0) { g.globalAlpha = .6; put(ART.crystal[0], m.x, m.y + 4); g.globalAlpha = 1; } if (!m.k.boss) { const y = m.y - m.k.h - 12; g.font = '700 10px system-ui'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(20,14,30,.8)'; const l = 'Lv ' + m.lvl; if (m.hp < m.max || m.st !== 'idle') { g.strokeText(l, m.x, y - 3); g.fillStyle = m.lvl > S.lvl + 2 ? '#ff8a7a' : '#fff'; g.fillText(l, m.x, y - 3); box(m.x - 15, y, 30, 5, 2, '#22182c', 1); g.fillStyle = '#ff6a5a'; g.fillRect(m.x - 14, y + 1, 28 * clamp(m.hp / m.max, 0, 1), 3); } } }]);
    if (S.pet) list.push([pet.y, () => { shade(pet.x, pet.y, 9, 3.4); beast(S.pet, pet.x, pet.y, pet.flip, t, pet.moving, 0); }]);
    list.push([P.y, () => { shade(P.x, P.y, 13, 5); if (P.inv > 0 && P.hit <= 0 && P.roll <= 0 && Math.floor(t * 18) % 2 && now > 1.2) return; g.save(); g.translate(P.x, P.y); if (P.dead) g.rotate(Math.min(1, (2 - P.dead) * 4) * 1.5); if (P.roll > 0) { g.translate(0, -18); g.rotate((1 - P.roll / .24) * TAU * (P.rx < 0 ? -1 : 1)); g.scale(.88, .88); g.translate(0, 18); } person(0, 0, heroLook(), P.dir, P.flip, P.step, P.swing, t); g.restore(); }]);
    for (const d of drops) list.push([d.y, () => { const b = Math.abs(Math.sin(d.t * 4)) * 5; shade(d.x, d.y, 5, 2); if (d.kind === 'coin') { oval(d.x, d.y - 5 - b, Math.abs(Math.cos(d.t * 5)) * 4 + 1.3, 5, '#ffcf3e', 0, 1.3); } else if (d.kind === 'heart') { oval(d.x - 3, d.y - 9 - b, 4, 4, '#ff5a6e', 0, 1); oval(d.x + 3, d.y - 9 - b, 4, 4, '#ff5a6e', 0, 1); poly([[d.x - 6.6, d.y - 7.6 - b], [d.x, d.y - b], [d.x + 6.6, d.y - 7.6 - b]], '#ff5a6e', 0); } else { const col = RAR[d.it.rar][1]; g.globalAlpha = .4; g.fillStyle = lin(0, d.y - 70, 0, d.y, 'rgba(255,255,255,0)', col); g.fillRect(d.x - 5, d.y - 70, 10, 70); g.globalAlpha = 1; box(d.x - 8, d.y - 14 - b, 16, 13, 4, col, 1.6); curve([d.x - 4, d.y - 14 - b, d.x, d.y - 19 - b, d.x + 4, d.y - 14 - b], INK, 2); } }]);
  }
  list.sort((a, b) => a[0] - b[0]); for (const l of list) l[1]();
  for (const q of shots) { const a = Math.atan2(q.vy, q.vx); if (q.kind === 'ball' || q.kind === 'acorn') { const n = q.kind === 'acorn'; curve([q.x - q.vx * .06, q.y - q.vy * .06, q.x, q.y], 'rgba(255,255,255,.45)', 5); oval(q.x, q.y, n ? 4 : 5.4, n ? 5 : 5.4, n ? '#c98540' : '#fff', 0, 1.4); if (!n) curve([q.x - 2, q.y - 4, q.x + 1, q.y, q.x - 2, q.y + 4], '#d8443c', 1.2); } else { const col = q.kind === 'fire' ? '#ff8a3a' : q.kind === 'orb' ? '#6fdcff' : q.col; g.globalAlpha = .35; oval(q.x, q.y, q.r * 1.9, q.r * 1.9, col); g.globalAlpha = 1; oval(q.x, q.y, q.r, q.r, col, 0, 1.3); oval(q.x, q.y, q.r * .5, q.r * .5, '#fff8e0'); } }
  for (const f of fx) { const q = f.d ? 1 - f.t / f.d : 0;
    if (f.ring) { g.beginPath(); g.ellipse(f.x, f.y, f.ring * Math.sqrt(q) + .1, f.ring * Math.sqrt(q) * .8 + .1, 0, 0, TAU); g.fillStyle = `rgba(${f.rgb},${(1 - q) * .22})`; g.fill(); g.strokeStyle = `rgba(${f.rgb},${1 - q})`; g.lineWidth = 7 * (1 - q) + 1; g.stroke(); }
    else if (f.slash) { g.save(); g.translate(f.x, f.y); g.rotate(f.a); if (f.rev) g.scale(1, -1); const e = -1.3 + q * 2.6; g.beginPath(); g.arc(0, 0, f.slash, Math.max(-1.3, e - 1.5), e); g.arc(-7, 0, f.slash * .66, e, Math.max(-1.3, e - 1.5), true); g.closePath(); g.globalAlpha = 1 - q * .6; g.fillStyle = f.fin ? '#ffdc7a' : '#f2f8ff'; g.fill(); g.restore(); }
    else if (f.bolt) { const [a, b, x, y] = f.bolt; for (const [w, col] of [[7, 'rgba(255,230,110,.45)'], [2.5, '#fffbe0']]) { g.beginPath(); g.moveTo(a, b); for (let i = 1; i < 7; i++) g.lineTo(mix(a, x, i / 7) + rnd(-9, 9), mix(b, y, i / 7) + rnd(-9, 9)); g.lineTo(x, y); g.strokeStyle = col; g.lineWidth = w; g.stroke(); } }
    else { g.globalAlpha = Math.min(1, f.t * 3); oval(f.x, f.y, f.r, f.r, f.col); g.globalAlpha = 1; } }
  weather(t, X, Y); light(t, X, Y);
  g.textAlign = 'center'; for (const q of texts) { g.globalAlpha = Math.min(1, q.t * 2.5); g.font = `800 ${q.big ? 20 : 14}px ui-rounded, system-ui`; g.lineWidth = 4; g.lineJoin = 'round'; g.strokeStyle = 'rgba(25,16,35,.85)'; g.strokeText(q.s, q.x, q.y); g.fillStyle = q.col; g.fillText(q.s, q.x, q.y); g.globalAlpha = 1; }
  // arrow to the current goal
  if (mode === 'play') { const G = goal(), a = Math.atan2(G.y - P.y, G.x - P.x), d = Math.hypot(G.x - P.x, G.y - P.y); if (d > 190) { g.save(); g.translate(P.x + Math.cos(a) * 62, P.y - 16 + Math.sin(a) * 62); g.rotate(a); const n = 1.15 + Math.sin(t * 4) * .12; g.scale(n, n); poly([[12, 0], [-7, -9], [-2, 0], [-7, 9]], '#ffd23e', 2); g.restore(); } }
  g.setTransform(D, 0, 0, D, 0, 0); if (stick.on) { oval(stick.x, stick.y, 50, 50, 'rgba(255,255,255,.14)'); oval(stick.x + stick.dx, stick.y + stick.dy, 22, 22, 'rgba(255,255,255,.45)'); }
  if (P && P.hit > 0 && !title) { g.fillStyle = `rgba(220,40,40,${P.hit})`; g.fillRect(0, 0, innerWidth, innerHeight); }
}
function weather(t, X, Y) {
  const b = biome(cam.x, cam.y), n = { [SNOW]: 60, [PARK]: 14, [SAND]: 24, [ISLE]: 26, [CITY]: 10 }[b], nt = dark();
  for (let i = 0; i < n; i++) { const h = hash(i, 1, 300), k = hash(i, 2, 300), wrap = (v, m) => ((v % m) + m) % m;
    if (b === SNOW) oval(X + wrap(h * 900 + t * 18 + Math.sin(t + i) * 14 - X * .9, W), Y + wrap(k * 900 + t * (36 + h * 30) - Y * .9, H), 1.3 + k * 1.6, 1.3 + k * 1.6, 'rgba(255,255,255,.85)');
    else if (b === SAND) { const x = X + wrap(h * 900 + t * 110 - X, W), y = Y + wrap(k * 900 - Y + Math.sin(t + i) * 10, H); curve([x, y, x + 13, y - 1], 'rgba(255,240,200,.35)', 1.2); }
    else if (b === ISLE) oval(X + wrap(h * 900 + Math.sin(t + i) * 20 - X, W), Y + wrap(k * 900 - t * (20 + h * 25) - Y, H), 1.5, 1.5, 'rgba(255,150,90,.8)');
    else if (b === PARK && nt < .4) { const x = X + wrap(h * 900 + t * 15 - X, W), y = Y + wrap(k * 900 + t * 24 - Y, H); oval(x, y, 3.6, 1.8, h < .5 ? '#d9893a' : '#8fbf4f', Math.sin(t * 2 + i) * 2); }
    else if (nt > .3) { const x = X + wrap(h * 900 + Math.sin(t * .7 + i) * 30 - X, W), y = Y + wrap(k * 900 + Math.cos(t * .6 + i * 2) * 24 - Y, H), q = .5 + Math.sin(t * 3 + i) * .5; oval(x, y, 4.5, 4.5, `rgba(220,255,110,${q * .3})`); oval(x, y, 1.6, 1.6, `rgba(245,255,170,${q})`); } }
}
function light(t, X, Y) {
  const inHollow = biome(cam.x, cam.y) === ISLE, k = Math.max(dark() * .72, inHollow ? .42 : 0), lamps = []; around(cam.x, cam.y + 60, Math.max(W, H) / 2 + 160, e => { const r = { lamp: 80, house: 84, shrine: 86, statue: lit() ? 360 : 0, crystal: 38, empire: 130, chrysler: 100, wtc: 90, rock30: 110, xmas: 130, wheel: 120, stall: 60 }[e.kind]; if (r) lamps.push([e.x, e.y - ({ statue: 280, lamp: 66, shrine: 50, house: 60, empire: 90, chrysler: 80, wtc: 80, rock30: 90, xmas: 100, wheel: 122 }[e.kind] || 18), r, e.kind]); });
  if (k > .03) {
    const l = lightC.getContext('2d'); l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, lightC.width, lightC.height); l.fillStyle = inHollow ? `rgba(26,10,44,${k})` : `rgba(12,18,62,${k})`; l.fillRect(0, 0, lightC.width, lightC.height); l.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { x = (x - X) / 4; y = (y - Y) / 4; r /= 4; const q = l.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = q; l.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const [x, y, r] of lamps) hole(x, y, r * 1.5, .95); if (P && mode !== 'title') hole(P.x, P.y - 14, 135, .72); for (const s of shots) hole(s.x, s.y, 48, .8); g.drawImage(lightC, X, Y, lightC.width * 4, lightC.height * 4);
  }
  g.globalCompositeOperation = 'lighter'; for (const [x, y, r, kind] of lamps) if (k > .1 || kind === 'statue') glow(x, y, r, kind === 'shrine' ? '60,200,110' : kind === 'crystal' ? '70,130,220' : '255,150,60', (.16 + k * .25) * (1 + Math.sin(t * 5 + x) * .06)); g.globalCompositeOperation = 'source-over';
}
const heroLook = () => { const l = CLASSES[S.cls].look, w = S.gear.weapon; return w && w.rar > 1 ? { ...l, steel: RAR[w.rar][1] } : l; };
