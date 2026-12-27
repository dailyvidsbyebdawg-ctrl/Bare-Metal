// Buying things in the real world: delivery fees, store pickup, daily in-store deals and uBay meetups.
// No page code in here, so the pacing tests can run it too.
const SHIPK = { gpu: 6, cpu: 3, ram: 3, board: 4, psu: 6, case: 9, cooler: 4, storage: 3, fan: 3 };
// the second thing you have delivered on the same day costs half
function shipFee(p, n = 1) { if (!SHIPK[p.kind]) return 0; const each = SHIPK[p.kind] + clamp(((p.used || p.neu) - 500) * .004, 0, 40); return Math.max(1, Math.round(each * (1 + (n - 1) * .6) * (S.shipDay === Math.floor(S.day) ? .5 : 1))); }
const payShip = (p, n) => { const f = shipFee(p, n); S.cash -= f; S.shipDay = Math.floor(S.day); S.stat.shipped = (S.stat.shipped || 0) + f; return f; };
// how much of the outside world is back: 0 on the first day of lockdown, 1 when it's over
const openN = () => S.ended ? 1 : clamp(S.stat.best / 118 * .92, 0, .92);
// buying with a choice: way 'ship' costs a fee, 'pick' waits for you at the counter
function buyWay(id, n, way) {
  const p = P[id], fee = way === 'ship' ? shipFee(p, n) : 0; if (S.cash < newPrice(p) * n + fee) return 'Not enough cash.'; const had = S.orders.length, e = buyNew(id, n); if (e) return e; if (way === 'ship') payShip(p, n); else for (const o of S.orders.slice(had)) { o.pick = 1; o.eta = S.day + .03; } return '';
}
const waiting = () => S.orders.filter(o => o.pick && o.ready), hubOrders = () => S.orders.filter(o => o.pick);
function collectHub() { const got = waiting(); S.orders = S.orders.filter(o => !got.includes(o)); S.inv.push(...got.map(o => o.item)); if (got.length) { S.done.collect = 1; S.stat.pickups = (S.stat.pickups || 0) + got.length; } return got; }
/* ---------- today's deals, only if you walk in ---------- */
const DEALT = [['Open box', 'Somebody bought it, sneezed, and brought it back.'], ['Manager’s special', 'The manager likes this one. The manager likes everyone.'], ['Last one', 'After this one, there are none.'], ['Dented box', 'The box is dented. The part is not.'], ['Price tag typo', 'They have to honor it. They aren’t happy.']];
function rollDeals() {
  const cap = clamp(Math.max(S.cash * 1.6, S.stat.best * 14), 260, 9000), all = Object.values(P).filter(p => p.neu && !p.deal && SHIPK[p.kind] && !banned(p) && p.neu <= cap && !p.ref), L = [], use = new Set();
  const w = p => (p.kind === 'gpu' ? 2.4 : 1) * Math.max(.05, rareW(p)) * (p.neu > cap * .12 ? 1.5 : 1); for (let i = 0; i < 4; i++) { const c = all.filter(p => !use.has(p.kind) || (p.kind === 'gpu' && i === 3)).map(p => [p, Math.pow(Math.random(), 1 / w(p))]).sort((a, b) => b[1] - a[1])[0]; if (!c) break; const p = c[0]; use.add(p.kind); const v = p.kind === 'gpu' && typeof pickVar === 'function' ? P[pickVar(p.id)] : p; if (twist('scrap') && p.kind === 'gpu') continue; L.push({ id: v.id, price: Math.max(3, Math.round(newPrice(v) * rnd(.62, .84))), was: newPrice(v), t: Math.floor(Math.random() * DEALT.length), u: uid() }); }
  S.deals = { d: Math.floor(S.day), L };
}
const dealsNow = () => { if (!S.deals || S.deals.d !== Math.floor(S.day)) rollDeals(); return S.deals.L; };
function takeDeal(u) { const L = dealsNow(), x = L.find(q => q.u === u); if (!x) return 'Somebody got there first.'; if (S.cash < x.price) return 'Not enough cash.'; S.cash -= x.price; S.deals.L = L.filter(q => q !== x); S.inv.push({ uid: uid(), id: x.id, wear: 0, paid: x.price, warranty: S.day + 40 }); S.done.collect = 1; S.stat.deals = (S.stat.deals || 0) + 1; S.stat.saved = (S.stat.saved || 0) + x.was - x.price; return ''; }
/* ---------- pickup-only uBay listings: meet the seller, test it, then pay ---------- */
// about three in ten listings are pickup only, and a fifth cheaper for it
function markMeets() { for (const L of S.listings) if (L.meet === undefined) { L.meet = L.box || L.scalp ? 0 : Math.random() < .3 ? 1 : 0; if (L.meet) L.price = Math.max(3, Math.round(L.price * .8)); } }
function setMeet(uid0) { const L = S.listings.find(x => x.uid === uid0); if (!L) return 'This listing has ended.'; S.meets ||= []; if (S.meets.length >= 3) return 'You already have three meetups planned. Go meet somebody first.'; S.listings = S.listings.filter(x => x !== L); S.meets.push({ L, until: S.day + 2, tested: 0 }); return ''; }
function testMeet(m) { m.tested = 1; const L = m.L; m.bad = L.dud || L.parts ? 1 : 0; m.ok = !m.bad; if (m.bad && !L.parts) L.price = Math.max(3, Math.round(P[L.id].used * .14)); else if (L.cond > 1 && !m.cut) { m.cut = 1; L.price = Math.max(3, Math.round(L.price * .93)); } }
function payMeet(m) { const L = m.L; if (S.cash < L.price) return 'Not enough cash.'; S.cash -= L.price; S.meets = S.meets.filter(x => x !== m); S.inv.push({ uid: uid(), id: L.id, wear: L.wear, paid: L.price, rate: 0, ...(L.dud || L.parts ? { dead: true, asis: 1 } : {}) }); S.done.order = S.done.collect = 1; S.stat.meets = (S.stat.meets || 0) + 1; return ''; }
function shopTick() { for (const o of S.orders) if (o.pick && !o.ready && S.day > o.eta) { o.ready = 1; emit('ready', 'Your order is ready at the Micro Hub pickup counter.'); } if (S.meets && S.meets.length) { const late = S.meets.filter(m => S.day > m.until); if (late.length) { S.meets = S.meets.filter(m => !late.includes(m)); emit('log', `${late[0].L.seller} waited in the parking lot, then gave up and went home.`); } } }
/* ---------- the bin behind the recycling center: one look a day ---------- */
function digBin() {
  S.binDay = Math.floor(S.day); const r = Math.random(), cheap = Object.values(P).filter(p => p.used && p.used < 60 && SHIPK[p.kind]); S.stat.bins = (S.stat.bins || 0) + 1;
  if (r < .2) { const c = Math.round(rnd(2, 14)); S.cash += c; return { t: `A jar of loose change and one Canadian dollar. That’s ${c} dollars.` }; }
  if (r < .5) { const p = pick(cheap); S.inv.push({ uid: uid(), id: p.id, wear: rnd(.35, .7) }); return { t: `A ${p.name}, and it still works. Somebody threw that away!`, id: p.id }; }
  if (r < .68) { const g = Object.values(P).filter(p => p.kind === 'gpu' && !p.deal && p.used && p.used < Math.max(150, S.stat.best * 7) && !banned(p)), p = pick(g); S.inv.push({ uid: uid(), id: p.id, wear: rnd(.3, .6), dead: true, asis: 1 }); return { t: `A dead ${p.name}. It smells like a campfire, but a steady hand might bring it back.`, id: p.id }; }
  if (r < .78 && S.stat.runs) { S.ins += 1; return { t: 'A water-damaged textbook about neural networks from 1989. You read half of it standing up. +1 insight.' }; }
  return { t: pick(['Eleven printers. Not one of them has ever printed anything.', 'A tangle of cables the size of a dog. You leave it alone. It looks peaceful.', 'A keyboard with only the E missing. Thy must hav lovd it.', 'A box labeled “IMPORTANT DISKS”. You put it back. It’s important.', 'A raccoon. You both apologize.']) };
}
