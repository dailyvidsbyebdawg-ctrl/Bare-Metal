// Shared pieces: formatting, icons, the router, and the two devices every screen lives on.
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const usd = n => { const a = Math.abs(n), s = a >= 1e9 ? (a / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(a < 1e7 ? 2 : 1) + 'M' : a >= 1e5 ? Math.round(a / 1e3) + 'k' : Math.round(a).toLocaleString('en-US'); return (n < 0 && s !== '0' ? '−$' : '$') + s; };
const kwf = k => k < 1 ? Math.round(k * 1000) + ' W' : k < 1000 ? k.toFixed(k < 10 ? 2 : k < 100 ? 1 : 0) + ' kW' : (k / 1000).toFixed(2) + ' MW';
const clock = d => { const m = Math.floor(d % 1 * 1440); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m % 60 / 10) * 10).padStart(2, '0')}`; };
const ic = (p, f) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I = {
  crew: ic('<circle cx="8.500" cy="8" r="3.400"/><path d="M2.500 20c0-4 2.600-6.200 6-6.200s6 2.200 6 6.200"/><path d="M15 5a3.300 3.300 0 0 1 0 6.300M17.500 14.200c2.500.6 4 2.700 4 5.800"/>'),
  sofa: ic('<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 11a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v6H3zM6 17v2M18 17v2"/>'), cam: ic('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>'), cup: ic('<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 3 1 5 3.500 5M17 5h3c0 3-1 5-3.500 5M12 14v4M8 20h8"/>'), flask: ic('<path d="M12 3v18"/>'), home: ic('<path d="M4 11l8-7 8 7v9H4zM10 20v-6h4v6"/>'),
  ubay: ic('<path d="M4 8h16l-1.5 12h-13zM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/>'), store: ic('<path d="M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6"/>'),
  lab: ic('<path d="M9 3h6M10 3v6L4.500 19a1.500 1.500 0 0 0 1.300 2h12.400a1.500 1.500 0 0 0 1.300-2L14 9V3M7.500 15h9"/>'), models: ic('<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9"/>'),
  rigs: ic('<rect x="6" y="3" width="12" height="18" rx="1.500"/><circle cx="12" cy="9" r="2.500"/><circle cx="12" cy="16" r="2.500"/>'), tech: ic('<path d="M9 18h6M10 21h4M8 14a6 6 0 1 1 8 0c-.7.700-1 1.500-1 2H9c0-.5-.3-1.300-1-2z"/>'),
  fac: ic('<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>'), rank: ic('<path d="M5 21v-8M12 21V4M19 21v-12"/>'), gigs: ic('<path d="M14.500 6.500a4 4 0 0 0-5.300 5L3.500 17.200a2 2 0 0 0 3 3l5.700-5.700a4 4 0 0 0 5-5.300L14.700 11.700 12.300 9.300z"/>'),
  inv: ic('<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>'), move: ic('<path d="M3 11l9-8 9 8M5 9.500V21h14V9.500M10 21v-6h4v6"/>'), set: ic('<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>'),
  msg: ic('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'), bank: ic('<path d="M3 9l9-5 9 5zM5 9v8M10 9v8M14 9v8M19 9v8M3 20h18"/>'), train: ic('<path d="M3 4v16h18M6 7c2 8 6 9 14 10"/>'), globe: ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'), back: ic('<path d="M15 5l-7 7 7 7"/>'), next: ic('<path d="M9 5l7 7-7 7"/>'), x: ic('<path d="M6 6l12 12M18 6L6 18"/>'), check: ic('<path d="M5 12.500l4.500 4.500L19 7.500"/>'), search: ic('<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>'), desk: ic('<rect x="3" y="4" width="18" height="12" rx="1.500"/><path d="M9 20h6M12 16v4"/>'), pen: ic('<path d="M4 20l1-4L16 5l3 3L8 19z"/>'), chat: ic('<path d="M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5"/>'), code: ic('<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.500 5l-3 14"/>'), image: ic('<rect x="3" y="4" width="18" height="16" rx="1.500"/><circle cx="8.500" cy="9" r="1.800"/><path d="M4 18l5-5 3 3 4-5 4 5"/>'), voice: ic('<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 10v4"/>'), heat: ic('<path d="M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0z"/>'), net: ic('<circle cx="12" cy="5" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M12 7v4M12 11l-6 5M12 11l6 5"/>'), lock: ic('<rect x="5" y="11" width="14" height="9" rx="1.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), star: ic('<path d="M12 3.500l2.600 5.400 5.900.800-4.300 4.100 1 5.900L12 16.900l-5.200 2.800 1-5.900L3.500 9.700l5.900-.800z"/>'), person: ic('<circle cx="12" cy="8" r="4"/><path d="M4 20c1-4.500 4-6 8-6s7 1.500 8 6"/>'),
  game: ic('<path d="M7 8h10a5 5 0 0 1 5 5.500c0 3.500-3 4.500-5 2.500l-1-1H8l-1 1c-2 2-5 1-5-2.500A5 5 0 0 1 7 8zM7.500 10.500v3M6 12h3M16 11h.01M18 13h.01"/>'),
  fan: ic('<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="12" cy="12" r="1.800"/><path d="M12 10c-1-3 0-5 2-5s2 3-.5 5.500M14 12c3-1 5 0 5 2s-3 2-5.500-.5M12 14c1 3 0 5-2 5s-2-3 .5-5.500M10 12c-3 1-5 0-5-2s3-2 5.500.5"/>'), plug: ic('<path d="M12 3v9M6.500 7a8 8 0 1 0 11 0"/>'),
  grow: ic('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'), shrink: ic('<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>'), heart: ic('<path d="M12 20C5 15 3 11.500 3 8.500A4.500 4.500 0 0 1 12 6.800 4.500 4.500 0 0 1 21 8.500c0 3-2 6.500-9 11.500z"/>'), medal: ic('<circle cx="12" cy="15" r="5"/><path d="M9.500 10.500 6 3h4l2 4 2-4h4l-3.500 7.500M12 13v4"/>'), food: ic('<path d="M5 9h14l-1.500 10a2 2 0 0 1-2 1.500h-7a2 2 0 0 1-2-1.500zM8 9c0-3 1.500-5 4-5s4 2 4 5M10 13v3M14 13v3"/>'), sponge: ic('<rect x="3" y="9" width="18" height="10" rx="3"/><path d="M8 13h.01M13 15h.01M16 12h.01M7 5.500a1.500 1.500 0 1 0 0 .01M15 4a1.500 1.500 0 1 0 0 .01"/>'), drop: ic('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11zM9 14a3 3 0 0 0 3 3"/>'), castle: ic('<path d="M4 20V7h2v2h2V7h2v4h4V7h2v2h2V7h2v13zM10 20v-4a2 2 0 0 1 4 0v4"/>'), fish: ic('<path d="M3 7c1.500 2 2.500 3 2.500 5S4.500 15 3 17c3 0 4-1.500 5-2.500 1.500 1.500 3.500 2.500 6 2.500 3.500 0 6-2.500 7-5-1-2.500-3.500-5-7-5-2.500 0-4.500 1-6 2.500C7 8.500 6 7 3 7zM16.500 11h.01"/>'), bulb: ic('<path d="M9 17h6M10 20h4M8 13a6 6 0 1 1 8 0c-.8.8-1 1.500-1 2.500H9c0-1-.2-1.700-1-2.500z"/>'), dot: ic('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>'), ball: ic('<circle cx="12" cy="12" r="8"/><path d="M4.500 9.500c5 2 10 2 15 0M4.500 14.500c5-2 10-2 15 0"/>'), paw: ic('<ellipse cx="12" cy="16" rx="4.500" ry="3.700"/><ellipse cx="5.500" cy="11" rx="1.800" ry="2.300"/><ellipse cx="18.500" cy="11" rx="1.800" ry="2.300"/><ellipse cx="9.300" cy="6.800" rx="1.800" ry="2.400"/><ellipse cx="14.700" cy="6.800" rx="1.800" ry="2.400"/>'),
  dial: ic('<path d="M4 17a9 9 0 1 1 16 0M12 14l4-5"/><circle cx="12" cy="14" r="1.500"/>'), up: ic('<path d="M7 11v9H4v-9zM7 11l4-7c2 0 2.500 1.500 2 3l-.7 3H19c1.500 0 2 1 1.700 2.300l-1.400 6c-.2 1-1 1.700-2 1.700H7"/>'), dn: ic('<path d="M17 13V4h3v9zM17 13l-4 7c-2 0-2.500-1.500-2-3l.7-3H5c-1.500 0-2-1-1.700-2.300l1.400-6C4.900 4.700 5.700 4 6.700 4H17"/>'),
  deal: ic('<path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12h7M9 16h4"/>'),
  data: ic('<ellipse cx="12" cy="5.500" rx="8" ry="2.500"/><path d="M4 5.500v13c0 1.400 3.600 2.500 8 2.500s8-1.100 8-2.500v-13M4 12c0 1.400 3.600 2.500 8 2.500s8-1.100 8-2.500"/>'),
  gpu: ic('<rect x="3" y="7" width="18" height="10" rx="1"/><circle cx="8.500" cy="12" r="2.500"/><circle cx="15.500" cy="12" r="2.500"/><path d="M6 17v2.500h7V17"/>'), cpu: ic('<rect x="6" y="6" width="12" height="12" rx="1"/><path d="M9.500 9.500h5v5h-5zM9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3"/>'),
  board: ic('<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M7 6h5v5H7zM15 6v6M17 6v6M7 15h9M7 18h9"/>'), ram: ic('<path d="M3 8h18v8H3zM6 16v2M10 16v2M14 16v2M18 16v2M7 11h2M11 11h2M15 11h2"/>'), psu: ic('<rect x="3" y="6" width="18" height="12" rx="1"/><circle cx="9.500" cy="12" r="3.500"/><path d="M16 10h2.500M16 14h2.500"/>'),
  storage: ic('<rect x="3" y="8" width="18" height="8" rx="1"/><path d="M6 11h5M6 13.500h3M17 12h.01"/>'), cooler: ic('<circle cx="12" cy="12" r="9"/><path d="M12 12c0-4 3-6 4.500-5M12 12c3.500 2 3.700 5.500 2 7M12 12c-3.500 2-6.500.500-7.200-1.500"/>'), case: ic('<rect x="6" y="3" width="12" height="18" rx="1.500"/><path d="M9 6.500h6M9 9h6M12 17h.01"/>'), sys: ic('<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 9h16M4 15h16M7 6h.01M7 12h.01M7 18h.01M11 6h6M11 12h6M11 18h6"/>'),
};
const UI = { cur: null, arg: null, dev: null, hist: [], f: {} };
const seg = (a, opts, cur) => `<div class="seg">${opts.map(([v, t, off]) => `<button data-a="${a}:${v}" aria-pressed="${String(v) === String(cur)}" ${off ? 'disabled' : ''}>${t}</button>`).join('')}</div>`;
const chips = (a, opts, cur) => `<div class="chips">${opts.map(([v, t]) => `<button data-a="${a}:${v}" aria-pressed="${v === cur}">${t}</button>`).join('')}</div>`;
const meter = (v, cls = '') => `<div class="meter ${cls}"><i style="width:${clamp(v * 100, 0, 100)}%"></i></div>`;
const btn = (a, t, c = '', off) => `<button class="btn ${c}" data-a="${a}" ${off ? 'disabled' : ''}>${t}</button>`;
const slider = (id, min, max, step, v, lab) => `<input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}" aria-label="${lab}">`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
// a product photo; the loop renders missing ones, one per frame
const photo = (id, bk = 0, an = 0) => { const k = `${id}|${bk}|${an}`, s = W3.photoOf(k); return s ? `<img src="${s}" alt="${P[id].name}">` : `<img data-photo="${k}" alt="${P[id].name}">`; };
// the one or two numbers that matter most, for cards
function brief(p) { switch (p.kind) { case 'gpu': return `${p.vram} GB, ${p.tf} TFLOPS`; case 'cpu': return `${plural(p.cores, 'core')}, ${p.socket}`; case 'board': return `${p.socket}, ${plural(p.slots, 'GPU slot')}`; case 'ram': return `${p.mem}, CL${p.cl}`; case 'psu': return p.rate; case 'storage': return `${n0(p.rd)} MB/s read`; case 'cooler': return `Cools ${p.w} W`; case 'case': return `Fits ${plural(p.gpus, 'GPU')}, ${p.forms[p.forms.length - 1]}`; case 'fan': return `${p.size} mm, ${Math.round(p.cfm)} CFM`; case 'sys': return `${p.n} GPUs, ${fmtGB(p.vram)}`; } }
const fmtTok = b => b >= 1000 ? (b / 1000).toFixed(b < 10000 ? 1 : 0) + 'T' : b < 1 ? Math.round(b * 1000) + 'M' : (b < 10 ? +b.toFixed(1) : Math.round(b)) + 'B';
const gpuList = m => { const c = {}; m.parts.gpu.forEach(g => c[P[g.id].name] = (c[P[g.id].name] || 0) + 1); return Object.entries(c).map(([n, k]) => (k > 1 ? k + 'x ' : '') + n).join(', '); };

