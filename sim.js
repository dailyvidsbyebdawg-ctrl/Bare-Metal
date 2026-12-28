// All rules live here and never touch the page, so the balance can be tested on its own.
if (typeof module !== 'undefined') { Object.assign(globalThis, require('./data.js')); require('./variants.js'); }
let S = null;
let emit = () => {};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lg = Math.log10;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const place = () => PLACES[S.place];
const has = t => S.tech.includes(t);
const uid = () => ++S.uid;

function newState() {
  S = { v: 1, pv: 2, pw2: 1, furn: [], stock: null, contracts: [], job: null, tanks: [], book: {}, fdeco: {}, fishId: 0, games: ['snake', 'stack'], gm: {}, uid: 1, day: 1.33, cash: 460, place: 0, inv: [], orders: [], listings: [], listDay: -1, machines: [starterDesk()],
    pw: 0, cl: 0, net: 0, tripped: false, overT: 0, room: 22, out: 18, tech: [], ins: 0, data: ['crawl-s'], models: [], live: {}, run: null,
    rep: 1, hype: 1, gigDay: -9, gigN: 0, event: null, nextEvent: 6, fx: {}, hist: [], today: 0, lastDay: 1, done: {}, tech_staff: false,
    stat: { earned: 0, runs: 0, best: 0 }, lastRent: 1, broke: 0 };
  S.inv.push({ uid: uid(), id: 'mx4-4', wear: 0, g: 1.4 }); // half a tube from the last time you did this
  refreshListings(); S.news = [[1.3, 'Computer parts are sold out nearly everywhere. Factories are closed, ships are late, and the whole world needed a new PC in the same month.'], [1.2, 'The stay-at-home order is extended again. Offices, gyms and schools stay closed. Groceries can be left at your door.'], [1.1, 'Lonely and bored, people are talking to chatbots more than ever. Whoever builds a good one could do very well.']];
  return S;
}
// saves from the first version had five buildings; line them up with the longer list
function migrate(s) {
  if (!s.pv) { s.place = [0, 2, 4, 5, 7][s.place] || 0; s.pv = 2; s.listDay = -1; s.listings = []; s.contracts = []; s.won = 0; s.updated = 1; }
  s.net = Math.min(s.net, NETS.length - 1); return s;
}

// saves from before machines could multitask: one mode becomes a set of jobs, and the desktop joins the machines
function modernize(s) {
  s.catOn = 0; if (!s.pw2) { s.pw2 = 1; const k = { 0: [0, 0, 7.2], 1: [0, 0, 10.5], 2: [0, 0, 24] }[s.place]; if (k && k[s.pw]) s.kwKeep = [s.place, k[s.pw]]; } // wiring you already paid for keeps its old rating
  for (const m of s.machines) { if (!m.jobs) { m.jobs = noJobs(); if (m.mode === 'serve') m.jobs.serve = m.model ? [m.model] : []; else m.jobs[m.mode === 'train' ? 'train' : 'rent'] = 1; delete m.mode; delete m.model; } m.dust ||= 0; if (m.parts) m.parts.fan ||= []; }
  if (s.bench) s.bench.fan ||= []; if (!s.machines.some(m => m.desk) && !s.benchDesk && s.desk !== null) { const d = starterDesk(); if (s.desk) { d.parts = s.desk.parts; d.parts.fan ||= []; } if (s.machines.length) d.jobs = noJobs(); s.machines.unshift(d); } delete s.desk; return s;
}

/* ---------- facility ---------- */
const supplyKw = () => Math.max(S.pw ? place().power[S.pw - 1].kw : place().kw, S.kwKeep && S.kwKeep[0] === S.place ? S.kwKeep[1] : 0);
const coolers = () => place().cool.slice(0, S.cl);
const acMax = () => coolers().reduce((a, c) => a + c.ac, place().ac0 || 0);
const condNow = () => place().cond + coolers().reduce((a, c) => a + (c.cond || 0), 0);
const hasLiquid = () => coolers().some(c => c.liquid);

/* ---------- jobs: one machine can train, serve, rent and run a game at the same time ---------- */
// Everything that depends on who is doing what is worked out once per tick and remembered in MEM.
let MEM = new Map(); const bump = () => { MEM.clear(); }, memo = (k, f) => { let v = MEM.get(k); if (v === undefined) MEM.set(k, v = f()); return v; };
const noJobs = () => ({ train: 0, rent: 0, serve: [] });
const TRAIN_LOAD = .7; // training leaves gaps while it waits on data, so it keeps a GPU about 70% busy
let deskGame = null; // { gu, v } while you play a game on your desktop
const deskM = () => S.machines.find(m => m.desk);
function setJob(m, k, v) {
  m.on = true; if (k === 'serve') { const L = m.jobs.serve; if (L.includes(v)) m.jobs.serve = L.filter(x => x !== v); else L.push(v); } else m.jobs[k] = m.jobs[k] ? 0 : 1; bump();
}
const hungry = () => liveModels().slice().sort((a, b) => (serveInfo(b).dem - serveInfo(b).inc) - (serveInfo(a).dem - serveInfo(a).inc))[0]; // the released model losing the most money to slow servers
const servers = id => memo('sp' + id, () => { const x = modelById(id), ms = S.machines.filter(m => running(m) && m.jobs.serve.includes(id)), need = x ? serveVram(x) : 0, v = ms.map(m => rawSpeed(m).srv), solo = ms.every(m => vramOf(m) >= need), vram = ms.reduce((a, m) => a + vramOf(m), 0); return { ms, need, vram, base: Math.max(1e-6, ...v, v.reduce((a, q) => a + q, 0) * (solo ? 1 : netEff(ms.length))) }; });
const trainers = () => memo('tp', () => { const ms = S.machines.filter(m => running(m) && m.jobs.train); return { ms, vram: ms.reduce((a, m) => a + trainMem(m), 0) }; });
// what a machine is doing, how much of the GPU each job wants, and what that does to its speed
function loadPlan(m) {
  return memo(m, () => {
    const o = { items: [], total: 0, vram: 0, share: 1, spill: 1, load: .12 }, V = vramOf(m); if (!running(m)) return Object.assign(o, { load: 0 }); const solo = m.desk && deskGame && S.gamePause;
    if (m.jobs.train && !solo) { const r = S.run, live = r && !r.paused; o.items.push({ k: 'train', name: r ? r.d.name : '', want: r ? live ? TRAIN_LOAD * trainPart(m) : .05 : 0, vram: r ? Math.min(V, trainVram(r.d).total * trainMem(m) / Math.max(1, trainers().vram)) : 0 }); }
    if (!solo) for (const id of m.jobs.serve) { const x = modelById(id); if (!x) continue; const p = servers(id), can = p.vram >= p.need; o.items.push({ k: 'serve', id, name: x.name, want: can ? Math.max(.04, clamp(serveNeed(x) / p.base, 0, 1)) : .1, vram: V >= p.need ? p.need : Math.min(V, p.need * V / Math.max(1, p.vram)) }); }
    if (m.desk && deskGame) o.items.push({ k: 'game', name: 'Your game', want: deskGame.gu, vram: deskGame.v });
    for (const i of o.items) { o.total += i.want; o.vram += i.vram; o.load += { train: .88 / TRAIN_LOAD, serve: .72, game: .85 }[i.k] * i.want; }
    const busy = o.total > .001; if (o.total > 1) o.share = .94 / o.total; if (o.vram > V + .01) o.spill = .7 * Math.pow(V / o.vram, 1.6);
    // renting only sells what the other jobs leave over, so it never slows them down
    if (m.jobs.rent && !solo) { const left = Math.max(0, 1 - o.total), w = V - o.vram >= V * .2 ? Math.min(.8, left) : 0; o.items.push({ k: 'rent', name: 'Strangers', want: w, vram: 0, pay: w / .8 * (busy ? .6 : 1) }); o.total += w; o.load += .68 * w / .8; }
    for (const i of o.items) i.eff = i.k === 'rent' ? i.pay : i.k === 'serve' ? (o.total > 1 ? i.want * o.share : 1) * o.spill : o.share * o.spill; // serve: how much of the machine it can use
    o.load = Math.min(1, o.load); return o;
  });
}
const jobEff = (m, k, id) => { const i = loadPlan(m).items.find(x => x.k === k && (k !== 'serve' || x.id === id)); return i ? i.eff : 0; };
// before a run starts, estimate how much of the machine training would get next to its other jobs
const trainEff = m => { if (S.run && m.jobs.train && running(m)) return jobEff(m, 'train'); const t = TRAIN_LOAD * trainPart(m) + loadPlan(m).items.reduce((a, i) => a + (i.k === 'serve' ? i.want : 0), 0); return t > 1 ? .94 / t : 1; };
// a PC has a first drive (storage) and any number of extra ones (drives), as long as the board has somewhere to plug them in
const drivesOf = b => [b.storage, ...(b.drives || [])].filter(Boolean);
// the parts of one kind in a build, and the same build with that list changed
const inB = (b, k) => k === 'storage' ? drivesOf(b) : Array.isArray(b[k]) ? b[k] : b[k] ? [b[k]] : [], setB = (b, k, L) => k === 'storage' ? { storage: L[0] || null, drives: L.slice(1) } : { [k]: Array.isArray(b[k]) ? L : L[0] || null };
const drvW = b => drivesOf(b).slice(1).reduce((a, x) => a + P[x.id].dw, 0), drvGb = b => drivesOf(b).reduce((a, x) => a + P[x.id].gb, 0), drvLike = (b, p) => drivesOf(b).filter(x => P[x.id].nvme === p.nvme);
// how fast a PC can read what it's training on. The data fills your fastest drive first, and what doesn't fit is read from the next one at that drive's speed
function feedOf(b) {
  const L = drivesOf(b).map(x => P[x.id]).sort((a, b) => b.rd - a.rd); if (L.length < 2 || !S.run) return { rd: L[0].rd, p: L[0], spill: 0 };
  let left = Math.min(S.run.d.tok * 4, 400000) / Math.max(1, trainers().ms.length), t = 0, all = left, last = L[0]; for (const p of L) { const n = Math.min(left, p.gb); if (n > 0) { t += n / p.rd; last = p; } left -= n; } if (left > 0) t += left / last.rd; return all > 0 ? { rd: all / t, p: last, spill: last !== L[0] ? 1 : 0 } : { rd: L[0].rd, p: L[0], spill: 0 };
}
// system memory: the fastest speed the board's CPUs are rated for, what the sticks really run at, and what that adds up to
const memTop = bd => memo('mt' + bd.id, () => Math.min(bd.mtm || 9999, bd.mem.startsWith('DDR4') ? 3200 : 9999, Math.max(...Object.values(P).filter(p => p.kind === 'cpu' && p.socket === bd.socket).map(p => p.mts)))), memLock = bd => bd.mem.includes('RDIMM') || ['H110', 'B250', 'H310', 'B365', 'B460'].includes(bd.chip);
const memRun = (bd, cpu, R) => { const s = Math.min(...R.map(r => P[r.id].mts)); return memLock(bd) ? Math.min(s, cpu ? Math.min(cpu.mts, memTop(bd)) : memTop(bd)) : s; }, memCh = (bd, cpu, n) => Math.min(bd.ch, cpu ? cpu.ch : bd.ch, n), CHN = n => ({ 1: 'Single', 2: 'Dual', 3: 'Triple', 4: 'Quad', 6: '6', 8: '8', 12: '12' }[n] || n) + (n > 4 ? ' channels' : ' channel'), gbs = v => `${v < 100 ? +v.toFixed(1) : Math.round(v)} GB/s`;
const partsOf = q => [q.case, q.board, q.cpu, q.cooler, ...q.ram, ...q.gpu, q.psu, ...drivesOf(q), ...(q.fan || [])].filter(Boolean);
/* ---------- airflow ---------- */
// A case's own fans stay with it until you take them out. case.out lists the mounts you've emptied, and mt is the mount a fan of yours sits in
const stockFans = b => { const o = b.case.out || []; return P[b.case.id].inc.map((s, i) => ({ uid: 'sf' + i, id: 'stk' + s + (String(b.case.id).startsWith('p400a') ? 'l' : ''), stk: i, wear: b.case.wear || 0 })).filter(x => !o.includes(x.stk)); };
const pullFans = (b, L) => ({ ...b, fan: b.fan.filter(x => !L.includes(x)), case: { ...b.case, out: [...(b.case.out || []), ...L.filter(x => x.stk !== undefined).map(x => x.stk)] } });
function takeStock(b, x) { (b.case.out ||= []).push(x.stk); S.inv.push({ uid: uid(), id: x.id, wear: x.wear }); bump(); }
const mountMax = (c, i) => i < c.inc.length ? Math.max(c.fz, c.inc[i]) : c.fz;
function fanSpots(b) { const c = P[b.case.id], F = b.fan || [], free = [...(b.case.out || []), ...Array.from({ length: c.fx }, (_, i) => c.inc.length + i)], at = F.map(x => { const i = free.indexOf(x.mt); return i < 0 ? -1 : free.splice(i, 1)[0]; }); F.forEach((x, j) => { if (at[j] >= 0) return; let i = free.findIndex(k => k >= c.inc.length); if (i < 0) i = 0; at[j] = free.length ? free.splice(i, 1)[0] : -1; }); return { at, free }; }
const fanSpot = (b, it) => { const c = P[b.case.id], fr = fanSpots(b).free, ok = i => mountMax(c, i) >= P[it.id].size; return fr.includes(it.mt) && ok(it.mt) ? it.mt : fr.find(ok); };
const flowOf = b => { const c = P[b.case.id], tight = c.fr === 'solid' || c.fr === 'glass'; return (c.shape === 'tower' ? stockFans(b).reduce((a, x) => a + 45 * (c.inc[x.stk] / 120) ** 2, 0) : c.cfm0) + (b.fan || []).reduce((a, x) => { const p = P[x.id]; return a + p.cfm * (tight && !p.stk ? clamp(.7 + .07 * p.mm, .7, 1.05) : 1); }, 0); };
const airOf = b => { const c = P[b.case.id]; return c.air * (b.case.dent ? 1.06 : 1) * clamp(Math.pow((Math.max(90 * (c.cfm0 ? 0 : 1), c.cfm0) + 25) / (flowOf(b) + 25), .28), .6, 1.6); };
const noiseOf = m => { if (m.sys) return 78; const l = loadOf(m), b = m.parts, d = [P[b.cooler.id].dba - 6 + 6 * l - 1.5 * timK(b), ...stockFans(b).map(() => 24), ...(b.fan || []).map(x => P[x.id].dba), ...b.gpu.map(x => P[x.id].passive ? 0 : 24 + 14 * l + (P[x.id].db || 0) + (x.sick && x.sick.k === 'rattle' ? 7 + 5 * x.sick.s : 0)), ...(b.cooler.sick ? [38 + 6 * b.cooler.sick.s] : [])]; if (P[b.case.id].shape === 'server') d.push(68); return 10 * lg(d.reduce((a, x) => a + 10 ** (x / 10), 0)); };

