// Bare Metal: parts, places, datasets, research. GPU and CPU numbers come from specs.js (real parts).
// Prices, tiers and "speed" (GTX 1060 = 1) are tuned for the game.
if (typeof module !== 'undefined') Object.assign(globalThis, require('./specs.js'));
const P = {};
const add = (kind, keys, rows) => rows.forEach(r => { const o = { kind }; keys.forEach((k, i) => o[k] = r[i]); P[o.id] = o; });
for (const g of SPEC_GPU) P[g.id] = { kind: 'gpu', ...g };
for (const c of SPEC_CPU) P[c.id] = { kind: 'cpu', ...c };
// Chips with two kinds of cores: fast P-cores and small E-cores. [P-cores, E-cores, E-core base GHz, E-core boost GHz, what one E-core is worth next to a P-core]
const HYBRID = { 'i9-12900k': [8, 8, 2.4, 3.9, .5], 'i5-13600k': [6, 8, 2.6, 3.9, .5], 'i5-14600k': [6, 8, 2.6, 4, .5], 'i7-14700k': [8, 12, 2.5, 4.3, .5], 'i9-13900k': [8, 16, 2.2, 4.3, .5], 'i9-14900k': [8, 16, 2.4, 4.4, .5], 'u7-265k': [8, 12, 3.3, 4.6, .7], 'u9-285k': [8, 16, 3.2, 4.6, .7] };
// pc and ec: how many of each. fc: how many full cores it's worth when feeding graphics cards
for (const c of SPEC_CPU) { const p = P[c.id], h = HYBRID[c.id]; Object.assign(p, h ? { pc: h[0], ec: h[1], eb: h[2], eo: h[3], ek: h[4], fc: h[0] + h[1] * h[4] } : { pc: p.cores, ec: 0, ek: 0, fc: p.cores }); }
const SERVER_SOCKETS = ['sTR4', 'sTRX4', 'sWRX8', 'sTR5', 'SP3', 'SP5', 'LGA4677', 'LGA3647'];

