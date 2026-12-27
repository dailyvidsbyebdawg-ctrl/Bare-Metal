// The old aquarium at the back of the car park: buying it, bringing it back hall by hall, who lives there, and sharing it with your neighbor.
// No screen code in here. Each player only ever writes down what they did themselves; the aquarium you see is everyone's list added up.

const ABUY = 12000, TICKET = 9;
// c what it costs to bring back, d days of work, v visitors a day once it's lit
const AHALL = {
  home: { n: 'Hometown Gallery', c: 4000, d: .6, v: 16, col: '#4fa08c', txt: 'Six bright tanks for fish that were raised right here on this street.', dark: 'Six empty tanks in a row. Someone wrote HI in the dust.' },
  jelly: { n: 'Moon Room', c: 15000, d: 1, v: 30, col: '#8a78d8', txt: 'A dark room with glowing columns of jellyfish. People go quiet in here without being asked.', dark: 'Four tall glass columns, dry as bones. Your steps echo.' },
  reef: { n: 'The Reef', c: 40000, d: 1.5, v: 65, col: '#e07a5a', txt: 'A round coral reef in the middle of the room, so you can walk all the way around it.', dark: 'A glass drum as big as a house, with one plastic palm tree lying in it.' },
  turtle: { n: 'Turtle Bay', c: 90000, d: 2, v: 125, col: '#3f9a7a', txt: 'A sunny lagoon for rescued sea turtles and rays, with a touch pool out front.', dark: 'A huge window looking at a dry beach. There’s a deck chair in there. Nobody knows why.' },
  kelp: { n: 'Kelp Forest', c: 180000, d: 2.5, v: 200, col: '#7a8a2c', txt: 'Swaying kelp six meters tall, silver clouds of sardines, and something with eight arms.', dark: 'The hooks for the kelp are still hanging. The wall is painted with fish that have faded to ghosts.' },
  ocean: { n: 'Open Ocean', c: 450000, d: 3, v: 430, col: '#2f6fc0', txt: 'A glass tunnel under the sharks, then a wall of blue so big you forget it’s a window. This is the one.', dark: 'You can’t see the far side. A tunnel goes straight into the dark.' },
};
const AORD = Object.keys(AHALL);
// p to bring them here and look after them, max how many fit. r why they need a home
const ANIM = {
  nettle: { h: 'jelly', n: 'Pacific sea nettle', p: 1200, max: 6, txt: 'The tentacles can grow longer than a car. It has no idea where it’s going.' },
  mane: { h: 'jelly', n: 'Lion’s mane jelly', p: 2600, max: 1, txt: 'The biggest jellyfish there is. It likes cold water and being stared at.' },
  idol: { h: 'reef', n: 'Moorish idol', p: 900, max: 3, txt: 'All that trailing ribbon is one very long fin.' },
  lionf: { h: 'reef', n: 'Red lionfish', p: 700, max: 2, txt: 'Every spine is loaded. It moves like it knows.' },
  trigger: { h: 'reef', n: 'Clown triggerfish', p: 800, max: 1, txt: 'It wedges itself into a hole at night and locks the door with a spine.' },
  parrot: { h: 'reef', n: 'Parrotfish', p: 700, max: 3, txt: 'Bites off coral and poops out sand. A lot of white beaches started this way.' },
  moray: { h: 'reef', n: 'Green moray eel', p: 1500, max: 2, txt: 'It’s really brown. The green is yellow slime over dark skin. It’s breathing, not yelling.' },
  wrasse: { h: 'reef', n: 'Napoleon wrasse', p: 4000, max: 1, r: 'A closing aquarium up north needed a home for him.', txt: 'Big as a kitchen table and gentle. Follows divers around like a dog.' },
  blacktip: { h: 'reef', n: 'Blacktip reef shark', p: 6000, max: 3, txt: 'Small, quick, and more nervous about you than you are about it.' },
  green: { h: 'turtle', n: 'Green sea turtle', p: 8000, max: 2, r: 'Hit by a boat. She floats a little crooked, so she can’t go back out.', txt: 'Named for the color of its fat, not its shell. Can live as long as your grandparents.' },
  logger: { h: 'turtle', n: 'Loggerhead turtle', p: 10000, max: 1, r: 'Found cold and stranded on a beach one winter. Only sees out of one eye now.', txt: 'Has jaws that crack open a conch like a peanut.' },
  hawks: { h: 'turtle', n: 'Hawksbill turtle', p: 9000, max: 1, r: 'Tangled in fishing net as a youngster and lost part of a flipper.', txt: 'Eats sponges that would be poison to nearly anyone else.' },
  sting: { h: 'turtle', n: 'Southern stingray', p: 3500, max: 3, txt: 'Its eyes are on top and its mouth is underneath, so it never sees what it’s eating.' },
  eagle: { h: 'turtle', n: 'Spotted eagle ray', p: 6000, max: 3, txt: 'No two have the same spots. In the wild it can leap clean out of the water.' },
  leopard: { h: 'kelp', n: 'Leopard shark', p: 5000, max: 4, txt: 'Patrols the bottom for crabs and has never bothered anybody.' },
  bat: { h: 'kelp', n: 'Bat ray', p: 4000, max: 2, txt: 'Flaps its wings on the sea floor to blow the sand off its lunch.' },
  gpo: { h: 'kelp', n: 'Giant Pacific octopus', p: 7000, max: 1, r: 'Kept breaking out of her last tank to visit the crabs next door.', txt: 'Three hearts, blue blood, and she recognizes faces.' },
  seabass: { h: 'kelp', n: 'Giant sea bass', p: 8000, max: 1, txt: 'Can outweigh a motorcycle, and hovers in place like it’s thinking.' },
  sevengill: { h: 'kelp', n: 'Sevengill shark', p: 16000, max: 1, txt: 'Most sharks have five gills. This one kept an older design.' },
  sandtiger: { h: 'ocean', n: 'Sand tiger shark', p: 20000, max: 3, txt: 'Looks like a nightmare and acts like a cow. Gulps air so it can hover.' },
  zebra: { h: 'ocean', n: 'Zebra shark', p: 18000, max: 2, txt: 'Born with stripes, grows up with spots. Naps on the floor.' },
  goliath: { h: 'ocean', n: 'Goliath grouper', p: 15000, max: 1, txt: 'When it’s annoyed it booms so low you feel it in your chest.' },
  hammer: { h: 'ocean', n: 'Scalloped hammerhead', p: 35000, max: 3, txt: 'With eyes that far apart, it sees above and below at the same time.' },
  saw: { h: 'ocean', n: 'Largetooth sawfish', p: 40000, max: 1, r: 'One of the rarest fish in the sea, here as part of a breeding program.', txt: 'It’s a ray, not a shark. The saw can feel a heartbeat in the mud.' },
  mola: { h: 'ocean', n: 'Ocean sunfish', p: 45000, max: 1, txt: 'Can weigh as much as a pickup truck. Shaped like somebody forgot the back half.' },
  manta: { h: 'ocean', n: 'Giant manta ray', p: 50000, max: 2, txt: 'Has the biggest brain of any fish, and seems to enjoy the bubbles.' },
  whale: { h: 'ocean', n: 'Whale shark', p: 150000, max: 1, r: 'He came a very long way, in a box the size of a bus, with a doctor beside him the whole trip.', txt: 'The biggest fish on Earth. Eats things you’d need a microscope to see.' },
};
// the crowd that comes with each hall, free
const AFREE = { jelly: { moon: 10 }, reef: { anthias: 34, tangs: 12, lemon: 7, clowns: 4, butter: 5 }, turtle: { jack: 16, cownose: 5 }, kelp: { sardine: 110, garib: 6 }, ocean: { jack: 34, sandtiger: 1 } };

