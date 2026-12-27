// Before and after: what a change really does, in the same four numbers everywhere.
// a PC's numbers with everything switched on, whether or not it exists yet
function rigStats(b, like = {}) {
  const m = { parts: b, limit: like.limit ?? 1, dust: like.dust || 0, oc: like.oc || 0, mem: like.mem || 0, uv: like.uv || 0, look: like.look, jobs: { ...noJobs(), rent: 1 }, on: true }, sp = machineSpeed(m), W = wattsOf(m, 1);
  return { s: sp.s, C: cpuTemp(m, 1), T: gpuTemp(m, 1), W, day: sp.s * .9 - W / 1000 * 24 * kwhNow(), gb: vramOf(m), dB: noiseOf(m), note: sp.notes[0] };
}
const full8 = b => b && b.case && !missing(b).length;
// [label, text, how much better (+) or worse (-), a few words]
const deltaTile = (l, a, b, f, up, min = 0) => { const d = b - a, flat = Math.abs(d) <= min, good = flat ? 0 : d > 0 === up ? 1 : -1; return `<div class="bft ${good > 0 ? 'bfg' : good < 0 ? 'bfb' : ''}"><small>${l}</small><b>${flat ? f(b) : `<s>${f(a)}</s> ${f(b)}`}</b><em>${flat ? 'Same' : `${d > 0 ? 'Up' : 'Down'} ${f(Math.abs(d))}`}</em></div>`; };
const spf = v => v < 1 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v) + '', wf = v => kwf(v / 1000), degf = v => Math.round(v) + '°';
const dayf = v => (v < 0 ? '−' : '') + '$' + (Math.abs(v) < 10 ? Math.abs(v).toFixed(2) : Math.round(Math.abs(v)).toLocaleString());
function cmpHTML(a, b, t = 'Before and after') { const cpu = Math.abs(b.C - a.C) > Math.abs(b.T - a.T) + .4; return `<div class="bfa"><h4>${t}</h4><div class="bfs">${deltaTile('Speed', a.s, b.s, spf, true, .004)}${cpu ? deltaTile('CPU heat', a.C, b.C, degf, false, .6) : deltaTile('GPU heat', a.T, b.T, degf, false, .6)}${deltaTile('Power', a.W, b.W, wf, false, 1.5)}${deltaTile('A day, rented', a.day, b.day, dayf, true, .015)}</div>${b.gb !== a.gb ? `<p>${b.gb > a.gb ? 'Fits bigger models' : 'Fits smaller models'}: ${fmtGB(a.gb)} to ${fmtGB(b.gb)} of VRAM.</p>` : ''}</div>`; }
// what a build turns into with one more part, or with a part traded in
const withPart = (b, it) => { const k = P[it.id].kind, many = MANY.includes(k), out = swapOf(b, it) || []; if (k === 'fan') { const q = pullFans(b, out); return { ...q, fan: [...q.fan, it] }; } return { ...b, [k]: many ? [...b[k].filter(x => !out.includes(x)), it] : k === 'cooler' && !it.tim && b.cooler && b.cooler.tim ? { ...it, tim: b.cooler.tim } : it }; };
// the PC you'd most likely put this part in: whichever gains the most from it
function bestHome(id) {
  const p = P[id]; if (!p || !['gpu', 'cpu', 'cooler', 'ram', 'fan', 'psu', 'storage'].includes(p.kind)) return null; const it = { id, uid: -1, wear: 0 }; let best = null;
  for (const m of S.machines) { if (!m.parts || !full8(m.parts)) continue; const n = withPart(m.parts, it); if (fitErrorAll(n, it)) continue; const a = rigStats(m.parts, m), b = rigStats(n, m), g = (b.s - a.s) / Math.max(.05, a.s) + (a.T - b.T) * .004; if (!best || g > best.g) best = { m, a, b, g, tight: peakDraw(n) > P[n.psu.id].w }; } return best;
}
const fitErrorAll = (n, it) => { const k = P[it.id].kind, many = MANY.includes(k); return fitError({ ...n, [k]: many ? n[k].filter(x => x !== it) : null }, it); };
const fitCard = id => { const h = bestHome(id); if (!h) return ''; const same = Math.abs(h.b.s - h.a.s) < .005 && Math.abs(h.a.T - h.b.T) < .6 && h.a.gb === h.b.gb; return `<div class="bfaw">${same ? `<p class="hint">It fits in ${esc(h.m.name)}, but wouldn’t change much.</p>` : cmpHTML(h.a, h.b, `If you put it in ${esc(h.m.name)}`)}${h.tight ? '<p class="neg">That PC would need a stronger power supply first.</p>' : ''}</div>`; };
// a short note after moving a machine
const moveNote = (m, f) => { const a = hotTemp(m), p = S.room; f(); bump(); const b = hotTemp(m), d = b - a; void p; return Math.abs(d) < .7 ? '' : `${m.name} would run at ${Math.round(b)}°C there, ${Math.round(Math.abs(d)) || 1}°C ${d < 0 ? 'cooler' : 'warmer'} than before.`; };
// how hot this machine would run on another spot
function seatTemp(m, k, l) { const o = l.by[k], a = m.at, z = o && o.at; if (k !== a) { m.at = k; if (o && o !== m) o.at = a; } bump(); const T = hotTemp(m); m.at = a; if (o && o !== m) o.at = z; bump(); return T; }
