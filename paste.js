// Thermal paste: one quick squeeze on the CPU before the cooler goes on, and the tubes you keep in the drawer.
const timName = b => { const t = b && b.cooler && b.cooler.tim; return !t || !P[t.k] ? 'Factory paste' : `${t.k === 'packet' ? 'Free cooler paste' : P[t.k].line}, ${t.q > .85 ? 'a good even spread' : t.q > .65 ? 'a decent spread' : 'a bit uneven'}`; };
const pasteCol = k => P[k].lm ? '#d5dadd' : ({ 'Kryonaut Extreme': '#d884a6', 'Arctic MX-6': '#8b9094', Duronaut: '#8d9296', 'Arctic Silver 5': '#9aa0a5', Kryonaut: '#a3a8ab' })[P[k].line] || '#bfc4c7';
const softTim = c => ['stock', 'low'].includes(P[c].st) && c === 'stock'; // bare aluminum underneath, which liquid metal eats
const drawer = () => tubes().sort((a, b) => P[b.id].r - P[a.id].r || tubeLeft(a) - tubeLeft(b));
// the tube you used last, or else the best ordinary one you have
const favTube = (noLm, need = 0) => { const L = drawer().filter(x => !noLm || !P[x.id].lm), ok = x => tubeLeft(x) >= need; return L.find(x => x.uid === S.ptube && ok(x)) || L.find(x => !P[x.id].lm && ok(x)) || L.find(x => !P[x.id].lm) || PACKET; };
const leftText = (x, used = 0) => x.id === 'packet' ? 'Comes with the cooler' : `${Math.max(0, tubeLeft(x) - used).toFixed(1)} g left`;

