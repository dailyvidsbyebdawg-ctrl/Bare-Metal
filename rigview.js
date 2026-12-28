// The Rigs page: every machine with its picture, muscle, memory and power, or folded down to small tiles.
const RVSORT = [['at', 'Newest'], ['s', 'Speed'], ['v', 'VRAM'], ['w', 'Power'], ['t', 'Heat']];
const rvList = () => ((S.fold ||= {}).rvm ?? (S.machines.length > 40 ? 'tiles' : 'list')) !== 'tiles';
const tflops = m => m.sys ? P[m.sys].tf || 0 : m.parts.gpu.reduce((a, g) => a + (g.dead ? 0 : P[g.id].tf || 0), 0);
const tfSay = v => v >= 10000 ? (v / 1000).toFixed(1) + ' PFLOPS' : `${v < 10 ? +v.toFixed(1) : Math.round(v).toLocaleString('en-US')} TFLOPS`;
const rvSpd = v => v < 1 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.round(v).toLocaleString('en-US');
const rigEarns = m => { const sp = machineSpeed(m); return loadPlan(m).items.reduce((q, i) => { if (i.k === 'rent') return q + sp.r * .9 * i.eff; if (i.k !== 'serve') return q; const s = poolOf('serve', i.id).reduce((z, y) => z + machineSpeed(y).srv * jobEff(y, 'serve', i.id), 0); return q + (s ? serveInfo(modelById(i.id)).inc * sp.srv * i.eff / s : 0); }, 0); };
const rigStand = m => { if (m.desk) return 'On your desk'; if (isRack(m)) return `In a rack, ${plural(unitsOf(m), 'slot')}`; const s = rigSlots().find(q => q.k === m.at); return s ? s.n : 'On the floor'; };
// what fits on a small tile: how many cards, and which
const tileSay = m => { if (m.sys) { const w = P[m.sys].name.replace(/^(NVIDIA|Supermicro|AMD) /, '').replace(/,.*$/, '').split(' '); return [w[0], w.slice(1).join(' ')]; } const L = [...new Set(m.parts.gpu.map(g => P[P[g.id].ref || g.id].name))]; return [cardsOf(m) + 'x', L.length > 1 ? 'mixed' : shortN({ name: L[0] || '' }).replace(/^(GeForce|Radeon|Arc|Tesla|Instinct|RTX|GTX|RX|Pro|Quadro) /g, '').replace(/^(RTX|GTX|RX|Pro) /, '').replace(/ ?\d+ ?GB.*$/, '')]; };
// the order stays put while you read, so nothing jumps out from under your finger
function rvOrder() {
  const k = S.fold.rvo || 'at', key = k + '|' + S.machines.map(m => m.id).sort().join(), now = performance.now(), c = rvOrder.c;
  if (!c || c.key !== key || now - c.t > 30000) { const v = { at: m => S.machines.indexOf(m), s: m => machineSpeed(m).s, v: vramOf, w: m => wattsOf(m, 1), t: m => running(m) ? gpuTemp(m) : 0 }[k]; rvOrder.c = { key, t: now, ids: S.machines.map(m => [m.id, v(m)]).sort((a, b) => b[1] - a[1]).map(q => q[0]) }; } else c.t = now;
  return rvOrder.c.ids.map(id => S.machines.find(m => m.id === id)).filter(Boolean);
}
// real pictures of the PC you built. They're taken again when a part or the paint changes
const RVPIC = new Map(), rvSig = m => [Object.values(m.parts).flat().map(x => x ? x.id + (x.mt ?? '') + (x.out || '') + (x.dead ? 'x' : '') : '').join(), m.look ? JSON.stringify(m.look) : '', m.broken ? 1 : 0].join('|');
const rvPic = m => { if (m.sys) return photo(m.sys, 4); const c = RVPIC.get(m.id); return c && c.s === rvSig(m) ? `<img src="${c.u}" alt="">` : `<img ${c ? `src="${c.u}"` : ''} data-rvp="${m.id}" alt="">`; };
function rvTick() { // one picture per frame, and only for rigs near the screen
  const L = document.querySelectorAll('[data-rvp]'); for (const im of L) { const b = im.getBoundingClientRect(); if (b.bottom < -300 || b.top > innerHeight + 500) continue; const m = mach(im.dataset.rvp); im.removeAttribute('data-rvp'); if (!m || m.sys) return; const el = W3.R.domElement, n = Math.min(340, el.width, el.height), q = W3.shot(m, n, .12, .04, 4), c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').drawImage(...q, 0, 0, n, n); const u = c.toDataURL('image/jpeg', .84); RVPIC.set(m.id, { s: rvSig(m), u }); im.src = u; for (const id of RVPIC.keys()) if (!mach(id)) RVPIC.delete(id); return; }
}
const rvCard = m => {
  const p = loadPlan(m), sp = machineSpeed(m), T = gpuTemp(m), V = vramOf(m), on = running(m), W = on ? wattsOf(m) / 1000 : 0, mx = peakKw(m), b = m.parts, sick = sickOf(m), open = (UI.f.rvx || []).includes(m.id), earn = on ? rigEarns(m) : 0, cost = W * 24 * kwhNow(), pl = plugs(), row = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  const bar = (n, now, top, w, c, bad) => `<div class="rvb ${bad ? 'bad' : ''}"><span>${n}</span><b>${now}<small>${top}</small></b><i><s style="width:${clamp(w * 100, 0, 100)}%;background:${c}"></s></i></div>`;
  return `<article class="rig rv ${m.broken ? 'down' : ''}"><button class="rgo" data-a="rig:${m.id}">${rvPic(m)}<span><strong>${esc(m.name)}</strong><small>${m.sys ? P[m.sys].name : gpuList(m)}</small><small class="rvd"><i class="${m.broken ? 'r' : on ? 'g' : ''}"></i>${doing(m)}</small>${sick.length && !m.broken ? `<em>${m.sys ? 'Needs a service' : `${KINDS[P[sick[0].id].kind]} acting up`}</em>` : ''}</span></button>
  <div class="rvs"><div><small>Training speed</small><b>${rvSpd(sp.s)}</b></div><div><small>Serving speed</small><b>${rvSpd(sp.srv)}</b></div><div class="${on && T > 83 ? 'neg' : ''}"><small>GPU temp</small><b>${on ? Math.round(T) + '°C' : 'Off'}</b></div></div>
  ${bar('Power', `${kwf(W)} now`, `${kwf(mx)} max`, W / mx, '#e08a1e')}${bar('VRAM', `${p.vram < 10 ? +p.vram.toFixed(1) : Math.round(p.vram)} GB used`, `${fmtGB(V)} total`, p.vram / Math.max(.01, V), '#4f6bd8', on && p.spill < 1)}
  <div class="rvb ${p.total > 1.001 ? 'bad' : ''}"><span>GPU load</span><b>${pc0(p.total)}</b>${loadBar(m)}</div>
  ${m.broken ? '' : p.spill < 1 ? '<small class="warnl">Out of VRAM, so its jobs crawl</small>' : p.total > 1.001 ? '<small class="warnl">Overloaded. Each job slows down</small>' : sp.notes.length ? `<small class="warnl">${sp.notes[0]}</small>` : ''}
  <button class="jfold" data-a="rvx:${m.id}" aria-expanded="${open}"><span>${tfSay(tflops(m))}${earn > .5 ? `, earns ${usd(earn)} a day` : ''}</span><b>${open ? 'Less' : 'More'}</b></button>
  ${open ? `<dl class="rvm">${row('GPU memory speed', bwf(bwOf(m)))}${b ? row('CPU', P[b.cpu.id].name) + row('Memory', `${fmtGB(b.ram.reduce((a, r) => a + P[r.id].gb, 0))}, ${plural(b.ram.length, 'stick')}`) + row('Storage', fmtGB(drvGb(b))) + row('Power supply', `${P[b.psu.id].w} W, ${on ? pc0(psuLoad(m)) + ' used' : 'off'}`) : row('GPUs', cardsOf(m))}${row('Plugged into', hardwired(m) ? 'The main panel' : pl.length > 1 ? ckName(m.ck) : 'The only outlet')}${row('Stands', rigStand(m))}${row('Noise', on ? Math.round(noiseOf(m)) + ' dBA' : 'Silent')}${row('Power cost', `${usd(cost)} a day`)}</dl>` : ''}${roles(m)}</article>`;
};
const rvTile = m => { const c = jobsOn(m).map(k => ROLE[k][1]), n = c.length, [a, b] = tileSay(m); return `<button data-a="rig:${m.id}" class="${unitsOf(m) > 2 ? 'big' : ''}" style="--c:${m.broken ? '#cf3524' : !n ? '#77716a' : n < 2 ? c[0] : `linear-gradient(135deg,${c.map((x, i) => `${x} ${i / n * 100}% ${(i + 1) / n * 100}%`).join()})`}" aria-label="${esc(m.name)}"><b>${a}</b>${b ? `<span>${b}</span>` : ''}</button>`; };
function rigWall() {
  const list = rvList(), L = rvOrder(), n = UI.f.rvn || 20, all = S.machines, now = all.reduce((a, m) => a + (running(m) ? wattsOf(m) / 1000 : 0), 0), top = all.reduce((a, m) => a + peakKw(m), 0), sup = supplyKw();
  return `<div class="rvp"><div><b>${kwf(now)}</b><small>Drawn now</small></div><div class="${top > sup ? 'neg' : ''}"><b>${kwf(top)}</b><small>All flat out</small></div><div><b>${kwf(sup)}</b><small>Your supply</small></div></div>
  ${all.length > 1 ? `<div class="rvt"><button data-a="rvm:list" aria-pressed="${list}">Detailed</button><button data-a="rvm:tiles" aria-pressed="${!list}">Compact</button></div><div class="rvo" role="group" aria-label="Sort by">${RVSORT.map(([k, t]) => `<button data-a="rvo:${k}" aria-pressed="${(S.fold.rvo || 'at') === k}">${t}</button>`).join('')}</div>` : ''}
  ${list ? `<div class="rvl">${L.slice(0, n).map(rvCard).join('')}</div>${L.length > n ? btn('rvn', `Show ${Math.min(20, L.length - n)} more`) : ''}` : `<div class="map rvg">${L.map(rvTile).join('')}</div><p class="hint">Each tile is a machine, colored by its jobs. Tap one to open it.</p>`}`;
}
const rvStay = f => { const b = $('#sheet-body'), y = b.scrollTop; f(); snd('tap'); render(); b.scrollTop = y; };
const RVACT = {
  rvm: k => rvStay(() => { (S.fold ||= {}).rvm = k; }), rvo: k => rvStay(() => { (S.fold ||= {}).rvo = k; rvOrder.c = null; UI.f.rvn = 20; }), rvn: () => rvStay(() => { UI.f.rvn = (UI.f.rvn || 20) + 20; }),
  rvx: id => rvStay(() => { const L = UI.f.rvx ||= [], i = L.indexOf(+id); i < 0 ? L.push(+id) : L.splice(i, 1); }),
};