// used = typical uBay price, neu = store price (0 = no longer sold new), tier = when it starts showing up
add('board', ['id', 'name', 'chip', 'socket', 'mem', 'slots', 'dimms', 'form', 'pcie', 'ch', 'maxram', 'm2', 'lan', 'used', 'neu', 'tier'], [
  ['h110m', 'Asus H110M-K', 'H110', 'LGA1151', 'DDR4', 1, 2, 'mATX', 3, 2, 32, 0, '1 GbE', 32, 0, 0],
  ['b250', 'Asus PRIME B250-PLUS', 'B250', 'LGA1151', 'DDR4', 2, 4, 'ATX', 3, 2, 64, 2, '1 GbE', 48, 0, 0],
  ['a320m', 'Gigabyte GA-A320M-S2H', 'A320', 'AM4', 'DDR4', 1, 2, 'mATX', 3, 2, 64, 1, '1 GbE', 30, 0, 0],
  ['b350', 'MSI B350 TOMAHAWK', 'B350', 'AM4', 'DDR4', 2, 4, 'ATX', 3, 2, 64, 1, '1 GbE', 45, 0, 0],
  ['b450', 'MSI B450 TOMAHAWK MAX', 'B450', 'AM4', 'DDR4', 2, 4, 'ATX', 3, 2, 128, 1, '1 GbE', 58, 0, 0],
  ['x99', 'Huananzhi X99-F8', 'X99', 'LGA2011-3', 'DDR4', 3, 8, 'ATX', 3, 4, 256, 2, '1 GbE', 72, 98, 1],
  ['h310m', 'Asus PRIME H310M-K', 'H310', 'LGA1151 v2', 'DDR4', 1, 2, 'mATX', 3, 2, 32, 0, '1 GbE', 34, 0, 1],
  ['b365m', 'Gigabyte B365M DS3H', 'B365', 'LGA1151 v2', 'DDR4', 1, 4, 'mATX', 3, 2, 64, 1, '1 GbE', 50, 0, 1],
  ['z390', 'Asus PRIME Z390-A', 'Z390', 'LGA1151 v2', 'DDR4', 3, 4, 'ATX', 3, 2, 128, 2, '1 GbE', 115, 0, 1],
  ['b460m', 'MSI B460M PRO-VDH WIFI', 'B460', 'LGA1200', 'DDR4', 1, 4, 'mATX', 3, 2, 128, 2, '1 GbE', 52, 0, 1],
  ['z490', 'Asus PRIME Z490-A', 'Z490', 'LGA1200', 'DDR4', 3, 4, 'ATX', 3, 2, 128, 2, '2.5 GbE', 118, 0, 2],
  ['b550m', 'Asus PRIME B550M-A WIFI II', 'B550', 'AM4', 'DDR4', 1, 4, 'mATX', 4, 2, 128, 2, '1 GbE', 72, 99, 1],
  ['b550', 'MSI MAG B550 TOMAHAWK', 'B550', 'AM4', 'DDR4', 2, 4, 'ATX', 4, 2, 128, 2, '2.5 GbE', 95, 139, 2],
  ['x570', 'Asus PRIME X570-PRO', 'X570', 'AM4', 'DDR4', 3, 4, 'ATX', 4, 2, 128, 2, '1 GbE', 118, 0, 2],
  ['b660m', 'Asus PRIME B660M-A WIFI D4', 'B660', 'LGA1700', 'DDR4', 1, 4, 'mATX', 4, 2, 128, 2, '1 GbE', 78, 109, 2],
  ['b760m', 'Gigabyte B760M GAMING PLUS WIFI DDR4', 'B760', 'LGA1700', 'DDR4', 1, 4, 'mATX', 4, 2, 128, 2, '2.5 GbE', 95, 139, 2],
  ['x299', 'Asus PRIME X299-A II', 'X299', 'LGA2066', 'DDR4', 3, 8, 'ATX', 3, 4, 256, 3, '1 GbE', 170, 0, 2],
  ['x399', 'ASRock X399 Taichi', 'X399', 'sTR4', 'DDR4', 4, 8, 'ATX', 3, 4, 128, 3, '2x 1 GbE', 210, 0, 2],
  ['z790', 'Asus ProArt Z790-CREATOR WIFI', 'Z790', 'LGA1700', 'DDR5', 3, 4, 'ATX', 5, 2, 192, 4, '10 GbE', 290, 420, 3],
  ['z790p', 'MSI PRO Z790-A MAX WIFI', 'Z790', 'LGA1700', 'DDR5', 2, 4, 'ATX', 5, 2, 192, 4, '2.5 GbE', 155, 219, 3],
  ['b650', 'MSI MAG B650 TOMAHAWK WIFI', 'B650', 'AM5', 'DDR5', 2, 4, 'ATX', 4, 2, 256, 3, '2.5 GbE', 125, 189, 3],
  ['x11spa', 'Supermicro X11SPA-TF', 'C621', 'LGA3647', 'DDR4 RDIMM', 4, 12, 'E-ATX', 3, 6, 3072, 4, '10 GbE', 330, 0, 3],
  ['romed8', 'ASRock Rack ROMED8-2T', 'SP3 SoC', 'SP3', 'DDR4 RDIMM', 7, 8, 'ATX', 4, 8, 2048, 2, '2x 10 GbE', 430, 640, 3],
  ['x670e', 'Asus ProArt X670E-CREATOR WIFI', 'X670E', 'AM5', 'DDR5', 3, 4, 'ATX', 5, 2, 192, 4, '10 GbE', 310, 419, 4],
  ['x870e', 'Asus ProArt X870E-CREATOR WIFI', 'X870E', 'AM5', 'DDR5', 3, 4, 'ATX', 5, 2, 256, 4, '10 GbE', 370, 479, 4],
  ['z890', 'Asus ProArt Z890-CREATOR WIFI', 'Z890', 'LGA1851', 'DDR5', 3, 4, 'ATX', 5, 2, 256, 5, '10 GbE', 360, 469, 4],
  ['trx40', 'Gigabyte TRX40 AORUS MASTER', 'TRX40', 'sTRX4', 'DDR4', 4, 8, 'E-ATX', 4, 4, 256, 3, '5 GbE', 420, 0, 4],
  ['wrx80', 'Asus Pro WS WRX80E-SAGE SE WIFI', 'WRX80', 'sWRX8', 'DDR4 RDIMM', 7, 8, 'E-ATX', 4, 8, 2048, 3, '2x 10 GbE', 720, 990, 4],
  ['h12dsg', 'Supermicro H12DSG-O-CPU', 'SP3 SoC', 'SP3', 'DDR4 RDIMM', 8, 16, 'E-ATX', 4, 8, 4096, 1, '2x 10 GbE', 980, 0, 4],
  ['trx50', 'Gigabyte TRX50 AERO D', 'TRX50', 'sTR5', 'DDR5 RDIMM', 4, 4, 'E-ATX', 5, 4, 1024, 4, '10 GbE', 540, 699, 5],
  ['sp5-8g', 'Supermicro H13DSG-O-CPU', 'SP5 SoC', 'SP5', 'DDR5 RDIMM', 8, 12, 'E-ATX', 5, 12, 6144, 2, '2x 10 GbE', 1300, 2100, 5],
  ['xe-8g', 'Supermicro X13DEG-OA', 'C741', 'LGA4677', 'DDR5 RDIMM', 8, 16, 'E-ATX', 5, 8, 4096, 2, '2x 10 GbE', 1200, 1900, 5],
]);
add('ram', ['id', 'name', 'mem', 'gb', 'mts', 'cl', 'volt', 'col', 'used', 'neu', 'tier'], [
  ['d4-4', 'Kingston ValueRAM 4 GB DDR4-2133', 'DDR4', 4, 2133, 15, 1.2, '', 6, 0, 0],
  ['d4-8h', 'HyperX Fury 8 GB DDR4-2400', 'DDR4', 8, 2400, 15, 1.2, '#1b1d21', 12, 0, 0],
  ['d4-8', 'Crucial 8 GB DDR4-2666', 'DDR4', 8, 2666, 19, 1.2, '', 14, 0, 0],
  ['d4-16s', 'Corsair Vengeance LPX 16 GB DDR4-2400', 'DDR4', 16, 2400, 16, 1.2, '#8f2c22', 22, 0, 0],
  ['d4-8b', 'Crucial Ballistix 8 GB DDR4-3200', 'DDR4', 8, 3200, 16, 1.35, '#d9d7d0', 18, 0, 1],
  ['d4-16v', 'Teamgroup T-Force Vulcan Z 16 GB DDR4-3200', 'DDR4', 16, 3200, 16, 1.35, '#4a4e55', 25, 36, 1],
  ['d4-16', 'Corsair Vengeance LPX 16 GB DDR4-3200', 'DDR4', 16, 3200, 16, 1.35, '#1b1d21', 28, 42, 1],
  ['d4-16f', 'G.Skill Trident Z Neo 16 GB DDR4-3600', 'DDR4', 16, 3600, 16, 1.35, '#b9bcc0', 36, 52, 2],
  ['d4-32', 'G.Skill Ripjaws V 32 GB DDR4-3200', 'DDR4', 32, 3200, 16, 1.35, '#8f2c22', 54, 78, 2],
  ['d4-32c', 'Corsair Vengeance LPX 32 GB DDR4-3600', 'DDR4', 32, 3600, 18, 1.35, '#1b1d21', 62, 88, 3],
  ['d5-16', 'Kingston Fury Beast 16 GB DDR5-5600', 'DDR5', 16, 5600, 36, 1.25, '#1b1d21', 44, 65, 3],
  ['d5-32', 'G.Skill Flare X5 32 GB DDR5-6000', 'DDR5', 32, 6000, 30, 1.35, '#26282c', 88, 125, 3],
  ['d5-32c', 'Corsair Vengeance RGB 32 GB DDR5-6400', 'DDR5', 32, 6400, 32, 1.4, '#dcdad4', 98, 139, 4],
  ['d5-48', 'G.Skill Trident Z5 RGB 48 GB DDR5-6400', 'DDR5', 48, 6400, 32, 1.35, '#9ea2a7', 140, 195, 4],
  ['r4-32', 'Samsung 32 GB DDR4-2666 ECC RDIMM', 'DDR4 RDIMM', 32, 2666, 19, 1.2, '', 45, 0, 3],
  ['r4-64', 'SK hynix 64 GB DDR4-3200 ECC RDIMM', 'DDR4 RDIMM', 64, 3200, 22, 1.2, '', 98, 170, 3],
  ['r4-128', 'Samsung 128 GB DDR4-3200 ECC LRDIMM', 'DDR4 RDIMM', 128, 3200, 22, 1.2, '', 320, 480, 4],
  ['r5-32', 'Micron 32 GB DDR5-4800 ECC RDIMM', 'DDR5 RDIMM', 32, 4800, 40, 1.1, '', 125, 180, 5],
  ['r5-64', 'Samsung 64 GB DDR5-4800 ECC RDIMM', 'DDR5 RDIMM', 64, 4800, 40, 1.1, '', 250, 340, 5],
  ['r5-96', 'Kingston Server Premier 96 GB DDR5-5600 ECC RDIMM', 'DDR5 RDIMM', 96, 5600, 46, 1.1, '', 430, 610, 6],
  ['r5-128', 'Micron 128 GB DDR5-5600 ECC RDIMM', 'DDR5 RDIMM', 128, 5600, 46, 1.1, '', 640, 900, 6],
]);
add('psu', ['id', 'name', 'w', 'eff', 'rate', 'mod', 'plugs', 'used', 'neu', 'tier'], [
  ['psu350', 'Seasonic SS-350ET', 350, .84, '80 Plus Bronze', 'Fixed', '1x 6+2-pin', 13, 0, 0],
  ['psu450', 'Corsair CX450', 450, .85, '80 Plus Bronze', 'Fixed', '2x 6+2-pin', 24, 48, 0],
  ['psu500', 'EVGA 500 W1', 500, .8, '80 Plus', 'Fixed', '2x 6+2-pin', 22, 45, 0],
  ['psu550', 'Corsair CX550M', 550, .85, '80 Plus Bronze', 'Semi-modular', '2x 6+2-pin', 34, 62, 0],
  ['psu600', 'EVGA 600 BQ', 600, .85, '80 Plus Bronze', 'Semi-modular', '4x 6+2-pin', 38, 0, 0],
  ['psu650', 'EVGA SuperNOVA 650 G3', 650, .9, '80 Plus Gold', 'Modular', '4x 6+2-pin', 48, 0, 1],
  ['psu650p', 'be quiet! Pure Power 12 M 650W', 650, .9, '80 Plus Gold', 'Modular', '1x 12V-2x6, 2x 8-pin', 56, 95, 1],
  ['psu750', 'MSI MAG A750GL PCIE5', 750, .9, '80 Plus Gold', 'Modular', '1x 12V-2x6, 4x 8-pin', 66, 109, 2],
  ['psu850c', 'Cooler Master MWE Gold 850 V2', 850, .9, '80 Plus Gold', 'Modular', '4x 8-pin', 72, 109, 2],
  ['psu850', 'Corsair RM850x', 850, .9, '80 Plus Gold', 'Modular', '1x 12V-2x6, 3x 8-pin', 86, 139, 2],
  ['psu1000', 'SeaSonic FOCUS GX-1000', 1000, .9, '80 Plus Gold', 'Modular', '1x 12V-2x6, 3x 8-pin', 112, 179, 3],
  ['psu1000t', 'be quiet! Dark Power 13 1000W', 1000, .94, '80 Plus Titanium', 'Modular', '1x 12V-2x6, 4x 8-pin', 170, 269, 3],
  ['psu1200', 'Corsair HX1200', 1200, .92, '80 Plus Platinum', 'Modular', '8x 8-pin', 145, 239, 3],
  ['psu1500', 'Corsair HX1500i', 1500, .92, '80 Plus Platinum', 'Modular', '1x 12V-2x6, 9x 8-pin', 225, 349, 4],
  ['psu1600', 'Corsair AX1600i', 1600, .94, '80 Plus Titanium', 'Modular', '10x 8-pin', 290, 0, 4],
  ['psu1600s', 'SeaSonic PRIME TX-1600', 1600, .94, '80 Plus Titanium', 'Modular', '2x 12V-2x6, 7x 8-pin', 340, 549, 4],
  ['psu2400', 'HP DPS-2400AB with breakout board', 2400, .94, '80 Plus Platinum', 'Breakout board', '12x 6-pin', 190, 0, 4],
  ['psu3200', 'Supermicro PWS-1K62A, set of two', 3200, .95, '80 Plus Titanium', 'Hot swap', 'Backplane', 520, 840, 5],
  ['psu6400', 'Supermicro PWS-1K62A, set of four', 6400, .96, '80 Plus Titanium', 'Hot swap', 'Backplane', 1000, 1750, 5],
]);
// SATA ports and server drive (U.2) links on each board, from the makers' own spec pages. nv = how many NVMe drives fit, sata = how many SATA drives
{ const SATA = { h110m: 4, b250: 6, a320m: 4, b350: 4, b450: 6, x99: 8, h310m: 4, b365m: 6, z390: 6, b460m: 4, z490: 6, b550m: 4, b550: 6, x570: 6, b660m: 4, b760m: 4, x299: 8, x399: 8, z790: 8, z790p: 6, b650: 6, x11spa: 8, romed8: 10, x670e: 4, x870e: 4, z890: 4, trx40: 8, wrx80: 8, h12dsg: 2, trx50: 8, 'sp5-8g': 2, 'xe-8g': 8 }, U2 = { romed8: 2, h12dsg: 4, 'sp5-8g': 4 }; P.h12dsg.m2 = 0; P['sp5-8g'].m2 = 1; P.b460m.mtm = 2933; P['sp5-8g'].mtm = 6000; // mtm = the board's own memory speed limit, when it's lower than the CPU's
  for (const id in SATA) Object.assign(P[id], { sata: SATA[id], u2: U2[id] || 0, nv: Math.max(1, P[id].m2 + (U2[id] || 0)) }); // even a board with no M.2 slot takes one NVMe drive on a cheap adapter card
}
add('storage', ['id', 'name', 'gb', 'bus', 'rd', 'wr', 'nand', 'tbw', 'col', 'used', 'neu', 'tier'], [
  ['hdd500', 'WD Blue 500 GB hard drive', 500, 'SATA III, 7200 rpm', 150, 145, 'Spinning platter', 0, '#1f5fa8', 7, 0, 0],
  ['ssd240', 'Kingston A400 240 GB', 240, 'SATA III', 500, 350, 'TLC', 80, '#b9bcc0', 13, 24, 0],
  ['ssd250', 'Samsung 860 EVO 250 GB', 250, 'SATA III', 550, 520, 'TLC', 150, '#1b1d21', 18, 0, 0],
  ['ssd480', 'Crucial BX500 480 GB', 480, 'SATA III', 540, 500, 'TLC', 120, '#1f5fa8', 22, 36, 0],
  ['ssd500', 'Crucial MX500 500 GB', 500, 'SATA III', 560, 510, 'TLC', 180, '#8d9297', 30, 0, 0],
  ['ssd1', 'Samsung 870 EVO 1 TB', 1000, 'SATA III', 560, 530, 'TLC', 600, '#1b1d21', 52, 92, 1],
  ['hdd4', 'Seagate Barracuda 4 TB hard drive', 4000, 'SATA III, 5400 rpm', 190, 185, 'Spinning platter', 0, '#2e7d4f', 38, 82, 1],
  ['nvme1', 'Samsung 970 EVO Plus 1 TB', 1000, 'PCIe 3.0 x4', 3500, 3300, 'TLC', 600, '#c23425', 46, 0, 1],
  ['nvme1b', 'WD Blue SN580 1 TB', 1000, 'PCIe 4.0 x4', 4150, 4150, 'TLC', 600, '#1f5fa8', 44, 65, 1],
  ['nvme1w', 'WD Black SN770 1 TB', 1000, 'PCIe 4.0 x4', 5150, 4900, 'TLC', 600, '#17181b', 52, 78, 2],
  ['nvme2k', 'Kingston NV2 2 TB', 2000, 'PCIe 4.0 x4', 3500, 2800, 'QLC or TLC', 640, '#1d4a8a', 78, 112, 2],
  ['hdd8', 'Seagate IronWolf 8 TB hard drive', 8000, 'SATA III, 7200 rpm', 210, 210, 'Spinning platter', 0, '#c23425', 95, 169, 2],
  ['nvme2', 'Samsung 990 PRO 2 TB', 2000, 'PCIe 4.0 x4', 7450, 6900, 'TLC', 1200, '#17181b', 98, 150, 2],
  ['optane', 'Intel Optane 905P 960 GB', 960, 'PCIe 3.0 x4, U.2', 2600, 2200, '3D XPoint', 17520, '#2b5fc0', 260, 0, 3],
  ['nvme4', 'WD Black SN850X 4 TB', 4000, 'PCIe 4.0 x4', 7300, 6600, 'TLC', 2400, '#17181b', 185, 268, 3],
  ['hdd18', 'Seagate Exos X18 18 TB hard drive', 18000, 'SATA III, 7200 rpm', 270, 270, 'Spinning platter', 0, '#5b6067', 180, 290, 3],
  ['u2-8', 'Micron 7450 PRO 7.68 TB', 7680, 'PCIe 4.0 x4, U.2', 6800, 5600, 'Enterprise TLC', 14000, '#1f5fa8', 460, 790, 4],
  ['nvme4g5', 'Crucial T705 4 TB', 4000, 'PCIe 5.0 x4', 14100, 12600, 'TLC', 2400, '#33363b', 330, 440, 4],
  ['nvme4s', 'Samsung 9100 PRO 4 TB', 4000, 'PCIe 5.0 x4', 14800, 13400, 'TLC', 2400, '#17181b', 340, 450, 5],
  ['u2-15', 'Samsung PM9A3 15.36 TB', 15360, 'PCIe 4.0 x4, U.2', 6900, 4100, 'Enterprise TLC', 28032, '#8d9297', 880, 1400, 4],
  ['u2-30', 'Solidigm D5-P5316 30.72 TB', 30720, 'PCIe 4.0 x4, U.2', 7000, 3600, 'Enterprise QLC', 0, '#6b3fa0', 1700, 2600, 5],
  ['u2-60', 'Solidigm D5-P5336 61.44 TB', 61440, 'PCIe 4.0 x4, U.2', 7000, 3000, 'Enterprise QLC', 65200, '#6b3fa0', 3700, 5200, 6],
]);
// what kind of drive it is, and what it draws
for (const p of Object.values(P)) if (p.kind === 'storage') Object.assign(p, { nvme: p.bus.startsWith('PCIe'), u2d: p.bus.includes('U.2'), hdd: p.rd < 300, dw: p.rd < 300 ? 7 : p.bus.includes('U.2') ? 13 : p.bus.startsWith('PCIe') ? 6 : 3 });
// h = height in mm, cls: desktop sockets or server sockets, st = model shape, col = fan color, fc = fin color
add('cooler', ['id', 'name', 'w', 'h', 'cls', 'rpm', 'dba', 'pipes', 'st', 'col', 'fc', 'used', 'neu', 'tier'], [
  ['stock', 'AMD Wraith Stealth', 70, 54, 'desktop', 2700, 28, 0, 'stock', '#1b1d21', '', 7, 15, 0],
  ['lowpro', 'Thermalright AXP90-X47', 95, 47, 'desktop', 2700, 22.4, 4, 'low', '#1b1d21', '', 14, 24, 0],
  ['assx', 'Thermalright Assassin X 120 Refined SE', 170, 148, 'desktop', 1550, 25.6, 4, 'single', '#1b1d21', '', 11, 18, 0],
  ['hyper212', 'Cooler Master Hyper 212 Black Edition', 150, 159, 'desktop', 2000, 26, 4, 'single', '#1b1d21', '#33363b', 20, 0, 0],
  ['ak400', 'Deepcool AK400', 190, 155, 'desktop', 1850, 29, 4, 'single', '#1b1d21', '', 22, 35, 1],
  ['nhu12s', 'Noctua NH-U12S redux', 180, 158, 'desktop', 1700, 25.1, 4, 'single', '#6d7278', '', 32, 55, 1],
  ['pa120', 'Thermalright Peerless Assassin 120 SE', 245, 155, 'desktop', 1550, 25.6, 6, 'dual', '#1b1d21', '', 24, 35, 1],
  ['ps120', 'Thermalright Phantom Spirit 120 SE', 260, 154, 'desktop', 1500, 25.6, 7, 'dual', '#1b1d21', '', 26, 36, 2],
  ['ak620', 'Deepcool AK620', 260, 160, 'desktop', 1850, 28, 6, 'dual', '#1b1d21', '#33363b', 38, 60, 2],
  ['aio240', 'NZXT Kraken 240', 250, 55, 'desktop', 1800, 30.6, 0, 'aio', '#1b1d21', '', 58, 109, 2],
  ['nhd15', 'Noctua NH-D15', 250, 165, 'desktop', 1500, 24.6, 6, 'dual', '#8a5638', '', 72, 119, 2],
  ['drp5', 'be quiet! Dark Rock Pro 5', 270, 168, 'desktop', 2000, 23.3, 7, 'dual', '#17181b', '#1f2124', 62, 99, 2],
  ['aio360', 'ARCTIC Liquid Freezer III 360', 300, 55, 'desktop', 1800, 28, 0, 'aio', '#1b1d21', '', 78, 119, 3],
  ['nhd15g2', 'Noctua NH-D15 G2', 290, 168, 'desktop', 1500, 24.8, 8, 'dual', '#8a5638', '', 125, 180, 3],
  ['aio360c', 'Corsair iCUE H150i ELITE CAPELLIX XT', 300, 55, 'desktop', 2100, 34.1, 0, 'aio', '#1b1d21', '', 95, 180, 3],
  ['srv2u', 'Dynatron A26 2U', 290, 64, 'server', 3800, 52, 6, 'server', '', '', 42, 75, 2],
  ['nhu14tr', 'Noctua NH-U14S TR4-SP3', 280, 165, 'server', 1500, 24.6, 6, 'single', '#8a5638', '', 58, 110, 2],
  ['aiotr4', 'Enermax LIQTECH TR4 II 360', 400, 55, 'server', 2300, 28, 0, 'aio', '#1b1d21', '', 90, 0, 4],
  ['srv4u', 'ARCTIC Freezer 4U-M', 400, 145, 'server', 2300, 34, 8, 'single', '#1b1d21', '', 48, 70, 4],
]);
// gpus = card positions, len = GPU clearance mm, ch = cooler clearance mm, air lower = cooler,
// ht = height in cm, col = paint, fr = front: mesh, solid, wood or glass
add('case', ['id', 'name', 'forms', 'gpus', 'len', 'ch', 'air', 'shape', 'fans', 'ht', 'col', 'fr', 'used', 'neu', 'tier'], [
  ['office', 'Fractal Design Core 1100', ['mATX'], 1, 350, 148, 1.12, 'tower', '1x 120 mm', 36, '#2a2c30', 'solid', 16, 0, 0],
  ['versa', 'Thermaltake Versa H15', ['mATX'], 1, 315, 155, 1.08, 'tower', '1x 120 mm', 41, '#1f2125', 'mesh', 18, 48, 0],
  ['budget', 'Cooler Master MasterBox Q300L', ['mATX'], 1, 360, 159, 1.05, 'tower', '1x 120 mm', 38, '#26282c', 'mesh', 22, 46, 0],
  ['h510', 'NZXT H510', ['mATX', 'ATX'], 2, 381, 165, 1.08, 'tower', '2x 120 mm', 46, '#e4e3df', 'solid', 38, 0, 0],
  ['mid', 'Corsair 4000D Airflow', ['mATX', 'ATX'], 2, 360, 170, 1, 'tower', '2x 120 mm', 46.6, '#33363c', 'mesh', 48, 94, 0],
  ['meshc', 'Fractal Design Meshify C', ['mATX', 'ATX'], 2, 315, 172, .99, 'tower', '2x 120 mm', 44, '#26282c', 'mesh', 45, 0, 0],
  ['p400a', 'Phanteks Eclipse P400A', ['mATX', 'ATX'], 2, 420, 160, .98, 'tower', '3x 120 mm', 46.5, '#e4e3df', 'mesh', 46, 0, 1],
  ['lan216', 'Lian Li LANCOOL 216', ['mATX', 'ATX', 'E-ATX'], 3, 392, 180, .95, 'tower', '2x 160 mm, 1x 140 mm', 49, '#26282c', 'mesh', 62, 103, 1],
  ['north', 'Fractal Design North', ['mATX', 'ATX'], 2, 355, 170, .98, 'tower', '2x 140 mm', 46.9, '#26282c', 'wood', 85, 139, 2],
  ['o11', 'Lian Li O11 Dynamic EVO', ['mATX', 'ATX', 'E-ATX'], 3, 422, 167, 1.01, 'tower', 'None included', 46, '#e4e3df', 'glass', 98, 159, 2],
  ['air', 'Fractal Design Torrent', ['mATX', 'ATX', 'E-ATX'], 3, 461, 188, .92, 'tower', '2x 180 mm, 3x 140 mm', 54.4, '#33363c', 'mesh', 125, 204, 2],
  ['full', 'Corsair 7000D AIRFLOW', ['mATX', 'ATX', 'E-ATX'], 3, 450, 190, .93, 'tower', '3x 140 mm', 60, '#26282c', 'mesh', 165, 289, 3],
  ['def7xl', 'Fractal Design Define 7 XL', ['mATX', 'ATX', 'E-ATX'], 4, 491, 185, 1.02, 'tower', '3x 140 mm', 60.4, '#26282c', 'solid', 140, 225, 3],
  ['flp02', 'SilverStone FLP02', ['mATX', 'ATX', 'E-ATX'], 3, 386, 182, 1.02, 'tower', '3x 120 mm', 49, '#d8cfb6', 'retro', 150, 219, 3],
  ['db901', 'be quiet! Dark Base Pro 901', ['mATX', 'ATX', 'E-ATX'], 4, 495, 190, .94, 'tower', '3x 140 mm', 60, '#1d1f22', 'mesh', 190, 299, 4],
  ['1000d', 'Corsair Obsidian 1000D', ['mATX', 'ATX', 'E-ATX'], 4, 400, 180, .92, 'tower', 'None included', 69.3, '#26282c', 'glass', 260, 0, 4],
  ['frame', 'Veddha 8-GPU open-air frame', ['mATX', 'ATX', 'E-ATX'], 7, 400, 200, .85, 'frame', 'Open air', 70, '#b4b8bc', '', 62, 110, 2],
  ['4u', 'Supermicro CSE-418 4U GPU chassis', ['ATX', 'E-ATX'], 8, 340, 150, .88, 'server', '8x 92 mm, 11,500 rpm', 70, '#9ea2a7', '', 540, 900, 3],
]);
// case fans. cfm = airflow, mm = static pressure in mmH2O, th = thickness in mm, led = ring light color, col = blades, fc = frame
add('fan', ['id', 'name', 'size', 'rpm', 'cfm', 'mm', 'dba', 'th', 'led', 'col', 'fc', 'used', 'neu', 'tier'], [
  ['f-p12', 'ARCTIC P12 PWM PST', 120, 1800, 56.3, 2.2, 22.5, 25, '', '#1b1d21', '#1b1d21', 5, 8, 0],
  ['f-tlc12', 'Thermalright TL-C12C', 120, 1550, 66.17, 1.53, 25.6, 25, '', '#24262b', '#1b1d21', 4, 7, 0],
  ['f-sickle', 'Cooler Master SickleFlow 120', 120, 1800, 62, 2.5, 27, 25, '', '#2b2e34', '#1b1d21', 6, 12, 0],
  ['f-p14', 'ARCTIC P14 PWM PST', 140, 1700, 72.8, 2.4, 23, 27, '', '#1b1d21', '#1b1d21', 7, 11, 0],
  ['f-redux', 'Noctua NF-P12 redux-1700 PWM', 120, 1700, 70.75, 2.83, 25.1, 25, '', '#6d7278', '#8b9096', 9, 15, 0],
  ['f-delta', 'Delta AFB1212SHE', 120, 3700, 151.85, 14.5, 53, 38, '', '#17181b', '#17181b', 12, 33, 0],
  ['f-ll120', 'Corsair LL120 RGB', 120, 1500, 43.25, 1.61, 24.8, 25, '#ff5fa8', '#cfd3d6', '#1b1d21', 18, 35, 1],
  ['f-nff12', 'Noctua NF-F12 PWM', 120, 1500, 54.97, 2.61, 22.4, 25, '', '#8a5638', '#d9c3a3', 14, 24, 1],
  ['f-a12', 'Noctua NF-A12x25 PWM', 120, 2000, 60.1, 2.34, 22.6, 25, '', '#8a5638', '#d9c3a3', 22, 33, 1],
  ['f-a14', 'Noctua NF-A14 PWM', 140, 1500, 82.5, 2.08, 24.6, 25, '', '#8a5638', '#d9c3a3', 16, 25, 1],
  ['f-sw4', 'be quiet! Silent Wings 4 120 PWM high-speed', 120, 2500, 76.7, 3.96, 31.2, 25, '', '#1f2124', '#17181b', 16, 24, 1],
  ['f-ml120', 'Corsair ML120 PRO', 120, 2400, 75, 4.2, 37, 25, '', '#8d9297', '#1b1d21', 16, 30, 1],
  ['f-swp4', 'be quiet! Silent Wings Pro 4 120 PWM', 120, 3000, 83.9, 5.31, 36.9, 25, '', '#1f2124', '#17181b', 22, 33, 2],
  ['f-sl120', 'Lian Li UNI FAN SL120 V2', 120, 2000, 64.5, 2.59, 29.2, 28, '#69dff0', '#e4e3df', '#c9cdd0', 18, 28, 2],
  ['f-sl140', 'Lian Li UNI FAN SL140 V2', 140, 1600, 77.6, 2.09, 29, 28, '#9b7bff', '#e4e3df', '#c9cdd0', 20, 31, 2],
  ['f-t30', 'Phanteks T30-120', 120, 3000, 101, 7.11, 39.7, 30, '', '#4a4e55', '#33363b', 20, 30, 2],
  ['f-ippc12', 'Noctua NF-F12 industrialPPC-3000 PWM', 120, 3000, 109.9, 7.63, 43.5, 25, '', '#1b1d21', '#17181b', 18, 29, 2],
  ['f-ippc14', 'Noctua NF-A14 industrialPPC-3000 PWM', 140, 3000, 158.5, 10.52, 41.3, 25, '', '#1b1d21', '#17181b', 20, 31, 2],
]);
// open fan mounts in each case and the biggest fan they take. inc = fans it ships with, cfm0 = what those move
for (const [id, fx, fz] of [['office', 2, 120], ['versa', 4, 140], ['budget', 4, 140], ['h510', 2, 140], ['mid', 4, 140], ['meshc', 4, 140], ['p400a', 3, 140], ['lan216', 3, 140], ['north', 4, 140], ['o11', 7, 140], ['air', 2, 140], ['full', 4, 140], ['def7xl', 4, 140], ['flp02', 3, 120], ['db901', 4, 140], ['1000d', 7, 140], ['frame', 6, 120], ['4u', 0, 0]]) {
  const c = P[id], l = [...c.fans.matchAll(/(\d)x (\d+) mm/g)].flatMap(m => Array(+m[1]).fill(+m[2])); Object.assign(c, { fx, fz, inc: c.shape === 'tower' ? l : [], cfm0: c.shape === 'tower' ? l.reduce((a, s) => a + 45 * (s / 120) ** 2, 0) : c.shape === 'server' ? 800 : 90 });
}
// the plain fans a case ships with. Hidden from the shops: you only get one by taking it out
for (const [k, led] of [['', ''], ['l', '#69dff0']]) for (const s of new Set(Object.values(P).filter(p => p.kind === 'case').flatMap(p => p.inc))) Object.defineProperty(P, 'stk' + s + k, { enumerable: false, value: { ...P['f-p12'], id: 'stk' + s + k, name: `Stock ${s} mm fan`, size: s, rpm: s > 160 ? 800 : 1200, cfm: Math.round(45 * (s / 120) ** 2 * 10) / 10, mm: 1.2, dba: 24, led, col: '#1d1f23', fc: '#2b2d32', used: 1, neu: 0, stk: 1 } });
// Whole systems that slide straight into a rack. u = quarter-racks used. vram and bw are totals.
add('sys', ['id', 'name', 'brand', 'chip', 'arch', 'n', 'vram', 'mtype', 'bw', 'link', 'tf', 'tdp', 'spd', 'gen', 'gb', 'u', 'liquid', 'year', 'neu', 'tier'], [
  ['dgx1v', 'NVIDIA DGX-1 V100, refurbished', 'NVIDIA', 'GV100', 'Volta', 8, 256, 'HBM2', 7200, '300 GB/s NVLink 2', 125, 3500, 54, 2, 7600, 1, 0, 2017, 16500, 4],
  ['dgxa100', 'NVIDIA DGX A100', 'NVIDIA', 'GA100', 'Ampere', 8, 640, 'HBM2e', 16300, '600 GB/s NVLink 3', 156, 6500, 185, 3, 30000, 2, 0, 2020, 128000, 5],
  ['mi300x8', 'Supermicro AS-8125GS, 8x MI300X', 'AMD', 'MI300X', 'CDNA 3', 8, 1536, 'HBM3', 42400, '896 GB/s Infinity Fabric', 1307, 9800, 400, 4, 30000, 2, 0, 2023, 215000, 6],
  ['dgxh100', 'NVIDIA DGX H100', 'NVIDIA', 'GH100', 'Hopper', 8, 640, 'HBM3', 26800, '900 GB/s NVLink 4', 535, 10200, 380, 4, 30000, 2, 0, 2022, 295000, 6],
  ['hgxh200', 'Supermicro SYS-821GE, 8x H200', 'NVIDIA', 'GH100', 'Hopper', 8, 1128, 'HBM3e', 38400, '900 GB/s NVLink 4', 535, 10200, 440, 4, 30000, 2, 0, 2024, 340000, 6],
  ['dgxb200', 'NVIDIA DGX B200', 'NVIDIA', 'GB100', 'Blackwell', 8, 1440, 'HBM3e', 64000, '1,800 GB/s NVLink 5', 0, 14300, 850, 4, 60000, 2, 0, 2025, 480000, 7],
  ['nvl72', 'NVIDIA GB200 NVL72', 'NVIDIA', 'GB200', 'Blackwell', 72, 13400, 'HBM3e', 576000, '1,800 GB/s NVLink 5', 0, 125000, 8200, 4, 600000, 4, 1, 2025, 3400000, 7],
  ['gb300', 'NVIDIA GB300 NVL72', 'NVIDIA', 'GB300', 'Blackwell Ultra', 72, 20700, 'HBM3e', 576000, '1,800 GB/s NVLink 5', 0, 135000, 10600, 4, 900000, 4, 1, 2025, 4300000, 7],
]);
// Thermal paste: real tubes in real sizes. wmk is what the maker prints on the box (0 = they don't publish one),
// r is how well it does here: 0 is the free packet, 1 is the best ordinary paste. lm = liquid metal
add('paste', ['id', 'name', 'line', 'g', 'wmk', 'r', 'neu', 'used', 'tier', 'col', 'ink', 'lm', 'blurb'], [
  ['packet', 'Free cooler packet', 'packet', 0, 0, 0, 0, 0, 0, '#dfe3e6', '#4a5157', 0, 'Came in the cooler box. Gray, unlabeled, and never quite runs out.'],
  ['as5-3', 'Arctic Silver 5, 3.5 g', 'Arctic Silver 5', 3.5, 0, .28, 13, 7, 0, '#d9dde0', '#23262b', 0, 'The one everybody’s older cousin swears by. Actual silver in it.'], ['as5-12', 'Arctic Silver 5, 12 g', 'Arctic Silver 5', 12, 0, .28, 35, 18, 1, '#d9dde0', '#23262b', 0, 'Enough silver paste to last until the next console war.'],
  ['mx4-4', 'Arctic MX-4, 4 g', 'Arctic MX-4', 4, 8.5, .45, 8, 4, 0, '#f2f4f5', '#17181b', 0, 'The safe answer. Cheap, easy to spread, hard to get wrong.'], ['mx4-20', 'Arctic MX-4, 20 g', 'Arctic MX-4', 20, 8.5, .45, 14, 8, 0, '#f2f4f5', '#17181b', 0, 'The good deal per gram. Built for people who build a lot.'], ['mx4-45', 'Arctic MX-4, 45 g', 'Arctic MX-4', 45, 8.5, .45, 24, 13, 2, '#f2f4f5', '#17181b', 0, 'A frankly silly amount of paste. Server CPUs will get through it.'],
  ['mx6-4', 'Arctic MX-6, 4 g', 'Arctic MX-6', 4, 0, .72, 9, 5, 0, '#23272c', '#f2f4f5', 0, 'Thicker than MX-4 and noticeably cooler. Great for the money.'], ['mx6-8', 'Arctic MX-6, 8 g', 'Arctic MX-6', 8, 0, .72, 11, 6, 0, '#23272c', '#f2f4f5', 0, 'Twice the tube for two dollars more.'],
  ['mx7-4', 'Arctic MX-7, 4 g', 'Arctic MX-7', 4, 0, .77, 10, 5, 2, '#2d5f8a', '#ffffff', 0, 'The newest one in the family. Sticks where you put it.'], ['mx7-8', 'Arctic MX-7, 8 g', 'Arctic MX-7', 8, 0, .77, 13, 7, 2, '#2d5f8a', '#ffffff', 0, 'The bigger tube of the newest one.'],
  ['nth1-3', 'Noctua NT-H1, 3.5 g', 'Noctua NT-H1', 3.5, 0, .52, 9, 5, 0, '#e4d3b5', '#5a3a26', 0, 'About 20 small CPUs to a tube. Comes from the brown fan people.'], ['nth1-10', 'Noctua NT-H1, 10 g', 'Noctua NT-H1', 10, 0, .52, 16, 9, 1, '#e4d3b5', '#5a3a26', 0, 'About 60 small CPUs. Or 9 enormous ones.'],
  ['nth2-3', 'Noctua NT-H2, 3.5 g', 'Noctua NT-H2', 3.5, 0, .7, 13, 7, 0, '#6b4430', '#f0dfc2', 0, 'The second generation, with three little cleaning wipes.'], ['nth2-10', 'Noctua NT-H2, 10 g', 'Noctua NT-H2', 10, 0, .7, 25, 14, 1, '#6b4430', '#f0dfc2', 0, 'The big tube, with ten wipes. It smells very clean.'],
  ['aero-1', 'Thermal Grizzly Aeronaut, 1 g', 'Aeronaut', 1, 8.5, .42, 7, 3, 0, '#b9c2c8', '#17181b', 0, 'The easy one from the bear people. Spreads like butter.'], ['hydro-4', 'Thermal Grizzly Hydronaut, 3.9 g', 'Hydronaut', 3.9, 11.8, .6, 11, 6, 0, '#2f7fa8', '#ffffff', 0, 'No silicone. Made with big water-cooled loops in mind.'], ['hydro-26', 'Thermal Grizzly Hydronaut, 26 g', 'Hydronaut', 26, 11.8, .6, 44, 24, 3, '#2f7fa8', '#ffffff', 0, 'The workshop size. One of these does a rack of EPYCs.'],
  ['kryo-1', 'Thermal Grizzly Kryonaut, 1 g', 'Kryonaut', 1, 12.5, .8, 10, 5, 0, '#1d2024', '#d9b45a', 0, 'A tiny tube of something very good. Four CPUs, if you’re careful.'], ['kryo-5', 'Thermal Grizzly Kryonaut, 5.55 g', 'Kryonaut', 5.55, 12.5, .8, 20, 11, 1, '#1d2024', '#d9b45a', 0, 'The overclocker’s favorite, in a sensible size.'], ['kryo-11', 'Thermal Grizzly Kryonaut, 11.1 g', 'Kryonaut', 11.1, 12.5, .8, 34, 18, 2, '#1d2024', '#d9b45a', 0, 'For people who reseat coolers to relax.'],
  ['kryex-2', 'Thermal Grizzly Kryonaut Extreme, 2 g', 'Kryonaut Extreme', 2, 14.2, .89, 25, 13, 3, '#c0567e', '#ffffff', 0, 'It’s pink. It’s also extremely good.'],
  ['duro-2', 'Thermal Grizzly Duronaut, 2 g', 'Duronaut', 2, 0, 1, 11, 6, 2, '#3a4046', '#ff9a4a', 0, 'As good as ordinary paste gets, and it doesn’t dry out.'], ['duro-6', 'Thermal Grizzly Duronaut, 6 g', 'Duronaut', 6, 0, 1, 20, 11, 2, '#3a4046', '#ff9a4a', 0, 'The best ordinary paste, in the size you actually want.'],
  ['cond-1', 'Thermal Grizzly Conductonaut, 1 g', 'Conductonaut', 1, 73, 1.55, 13, 7, 2, '#8e2f24', '#f4f1ea', 1, 'Liquid metal. Runs far cooler, conducts electricity, and eats aluminum.'], ['cond-5', 'Thermal Grizzly Conductonaut, 5 g', 'Conductonaut', 5, 73, 1.55, 50, 27, 4, '#8e2f24', '#f4f1ea', 1, 'Five grams of liquid metal. Please don’t sneeze.'],
]);
const KINDS = { case: 'Case', board: 'Motherboard', cpu: 'CPU', cooler: 'Cooler', ram: 'Memory', gpu: 'Graphics card', psu: 'Power supply', storage: 'Storage', fan: 'Case fan', paste: 'Thermal paste', sys: 'System' };

