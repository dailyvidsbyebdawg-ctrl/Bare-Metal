// The business behind your models: subscribers, plans, developers on the API, and what it all costs to run.
// No page code in here, so the pacing tests can run it too.
const PLK = ['free', 'plus', 'pro', 'team'], PLN = { free: 'Free', plus: 'Plus', pro: 'Pro', team: 'Business', api: 'API' };
// message limits per day. m = how many people it draws, l = work per person next to a normal Plus user, c = how well free turns into paid
const LIMS = {
  free: [{ n: 3, m: .5, l: .11, c: .5 }, { n: 10, m: 1, l: .22, c: 1 }, { n: 25, m: 1.3, l: .34, c: .74 }, { n: 60, m: 1.45, l: .44, c: .38 }],
  plus: [{ n: 20, m: .8, l: .6 }, { n: 50, m: .94, l: .84 }, { n: 100, m: 1, l: 1 }, { n: 250, m: 1.03, l: 1.28 }],
  pro: [{ n: 300, m: .74, l: 5 }, { n: 800, m: 1, l: 8 }, { n: 0, m: 1.14, l: 13 }],
  team: [{ n: 200, m: 1, l: 1.3 }],
};
const PSHARE = { pro: .022, team: .07 }, PMUL = { plus: 1, pro: 8, team: 2.2 }, APISH = { chat: .2, code: .5, image: .3, voice: .3 }, SEAT = .22;
const STAGE = [0, 0, 400, 2000, 20000]; // paying people needed for: your own app and a free plan, the API, then Pro and Business
const bizNew = () => ({ stage: 1, name: '', auto: 1, line: [], man: {}, plans: { free: { on: 0, price: 0, lim: 1, use: {} }, plus: { on: 1, price: 0, lim: 2, use: {} }, pro: { on: 0, price: 0, lim: 1, use: {} }, team: { on: 0, price: 0, lim: 0, use: {} } }, api: { on: 0, pr: {} }, up: .55, mk: 1, mkT: 0, hv: 0, u: { free: 0, plus: 0, pro: 0, team: 0 }, ep: {}, ar: {}, hist: [], peak: 0, ev: 0, seen: 1 });
function bz() { const B = S.biz ||= bizNew(); if (!B.line.length && Object.keys(S.live).length) B.line = [...new Set(Object.values(S.live))]; if (!B.name && B.line.length) nameApp(B); return B; }
// your first release opens your app, and it borrows that model's name until you pick one
function nameApp(B) { const m = modelById(S.live.chat || B.line[0]); if (m) B.name = `${m.name.replace(/[-\s]?\d.*$/, '')} Chat`.slice(0, 20); }
const payers = B => B.u.plus + B.u.pro + B.u.team, crowdN = B => payers(B) + B.u.free;

/* ---------- what the market looks like ---------- */
const topIn = k => { const id = S.live[k]; return id ? modelById(id) : null; };
const fairFor = q => 5 + .15 * q; // dollars a month people expect to pay for a model this good
const fairPlus = () => memo('fairp', () => { const L = Object.values(S.live).map(modelById).filter(Boolean), v = L.map(m => Math.pow(10, m.q / 19.5) * NICHES[m.d.niche].mult), t = v.reduce((a, x) => a + x, 0); return t ? fairFor(L.reduce((a, m, i) => a + m.q * v[i], 0) / t) : 8; });
const nicePrice = v => v < 30 ? Math.max(1, Math.round(v)) : v < 100 ? Math.round(v / 5) * 5 : Math.round(v / 10) * 10;
const fairOf = p => fairPlus() * (PMUL[p] || 1);
const fairApi = m => { const v = .12 * Math.pow(10, (m.q - 20) / 50) * (m.d.niche === 'code' ? 1.25 : 1) * bz().mk; return v < 1 ? Math.max(.02, Math.round(v * 100) / 100) : v < 10 ? Math.round(v * 10) / 10 : Math.round(v * 2) / 2; };
// 1 = a normal price. Cheap draws a crowd, dear thins it out, and the money is best somewhere near the middle
const priceLvl = () => { const p = bz().plans.plus.price; return p ? p / fairPlus() : 1; };
const tierOf = () => { const x = priceLvl(); return x < .82 ? 0 : x > 1.25 ? 2 : 1; };
const bend = x => Math.exp(1 - Math.max(.05, x));
const rushAt = h => 1 + .3 * Math.exp(-(((h - .8) / .085) ** 2)) - .16 * Math.exp(-(((h - .17) / .12) ** 2)); // everyone logs on after dinner, and nobody at 4 am
const RUSH = 1.3;