/* ---------- on the workbench ---------- */
function pasteStart(it) {
  if (B.paste || !S.bench.cpu) { if (!S.bench.cpu) { toast('warn', 'The CPU goes in first. The cooler sits on top of it.'); snd('no'); } return; }
  const cpu = P[S.bench.cpu.id], al = softTim(it.id) ? 1 : 0; delete it.tim;
  B.paste = { it, cpu, al, tube: favTube(al, pasteUse(cpu, 'packet')), amt: 0, base: 0, st: 0, t: 0, hold: 0, auto: 0, over: 0, snd: 0 }; B.sel = null; B.kind = 'cooler';
  const s = W3.slots(P[S.bench.case.id], S.bench.board).cpu[0]; W3.pasteAt = [s[0], s[1], s[2] + .08]; W3.benchDraw(); benchUI();
}
function pasteStop() { const U = B.paste; if (U && !U.st) spendTube(U); B.paste = null; W3.pasteAt = null; }
const pasteG = (U, a) => a / .5 * pasteUse(U.cpu, U.tube.id);
const spendTube = U => { const g = pasteG(U, U.amt - U.base); if (g > 0) useTube(U.tube, g); U.base = U.amt; };
const okAmt = a => a >= .42 && a <= .62;
function pasteUI(el, top) {
  const U = B.paste, tr = el.querySelector('.tubes'), sc = tr ? tr.scrollLeft : 0; if (U.st) { el.innerHTML = `<header>${top}<p>Cooler going on</p></header><div class="tray"></div><div class="pbtn off"></div>`; return; }
  U.L ||= [U.tube, ...drawer(), PACKET].filter((x, i, a) => a.indexOf(x) === i).sort((a, b) => U.al * ((P[a.id].lm || 0) - (P[b.id].lm || 0))); const all = U.L.filter(x => x === PACKET || S.inv.includes(x)), big = U.over > .02;
  el.innerHTML = `<header>${top}<p id="psay" aria-live="polite">${pasteSay(U)}</p>${big || U.auto ? '' : btn('pauto', 'Do it for me')}</header>
  <div class="tray tubes">${all.map(x => { const no = U.al && P[x.id].lm; return `<button data-a="ptube:${x.uid}" aria-pressed="${x === U.tube}" class="${no ? 'nofit' : ''}">${photo(x.id)}<span><strong>${x.id === 'packet' ? 'Free cooler paste' : P[x.id].line}</strong><small data-t="${x.uid}">${no ? 'Would eat this cooler' : leftText(x)}</small><small>${tempWord(P[x.id])}</small></span></button>`; }).join('')}</div>
  ${big ? `<div class="pbtn">${btn('predo', 'Wipe it off', 'pri big')}${P[U.tube.id].lm ? '' : btn('pdone', 'Leave it', 'big')}</div>` : `<div class="pbtn"><button class="btn pri big" data-hold="1">Hold to squeeze</button>${U.amt > .12 && U.amt < .42 && !U.hold ? btn('pdone', 'That’s enough', 'big') : ''}</div>`}`; const t2 = el.querySelector('.tubes'); if (t2 && sc) t2.scrollLeft = sc;
}
function pasteSay(U) {
  const a = U.amt; if (U.auto) return 'Watch and learn'; if (U.empty) return 'That tube’s empty. Pick another'; if (U.over > .02) return P[U.tube.id].lm ? 'Too much. That would short the board' : 'Too much. It’ll squeeze out the sides';
  return okAmt(a) ? U.hold ? 'Perfect. Let go!' : 'Perfect' : U.hold ? a > .28 ? 'A little more' : 'Keep squeezing' : a > .02 ? 'A bit more' : 'Hold until it’s green';
}
const pasteHold = on => { const U = B.paste; if (!U || U.st || U.auto || U.hold === on) return; if (on && (U.over > .02 || U.empty)) return; U.hold = on; if (!on) { if (okAmt(U.amt)) return pasteDone(); if (U.amt > .62) U.over = U.amt - .62; benchUI(); } };
function pasteDone(q) {
  const U = B.paste; if (!U || U.st) return; spendTube(U); const a = U.amt; U.q = q || (okAmt(a) ? 1 - Math.abs(a - .52) * .8 : a < .42 ? clamp(.35 + a * 1.2, .35, .84) : clamp(.84 - (a - .62) * .6, .55, .84));
  if (U.tube.id !== 'packet') S.ptube = U.tube.uid; U.it.tim = { k: U.tube.id, q: +U.q.toFixed(2) }; S.stat.cpup = (S.stat.cpup || 0) + 1; U.st = 1; U.t = 0; U.hold = 0; snd('click'); benchUI();
}
const PASTEACT = {
  ptube: u => { const U = B.paste, x = +u ? inv(u) : PACKET; if (!U || U.st || U.auto || !x) return; if (U.al && P[x.id].lm) { snd('no'); return toast('warn', 'Liquid metal dissolves aluminum, and that’s what this cooler is made of underneath. Use an ordinary paste.'); } if (x === U.tube) return; const was = P[U.tube.id].line; spendTube(U); if (was !== P[x.id].line && !U.empty) { U.amt = U.base = 0; } U.tube = x; U.empty = 0; U.over = 0; snd('tap'); benchUI(); },
  pauto: () => { const U = B.paste; if (!U || U.st) return; U.auto = 1; U.hold = 0; snd('tap'); benchUI(); }, pdone: () => pasteDone(), predo: () => { const U = B.paste; if (!U || U.st) return; spendTube(U); U.amt = U.base = 0; U.over = 0; if (U.tube.id !== 'packet' && tubeLeft(U.tube) <= .04) U.tube = favTube(U.al); snd('cable'); benchUI(); },
  // from a machine's page: take the cooler off and do it again
  cpaste: id => { const m = mach(id); if (!m || !m.parts) return; if (S.bench && S.bench.case) return toast('warn', 'Clear the workbench first. There’s a build on it.'); openBench(m); const c = W3.benchOn && S.bench.cooler; if (!c) return; S.bench.cooler = null; S.inv.push(c); snd('lever'); pasteStart(c); },
  gtube: () => { const L = [...drawer().filter(x => !P[x.id].lm), PACKET], i = L.findIndex(x => x.uid === gpuTube().uid); FIX.tb = L[(i + 1) % L.length].uid; snd('tap'); fixUI(); },
};
/* ---------- the same tubes, for graphics cards ---------- */
const gpuTube = () => { const x = FIX.tb && drawer().find(q => q.uid === FIX.tb && !P[q.id].lm); return FIX.tb === 0 ? PACKET : x || favTube(1); };
const tubePick = () => { const t = gpuTube(), n = drawer().filter(x => !P[x.id].lm).length; return `</p><p class="ptb">${photo(t.id)}<span><b>${t.id === 'packet' ? 'Free leftover paste' : P[t.id].line}</b><small>${t.id === 'packet' ? 'It’ll do. Micro Hub sells better.' : leftText(t)}</small></span>${n ? btn('gtube', 'Change') : ''}`; };