/* ---------- machines ---------- */
const gpusOf = m => m.sys ? Array(P[m.sys].n).fill(0) : m.parts.gpu.map(g => P[g.id]);
const vramOf = m => m.sys ? P[m.sys].vram : m.parts.gpu.filter(g => !g.dead).reduce((a, g) => a + P[g.id].vram, 0);
const cardsOf = m => m.sys ? P[m.sys].n : m.parts.gpu.length;
// Cards only train together when they speak the same language: CUDA for NVIDIA, ROCm for AMD, oneAPI for Intel.
// The strongest team in the PC does the training. Slower cards from the same brand join in only when they help, but always lend their memory.
const crewOf = m => m.sys ? null : m.id ? memo('cw' + m.id, () => crewUp(m.parts)) : crewUp(m.parts);
const trainMem = m => { if (m.sys || S.run && S.run.old) return vramOf(m); const c = crewOf(m); return m.parts.gpu.reduce((a, g) => a + (!g.dead && P[g.id].brand === c.brand ? P[g.id].vram : 0), 0); };
const trainPart = m => { const r = m.sys ? 0 : rawSpeed(m); return r && r.r > r.s ? r.s / r.r : 1; }; // how much of the PC's muscle a training run ties up
const genOf = m => { if (m.sys) return P[m.sys].gen; const c = crewOf(m); return c.ix.length ? Math.min(...c.ix.map(i => P[m.parts.gpu[i].id].gen)) : Math.min(...m.parts.gpu.map(g => P[g.id].gen)); };
/* ---------- tuning: every chip is a little different ---------- */
// m.oc and m.mem are clock offsets in %, m.uv is how far the voltage is lowered in %, m.limit is the power limit
const lotto = (x, k) => { let h = Math.imul((x.uid | 0) * 7 + k * 101 + 13, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const tuneOf = m => { const oc = (m.oc || 0) / 100, uv = (m.uv || 0) / 100, mem = (m.mem || 0) / 100, want = (1 + oc) * (1 - uv) ** 2, p = Math.min(m.limit, want), core = (1 + oc) * (p < want ? Math.pow(p / want, .42) : 1); return { p, core, s: core * (1 + mem * .2), srv: Math.sqrt(core * (1 + mem)) * Math.sqrt(core) }; };
// x.paste = how worn the card was when it got new paste, x.pq = how well that went. Heat from old paste builds up again slowly.
const pasteWear = x => x.paste === undefined ? x.wear : Math.min(x.wear, Math.max(0, x.wear - x.paste) * 1.5 + x.wear * (1 - x.pq) * .5);
const dustRate = m => (m.neat > S.day ? .25 : 1) * (typeof bookOn === 'function' && bookOn('dust') ? .5 : 1) * (typeof wallFans === 'function' ? 1 + .12 * wallFans('airvent').length : 1); // outside air brings dust in with it
const headroom = (m, T) => m.sys ? { core: 99, mem: 99 } : m.parts.gpu.reduce((a, x) => ({ core: Math.min(a.core, 4 + (P[x.id].hr || 0) + 11 * lotto(x, 1) - 4 * x.wear - (m.uv || 0) * .9 - Math.max(0, T - 70) * .15), mem: Math.min(a.mem, 6 + 16 * lotto(x, 2) - 3 * x.wear) }), { core: 99, mem: 99 });
const unstable = (m, T) => { const h = headroom(m, T); return { core: Math.max(0, (m.oc || 0) - h.core), mem: Math.max(0, (m.mem || 0) - h.mem) }; };
const chipGrade = x => { const l = lotto(x, 1); return l > .9 ? 'S' : l > .68 ? 'A' : l > .36 ? 'B' : l > .12 ? 'C' : 'D'; };
function gpuTemp(m, full) { return gpuTemp0(m, full) + (typeof airAt === 'function' && (full ? m.id && m.on : running(m)) ? airAt(m) : 0); }
// how much heat each kind of card cooler was built for, in watts
const CARDW = { mini: 95, blower: 175, dual: 195, pro: 235, server: 290, triple: 330, fe: 430 };
const heatK = p => clamp(.62 + .38 * p.tdp / (p.look ? [0, 115, 215, 350][p.look.fans] || 210 : CARDW[p.style] || 230), .7, 1.32);
function gpuTemp0(m, full) {
  if (m.sys) return S.room + (P[m.sys].liquid ? 34 : 44) * tuneOf(m).p * (full ? 1 : clamp(loadOf(m) + .15, .25, 1));
  const c = P[m.parts.case.id], g = m.parts.gpu, load = full ? 1 : m.on ? loadOf(m) : 0, air = airOf(m.parts);
  const hot = g.some(x => P[x.id].passive) && c.shape !== 'server' ? 26 : 0;
  const wear = g.reduce((a, x) => a + pasteWear(x), 0) / g.length;
  const rise = 44 * g.reduce((a, x) => a + heatK(P[x.id]), 0) / g.length, rat = Math.max(0, ...g.map(x => x.sick && x.sick.k === 'rattle' ? 5 + 9 * x.sick.s : 0));
  return S.room + rat * load + (6 + (rise + hot + wear * 8 + m.dust * 12) * tuneOf(m).p * air * g.reduce((a, x) => a + (P[x.id].cool || 1), 0) / g.length * (1 + .05 * (g.length - 1))) * load + (S.catOn === m.id ? 2 : 0) - (S.crew && hasPerk('cable') ? 2 : 0);
}
const loadOf = m => loadPlan(m).load;
function wattsDc(m, l = loadOf(m), lim = tuneOf(m).p) { const cpu = P[m.parts.cpu.id].tdp, g = m.parts.gpu.reduce((a, x) => a + P[x.id].tdp, 0); return 45 + cpu * (P[m.parts.cpu.id].ec ? .1 + .43 * l : .15 + .4 * l) + g * (.06 + .94 * l * lim) + m.parts.ram.length * 4 + drvW(m.parts) + (m.parts.fan || []).reduce((a, x) => a + P[x.id].rpm / 1000 * 1.2, 0); }
function wattsOf(m, peak) {
  const l = peak ? 1 : loadOf(m), lim = peak ? Math.max(1, tuneOf(m).p) : tuneOf(m).p;
  if (m.sys) return P[m.sys].tdp * (.15 + .85 * l * lim);
  const dc = wattsDc(m, l, lim);
  return dc / psuEff(P[m.parts.psu.id], dc);
}
// rated efficiency is at half load. It sags a little when it's flat out and more when it's barely working
const psuEff = (p, dc) => { const r = dc / p.w; return p.eff - (r > .5 ? .03 * ((r - .5) / .5) ** 2 : .022 * ((.5 - r) / .3) ** 2); };
const psuLoad = m => m.sys ? 0 : wattsDc(m) / P[m.parts.psu.id].w;
const peakDraw = parts => 60 + drvW(parts) + (parts.cpu ? P[parts.cpu.id].tdp : 0) + parts.gpu.reduce((a, x) => a + P[x.id].tdp, 0);
function throttle(m) { const t = gpuTemp(m); return t > 83 ? clamp(1 - (t - 83) * .035, .3, 1) : 1; }
// answering people mostly means streaming the whole model out of memory for every word, so bandwidth counts most
const srvSpeed = p => Math.pow(p.spd, .3) * Math.pow(p.bw / 192.2, .7);
/* ---------- PCIe: how many lanes each card really gets ---------- */
const PCGB = { 1: .25, 2: .5, 3: 1, 4: 2, 5: 4 }; // GB/s for one lane
function lanesOf(bd, cpu, n) {
  if (bd.slots >= 8) return Array(n).fill(16); // server boards with a switch or two CPUs behind the slots
  if (cpu.lanes <= 28) return (/^[ABH]/.test(bd.chip) || bd.id === 'z790p' ? [16, 4, 4, 4] : [8, 8, 4, 4]).slice(0, n).map((x, i) => n < 2 ? 16 : x); // desktop CPUs have 16 lanes for cards. Cheap boards hang the second slot off the chipset
  const L = Array(n).fill(16); let i = n - 1, t = n * 16; while (t > cpu.lanes && i >= 0) { L[i] = 8; t -= 8; i--; } return L;
}
function linksOf(b) { const bd = P[b.board.id], cpu = P[b.cpu.id]; return lanesOf(bd, cpu, b.gpu.length).map((n, i) => { const p = P[b.gpu[i].id], [g, x] = String(p.pcie).split(' x'), l = Math.min(n, +x || 16), gen = Math.min(bd.pcie, Math.floor(+g) || 3); return { l, gen, gb: l * PCGB[gen], need: p.spd }; }); }
// cards training together swap results after every step, so the slowest link holds everyone up. Faster cards need faster links
const linkF = (b, ix) => { if (!b.gpu.length) return 1; let L = linksOf(b); if (ix) L = L.filter((x, i) => ix.includes(i)); const w = Math.max(...L.map(x => x.need / x.gb)); return 1 / (1 + w * (L.length > 1 ? .13 : .015)); };
const vendor = b => b === 'NVIDIA' ? 1 : has('rocm') ? .95 : .6;
// how well a set of cards in one PC works together
function teamF(b, ix) {
  const g = ix.map(i => P[b.gpu[i].id]), cores = P[b.cpu.id].fc, ram = b.ram.reduce((a, r) => a + P[r.id].gb, 0), mem = g.reduce((a, p) => a + p.vram, 0);
  const cf = cores < g.length * 3 ? .85 : 1, rf = ram < mem ? .88 : 1, lf = linkF(b, ix), v = vendor(g[0].brand);
  return { ix, cf, rf, lf, brand: g[0].brand, s: g.reduce((a, p) => a + p.spd, 0) * v * cf * rf * lf, srv: g.reduce((a, p) => a + srvSpeed(p), 0) * v * cf * rf * (g.length > 1 ? lf ** .4 : lf), gen: Math.min(...g.map(p => p.gen)) };
}
function crewUp(b) {
  const by = {}; b.gpu.forEach((x, i) => (by[P[x.id].brand] ||= []).push(i)); const teams = [];
  for (const k in by) { const L = by[k].sort((p, q) => P[b.gpu[q].id].spd - P[b.gpu[p].id].spd); let s = null, v = 0; for (let n = 1; n <= L.length; n++) { const t = teamF(b, L.slice(0, n)), w = t.s * (t.gen >= 4 && has('fp8') ? 1.35 : 1); if (!s || w > s.w) s = { ...t, w }; v = Math.max(v, t.srv); } teams.push({ ...s, srv: v, all: L }); }
  teams.sort((p, q) => q.s - p.s); const t = teams[0] || { ix: [], cf: 1, rf: 1, lf: 1, s: 0, srv: 0, all: [] };
  return { ...t, n: teams.length, r: teams.reduce((a, x) => a + x.s, 0), srv: Math.max(0, ...teams.map(x => x.srv), teams.length > 1 ? teams.reduce((a, x) => a + x.srv, 0) * .85 : 0) };
}
const andL = L => L.length < 2 ? L.join('') : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1];
// what each card in a PC ends up doing, in plain words
function cardJobs(b) { const c = crewUp(b), L = linksOf(b); return b.gpu.map((x, i) => ({ x, p: P[x.id], l: L[i].l, k: c.ix.includes(i) ? 'train' : c.all.includes(i) ? 'mem' : 'help' })); }
const bwOf = m => m.sys ? P[m.sys].bw : m.parts.gpu.reduce((a, x) => a + P[x.id].bw, 0);
// Training leans on compute. Serving leans on compute and memory bandwidth together.
// Returns s (training speed), srv (serving speed) and everything that holds the machine back.
function machineSpeed(m) {
  const b = rawSpeed(m), t = throttle(m), k = t, q = tuneOf(m); return { s: b.s * k * q.s, r: b.r * k * q.s, srv: b.srv * k * q.srv, notes: t < 1 ? [...b.notes, `GPUs at ${Math.round(gpuTemp(m))}°C, throttled to ${Math.round(t * 100)}%`] : b.notes };
}
const rawSpeed = m => m.parts && !m.id ? rawSpeed0(m) : memo('r' + m.id, () => rawSpeed0(m));
function rawSpeed0(m) {
  let raw = 0, srv = 0, all = 0, f = 1; const notes = [];
  if (m.sys) { const p = P[m.sys]; raw = all = p.spd * vendor(p.brand); srv = srvSpeed(p) * vendor(p.brand); }
  else {
    const g = m.parts.gpu, bd = P[m.parts.board.id], cpu = P[m.parts.cpu.id], st = feedOf(m.parts);
    { const sk = Math.max(0, ...drivesOf(m.parts).map(x => x.sick ? x.sick.s : 0)); if (sk) f *= 1 - .22 * sk; if (sk) notes.push('A drive is retrying bad reads, so everything waits on it'); }
    const c = crewUp(m.parts), n = c.ix.length; raw = c.s; srv = c.srv; all = c.r;
    if (!has('rocm') && g.some(x => P[x.id].brand !== 'NVIDIA')) notes.push('AMD and Intel cards run at 60% speed until you research the ROCm port');
    if (c.cf < 1) notes.push(`CPU can’t feed the GPUs: ${cpu.ec ? `${cpu.pc} P-cores and ${cpu.ec} E-cores work like ${+cpu.fc.toFixed(1)} full ones` : `${cpu.cores} cores`} for ${n} card${n > 1 ? 's' : ''}, 3 each is the target`);
    { const T = cpuHot(m), k = cpuSlow(T); if (k < .995) { f *= k; notes.push(`CPU hits ${Math.round(Math.min(T, 100))}°C and slows down ${Math.max(1, Math.round((1 - k) * 100))}%. ${P[m.parts.cooler.id].w < cpu.tdp ? 'It needs a bigger cooler' : 'More airflow, less dust or better paste would help'}`); } } f *= 1 + .015 * timK(m.parts);
    const ram = m.parts.ram.reduce((a, r) => a + P[r.id].gb, 0), ch = Math.min(bd.ch, cpu.ch);
    if (c.rf < 1) notes.push(`System RAM (${ram} GB) is below VRAM (${c.ix.reduce((a, i) => a + P[g[i].id].vram, 0)} GB): slow checkpoint loads`);
    if (m.parts.ram.length < Math.min(ch, 4)) { f *= .97; notes.push(`Only ${m.parts.ram.length} of ${ch} memory channels filled`); }
    if (st.rd < 300 && raw > 2) { f *= .88; notes.push(st.spill ? `Some of the training data sits on the slower ${st.p.hdd ? 'hard drive' : 'drive'}, so the GPUs wait on it` : `Hard drive reads at ${Math.round(st.rd)} MB/s, so the GPUs wait on data`); } else if (st.rd < 1000 && raw > 12) { f *= .93; notes.push(st.spill ? `Some of the training data sits on the slower ${st.p.hdd ? 'hard drive' : 'SATA drive'}. A bigger NVMe drive would keep up` : `SATA drive reads at ${Math.round(st.rd)} MB/s. NVMe would keep up`); }
    { const lf = c.lf; if (n > 1) { const L = linksOf(m.parts).filter((x, i) => c.ix.includes(i)), lo = L.reduce((a, x) => x.gb < a.gb ? x : a); if (lf < .93) notes.push(`${L.filter(x => x.gb === lo.gb).length > 1 ? 'Each card only gets' : 'One card only gets'} ${lo.l} PCIe lanes on this board, which costs ${Math.round((1 - lf) * 100)}% when they work together`); } }
  }
  f *= has('flash') ? 1.25 : 1;
  return { s: raw * f, r: all * f, srv: srv * f * (has('batching') ? 1.4 : 1) * (has('spec') ? 1.45 : 1), notes };
}
const running = m => m.on && !m.broken && !dark() && !(m.crash > S.day) && !(S.ckoff && S.ckoff.length && ckOff(m));
const poolOf = (k, id) => k === 'train' ? trainers().ms : k === 'serve' ? servers(id).ms : S.machines.filter(m => running(m) && m.jobs[k]);
function netEff(n) { if (n < 2) return 1; const e = NETS[S.net].eff; return has('zero') ? e + (1 - e) / 3 : e; }
// need = VRAM for one copy when serving. Machines that each hold a full copy don't talk to each other.
function pool(ms, need, id) {
  const k = need === undefined ? 's' : 'srv', mem = need === undefined ? trainMem : vramOf, v = ms.map(m => machineSpeed(m)[k] * (id !== undefined ? jobEff(m, 'serve', id) : trainEff(m))), sum = v.reduce((a, x) => a + x, 0), solo = need !== undefined && ms.every(m => vramOf(m) >= need);
  return { n: ms.length, s: Math.max(0, ...v, sum * (solo ? 1 : netEff(ms.length))), vram: ms.reduce((a, m) => a + mem(m), 0),
    gen: ms.length ? Math.min(...ms.map(genOf)) : 0, gb: ms.reduce((a, m) => a + (m.sys ? P[m.sys].gb : drvGb(m.parts)), 0) };
}

/* ---------- compatibility ---------- */
/* ---------- thermal paste on the CPU ---------- */
// cooler.tim = { k: which paste, q: how well it went on }. No tim means a plain factory job, which counts as 0.
const timK = b => { const t = b && b.cooler && b.cooler.tim; return t && P[t.k] ? P[t.k].r * t.q - (1 - t.q) * 1.5 : 0; };
const cpuSize = c => ['sTR4', 'sTRX4', 'sWRX8', 'sTR5', 'SP3', 'SP5', 'LGA4677', 'LGA3647'].includes(c.socket) ? 2 : /^LGA(115|1200)/.test(c.socket) ? 0 : 1;
const pasteUse = (c, k) => [.17, .22, 1.1][cpuSize(c)] * (P[k].lm ? .5 : 1); // grams, from the makers' own "applications per tube"
const tubeLeft = x => x.id === 'packet' ? Infinity : x.g ?? P[x.id].g, tubes = () => S.inv.filter(x => P[x.id] && P[x.id].kind === 'paste' && tubeLeft(x) > .04), PACKET = { uid: 0, id: 'packet', wear: 0 };
function useTube(x, g) { if (x.id === 'packet') return; x.g = +Math.max(0, tubeLeft(x) - g).toFixed(3); if (x.g <= .04) S.inv = S.inv.filter(q => q !== x); }
// chips slow themselves down bit by bit past 90°C instead of dying
const cpuSlow = T => clamp(1 - Math.max(0, T - 90) * .011, .5, 1), cpuHot = m => cpuHeat(m, 1);
const cpuTemp = (m, full) => Math.min(100, cpuHeat(m, full));
function cpuHeat(m, full) { if (m.sys) return 0; const b = m.parts, c = P[b.cpu.id], l = full ? 1 : m.on ? .22 + .78 * loadOf(m) : 0; return (S.room + (b.cooler.sick ? 6 + 12 * b.cooler.sick.s : 0) + (5 + 7 * airOf(b) + c.tdp / P[b.cooler.id].w * 42 + (m.dust || 0) * 8 - timK(b) * (3 + c.tdp * .025)) * l); }
const emptyBuild = () => ({ case: null, board: null, cpu: null, cooler: null, ram: [], gpu: [], psu: null, storage: null, drives: [], fan: [] });
// returns '' when the part physically fits, otherwise the reason
function fitError(b, it) {
  const p = P[it.id], c = b.case && P[b.case.id], bd = b.board && P[b.board.id], cpu = b.cpu && P[b.cpu.id];
  if (p.kind !== 'case' && !c) return 'Put a case on the bench first.';
  if (['case', 'board', 'cpu', 'cooler', 'psu'].includes(p.kind) && b[p.kind]) return `There’s already a ${KINDS[p.kind].toLowerCase()} in there. Tap it to take it out.`;
  if (['cpu', 'cooler', 'ram', 'gpu', 'storage'].includes(p.kind) && !bd) return 'That needs a motherboard to plug into.';
  switch (p.kind) {
    case 'fan': { if (!c.fx) return 'This chassis has its own wall of fans. Nothing to add.'; if (!fanSpots(b).free.length) return `All ${c.inc.length + c.fx} fan mounts are taken. Take a fan out first.`; return fanSpot(b, it) !== undefined ? '' : `This case takes fans up to ${c.fz} mm. This one is ${p.size} mm.`; }
    case 'board': return c.forms.includes(p.form) ? '' : `${p.form} board won’t fit this case. It takes ${c.forms.join(' or ')}.`;
    case 'cpu': return p.socket === bd.socket ? '' : `Wrong socket. The CPU is ${p.socket}, the board is ${bd.socket}.`;
    case 'cooler': {
      if (!cpu) return 'Seat the CPU before the cooler.';
      const srv = SERVER_SOCKETS.includes(bd.socket);
      if ((p.cls === 'server') !== srv) return `This cooler doesn’t mount on ${bd.socket}.`;
      return p.h <= c.ch ? '' : `Cooler is ${p.h} mm tall, the case clears ${c.ch} mm.`;
    }
    case 'ram': if (p.mem !== bd.mem) return `Board takes ${bd.mem}. This stick is ${p.mem}.`; if (b.ram.length >= bd.dimms) return `All ${bd.dimms} memory slots are full.`; return b.ram.reduce((a, x) => a + P[x.id].gb, p.gb) <= bd.maxram ? '' : `The board tops out at ${bd.maxram} GB.`;
    case 'storage': { const n = drvLike(b, p).length; return n < (p.nvme ? bd.nv : bd.sata) ? '' : p.nvme ? bd.m2 + bd.u2 ? `${bd.nv > 1 ? `All ${bd.nv} NVMe slots are` : 'The one M.2 slot is'} full.` : 'This board has no M.2 slot, and the adapter card already holds one drive.' : `All ${bd.sata} SATA ports are taken.`; }
    case 'gpu': { const n = Math.min(bd.slots, c.gpus); if (b.gpu.length >= n) return bd.slots <= c.gpus ? `The board only has ${bd.slots} full-size slot${bd.slots > 1 ? 's' : ''}.` : `The case only has room for ${c.gpus} card${c.gpus > 1 ? 's' : ''}.`; return p.len <= c.len ? '' : `Card is ${p.len} mm long, the case clears ${c.len} mm.`; }
  }
  return '';
}
function missing(b) { return ['case', 'board', 'cpu', 'cooler', 'psu', 'storage'].filter(k => !b[k]).concat(b.ram.length ? [] : ['ram'], b.gpu.length ? [] : ['gpu']); }
// power-on self test. A dud part is found here.
function post(b) {
  const miss = missing(b);
  if (miss.length) return { ok: false, led: '--', msg: `Not ready. Missing: ${miss.map(k => KINDS[k].toLowerCase()).join(', ')}.` };
  const all = [b.psu, b.board, b.cpu, ...b.ram, ...b.gpu, ...drivesOf(b), b.cooler, ...(b.fan || [])];
  const bad = all.find(x => x.dud || x.dead);
  if (bad) {
    bad.dead = true; bad.dud = false; delete bad.sick;
    const k = P[bad.id].kind;
    const led = { psu: '', board: '00', cpu: '00', ram: '55', gpu: 'd6', storage: 'A2', cooler: 'E1', fan: 'E2' }[k];
    const sym = { psu: 'Nothing. Not even a fan twitch.', board: 'Lights come on, then the board sits there dead.', cpu: 'CPU debug light stays red.', ram: 'Three long beeps. Memory not detected.', gpu: 'It boots to a black screen with the VGA light on.', storage: 'Reaches the BIOS, but no drive shows up.', cooler: 'CPU fan error, instant shutdown.', fan: 'It runs, but one case fan just sits there.' }[k];
    return { ok: false, led: led || 'no light', msg: `${sym} The ${P[bad.id].name} is dead. Take it out and claim a refund from Spare parts.`, bad };
  }
  const need = peakDraw(b), w = P[b.psu.id].w;
  if (need > w) return { ok: false, led: 'OCP', msg: `It boots, then cuts out under load. This build can pull ${need} W and the power supply is rated for ${w} W.` };
  const m = { parts: b, limit: 1, dust: 0, jobs: noJobs(), on: true };
  const warn = machineSpeed(m).notes.filter(n => !n.startsWith('GPUs at'));
  if (b.gpu.some(g => P[g.id].passive) && P[b.case.id].shape !== 'server') warn.push('This card has no fans. Without a server chassis pushing air through it, it will run about 25°C hotter.');
  if (need / w > .88) warn.push(`The power supply is nearly maxed out. It’ll waste more power, run hot and wear out sooner`);
  if (airOf(b) > 1.3) warn.push('Almost no airflow in this case. Add a case fan or two, or the GPUs will cook');
  return { ok: true, led: 'AA', msg: `POST code AA. ${vramOf(m)} GB of VRAM online, ${need} W at full tilt.`, warn };
}
/* ---------- where rigs stand: floor spots, shelves you buy, and racks ---------- */
const furnOf = r => S.furn.filter(f => !!P[f.k].rack === !!r);
// every place a rig can stand. A shelf put on a floor spot takes that spot over.
const rigSlots = () => { const o = []; for (let i = 0; i < place().pads; i++) if (!S.furn.some(f => f.pad === i)) o.push({ k: 'f' + i, n: `Floor spot ${i + 1}` }); furnOf(0).forEach((f, j) => { const p = P[f.k], T = ['bottom', 'middle', 'top'], h = p.hold === 6 ? 3 : p.hold; for (let i = 0; i < p.hold; i++) o.push({ k: `s${f.uid}.${i}`, f, i, n: `${p.hold === 2 ? 'Stand' : 'Shelf'} ${j + 1}, ${p.hold === 6 ? (i < 3 ? 'left ' : 'right ') : ''}${h === 2 ? ['bottom', 'top'][i] : T[i % 3]}` }); }); return o; };
const rackCaps = () => [...Array(place().racks).fill(4), ...furnOf(1).map(f => P[f.k].hold)];
// biggest machines first, each into the first rack with room
function packRacks(us, caps = rackCaps()) { const b = caps.map(c => ({ c, u: 0, ms: [] })); let ok = true; for (const [u, m] of us.slice().sort((a, z) => z[0] - a[0])) { const r = b.find(r => r.u + u <= r.c); if (r) { r.ms.push([m, r.u]); r.u += u; } else ok = false; } return { ok, b }; }
const spotCap = t => t === 'pad' ? rigSlots().length : rackCaps().reduce((a, c) => a + c, 0);
const unitsOf = m => m.sys ? P[m.sys].u : 1;
const isRack = m => !!m.sys || P[m.parts.case.id].shape === 'server';
const seated = r => S.machines.filter(m => !m.desk && isRack(m) === r);
function spotsUsed(t) { return seated(t === 'rack').reduce((a, m) => a + unitsOf(m), 0); }
function canPlace(rack, u = 1) {
  if (rack) { const c = rackCaps(); if (packRacks([...seated(true).map(m => [unitsOf(m), m]), [u, null]], c).ok) return ''; return c.length ? u > 2 && !c.some(x => x >= u) ? 'That needs a full-height rack. Buy a 42U cabinet at Micro Hub.' : 'Your racks are full. Buy another rack at Micro Hub or pull something out.' : 'There’s no rack here. Buy one at Micro Hub, under Shelves.'; }
  return spotsUsed('pad') < spotCap('pad') ? '' : 'No free spot for another rig. Buy a shelf at Micro Hub, or take one apart.';
}
// remembers where each rig stands; new ones take the first free spot
function layoutSpots() { const L = rigSlots(), by = {}; const ms = seated(false), left = []; for (const m of ms) if (L.some(s => s.k === m.at) && !by[m.at]) by[m.at] = m; else left.push(m); for (const s of L) if (!by[s.k] && left.length) { const m = left.shift(); m.at = s.k; by[s.k] = m; } return { slots: L, by, rack: seated(true) }; }
function seatRig(m, k) { const l = layoutSpots(), o = l.by[k]; if (!l.slots.some(s => s.k === k)) return; if (o && o !== m) o.at = m.at; m.at = k; }
function sellFurn(u) { const f = S.furn.find(x => x.uid === u), p = f && P[f.k]; if (!f) return ''; const rest = S.furn.filter(x => x !== f), old = S.furn; S.furn = rest; const ok = p.rack ? packRacks(seated(true).map(m => [unitsOf(m), m])).ok : spotsUsed('pad') <= spotCap('pad'); if (!ok) { S.furn = old; return 'It’s still holding rigs you have nowhere else to put.'; } S.cash += Math.round(p.neu * .5); return ''; }
const addMachine = (b, name) => { const m = { id: uid(), name, parts: b, jobs: { ...noJobs(), rent: 1 }, on: true, broken: '', limit: 1, dust: 0 }; S.machines.push(m); bump(); return m; };
function dismantle(m) {
  if (m.sys) { S.cash += P[m.sys].neu * .55; }
  else S.inv.push(...partsOf(m.parts));
  S.machines = S.machines.filter(x => x !== m); bump();
}
const cloneCost = m => m.sys ? P[m.sys].neu : Math.round(partsOf(m.parts).reduce((a, x) => a + (P[x.id].neu || P[x.id].used * (P[x.id].kind === 'gpu' ? 1.35 : 1.25)), 0) * 1.1 * (S.crew && crewOn('build') ? 1 - Math.min(.14, .05 + .025 * boost('build')) - (hasPerk('bulk') ? .06 : 0) : 1));
function cloneMachine(m) {
  const c = cloneCost(m), e = canPlace(isRack(m), unitsOf(m)); if (e) return e; if (S.cash < c) return 'Not enough cash.';
  S.cash -= c; const mk = x => ({ uid: uid(), id: x.id, wear: 0, warranty: S.day + 40, ...(x.out ? { out: [...x.out] } : {}), ...(x.mt !== undefined ? { mt: x.mt } : {}) });
  const n = m.sys ? { id: uid(), sys: m.sys } : addMachine(Object.fromEntries(Object.entries(m.parts).map(([k, v]) => [k, Array.isArray(v) ? v.map(mk) : mk(v)])), '');
  if (m.sys) S.machines.push(n);
  Object.assign(n, { name: nextName(m.name), jobs: JSON.parse(JSON.stringify(m.jobs)), on: true, broken: '', limit: m.limit, dust: 0 }); bump();
  return '';
}
function nextName(n) { const b = n.replace(/ \d+$/, ''); let i = 2; while (S.machines.some(m => m.name === `${b} ${i}`)) i++; return `${b} ${i}`; }
function buySys(id) {
  const p = P[id], e = canPlace(true, p.u);
  if (!dealt(p)) return `Terra Tech wants to see a model score of ${p.deal} first.`; if (e) return e; if (p.liquid && !hasLiquid()) return 'This rack is liquid cooled. Install a liquid loop first.';
  if (S.cash < p.neu) return 'Not enough cash.';
  S.cash -= p.neu; S.machines.push({ id: uid(), sys: id, name: S.machines.some(m => m.name === p.name) ? nextName(p.name) : p.name, jobs: { ...noJobs(), rent: 1 }, on: true, broken: '', limit: 1, dust: 0 }); bump();
  return '';
}

/* ---------- market ---------- */
// Anything can turn up. How likely it is depends on how fast and efficient the part is next to your best model score.
const rareW = (p, q = S.stat.best) => p.deal > q || banned(p) ? 0 : (p.dq <= q ? Math.max(.12, Math.exp(-Math.max(0, q - p.dq - 28) / 18)) : Math.exp((q - p.dq) / 11)) * (p.deal ? .35 : 1);
const dealt = p => !banned(p) && (!p.deal || S.stat.best >= p.deal);
const SELLERS = ['pc_dave_82', 'gramps-attic', 'mining_exit_llc', 'silicon.sally', 'totally_legit_gpus', 'moving-sale-now', 'rackrescue', 'kernelpanic', 'ex_streamer_jay', 'surplus_annex', 'bitflip_barb', 'corp-refresh'];
// new game plus: each twist changes a few rules for one whole run. [name, what changes, the longer story]
const TWISTS = {
  none: ['Just like the first time', 'No changes. You’re only here for the company.', 'Everything is how you remember it.'],
  shelf: ['Full shelves', 'New and used parts cost a quarter less and stores stay stocked. Models earn a fifth less.', 'The factories reopened first. Everyone can get hardware now, so everyone’s building.'],
  sun: ['The long summer', 'It’s 7°C hotter outside and power costs half again as much. Efficient cards matter.', 'The heat wave started in May and nobody can find the off switch.'],
  scrap: ['Right to repair', 'No store sells new graphics cards. uBay has piles of dead ones, cheap, and used cards cost less.', 'Every new card on Earth is stuck on one ship. The ship is stuck too.'],
  under: ['Red team, blue team', 'You can’t get an NVIDIA card until a model scores 60. AMD and Intel only.', 'Someone bought every green card in the country. He says it’s for a pool.'],
  race: ['Fired-up rivals', 'Labs release twice as often. Ones just ahead of you take customers, and ones you pass hand them over.', 'They’ve all been drinking coffee. Even the toaster.'],
  fame: ['Fifteen minutes of fame', 'People move on twice as fast, but launch days count for twice as much.', 'Nobody remembers last week. Everybody’s watching today.'],
};
const twist = k => S.tw === k, banned = p => S.tw === 'under' && p.kind === 'gpu' && p.brand === 'NVIDIA' && S.stat.best < 60;
const kwhNow = L => (L || place()).kwh * (twist('sun') ? 1.5 : 1);
function refreshListings() {
  S.listDay = Math.floor(S.day); S.listings = [];
  const pump = S.fx.gpuSpike > S.day ? 1.35 : 1, want = { gpu: 16, cpu: 10, board: 9, ram: 8, psu: 6, storage: 5, cooler: 5, case: 5, fan: 5, paste: 5 };
  for (const k in want) {
    const ps = Object.values(P).filter(p => p.kind === k && p.used && dealt(p));
    // the budget option for each kind is always around, so nobody gets stuck
    const cheap = ps.slice().sort((a, b) => a.used - b.used).slice(0, k === 'gpu' || k === 'cpu' ? 2 : 1);
    const rest = ps.filter(p => !cheap.includes(p)).map(p => [p, Math.pow(Math.random(), 1 / rareW(p))]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    for (const p of [...cheap, ...rest].slice(0, want[k])) S.listings.push(makeListing(P[pickVar(p.id)], pump));
  }
  // scalpers: sealed cards for well over retail
  for (const p of Object.values(P).filter(p => p.kind === 'gpu' && p.neu && !p.deal && dealt(p)).sort((a, b) => Math.random() / (b.dq + 9) - Math.random() / (a.dq + 9)).slice(0, twist('scrap') || twist('shelf') ? 0 : 1 + (Math.random() < .5))) { const v = P[pickVar(p.id)], L = makeListing(v, 1); Object.assign(L, { cond: 0, wear: 0, dud: false, box: false, scalp: 1, seller: pick(['restock_ronin', 'gpu.flipz', 'bot_at_checkout', 'sealed-and-ready']), rate: +rnd(88, 97).toFixed(1), price: Math.round(v.neu * rnd(1.3, 1.75) / 5) * 5, note: pick(['Brand new, sealed. Price is firm. I know what I have.', 'Got two at launch, selling one. No lowballs.', 'Sold out everywhere else. Good luck.']) }); S.listings.push(L); }
  // dead cards, sold as such: cheap if you can solder
  { const L0 = Object.values(P).filter(p => p.kind === 'gpu' && p.used > 45 && p.used < clamp((S.cash || 0) * 2.5, 260, 42000) && dealt(p)), n = L0.length && twist('scrap') ? 5 : L0.length && Math.random() < .8 ? 1 + (Math.random() < .35) : 0; for (let i = 0; i < n; i++) { const p = L0.map(q => [q, Math.pow(Math.random(), 1 / rareW(q))]).sort((a, b) => b[1] - a[1])[0][0], v = P[pickVar(p.id)], L = makeListing(v, 1); Object.assign(L, { cond: 4, parts: 1, dud: true, box: false, wear: rnd(.25, .6), price: Math.max(8, Math.round(v.used * (twist('scrap') ? rnd(.1, .19) : rnd(.17, .28)))), note: pick(['Worked yesterday. Doesn’t today. Sold for parts, no returns.', 'Fans spin, no picture. I don’t have the tools. You might.', 'My roommate “fixed” it. For parts or repair.', 'Smelled like toast once. Selling as is.']) }); S.listings.push(L); } }
  refreshStock(); if (typeof markMeets === 'function') markMeets();
  S.listings.sort(() => Math.random() - .5);
}
// What the store has on its shelves today. Everyday parts are usually there; anything hot sells out within hours.
function refreshStock(truck) { S.stock = rollShelf(truck, 0); if (!truck) S.gstock = rollShelf(0, 1); }
// gb: Good Buys. It only carries what fits in a normal PC, and never anything fancy
function rollShelf(truck, gb) {
  const O = {}, dry = S.fx.scarce > S.day ? .45 : 1, biz = [1, 1, 2, 4, 6][S.place] || 12;
  const add = (p, hot) => { const id = p.kind === 'gpu' ? pickVar(p.id) : p.id; O[id] = (O[id] || 0) + Math.ceil((hot ? rnd(.3, 2) : rnd(2, 6)) * biz * (truck ? 2 : 1)); };
  const all = Object.values(P).filter(p => p.neu && !p.deal && !['furn', 'sys', 'paste'].includes(p.kind) && (typeof ttOnly !== 'function' || !ttOnly(p)) && (!gb || homePart(p)));
  for (const p of all) { if (banned(p) || (twist('scrap') && p.kind === 'gpu')) continue; const w = Math.min(1, rareW(p) * 3), hot = w < .75 && !twist('shelf'); if (Math.random() < (twist('shelf') ? .35 + .65 * w : truck ? .55 + .45 * w : (gb ? .1 + .72 * w : .08 + .84 * w) * dry)) { add(p, hot); if (p.kind === 'gpu' && Math.random() < .5) add(p, hot); } }
  // the cheapest new part of each kind never runs dry
  for (const k of Object.keys(KINDS)) { if (k === 'gpu' && twist('scrap')) continue; const p = all.filter(p => p.kind === k && !banned(p)).sort((a, b) => a.neu - b.neu)[0]; if (p && !Object.keys(O).some(id => P[id].kind === k)) add(p); }
  return O;
}
const homePart = p => p.neu < 4000 && !(p.socket && SERVER_SOCKETS.includes(p.socket)) && p.cls !== 'server' && !/RDIMM/.test(p.mem || '') && p.shape !== 'server' && !p.passive && !(p.kind === 'psu' && p.w > 1700);
const shelfOf = s => s === 'tt' ? ttShelf() : s === 'gb' ? S.gstock ||= rollShelf(0, 1) : S.stock;
const stockOf = (id, s) => { if (s === 'tt') return ttSells(id) ? 99 : 0; if (P[id].kind === 'paste') return P[id].neu && (s !== 'gb' || P[id].neu < 16) ? 99 : 0; const L = shelfOf(s); return L && !Array.isArray(L) ? L[id] || 0 : 0; };
const clock = d => { const m = Math.floor(d % 1 * 1440); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60 / 10) * 10).padStart(2, '0')}`; };
const news = t => { (S.news ||= []).unshift([S.day, t]); S.news.length = Math.min(12, S.news.length); };
function makeListing(p, pump) {
  const r = Math.random(), g = p.kind === 'gpu';
  const cond = r < .22 ? 0 : r < .62 ? 1 : r < .87 ? 2 : 3;
  const L = { uid: uid(), id: p.id, cond, seller: pick(SELLERS), rate: +rnd(cond === 3 ? 71 : 90, 100).toFixed(1), wear: [.05, .2, .45, .6][cond], dud: Math.random() < [.01, .04, .09, .4][cond], tried: false };
  L.price = Math.max(3, Math.round(p.used * [1.12, 1, .84, .5][cond] * rnd(.9, 1.1) * (g ? pump : 1) * (twist('shelf') ? .75 : twist('scrap') && g ? .88 : 1)));
  L.note = pick([['Opened, never installed.', 'Bought the wrong one. Like new.', 'Mint, original box included.'],
    ['Pulled from a working PC.', 'Tested, works great.', 'Adult owned, smoke-free home.', 'Upgraded, so this has to go.'],
    [g ? 'Mined on for a year, undervolted.' : 'Some scratches, runs fine.', 'Dusty but works.', g && !p.passive ? 'One fan rattles a little.' : 'Bent corner, still works.'],
    ['Untested, no way to check it. No returns.', 'Worked when I last used it. Sold as is.', 'Found in a storage unit. As is.']][cond]);
  // a box is a box: cases can't break. A few have been dropped, and those still work
  if (p.kind === 'case') { const dent = Math.random() < [0, .01, .09, .16][cond] ? 1 : 0, c = Math.min(cond, 2); Object.assign(L, { cond: c, dud: false, wear: [.05, .2, .45][c], ...(dent ? { dent } : {}) }); if (cond === 3) L.price = Math.max(3, Math.round(p.used * .8 * rnd(.9, 1.1))); if (dent) L.price = Math.max(3, Math.round(p.used * rnd(.36, .5))); L.note = dent ? pick(['Dropped it on a corner. Dented, but everything still fits.', 'The movers were not careful. Banged up, works fine.', 'Side panel closes if you believe in it. Priced to match.']) : pick([['Opened, never used.', 'Took it out of the box, changed my mind.'], ['Clean inside and out. All the screws, even.', 'Switched to a smaller case.', 'Wiped down, smoke-free home.'], ['Some scratches on the side panel.', 'Dusty, missing one drive tray.', 'Scuffed feet. It’s a box, it holds computers.']][c]); }
  if (p.kind === 'paste') { const c = Math.min(cond, 2), fr = [1, rnd(.55, .9), rnd(.2, .5)][c]; Object.assign(L, { cond: c, wear: 0, dud: false, g: +(p.g * fr).toFixed(1) }); L.price = Math.max(2, Math.round(p.used * fr * rnd(1, 1.25))); L.note = pick([['Sealed. Bought two by accident.', 'Never opened. I got a console instead.'], ['Used it once. The cap is on tight.', 'Built one PC, sold the PC, kept the paste.'], ['About a third left. Still squeezes.', 'It’s been in a drawer with batteries and a single die.']][c]); }
  if (g && p.used > 500 && Math.random() < .16) { L.box = true; L.price = Math.round(p.used * rnd(.25, .4)); L.cond = 0; L.note = 'Great gift! Factory sealed BOX for this card. See photos, read before buying.'; L.rate = +rnd(82, 93).toFixed(1); }
  return L;
}
const fixCases = s => { for (const x of [...(s.inv || []), ...(s.listings || []), ...(s.orders || []).map(o => o.item), ...(s.meets || []).map(m => m.L), s.bench && s.bench.case, ...(s.machines || []).map(m => m.parts && m.parts.case)]) if (x && P[x.id] && P[x.id].kind === 'case') { delete x.dead; delete x.asis; delete x.parts; delete x.dud; if (x.cond > 2) x.cond = 2; } return s; };
const CONDS = ['Like new', 'Good', 'Worn', 'Untested', 'For parts'];
function order(it, price, days) { S.cash -= price; S.orders.push({ item: it, eta: S.day + days, here: false }); }
function buyListing(L, price) {
  if (S.cash < price) return 'Not enough cash.';
  order(L.box ? { uid: uid(), box: P[L.id].name, paid: price } : { uid: uid(), id: L.id, wear: L.wear, dud: L.dud, ...(L.dent ? { dent: 1 } : {}), paid: price, rate: L.rate, ...(L.g ? { g: L.g } : {}), ...(L.parts ? { dead: true, asis: 1 } : {}) }, price, rnd(.12, .3));
  S.listings = S.listings.filter(x => x !== L); S.done.order = 1; return '';
}
function offer(L, frac) {
  L.tried = true;
  const ok = Math.random() < clamp((frac - .62) * 2.7 + (L.cond === 3 ? .2 : 0) + (S.crew && hasPerk('haggle') ? .15 : 0) + (typeof bookOn === 'function' && bookOn('haggle') ? .12 : 0), .03, .95);
  if (ok) L.price = Math.round(L.price * frac);
  return ok;
}
const newPrice = p => twist('shelf') && p.neu && p.kind !== 'furn' && !p.deal ? Math.round(p.neu * .75) : p.neu || (p.deal ? Math.round(p.used * 1.12 / 50) * 50 : 0);
function buyNew(id, n = 1, s = 'hub', k = 1) { const p = { neu: Math.max(1, Math.round((typeof priceAt === 'function' ? priceAt(P[id], s) : newPrice(P[id])) * k)) }; if (banned(P[id])) return 'Sold out everywhere, along with every other NVIDIA card. Get a model to 60 first.'; if (!dealt(P[id])) return `Terra Tech wants to see a model score of ${P[id].deal} first.`; if (!P[id].deal && stockOf(id, s) < n) return stockOf(id, s) ? `Only ${stockOf(id, s)} left. Someone just grabbed the others.` : 'Sold out. The store restocks every morning.'; if (S.cash < p.neu * n) return 'Not enough cash.'; if (!P[id].deal && P[id].kind !== 'paste' && s !== 'tt') shelfOf(s)[id] -= n; for (let i = 0; i < n; i++) order({ uid: uid(), id, wear: 0, paid: p.neu, warranty: S.day + 40 }, p.neu, .08); S.done.order = 1; return ''; }
const sellPrice = it => P[it.id].kind === 'paste' ? Math.max(1, Math.round(P[it.id].used * tubeLeft(it) / P[it.id].g)) : it.dead ? Math.round(P[it.id].used * .06) : Math.round(P[it.id].used * (it.dent ? .55 : 1) * (twist('shelf') ? .54 : twist('scrap') ? .63 : .72) * (1 - it.wear * .5) * (typeof bookOn === 'function' && bookOn('sell') ? 1.06 : 1));
/* ---------- selling a whole PC ---------- */
// what it brings: apart = every piece sold on its own, now = a reseller takes it today, fair and high = asking prices on uBay
const SMUL = { now: .92, fair: 1.05, high: 1.2 };
function rigWorth(m) {
  if (m.sys) { const v = P[m.sys].neu; return { apart: 0, now: Math.round(v * .55), fair: Math.round(v * .6), high: Math.round(v * .66) }; }
  const L = partsOf(m.parts), apart = L.reduce((a, x) => a + sellPrice(x), 0), whole = L.reduce((a, x) => a + sellPrice(x) * (x.sick ? .6 : 1), 0) * (1 - .08 * Math.min(1, m.dust || 0)); return { apart, ...Object.fromEntries(Object.entries(SMUL).map(([k, v]) => [k, Math.max(1, Math.round(whole * v))])) };
}
const BUYERS = [['Priyanka', 'My thesis simulation takes nine days. I’d like it to take one.'], ['Teodor', 'I run a game server for forty people who won’t stop texting me.'], ['Nadine', 'I just want something that was built by a person.'], ['Coach Ruiz', 'The robotics club pooled their money. Please be gentle.'], ['Ingrid', 'I render tiny houses for model trains. It’s a serious business.'], ['Lotte', 'My old one still has a floppy drive. I’m ready.'], ['Anders', 'Do you throw in the screws? I always lose the screws.'], ['Femi and Jo', 'It’s for our kid. She’s eleven and she already knows what a PCIe lane is.'], ['Sam K.', 'No lowballs, I know what I have. Wait, you have it. Sorry. Habit.'], ['Marguerite', 'I cut wedding videos. My laptop sounds like a helicopter.']];
const LABS = [['A weather lab', 'We simulate hailstorms. We need more hail.'], ['An animation studio', 'Forty shots of a computer goose, due Friday. Please.'], ['A university', 'The committee met for six months. The answer is yes.']];
const saleWait = k => k === 'high' ? rnd(1.6, 5) : rnd(.35, 1.5);
function listRig(m, k) { m.sale = { k, ask: rigWorth(m)[k], d: S.day, due: S.day + saleWait(k), n: 0 }; }
function saleTick() {
  for (const m of S.machines) { const s = m.sale; if (!s || m.broken) continue; if (s.offer) { if (S.day > s.offer.until) { s.offer = null; s.due = S.day + saleWait(s.k) * .6; } continue; } if (S.day < s.due) continue;
    const [who, say] = pick((m.sys ? LABS : BUYERS).filter(b => b[0] !== s.last)); s.last = who; s.offer = { who, say, price: Math.max(1, Math.round(s.ask * (s.k === 'high' ? rnd(.88, 1) : rnd(.96, 1)))), until: S.day + 3 }; if (!s.n++) emit('info', `${who} wants to buy ${m.name} for $${s.offer.price.toLocaleString('en-US')}. Tap to answer.`, 'sellpc:' + m.id); else emit('log', `${who} made an offer on ${m.name}.`); }
}
function rigGone(m, cash) { S.cash += cash; S.stat.rigsold = (S.stat.rigsold || 0) + 1; S.stat.rigcash = (S.stat.rigcash || 0) + cash; S.machines = S.machines.filter(x => x !== m); if (S.catOn === m.id) S.catOn = 0; bump(); if (typeof reServe === 'function') reServe(); }
// what stops or slows down once this PC is gone
function rigMissed(m) {
  const o = []; if (m.broken || !m.on) return o; const T = trainers(); if (S.run && m.jobs.train) o.push(T.vram - trainMem(m) < trainVram(S.run.d).total ? `Training ${S.run.d.name} needs this PC’s memory, so it will pause until you make up for it.` : `It’s helping train ${S.run.d.name}, which will take longer without it.`);
  const alone = m.jobs.serve.map(modelById).filter(x => x && servers(x.id).ms.every(q => q === m)); if (alone.length) o.push(S.machines.some(q => q !== m && q.jobs.serve.length && running(q) && vramOf(q) >= serveVram(alone[0])) ? `It’s the only one serving ${andL(alone.map(x => x.name))} right now. Another PC will pick that up.` : `Nothing else is serving ${andL(alone.map(x => x.name))}, so your customers will wait until another PC does.`); return o;
}
function sell(it) { const v = sellPrice(it); S.cash += v; S.inv = S.inv.filter(x => x !== it); return v; }
function refund(it) {
  S.inv = S.inv.filter(x => x !== it);
  if (it.warranty > S.day) { S.inv.push({ uid: uid(), id: it.id, wear: 0, warranty: it.warranty }); return 'Covered. A replacement is in your inventory.'; }
  if (!it.asis && !it.gone && it.paid && it.rate && Math.random() * 100 < it.rate - 4) { S.cash += it.paid; return `Refund approved: $${it.paid} back.`; }
  const v = Math.round(P[it.id].used * .06); S.cash += v; return it.asis || it.gone ? `Sold for scrap: $${v}.` : `The seller vanished. You sold it for parts: $${v}.`;
}
function collect() {
  const got = S.orders.filter(o => o.here); S.orders = S.orders.filter(o => !o.here);
  for (const o of got) { if (o.item.box) emit('bad', `It’s an empty ${o.item.box} box. The listing did say BOX. You recycle it.`); else S.inv.push(o.item); }
  if (got.length) S.done.collect = 1;
  return got;
}

/* ---------- AI ---------- */
const PREC = { fp32: { name: 'FP32', b: 16, gen: 1 }, fp16: { name: 'FP16', b: 12, gen: 1, tech: 'fp16' }, bf16: { name: 'BF16', b: 12, gen: 3, tech: 'bf16' }, fp8: { name: 'FP8', b: 9.6, gen: 4, tech: 'fp8' } };
const QUANT = { fp16: { name: 'FP16', b: 2, q: 0 }, int8: { name: 'INT8', b: 1, q: -.6, tech: 'int8' }, int4: { name: 'INT4', b: .5, q: -2, tech: 'int4' } };
const BATCH = { 1: .55, 2: .7, 4: .86, 8: 1, 16: 1.12, 32: 1.2 };
// N in billions of parameters, answer in GB
function trainVram(d) {
  let b = PREC[d.prec].b - (d.opt8 ? 6 : 0); if (d.prec === 'fp8') b = d.opt8 ? 4 : 9.6;
  const act = .55 * Math.sqrt(d.N / .1) * (d.batch / 8) * (d.prec === 'fp32' ? 2 : 1) * (d.ckpt ? .3 : 1);
  return { weights: d.N * b, act, total: d.N * b + act + .3 };
}
const effN = d => d.arch === 'moe' ? d.N * .72 : d.N;
const idealTok = d => effN(d) * 20;
const lrBest = (d, t) => -3 - .28 * lg(d.N / .1) + .5 * lg(d.batch / 8) + (d.cosine ? 0 : -.85 * t * t);
function trainSpeed(d, p) {
  let s = p.s * BATCH[d.batch] * (d.ckpt ? .85 : 1);
  if (d.prec === 'fp32' && p.gen > 1) s *= .5;
  if (d.prec === 'fp8') s *= 1.35; if (S.fx.coffee > S.day) s *= 1.05; if (typeof bookOn === 'function' && bookOn('train')) s *= 1.04; if (S.crew) s *= 1 + .035 * boost('data') + (hasPerk('reader') ? .05 : 0);
  return s;
}
const workOf = d => 1.1 * Math.pow(d.N / .1, 1.47) * (has('muon') ? .75 : 1) * (d.arch === 'moe' ? .45 : 1) * Math.pow(d.tok / idealTok(d), .95) * (d.wk || 1);
const tokAvail = type => S.data.map(id => DATASETS.find(x => x.id === id)).filter(x => x.type === type).reduce((a, x) => a + x.tok, 0);
function mixInfo(d) {
  const tot = Object.values(d.mix).reduce((a, v) => a + v, 0) || 1, ideal = NICHES[d.niche].ideal;
  let miss = 0, q = 0, ep = 1; const w = {};
  for (const t of Object.keys(TYPES)) {
    w[t] = (d.mix[t] || 0) / tot; miss += Math.abs(w[t] - (ideal[t] || 0));
    if (w[t] > 0) { const ds = S.data.map(id => DATASETS.find(x => x.id === id)).filter(x => x.type === t), av = tokAvail(t); q += w[t] * (av ? ds.reduce((a, x) => a + x.q * x.tok, 0) / av : 0); ep = Math.max(ep, d.tok * w[t] / (av || .001)); }
  }
  return { fit: 1 - miss / 2, q, ep, w, gb: d.tok * 4, risk: S.data.reduce((a, id) => { const x = DATASETS.find(y => y.id === id); return a + (x.risk && w[x.type] > .02 ? x.risk : 0); }, 0) };
}
function planError(d, p) {
  const v = trainVram(d);
  if (!p.n) return 'No PC is set to Train. Switch Train on for one of them.';
  if (p.vram < v.total) return `Out of memory: needs ${fmtGB(v.total)}, you have ${fmtGB(p.vram)}.`;
  if (PREC[d.prec].gen > p.gen) { const w = trainers().ms.find(m => genOf(m) < PREC[d.prec].gen); return `${w ? w.name : 'A training PC'} is too old for ${PREC[d.prec].name}. Switch its Train job off or pick another precision.`; }
  if (!Object.values(d.mix).some(x => x > 0)) return 'Pick some training data.';
  for (const t in d.mix) if (d.mix[t] > 0 && !tokAvail(t)) return `You have no ${TYPES[t].toLowerCase()} data.`;
  if (mixInfo(d).ep > 6) return 'Not enough data: this plan repeats the same tokens more than 6 times.';
  if (Math.min(mixInfo(d).gb, 400000) > p.gb) return `The dataset needs ${fmtGB(mixInfo(d).gb)} of storage, the training machines hold ${fmtGB(p.gb)}. Add another drive to one of them.`;
  return '';
}
const fmtGB = g => g >= 1000 ? `${(g / 1000).toFixed(g < 10000 ? 1 : 0)} TB` : `${g < 10 ? g.toFixed(1) : Math.round(g)} GB`;
function startRun(d) {
  const p = pool(poolOf('train')), e = planError(d, p); if (e) return e;
  d = JSON.parse(JSON.stringify(d)); d.cosine = has('cosine');
  S.run = { d, t: 0, work: workOf(d), health: 1, loss: [[0, 10.5]], lr: d.lr, paused: '', ck: 0, ckH: 1, next: rnd(.2, .35), ev: null, nan: 0, days: 0 };
  S.done.train = 1; return '';
}
const RUN_EVENTS = [
  { q: 'Loss just spiked. A batch of garbled text slipped through.', a: [['Roll back 8% and skip the batch', r => { r.t = Math.max(0, r.t - .08); }], ['Ride it out', r => { r.health -= Math.random() < .5 ? .14 : .02; }]] },
  { q: 'Your eval shows the model is parroting test questions. Some of the benchmark leaked into the data.', a: [['Filter it out (costs 6% progress)', r => { r.t = Math.max(0, r.t - .06); r.health += .02; }], ['Leave it in, the score looks great', r => { r.health -= .1; S.hype *= .93; }]] },
  { q: 'Loss has been flat for hours.', a: [['Shuffle the data order', r => { r.health += .03; r.t = Math.max(0, r.t - .03); }], ['Wait, plateaus happen', r => { r.health += Math.random() < .55 ? .03 : -.07; }]] },
  { q: 'Gradient norm is climbing. Clip it?', a: [['Clip gradients at 1.0', r => { r.health += .03; }], ['Let it run free', r => { r.health += Math.random() < .4 ? .05 : -.12; }]] },
  { q: 'A sample looks promising. You could stop early and ship.', a: [['Keep training', () => {}], ['Skip ahead 15%, accept a rougher model', r => { r.t = Math.min(.99, r.t + .15); r.health -= .09; }]] },
];
const runSpeed = () => S.run ? trainSpeed(S.run.d, pool(poolOf('train'))) : 0;
function tickRun(dt) {
  const r = S.run; if (!r) return;
  const p = pool(poolOf('train'));
  r.paused = r.ev ? 'Waiting for your call' : S.tripped ? 'Power is out' : dark() ? 'Power is off while the electrician works' : !p.n ? S.ckoff && S.ckoff.length ? 'An outlet tripped' : 'No training machines online' : p.vram < trainVram(r.d).total ? 'Out of memory: a machine dropped out' : '';
  if (r.paused) return;
  const step = trainSpeed(r.d, p) * dt / r.work; r.t += step; r.days += dt;
  const best = lrBest(r.d, r.t), e = r.lr - best, a = Math.abs(e);
  const hot = r.d.prec === 'fp16' ? 1.3 : r.d.prec === 'bf16' ? .7 : 1;
  if (a > .2) r.health -= step * (a - .2) * (e > 0 ? 1.2 * hot : .75);
  else r.health += step * .05;
  if (e > .75) { r.nan += step * 6 * e * hot; if (r.nan > .5) { r.nan = 0; r.t = Math.max(0, r.t - .12); r.lr -= .4; r.health -= .06; emit('bad', 'Loss went to NaN. Rolled back to the last checkpoint and cut the learning rate.'); } }
  r.health = clamp(r.health, .3, 1.06);
  const end = clamp(4.6 - .75 * lg(r.d.N / .01), .9, 4.6), jit = .05 + Math.max(0, e) * .55, lag = Math.max(0, -e) * 1.1 * Math.exp(-r.t);
  const L = end + (10.5 - end) * Math.exp(-6 * r.t) + (1 - r.health) * 2 + lag * (1 - Math.exp(-9 * r.t)) + (Math.random() - .4) * jit;
  if (r.t - r.loss[r.loss.length - 1][0] > .006 || r.t < r.loss[r.loss.length - 1][0]) { r.loss = r.loss.filter(q => q[0] < r.t); r.loss.push([r.t, L]); }
  if (r.t > r.next && r.t < .92) { r.next = r.t + rnd(.28, .45); r.ev = Math.floor(Math.random() * RUN_EVENTS.length); emit('ask', 'Your training run needs a decision.'); }
  if (r.t >= 1) finishRun();
}
function scoreOf(d, health) {
  const mi = mixInfo(d), r = (d.tok + (d.tok0 || 0)) / idealTok(d), parts = [];
  const N = effN(d);
  parts.push(['Size', 20 + 15.8 * lg(N / .1), `${fmtN(d.N)} parameters`]);
  parts.push(['Amount of data', r < 1 ? -9 * Math.log2(1 / r) : Math.min(1.5, 1.2 * Math.log2(r)), r < .7 ? 'Undertrained. Aim for about 20 tokens per parameter.' : r > 1.8 ? 'More tokens than it needed.' : 'Close to 20 tokens per parameter.']);
  const id = NICHES[d.niche].ideal; let worst = '', gap = .1;
  for (const t in TYPES) { const g = (id[t] || 0) - mi.w[t]; if (Math.abs(g) > gap) { gap = Math.abs(g); worst = g > 0 ? `Needs more ${TYPES[t].toLowerCase()}.` : `Too much ${TYPES[t].toLowerCase()}.`; } }
  parts.push(['Data mix', (mi.fit - .8) * 22, worst || 'Great balance for this kind of model.']);
  parts.push(['Data quality', (mi.q - .65) * 18, mi.q < .6 ? 'Noisy sources. Cleaner data would help.' : 'Solid sources.']);
  if (mi.ep > 1.05) parts.push(['Repeated data', -2.6 * Math.log2(mi.ep), `It saw some data ${mi.ep.toFixed(1)} times and started memorizing.`]);
  parts.push(['Training run', (health - .92) * 32, health > .95 ? 'Smooth loss curve.' : health > .8 ? 'A bit rough. Watch the learning rate.' : 'The learning rate was off for much of the run.']);
  const arch = (has('rope') ? 2 : 0) + (has('swiglu') ? 2 : 0), clean = (has('dedup') ? 1.5 : 0) + (has('synth') ? 3 : 0);
  if (arch) parts.push(['Architecture research', arch, 'Rotary embeddings, better activations.'.slice(0, has('swiglu') ? 99 : 18) + (has('swiglu') ? '' : '.')]);
  if (clean) parts.push(['Data pipeline', clean, has('synth') ? 'Deduplicated and topped up with synthetic data.' : 'Deduplicated before training.']);
  if (S.crew && hasPerk('taste')) parts.push(['Good taste', .8, 'Someone on your crew picked the data by hand.']);
  if (has('rlhf')) parts.push(['Human feedback', 4, 'Preference tuning pass.']);
  if (has('reason')) parts.push(['Reasoning traces', 5, 'It thinks before it answers.']);
  if (has('agents')) parts.push(['Agent training', 5, 'It learned by doing.']);
  return { q: Math.max(1, parts.reduce((a, x) => a + x[1], 0)), parts, mi };
}
const fmtN = n => n >= 1000 ? `${(n / 1000).toFixed(1)}T` : n >= 1 ? `${n < 10 ? n.toFixed(1) : Math.round(n)}B` : `${Math.round(n * 1000)}M`;
function finishRun() {
  const r = S.run; if (r.d.from !== undefined && typeof growDone === 'function' && growDone(r)) return; const sc = scoreOf(r.d, r.health);
  const ins = Math.max(1, Math.round(sc.q / 11)) + (sc.q > S.stat.best + 1 ? 3 : 0) + (S.crew && hasPerk('notes') ? 1 : 0);
  const m = { id: uid(), name: r.d.name, d: r.d, q: sc.q, parts: sc.parts, risk: sc.mi.risk, loss: r.loss.filter((_, i) => i % 3 === 0), born: S.day, ins, quant: 'fp16', tier: 1, earned: 0 };
  S.models.unshift(m); S.ins += ins; S.stat.runs++; { const was = S.stat.best, got = Object.values(P).filter(p => p.deal > was && p.deal <= m.q); if (got.length) emit('good', `Terra Tech saw your score. They’ll now sell you the ${got.slice(0, 2).map(p => p.name).join(' and the ')}${got.length > 2 ? ` and ${got.length - 2} more` : ''}.`); } S.stat.best = Math.max(S.stat.best, m.q); S.run = null;
  bump();
  emit('model', m);
}
/* ---------- serving ---------- */
const serveVram = m => m.d.N * QUANT[m.quant].b * 1.15 + .4;
const TIERS = [{ name: 'Cheap', x: .7, d: .8 }, { name: 'Fair', x: 1, d: 1 }, { name: 'Premium', x: 1.45, d: 1.6 }]; // x = next to a normal price, d = how fast people move on
const baseDemand = q => 48 * Math.pow(10, (q - 20) / 19.5);
// rivals close to your score take customers when they're ahead and lose them when you are
const twistMult = m => { if (twist('shelf')) return .8; if (!twist('race') || !S.riv) return 1; let x = 1; for (const r of S.riv.r) if (Math.abs(r.s - m.q) < 12) x += r.s > m.q ? -.06 : .06; return clamp(x, .7, 1.3); };
// what a fully served crowd would pay for it at a fair price, per day
const demandOf = m => m.id ? memo('dm' + m.id + '_' + m.live + m.quant + m.q + m.d.niche, () => demand0(m)) : demand0(m), demand0 = m => baseDemand(m.q + QUANT[m.quant].q) * NICHES[m.d.niche].mult * Math.max(.3, 1 - (twist('fame') ? .024 : .012) * TIERS[tierOf()].d * (S.day - (m.live || S.day))) * S.hype * (S.fx.viral > S.day ? 1.8 : 1) * (S.fx.slump > S.day ? .6 : 1) * (typeof folkMult === 'function' ? folkMult(m) : 1) * twistMult(m);
const modelById = id => S.models.find(m => m.id === id);

/* ---------- money per day ---------- */
function flows() {
  const o = { serve: 0, rent: 0, bill: 0, lease: place().rent, staff: (S.tech_staff ? staffCost() : 0) + (S.crew ? crewPay() : 0), load: 0, heat: 0 };
  if (!dark()) {
    o.serve = bizRev();
    for (const m of S.machines) if (running(m) && m.jobs.rent) o.rent += machineSpeed(m).r * .9 * jobEff(m, 'rent') * (S.crew && hasPerk('tidy') ? 1.05 : 1);
  }
  const kw = S.machines.reduce((a, m) => a + (running(m) ? wattsOf(m) / 1000 : 0), 0);
  o.heat = kw + place().house * .5 + (typeof floorKw === 'function' ? floorKw() : 0);
  const air = typeof airOut === 'function' ? airOut() : { ac: acMax(), out: 0, cond: 0 }; o.vent = Math.min(air.out, o.heat); o.cond = condNow() + air.cond;
  const need = coolNeed(o.heat - o.vent, o.cond), ac = air.ac; o.acMax = ac; o.cold = dark() ? 0 : Math.min(ac, need);
  let draw = !dark() && place().draw0 ? place().draw0 * clamp(need / ac, .05, 1) : 0; if (!dark()) for (const c of coolers()) draw += c.ac ? c.draw * (ac ? clamp(need / ac, .05, 1) : 0) : c.draw;
  o.load = dark() ? 0 : kw + draw + place().house + (typeof fanKw === 'function' ? fanKw() : 0); o.kw = kw; o.ac = draw;
  o.bill = o.load * 24 * kwhNow() * (typeof bookOn === 'function' && bookOn('bill') ? .94 : 1);
  o.net = o.serve + o.rent - o.bill - o.lease - o.staff;
  return o;
}
const coolNeed = (heat, c = condNow()) => Math.max(0, heat - c * Math.max(0, 22 - S.out) / 1000);
const staffCost = () => place().staff;

/* ---------- time ---------- */
function tick(dt) {
  S.day += dt; bump();
  const hr = S.day % 1, hot = S.fx.heat > S.day ? 11 : 0;
  S.out = 17 + (twist('sun') ? 7 : 0) + 6 * Math.sin((hr - .35) * 6.283) + 5 * Math.sin(S.day / 9) + hot;
  const f = flows(); S.cash += f.net * dt; S.today += f.net * dt; S.stat.earned += Math.max(0, f.serve + f.rent) * dt;
  for (const m of liveModels()) m.earned = (m.earned || 0) + serveInfo(m).inc * dt; bizTick(dt);
  // heat
  const eq = Math.max(19, S.out + (f.heat - f.vent - f.cold) * 1000 / f.cond);
  S.room += (Math.min(typeof bookOn === 'function' && bookOn('heat') ? 18 + (eq - 18) * .93 : eq, 75) - S.room) * (1 - Math.exp(-dt / .045));
  // breaker
  if (!S.tripped && f.load > supplyKw()) { S.overT += dt; if (S.overT > .025) trip(`Breaker tripped: ${f.load.toFixed(1)} kW on a ${supplyKw()} kW supply.`); } else S.overT = Math.max(0, S.overT - dt);
  if (S.tripped && S.tech_staff && S.day > S.tripT + .06) { S.tripped = false; for (const m of S.machines) if (m.jobs.train && f.kw > supplyKw() * .8) m.limit = .6; emit('info', 'Your tech reset the breaker.'); }
  if (typeof wireTick === 'function') wireTick(dt); if (S.crew) crewTick(dt); saleTick();
  for (const m of S.machines) if (running(m)) tickMachine(m, dt);
  tickRun(dt); tickJob(dt); if (typeof tickPets === 'function') tickPets(dt);
  if (typeof shopTick === 'function') shopTick(); for (const o of S.orders) if (!o.here && !o.pick && S.day > o.eta) { o.here = true; emit('pkg', 'A package is at the door.'); }
  if (Math.floor(S.day) !== S.lastDay) dawn();
  // debt spiral guard
  if (S.cash < -Math.max(150, place().rent * 6)) { S.broke += dt; if (S.broke > 1) bailout(); } else S.broke = 0;
}
function trip(msg) { S.tripped = true; S.tripT = S.day; S.overT = 0; if (S.run) S.run.t = Math.max(0, S.run.t - .03); emit('trip', msg); }
function tickMachine(m, dt) {
  const t = gpuTemp(m); m.dust = clamp(m.dust + dt * (S.tech_staff || (S.crew && crewOn('fix')) ? -.2 : .018 * dustRate(m)), 0, 1);
  if (!m.sys && (m.oc || m.uv || m.mem) && loadOf(m) > .3) {
    const u = unstable(m, t); if (u.mem > 0 && S.run && !S.run.paused && m.jobs.train) S.run.health = Math.max(.3, S.run.health - dt * .05 * u.mem);
    if (u.core > 0 && Math.random() < dt * .45 * Math.pow(u.core, 1.3)) { m.crash = S.day + .05; m.oc = 0; m.uv = 0; if (S.run && m.jobs.train) S.run.t = Math.max(0, S.run.t - .015); bump(); emit('bad', `${m.name} froze and is rebooting. The driver threw out your tuning.`); return; }
  }
  if (m.sys) { if (m.sick) { m.sick.s += dt / m.sick.d; if (m.sick.s >= 1) { m.sick = null; m.broken = 'A module failed'; emit('bad', `${m.name} dropped offline. Service call needed.`, 'rig:' + m.id); } } else if (Math.random() < dt * (.0045 + (t > 88 ? .1 : 0))) { m.sick = { k: 'ecc', s: .02, d: rnd(3, 6), t: S.day }; emit('warn', `${m.name} is logging memory errors. Service it soon and it won’t go down.`, 'rig:' + m.id); } return; }
  const load = loadOf(m), flat = psuLoad(m) > .88;
  for (const x of [...m.parts.gpu, m.parts.psu, ...drivesOf(m.parts), ...m.parts.ram, m.parts.cooler]) {
    x.wear = Math.min(1, x.wear + dt * .0012 * (flat && x === m.parts.psu ? 3 : 1));
    if (x.sick) { if (sickTick(m, x, dt, load, t)) return; continue; }
    const k = P[x.id].kind === 'gpu' ? 1 : .35;
    if (Math.random() < dt * k * 1.15 * (x.paste !== undefined ? .7 : 1) * (x === m.parts.psu && flat ? 2.5 : 1) * (S.day < 4 ? 0 : .0006 + x.wear * x.wear * .011 + (t > 90 ? (t - 90) * .02 : 0))) sicken(m, x);
  }
}
/* ---------- parts tell you before they go ---------- */
// x.sick = { k: what's wrong, s: how far along (1 = dead), d: days it would last at full load, t: when it started }
// each: [what you notice, what it means, how to fix it in place (label, share of the part's price, chance it works), what it does meanwhile]
const SICK = {
  rattle: { k: 'gpu', n: 'fan is rattling', t: 'A fan bearing is going. It runs hotter and louder until the fan stops.', fix: ['Fit a new fan', .06, 1], fx: 'Hotter and louder' },
  art: { k: 'gpu', n: 'is drawing colored squares', t: 'The memory chips are failing. It will crash now and then, and one day it won’t come back.', fx: 'Random crashes' },
  sag: { k: 'psu', n: 'is sagging under load', t: 'The voltage dips when the PC works hard, so it restarts by itself.', fx: 'Random restarts' },
  slow: { k: 'storage', n: 'is retrying bad reads', t: 'Bad blocks are spreading. Everything waits on the drive while it tries again.', fx: 'Slower loading' },
  err: { k: 'ram', n: 'is throwing errors', t: 'Sometimes it’s just dust in the slot. Sometimes the stick is dying. Errors also spoil training runs.', fix: ['Take it out and reseat it', 0, .6], fx: 'Hurts training runs' },
  grind: { k: 'cooler', n: 'is grinding', t: 'The CPU cooler’s fan or pump is wearing out, so the CPU gets hotter.', fix: ['Fit a new fan', .2, 1], fx: 'Hotter CPU' },
};
const sickOf = m => m.sys ? m.sick ? [m] : [] : partsOf(m.parts).filter(x => x.sick && !x.dead);
function sicken(m, x) {
  const p = P[x.id], k = { gpu: p.passive || Math.random() < .45 ? 'art' : 'rattle', psu: 'sag', storage: 'slow', ram: 'err', cooler: 'grind' }[p.kind]; if (!k) return;
  x.sick = { k, s: .02, d: rnd(2.6, 5.5), t: S.day }; bump(); emit('warn', `${m.name}: the ${p.name} ${SICK[k].n}. You have a few days to deal with it.`, 'rig:' + m.id);
}
// returns 1 when the machine stops
function sickTick(m, x, dt, load, t) {
  const q = x.sick, p = P[x.id]; q.s += dt / q.d * (.25 + .75 * load * tuneOf(m).p) * (t > 86 ? 1.6 : 1);
  if (q.s > .75 && !q.w) { q.w = 1; emit('warn', `${m.name}: the ${p.name} is about to give out.`, 'rig:' + m.id); }
  if (q.s >= 1) { delete x.sick; if (q.k === 'grind') { x.wear = 1; } x.dead = true; m.broken = `${p.name} died`; emit('bad', `${m.name} crashed. Its ${p.name} is dead.`, 'rig:' + m.id); bump(); return 1; }
  if ((q.k === 'art' || q.k === 'sag') && load > .3 && Math.random() < dt * (.25 + 1.6 * q.s)) { m.crash = S.day + .03; if (S.run && m.jobs.train) S.run.t = Math.max(0, S.run.t - .01); bump(); emit('log', `${m.name} restarted by itself. It’s the ${p.name}.`); return 1; }
  if (q.k === 'err' && S.run && !S.run.paused && m.jobs.train) S.run.health = Math.max(.3, S.run.health - dt * .05 * q.s); return 0;
}
const mendCost = x => { const F = x.sys ? 0 : SICK[x.sick.k].fix; return x.sys ? Math.round(P[x.sys].neu * .005) : F ? Math.round(Math.max(F[1] ? 6 : 0, (P[x.id].used || P[x.id].neu) * F[1])) : 0; };
// fix it where it stands: '' when it worked, or what went wrong
function mendPart(m, x) {
  if (x.sys) { const c = mendCost(x); if (S.cash < c) return 'Not enough cash.'; S.cash -= c; x.sick = null; bump(); return ''; }
  const F = SICK[x.sick.k].fix, c = mendCost(x); if (!F) return 'That can’t be fixed. It has to be swapped.'; if (S.cash < c) return 'Not enough cash.'; S.cash -= c; S.stat.mended = (S.stat.mended || 0) + 1;
  if (Math.random() < F[2] && !x.sick.no) { delete x.sick; x.wear = Math.max(0, x.wear - .1); bump(); return ''; } x.sick.no = 1; bump(); return 'Still throwing errors. This stick really is dying, so swap it when you can.';
}
// under warranty, the shop swaps it for free
function warrSwap(m, x) { delete x.sick; delete x.paste; delete x.tim; x.dead = false; x.wear = 0; m.crash = Math.max(m.crash || 0, S.day + .08); bump(); }
const repairCost = m => m.sys ? Math.round(P[m.sys].neu * .012) : 0;
function dawn() {
  S.lastDay = Math.floor(S.day); S.hist.push(Math.round(S.today)); if (S.hist.length > 30) S.hist.shift();
  S.today = 0; S.hype += (1 - S.hype) * .04; refreshListings();
  if (S.tech_staff) for (const m of S.machines) if (m.broken) {
    if (m.sys) { S.cash -= repairCost(m); m.broken = ''; }
    else { let ok = true; for (const x of [...m.parts.gpu, m.parts.psu, ...drivesOf(m.parts), ...m.parts.ram, m.parts.cooler]) if (x.dead) { const c = x.warranty > S.day ? 0 : P[x.id].neu || P[x.id].used * 1.2; if (S.cash > c) { S.cash -= c; x.dead = false; x.wear = .02; } else ok = false; } if (ok) { m.broken = ''; emit('info', `Your tech repaired ${m.name} overnight.`); } }
  }
  if (S.fx.suit && S.day > S.fx.suit) { S.fx.suit = 0; const f = Math.round(Math.max(200, S.cash * .18)); S.cash -= f; S.hype *= .85; emit('bad', `A publisher’s lawyers noticed the ebook torrent. You settle for $${f.toLocaleString()}.`); }
  if (S.tech_staff || (S.crew && crewOn('fix'))) for (const m of S.machines) for (const x of sickOf(m)) { if (x.sys) { if (S.cash > mendCost(x)) mendPart(m, x); continue; } const fixable = SICK[x.sick.k].fix && !x.sick.no; if (x.warranty > S.day) warrSwap(m, x); else if (fixable) mendPart(m, x); else if (x.sick.s > .45) { const c = P[x.id].neu || P[x.id].used * 1.2; if (S.cash > c * 3) { S.cash -= c; warrSwap(m, x); if (S.crew) clog(`Swapped the ${P[x.id].name} in ${m.name} before it died.`, (crewL('fix')[0] || {}).id); } } }
  if (S.crew) crewDawn(); if (typeof dawnPets === 'function') dawnPets(); if (typeof dawnAqua === 'function') dawnAqua(); if (typeof folksDawn === 'function') folksDawn(); 
  if (!S.cat && S.day > (S.stat.runs && S.place < 1 && !S.loop ? 6.5 : 3) && (S.stat.runs || S.day > 10) && S.day > (S.catNo || 0) && !S.catAsk) { S.catAsk = 1; emit('info', 'Something is meowing outside your front door. Check your messages.'); }
  bizDawn(); newContracts();
  if (S.day > S.nextEvent) { S.nextEvent = S.day + rnd(3, 6); worldEvent(); }
}
function worldEvent() {
  const e = pick(['heat', 'viral', 'spike', 'outage', 'slump', 'noise', 'gift', 'truck', 'ship']);
  if (e === 'truck') { refreshStock(1); emit('good', 'A truck just unloaded at Micro Hub. The line goes around the block, everyone six feet apart.'); news('Shoppers camp outside Micro Hub overnight after rumors of a graphics card delivery turn out to be true.'); }
  if (e === 'ship') { S.fx.scarce = S.day + 3; refreshStock(); emit('warn', 'A container ship is stuck in a canal. Store shelves will be thin for a few days.'); news('Container ship wedged sideways in a canal. Experts say push harder. Computer parts delayed worldwide.'); }
  if (e === 'heat') { S.fx.heat = S.day + 2; emit('warn', 'Heat wave for two days. Watch your room temperature.'); }
  if (e === 'viral' && liveModels().length) { S.fx.viral = S.day + 2; emit('info', 'A clip of your model went viral. Everyone’s home and bored, so demand is up 80% for two days.'); news('Stuck-at-home internet falls in love with an AI model trained in somebody’s apartment.'); }
  if (e === 'spike') { S.fx.gpuSpike = S.day + 4; refreshListings(); emit('warn', 'Chip shortage: used cards cost 35% more for a few days. Good time to sell.'); news(pick(['Chip factories pause production again. Used graphics cards jump 35% overnight.', 'Carmakers, console makers and gamers are all fighting over the same chips. Prices climb.'])); }
  if (e === 'outage' && S.place < 5) trip('Neighborhood blackout. Power is back, but your breaker needs a reset.');
  if (e === 'slump' && liveModels().length) { S.fx.slump = S.day + 2; emit('warn', 'A rival launched a free tier. Your demand is down for two days.'); }
  if (e === 'noise' && S.place < 2 && S.machines.some(running)) { const loud = S.machines.filter(running).map(m => [noiseOf(m), m.name]).sort((a, b) => b[0] - a[0])[0]; if (loud[0] > 36) { const c = loud[0] > 48 ? 80 : 25; S.cash -= c; emit('warn', `The downstairs neighbor can hear ${loud[1]} (${Math.round(loud[0])} dBA). Cookies and an apology: $${c}.`); } }
  if (e === 'gift' && S.place < 3) { S.inv.push({ uid: uid(), id: pick(['ssd480', 'd4-16', 'hyper212', 'psu650']), wear: .3 }); emit('info', 'A friend dropped off a spare part. It’s in your inventory.'); }
}
function bailout() { S.broke = 0; const v = -S.cash + place().rent * 4 + 60; S.cash += v; S.hype *= .75; S.stat.loans = (S.stat.loans || 0) + 1; emit('warn', S.place < 3 ? 'You called your sister. She covered the bills. Your reputation took a hit.' : 'An investor covered your debts. Your reputation took a hit.'); }
const nextPlace = () => PLACES[S.place + 1];
function move() { const n = nextPlace(); if (!n) return ''; if (S.job) return `Wait for ${CREW[S.job.k].who} to finish up first.`; if (S.cash < n.cost) return 'Not enough cash.'; S.cash -= n.cost; S.place++; S.pw = 0; S.cl = 0; S.tripped = false; S.ckoff = []; for (const m of S.machines) m.ck = -1; S.room = 21; S.overT = 0; return ''; }
/* ---------- crews: upgrades are installed by people, not by menus ---------- */
const CREW = {
  power: { who: 'Ray', co: 'Sparks & Sons Electric', job: 'electrician', done: .92 },
  cool: { who: 'Denise', co: 'Coldfront Heating and Air', job: 'HVAC tech', done: .86 },
  net: { who: 'Theo', co: 'Patchwork Cabling', job: 'network tech', done: .86 },
};
let IGN = false; // ignore outages when estimating
const cutOff = () => !!S.job && S.job.k === 'power' && S.job.p > .15 && S.job.p < .3;
const dark = () => !IGN && (S.tripped || cutOff());
const jobDays = () => [.42, .42, .46, .55, .6, .8, 1, 1.2, 1.4][S.place];
function hire(k, o, lv) {
  if (S.job) return `${CREW[S.job.k].who} is still on a job here. One crew at a time.`; if (!o || S.cash < o.cost) return 'Not enough cash.';
  S.cash -= o.cost; S.job = { k, lv, name: o.name, p: -.14, D: jobDays(), fast: 0, in: 0 }; return '';
}
const buyPower = () => hire('power', place().power[S.pw], S.pw);
const buyCool = () => hire('cool', place().cool[S.cl], S.cl);
const buyNet = () => hire('net', NETS[S.net + 1], S.net);
function tickJob(dt) {
  const j = S.job; if (!j) return; const c = CREW[j.k], was = j.p; j.p += dt / j.D * (j.fast ? 1.3 : 1); const x = v => was < v && j.p >= v;
  if (x(0)) emit('job', `${c.who} from ${c.co} is here.`); if (j.k === 'power') { if (x(.15)) emit('joboff', `${c.who} shut the power off to work in the panel.`); if (x(.3)) { S.tripped = false; S.overT = 0; emit('jobon', 'Power’s back on.'); } }
  if (j.p >= c.done && !j.in) { j.in = 1; if (j.k === 'power') S.pw++; else if (j.k === 'cool') S.cl++; else S.net++; emit('jobdone', `${j.name}: installed.`); }
  if (j.p >= 1) { S.job = null; emit('jobend', `${c.who} is heading out. All done.`); }
}
function jobText() {
  const j = S.job; if (!j) return ''; const p = j.p; if (p < 0) return 'On the way over'; if (j.k === 'power') return p < .1 ? 'Coming in' : p < .15 ? 'Opening the panel' : p < .3 ? 'Wiring the new breaker, power off' : p < .34 ? 'Closing the panel' : p < .8 ? 'Running conduit' : p < .92 ? 'Wiring the new outlet' : 'Packing up';
  return p < .22 ? 'Carrying gear in' : j.k === 'cool' ? p < .55 ? 'Mounting the unit' : p < .86 ? 'Hooking it up' : 'Testing and packing up' : p < .5 ? 'Pulling cable' : p < .86 ? 'Terminating and testing' : 'Packing up';
}
const jobLeft = () => S.job ? (1 - S.job.p) * S.job.D / (S.job.fast ? 1.3 : 1) : 0;

/* ---------- your own desktop, and how games run on it ---------- */
function starterDesk() { const it = (id, i, wear = .35) => ({ uid: -i, id, wear }); return { id: -1, desk: 1, name: 'My desktop', jobs: { train: 1, rent: 0, serve: [] }, on: true, broken: '', limit: 1, dust: .15, parts: { case: it('versa', 1), board: it('h110m', 2), cpu: it('g4560', 3), cooler: it('stock', 4), ram: [it('d4-4', 5)], gpu: [it('gtx750ti', 6)], psu: it('psu350', 7), storage: it('hdd500', 8), fan: [] } }; }
const GEFF = { 'Kepler 2.0': .8, 'Maxwell': .95, 'Maxwell 2.0': 1.02, 'Pascal': 1, 'GCN 4.0': .75, 'GCN 5.0': .7, 'GCN 5.1': .75, 'Volta': .95, 'Turing': 1.1, 'Ampere': .56, 'Ada Lovelace': .5, 'Blackwell 2.0': .46, 'RDNA 1.0': 1, 'RDNA 2.0': .9, 'RDNA 3.0': .43, 'RDNA 4.0': .52, 'Xe-HPG': .5, 'Xe2-HPG': .83 };
const IPC = { 'Skylake': 1, 'Kaby Lake': 1, 'Coffee Lake': 1.02, 'Comet Lake': 1.02, 'Broadwell': .94, 'Rocket Lake': 1.15, 'Alder Lake': 1.33, 'Raptor Lake': 1.38, 'Arrow Lake': 1.45, 'Summit Ridge': .86, 'Pinnacle Ridge': .91, 'Colfax': .85, 'Threadripper': .8, 'Matisse': 1.05, 'Castle Peak': 1, 'Vermeer': 1.24, 'Cezanne': 1.14, 'Chagall PRO': 1.1, 'Raphael': 1.38, 'Granite Ridge': 1.5, 'Storm Peak': 1.3 };
// gaming scores: 1 = GTX 1060 and Core i5-6500
const gameGpu = p => p.passive ? 0 : p.tf * (GEFF[p.arch] || .6) / 4.375;
const gameCpu = p => p.boost / 3.6 * (IPC[p.code] || .85) * [0, .4, .6, .75, 1, 1.08, 1.18][Math.min(6, p.pc)] * (p.pc >= 8 || p.ec >= 4 ? 1.05 : 1) * (/X3D/.test(p.name) ? 1.2 : 1);
function deskSpecs() {
  const m = deskM(); if (!m || m.broken || m.crash > S.day) return null; const b = m.parts, best = b.gpu.map(x => P[x.id]).sort((a, c) => gameGpu(c) - gameGpu(a))[0], cpu = P[b.cpu.id];
  return { gpu: best, cpu, g: gameGpu(best) * tuneOf(m).core, c: gameCpu(cpu) * (1 + .02 * timK(b)), ram: b.ram.reduce((a, x) => a + P[x.id].gb, 0), vram: best.vram, st: drivesOf(b).map(x => P[x.id]).sort((x, y) => y.rd - x.rd)[0], cool: P[b.cooler.id], air: airOf(b), wear: b.gpu[0].wear, dual: b.ram.length > 1 };
}
const PRE = { low: { name: 'Low', m: .45, v: .55, res: '720p' }, high: { name: 'High', m: 1, v: 1, res: '1080p' }, ultra: { name: 'Ultra', m: 2.1, v: 1.7, res: '1440p' } };
// g, c = GPU and CPU work for 60 fps on High; v = VRAM on High; ram in GB
function fpsOf(G, pre) {
  const d = deskSpecs(); if (!d) return { fps: 0, why: 'Your desktop is in pieces.' }; if (!d.g) return { fps: 0, why: `The ${d.gpu.name} has no video ports. You can’t plug a monitor into it.` };
  const w = deskBusy(), q = PRE[pre], vneed = G.v * q.v, gf = 60 * d.g / (G.g * q.m) / (1 + w.load), cf = 60 * d.c / G.c; let cap = Math.min(gf, cf), low = d.dual ? .74 : .62; const why = [];
  const vf = Math.max(.25, d.vram - w.vram); if (vneed > vf) { cap *= Math.max(.2, 1 - (vneed / vf - 1) * .8); low *= .45; why.push(`Needs ${vneed.toFixed(vneed < 10 ? 1 : 0)} GB of VRAM and ${w.vram > .05 ? `${vf.toFixed(1)} is free` : `you have ${d.vram}`}`); } if (w.load > .02) why.push(`${w.what} is using ${Math.round(w.load * 100)}% of the card`); if (G.ram > d.ram) { cap *= .6; low *= .5; why.push(`Wants ${G.ram} GB of RAM and you have ${d.ram}`); } if (d.st.rd < 300 && G.g > .5) low *= .8;
  const fps = Math.min(999, cap); if (!why.length) why.push(fps > 998 ? 'Runs flat out' : gf < cf ? 'Your graphics card is the limit' : 'Your processor is the limit');
  return { fps, low: fps * low, gu: clamp(fps / gf, 0, 1), cu: clamp(fps / cf, 0, 1), vneed: Math.min(vneed, d.vram), why: why.join('. '), run: fps >= 14 };
}
// what the desktop's other jobs take away from a game
const deskBusy = () => { const m = deskM(); if (!m || S.gamePause) return { load: 0, vram: 0, what: '' }; const L = loadPlan(m).items.filter(i => i.k === 'train' || i.k === 'serve'); return { load: L.reduce((a, i) => a + i.want, 0), vram: L.reduce((a, i) => a + i.vram, 0), what: L.length > 1 ? 'Other work' : L[0] && L[0].k === 'serve' ? 'Serving' : 'Training' }; };
function buyTech(id) { const t = TECH.find(x => x.id === id); if (S.ins < t.ins) return 'Not enough insight. Finish more training runs.'; if (S.cash < t.cost) return 'Not enough cash.'; S.ins -= t.ins; S.cash -= t.cost; S.tech.push(id); return ''; }
function buyData(id) { const t = DATASETS.find(x => x.id === id); if (S.cash < t.cost) return 'Not enough cash.'; S.cash -= t.cost; S.data.push(id); return ''; }
const gigReady = () => S.day > S.gigDay + .8;
function doGig(right) { S.gigDay = S.day; S.gigN++; const v = right ? Math.round(rnd(125, 190)) : 30; S.cash += v; S.done.gig = 1; return v; }

/* ---------- contracts ---------- */
function newContracts() {
  S.contracts = (S.contracts || []).filter(c => c.exp > S.day);
  if (S.stat.runs < (S.place < 1 && !S.loop ? 2 : 1) || S.contracts.length >= 3 || Math.random() > .5) return;
  const ks = Object.keys(NICHES).filter(k => !NICHES[k].tech || has(NICHES[k].tech)), [who, k] = pick(CLIENTS.filter(c => !S.contracts.some(x => x.who === c[0]))), min = Math.round(S.stat.best + rnd(-3, 5)), niche = pick(ks);
  S.contracts.push({ id: uid(), who, niche, min, pay: Math.round(baseDemand(min) * NICHES[niche].mult * k * rnd(.45, .75) / 10) * 10, exp: S.day + rnd(8, 14) });
  emit('soc', `${who} wants a custom ${NICHES[niche].name.toLowerCase()}. See Messages.`);
}
const fitsContract = (c, m) => !m.sold && m.d.niche === c.niche && m.q >= c.min;
function deliver(cid, mid) { const c = S.contracts.find(x => x.id === cid), m = modelById(mid); if (!c || !m || !fitsContract(c, m)) return 'That model doesn’t meet the brief.'; m.sold = c.who; S.cash += c.pay; S.stat.earned += c.pay; S.ins += 2; S.stat.contracts = (S.stat.contracts || 0) + 1; S.contracts = S.contracts.filter(x => x !== c); return ''; }

const GOALS = [
  ['Your old desktop can train a small model. Open AI Studio on your computer.', () => S.done.train],
  ['Keep the learning rate in shape until the run finishes.', () => S.models.length],
  ['Release your first model. That opens your own app.', () => S.done.deploy],
  ['Walk up to your PC and switch on Serve. It can earn money while it trains the next model.', () => S.machines.some(m => m.jobs.serve.length) || S.stat.runs > 1],
  ['Time for a second PC. Buy one of each part on uBay.', () => S.done.order || S.machines.some(m => !m.desk)],
  ['Your order is on its way. Grab the package by the door when it lands.', () => S.done.collect || S.machines.some(m => !m.desk)],
  ['Build your first rig at the workbench.', () => S.machines.some(m => !m.desk) || S.place > 0],
  ['Spend insight on Mixed precision in Research.', () => has('fp16')],
  ['Your app is live. Open it and give it a name you like.', () => !S.biz || !S.biz.line.length || S.biz.named || S.place > 0],
  ['Get a model to score 24.', () => S.stat.best > 24],
  ['Deliver a model for a contract.', () => S.stat.contracts || S.place > 1],
  ['Save $3,200 and rent the flat with a spare room.', () => S.place >= 1],
  ['Get a model to score 32.', () => S.stat.best > 32],
  ['Move into the garage.', () => S.place >= 2],
  ['Get a model to score 42.', () => S.stat.best > 42],
  ['Open the corner shop and fill a rack server.', () => S.place >= 3 && S.machines.some(isRack)],
  ['Get a model to score 51.', () => S.stat.best > 51],
  ['Lease the commercial unit.', () => S.place >= 4],
  ['Get a model to score 60.', () => S.stat.best > 60],
  ['Buy the warehouse.', () => S.place >= 5],
  ['Get a model to score 71.', () => S.stat.best > 71],
  ['Install your first liquid-cooled NVL72.', () => S.machines.some(m => m.sys && P[m.sys].liquid)],
  ['Take over the colocation hall.', () => S.place >= 6],
  ['Get a model to score 92.', () => S.stat.best > 92],
  ['Open your own data center.', () => S.place >= 7],
  ['Get a model to score 103.', () => S.stat.best > 103],
  ['Beat Claude: score above 118.', () => S.stat.best > TARGET],
  ['That one beats Claude. Release it and let everybody meet it.', () => S.ended],
];
const goal = () => GOALS.find(g => !g[1]());
if (typeof module !== 'undefined') module.exports = new Proxy({}, { get: (_, k) => eval(k), set: (_, k, v) => { eval(`${k} = v`); return true; } });