/* ---------- how much work it is ---------- */
// one unit of load = one normal Plus user. Bigger models cost more per person, and a bigger crowd packs into bigger batches
const loadK = (m, M) => .5 * Math.pow(m.d.N / .1, .6) * (m.d.arch === 'moe' ? .55 : 1) * Math.pow(Math.max(M, 40) / 160, .37) / Math.max(M, 40);
// everything a set of plans and prices would settle at, given the servers you have right now
// how fast the PCs behind a model could answer, leaving training its share
const servPower = m => memo('sv' + m.id, () => { const q = servers(m.id), solo = q.ms.every(x => vramOf(x) >= q.need); if (!q.ms.length || q.vram < q.need) return { ms: q.ms, s: 0 }; const v = q.ms.map(x => { const L = loadPlan(x), t = L.items.filter(i => i.k !== 'serve' && i.k !== 'rent').reduce((a, i) => a + i.want, 0); return machineSpeed(x).srv * (1 - .5 * Math.min(1, t)) * L.spill; }); return { ms: q.ms, s: Math.max(...v, v.reduce((a, x) => a + x, 0) * (solo ? 1 : netEff(q.ms.length))) }; });
function settleBiz(cfg, act, bare, cv) {
  const B = bz(), line = B.line.map(modelById).filter(Boolean), fair = fairPlus(), one = fair / 30, V = {}, topQ = {}, o = { act, u: {}, rev: {}, load: {}, ok: {}, need: {}, cap: {}, api: {}, by: {}, tot: 0 };
  let VT = 0; for (const k in S.live) { const m = topIn(k); if (m) { VT += demandOf(m); topQ[k] = m.q; } } const M = VT / one; o.M = M; if (!M) return o;
  for (const m of line) { o.need[m.id] = 0; o.by[m.id] = {}; }
  const pl = cfg.plans, share = {}, val = {};
  for (const p of PLK) { let t = 0; share[p] = {}; if (!pl[p].on) continue; for (const k in pl[p].use) { const m = modelById(pl[p].use[k]); if (!m || !B.line.includes(m.id) || topQ[k] === undefined) continue; const v = p === 'free' ? demandOf(topIn(k)) * Math.pow(10, Math.min(0, m.q - topQ[k]) / 45) : demandOf(m); share[p][m.id] = v; t += v; } val[p] = t / one; for (const id in share[p]) share[p][id] /= t || 1; }
  // people who'd come if nobody ever had to wait
  const x = p => pl[p].price / fairOf(p), L = p => LIMS[p][pl[p].lim] || LIMS[p][0], heavy = B.hv > S.day ? 1.4 : 1, T = {}; let conv = 0;
  T.free = pl.free.on ? 3.2 * val.free * L('free').m * .9 : 0;
  if (pl.free.on && val.free) { let g = 0, w = 0; for (const id in share.free) { const m = modelById(+id), d = m.q - topQ[m.d.niche]; g += share.free[id] * (d > -2 ? .72 : d > -22 ? 1 : clamp(1 + (d + 22) / 40, .3, 1)); w += share.free[id]; } conv = cv !== undefined ? cv : .3 * L('free').c * g / (w || 1); }
  T.plus = pl.plus.on ? val.plus * bend(x('plus')) * L('plus').m : 0; T.pro = pl.pro.on ? val.pro * PSHARE.pro * bend(x('pro')) * L('pro').m : 0; T.team = pl.team.on ? val.team * PSHARE.team * bend(x('team')) * (.25 + .75 * B.up) : 0;
  const lp = { free: L('free').l, plus: L('plus').l * (pl.plus.lim > 1 ? heavy : 1), pro: L('pro').l * (pl.pro.lim > 0 ? heavy : 1), team: L('team').l };
  if (act) for (const p of PLK) T[p] = B.u[p] || 0; else for (const p of ['plus', 'pro', 'team']) T[p] *= 1 + conv; // refined below once we know how well free users are served
  for (const p of PLK) for (const id in share[p]) o.by[id][p] = T[p] * lp[p] * share[p][id];
  if (cfg.api.on) for (const m of line) { const pr = cfg.api.pr[m.id], k = m.d.niche; if (!pr) continue; const top = m.id === S.live[k], v = (top ? demandOf(m) : demandOf(topIn(k)) * .16 * Math.pow(10, Math.min(0, m.q - topQ[k] + 8) / 40)) * APISH[k], y = pr / fairApi(m), full = v * y * Math.exp(1.15 * (1 - y)) * (.3 + .7 * B.up); o.api[m.id] = { full, rev: full }; const r = act ? B.ar[m.id] || 0 : full; o.by[m.id].api = r / (y * one) * .75; }
  // who gets served first when it's tight: companies, then people who pay, then developers, then everybody else.
  // Models that share PCs share their capacity too, so work is counted as a fraction of those PCs
  const got = {}, grp = {}; for (const m of line) { o.need[m.id] = Object.values(o.by[m.id]).reduce((a, v) => a + v, 0) * loadK(m, M); got[m.id] = {}; } if (bare) return o;
  const C = line.map(m => servPower(m)), now = act ? rushAt(S.day % 1) : 1; line.forEach((m, i) => { let g = i; for (let j = 0; j < i; j++) if (C[j].ms.some(x => C[i].ms.includes(x))) { g = grp[j]; break; } grp[i] = g; });
  for (const g of new Set(Object.values(grp))) {
    const I = line.map((_, i) => i).filter(i => grp[i] === g), W = []; let F = 0; for (const i of I) for (const p in o.by[line[i].id]) { const w = C[i].s ? o.by[line[i].id][p] * loadK(line[i], M) / C[i].s : 0; W.push([p, line[i].id, w, C[i].s]); F += w; }
    const fill = c => { let left = c; const a = {}; for (const p of ['team', 'pro', 'plus', 'api', 'free']) { const Q = W.filter(x => x[0] === p), t = Q.reduce((n, x) => n + x[2], 0), k = t > 0 ? clamp(left / t, 0, 1) : 1; for (const x of Q) a[x[1] + p] = x[3] ? k : 0; left = Math.max(0, left - t); } return a; }, a = fill(1 / now), b = act ? a : fill(1 / RUSH);
    for (const [p, id] of W) got[id][p] = .75 * a[id + p] + .25 * b[id + p]; for (const i of I) o.cap[line[i].id] = C[i].s ? F > 0 ? 1 / F / now : 9 : 0;
  }
  o.got = got; for (const p of PLK) { let g = 0, w = 0; for (const id in share[p]) { g += share[p][id] * (got[id][p] || 0); w += share[p][id]; } o.ok[p] = w ? g / w : 0; }
  // free users who can't get in don't turn into subscribers, so work it out again without them
  if (!act && cv === undefined && conv > .005 && o.ok.free < .97) return settleBiz(cfg, act, bare, conv * o.ok.free);
  for (const p of PLK) { o.u[p] = act ? T[p] : T[p] * o.ok[p] ; const pr = act ? B.ep[p] || pl[p].price : pl[p].price; o.rev[p] = p === 'free' ? 0 : o.u[p] * pr / 30; o.tot += o.rev[p]; }
  let ar = 0; for (const id in o.api) { const a = o.api[id]; a.ok = got[id].api || 0; a.rev = act ? B.ar[id] || 0 : a.full * a.ok; ar += a.rev; } o.rev.api = ar; o.tot += ar; o.conv = conv; o.T = T; o.lp = lp; o.share = share; return o;
}
const bizCfg = () => { const B = bz(); return { plans: B.plans, api: B.api }; };
const bizLoad = () => memo('bzl', () => settleBiz(bizCfg(), 1, 1)), bizNow = () => memo('bzn', () => settleBiz(bizCfg(), 1)), bizGoal = () => memo('bzg', () => settleBiz(bizCfg(), 0));
// what if: change a copy of the settings and see where it would settle
function whatIf(fn) { const B = bz(), c = { plans: Object.fromEntries(PLK.map(p => [p, { ...B.plans[p], use: { ...B.plans[p].use } }])), api: { on: B.api.on, pr: { ...B.api.pr } } }; fn(c); return settleBiz(c, 0); }
const serveNeed = m => { const B = bz(); if (B.line.includes(m.id)) return Math.max((bizLoad().need[m.id] || 0) * rushAt(S.day % 1), .002); const f = B.line.length ? fairPlus() : fairFor(m.q), M = demandOf(m) / (f / 30); return loadK(m, M) * M; };
const priceNow = p => bz().ep[p] || bz().plans[p].price;