function drawLoss(c, L, axis) {
  const w = c.clientWidth, h = c.clientHeight, k = Math.min(devicePixelRatio || 1, 2); if (!w) return; if (c.width !== Math.round(w * k)) { c.width = Math.round(w * k); c.height = Math.round(h * k); }
  const g = c.getContext('2d'); g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#0e3f46'; g.fillRect(0, 0, w, h); const x = t => 34 + t * (w - 44), y = v => 10 + (1 - clamp(v, 0, 12) / 12) * (h - 34);
  g.font = '500 13px Archivo, Arial, sans-serif'; for (const v of [0, 4, 8, 12]) { g.strokeStyle = 'rgba(228,220,203,.16)'; g.beginPath(); g.moveTo(34, y(v)); g.lineTo(w - 10, y(v)); g.stroke(); g.fillStyle = '#bcd0cb'; g.fillText(v, 10, y(v) + 4); } g.fillText('Loss', 40, 22); g.textAlign = 'right'; g.fillText('Progress', w - 10, h - 6); g.textAlign = 'left';
  g.strokeStyle = '#ffb35c'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); L.forEach((q, i) => i ? g.lineTo(x(q[0]), y(q[1])) : g.moveTo(x(q[0]), y(q[1]))); g.stroke(); const e = L[L.length - 1]; if (e) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x(e[0]), y(e[1]), 3.5, 0, 7); g.fill(); }
}
function wouldLoad() { bump(); IGN = true; const f = flows(); IGN = false; bump(); return f; }
// tells you whether a part matches the loose parts you already own
function matchTag(p) {
  const own = [...S.inv, ...S.orders.map(o => o.item).filter(i => i.id), ...(S.bench ? [S.bench.case, S.bench.board, S.bench.cpu, ...S.bench.ram].filter(Boolean) : [])].filter(x => !x.dead).map(x => P[x.id]);
  const of = k => own.filter(x => x.kind === k), t = (ok, what) => ok ? `<em class="ok">Fits your ${what}</em>` : `<em class="no">Doesn’t fit your ${what}</em>`;
  if (p.kind === 'cpu' && of('board').length) return t(of('board').some(b => b.socket === p.socket), 'motherboard');
  if (p.kind === 'board' && of('cpu').length) return t(of('cpu').some(b => b.socket === p.socket), 'CPU');
  if (p.kind === 'ram' && of('board').length) return t(of('board').some(b => b.mem === p.mem), 'motherboard');
  if (p.kind === 'gpu' && of('case').length) return t(of('case').some(c => c.len >= p.len), 'case');
  if (p.kind === 'fan' && of('case').length) return t(of('case').some(c => c.fx && c.fz >= p.size), 'case');
  if (p.kind === 'case' && of('board').length) return t(of('board').some(b => p.forms.includes(b.form)), 'motherboard');
  return '';
}
const fitTag = p => { const t = p.kind === 'sys' ? '' : matchTag(p); return !t ? '' : t.includes('class="ok"') ? '<span class="fitb ok">Fits your parts</span>' : '<span class="fitb no">Won’t fit</span>'; };

