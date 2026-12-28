// Before and after: what a change really does, in the same four numbers everywhere.
// a PC's numbers with everything switched on, whether or not it exists yet
function rigStats(b, like = {}) {
  const m = { parts: b, limit: like.limit ?? 1, dust: like.dust || 0, oc: like.oc || 0, mem: like.mem || 0, uv: like.uv || 0, look: like.look, jobs: { ...noJobs(), rent: 1 }, on: true }, sp = machineSpeed(m), W = wattsOf(m, 1);
  return { s: sp.s, v: sp.srv, notes: sp.notes, b: { ...b, gpu: b.gpu.slice() }, sg: partsOf(b).map(x => x.uid).join() + (b.case.out || []).join(), C: cpuTemp(m, 1), T: gpuTemp(m, 1), W, day: sp.r * .9 - W / 1000 * 24 * kwhNow(), gb: vramOf(m), dB: noiseOf(m), note: sp.notes[0] };
}
const full8 = b => b && b.case && !missing(b).length;
// [label, text, how much better (+) or worse (-), a few words]
const deltaTile = (l, a, b, f, up, min = 0) => { const d = b - a, flat = Math.abs(d) <= min, good = flat ? 0 : d > 0 === up ? 1 : -1; return `<div class="bft ${good > 0 ? 'bfg' : good < 0 ? 'bfb' : ''}"><small>${l}</small><b>${flat ? f(b) : `<s>${f(a)}</s> ${f(b)}`}</b><em>${flat ? 'Same' : `${d > 0 ? 'Up' : 'Down'} ${f(Math.abs(d))}`}</em></div>`; };
// the same tile for speeds, in percent, since nobody knows what a speed of 2.4 means
const pctTile = (l, a, b, f) => { const r = b / Math.max(.001, a) - 1, flat = Math.abs(r) < .006, n = Math.abs(r) >= 1.500 ? `${(r + 1).toFixed(1)}x as fast` : `${Math.max(1, Math.round(Math.abs(r) * 100))}% ${r > 0 ? 'faster' : 'slower'}`; return `<div class="bft ${flat ? '' : r > 0 ? 'bfg' : 'bfb'}"><small>${l}</small><b>${f(b)}</b><em>${flat ? 'Same' : n}</em></div>`; };
const shortN = p => p.name.replace(/^(NVIDIA|AMD|Intel) /, '').replace(/^(GeForce|Radeon|Arc) (?=\S+ )/, '');
const GJOB = { train: 'Trains, chats and rents', mem: 'Lends its memory. Too slow to help train', help: 'Chats and rents. Can’t train with the others' };
// the same in one or two sentences, for the workbench, where room is tight
const jobSay = b => { const J = cardJobs(b), n = J.length, c = k => J.filter(j => j.k === k), t = c('train').length, m = c('mem'), h = c('help'), X = [...new Set(J.map(j => j.l))], one = (L, a, z) => L.length > 1 ? `${L.length} ${z}` : `the ${esc(shortN(L[0].p))} ${a}`; return (t === n ? `${n === 2 ? 'Both' : `All ${n}`} cards train and chat` : [t ? `${plural(t, 'card')} ${t > 1 ? 'train together' : 'does the training'}` : '', m.length ? one(m, 'only lends its memory', 'only lend their memory') : '', h.length ? one(h, 'helps with chat', 'help with chat') : ''].filter(Boolean).join(', ')) + (X.length < 2 ? `, x${X[0]} each.` : `. Slots run at ${J.map(j => 'x' + j.l).join(', ')}.`); };
const jobFold = b => `<button class="jfold" data-a="bjobs" aria-expanded="${!!B.jobs}"><span>${jobSay(b)}</span><b>${B.jobs ? 'Hide' : 'Each card'}</b></button>${B.jobs ? jobList(b) : ''}`;
const jobList = b => `<ul class="gjb">${cardJobs(b).map(j => `<li class="${j.k}"><b>${esc(shortN(j.p))}</b><span>${GJOB[j.k]}</span><em>x${j.l}</em></li>`).join('')}</ul>`;
// one sentence on what happened and why
function gainSay(a, b) {
  const up = b.s / Math.max(.001, a.s) - 1, ch = b.v / Math.max(.001, a.v) - 1, J = b.b.gpu.length > 1 ? cardJobs(b.b) : [], out = J.filter(j => j.k === 'help'), mem = J.filter(j => j.k === 'mem'), more = b.b.gpu.length > a.b.gpu.length, nw = (b.notes || []).filter(n => !(a.notes || []).includes(n))[0], L = [];
  if (more && out.length) { const t = crewUp(b.b).brand, o = [...new Set(out.map(j => j.p.brand))]; L.push(`${andL([t, ...o])} can’t train together. The ${t} side trains${up > .006 ? '' : ' as before'} with its ${fmtGB(J.filter(j => j.k !== 'help').reduce((q, j) => q + j.p.vram, 0))}, and the ${andL(out.map(j => shortN(j.p)))} ${out.length > 1 ? 'help' : 'helps'} with chat and renting.`); }
  else if (more && mem.length) L.push(`The ${andL(mem.map(j => shortN(j.p)))} would hold the faster card${b.b.gpu.length - mem.length > 1 ? 's' : ''} back in training, so it only lends its memory.`);
  else if (more && up > .006) L.push(`${b.b.gpu.length} cards share the training, so models finish sooner.`);
  if (nw) L.push(nw + '.'); return L.join(' ');
}
const spf = v => v < 1 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v) + '', wf = v => kwf(v / 1000), degf = v => Math.round(v) + '°';
const dayf = v => (v < 0 ? '−' : '') + '$' + (Math.abs(v) < 10 ? Math.abs(v).toFixed(2) : Math.round(Math.abs(v)).toLocaleString());
function cmpHTML(a, b, t = 'Before and after') { const cpu = Math.abs(b.C - a.C) > Math.abs(b.T - a.T) + .4; return `<div class="bfa"><h4>${t}</h4><div class="bfs">${pctTile('Training', a.s, b.s, spf)}${pctTile('Chat replies', a.v, b.v, spf)}${deltaTile('GPU memory', a.gb, b.gb, fmtGB, true, .01)}${cpu ? deltaTile('CPU heat', a.C, b.C, degf, false, .6) : deltaTile('GPU heat', a.T, b.T, degf, false, .6)}${deltaTile('Power', a.W, b.W, wf, false, 1.5)}${deltaTile('A day, rented', a.day, b.day, dayf, true, .015)}</div>${(s => s ? `<p>${s}</p>` : '')(gainSay(a, b))}</div>`; }
// how a finished build does right now, with nothing to compare it to
const nowHTML = (a, tight) => `<div class="bfa"><h4>How it runs now</h4><div class="bfs">${[['Training', spf(a.s)], ['Chat replies', spf(a.v)], ['GPU memory', fmtGB(a.gb)], ['GPU heat', degf(a.T)], ['Power', wf(a.W)], ['A day, rented', dayf(a.day)]].map(([l, v]) => `<div class="bft"><small>${l}</small><b>${v}</b></div>`).join('')}</div>${a.b.gpu.length > 1 ? tight ? jobFold(a.b) : jobList(a.b) : ''}</div>`;
// a few words for the parts tray, so you can compare cards before picking one
function trayGain(b, x) { if (!full8(b)) return ''; const n = withPart(b, x); const a = rigStats(b, S.benchKeep || {}), z = rigStats(n, S.benchKeep || {}), s = z.s / Math.max(.001, a.s) - 1, v = z.v / Math.max(.001, a.v) - 1, t = q => q >= 1.5 ? `${(q + 1).toFixed(1)}x as fast` : `${Math.round(Math.abs(q) * 100)}% ${q > 0 ? 'faster' : 'slower'}`; return Math.abs(s) > .01 ? `<em class="${s > 0 ? 'up' : 'dn'}">Trains ${t(s)}</em>` : Math.abs(v) > .01 ? `<em class="${v > 0 ? 'up' : 'dn'}">Chats ${t(v)}</em>` : '<em>Same speed</em>'; }
// what a build turns into with one more part, or with a part traded in
const withPart = (b, it) => { const k = P[it.id].kind, many = MANY.includes(k), out = swapOf(b, it) || []; if (k === 'fan') { const q = pullFans(b, out); return { ...q, fan: [...q.fan, it] }; } return many ? { ...b, ...setB(b, k, [...inB(b, k).filter(x => !out.includes(x)), it]) } : { ...b, [k]: k === 'cooler' && !it.tim && b.cooler && b.cooler.tim ? { ...it, tim: b.cooler.tim } : it }; };
// the PC you'd most likely put this part in: whichever gains the most from it
function bestHome(id) {
  const p = P[id]; if (!p || !['gpu', 'cpu', 'cooler', 'ram', 'fan', 'psu', 'storage'].includes(p.kind)) return null; const it = { id, uid: -1, wear: 0 }; let best = null;
  for (const m of S.machines) { if (!m.parts || !full8(m.parts)) continue; const n = withPart(m.parts, it); if (fitErrorAll(n, it)) continue; const a = rigStats(m.parts, m), b = rigStats(n, m), g = (b.s - a.s) / Math.max(.05, a.s) + (a.T - b.T) * .004; if (!best || g > best.g) best = { m, a, b, g, tight: peakDraw(n) > P[n.psu.id].w }; } return best;
}
const fitErrorAll = (n, it) => { const k = P[it.id].kind; return fitError({ ...n, ...setB(n, k, inB(n, k).filter(x => x !== it)) }, it); };
const fitCard = id => { const h = bestHome(id); if (!h) return ''; const same = Math.abs(h.b.s - h.a.s) < .005 && Math.abs(h.a.T - h.b.T) < .6 && h.a.gb === h.b.gb; return `<div class="bfaw">${same ? `<p class="hint">It fits in ${esc(h.m.name)}, but wouldn’t change much.</p>` : cmpHTML(h.a, h.b, `If you put it in ${esc(h.m.name)}`)}${h.tight ? '<p class="neg">That PC would need a stronger power supply first.</p>' : ''}</div>`; };
// a short note after moving a machine
const moveNote = (m, f) => { const a = hotTemp(m), p = S.room; f(); bump(); const b = hotTemp(m), d = b - a; void p; return Math.abs(d) < .7 ? '' : `${m.name} would run at ${Math.round(b)}°C there, ${Math.round(Math.abs(d)) || 1}°C ${d < 0 ? 'cooler' : 'warmer'} than before.`; };
// how hot this machine would run on another spot
function seatTemp(m, k, l) { const o = l.by[k], a = m.at, z = o && o.at; if (k !== a) { m.at = k; if (o && o !== m) o.at = a; } bump(); const T = hotTemp(m); m.at = a; if (o && o !== m) o.at = z; bump(); return T; }