/* ---------- which models are live, and who gets which ---------- */
const liveModels = () => bz().line.map(modelById).filter(Boolean);
function setLine(L) { bump(); const B = bz(); B.line = [...new Set(L)]; S.live = {}; for (const m of liveModels()) { const t = S.live[m.d.niche]; if (!t || demandOf(m) > demandOf(modelById(t))) S.live[m.d.niche] = m.id; } for (const id in B.api.pr) if (!B.line.includes(+id)) { delete B.api.pr[id]; delete B.ar[id]; } bump(); }
// the small, cheap one in each market, if it's good enough to show people
const helper = k => { const t = topIn(k); return t && liveModels().filter(m => m.d.niche === k && m.id !== t.id && loadK(m, 1000) < loadK(t, 1000) * .5 && m.q > t.q - 34).sort((a, b) => goodSmall(b) - goodSmall(a))[0]; };
const goodSmall = m => Math.pow(10, m.q / 45) / Math.sqrt(loadK(m, 1000));
function pickModels(p) { const u = {}; for (const k in S.live) { const h = p === 'free' && helper(k); u[k] = h ? h.id : S.live[k]; } if (p !== 'free') for (const k in u) { const L = liveModels().filter(m => m.d.niche === k); if (L.length < 2) continue; let b = -1; for (const m of L) { const t = whatIf(c => { Object.assign(c.plans.plus, { on: 1, use: { ...u, [k]: m.id } }); c.plans.pro.on = c.plans.team.on = c.api.on = 0; }).tot * (m.id === S.live[k] ? 1.04 : 1); if (t > b) { b = t; u[k] = m.id; } } } return u; } // the best model your servers can actually keep up with
// keeps one great model per market, plus one small one that's cheap to run
function trimLine(m) { setLine(trimKeep(liveModels(), m).map(x => x.id)); }
// the same choice without doing it, so the launch page can look ahead
function trimKeep(A, m) {
  const k = m.d.niche, L = A.filter(x => x.d.niche === k), t = L.slice().sort((a, b) => demandOf(b) - demandOf(a))[0], S0 = L.filter(x => x !== t && !x.keep && (bz().stage > 1 || x === m) && loadK(x, 1000) < loadK(t, 1000) * .5 && x.q > t.q - 34).sort((a, b) => goodSmall(b) - goodSmall(a))[0]; return A.filter(x => x.d.niche !== k || x === t || x === S0 || x.keep || x === m);
}
// every PC that serves takes on all the live models it has room for, biggest earner first
function shareOut(m) { m.jobs.serve = sharePick(m, liveModels()); bump(); }
function sharePick(m, A) {
  const V = vramOf(m) - (m.jobs.train && S.run ? Math.min(vramOf(m), trainVram(S.run.d).total * trainMem(m) / Math.max(1, trainers().vram)) : 0), L = A.slice().sort((a, b) => demandOf(b) - demandOf(a)); let left = V; const o = []; for (const x of L) { const n = serveVram(x); if (n <= left) { o.push(x.id); left -= n; } } if (!o.length && L.length) o.push((L.find(x => serveVram(x) <= vramOf(m)) || L[0]).id); return o;
}
// which serving PC would run what with these models live. PCs you set by hand keep your choice
function sharePlan(A) {
  const ids = A.map(x => x.id), R = S.machines.filter(m => m.jobs.serve.length).map(m => { const own = m.hand ? m.jobs.serve.filter(id => ids.includes(id)) : []; return { m, hand: own.length > 0, v: vramOf(m), L: own.length ? own : sharePick(m, A) }; });
  // nothing live goes unserved while there's a PC (or a few together) that could hold it: it takes the place of models that also run elsewhere
  for (const x of A) {
    const n = serveVram(x), up = r => r.m.on && !r.m.broken, got = R.filter(r => r.L.includes(x.id) && up(r)); if (got.reduce((a, r) => a + r.v, 0) >= n) continue; const free = R.filter(r => !r.hand && up(r) && !r.L.includes(x.id)), one = free.filter(r => r.v >= n).sort((a, b) => machineSpeed(b.m).srv - machineSpeed(a.m).srv)[0], T = []; if (one) T.push(one); else { let v = got.reduce((a, r) => a + r.v, 0); for (const r of free.sort((a, b) => b.v - a.v)) { if (v >= n) break; T.push(r); v += r.v; } if (v < n) continue; }
    for (const r of T) { const need = id => serveVram(A.find(q => q.id === id)), used = () => r.L.reduce((a, id) => a + need(id), 0); for (const id of r.L.slice().reverse()) if (used() + Math.min(n, r.v) > r.v && R.some(q => q !== r && up(q) && q.L.includes(id) && q.v >= need(id))) r.L = r.L.filter(q => q !== id); r.L = [...r.L, x.id]; }
  }
  return R;
}
function reServe() { for (const r of sharePlan(liveModels())) { r.m.jobs.serve = r.L; if (!r.hand) r.m.hand = 0; } bump(); }
function deploy(m, keep) {
  const B = bz(), first = !B.line.length; if (keep) m.keep = 1; setLine([...B.line, m.id]); if (!m.live) { m.live = S.day; S.hype = clamp(S.hype + (m.q > (S.stat.lastBest || 0) ? .1 : .02), .6, 1.8); S.stat.lastBest = Math.max(S.stat.lastBest || 0, m.q); if (m.risk && Math.random() < m.risk) S.fx.suit = S.day + rnd(1, 3); } S.done.deploy = 1;
  trimLine(m); reServe(); fixPlans(); bizAuto(); if (first) { const g = settleBiz(bizCfg(), 0); B.u.plus = Math.max(B.u.plus, g.T.plus * .3); emit('good', `${bz().name} is live. That’s your app! Tap to see it.`, 'open:biz'); } bump(); if (typeof rivCheck === 'function') rivCheck();
}
// taking a model down upsets the people who used it, unless something better replaces it
function retire(m) { const B = bz(), t = topIn(m.d.niche); m.keep = 0; const gone = t && t.id === m.id && !liveModels().some(x => x !== m && x.d.niche === m.d.niche && x.q > m.q - 6); setLine(B.line.filter(id => id !== m.id)); reServe(); fixPlans(); if (gone) { S.hype = clamp(S.hype - .05, .6, 1.8); if (S.cu && typeof addReview === 'function') addReview(pick(['someone’s aunt', 'night_owl', 'plantmom']), 2, `They took ${m.name} away. We were in the middle of something.`, m); } bizAuto(); return gone; }
// plans never point at a model that's gone
function fixPlans() { const B = bz(); for (const p of PLK) { const A = pickModels(p), u = B.plans[p].use; for (const k in u) if (u[k] && !B.line.includes(u[k])) u[k] = A[k] || 0; for (const k in A) if (u[k] === undefined || (!B.man[p] && u[k] !== A[k])) u[k] = A[k]; } for (const id of B.line) if (B.api.on && B.api.pr[id] === undefined) B.api.pr[id] = fairApi(modelById(id)); bump(); }