const aqNm = k => { const n = ANIM[k].n; return /^(Pacific|Napoleon|Moorish)/.test(n) ? n : n[0].toLowerCase() + n.slice(1); };
const aqNew = () => ({ pay: {}, fish: [], pets: [], own: 0, work: {}, lit: {}, fed: {}, mates: {}, seen: 0, vis: 0, inc: 0 });
const AQN = () => S.aqua ||= aqNew(), AMAX = 12; // fish each player can lend to the gallery
// what goes to the other player: only the things you did
const aqCard = s => { const A = s.aqua; return A ? { sq: A.sq || 0, pay: A.pay, lit: A.lit, own: A.own, pets: A.pets, fish: A.fish } : undefined; };
// whatever comes back is checked before it counts
function aqOk(c) {
  if (!c || typeof c !== 'object') return null; const pay = {}; for (const k of ['buy', ...AORD]) { const v = Math.floor(+(c.pay || {})[k] || 0); if (v > 0) pay[k] = Math.min(v, k === 'buy' ? ABUY : AHALL[k].c); }
  return { sq: Math.floor(+c.sq || 0), pay, own: c.own ? 1 : 0, lit: Object.fromEntries(AORD.filter(k => c.lit && c.lit[k]).map(k => [k, 1])), pets: (Array.isArray(c.pets) ? c.pets : []).filter(p => p && Object.hasOwn(ANIM, p.k)).slice(0, 60).map(p => ({ u: Math.floor(+p.u || 0), k: p.k, n: String(p.n || '').slice(0, 14) })), fish: (Array.isArray(c.fish) ? c.fish : []).filter(f => f && typeof FISH !== 'undefined' && Object.hasOwn(FISH, f.sp)).slice(0, AMAX).map(f => { const q = okFish(f); return { ...q, sp: f.sp, id: Math.floor(+f.id || 0), home: f.home ? 1 : 0 }; }) };
}
function aqSync() { // take in what the neighbors have done
  if (typeof NET === 'undefined' || !NET.info) return; const A = AQN(), L = others(), ids = new Set(L.map(p => p.id)); let ch = 0; for (const id in A.mates) if (!ids.has(id)) { delete A.mates[id]; ch = 1; }
  for (const p of L) { const a1 = aqOk(NET.aq && NET.aq[p.id]), a2 = aqOk(p.card && p.card.aq), q = a1 && (!a2 || a1.sq >= a2.sq) ? a1 : a2; if (!q) continue; const o = A.mates[p.id], n = { ...q, n: String(p.name || 'Your neighbor').slice(0, 20) }; if (JSON.stringify(o) === JSON.stringify(n)) continue; if (o) { const was = aqSum(o.pay), now = aqSum(n.pay); if (now > was) emit('good', `${n.n} put $${(now - was).toLocaleString()} into the aquarium.`); for (const x of n.pets) if (!o.pets.some(y => y.u === x.u)) emit('good', `${n.n} brought ${x.n || 'a new animal'} to the aquarium: ${aqNm(x.k)}!`); if (n.fish.length > o.fish.length) emit('info', `${n.n} moved a fish into the Hometown Gallery.`); } A.mates[p.id] = n; ch = 1; }
  if (ch) { aqStep(); bump(); }
}
const aqSum = p => Object.values(p || {}).reduce((a, v) => a + v, 0), aqMates = () => Object.values(AQN().mates);
const aqCost = k => k === 'buy' ? ABUY : AHALL[k].c, aqPool = k => Math.min(aqCost(k), (AQN().pay[k] || 0) + aqMates().reduce((a, m) => a + (m.pay[k] || 0), 0)), aqNeed = k => Math.max(0, aqCost(k) - aqPool(k));
const aqOwn = () => !!AQN().own, aqLit = k => !!AQN().lit[k], aqLitN = () => AORD.filter(aqLit).length;
// 0 closed, 1 crew at work, 2 ready for someone to switch it on, 3 open
const aqSt = k => { const A = AQN(); return A.lit[k] ? 3 : !A.own || A.work[k] === undefined ? 0 : S.day < A.work[k] ? 1 : 2; };
const aqShare = () => { const A = AQN(), me = aqSum(A.pay), all = me + aqMates().reduce((a, m) => a + aqSum(m.pay), 0); return all ? me / all : 0; };
const aqPets = h => { const L = [...AQN().pets.map(p => ({ ...p, me: 1 })), ...aqMates().flatMap(m => m.pets.map(p => ({ ...p, by: m.n })))].filter(p => !h || ANIM[p.k].h === h), n = {}; return L.filter(p => (n[p.k] = (n[p.k] || 0) + 1) <= ANIM[p.k].max); };
const aqHere = p => p.d === undefined || S.day >= p.d, aqCount = k => aqPets().filter(p => p.k === k).length;
const aqFish = () => [...AQN().fish.map(f => ({ ...f, me: 1 })), ...aqMates().flatMap(m => m.fish.map(f => ({ ...f, by: m.n })))];
// moves things along: bought, crew in, crew done
function aqStep() {
  const A = S.aqua; if (!A) return; if (!A.own && (aqPool('buy') >= ABUY || aqMates().some(m => m.own))) { A.own = 1; A.when = S.day; emit('good', 'The old aquarium is yours! The keys are in the door, and someone is already inside waving at you.', 'open:aqua'); }
  if (!A.own) return; for (const k of AORD) { if (A.lit[k]) continue; const m = aqMates().some(x => x.lit[k]); if (A.work[k] === undefined && (m || aqPool(k) >= AHALL[k].c)) { A.work[k] = m ? S.day : S.day + AHALL[k].d; if (!m) emit('info', `The crew is in. ${AHALL[k].n} will be ready in ${AHALL[k].d < 1 ? 'a few hours' : AHALL[k].d === 1 ? 'a day' : AHALL[k].d + ' days'}.`); } if (A.work[k] !== undefined && S.day >= A.work[k] && !(A.told ||= {})[k]) { A.told[k] = 1; emit('good', `${AHALL[k].n} is ready. Go to the aquarium and switch it on.`, 'open:aqua'); } }
  for (const p of A.pets) if (p.d !== undefined && S.day >= p.d && !p.t) { p.t = 1; emit('good', `The truck is here. ${p.n} the ${aqNm(p.k)} is settling in.`, 'open:aqua'); }
}
function aqPay(k, amt) { const A = AQN(), n = Math.min(Math.floor(amt), aqNeed(k), Math.floor(S.cash)); if (n <= 0 || (k !== 'buy' && !A.own)) return 0; S.cash -= n; A.pay[k] = (A.pay[k] || 0) + n; aqStep(); return n; }
function aqAdopt(k) { const a = ANIM[k], A = AQN(); if (!aqLit(a.h) || aqCount(k) >= a.max || S.cash < a.p) return null; S.cash -= a.p; const used = new Set(aqPets().map(p => p.n)), L = ANAMES.filter(n => !used.has(n)), p = { u: Math.floor(S.day * 1000) * 100 + A.pets.length + 1, k, n: pick(L.length ? L : ANAMES), d: S.day + .22 }; A.pets.push(p); return p; }
const ANAMES = ['Biscuit', 'Waffles', 'Marge', 'Otto', 'Pearl', 'Gumbo', 'Dottie', 'Moose', 'Clementine', 'Hank', 'Noodle', 'Agnes', 'Pancake', 'Rosie', 'Bruno', 'Olive', 'Tugboat', 'Winnie', 'Fig', 'Admiral', 'Juniper', 'Beans', 'Maple', 'Gus Gus', 'Pickles', 'Duchess', 'Toast', 'Lou', 'Peaches', 'Bubba'];
// people come for the halls and the animals. A hall you fed today is livelier
const aqVisit = () => { if (!aqLitN()) return 0; const A = AQN(); let v = 8; for (const k of AORD) if (aqLit(k)) { let q = AHALL[k].v; if (k === 'home') q += Math.min(24, aqFish().length); for (const p of aqPets(k)) if (aqHere(p)) q += 3 + Math.pow(ANIM[p.k].p, .55) / 9; v += q * (A.fed[k] && S.day - A.fed[k] < 1 ? 1.12 : 1); } const w = S.wx && S.wx.k; return Math.round(v * (Math.floor(S.day) % 7 > 4 ? 1.35 : 1) * (w === 'rain' || w === 'storm' ? 1.15 : 1)); };
const aqIncome = () => AQN().gift ? 0 : Math.round(aqVisit() * TICKET * aqShare());
function dawnAqua() { if (!S.aqAd && S.cash > 4000 && S.day > 4 && !(S.aqua && S.aqua.own)) { S.aqAd = 1; news('For sale: one aquarium, closed twelve years. Comes with six empty halls, a plastic palm tree and a woman who refuses to give back her keys.'); emit('info', 'The old aquarium behind the car park is up for sale.', 'open:aqua'); } const A = S.aqua; if (!A) return; aqStep(); if (!A.own || !aqLitN()) return; A.vis = aqVisit(); A.inc = aqIncome(); S.cash += A.inc; A.tot = (A.tot || 0) + A.vis; }
