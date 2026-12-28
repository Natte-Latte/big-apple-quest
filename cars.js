/* Vehicles. Each one is drawn as a stack of thin slices, so it looks solid from any angle. */
const tone = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = i => { const v = (n >> i) & 255; return Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1)); }; return `rgb(${c(16)},${c(8)},${c(0)})`; };
const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); };
// L length, W width, b body top, c roof height, cab [back, front] as shares of the length, r corner, extras
const MODELS = {
  sedan: { L: 54, W: 27, b: 11, c: 19, cab: [-.36, .2], r: 7 }, checker: { L: 57, W: 28, b: 13, c: 22, cab: [-.34, .2], r: 10, chrome: 1 }, van: { L: 62, W: 30, b: 13, c: 27, cab: [-.47, .33], r: 7, rack: 1 }, suv: { L: 62, W: 31, b: 14, c: 25, cab: [-.44, .2], r: 9, roofGlass: 1 },
  limo: { L: 100, W: 30, b: 12, c: 21, cab: [-.4, .28], r: 8, doors: 5, chrome: 1 }, decker: { L: 92, W: 33, b: 16, c: 48, cab: [-.49, .47], r: 7, decks: 1 }, hyper: { L: 98, W: 35, b: 10, c: 19, cab: [-.34, .22], r: 15, wing: 1, roofGlass: 1, wheels: 3 },
  hatch: { L: 46, W: 26, b: 11, c: 19, cab: [-.45, .18], r: 8 }, truck: { L: 84, W: 32, b: 13, c: 26, cab: [.2, .44], r: 5, cargo: 1 }, bus: { L: 116, W: 34, b: 14, c: 34, cab: [-.49, .48], r: 6, vents: 1 }, police: { L: 55, W: 27, b: 11, c: 19, cab: [-.36, .2], r: 7, police: 1 }
};
function drawVehicle(m, col, rot, taxi) {
  const v = MODELS[m], { L, W, b, c, r } = v, x = -L / 2, y = -W / 2, at = (z, f) => { g.save(); g.translate(0, -z); g.rotate(rot); f(); g.restore(); }, R = (x0, y0, w, h, q, cl) => { rr(x0, y0, w, h, q); g.fillStyle = cl; g.fill(); if (REC && LITS.has(cl)) REC.push([g.getTransform(), k => { k.fillStyle = cl; k.fillRect(x0, y0, w, h); }]); };
  const cx0 = v.cab[0] * L, cx1 = v.cab[1] * L, slope = v.decks || v.vents ? .04 : v.cargo ? .12 : .2, cab = t => { const f = slope * (cx1 - cx0) * t; return [cx0 + f * .6, -W / 2 + 1.5 + t * 2.4, cx1 - cx0 - f * 1.6, W - 3 - t * 4.8]; };
  g.save(); g.translate(5, 4); g.rotate(rot); rr(x - 1, y - 1, L + 2, W + 2, r); g.fillStyle = 'rgba(15,12,40,.32)'; g.fill(); g.restore();
  // dark outline
  g.strokeStyle = INK; g.lineWidth = 3; g.lineJoin = 'round'; for (let z = 1; z <= b; z += 2) at(z, () => { rr(x, y, L, W, r); g.stroke(); }); for (let z = b; z <= c; z += 2) at(z, () => { rr(...cab((z - b) / (c - b)), 4); g.stroke(); }); if (v.cargo) for (let z = b; z <= 40; z += 3) at(z, () => { rr(x, y, L * .68, W, 2); g.stroke(); });
  const ws = v.wheels === 3 ? [-.36, -.14, .32] : L > 90 ? [-.32, .32] : [-.3, .3];
  for (let z = 0; z < 8; z++) at(z, () => { for (const w of ws) for (const s of [-1, 1]) { const l = 13 * Math.sin((z + 1.5) / 10 * Math.PI) + 1; R(w * L - l / 2, s * (W / 2 - 1.8) - 2.6, l, 5.2, 1, z > 2 && z < 6 ? '#3a3944' : '#1c1a24'); if (z > 2 && z < 6) R(w * L - 2.4, s > 0 ? W / 2 - .2 : -W / 2 - .9, 4.8, 1.1, 0, '#d5dae4'); } });
  const chrome = v.chrome ? '#e4e9f2' : tone(col, .5);
  for (let z = 3; z <= b; z++) at(z, () => {
    const q = (z - 3) / (b - 3), top = z === b; if (z < 9) { g.save(); g.beginPath(); g.rect(x - 2, y - 2, L + 4, W + 4); for (const w of ws) for (const s of [-1, 1]) { const l = 15 - z * .5; g.rect(w * L + l / 2, s > 0 ? W / 2 - 4 : -W / 2 - 1, -l, 5); } g.clip('evenodd'); }
    R(x, y, L, W, r, z < 5 ? chrome : top ? tone(col, 1.12) : tone(col, .62 + q * .3)); if (z < 9) g.restore();
    if (taxi && z > 5 && z < 9) for (let i = 0; i < L / 3 - 5; i++) if ((i + z) % 2) for (const s of [-1, 1]) R(x + 8 + i * 3, s > 0 ? W / 2 - 1 : -W / 2, 3, 1, 0, i % 2 === z % 2 ? '#fff' : '#1c1a24');
    if (z > 5 && z < b - 1) { for (const s of [-1, 1]) { R(L / 2 - 4, s * W * .32 - 3.4, 4.6, 6.8, 2, '#fff4b8'); R(-L / 2 - .5, s * W * .33 - 3.4, 3.4, 6.8, 1, '#ff4a3a'); } R(L / 2 - 1.5, -W * .16, 2, W * .32, 0, v.chrome ? '#f4f7fc' : '#2a2834'); }
  });
  at(b, () => { // bonnet and boot
    g.save(); rr(x + 1, y + 1, L - 2, W - 2, r - 1); g.clip(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, y + 1.5, L, 3); g.fillStyle = 'rgba(20,10,40,.14)'; g.fillRect(x, W / 2 - 5, L, 5); g.restore(); if (cx1 < L * .4) { g.strokeStyle = 'rgba(30,15,45,.35)'; g.lineWidth = 1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx1 + 3, s * W * .3); g.lineTo(L / 2 - 5, s * W * .24); g.stroke(); } g.beginPath(); g.moveTo(cx0 - 3, -W * .36); g.lineTo(cx0 - 3, W * .36); g.stroke(); }
    if (m === 'hyper') { R(cx1 + 4, -6, 14, 3, 1, '#2a2834'); R(cx1 + 4, 3, 14, 3, 1, '#2a2834'); } if (v.police) { R(cx1 + 2, y + 2, 9, W - 4, 0, '#28407a'); }
  });
  const n = v.doors || (L > 90 ? 6 : 3);
  for (let z = b + 1; z <= c; z++) { const t = (z - b) / (c - b), [a, p, w, h] = cab(t); at(z, () => {
    const mid = v.decks && z > b + 14 && z < b + 19; if (mid) { R(a, p, w, h, 5, tone(col, .82)); if (taxi) for (let i = 0; i < w / 4; i++) if ((i + z) % 2) R(a + i * 4, p + h - 1, 4, 1.2, 0, '#1c1a24'); return; }
    R(a, p, w, h, 5, tone('#35506f', .75 + t * .5)); for (let i = 0; i <= n; i++) { const px = a + w * i / n; for (const s of [p, p + h - 1.6]) R(clamp(px - 1.3, a, a + w - 2.6), s, 2.6, 1.6, 0, tone(col, .72)); } if (v.police && z < b + 4) R(a + 4, p, w - 8, h, 2, '#fff');
  }); }
  const [a, p, w, h] = cab(1); at(c + 1, () => {
    R(a, p, w, h, 5, tone(col, 1.06)); g.fillStyle = lin(0, p, 0, p + h, 'rgba(255,255,255,.4)', 'rgba(255,255,255,0)', 'rgba(20,10,40,.14)'); rr(a + 1, p + 1, w - 2, h - 2, 4); g.fill(); g.strokeStyle = 'rgba(30,15,45,.4)'; g.lineWidth = 1; g.stroke();
    if (v.roofGlass) { R(a + w * .22, p + 4, w * .56, h - 8, 3, '#2c4460'); g.fillStyle = 'rgba(190,225,255,.4)'; g.fillRect(a + w * .28, p + 5, w * .12, h - 10); } if (v.rack) for (let i = 1; i < 5; i++) R(a + w * i / 5, p + 2, 1.6, h - 4, 0, '#4a4458'); if (v.vents) for (let i = 0; i < 3; i++) R(a + 12 + i * 32, p + 6, 18, h - 12, 3, '#d8dee8'); if (v.decks) for (const s of [-1, 1]) R(a + 6, s * h * .32 - 2, w - 12, 4, 2, 'rgba(120,60,20,.25)');
    if (m === 'hyper') R(a, -2, w, 4, 0, '#fff');
  });
  if (v.cargo) { for (let z = b; z <= 40; z++) at(z, () => R(x, y, L * .68, W, 2, z === 40 ? '#fbf4e8' : z > 20 && z < 27 ? col : tone('#e8dfd0', .72 + (z - b) / 100))); at(41, () => { g.strokeStyle = 'rgba(60,40,70,.25)'; g.lineWidth = 1.2; g.strokeRect(x + 3, y + 3, L * .68 - 6, W - 6); }); }
  if (v.wing) { for (let z = b; z < b + 9; z++) at(z, () => { for (const s of [-1, 1]) R(x + 5, s * (W / 2 - 6) - 1, 5, 2, 0, '#2a2834'); }); at(b + 9, () => { R(x + 1, y, 11, W, 2, tone(col, .7)); }); at(b + 11, () => R(x + 1, y, 11, W, 2, tone(col, 1.15))); }
  if (v.police) for (let z = c + 1; z < c + 5; z++) at(z, () => { R(-7, -9, 5, 9, 1, '#4a8aff'); R(-7, 0, 5, 9, 1, '#ff4a3a'); });
  if (taxi) { const X = a + w * .52; for (let z = c + 1; z < c + 8; z++) at(z, () => R(X - 4, -10, 8, 20, 2, z < c + 2 ? '#2a2834' : z === c + 7 ? '#ffe9a0' : '#ffd98a')); at(c + 8, () => { g.save(); g.translate(X, 0); if (Math.cos(rot) > .02 || Math.abs(Math.cos(rot)) < .02 && Math.sin(rot) > 0) g.rotate(-Math.PI / 2); else g.rotate(Math.PI / 2); g.font = '900 7px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2a1a30'; g.fillText('TAXI', 0, .5); g.restore(); }); }
}
const carPics = new Map();
// a is the heading: 0 points down the screen, a quarter turn points right
function carPic(m, col, a, taxi, steps = 48) { let i = Math.round(a / TAU * steps) % steps; if (i < 0) i += steps; const k = m + col + i + '/' + steps + (taxi ? 't' : ''); if (!carPics.has(k)) { const v = MODELS[m], R = Math.ceil(Math.hypot(v.L, v.W) / 2) + 8, H = Math.max(v.c, v.cargo ? 40 : 0) + 12, rot = Math.PI / 2 - i / steps * TAU; carPics.set(k, sprite(R * 2, R * 2 + H, R, R + H, () => drawVehicle(m, col, rot, taxi), 2)); } return carPics.get(k); }