const NETS = [
  { name: 'Gigabit Ethernet', eff: .35, cost: 0 },
  { name: '10 GbE switch', eff: .55, cost: 2400 },
  { name: '100 GbE fabric', eff: .74, cost: 90000 },
  { name: 'InfiniBand NDR 400G', eff: .88, cost: 3500000 },
  { name: 'InfiniBand XDR 800G', eff: .95, cost: 60000000 },
];

// kW = usable supply. cond = watts the room sheds per degree. Coolers: ac = kW of heat moved, draw = kW used.
// style picks the look, rows = [rows, racks per row]. New upgrades go at the end of a list so old saves keep theirs.
const PLACES = [
  { id: 'studio', style: 0, name: 'Studio apartment', cost: 0, rent: 24, kwh: .17, pads: 3, racks: 0, cond: 55, house: .12, kw: 1.44, w: 7.4, d: 6.4, h: 2.9, staff: 40,
    supply: '15 A, 120 V outlet circuit',
    power: [{ name: 'Second 15 A circuit and outlet', kw: 2.88, cost: 120 }, { name: '240 V 20 A circuit and outlet', kw: 4.8, cost: 1100 }],
    cool: [{ name: 'Box fan in the window', cond: 60, ac: 0, draw: .06, cost: 35 }, { name: 'Portable AC, 10,000 BTU', ac: 2.9, draw: 1, cost: 320 }, { name: 'Window AC, 12,000 BTU', ac: 3.5, draw: 1, cost: 450 }] },
  { id: 'flat', style: 0, name: 'Flat with a spare room', cost: 3200, rent: 52, kwh: .17, pads: 5, racks: 0, cond: 80, house: .16, kw: 2.88, w: 9.8, d: 7.2, h: 2.9, staff: 45,
    supply: 'Two 15 A, 120 V circuits',
    power: [{ name: 'Dedicated 20 A circuit', kw: 4.8, cost: 380 }, { name: '240 V 30 A circuit and outlet', kw: 8.6, cost: 1500 }],
    cool: [{ name: 'Box fan in the window', cond: 60, ac: 0, draw: .06, cost: 35 }, { name: 'Portable AC, 14,000 BTU', ac: 4.1, draw: 1.3, cost: 520 }, { name: 'Window AC, 18,000 BTU', ac: 5.3, draw: 1.6, cost: 840 }] },
  { id: 'garage', style: 1, name: 'Rented garage', cost: 16000, rent: 120, kwh: .16, pads: 6, racks: 1, cond: 120, house: .2, kw: 5.7, w: 9.5, d: 7.5, h: 3.2, staff: 90,
    supply: '240 V 30 A subpanel',
    power: [{ name: '60 A subpanel', kw: 11.5, cost: 2600 }, { name: '100 A service upgrade', kw: 18, cost: 8200 }],
    cool: [{ name: 'Exhaust fans', cond: 220, ac: 0, draw: .2, cost: 340 }, { name: 'Mini split, 12,000 BTU', ac: 3.5, draw: 1, cost: 1900 }, { name: 'Mini split, 36,000 BTU', ac: 10.5, draw: 3, cost: 5200 }, { name: 'Second 36,000 BTU split', ac: 10.5, draw: 3, cost: 5600 }] },
  { id: 'shop', ac0: 9, draw0: 2.6, style: 2, name: 'Corner computer shop', cost: 85000, rent: 420, kwh: .15, pads: 8, racks: 3, cond: 240, house: .9, kw: 19, w: 12.5, d: 9, h: 3.4, staff: 220,
    supply: '208 V three-phase, 60 A',
    power: [{ name: '125 A three-phase panel', kw: 40, cost: 21000 }, { name: '225 A three-phase panel', kw: 74, cost: 46000 }],
    cool: [{ name: '5-ton rooftop unit', ac: 17.5, draw: 5, cost: 11000 }, { name: 'In-row cooler, 30 kW', ac: 30, draw: 8.5, cost: 27000 }, { name: 'Second in-row cooler', ac: 30, draw: 8.5, cost: 29000 }] },
  { id: 'unit', ac0: 18, draw0: 5, style: 2, name: 'Commercial unit', cost: 260000, rent: 1300, kwh: .14, pads: 8, racks: 6, cond: 380, house: 1.2, kw: 40, w: 15, d: 10, h: 3.8, staff: 450,
    supply: '208 V three-phase, 125 A',
    power: [{ name: '400 A three-phase panel', kw: 115, cost: 95000 }, { name: '800 A three-phase service', kw: 230, cost: 260000 }],
    cool: [{ name: '10-ton rooftop unit', ac: 35, draw: 10, cost: 42000 }, { name: 'CRAC unit, 60 kW', ac: 60, draw: 17, cost: 96000 }, { name: 'Twin CRAC units, 120 kW', ac: 120, draw: 33, cost: 210000 }] },
  { id: 'warehouse', ac0: 160, draw0: 40, style: 3, name: 'Warehouse', cost: 3000000, rent: 8000, kwh: .1, pads: 8, racks: 20, cond: 1500, house: 8, kw: 420, w: 24, d: 15, h: 5, staff: 3000,
    supply: '480 V, 600 A service',
    power: [{ name: '1.2 MW pad transformer', kw: 1200, cost: 1400000 }, { name: '3.2 MW dual feeds', kw: 3200, cost: 4800000 }],
    cool: [{ name: 'CRAH row, 400 kW', ac: 400, draw: 90, cost: 800000 }, { name: 'Chiller plant, 1 MW', ac: 1000, draw: 190, cost: 2100000 }, { name: 'Direct liquid loop, 2.5 MW', ac: 2500, draw: 260, cost: 6500000, liquid: 1 }] },
  { id: 'hall', ac0: 900, draw0: 170, style: 4, name: 'Colocation hall', cost: 30000000, rent: 40000, kwh: .08, pads: 8, racks: 32, cond: 2800, house: 35, kw: 2400, w: 29, d: 18, h: 5.2, staff: 9000,
    supply: 'Two 2.4 MW utility feeds, one spare',
    power: [{ name: 'Second feed goes live', kw: 4800, cost: 14000000 }],
    cool: [{ name: 'Liquid loop, 2.5 MW', ac: 2500, draw: 240, cost: 9000000, liquid: 1 }, { name: 'Dry coolers, 3 MW', ac: 3000, draw: 280, cost: 14000000, liquid: 1 }] },
  { id: 'dc', ac0: 1200, draw0: 220, style: 4, name: 'Data center campus', cost: 130000000, rent: 120000, kwh: .065, pads: 8, racks: 48, cond: 4000, house: 60, kw: 3000, w: 34, d: 21, h: 5.5, staff: 18000,
    supply: '13.8 kV utility feed',
    power: [{ name: 'Private substation, 9 MW', kw: 9000, cost: 40000000 }, { name: 'On-site gas turbines, 15 MW', kw: 15000, cost: 85000000 }],
    cool: [{ name: 'Liquid loop, 3.5 MW', ac: 3500, draw: 350, cost: 18000000, liquid: 1 }, { name: 'Cooling towers, 7 MW', ac: 7000, draw: 600, cost: 36000000, liquid: 1 }] },
  { id: 'hyper', ac0: 3000, draw0: 420, style: 4, name: 'Hyperscale campus', cost: 450000000, rent: 380000, kwh: .05, pads: 8, racks: 80, cond: 9000, house: 180, kw: 10000, w: 44, d: 27, h: 6, staff: 45000,
    supply: '138 kV transmission line',
    power: [{ name: 'Second transmission line, 22 MW', kw: 22000, cost: 140000000 }],
    cool: [{ name: 'Liquid plant, 10 MW', ac: 10000, draw: 900, cost: 80000000, liquid: 1 }, { name: 'River-cooled exchangers, 12 MW', ac: 12000, draw: 700, cost: 130000000, liquid: 1 }] },
];

