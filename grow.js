// Models you keep: skills, more training, new lessons, bigger bodies and small copies. No page access here.
const SKILL = { know: ['Knowledge', 'books', 'Facts, names and dates'], reason: ['Reasoning', 'code', 'Working things out step by step'], code: ['Coding', 'code', 'Writing programs that run'], kind: ['Kindness', 'dialog', 'Listening, patience, bedside manner'], create: ['Creativity', 'books', 'Stories, jokes and style'], speed: ['Speed', '', 'How fast it answers'] };
const SKBASE = { chat: { know: 0, reason: -4, code: -25, kind: -2, create: -3 }, code: { know: -6, reason: 0, code: 6, kind: -14, create: -12 }, image: { know: -4, reason: -16, code: -30, kind: -6, create: 4 }, voice: { know: -6, reason: -12, code: -30, kind: 4, create: 0 } };
const SKUSE = { chat: ['know', 'reason', 'kind', 'create'], code: ['code', 'reason', 'speed'], image: ['create', 'know', 'speed'], voice: ['kind', 'create', 'speed'] }, LESSON = [0, 9, 15, 19, 22, 24], LMAX = 5;
function skillsOf(m, les = m.les || {}) {
  const w = {}, x = m.d.mix || {}, t = Object.values(x).reduce((a, v) => a + v, 0) || 1; for (const k in TYPES) w[k] = (x[k] || 0) / t; const p = n => (m.parts || []).some(q => q[0] === n), b = SKBASE[m.d.niche], c = m.d.niche === 'chat' ? 1 : .4, o = {};
  const add = { know: 20 * (w.books - .25) * c, reason: 16 * w.code * c + (p('Reasoning traces') ? 6 : 0), code: 45 * w.code * c - (c < 1 ? 11 : 0), kind: 22 * (w.dialog - .25) * c + (p('Human feedback') ? 3 : 0), create: 14 * (w.books - .2) * c };
  for (const k in b) o[k] = clamp(m.q + b[k] + add[k] + LESSON[Math.min(LMAX, les[k] || 0)], 1, 130); o.speed = clamp(100 - 16.5 * lg(effN(m.d) / .02) + { fp16: 0, int8: 6, int4: 12 }[m.quant || 'fp16'] + (has('spec') ? 7 : 0), 3, 110); return o;
}
const strong = (m, k) => k === 'speed' ? skillsOf(m).speed >= 62 : skillsOf(m)[k] >= m.q + 5;
const verOf = m => m.ver > 1 ? ` v${m.ver}` : '', loyal = m => Math.min(.12, ((m.ver || 1) - 1) * .012);
// people notice what a model is good at, and stick around for one that keeps getting better
const skillPull = m => { const s = skillsOf(m), u = SKUSE[m.d.niche].filter(k => k !== 'speed'), a = u.reduce((q, k) => q + s[k], 0) / u.length; return (1 + clamp((a - m.q) / 140, -.04, .08)) * (1 + loyal(m)) * (S.crew ? 1 + .018 * boost('launch') + (hasPerk('headline') ? .03 : 0) : 1); };
const GMODE = { more: ['Study more', 'Pick up where it left off, with your newest tricks and data.'], teach: ['Teach a skill', 'A short course in one thing. It forgets a tiny bit of the rest.'], grow: ['Grow it', 'Start a bigger model from this one’s weights. Cheaper than from scratch.'], shrink: ['Make a small copy', 'A little one that learns from the big one. Fits on cheaper cards.'] };
const spMix = m => { const o = {}; for (const t of NICHES[m.d.niche].uses) if ((m.d.mix[t] || 0) > 0 && tokAvail(t)) o[t] = m.d.mix[t]; if (!Object.keys(o).length) for (const t of NICHES[m.d.niche].uses) if (tokAvail(t)) o[t] = 40; return o; };
// picks precision, batch size and memory savers for you: the fastest that fits
function autoFit(d) {
  const p = pool(poolOf('train')); let best = null, sp = 0; for (const [k, q] of Object.entries(PREC)) { if (q.tech && !has(q.tech)) continue; if (p.n && p.gen < q.gen) continue; for (const b of [16, 8, 4, 2, 1]) for (const c of has('ckpt') ? [false, true] : [false]) { const x = { ...d, prec: k, batch: b, ckpt: c, opt8: has('opt8') }; if (p.n && trainVram(x).total > p.vram) continue; const s = p.n ? trainSpeed(x, p) : 1; if (s > sp) { sp = s; best = x; } } }
  const o = best || { ...d, prec: has('fp16') ? 'fp16' : 'fp32', batch: 1, ckpt: has('ckpt'), opt8: has('opt8') }; o.lr = Math.round(lrBest(o, o.cosine ? 0 : .25) * 20) / 20; return o;
}
function growPlan(m, mode, amt, sk) {
  const d = { name: m.name, niche: m.d.niche, N: m.d.N, arch: m.d.arch, mix: spMix(m), from: m.id, mode, amt, cosine: has('cosine'), wk: 1 };
  if (mode === 'more') { d.tok0 = Math.min(m.tokT || m.d.tok, idealTok(d) * 2); d.tok = idealTok(d) * amt; }
  if (mode === 'teach') { d.sk = sk; d.tok = idealTok(d) * .28; const t = SKILL[sk][1]; d.mix = tokAvail(t) ? { [t]: 70, ...(tokAvail('dialog') && t !== 'dialog' ? { dialog: 30 } : tokAvail('web') ? { web: 30 } : {}) } : { ...d.mix, [t]: 50 }; }
  if (mode === 'grow') { d.N = +(m.d.N * amt).toPrecision(3); d.tok = idealTok(d); d.wk = .88; }
  if (mode === 'shrink') { d.N = +(m.d.N / amt).toPrecision(3); d.tok = idealTok(d) * .7; d.wk = .7; }
  return autoFit(d);
}
// what it would score. Used for the forecast and for the real thing
function growScore(m, d, health) {
  if (d.mode === 'teach') { const n = (m.les || {})[d.sk] || 0, g = [.3, .2, .1, 0, 0][n] || 0, parts = m.parts.filter(x => x[0] !== 'Lessons'), was = (m.parts.find(x => x[0] === 'Lessons') || [0, 0])[1], v = Math.min(1.5, was + g + Math.min(0, health - .88) * 6); return { q: Math.max(1, m.q - was + v), parts: [...parts, ['Lessons', v, `Extra courses: ${Object.entries({ ...(m.les || {}), [d.sk]: n + 1 }).map(([k, c]) => `${SKILL[k][0].toLowerCase()}${c > 1 ? ` x${c}` : ''}`).join(', ')}.`]] }; }
  const sc = scoreOf(d, health), old = m.parts.find(x => x[0] === 'Lessons'); if (old) sc.parts.push(['Lessons', old[1], old[2]]); const x = Math.min(1.5, (m.rounds || 0) * .3 + .3); if (d.mode !== 'shrink') sc.parts.push(['Experience', x, `${(m.rounds || 0) + 1} extra round${m.rounds ? 's' : ''} of training behind it.`]);
  let q = sc.parts.reduce((a, z) => a + z[1], 0); if (d.mode === 'shrink') { const g = Math.max(0, (m.q - q) * .42); sc.parts.push(['Learned from its big sibling', g, `${m.name} checked its homework.`]); q += g; } return { q: Math.max(1, q), parts: sc.parts, risk: sc.mi.risk };
}
const growNext = (m, d) => { const s = growScore(m, d, .97), les = { ...(m.les || {}) }; if (d.mode === 'teach') les[d.sk] = Math.min(LMAX, (les[d.sk] || 0) + 1); const x = { ...m, q: s.q, parts: s.parts, d: { ...m.d, N: d.N, arch: d.arch, mix: d.mode === 'teach' ? m.d.mix : d.mix }, les }; return { ...s, m: x, sk: skillsOf(x), les }; };
function growDone(r) {
  const d = r.d, m = modelById(d.from); if (!m) return null; const s = growScore(m, d, r.health), was = m.q, rec = s.q > S.stat.best, ins = Math.max(1, Math.round(s.q / (d.mode === 'teach' ? 45 : d.mode === 'grow' ? 14 : 24))) + (rec && d.mode === 'grow' ? 3 : 0), loss = r.loss.filter((_, i) => i % 3 === 0); S.stat.runs++; S.stat.grown = (S.stat.grown || 0) + 1; S.run = null;
  const lab1 = { more: 'Studied more', teach: `Learned ${d.sk ? SKILL[d.sk][0].toLowerCase() : ''}`, grow: `Grew to ${fmtN(d.N)}`, shrink: `Small copy, ${fmtN(d.N)}` }[d.mode], hist = m.hist || [{ v: m.ver || 1, q: m.q, d: m.born, t: 'First trained' }], clean = { niche: d.niche, N: d.N, arch: d.arch, mix: d.mode === 'teach' ? m.d.mix : d.mix, prec: d.prec, batch: d.batch, tok: d.tok, lr: d.lr, name: m.name, ckpt: d.ckpt, opt8: d.opt8 };
  S.ins += ins; const dealers = q => { const o = S.stat.best; S.stat.best = Math.max(o, q); const got = Object.values(P).filter(p => p.deal > o && p.deal <= q); if (got.length) emit('good', `Data center dealers saw your score. They’ll now sell you the ${got.slice(0, 2).map(p => p.name).join(' and the ')}${got.length > 2 ? ` and ${got.length - 2} more` : ''}.`); };
  if (d.mode === 'more' || d.mode === 'teach') {
    if (d.mode === 'more' && s.q < was - .2) { bump(); emit('warn', `The new version of ${m.name} came out worse, ${s.q.toFixed(1)} against ${was.toFixed(1)}. You kept the old one. +${ins} insight.`); return m; }
    Object.assign(m, { q: s.q, parts: s.parts, loss, ver: (m.ver || 1) + 1, ins, upd: S.day, graded: 0 }); if (d.mode === 'teach') { (m.les ||= {})[d.sk] = Math.min(LMAX, (m.les[d.sk] || 0) + 1); } else { m.rounds = (m.rounds || 0) + 1; m.tokT = d.tok0 + d.tok; m.d = { ...m.d, ...clean }; }
    m.hist = [...hist, { v: m.ver, q: m.q, d: S.day, t: lab1 }].slice(-12); if (m.live) { m.live = S.day - (S.day - m.live) * (d.mode === 'teach' ? .88 : .6); S.hype = clamp(S.hype + (d.mode === 'teach' ? .015 : .04), .6, 1.8); setLine(bz().line); if (S.live[d.niche] === m.id && typeof rivCheck === 'function') rivCheck(); }
    dealers(m.q); bump(); emit('model', m, was); return m;
  }
  const big = d.mode === 'grow', n = { id: uid(), name: big ? m.name : `${m.name.slice(0, 17)} mini`, d: clean, q: s.q, parts: s.parts, risk: s.risk || m.risk, loss, born: S.day, ins, quant: big ? m.quant : m.quant, tier: m.tier, tone: m.tone, earned: 0, les: { ...(m.les || {}) }, rounds: big ? (m.rounds || 0) + 1 : 0, ver: big ? (m.ver || 1) + 1 : 1, fam: m.id, small: big ? 0 : 1, hist: big ? [...hist, { v: (m.ver || 1) + 1, q: s.q, d: S.day, t: lab1 }].slice(-12) : [{ v: 1, q: s.q, d: S.day, t: `Learned from ${m.name}${verOf(m)}` }] };
  S.models.unshift(n); dealers(n.q); bump(); emit('model', n, big ? was : 0); return n;
}