/* ---------- router ---------- */
// web = opens in the computer's browser, studio = the AI Studio program, rigs = Rig Manager; everything else is a phone app
const SITES = { ubay: ['uBay', 'ubay.com', 'U'], hub: ['Micro Hub', 'microhub.com', 'M'], bazaar: ['DataBazaar', 'databazaar.org', 'D'], arena: ['ModelArena', 'modelarena.net', 'A'], nestly: ['Nestly', 'nestly.homes', 'N'] };
const STUDIO = { design: 'Design', run: 'Training', models: 'Models', custs: 'Users', research: 'Research' };
const OLD = { lab: () => S.run ? 'run' : 'design', tech: () => 'research', fac: () => 'power', data: () => 'bazaar', store: () => 'hub', rank: () => 'arena', inv: () => 'parts', gigs: () => 'msgs', deal: () => 'msgs', set: () => 'settings', move: () => 'nestly' };
const VIEWS = {}; // filled in by web.js, studio.js and phone.js: name -> { t: title, v: arg => html, site, live }
const BOX = ['rig', 'rack', 'tune', 'tank', 'fishes', 'fstore', 'cat', 'catshop', 'trick', 'catplay', 'breed', 'fshow', 'fix', 'look']; // a machine's own menu, opened by walking up to it
const PC_ONLY = ['stem', 'game', 'mypc', 'play', 'desktop', 'design', 'research', 'bazaar', 'arena', 'hub'], LABPG = ['model', 'grow', 'talk', 'launch', 'launchlive'];
const siteOf = k => k === 'part' && UI.dev === 'pc' ? 'hub' : VIEWS[k].site || (SITES[k] ? k : null);
function openPanel(k, arg = null, dev, keep) {
  if (OLD[k]) k = OLD[k](); if (k === 'home' && UI.dev === 'pc') k = 'desktop'; if (k === 'desktop' && UI.dev === 'phone') k = 'home';
  if (BOX.includes(k) || (k === 'part' && UI.dev === 'box')) dev = 'box'; else if (UI.dev === 'box') { dev ||= UI.from; if (!dev && PC_ONLY.includes(k)) dev = 'pc'; dev ||= 'phone'; }
  if (dev === 'box' && UI.dev !== 'box') UI.from = UI.dev;
  dev ||= UI.dev || (PC_ONLY.includes(k) ? 'pc' : 'phone'); if (UI.cur && !keep) UI.hist.push([UI.cur, UI.arg, $('#sheet-body').scrollTop]); if (UI.hist.length > 25) UI.hist.shift(); if (!UI.cur) UI.hist = [];
  if (UI.cur !== null && !['rigs', 'rack', 'rig', 'part'].includes(k)) UI.list = null; if (typeof appSeen === 'function') appSeen(k); Object.assign(UI, { cur: k, arg, dev, sure: 0 }); if (dev === 'pc' && siteOf(k)) UI.f.site = siteOf(k) === 'nestly' && k !== 'nestly' ? 'ubay' : siteOf(k); $('#talk').hidden = true; document.body.classList.add('panel'); if (typeof LASER !== 'undefined' && LASER.on) laser(0); render(); if (!/^(riv|nb_)/.test(arg)) $('#sheet-body').scrollTop = 0; snd('tap');
}
function goBack() { const h = UI.hist.pop(); if (!h && UI.dev === 'box') return closePanel(); if (!h) return UI.cur === 'home' || UI.cur === 'desktop' ? closePanel() : openPanel(UI.dev === 'pc' ? 'desktop' : 'home', null, UI.dev, 1); openPanel(h[0], h[1], BOX.includes(h[0]) ? 'box' : UI.dev === 'box' ? UI.from || (PC_ONLY.includes(h[0]) ? 'pc' : 'phone') : UI.dev, 1); $('#sheet-body').scrollTop = h[2]; }
function closePanel() { Object.assign(UI, { cur: null, dev: null, list: null, hist: [] }); document.body.classList.remove('panel'); snd('tap'); }
// roomy screens get floating windows; a phone held sideways gets its own compact layout
const isWide = () => SCR.w > 820 && SCR.h > 500, isLand = () => SCR.h <= 500 && SCR.w > SCR.h;
// the speed control sits in every menu, so you never have to back out to pause or skip ahead
const spdIn = () => speed ? speed + 'x' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 5v14M15.500 5v14" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
const spdBtn = () => `<button class="spd ${speed ? '' : 'off'}" data-a="speed" aria-label="Game speed, ${speed ? speed + ' times' : 'paused'}">${spdIn()}</button>`;
function chrome() {
  const k = UI.cur, site = siteOf(k), st = STUDIO[k] || LABPG.includes(k), stem = ['stem', 'game', 'mypc', 'play'].includes(k), head = $('#sheet-head'), foot = $('#sheet-foot'), t = VIEWS[k].t, box = UI.dev === 'box', pc = UI.dev === 'pc';
  // the way out is always the first thing in the top left corner, with Back right beside it
  const out = `<button class="out" data-a="close" aria-label="${box ? 'Step away' : pc ? 'Leave the computer' : 'Put the phone away'}">${I.x}</button>${(box ? UI.hist.length : k !== (pc ? 'desktop' : 'home')) ? `<button class="bk" data-a="goback" aria-label="Back">${I.back}</button>` : ''}`, meta = `<span class="meta"><b>${usd(S.cash)}</b><time>${clock(S.day)}</time></span>`, sp = spdBtn();
  if (box) { const m = k === 'rig' && mach(UI.arg), w = m && m.parts ? `<button class="wbn" data-a="tobench:${m.id}">Workbench</button>` : ''; head.innerHTML = `<div class="h1 bxh">${out}<h2>${m ? esc(m.name) : typeof t === 'function' ? esc(t(UI.arg)) : k === 'part' ? 'Part' : k === 'rack' ? 'Server rack' : t}</h2>${sp}${w}${m ? `<button class="bxp ${m.on ? 'on' : ''}" data-a="pwr:${m.id}" aria-pressed="${!!m.on}" aria-label="Power">${I.plug}</button>` : ''}</div>`; foot.innerHTML = w.replace('Workbench', 'Open it on the workbench'); return; }
  if (pc) {
    head.innerHTML = site ? `<div class="h1 brw">${out}<div class="tabs">${Object.entries(SITES).map(([q, [n, , l]]) => `<button data-a="open:${q}" aria-pressed="${q === site}"><i class="fv f-${q}">${l}</i>${n}</button>`).join('')}</div>${sp}</div><div class="url"><span>${I.lock}${SITES[site][1]}${VIEWS[k].path ? VIEWS[k].path(UI.arg) : ''}</span></div>`
      : `<div class="h1 win ${stem ? 'stb' : ''}">${out}${stem ? stemBar(k) : `<h2>${k === 'desktop' ? 'My computer' : st ? 'AI Studio' : 'Rig Manager'}</h2>`}${st ? studioTabs() : ''}${meta}${sp}</div>`;
    const on = site ? 'web' : st ? 'studio' : k === 'desktop' ? '' : stem ? 'stem' : 'rigs';
    foot.innerHTML = [['open:desktop', 'Desktop', '', 'desk'], ['browse', 'Browser', 'web', 'globe'], ['open:lab', 'AI Studio', 'studio', 'lab'], ['open:rigs', 'Rig Manager', 'rigs', 'rigs'], ['open:stem', 'Stem', 'stem', 'game']].map(([a, n, w, i]) => `<button data-a="${a}" aria-label="${n}" class="${on === w ? 'on' : ''}">${I[i]}</button>`).join('') + meta;
  } else {
    head.innerHTML = `<div class="h1 ph">${out}<h2>${k === 'home' ? '' : site === 'ubay' ? '' : st ? 'Training' : typeof t === 'function' ? t(UI.arg) : t}</h2>${meta}${sp}</div>`;
    foot.innerHTML = `<button data-a="open:home" aria-label="Home"><i></i></button>`;
  }
}
const studioTabs = () => `<div class="stabs">${Object.entries(STUDIO).map(([q, n]) => `<button data-a="open:${q}" aria-pressed="${q === UI.cur || (q === 'models' && LABPG.includes(UI.cur))}">${n}${q === 'run' && S.run ? `<b class="rpc ${S.run.ev !== null ? 'hot' : ''}">${S.run.ev !== null ? '!' : Math.round(S.run.t * 100) + '%'}</b>` : q === 'models' && S.models.some(m => !m.live) ? `<b>${S.models.filter(m => !m.live).length}</b>` : q === 'research' && TECH.some(t => !has(t.id) && t.ins <= S.ins && t.cost <= S.cash) ? '<b>!</b>' : ''}</button>`).join('')}</div>`;
function render() {
  bump(); if (!UI.cur) return; const v = VIEWS[UI.cur], s = $('#sheet'); s.dataset.dev = UI.dev; s.dataset.app = siteOf(UI.cur) || (STUDIO[UI.cur] || LABPG.includes(UI.cur) ? 'studio' : ['stem', 'game', 'mypc', 'play'].includes(UI.cur) ? 'stem' : UI.cur); s.dataset.view = UI.cur;
  chrome(); $('#sheet-body').innerHTML = v.v(UI.arg); if (v.after) v.after(UI.arg);
}
// goes in Home alerts without popping up
function hush(msg) { S.log ||= []; S.log.unshift([S.day, msg, 'info']); S.log.length = Math.min(S.log.length, 30); }
function toast(kind, msg, act) { S.log ||= []; S.log.unshift([S.day, msg, kind]); S.log.length = Math.min(S.log.length, 30); for (const o of [...$('#toasts').children]) if (o.textContent === msg || (act && act.startsWith('model') && o.classList.contains('ask'))) o.remove(); const e = document.createElement('div'); e.className = 'toast ' + kind; e.textContent = msg; if (act) e.dataset.a = act; $('#toasts').prepend(e); while ($('#toasts').children.length > (UI.cur || W3.benchOn ? 1 : 2)) $('#toasts').lastChild.remove(); setTimeout(() => e.remove(), kind === 'info' || kind === 'good' ? 4200 : 6500); }