/* ---------- autopilot: sensible settings, nothing clever ---------- */
const unlocked = p => bz().stage >= { plus: 1, free: 2, api: 3, pro: 4, team: 4 }[p];
function suggest(p) { // the settings autopilot would pick for one plan
  if (p === 'free') { const U = pickModels('free'), best = [[-1, whatIf(c => { c.plans.free.on = 0; })], ...[0, 1, 2].map(i => [i, whatIf(c => { Object.assign(c.plans.free, { on: 1, lim: i, use: U }); })])].map(([i, g]) => [i, g.tot * (1 - .02 * Math.max(0, i))]).sort((a, b) => b[1] - a[1])[0]; return { on: best[0] >= 0 ? 1 : 0, lim: Math.max(0, best[0]), price: 0, use: U }; }
  return { on: 1, price: Math.max(1, nicePrice(fairOf(p))), lim: p === 'team' ? 0 : p === 'pro' ? 1 : 2, use: pickModels(p) };
}
function bizAuto(all) {
  const B = bz(); if (!B.line.length) return; for (const p of ['plus', 'pro', 'team', 'free']) if (unlocked(p) && (all || (B.auto && !B.man[p]))) { Object.assign(B.plans[p], suggest(p)); if (B.ep[p] === undefined && p !== 'free') B.ep[p] = B.plans[p].price; bump(); }
  if (unlocked('api') && (all || (B.auto && !B.man.api))) { B.api.on = 1; for (const id of B.line) B.api.pr[id] = fairApi(modelById(id)); } bump();
}

