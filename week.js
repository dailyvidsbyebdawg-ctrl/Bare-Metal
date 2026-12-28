// One thing at a time: what's shown when, where to go next, and folding away what can wait.
/* ---------- folds: extra detail stays closed until you want it ---------- */
const foldOn = (k, d = 0) => { const v = (S.fold ||= {})[k]; return v === undefined ? d : v; };
const fold = (k, title, sub, body, d = 0) => { const on = foldOn(k, d); return `<div class="fold ${on ? 'on' : ''}"><button data-a="fold:${k}:${d}" aria-expanded="${!!on}"><span><strong>${title}</strong>${sub ? `<small>${sub}</small>` : ''}</span><i>${I.next || ''}</i></button>${on ? `<div class="foldb">${body}</div>` : ''}</div>`; };
/* ---------- apps turn up when there's a use for them ---------- */
const newbie = () => S.day < 10 && S.place < 1 && !S.loop;
const APPAT = { biz: () => S.done.deploy, run: () => S.run || S.stat.runs, power: () => S.machines.length > 1 || S.tripped || S.room > 29 || S.bench && S.bench.case, parts: () => S.inv.some(x => P[x.id].kind !== 'paste') || S.orders.length || S.machines.length > 1, pets: () => S.cat || S.tanks.length || S.catAsk || S.fishAsk, '!decorate': () => S.stat.runs, album: () => S.stat.runs, awards: () => S.stat.runs, crew: () => S.place > 1 || (S.crew && S.crew.L.length), town: () => S.outSeen };
function appOn(k) { if (k === 'aqua') return !!(S.aqua && (S.aqua.own || aqPool('buy') > 0)) || !!S.aqAd; const A = (S.apps ||= {}); if (A[k]) return true; const f = APPAT[k]; if (f && newbie() && !f()) return false; if (k === 'crew' && S.place < 2 && !f()) return false; A[k] = f && newbie() ? 1 : 2; return true; }
const appNew = k => S.apps && S.apps[k] === 1, appSeen = k => { for (const q of k === 'pets' ? ['pets', '!decorate', 'album', 'awards'] : [k]) if (S.apps && S.apps[q] === 1) S.apps[q] = 2; };
// strangers, animals and rivals wait until the first model is done
const settled = d => !newbie() || (S.stat.runs > 0 && S.day > d);
/* ---------- the goal: tap it to go there, or follow the marker ---------- */
const desk0 = () => (S.machines.find(m => m.desk) || S.machines[0] || {}).id;
const GOALGO = [['open:design', 'desk'], ['open:run', 'desk'], [() => { const m = S.models.find(m => !m.live); return m ? 'model:' + m.id : 'open:models'; }, 'desk'], [() => 'rig:' + desk0(), 'machine'], ['open:ubay', 'desk'], ['gbox', 'door'], ['gbench', 'bench'], ['open:research', 'desk'], ['open:biz', 'desk'], ['open:design', 'desk'], ['open:msgs', ''], ['open:nestly', 'desk']];
function goalGo() { const g = goal(); if (!g || S.tripped || (S.ckoff && S.ckoff.length)) return S.tripped || (S.ckoff && S.ckoff.length) ? ['', 'breaker'] : null; const i = GOALS.indexOf(g), q = GOALGO[i] || [/score/.test(g[0]) ? 'open:design' : 'open:nestly', 'desk']; return [typeof q[0] === 'function' ? q[0]() : q[0], q[1]]; }
function guideTick() {
  const e = $('#guide'); if (!e) return; const q = !UI.cur && !W3.benchOn && !W3.DM.on && !PM.on && !W3.OUT.on && !VISIT && !W3.auto && playing && $('#talk').hidden && (newbie() || S.tripped) && goalGo(), s = q && q[1] && W3.stations().find(s => s.id === q[1]), p = s && !(W3.near && W3.near.id === s.id) && !(q[1] === 'door' && !S.orders.some(o => o.here)) && W3.project(s.x, (s.y || 1.2) + .25, s.z);
  e.hidden = !p; if (p) e.style.transform = `translate(${clamp(p[0] * SCR.w - SCR.l, 26, SCR.w - 26)}px,${clamp(p[1] * SCR.h - SCR.t, 150, SCR.h - 150)}px)`;
}
const gotText = g => { const L = g.filter(o => o.item.id); return !L.length ? 'Picked up an empty box.' : L.length < 3 ? `Picked up ${L.map(o => P[o.item.id].name).join(' and ')}.` : `Picked up ${L.length} parts.`; };
const goalIn = g => `<span>${g}</span>${I.next || ''}`;
const WEEKACT = {
  fold: (k, d) => { S.fold ||= {}; S.fold[k] = foldOn(k, +d) ? 0 : 1; snd('tap'); const b = $('#sheet-body'), y = b.scrollTop; render(); b.scrollTop = y; },
  goalgo: () => { const q = goalGo(); if (!q || !q[0]) return; if (W3.OUT.on || VISIT) return toast('info', 'Head home first.'); const [k, v] = q[0].split(':'); snd('tap'); if (k === 'open') openPanel(v, null, v === 'msgs' ? 'phone' : 'pc'); else if (k === 'model') openPanel('model', v, 'pc'); else ACT[k](v); },
  gbox: () => { if (S.orders.some(o => o.here)) { UI.cur && closePanel(); W3.near = null; const g = collect(); if (g.length) { snd('click'); W3.doorOpen(1.1); W3.refresh(true); toast('good', gotText(g)); save(); } } else { const o = S.orders.filter(o => !o.pick).sort((a, b) => a.eta - b.eta)[0]; toast('info', o ? `It’s on the way. About ${daysf(Math.max(.04, o.eta - S.day))} to go.` : 'It’s waiting at Micro Hub, across the street.'); } },
  gbench: () => { if (UI.cur) closePanel(); openBench(); }, rtab: k => { UI.f.rt = k; snd('tap'); render(); $('#sheet-body').scrollTop = 0; },
};