const TYPES = { web: 'Web text', books: 'Books', dialog: 'Dialogue', code: 'Code', images: 'Images', audio: 'Audio' };
// tok in billions of tokens, q quality, risk = chance of a legal letter per release
const DATASETS = [
  { id: 'crawl-s', name: 'Forum and wiki dump', type: 'web', tok: 4, q: .5, cost: 0 },
  { id: 'chatlogs', name: 'Open chat transcripts', type: 'dialog', tok: 2, q: .55, cost: 40 },
  { id: 'gut', name: 'Public-domain books', type: 'books', tok: 6, q: .75, cost: 60 },
  { id: 'web-s2', name: 'Tidy news archive', type: 'web', tok: 14, q: .6, cost: 160 },
  { id: 'code-s', name: 'Permissive code repos', type: 'code', tok: 15, q: .6, cost: 280 },
  { id: 'dlg-s', name: 'Support ticket archive', type: 'dialog', tok: 12, q: .64, cost: 420 },
  { id: 'crawl-m', name: 'Filtered web crawl', type: 'web', tok: 120, q: .62, cost: 1400 },
  { id: 'img-s', name: 'Captioned photos', type: 'images', tok: 40, q: .6, cost: 1600 },
  { id: 'aud-s', name: 'Read-aloud speech', type: 'audio', tok: 40, q: .62, cost: 2400 },
  { id: 'books-m', name: 'University press backlist', type: 'books', tok: 60, q: .82, cost: 5200 },
  { id: 'dlg-m', name: 'Paid human conversations', type: 'dialog', tok: 60, q: .82, cost: 9500 },
  { id: 'shadow', name: 'Suspiciously complete ebook torrent', type: 'books', tok: 400, q: .85, cost: 3500, risk: .4 },
  { id: 'code-m', name: 'Code with tests and reviews', type: 'code', tok: 400, q: .8, cost: 48000 },
  { id: 'web-m2', name: 'Expert-ranked web pages', type: 'web', tok: 900, q: .74, cost: 70000 },
  { id: 'img-m', name: 'Licensed stock library', type: 'images', tok: 900, q: .85, cost: 160000 },
  { id: 'aud-m', name: 'Studio voice archive', type: 'audio', tok: 700, q: .85, cost: 150000 },
  { id: 'dlg-m2', name: 'Tutor and student sessions', type: 'dialog', tok: 500, q: .88, cost: 260000 },
  { id: 'crawl-l', name: 'Whole-web crawl, deduplicated', type: 'web', tok: 9000, q: .7, cost: 650000 },
  { id: 'books-l', name: 'Licensed publisher catalog', type: 'books', tok: 3000, q: .93, cost: 3200000 },
  { id: 'code-l', name: 'Synthetic coding problems', type: 'code', tok: 12000, q: .9, cost: 5500000 },
  { id: 'dlg-l', name: 'Expert dialogue program', type: 'dialog', tok: 3500, q: .95, cost: 8000000 },
  { id: 'img-l', name: 'Global image and video archive', type: 'images', tok: 14000, q: .88, cost: 12000000 },
  { id: 'aud-l', name: 'Broadcast audio archive', type: 'audio', tok: 12000, q: .88, cost: 11000000 },
  { id: 'web-xl', name: 'Every public page, cleaned and scored', type: 'web', tok: 90000, q: .84, cost: 60000000 },
  { id: 'books-xl', name: 'Worldwide library scans', type: 'books', tok: 40000, q: .95, cost: 110000000 },
  { id: 'dlg-xl', name: 'Synthetic expert debates', type: 'dialog', tok: 45000, q: .96, cost: 140000000 },
  { id: 'code-xl', name: 'Verified program synthesis', type: 'code', tok: 120000, q: .95, cost: 130000000 },
];
// ideal mix is hidden from the player; training reports hint at it
const NICHES = {
  chat: { name: 'Chatbot', mult: 1, ideal: { web: .5, books: .25, dialog: .25 }, uses: ['web', 'books', 'dialog', 'code'] },
  code: { name: 'Coding model', mult: 1.25, ideal: { code: .65, web: .2, dialog: .15 }, uses: ['code', 'web', 'dialog', 'books'], tech: 'codegen' },
  image: { name: 'Image generator', mult: .9, ideal: { images: .85, web: .15 }, uses: ['images', 'web', 'books'], tech: 'diffusion' },
  voice: { name: 'Voice model', mult: .8, ideal: { audio: .75, dialog: .25 }, uses: ['audio', 'dialog', 'books'], tech: 'speech' },
};

