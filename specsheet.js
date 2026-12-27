// Turns raw part data into the one-line summaries and the full spec sheets.
const n0 = x => Number(x).toLocaleString('en-US');
const bwf = x => x >= 1000 ? (x / 1000).toFixed(x < 10000 ? 2 : 1) + ' TB/s' : Math.round(x) + ' GB/s';
const srvOf = p => srvSpeed(p);
// one-line summary for lists
function spec(p) {
  switch (p.kind) {
    case 'paste': return p.blurb;
    case 'cpu': return `${p.socket}, ${p.cores}C/${p.threads}T, ${p.base} to ${p.boost} GHz, ${p.l3} MB L3, ${p.tdp} W`;
    case 'board': return `${p.socket}, ${p.mem}, ${p.slots} GPU slot${p.slots > 1 ? 's' : ''} at PCIe ${p.pcie}.0, ${p.dimms} RAM slots, ${p.form}`;
    case 'ram': return `${n0(p.mts)} MT/s, CL${p.cl}, ${(p.mts * .008).toFixed(1)} GB/s per channel`;
    case 'gpu': return `${n0(p.cores)} cores, ${p.tf} TFLOPS, ${p.vram} GB ${p.mtype}, ${bwf(p.bw)}, ${p.tdp} W`;
    case 'psu': return `${p.rate}, ${p.mod.toLowerCase()}, ${p.plugs}`;
    case 'storage': return `${p.bus}, reads ${n0(p.rd)} MB/s`;
    case 'cooler': return `Cools ${p.w} W, ${p.h} mm tall, ${p.dba} dBA, ${p.cls} sockets`;
    case 'case': return `${p.forms.join(', ')}. ${p.gpus} GPU${p.gpus > 1 ? 's' : ''} up to ${p.len} mm, cooler up to ${p.ch} mm, ${p.fans}`;
    case 'fan': return `${p.size} mm, ${p.cfm} CFM, ${p.mm} mmH2O, ${n0(p.rpm)} rpm, ${p.dba} dBA`;
    case 'sys': return `${p.n} ${p.chip} GPUs, ${fmtGB(p.vram)} ${p.mtype}, ${bwf(p.bw)}, ${kwf(p.tdp / 1000)}, ${p.u === 4 ? 'full rack' : p.u === 2 ? 'half a rack' : 'quarter rack'}${p.liquid ? ', liquid cooled' : ''}`;
  }
}
const CORE = { NVIDIA: 'CUDA cores', AMD: 'Stream processors', Intel: 'Shading units' };
// the full sheet, as [section, [label, value] rows]
function sheet(p) {
  const r = (...x) => x.filter(q => q[1] !== '' && q[1] !== 0 && q[1] !== undefined && q[1] !== null);
  switch (p.kind) {
    case 'paste': return [['Paste', r(['Size', p.g ? p.g + ' g' : 'One packet'], ['Thermal conductivity', p.wmk ? p.wmk + ' W/mK' : 'Not published'], ['Conducts electricity', p.lm ? 'Yes. Keep it on the chip' : 'No'], ['Safe on aluminum', p.lm ? 'No, it eats it' : 'Yes'])], ['How far it goes', r(['Small CPUs (LGA1151)', p.g && 'About ' + Math.floor(p.g / .17 / (p.lm ? .5 : 1))], ['Normal CPUs (AM4, LGA1700)', p.g && 'About ' + Math.floor(p.g / .22 / (p.lm ? .5 : 1))], ['Huge CPUs (EPYC, Threadripper)', p.g && 'About ' + Math.floor(p.g / 1.1 / (p.lm ? .5 : 1))])]];
    case 'gpu': return [
      ['Processor', r(['Architecture', p.arch], ['Chip', p.chip], ['Process', p.nm + ' nm'], ['Transistors', p.trans && p.trans + ' billion'], ['Die size', p.die && n0(p.die) + ' mm²'], [CORE[p.brand], n0(p.cores)], ['Tensor cores', p.tensor && n0(p.tensor)], ['Base clock', n0(p.base) + ' MHz'], ['Boost clock', n0(p.boost) + ' MHz'], ['FP32', p.tf + ' TFLOPS'], ['FP16, shaders', p.tf16 && p.tf16 + ' TFLOPS'])],
      ['Memory', r(['Size', p.vram + ' GB'], ['Type', p.mtype], ['Bus width', n0(p.bus) + '-bit'], ['Bandwidth', bwf(p.bw)])],
      ['Board', r(['Made by', p.maker], ['Model', p.lineN], ['Factory overclock', p.oc && p.oc + '%'], ['Interface', 'PCIe ' + p.pcie], ['Board power', p.tdp + ' W'], ['Length', p.len + ' mm'], ['Cooling', p.passive ? 'Passive, needs chassis airflow' : 'Active fans'], ['Released', p.year])],
      ['For AI work', r(['Training speed', p.spd + ' x GTX 1060'], ['Serving speed', srvOf(p).toFixed(1) + ' x GTX 1060'], ['Fastest precision', ['', 'FP32', 'FP16', 'BF16', 'FP8'][p.gen]], ['Largest model, FP16', fmtN(Math.max(.01, (p.vram - .8) / 12)) + ' parameters'], ['Speed per 100 W', (p.spd / p.tdp * 100).toFixed(1)], ['Driver penalty', p.brand !== 'NVIDIA' && !has('rocm') ? '40% until you port the code' : ''])]];
    case 'cpu': return [
      ['Processor', r(['Socket', p.socket], ['Codename', p.code], ['Process', p.node], ['Cores', p.cores], ['Threads', p.threads], ['Base clock', p.base.toFixed(2) + ' GHz'], ['Boost clock', p.boost.toFixed(2) + ' GHz'], ['L3 cache', p.l3 + ' MB'], ['Power on the box', p.box + ' W'], ['Power it can really pull', p.tdp + ' W'], ['Released', p.year])],
      ['Platform', r(['Memory channels', p.ch], ['Rated memory speed', p.mts && n0(p.mts) + ' MT/s'], ['Memory bandwidth', p.mts && (p.ch * p.mts * .008).toFixed(1) + ' GB/s'], ['PCIe lanes', p.lanes])],
      ['For AI work', [['Feeds at full speed', p.cores < 3 ? 'No GPU, too few cores' : Math.floor(p.cores / 3) + ' GPU' + (p.cores < 6 ? '' : 's')]]]];
    case 'board': return [
      ['Board', r(['Socket', p.socket], ['Chipset', p.chip], ['Form factor', p.form], ['Network', p.lan])],
      ['Memory', r(['Type', p.mem], ['Slots', p.dimms], ['Channels', p.ch], ['Maximum', fmtGB(p.maxram)])],
      ['Expansion', r(['GPU slots', p.slots], ['PCIe generation', p.pcie + '.0'], ['Lanes with two cards', p.slots > 1 && laneSay(p, 2)], ['Lanes, every slot full', p.slots > 2 && laneSay(p, p.slots).split(' + ').join(', ')], ['M.2 slots', p.m2], ['Multi-GPU efficiency', Math.round(PCIE[p.pcie] * 100) + '%'])]];
    case 'ram': return [['Module', r(['Capacity', p.gb + ' GB'], ['Type', p.mem], ['Transfer rate', n0(p.mts) + ' MT/s'], ['CAS latency', 'CL' + p.cl], ['True latency', (2000 * p.cl / p.mts).toFixed(1) + ' ns'], ['Bandwidth', (p.mts * .008).toFixed(1) + ' GB/s per channel'], ['Voltage', p.volt + ' V'], ['Error correction', p.mem.includes('RDIMM') ? 'ECC' : 'None'])]];
    case 'psu': return [['Power supply', r(['Output', n0(p.w) + ' W'], ['Rating', p.rate], ['Efficiency', Math.round(p.eff * 100) + '%'], ['Cabling', p.mod], ['GPU plugs', p.plugs], ['Wall draw at full load', n0(Math.round(p.w / p.eff)) + ' W'])]];
    case 'storage': return [
      ['Drive', r(['Capacity', p.gb >= 1000 ? p.gb / 1000 + ' TB' : p.gb + ' GB'], ['Interface', p.bus], ['Sequential read', n0(p.rd) + ' MB/s'], ['Sequential write', n0(p.wr) + ' MB/s'], ['Storage medium', p.nand], ['Endurance', p.tbw && n0(p.tbw) + ' TB written'])],
      ['For AI work', [['Holds about', fmtTok(p.gb / 4) + ' tokens'], ['Keeps up with', p.rd < 300 ? 'One slow GPU' : p.rd < 1000 ? 'Training speed 12' : 'Any rig']]]];
    case 'cooler': return [['Cooler', r(['Cooling capacity', p.w + ' W'], ['Height', p.h + ' mm'], ['Heat pipes', p.pipes], ['Fan speed', 'Up to ' + n0(p.rpm) + ' rpm'], ['Noise', p.dba + ' dBA'], ['Sockets', p.cls === 'server' ? 'Threadripper, EPYC, Xeon Scalable' : 'Desktop AMD and Intel, LGA2011-3'])]];
    case 'case': return [['Case', r(['Boards', p.forms.join(', ')], ['GPU positions', p.gpus], ['GPU clearance', p.len + ' mm'], ['Cooler clearance', p.ch + ' mm'], ['Fans included', p.fans], ['Open fan mounts', p.fx ? `${p.fx}, up to ${p.fz} mm` : 'None, fan wall built in'], ['GPU temperature', p.air > 1 ? `${Math.round((p.air - 1) * 100)}% hotter than average` : p.air < 1 ? `${Math.round((1 - p.air) * 100)}% cooler than average` : 'Average'])]];
    case 'fan': return [
      ['Fan', r(['Size', `${p.size} x ${p.size} x ${p.th} mm`], ['Top speed', n0(p.rpm) + ' rpm'], ['Airflow', p.cfm + ' CFM'], ['Static pressure', p.mm + ' mmH2O'], ['Noise', p.dba + ' dBA'], ['Lighting', p.led ? 'RGB ring' : 'None'])],
      ['In your rigs', [['Mesh or open case', Math.round(p.cfm) + ' CFM'], ['Solid or glass front', Math.round(p.cfm * clamp(.7 + .07 * p.mm, .7, 1.05)) + ' CFM'], ['Neighbors', p.dba > 45 ? 'Will complain' : p.dba > 35 ? 'Might notice' : 'Won’t notice']]]];
    case 'sys': return [
      ['System', r(['GPUs', `${p.n}x ${p.chip}`], ['Architecture', p.arch], ['FP32, total', p.tf && n0(p.tf) + ' TFLOPS'], ['GPU memory', `${fmtGB(p.vram)} ${p.mtype}`], ['Memory bandwidth', bwf(p.bw)], ['GPU to GPU', p.link], ['Storage', fmtGB(p.gb)], ['Max power', kwf(p.tdp / 1000)], ['Cooling', p.liquid ? 'Direct liquid' : 'Air'], ['Rack space', p.u === 4 ? 'Full rack' : p.u === 2 ? 'Half a rack' : 'Quarter rack'], ['Released', p.year])],
      ['For AI work', [['Training speed', n0(p.spd) + ' x GTX 1060'], ['Serving speed', n0(Math.round(srvOf(p))) + ' x GTX 1060']]]];
  }
}
