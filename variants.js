// Board-partner versions of every graphics card, what makes a part rare, who sells it, and shelves for more rigs.
// Variants live on P but stay hidden from Object.values(P), so catalogs only see the base cards.
{
  /* ---------- prices: fast cards that were a steal cost a bit more, and efficiency is worth paying for ---------- */
  const L10 = Math.log10, nice = v => v < 100 ? Math.round(v) : v < 1000 ? Math.round(v / 5) * 5 : Math.round(v / 50) * 50;
  // the model score at which a dealer starts taking your calls
  const DEAL = { l4: 46, a10: 48, a30: 51, a40: 52, mi210: 54, 'a100-40': 56, l40: 59, l40s: 60, a100: 63, h100: 68, h200: 72, dgx1v: 44, dgxa100: 58, mi300x8: 64, dgxh100: 67, hgxh200: 70, dgxb200: 74, nvl72: 78, gb300: 84 };
  for (const p of Object.values(P)) {
    if (DEAL[p.id]) p.deal = DEAL[p.id];
    if (p.kind === 'gpu') {
      const eff = p.spd / p.tdp * 100, trend = .95 * Math.sqrt(p.spd), v = p.spd / p.used * 100; let k = 1;
      if (p.spd >= 2.2 && !p.deal) { if (v > 1.5) k *= Math.pow(v / 1.5, p.brand === 'NVIDIA' ? .7 : .35); k *= clampV(Math.pow(eff / trend, .3), .93, 1.18); }
      p.used = nice(p.used * k); if (p.neu) p.neu = p.deal ? p.neu : nice(p.neu * Math.max(1, k)) - (p.neu > 1000 ? 1 : 0);
      // dq: around this model score the card stops being a lucky find. Fast and efficient cards sit higher.
      p.eff = eff; p.dq = clampV(34 * L10(p.spd * 1.6) + 22 * L10(eff / 1.5), 0, 80);
    } else { p.dq = (p.tier || 0) * 12; const corePerf = p.kind === 'cpu' ? 9 * L10(p.cores * p.boost / p.tdp / .4) : p.kind === 'psu' ? (p.eff - .86) * 90 : 0; if (p.tier) p.dq = clampV(p.dq + corePerf, 4, 80); if (p.kind === 'psu' && p.eff > .9) { p.used = nice(p.used * 1.06); if (p.neu) p.neu = nice(p.neu * 1.04); } }
  }
  const MAXW = { 'i7-6700k': 114, 'i7-7700': 81, 'i5-6500': 65, 'i7-8700k': 119, 'i9-9900k': 119, 'i5-9400f': 81, 'i5-10400f': 134, 'i9-10900k': 250, 'i5-11400f': 154, 'i7-11700k': 251, 'i5-12400f': 117, 'i3-12100f': 89, 'r5-5600x': 76, 'r5-5500': 76, 'r9-9950x': 200 }, PPT = { 65: 88, 105: 142, 120: 162, 170: 230 };
  for (const p of Object.values(P)) if (p.kind === 'cpu' && !p.box) { p.box = p.tdp; p.tdp = MAXW[p.id] || (/^AMD Ryzen/.test(p.name) && PPT[p.tdp]) || p.tdp; }
  function clampV(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ---------- board partners ---------- */
  // k id, b maker, n line, c chips (N A I), y card years, w board watts, o odds, oc extra speed %, pw power, cool heat, db noise, $ price, f fans
  // look: kind of shroud, body, trim, accent, light (0 none), blade, backplate art
  const R = [
    ['dual', 'ASUS', 'Dual OC', 'NAI', [2016, 2025], [70, 262], 10, 1, 1, 1, 0, 1, 2, 'plain #1d1f24 #6d747c #b9bec4 0 #22242a chev'],
    ['dualw', 'ASUS', 'Dual White OC', 'NA', [2021, 2025], [110, 262], 2.5, 1, 1, 1, 0, 1.03, 2, 'plain #e9e9e6 #bfc4c8 #8d949b 0 #dcdcd8 chev'],
    ['phnx', 'ASUS', 'Phoenix', 'N', [2014, 2022], [55, 180], 6, 0, 1, 1.08, 2, .96, 1, 'plain #202227 #454a52 #9aa0a6 0 #26282e dots'],
    ['tuf', 'ASUS', 'TUF Gaming OC', 'NA', [2019, 2025], [140, 600], 5, 3, 1.02, .88, -2, 1.07, 3, 'angular #2a2d31 #757b80 #b7a16a 0 #1c1e22 hazard'],
    ['strix', 'ASUS', 'ROG Strix OC', 'NA', [2014, 2023], [74, 460], 1.8, 7, 1.08, .82, -3, 1.19, 3, 'angular #17181c #4c5159 #8b5cf0 #b06cff #202228 slash'],
    ['astral', 'ASUS', 'ROG Astral OC', 'N', [2025, 2026], [290, 600], 1, 9, 1.08, .78, -4, 1.3, 3, 'slab #1a1b20 #8f949c #ff4d6a #ff5c8a #26282f slash'],
    ['armor', 'MSI', 'Armor OC', 'NA', [2015, 2018], [70, 260], 8, 1, 1, .98, 0, 1, 2, 'plain #1e1f23 #e8e8e6 #1e1f23 0 #25262b hex'],
    ['ventus', 'MSI', 'Ventus OC', 'N', [2018, 2025], [70, 600], 10, 1, 1, 1, 0, 1, 2, 'plain #26282c #9ea4aa #cfd3d6 0 #1f2125 lines'],
    ['mech', 'MSI', 'Mech 2X OC', 'A', [2019, 2022], [100, 335], 8, 1, 1, 1.02, 1, .99, 2, 'plain #202226 #80868c #c8442f 0 #1f2125 lines'],
    ['gamx', 'MSI', 'Gaming X', 'NA', [2014, 2019], [58, 300], 4, 5, 1.05, .88, -2, 1.09, 2, 'angular #18191c #3a3d43 #d8221f #ff3b30 #1d1f23 scale'],
    ['trioa', 'MSI', 'Gaming X Trio', 'A', [2020, 2022], [170, 360], 3, 5, 1.05, .85, -3, 1.11, 3, 'angular #1b1c20 #565c64 #7f8a96 #7ad0ff #212329 scale'],
    ['trio', 'MSI', 'Gaming X Trio', 'N', [2018, 2025], [170, 600], 3, 5, 1.05, .85, -3, 1.11, 3, 'angular #1b1c20 #565c64 #7f8a96 #7ad0ff #212329 scale'],
    ['suprim', 'MSI', 'Suprim X', 'N', [2020, 2025], [215, 600], 1.2, 8, 1.09, .8, -4, 1.2, 3, 'slab #26272b #c2c6ca #e6c27a #ffe2a8 #24262b facet'],
    ['light', 'MSI', 'Lightning Z', 'N', [2015, 2018], [175, 300], .5, 11, 1.14, .78, -2, 1.32, 3, 'slab #1d1d1f #55585d #f0b81e #ffd24a #24252a bolt'],
    ['wf', 'Gigabyte', 'Windforce OC', 'NAI', [2014, 2025], [58, 460], 9, 1, 1, .98, 0, 1, 2, 'plain #1f2125 #4f86c6 #8fb7e0 0 #24262b wave'],
    ['eagle', 'Gigabyte', 'Eagle OC', 'NA', [2020, 2025], [110, 460], 8, 1, 1, .98, 0, 1, 3, 'plain #34373c #8d959d #5aa7c9 0 #202226 feather'],
    ['gige', 'Gigabyte', 'Gaming OC', 'NA', [2016, 2025], [74, 600], 5, 4, 1.03, .9, -1, 1.06, 3, 'angular #1c1e22 #565b62 #f07a22 #ffa24d #212328 wave'],
    ['aero', 'Gigabyte', 'AERO OC', 'N', [2022, 2025], [110, 460], 2.2, 4, 1.02, .88, -2, 1.1, 3, 'slab #ecebe7 #c9ccd0 #b58fd8 0 #e2e1dd soft'],
    ['aorus', 'Gigabyte', 'AORUS Master', 'NA', [2017, 2025], [160, 600], 1.5, 8, 1.08, .81, -3, 1.18, 3, 'slab #1a1b1f #6a7078 #f07a22 #ff8a3d #26282e feather'],
    ['sc', 'EVGA', 'SC Gaming', 'N', [2014, 2019], [55, 260], 9, 2, 1, 1, 0, 1.01, 2, 'plain #232529 #7d838a #b8bdc2 0 #1e2024 dots'],
    ['xc3', 'EVGA', 'XC3 Ultra', 'N', [2018, 2022], [110, 450], 7, 3, 1.01, .95, -1, 1.03, 3, 'plain #191a1d #3f434a #d23b2e 0 #1c1e22 mesh'],
    ['ftw3', 'EVGA', 'FTW3 Ultra', 'N', [2016, 2022], [145, 450], 2.2, 7, 1.08, .83, -2, 1.16, 3, 'angular #1c1d21 #7b8188 #d23b2e #ff5a4a #22242a mesh'],
    ['king', 'EVGA', 'KINGPIN', 'N', [2015, 2022], [245, 450], .35, 13, 1.16, .7, -3, 1.5, 3, 'slab #121316 #b7863a #e0b45a #ffcf70 #2a2b30 scale'],
    ['zmini', 'Zotac', 'Mini', 'N', [2015, 2019], [58, 185], 7, 0, 1, 1.07, 2, .96, 1, 'plain #2b2d32 #d9a22c #f0c04a 0 #202226 dots'],
    ['twin', 'Zotac', 'Twin Edge OC', 'N', [2018, 2025], [70, 290], 9, 1, 1, 1, 0, .99, 2, 'plain #2d3035 #a9aeb4 #dfe2e5 0 #1f2125 lines'],
    ['trin', 'Zotac', 'Trinity OC', 'N', [2020, 2025], [215, 600], 6, 2, 1, .94, -1, 1.03, 3, 'plain #2a2c31 #878d94 #8fd3ff #a8e0ff #202227 wave'],
    ['amp', 'Zotac', 'AMP Extreme', 'N', [2014, 2025], [145, 600], 1.5, 8, 1.09, .84, -1, 1.15, 3, 'slab #25272c #5a5f66 #ffd23a #ffe27a #24262b bolt'],
    ['pny', 'PNY', 'XLR8 Gaming', 'N', [2018, 2025], [70, 600], 8, 1, 1, .99, 0, .99, 3, 'plain #1f2125 #5b6168 #c93a55 0 #212328 hex'],
    ['palit', 'Palit', 'GamingPro OC', 'N', [2019, 2025], [150, 600], 5, 2, 1, .93, -1, 1.02, 3, 'plain #24262b #9aa0a7 #5fc6d8 #8fe9f5 #1f2125 mesh'],
    ['rock', 'Palit', 'GameRock OC', 'N', [2016, 2025], [145, 600], 1.3, 7, 1.06, .83, -2, 1.15, 3, 'crystal #17191d #8f98a3 #9fd8ff #b8e6ff #25272d crystal'],
    ['chill', 'Inno3D', 'iChill X3', 'N', [2016, 2025], [115, 600], 2.5, 4, 1.03, .87, -1, 1.07, 3, 'angular #1a1c20 #b04438 #f05a48 #ff7a68 #202227 slash'],
    ['hof', 'Galax', 'HOF', 'N', [2014, 2025], [245, 600], .4, 12, 1.14, .76, -2, 1.42, 3, 'slab #f3f2ee #d6d9dd #cbb06a #ffffff #ecebe6 crown'],
    ['pulse', 'Sapphire', 'Pulse OC', 'A', [2017, 2025], [100, 335], 10, 1, 1, .95, -2, 1, 2, 'plain #202226 #4a4f56 #d6362c 0 #1f2125 beat'],
    ['pure', 'Sapphire', 'Pure OC', 'A', [2023, 2025], [185, 360], 2.5, 3, 1.02, .9, -2, 1.06, 3, 'slab #eeede9 #cfd2d5 #a8c4b8 0 #e4e3df soft'],
    ['nitro', 'Sapphire', 'Nitro+ OC', 'A', [2016, 2025], [145, 460], 3, 6, 1.06, .83, -4, 1.14, 3, 'slab #1d1f23 #7f868e #8fb4ff #9fc0ff #24262b beat'],
    ['toxic', 'Sapphire', 'Toxic Extreme', 'A', [2019, 2022], [220, 340], .4, 12, 1.15, .68, -5, 1.45, 0, 'block #17181b #b9bec4 #e8b23a #ffd05a #222 hazard'],
    ['fight', 'PowerColor', 'Fighter', 'A', [2020, 2025], [100, 335], 9, 0, 1, 1.02, 1, .98, 2, 'plain #1f2125 #50555c #c93a2c 0 #1f2125 lines'],
    ['dragon', 'PowerColor', 'Red Dragon', 'A', [2016, 2021], [115, 300], 6, 2, 1, .95, 0, 1.02, 2, 'angular #1c1d21 #4a4e55 #c4261e 0 #202227 scale'],
    ['hell', 'PowerColor', 'Hellhound OC', 'A', [2021, 2025], [145, 360], 4.5, 3, 1.02, .89, -2, 1.05, 3, 'angular #1a1b1f #4a4f57 #3fa9ff #4fb8ff #222429 claw'],
    ['devil', 'PowerColor', 'Red Devil OC', 'A', [2016, 2025], [145, 360], 1.7, 7, 1.08, .81, -3, 1.15, 3, 'slab #17181b #3e4248 #e02418 #ff3a26 #202227 claw'],
    ['liquid', 'PowerColor', 'Liquid Devil', 'A', [2019, 2023], [220, 360], .35, 12, 1.14, .62, -14, 1.45, 0, 'block #141518 #c6cace #e02418 #ff3a26 #222 claw'],
    ['chal', 'ASRock', 'Challenger OC', 'AI', [2019, 2025], [70, 360], 9, 1, 1, .98, 0, .99, 2, 'plain #232529 #8a9097 #3f7fae 0 #1f2125 chev'],
    ['phan', 'ASRock', 'Phantom Gaming OC', 'AI', [2018, 2025], [140, 360], 4.5, 4, 1.03, .89, -1, 1.06, 3, 'angular #1a1b1f #4b5058 #e0332a #ff4a3f #212328 slash'],
    ['steel', 'ASRock', 'Steel Legend OC', 'AI', [2023, 2025], [140, 360], 3.5, 3, 1.02, .9, -1, 1.05, 3, 'angular #e4e4e1 #a8adb3 #7ba7c9 #cfe8ff #dcdbd7 camo'],
    ['taichi', 'ASRock', 'Taichi OC', 'A', [2019, 2025], [220, 360], 1, 9, 1.09, .8, -3, 1.2, 3, 'gear #1b1c1f #8d9298 #c78a4a #ffc27a #25262b gear'],
    ['rsx', 'XFX', 'RS XXX', 'A', [2016, 2018], [100, 300], 8, 1, 1, .98, 0, 1, 2, 'plain #1b1c1f #3c4046 #d8d8d4 0 #1d1f23 mesh'],
    ['thicc', 'XFX', 'THICC III Ultra', 'A', [2019, 2020], [145, 300], 3, 5, 1.05, .87, 0, 1.08, 3, 'slab #17181a #9aa0a6 #d6d9dc 0 #202226 chrome'],
    ['swft', 'XFX', 'Speedster SWFT', 'A', [2021, 2025], [130, 360], 8, 1, 1, .98, 0, 1, 3, 'plain #1d1e22 #6b7178 #a8adb2 0 #202227 chrome'],
    ['merc', 'XFX', 'Speedster MERC', 'A', [2020, 2025], [180, 360], 2.5, 6, 1.05, .84, -2, 1.12, 3, 'slab #151619 #878d94 #c9cdd1 0 #212328 chrome'],
    ['elf', 'Sparkle', 'ELF', 'I', [2022, 2025], [60, 80], 9, 0, 1, 1, 0, .97, 1, 'plain #1d2b4a #4f7fd0 #8fb7f0 0 #20242e wave'],
    ['orc', 'Sparkle', 'ORC OC', 'I', [2022, 2025], [140, 260], 8, 2, 1, .96, 0, 1, 2, 'plain #1b2a4c #5b86c9 #9cc0f2 #6aa8ff #1f2430 wave'],
    ['titan', 'Sparkle', 'TITAN OC', 'I', [2022, 2025], [180, 260], 2.5, 6, 1.05, .85, -2, 1.09, 3, 'slab #17244a #7fa0d8 #b8d2ff #7fb4ff #222838 wave'],
    ['bifr', 'Acer', 'Predator BiFrost OC', 'I', [2022, 2025], [140, 260], 3, 4, 1.03, .92, 1, 1.06, 2, 'angular #17191d #3c6f80 #35c9d8 #4fe3f0 #1f2126 facet'],
    ['gunn', 'Gunnir', 'Photon OC', 'I', [2022, 2025], [70, 260], 3.5, 3, 1.02, .94, 0, 1.04, 2, 'angular #e6e7ea #6f7fe0 #8fa0ff #9fb0ff #dfe0e4 slash'],
  ];
  const LINES = globalThis.LINES = Object.fromEntries(R.map(r => [r[0], r])), VARS = globalThis.VARS = {}, code = { N: 'NVIDIA', A: 'AMD', I: 'Intel' };
  const short = n => n.replace(/GeForce |Radeon /, '').replace('Intel Arc', 'Arc');
  const r2 = v => v < 10 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10;
  for (const g of Object.values(P)) {
    if (g.kind !== 'gpu' || ['server', 'pro'].includes(g.style) || /TITAN|VII|PRO 6000/.test(g.name)) continue;
    const L = R.filter(r => [...r[3]].some(c => code[c] === g.brand) && g.year >= r[4][0] && g.year <= r[4][1] && g.tdp >= r[5][0] && g.tdp <= r[5][1]); if (!L.length) continue;
    // reference designs were only sold widely for some cards
    VARS[g.id] = [[g.id, g.style === 'fe' ? 5 : g.style === 'blower' ? 9 : g.brand === 'Intel' ? 6 : 1.5]];
    for (const r of L) {
      const [k, b, n, , , , odds, oc, pw, cool, db, mul, fans, lk] = r, [kind, body, trim, acc, led, blade, art] = lk.split(' '), S1 = 1 + oc / 100, f = !fans ? 0 : g.tdp > 262 ? 3 : g.tdp < 80 && fans > 1 ? 2 : fans, id = g.id + '~' + k;
      const len = f === 1 ? 172 : f === 2 ? Math.min(268, Math.max(205, 180 + g.tdp * .33)) : f === 3 ? Math.min(358, Math.max(272, 245 + g.tdp * .24 + (kind === 'plain' ? 0 : 14))) : 268;
      const o = { ...g, id, ref: g.id, line: k, maker: b, lineN: n, name: `${b} ${short(g.name)} ${n}`, spd: r2(g.spd * S1), boost: Math.round(g.boost * S1 / 5) * 5, tf: r2(g.tf * S1), tf16: g.tf16 && r2(g.tf16 * S1), tdp: Math.round(g.tdp * pw), len: Math.round(len), style: f > 2 || !f ? 'triple' : f > 1 ? 'dual' : 'mini', used: nice(g.used * mul), neu: g.neu && nice(g.neu * mul) - (g.neu > 1000 ? 1 : 0), oc, cool, db, hr: oc * .35, look: { kind, body, trim, acc, led: led === '0' ? 0 : led, blade, art, fans: f } };
      Object.defineProperty(P, id, { value: o, enumerable: false }); VARS[g.id].push([id, odds]);
    }
  }
  globalThis.pickVar = id => { const L = VARS[id]; if (!L) return id; let r = Math.random() * L.reduce((a, x) => a + x[1], 0); for (const [k, w] of L) if ((r -= w) <= 0) return k; return id; };

  /* ---------- shelves, stands and racks you can buy ---------- */
  // hold = how many rigs (or rack slots) it takes, w and d = floor space in meters, at = where each rig stands on it
  const col = (ys, x = 0) => ys.map(y => [x, y]);
  for (const f of [
    { id: 'stand2', name: 'Two-tier rig stand', neu: 35, hold: 2, w: .84, d: .46, at: col([.1, .86]), txt: 'Stacks two rigs on one floor spot.' },
    { id: 'shelf3', name: 'Steel wire shelf', neu: 70, hold: 3, w: .84, d: .46, at: col([.1, .86, 1.62]), txt: 'Three tiers. Fits towers and open-air frames.' },
    { id: 'wide6', name: 'Heavy-duty double shelf', neu: 165, hold: 6, w: 1.66, d: .46, at: [...col([.1, .86, 1.62], -.41), ...col([.1, .86, 1.62], .41)], txt: 'Six rigs, two wide and three high. Needs a long wall.' },
    { id: 'rack12', name: 'Open server rack, 12U', neu: 190, hold: 2, rack: 1, w: .74, d: 1, txt: 'Two rack slots, so server chassis work anywhere.' },
    { id: 'rack42', name: 'Server cabinet, 42U', neu: 540, hold: 4, rack: 1, w: .8, d: 1.05, txt: 'A full rack with four slots.' },
  ]) P[f.id] = { kind: 'furn', used: 0, tier: 0, dq: 0, ...f };
  KINDS.furn = 'Shelf or rack';
}
if (typeof module !== 'undefined') module.exports = { LINES, VARS, pickVar };