const TECH = [
  { id: 'fp16', name: 'Mixed precision (FP16)', ins: 5, cost: 0, txt: 'Cuts training memory per parameter from 16 to 12 bytes. Volta, Turing and newer train twice as fast as in FP32.' },
  { id: 'lrfind', name: 'Learning-rate finder', ins: 6, cost: 80, txt: 'Shows the healthy learning-rate band during a run.' },
  { id: 'dedup', name: 'Deduplication', ins: 8, cost: 150, txt: 'Every new model gains 1.5 points from cleaner data.' },
  { id: 'ckpt', name: 'Gradient checkpointing', ins: 10, cost: 300, txt: 'Option to shrink activation memory by 70% for 15% less speed.' },
  { id: 'codegen', name: 'Code tokenizer', ins: 12, cost: 600, txt: 'Unlocks coding models.' },
  { id: 'int8', name: 'INT8 quantization', ins: 13, cost: 900, txt: 'Serve models at 1 byte per parameter with a tiny quality loss.' },
  { id: 'cosine', name: 'Cosine LR schedule', ins: 15, cost: 1400, txt: 'Decays the learning rate for you as the run goes on.' },
  { id: 'rope', name: 'Rotary embeddings', ins: 17, cost: 2600, txt: 'Every new model gains 2 points.' },
  { id: 'rocm', name: 'ROCm and oneAPI port', ins: 16, cost: 2200, txt: 'AMD and Intel GPUs go from 60% to 95% of their real speed.' },
  { id: 'opt8', name: '8-bit Adam', ins: 20, cost: 5500, txt: 'Shrinks optimizer state from 8 bytes per parameter to 2.' },
  { id: 'diffusion', name: 'Diffusion models', ins: 22, cost: 8000, txt: 'Unlocks image generators.' },
  { id: 'bf16', name: 'BF16 training', ins: 22, cost: 12000, txt: 'Same memory as FP16 but much harder to blow up. Needs RTX 30-class GPUs or newer.' },
  { id: 'batching', name: 'Continuous batching', ins: 24, cost: 16000, txt: 'Serving handles 40% more traffic on the same hardware.' },
  { id: 'flash', name: 'Flash attention', ins: 28, cost: 30000, txt: 'Training and serving run 25% faster.' },
  { id: 'rlhf', name: 'Human feedback tuning', ins: 32, cost: 60000, txt: 'Every new model gains 4 points from a preference-tuning pass.' },
  { id: 'speech', name: 'Speech codec', ins: 30, cost: 75000, txt: 'Unlocks voice models.' },
  { id: 'swiglu', name: 'Better activations and norms', ins: 36, cost: 160000, txt: 'Every new model gains 2 points.' },
  { id: 'int4', name: 'INT4 quantization', ins: 36, cost: 220000, txt: 'Serve at half a byte per parameter.' },
  { id: 'spec', name: 'Speculative decoding', ins: 42, cost: 600000, txt: 'Serving runs 45% faster.' },
  { id: 'moe', name: 'Mixture of experts', ins: 48, cost: 700000, txt: 'New architecture: less than half the compute per parameter, but every expert still has to fit in VRAM.' },
  { id: 'synth', name: 'Synthetic data pipeline', ins: 54, cost: 1800000, txt: 'Every new model gains 3 points.' },
  { id: 'fp8', name: 'FP8 training', ins: 62, cost: 4500000, txt: 'Halves training memory again and runs 35% faster. Needs RTX 40, Hopper or Blackwell.' },
  { id: 'zero', name: 'Sharded training', ins: 72, cost: 10000000, txt: 'Recovers a third of the speed lost to networking between machines.' },
  { id: 'muon', name: 'Muon optimizer', ins: 85, cost: 26000000, txt: 'Training needs 25% less compute.' },
  { id: 'reason', name: 'Reasoning traces', ins: 105, cost: 75000000, txt: 'Every new model gains 5 points.' },
  { id: 'agents', name: 'Agent training gyms', ins: 130, cost: 190000000, txt: 'Every new model gains 5 points. The last big trick before the frontier.' },
];