/* ---------- time passing ---------- */
function bizTick(dt) {
  const B = bz(); if (!B.line.length) { for (const p of PLK) B.u[p] *= Math.exp(-dt * .5); return; } if (!B.plans.plus.price) bizAuto(); const g = bizGoal(), n = bizNow(), soft = (a, b, up, dn) => a + (b - a) * (1 - Math.exp(-dt * (b > a ? up : dn)));
  for (const p of PLK) { B.u[p] = soft(B.u[p] || 0, B.plans[p].on ? g.u[p] || 0 : 0, B.stage < 2 ? 1.9 : 1.25, p === 'free' ? 1.4 : .75); if (p !== 'free' && B.plans[p].on) B.ep[p] = B.ep[p] === undefined ? B.plans[p].price : soft(B.ep[p], B.plans[p].price, .6, .9); }
  for (const id of B.line) if (g.api[id]) B.ar[id] = soft(B.ar[id] || 0, g.api[id].rev, 1.1, 1.3); else delete B.ar[id];
  // reliability: how often paying people got an answer straight away lately
  const ok = S.tripped || dark() ? 0 : Math.min(n.ok.plus || 0, B.api.on && n.rev.api > 0 ? Math.min(...Object.values(n.api).map(a => a.ok ?? 1)) : 1); B.up = clamp(B.up + dt * (ok > .97 ? .17 * (1 - B.up) : -.4 * (1 - ok) * B.up), .08, 1);
  B.peak = Math.max(B.peak, payers(B)); if (B.stage < 4 && payers(B) >= STAGE[B.stage + 1] && S.day > 6) bizUp();
}
function bizUp() { const B = bz(); B.stage++; B.stageD = S.day; fixPlans(); bizAuto(); emit('good', ['', '', `${B.name} is popular enough for a free plan. It’s open now, and some of those people will start paying.`, 'Developers want in. You can now sell access to your models by the token.', 'You’re big enough for a Pro plan and business customers.'][B.stage], 'open:biz'); }
function priceWar(w, mk) {
  const B = bz(), p = appHelp(), cut = Math.round((1 - mk) * 100); B.mk = p ? +(1 - (1 - mk) * (1 - keepDevs(p))).toFixed(2) : mk; B.mkT = S.day + rnd(4, 7); B.mkW = w; news(`${w} cuts its prices for developers by ${cut}%. “We just felt like it,” says a spokesperson.`);
  if (B.auto && !B.man.api) bizAuto(); if (p) return didIt(p, `talked most of your developers into staying after ${w} cut its prices by ${cut}%`); emit('info', `${w} just cut its API prices.${B.auto && !B.man.api ? ' Autopilot matched them for now.' : ' Developers are comparing.'}`, 'open:biz');
}
function bizDawn() {
  const B = bz(); if (!B.line.length) return; reServe(); fixPlans(); bizAuto(); const n = bizNow(); B.hist.push([Math.round(crowdN(B)), Math.round(n.tot)]); if (B.hist.length > 30) B.hist.shift();
  if (B.mk < 1 && S.day > B.mkT) { B.mk = 1; if (B.auto && !B.man.api) bizAuto(); }
  if (B.pw && S.day >= B.pw.d) { const q = B.pw; B.pw = 0; if (B.stage > 2 && B.mk === 1) priceWar(q.w, q.mk); }
  if (B.stage < 2) return; if (!B.ev) B.ev = S.day + rnd(3, 6); if (S.day < B.ev) return; B.ev = S.day + rnd(7, 13); const r = Math.random();
  if (B.stage > 2 && r < .5 && B.mk === 1) { const w = S.riv ? pick(RIV.slice(3, 10)).lab : 'A rival lab', mk = pick([.68, .75, .82]), p = appHelp(); if (p) { B.pw = { w, mk, d: S.day + .9 }; didIt(p, `heard ${w} will cut its API prices tomorrow, and is calling your developers`); } else priceWar(w, mk); }
  else if (B.plans.plus.lim > 1) { const p = appHelp(); B.hv = S.day + rnd(3, 5) * (p ? .45 : 1); if (p) didIt(p, 'asked a few people who never log off to take a break'); else emit('info', 'A few subscribers are running your app day and night. It’s using up your servers.', 'open:biz'); }
}
const bizRev = () => bizNow().tot;