/* ---------- the taxis you can own ---------- */
const TAXIS = [
  { id: 'sedan', name: 'City Sedan', seats: 3, mph: 60, price: 100, text: 'A trusty yellow cab.' },
  { id: 'checker', name: 'Checker Classic', seats: 4, mph: 70, price: 600, text: 'Round, roomy and shiny.' },
  { id: 'van', name: 'Family Van', seats: 6, mph: 80, price: 4500, text: 'Room for the whole family.' },
  { id: 'suv', name: 'Electric SUV', seats: 8, mph: 92, price: 45000, text: 'Quiet, quick and all electric.' },
  { id: 'limo', name: 'Stretch Limo', seats: 11, mph: 106, price: 500000, text: 'Celebrities pay double in here.' },
  { id: 'decker', name: 'Double-Decker', seats: 16, mph: 118, price: 7000000, text: 'Two floors of happy tourists.' },
  { id: 'hyper', name: 'Rocket Cab', seats: 20, mph: 145, price: 120000000, text: 'The fastest taxi in the world.' }
];
const PAINTS = [['Taxi yellow', '#ffc21f', 0], ['Tomato red', '#e8453c', 150], ['Harbor blue', '#2f8fe0', 150], ['Park green', '#3fae5a', 150], ['Bubblegum', '#ff7ab8', 250], ['Midnight', '#3a3f5e', 250], ['Snow white', '#f2f4f8', 250], ['Liberty mint', '#7fd8bc', 400], ['Real gold', '#e8a92a', 0]];