// Scores are fiction for the game.
const RIVALS = [
  { name: 'Autocorrect Pro', by: 'Some phone', s: 9 }, { name: 'ClipBot 97', by: 'Office Relics', s: 17 }, { name: 'Toaster Oracle', by: 'Kitchen Labs', s: 24 },
  { name: 'Parrot-1B', by: 'Weekend Labs', s: 32 }, { name: 'Alpaca Punch 7B', by: 'Dorm Room AI', s: 42 }, { name: 'Pigeon Large', by: 'Coo Research', s: 51 },
  { name: 'Mystral Breeze', by: 'Fromage Compute', s: 60 }, { name: 'DeepSnack V3', by: 'Midnight Kitchen', s: 71 }, { name: 'Llamarama 405', by: 'Metaphor', s: 81 },
  { name: 'Geminight Pro', by: 'Googolplex', s: 92 }, { name: 'ChadGPT 6', by: 'ClosedAI', s: 103 }, { name: 'Claude', by: 'Anthropic', s: 118 },
];
const TARGET = 118;
// People who want a model built. pay is multiplied by what a model that good earns in a day.
const CLIENTS = [['A dentist down the street', 5], ['A podcast network', 6], ['Your old high school', 4], ['A regional bank', 9], ['A game studio', 7], ['A shipping company', 8], ['The city library', 5], ['A law firm', 9], ['A car dealer', 6], ['A hospital group', 10], ['A streaming service', 8], ['An airline', 9]];