/* ---------- what each model earns and needs. The rest of the game asks here ---------- */
function serveInfo(m) {
  return memo('si' + m.id, () => {
    const need = serveVram(m), p = pool(poolOf('serve', m.id), need, m.id), on = bz().line.includes(m.id); if (!on) return { p, need, cap: p.vram >= need && p.n ? clamp(p.s / serveNeed(m), 0, 1) : 0, dem: demandOf(m), inc: 0, why: 'Not live' };
    const n = bizNow(), g = bizGoal(), cut = o => PLK.reduce((a, k) => a + (o.rev[k] || 0) * ((o.share[k] || {})[m.id] || 0), 0) + (o.api[m.id] ? o.api[m.id].rev : 0), c = p.vram >= need && p.n ? g.cap[m.id] ?? 0 : 0, cap = clamp(c, 0, 1), inc = cut(n), dem = Math.max(inc, cut(g) / Math.max(.05, Math.min(1, g.ok.plus || cap || 1)));
    return { p, need, cap, dem, inc, room: c, why: !p.n ? 'No machine is serving it' : p.vram < need ? `Needs ${fmtGB(need)} of VRAM to load` : cap < .99 ? `Your servers can handle ${Math.round(cap * 100)}% of the crowd` : c < RUSH ? 'Fine most of the day, tight after dinner' : 'Everyone gets an answer right away' };
  });
}
// what running it costs a day: the power those PCs use for it, plus wear on the hardware (about two years of life)
function runCost() {
  return memo('rc', () => { let w = 0; for (const m of S.machines) { if (!running(m) || !m.jobs.serve.length) continue; const L = loadPlan(m), s = L.items.filter(i => i.k === 'serve').reduce((a, i) => a + i.want, 0), f = clamp(s / Math.max(1, L.total), 0, 1); w += wattsOf(m) / 1000 * 24 * kwhNow() * Math.max(f, .05) * 1.25 + (m.sys ? P[m.sys].neu : partsOf(m.parts).reduce((a, x) => a + (P[x.id].used || P[x.id].neu), 0)) / 730 * f; } return w; });
}
// cost of one unit of load on a model, per day
const unitCost = m => { const n = bizNow(), T = Object.values(n.need).reduce((a, v) => a + v, 0); return T > 0 ? runCost() * loadK(m, n.M) / T : 0; };
const costPer = p => { const n = bizNow(); let c = 0; for (const id in n.share[p] || {}) c += n.share[p][id] * unitCost(modelById(+id)); return c * (n.lp[p] || 0) * 30; }; // a month, per person
const apiTok = (m, rev) => rev / (bz().api.pr[m.id] || fairApi(m)); // millions of tokens a day
const costTok = m => unitCost(m) * .75 * fairApi(m) / (fairPlus() / 30); // per million tokens
const loadShare = () => { const n = bizNow(), o = {}; let t = 0; for (const id in n.by) for (const p in n.by[id]) { const v = n.by[id][p] * loadK(modelById(+id), n.M); o[p] = (o[p] || 0) + v; t += v; } return { by: o, t }; };