/* ---------- thumb on the glass, or on the big button ---------- */
document.addEventListener('pointerdown', e => { if (!B.paste || !W3.benchOn || !(e.target.id === 'view' || (e.target.closest && e.target.closest('[data-hold]')))) return; pasteHold(1); });
for (const k of ['pointerup', 'pointercancel', 'blur']) addEventListener(k, () => pasteHold(0)); document.addEventListener('contextmenu', e => { if (B.paste) e.preventDefault(); });

/* ---------- drawing it ---------- */
(() => {
  const T = THREE; let G = null, K = null; const up = new T.Vector3(1, 0, 0), dir = new T.Vector3(.5, .52, .69).normalize();
  const kiss = new T.LatheGeometry([[.001, 1.02], [.07, .86], [.2, .68], [.45, .53], [.75, .4], [.95, .22], [1, .08], [.97, 0]].reverse().map(q => new T.Vector2(q[0], q[1])), 28); kiss.rotateX(Math.PI / 2); const drop = new T.SphereGeometry(1, 28, 14, 0, 6.2832, 0, Math.PI / 2); drop.rotateX(Math.PI / 2); drop.scale(1, 1, .62);
  const ringG = new T.RingGeometry(.93, 1.07, 44);
  function make(fx) {
    const U = B.paste, big = cpuSize(U.cpu) === 2; K = U; G = new T.Group(); G.position.set(...W3.pasteAt); G.R = big ? .062 : .088; const e = .19;
    G.at = big ? [[-e, e * .8], [e, e * .8], [0, 0], [-e, -e * .8], [e, -e * .8]] : [[0, 0]]; G.dots = G.at.map(([x, y]) => { const m = new T.Mesh(kiss, new T.MeshStandardMaterial()), r = new T.Mesh(ringG, new T.MeshBasicMaterial({ transparent: true, opacity: .95, toneMapped: false, depthWrite: false })); m.position.set(x, y, 0); r.position.set(x, y, .006); r.scale.setScalar(G.R); m.castShadow = true; m.visible = false; G.add(m, r); return { m, r }; }); fx.add(G);
  }
  function tube() { const U = K; if (G.tb) G.remove(G.tb); G.tu = U.tube; const g = G.tb = W3.syringe(U.tube.id); g.quaternion.setFromUnitVectors(up, dir); g.scale.setScalar(.8); G.add(g); const c = pasteCol(U.tube.id), lm = P[U.tube.id].lm; for (const d of G.dots) { d.m.geometry = lm ? drop : kiss; Object.assign(d.m.material, { roughness: lm ? .06 : .36, metalness: lm ? 1 : .12 }); d.m.material.color.set(c); } G.in = 0; }
  W3.pasteStep = (dt, bg, fx) => {
    const U = B.paste; if (!U || G && K !== U) { if (G) { G.removeFromParent(); G = null; K = null; } if (!U) return; } if (!G || !G.parent) make(fx); if (G.tu !== U.tube) tube();
    U.t += dt; U.snd -= dt; G.in = Math.min(1, G.in + dt * 3.2);
    if (!U.st) {
      if (U.auto && U.t > .1 && G.in >= 1) { U.hold = 1; if (U.amt >= .5) { U.hold = 0; return pasteDone(.84); } }
      if (U.hold && G.in > .6 && !U.empty) {
        U.amt = Math.min(1, U.amt + dt * (okAmt(U.amt) && !U.auto ? .15 : .36) * (G.at.length > 1 ? .7 : 1)); if (U.snd < 0) { U.snd = .24; snd('squeeze'); }
        if (U.tube.id !== 'packet' && pasteG(U, U.amt - U.base) >= tubeLeft(U.tube) - .005) { U.amt = Math.max(U.base, U.base + tubeLeft(U.tube) / pasteG(U, 1)); spendTube(U); U.hold = 0; snd('pop'); if (okAmt(U.amt)) return pasteDone(); if (U.auto) U.tube = PACKET; else U.empty = 1; benchUI(); return; }
      }
      const s = document.getElementById('psay'), v = pasteSay(U); if (s && s.textContent !== v) { s.textContent = v; if (okAmt(U.amt) && U.hold && !U.auto) snd('pass'); } const l = document.querySelector(`#bench [data-t="${U.tube.uid}"]`), w = leftText(U.tube, pasteG(U, U.amt - U.base)); if (l && U.tube.uid && l.textContent !== w) l.textContent = w;
    } else {
      if (U.t > .3 && !U.on) { U.on = 1; B.pasted = 1; B.sel = U.it; benchInstall(); }
      if (U.t > .74 && !U.sq) { U.sq = 1; snd('squish'); }
      if (U.t > 1.75) { const k = timK(S.bench) * (3 + U.cpu.tdp * .025), q = U.q; B.paste = null; W3.pasteAt = null; toast(q > .84 ? 'good' : 'info', `${q > .95 ? 'Perfect spread.' : q >= .84 ? 'Nice even spread.' : U.amt < .42 ? 'A little thin, but it’ll work.' : 'A bit messy, but it’ll work.'} ${k > .9 ? `The CPU should run about ${Math.round(k)}°C cooler than with the free stuff.` : ''}`.trim()); benchUI(); save(); return; }
    }
    // blobs: a big chip gets several, one after another
    const n = G.at.length, u = U.amt / .52, ex = Math.max(1, u), sq = U.st ? clamp((U.t - .62) / .16, 0, 1) : 0, col = U.over > .02 || U.amt > .62 ? '#ff6a4c' : okAmt(U.amt) ? '#4fe08a' : '#ffd35c'; let cur = 0;
    G.dots.forEach((d, i) => { const f = clamp(u * n - i, 0, 1); if (f > 0 && f < 1) cur = i; else if (f >= 1) cur = Math.min(n - 1, i + (u < 1 ? 1 : 0)); const r = G.R * Math.sqrt(f * ex), z = r * (1 + (U.hold && i === cur ? .22 : 0)); d.m.visible = r > .004; d.m.scale.set(r * (1 + sq * 1.1), r * (1 + sq * 1.1), Math.max(.001, z * (1 - sq * .94))); d.r.visible = !U.st; d.r.material.color.set(n > 1 && f >= 1 && U.amt < .42 ? '#4fe08a' : col); d.r.scale.setScalar(G.R * (okAmt(U.amt) ? 1.12 + Math.sin(U.t * 9) * .05 : 1.05)); });
    const c = G.at[cur], h = G.dots[cur].m.visible ? G.dots[cur].m.scale.z * .9 : 0, out = U.st ? Math.min(1, U.t * 4) : 1 - G.in, o = out * out * 2.2 + (U.hold ? 0 : .13), wob = U.hold ? Math.sin(U.t * 31) * .003 : 0, k = Math.min(1, dt * 14), t = G.tb.position; if (!G.set) { G.set = 1; t.set(1.4, 1.5, 2); } t.x += (c[0] + dir.x * o + wob - t.x) * k; t.y += (c[1] + dir.y * o - t.y) * k; t.z += (h + .012 + dir.z * o - t.z) * k; G.tb.visible = !(U.st && U.t > .32);
    if (G.tb.rod) { const L = tubeLeft(U.tube), full = U.tube.id === 'packet' ? .5 : clamp((L - pasteG(U, U.amt - U.base)) / P[U.tube.id].g, 0, 1); G.tb.rod.position.x += (full * G.tb.len - (U.hold ? .012 : 0) - G.tb.rod.position.x) * k; }
  };
})();