const GIGS = [
  { q: 'Mrs. Alvarez: "It turns on, fans spin, but the screen stays black. I just moved it to a new desk."', a: ['Reseat the graphics card and RAM', 'Replace the power supply', 'Reinstall Windows'], ok: 0, why: 'Moving a PC often unseats a heavy card. Fans prove the PSU is alive.' },
  { q: 'Gamer kid upstairs: "Games run great for ten minutes, then drop to 20 fps."', a: ['Add more RAM', 'Clean the dust and repaste the cooler', 'Buy a bigger SSD'], ok: 1, why: 'Good at first, then slow, is thermal throttling.' },
  { q: 'Barista: "It shuts off instantly whenever I start a game. Never on the desktop."', a: ['Replace the CMOS battery', 'Update the monitor driver', 'Swap in a stronger power supply'], ok: 2, why: 'Instant off under load means the PSU is tripping its protection.' },
  { q: 'Law student: "The clock resets to 2009 every time I unplug it."', a: ['Replace the CMOS battery', 'Replace the SSD', 'Reseat the CPU'], ok: 0, why: 'That coin cell keeps the clock and BIOS settings alive.' },
  { q: 'Streamer: "I bought 6000 MT/s RAM but it only shows 4800."', a: ['Return the RAM as fake', 'Enable XMP or EXPO in the BIOS', 'Install a chipset driver'], ok: 1, why: 'Memory boots at JEDEC speeds until you turn the profile on.' },
  { q: 'Retired teacher: "My new 4090 build gives me a slideshow in every game."', a: ['Lower the resolution', 'Replace the graphics card', 'Move the monitor cable from the motherboard to the GPU'], ok: 2, why: 'Plugged into the board, it was running on integrated graphics.' },
  { q: 'Photographer: "It clicks loudly and my folders take a minute to open."', a: ['Back up now and replace the hard drive', 'Defragment the drive', 'Add a case fan'], ok: 0, why: 'Clicking is a dying drive. Copy the data first.' },
  { q: 'Neighbor: "New Ryzen CPU, old B450 board, no picture at all."', a: ['The CPU is dead', 'Flash the BIOS so the board knows the new CPU', 'The RAM is too fast'], ok: 1, why: 'Old boards need a BIOS update for newer AM4 chips.' },
  { q: 'Musician: "Loud whine from the PC, but only when the game menu runs at 2000 fps."', a: ['Replace the fans', 'Replace the SSD', 'Cap the frame rate, it is coil whine'], ok: 2, why: 'Coil whine follows frame rate. A cap quiets it.' },
];
if (typeof module !== 'undefined') module.exports = { P, KINDS, NETS, PLACES, TYPES, DATASETS, NICHES, TECH, RIVALS, TARGET, CLIENTS, GIGS, SERVER_SOCKETS };
