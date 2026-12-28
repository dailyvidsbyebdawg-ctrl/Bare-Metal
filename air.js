// Where things stand matters: heat pools around rigs, fans push air one way, and every outlet has its own limit. No page access here.
const AIRK = { boxfan: { s: 1, r: 2.8, w: 55 }, towerfan: { s: .75, r: 2.3, w: 40, wide: 1.6 }, drumfan: { s: 1.8, r: 5, w: 210 } }, AIRG = [5.5, 5.5, 4, 1.6, 1.3, .3, .2, .15, .12]; // how much a rig warms its surroundings, per building
// x, height and z of a rig. The 3D side fills S.spot; without it, rigs line up in a row
function spotOf(m) { const p = S.spot && S.spot[m.id]; if (p) return p; if (m.desk) return [-3, .5, 0]; const k = m.at || ''; if (k[0] === 'f') return [+k.slice(1), .3, 0]; if (k[0] === 's') { const [u, i] = k.slice(1).split('.').map(Number), f = S.furn.findIndex(q => q.uid === u); return [8 + f * 1.3 + (i > 2 ? .6 : 0), .35 + (i % 3) * .6, 0]; } const i = S.machines.indexOf(m); return [30 + (i >> 2) * 1.05, .3 + (i & 3) * .45, 0]; }
// Fans you put in the wall (garage and up). exfan pushes room air outside, airvent lets fresh air in to replace it
const EXF = { cond: 160, w: 140, p: 2 }, EXMAX = [0, 0, 2, 3, 4, 4, 4, 4, 4], AIRWALL = { exfan: 'exhaust fan', airvent: 'fresh air vent' };
const wallFans = (k, skip) => (S.deco || []).filter(d => d.p === S.place && d.k === k && d.uid !== skip && Number.isFinite(d.u));
const wallSpot = d => { const w = place().w / 2, h = place().d / 2; return [[d.u, -h + .15, 0, 1], [w - .15, d.u, -1, 0], [-d.u, h - .15, 0, -1], [-w + .15, -d.u, 1, 0]][d.w]; };
const exFlow = skip => { const n = wallFans('exfan', skip).length, v = wallFans('airvent', skip).length; return n ? { n, v, f: .55 + .45 * Math.min(1, v / n) } : { n, v, f: 0 }; };
// everything that moves air: floor fans, whatever the coolers blow, and fresh air rushing in through the vents
function blowers(skip) {
  if (dark()) return []; const o = (S.deco || []).filter(d => d.p === S.place && d.uid !== skip && AIRK[d.k] && Number.isFinite(d.x)).map(d => ({ x: d.x, z: d.z, dx: Math.sin(d.ry || 0), dz: Math.cos(d.ry || 0), fan: 1, ...AIRK[d.k] })); for (const v of S.vents || []) o.push(v);
  const e = exFlow(skip); if (e.n) for (const d of wallFans('airvent', skip)) { const [x, z, dx, dz] = wallSpot(d); o.push({ x, z, dx, dz, s: .75 * Math.min(1.4, e.n / e.v), r: 2.2, wide: 1.2, cool: 1 }); } return o;
}
// everything that swallows air: the coolers' intakes and the exhaust fans
function sinks(skip) { if (dark()) return []; const o = (S.sinks || []).slice(), e = exFlow(skip); for (const d of wallFans('exfan', skip)) { const [x, z] = wallSpot(d); o.push({ x, z, k: 'ex', cond: EXF.cond * e.f, s: 1.1, n: 'Exhaust fan', id: d.uid }); } return o; }
// The shape of the air. It only changes when something is moved, so it's kept until then
const AIRG0 = new Map();
function airGeo(skip = 0) {
  return memo('geo' + skip, () => {
    const F = blowers(skip), K = sinks(skip), key = S.place + '|' + F.map(b => [b.x, b.z, b.dx, b.dz, b.s, b.cool ? 1 : 0].map(v => v.toFixed(2)).join()).join(';') + '|' + K.map(q => [q.x, q.z, q.cond || q.ac].map(v => v.toFixed(2)).join()).join(';'); let g = AIRG0.get(key); if (g) return g;
    if (AIRG0.size > 40) AIRG0.clear(); const hw = place().w / 2 - .1, hd = place().d / 2 - .1, paths = new Map();
    const jet = (b, x, z) => { const ex = x - b.x, ez = z - b.z, a = ex * b.dx + ez * b.dz, l = Math.abs(ex * b.dz - ez * b.dx); if (a < -.1) { if (!b.fan || a < -2.2) return 0; const w = .55 * (b.wide || 1); return .32 * b.s * Math.exp(-(l * l) / (w * w)) * Math.exp(a * 1.5); } const w = (.45 + .28 * Math.max(0, a)) * (b.wide || 1); return b.s * Math.exp(-(l * l) / (w * w)) / (1 + a / b.r) * (a > b.r ? Math.exp(-(a - b.r) * 1.2) : 1); };
    // a fan throws air a long way but only pulls from close by, so suction fades fast
    const W = (x, z) => { let wx = 0, wz = 0; for (const b of F) { const s = jet(b, x, z); wx += b.dx * s; wz += b.dz * s; } for (const q of K) { const ex = q.x - x, ez = q.z - z, d = Math.hypot(ex, ez); if (d < .12 || d > 3.5) continue; const s = q.s / (1 + (d / .85) ** 2); wx += ex / d * s; wz += ez / d * s; } return [wx, wz, Math.hypot(wx, wz)]; };
    const fresh = (x, z) => { let c = 0; for (const b of F) if (b.cool) c += Math.max(0, jet(b, x, z)); return Math.min(.75, c * .95); };
    // follow hot air from a spot: it rides the wind, mixes into the room as it goes, and leaves if it reaches an intake
    const path = (x, z) => { const k = x.toFixed(1) + '|' + z.toFixed(1); let p = paths.get(k); if (p) return p; p = { pts: [[x, z, 1]], rem: 0, to: null, hx: x, hz: z, w: W(x, z)[2] }; paths.set(k, p); const hop = Math.min(1.9, p.w * 1.25); let r = 1, gone = 0;
      for (let i = 0; i < 60; i++) { const q = K.find(q => Math.hypot(q.x - x, q.z - z) < .8); if (q) { p.rem = r; p.to = q; p.pts.push([q.x, q.z, r]); break; } const v = W(x, z); if (v[2] < .1) break; const st = .28, nx = clamp(x + v[0] / v[2] * st, -hw, hw), nz = clamp(z + v[1] / v[2] * st, -hd, hd), m = Math.hypot(nx - x, nz - z); if (Math.abs(x) < 20 && m < .05) break; x = nx; z = nz; gone += st; r *= Math.exp(-st * (.09 + .045 / v[2])); if (gone <= hop + st) { p.hx = x; p.hz = z; } p.pts.push([x, z, r]); if (r < .06) break; } return p; };
    g = { F, K, W, fresh, path }; AIRG0.set(key, g); return g;
  });
}
const windAt = (x, z) => airGeo().W(x, z);
// every spot that gives off heat, with its plume already carried along by the air
const plumes = (skip = 0) => memo('plume' + skip, () => { const g = airGeo(skip), by = new Map(); for (const m of S.machines) { if (!running(m)) continue; const p = spotOf(m), k = p[0].toFixed(1) + '|' + p[2].toFixed(1) + '|' + (p[1] > 1.6 ? 2 : p[1] > .8 ? 1 : 0), q = by.get(k) || { x: p[0], y: p[1], z: p[2], kw: 0, ids: [] }; q.kw += wattsOf(m) / 1000; q.ids.push(m.id); by.set(k, q); } return [...by.values()].map(q => { const p = g.path(q.x, q.z); return { ...q, p, h: Math.pow(q.kw, .75) / (1 + .85 * p.w) * (1 - .6 * p.rem), px: p.hx, pz: p.hz }; }); });
const heatAt = (x, y, z, not, skip) => { let t = 0; for (const p of plumes(skip)) { if (not && p.ids.includes(not)) continue; const d2 = (x - p.px) ** 2 + (z - p.pz) ** 2; if (d2 > 9) continue; t += p.h * Math.exp(-d2 / 1.15) * clamp(1 + (y - p.y) * .4, .6, 1.5); } return t * AIRG[S.place]; };
// fresh air from a vent is as warm or as cold as it is outside
const freshAt = (x, z, skip) => airGeo(skip).fresh(x, z) * (S.out - S.room);
// degrees above or below the room for one rig. A bit of breeze makes any rig happier.
const airAt = (m, skip = 0) => memo('air' + m.id + '|' + skip, () => { const [x, y, z] = spotOf(m), w = airGeo(skip).W(x, z)[2]; return clamp(clamp(heatAt(x, y, z, m.id, skip) * (isRack(m) ? .5 : 1) - Math.min(5.5, 3.4 * w) - .6, -6, 10) + freshAt(x, z, skip), -13, 12); });
// how much of the heat gets where: straight to a cooler, which then works harder, or straight outside
const airOut = (skip = 0) => memo('airo' + skip, () => {
  const g = airGeo(skip), e = exFlow(skip), o = { ac: acMax(), boost: 0, out: 0, cond: dark() ? 0 : EXF.cond * e.n * e.f, got: new Map(g.K.map(q => [q, 0])) }; if (dark()) return o; for (const p of plumes(skip)) if (p.p.to) o.got.set(p.p.to, o.got.get(p.p.to) + p.kw * p.p.rem);
  for (const [q, kw] of o.got) if (q.k === 'ac') { q.up = q.ac * .35 * Math.min(1, kw / (q.ac * .8)); o.boost += q.up; } else { q.took = Math.min(kw * .85, q.cond * 14 / 1000); o.out += q.took; } o.ac += o.boost; return o;
});
// where the room's temperature is heading
const roomEq = (skip = 0) => { const f = flows(), a = airOut(skip), h = f.heat - a.out - (skip ? skipKw(skip) : 0), c = condNow() + a.cond, need = Math.max(0, h - c * Math.max(0, 22 - S.out) / 1000); return Math.max(19, S.out + (h - Math.min(a.ac, need)) * 1000 / c); };
const skipKw = id => { const d = (S.deco || []).find(d => d.uid === id); return d && AIRK[d.k] ? AIRK[d.k].w / 1000 : 0; };
// what one fan is worth: the same room with and without it
const fanJob = d => memo('fj' + d.uid, () => { const R = S.machines.filter(running); if (!R.length || dark()) return { none: 1 }; const room = roomEq(d.uid) - roomEq(), by = R.map(m => [m, airAt(m, d.uid) - airAt(m)]).sort((a, b) => b[1] - a[1]), avg = room + by.reduce((a, q) => a + q[1], 0) / R.length, A = airOut(), B = airOut(d.uid); return { avg, room, best: by[0], worst: by[by.length - 1], ac: A.boost - B.boost, out: A.out - B.out }; });
const fanGood = j => j.none ? 0 : j.avg > .35 || j.best[1] > 1.5 && j.avg > 0 ? 1 : j.avg < -.35 ? -1 : 0;
const airFans = () => (S.deco || []).filter(d => d.p === S.place && (AIRK[d.k] || AIRWALL[d.k]));
const fanKw = () => dark() ? 0 : (S.deco || []).reduce((a, d) => a + (d.p === S.place ? AIRK[d.k] ? AIRK[d.k].w / 1000 : d.k === 'exfan' ? EXF.w / 1000 : 0 : 0), 0);
const floorKw = () => dark() ? 0 : (S.deco || []).reduce((a, d) => a + (d.p === S.place && AIRK[d.k] ? AIRK[d.k].w / 1000 : 0), 0);
const hotSpots = () => S.machines.filter(m => running(m) && airAt(m) > 2.5).sort((a, b) => airAt(b) - airAt(a));