/* ---------- workbench ---------- */
const B = { sel: null, res: null };
function openBench(m) { W3.benchHome();
  if (VISIT || W3.OUT.on) return toast('info', 'Your workbench is at home.'); closePanel(); S.bench ||= emptyBuild(); S.bench.fan ||= []; if (m) { if (S.bench.case) { toast('warn', 'Clear the workbench first. There’s a build on it.'); } else { S.bench = m.parts; S.benchName = m.name; S.benchDesk = !!m.desk; S.benchKeep = { jobs: m.jobs, limit: m.limit, dust: m.dust, look: m.look }; S.machines = S.machines.filter(x => x !== m); bump(); } }
  if (!S.bench.case) { S.benchDesk = false; S.benchName = ''; S.benchKeep = null; }
  B.sel = null; B.res = null; B.kind = null; B.was = m && full8(S.bench) ? rigStats(S.bench, S.benchKeep || {}) : null; W3.benchFx.clear(); W3.benchOn = true; W3.benchLive = false; document.body.classList.add('bench'); W3.benchDraw(); benchUI();
}
function closeBench() { W3.benchFx.clear(); W3.benchOn = false; W3.refresh(); document.body.classList.remove('bench'); W3.resize(...W3.size); }
const NEXT = ['case', 'board', 'cpu', 'cooler', 'ram', 'gpu', 'psu', 'storage', 'fan'], MANY = ['ram', 'gpu', 'fan'];
// parts that would have to come out for this one to go in, or null if a swap can't help
const swapOf = (b, it) => { const k = P[it.id].kind, many = MANY.includes(k); if (k === 'case' || k === 'board' || !fitError(b, it)) return null; const c = many ? b[k].slice().sort((x, y) => (P[x.id].gb || P[x.id].tf || P[x.id].cfm) - (P[y.id].gb || P[y.id].tf || P[y.id].cfm)) : b[k] ? [b[k]] : []; for (let n = 1; n <= c.length; n++) { const out = c.slice(0, n); if (!fitError({ ...b, [k]: many ? b[k].filter(x => !out.includes(x)) : null }, it)) return out; } return null; };
function benchSwap(it) { if (full8(S.bench)) B.was ||= rigStats(S.bench, S.benchKeep || {}); const b = S.bench, k = P[it.id].kind, out = swapOf(b, it); for (const x of out) { if (MANY.includes(k)) b[k] = b[k].filter(q => q !== x); else b[k] = null; S.inv.push(x); } B.res = null; B.sel = it; B.kind = k; benchInstall(); toast('good', `The ${P[out[0].id].name} is back in your spare parts.`); }
const KN = k => k === 'cpu' ? 'CPU' : KINDS[k].toLowerCase();
function benchUI() {
  const b = S.bench, miss = missing(b), nx = NEXT.find(k => miss.includes(k)), cat = B.kind || nx || 'gpu'; const items = S.inv.filter(x => P[x.id].kind === cat && !x.dead);
  const w = b.psu ? P[b.psu.id].w : 0, need = peakDraw(b), R = B.res, el = $('#bench'); el.classList.toggle('booting', !!W3.benchFx.boot);
  const top = `<button class="x" data-a="benchx" aria-label="Leave the workbench">${ic('<path d="M15 5l-7 7 7 7"/>')}</button>${spdBtn()}`, pw = `<button class="pwr ${nx ? '' : 'go'}" data-a="post" aria-label="Power on">${ic('<path d="M12 3v9M6.500 7a8 8 0 1 0 11 0"/>')}</button>`;
  if (W3.benchFx.boot) { el.innerHTML = `<header>${top}<p>Powering on</p><button class="btn" data-a="bootskip">Skip</button></header><div class="bios"><b id="bcode">00</b><ul id="bios"></ul></div>`; return; }
  if (R) { const first = !S.machines.some(m => !m.desk) && !S.benchDesk; el.innerHTML = `<header>${top}<b class="led7 ${R.ok ? 'ok' : ''}">${R.led}</b><p>${R.ok ? first ? 'It lives! Your first rig' : 'It lives!' : 'No good'}</p>${pw}</header><div class="post ${R.ok ? 'ok' : ''}"><p>${R.ok ? R.msg.replace(/^POST code AA\. /, '') : R.msg}</p>${(R.warn || []).slice(0, 2).map(x => `<small>${x}.</small>`).join('')}</div>${R.ok ? `${B.was ? cmpHTML(B.was, rigStats(b, S.benchKeep || {})) : ''}<label class="f nm"><span>Name</span><input id="b-name" maxlength="20" autocomplete="off" value="${esc(S.benchName || defName())}"></label>${S.benchDesk ? btn('todesk', 'Put it back under the desk', 'pri big') : btn('install', P[b.case.id].shape === 'server' ? 'Slide it into a rack' : 'Put it on the floor', 'pri big') + (P[b.case.id].shape === 'tower' ? btn('todesk', deskM() ? 'Use it as my desktop instead' : 'Use it as my desktop', 'link') : '')}` : btn('clearpost', 'Back to building', 'pri big')}`; return; }
  const sel = B.sel, sw = sel && swapOf(b, sel), cmp = sel && full8(b) && !['case', 'board'].includes(P[sel.id].kind) ? cmpHTML(rigStats(b, S.benchKeep || {}), rigStats(withPart(b, sel), S.benchKeep || {}), sw ? `Swapping out the ${P[sw[0].id].name}` : 'Adding this') : '';
  el.innerHTML = `<header>${top}<p>${sel ? sw ? 'Swap it in?' : 'Tap the glowing spot' : nx ? `Next: ${KN(nx)}` : 'All in. Press the power button'}</p>${sel ? btn('seat', sw ? 'Swap' : 'Install', 'pri') : pw}</header>
  <div class="kinds">${NEXT.map(k => { const n = MANY.includes(k) ? b[k].length : b[k] ? 1 : 0; return `<button data-a="bk:${k}" aria-pressed="${k === cat}" class="${n ? 'has' : ''}" aria-label="${KINDS[k]}">${I[k]}${n > 1 ? `<b>${n}</b>` : ''}</button>`; }).join('')}</div>
    ${cmp}<div class="tray">${items.map(x => { const sw = swapOf(b, x), e = sw ? '' : fitError(b, x); return `<button data-a="bs:${x.uid}" aria-pressed="${sel === x}" class="${e ? 'nofit' : ''}">${photo(x.id)}<span><strong>${P[x.id].name}</strong><small>${e ? 'Won’t fit: tap to see why' : sw ? `Swap for the ${P[sw[0].id].name}` : brief(P[x.id])}</small></span></button>`; }).join('') || `<p>No spare ${KN(cat)}. ${btn('shop:' + cat, 'Shop uBay')}</p>`}</div>
    ${!b.case && deskM() ? btn('tobench:-1', 'Upgrade my desktop PC instead') : ''}<p class="split"><span>${cat === 'fan' && b.case ? P[b.case.id].fx ? `${b.fan.length} of ${P[b.case.id].fx} open mounts used, ${Math.round(flowOf(b))} CFM` : 'This case has its own fan wall' : b.board ? `${P[b.board.id].socket}, ${P[b.board.id].mem}` : 'No board yet'}</span><span class="${w && need > w ? 'neg' : ''}">Peak ${need} W${w ? ` of ${w} W` : ''}</span></p>`;
}
const defName = () => { const n = place().style === 0 ? ['Lunchbox', 'Toaster', 'Big Red'] : ['Atlas', 'Forge', 'Bishop', 'Goliath', 'Rover', 'Mule']; const f = n.find(x => !S.machines.some(m => m.name === x)); return f || nextName(n[0]); };
function benchInstall() { const it = B.sel; if (!it) return; const e = fitError(S.bench, it); if (e) { toast('warn', e); snd('no'); return; } const k = P[it.id].kind; S.inv = S.inv.filter(x => x !== it); if (MANY.includes(k)) S.bench[k].push(it); else S.bench[k] = it; const more = MANY.includes(k) && S.inv.find(x => x.id === it.id && !x.dead && !fitError(S.bench, x)); B.sel = more || null; if (!more) B.kind = null; W3.benchDraw(B.sel, it.uid); benchUI(); }
function benchRemove(it) {
  if (W3.benchFx.boot) return;
  const b = S.bench, k = P[it.id].kind; if (k === 'case' && (b.board || b.psu || b.fan.length)) return toast('warn', 'Take the parts out before the case.'); if (k === 'board' && (b.cpu || b.ram.length || b.gpu.length || b.storage)) return toast('warn', 'Take everything off the motherboard first.'); if (k === 'cpu' && b.cooler) return toast('warn', 'The cooler is on top of it. Remove that first.');
  if (MANY.includes(k)) b[k] = b[k].filter(x => x !== it); else b[k] = null; S.inv.push(it); B.res = null; B.kind = k; snd('tap'); W3.benchDraw(); benchUI(); toast('info', `The ${P[it.id].name} is back in your spare parts.`);
}
