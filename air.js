// Where things stand matters: heat pools around rigs, fans push air one way, and every outlet has its own limit. No page access here.
const AIRK = { boxfan: { s: 1, r: 2.8, w: 55 }, towerfan: { s: .75, r: 2.3, w: 40, wide: 1.6 }, drumfan: { s: 1.8, r: 5, w: 210 } }, AIRG = [5.5, 5.5, 4, 1.6, 1.3, .3, .2, .15, .12]; // how much a rig warms its surroundings, per building
// x, height and z of a rig. The 3D side fills S.spot; without it, rigs line up in a row
function spotOf(m) { const p = S.spot && S.spot[m.id]; if (p) return p; if (m.desk) return [-3, .5, 0]; const k = m.at || ''; if (k[0] === 'f') return [+k.slice(1), .3, 0]; if (k[0] === 's') { const [u, i] = k.slice(1).split('.').map(Number), f = S.furn.findIndex(q => q.uid === u); return [8 + f * 1.3 + (i > 2 ? .6 : 0), .35 + (i % 3) * .6, 0]; } const i = S.machines.indexOf(m); return [30 + (i >> 2) * 1.05, .3 + (i & 3) * .45, 0]; }
const blowers = () => memo('blow', () => { const o = dark() ? [] : (S.deco || []).filter(d => d.p === S.place && AIRK[d.k] && Number.isFinite(d.x)).map(d => ({ x: d.x, z: d.z, dx: Math.sin(d.ry || 0), dz: Math.cos(d.ry || 0), ...AIRK[d.k] })); if (!dark()) for (const v of S.vents || []) o.push(v); return o; });
// how hard the air moves at a spot, and which way
function windAt(x, z) { let wx = 0, wz = 0; for (const b of blowers()) { const ex = x - b.x, ez = z - b.z, a = ex * b.dx + ez * b.dz, l = Math.abs(ex * b.dz - ez * b.dx); if (a < -.1) continue; const w = (.45 + .28 * Math.max(0, a)) * (b.wide || 1), s = b.s * Math.exp(-(l * l) / (w * w)) / (1 + a / b.r) * (a > b.r ? Math.exp(-(a - b.r) * 1.2) : 1); wx += b.dx * s; wz += b.dz * s; } return [wx, wz, Math.hypot(wx, wz)]; }
// every spot that gives off heat, with its plume already carried along by the air
const plumes = () => memo('plume', () => { const by = new Map(); for (const m of S.machines) { if (!running(m)) continue; const p = spotOf(m), k = p[0].toFixed(1) + '|' + p[2].toFixed(1) + '|' + (p[1] > 1.6 ? 2 : p[1] > .8 ? 1 : 0), q = by.get(k) || { x: p[0], y: p[1], z: p[2], kw: 0, ids: [] }; q.kw += wattsOf(m) / 1000; q.ids.push(m.id); by.set(k, q); } return [...by.values()].map(q => { const w = windAt(q.x, q.z), c = Math.min(1.9, w[2] * 1.25) / Math.max(.001, w[2]); return { ...q, h: Math.pow(q.kw, .75) / (1 + .85 * w[2]), px: q.x + w[0] * c, pz: q.z + w[1] * c }; }); });
const heatAt = (x, y, z, not) => { let t = 0; for (const p of plumes()) { if (not && p.ids.includes(not)) continue; const d2 = (x - p.px) ** 2 + (z - p.pz) ** 2; if (d2 > 9) continue; t += p.h * Math.exp(-d2 / 1.15) * clamp(1 + (y - p.y) * .4, .6, 1.5); } return t * AIRG[S.place]; };
// degrees above or below the room for one rig. A bit of breeze makes any rig happier.
const airAt = m => memo('air' + m.id, () => { const [x, y, z] = spotOf(m), w = windAt(x, z)[2]; return clamp(heatAt(x, y, z, m.id) * (isRack(m) ? .5 : 1) - Math.min(5.5, 3.4 * w) - .6, -6, 10); });
const fanKw = () => dark() ? 0 : (S.deco || []).reduce((a, d) => a + (d.p === S.place && AIRK[d.k] ? AIRK[d.k].w / 1000 : 0), 0);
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