/* ---------- worth doing now. Each one can be done with a tap ---------- */
function bizTips() {
  return memo('tips', () => {
    const B = bz(), T = [], L = liveModels(); if (!L.length) return T; const g = bizGoal(), n = bizNow(), base = g.tot, add = (w, i, t, d, a, b) => T.push({ w, i, t, d, a, b }), serving = S.machines.filter(m => m.jobs.serve.length && running(m));
    if (!serving.length) { const m = S.machines.filter(m => m.on && !m.broken && vramOf(m) >= Math.min(...L.map(serveVram))).sort((a, b) => machineSpeed(b).srv - machineSpeed(a).srv)[0]; add(1e12, 'globe', 'Nobody can use it yet', m ? `Your models need a PC to run on. ${m.name} has room.` : 'None of your PCs have enough VRAM. Try a smaller precision, or a smaller model.', m ? 'bzadd:' + m.id : 'model:' + L[0].id, m ? 'Serve from ' + m.name : 'See the model'); return T; }
    const big = L.find(m => { const q = serveInfo(m); return !q.p.n || q.p.vram < q.need; }); if (big) { const V = Math.max(0, ...S.machines.filter(m => m.on && !m.broken).map(vramOf)), alt = Object.keys(QUANT).find(k => (!QUANT[k].tech || has(QUANT[k].tech)) && big.d.N * QUANT[k].b * 1.15 + .4 <= V && k !== big.quant), hold = S.machines.filter(m => m.on && !m.broken && vramOf(m) >= serveVram(big)).sort((a, b) => machineSpeed(b).srv - machineSpeed(a).srv)[0]; add(demandOf(big) * .5, 'gpu', `${big.name} has nowhere to run`, hold ? `${hold.name} has enough VRAM for it.` : `It needs ${fmtGB(serveVram(big))} of VRAM, and your biggest PC has ${fmtGB(V)}.${alt ? ` At ${QUANT[alt].name} it would fit.` : ''}`, hold ? 'bzadd:' + hold.id : alt ? `quant:${big.id}:${alt}` : 'open:rigs', hold ? `Serve from ${hold.name}` : alt ? `Switch it to ${QUANT[alt].name}` : 'See your rigs'); }
    const worst = L.filter(m => m !== big).map(m => [serveInfo(m), m]).sort((a, b) => (b[0].dem - b[0].inc) - (a[0].dem - a[0].inc))[0], short = worst && worst[0].room < RUSH;
    if (short) { const free = S.machines.filter(m => m.on && !m.broken && !m.jobs.serve.length && vramOf(m) >= worst[0].need).sort((a, b) => machineSpeed(b).srv - machineSpeed(a).srv)[0], lost = Math.max(base * .08, base * (1 / Math.max(.2, g.ok.plus || .2) - 1)), one = worst[0].room < 1; const d = one ? 'People are waiting in line all day, and some give up.' : 'It’s fine most of the day, but after dinner everybody logs on at once.'; if (free) add(lost, 'rigs', one ? 'Your servers are too small' : 'The evening rush is tight', `${d} ${free.name} could help.`, 'bzadd:' + free.id, `Add ${free.name}`); else { const low = B.plans.free.on ? whatIf(c => { c.plans.free.lim = 0; }) : null; add(lost, 'rigs', one ? 'Your servers are too small' : 'The evening rush is tight', `${d} More graphics memory bandwidth is what helps most.`, 'open:rigs', 'See your rigs'); if (low && B.plans.free.lim > 0 && low.tot > base * 1.01) add(low.tot - base, 'person', 'Free users are crowding out the rest', `Fewer free messages would bring in about ${money(low.tot - base)} more a day.`, 'bzlim:free:0', 'Set it to 3 a day'); } }
    if (B.stage > 1 && B.plans.free.on) for (const k in B.plans.free.use) { const m = modelById(B.plans.free.use[k]), h = helper(k); if (!m) continue; if (h && h.id !== m.id) { const w = whatIf(c => { c.plans.free.use[k] = h.id; }); add(Math.max(1, w.tot - base), 'person', `Give free users ${h.name}`, `It costs about ${Math.round((1 - loadK(h, 1000) / loadK(m, 1000)) * 100)}% less to run than ${m.name}, and it’s good enough to win them over.`, `bzuse:free:${k}:${h.id}`, 'Switch them'); } else if (!h && loadK(m, 1000) > loadK({ d: { N: .3, arch: 'dense' } }, 1000) && (loadShare().by.free || 0) > loadShare().t * .3) add(base * .02, 'star', 'A small copy would pay for itself', `Free users take ${Math.round((loadShare().by.free || 0) / loadShare().t * 100)}% of your servers because they all talk to ${m.name}. Train a small copy just for them.`, 'grow:' + m.id, 'Make a small copy'); }
    for (const p of ['plus', 'pro', 'team']) if (B.man[p] && B.plans[p].on && unlocked(p)) { const s = suggest(p), w = whatIf(c => { c.plans[p].price = s.price; }); if (w.tot > base * 1.025 + 1) add(w.tot - base, 'cash', B.stage < 2 ? `Your price is too ${B.plans[p].price > s.price ? 'high' : 'low'}` : `${PLN[p]} is priced too ${B.plans[p].price > s.price ? 'high' : 'low'}`, `$${s.price} a month would bring in about ${money(w.tot - base)} more a day.`, `bzprice:${p}:${s.price}`, `Set it to $${s.price}`); }
    // with too few servers it can pay to let fewer people talk more slowly, or to charge a bit more
    if (B.stage > 1 && B.plans.plus.on) { const now = B.plans.plus.lim, i = [0, 1, 2, 3].filter(i => i !== now).map(i => [i, whatIf(c => { c.plans.plus.lim = i; }).tot]).sort((a, b) => b[1] - a[1])[0]; if (i[1] > base * 1.06 + 1) add(i[1] - base, 'person', i[0] < now ? 'A lower Plus limit would make room' : 'You have room to be more generous', i[0] < now ? `At ${LIMS.plus[i[0]].n} messages a day your servers could fit more people, for about ${money(i[1] - base)} more a day.` : `At ${LIMS.plus[i[0]].n} messages a day more people would sign up, for about ${money(i[1] - base)} more a day.`, 'bzlim:plus:' + i[0], `Set it to ${LIMS.plus[i[0]].n} a day`); }
    if (short && !T.some(t => /^bzprice:plus/.test(t.a))) { const pr = nicePrice(fairPlus() * 1.35), w = whatIf(c => { c.plans.plus.price = pr; }); if (pr > B.plans.plus.price && w.tot > base * 1.06 + 1) add(w.tot - base, 'cash', 'You could charge more for now', `More people want in than you can serve. At $${pr} a month you’d make about ${money(w.tot - base)} more a day.`, `bzprice:plus:${pr}`, `Set it to $${pr}`); }
    if (B.api.on && B.man.api) for (const m of L) { const f = fairApi(m), y = B.api.pr[m.id] / f; if (!B.api.pr[m.id] || (y < 1.3 && y > .7)) continue; const w = whatIf(c => { c.api.pr[m.id] = f; }); if (w.tot > base * 1.01) add(w.tot - base, 'code', `${m.name} is ${y > 1 ? 'dear' : 'too cheap'} on the API`, `${B.mk < 1 && y > 1 ? `${B.mkW} cut its prices, and developers noticed. ` : ''}The going rate is $${f} per million tokens.`, `bzapi:${m.id}:${f}`, `Charge $${f}`); }
    if (B.hv > S.day && (B.plans.plus.lim > 1) && short) add(base * .06, 'heat', 'A few people never stop typing', 'Heavy users take far more than they pay for. A lower Plus limit slows them down, and most people never hit it.', 'bzlim:plus:1', 'Limit Plus to 50 a day');
    const old = L.filter(m => m.id === S.live[m.d.niche] && S.day - m.live > 28).sort((a, b) => demandOf(b) - demandOf(a))[0]; if (old) add(base * .05, 'train', `${old.name} is getting old`, 'People have heard everything it has to say. Teach it more, or train a new one.', 'grow:' + old.id, 'Train it more');
    if (B.auto && Object.keys(B.man).some(k => B.man[k])) { const a = B.stage > 1 && whatIf(c => { for (const p of PLK) if (unlocked(p) && B.man[p]) Object.assign(c.plans[p], p === 'free' ? {} : { price: nicePrice(fairOf(p)) }); }); if (a && a.tot > base * 1.08) add(a.tot - base, 'star', 'Autopilot thinks it can do better', `Its prices would bring in about ${money(a.tot - base)} more a day.`, 'bzauto', 'Let it set prices'); }
    return T.sort((a, b) => b.w - a.w);
  });
}
const money = v => '$' + Math.round(v).toLocaleString('en-US');