/* ---------- outlets ---------- */
const CKN = [[1, 1], [2, 1], [3, 2], [4, 2], [4, 2], [4, 2], [4, 2], [4, 2], [4, 2]], ckName = i => S.place < 3 ? `Outlet ${i + 1}` : `Panel ${'ABCDEFGHIJKL'[i]}`;
const circuits = () => memo('ck', () => { const L = place(), [b, st] = CKN[S.place], o = []; let was = L.kw; for (let i = 0; i < b; i++) o.push(L.kw / b / .8); for (let k = 0; k < S.pw; k++) { const inc = L.power[k].kw - was; was = L.power[k].kw; for (let i = 0; i < st; i++) o.push(inc / st / .8); } const f = Math.max(1, supplyKw() / was); const j = S.crew && hasPerk('juggle') ? 1.1 : 1; return o.map(k => +(k * f * j).toFixed(2)); });
const peakKw = m => wattsOf(m, 1) / 1000, hardwired = m => peakKw(m) > Math.max(...circuits());
// what's plugged in where. Anything without an outlet goes to the one with the most room
const plugs = () => memo('plugs', () => { const C = circuits(), o = C.map((lim, i) => ({ i, lim, kw: 0, pk: 0, ms: [] })), L = S.machines.filter(m => !hardwired(m)); const put = (m, i) => { m.ck = i; o[i].ms.push(m); o[i].pk += peakKw(m); if (m.on && !m.broken) o[i].kw += wattsOf(m) / 1000; }; for (const m of L) if (m.ck >= 0 && m.ck < C.length) put(m, m.ck); for (const m of L.filter(m => !(m.ck >= 0 && m.ck < C.length)).sort((a, b) => peakKw(b) - peakKw(a))) put(m, o.slice().sort((a, b) => (b.lim - b.pk) - (a.lim - a.pk))[0].i); return o; });
function balance() { for (const m of S.machines) m.ck = -1; bump(); plugs(); bump(); }
const ckOff = m => S.ckoff && S.ckoff.length && m.ck >= 0 && S.ckoff.includes(m.ck);
const ckOver = () => plugs().filter(c => c.kw > c.lim);
function resetCk() { S.ckoff = []; S.ckT = {}; bump(); }
function wireTick(dt) {
  if (dark()) return; S.ckoff ||= []; S.ckT ||= {}; for (const c of plugs()) { if (S.ckoff.includes(c.i)) continue; if (c.kw <= c.lim) { S.ckT[c.i] = Math.max(0, (S.ckT[c.i] || 0) - dt); continue; } S.ckT[c.i] = (S.ckT[c.i] || 0) + dt; if (S.ckT[c.i] < .03) continue; if (typeof crewOn === 'function' && crewOn('wire')) { balance(); if (!ckOver().length) return; }
    S.ckoff.push(c.i); S.ckT[c.i] = 0; bump(); const n = c.ms.filter(m => m.on).map(m => m.name); emit('bad', `${ckName(c.i)} tripped: ${c.kw.toFixed(1)} kW on a ${c.lim.toFixed(1)} kW line. ${n.slice(0, 2).join(' and ')}${n.length > 2 ? ` and ${n.length - 2} more` : ''} went dark. Flip it at the breaker panel.`); return; }
}
