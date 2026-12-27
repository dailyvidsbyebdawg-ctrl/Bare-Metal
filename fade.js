/* Whatever stands between you and the camera melts away, so the camera never has to move. Runs outside and in the shops */
(() => {
  const T = THREE, N = 8, U = { fA: { value: new T.Vector3() }, fB: { value: new T.Vector3() }, fK: { value: 1 }, fW: { value: new T.Vector4(0, 0, 0, 0) }, fV: { value: 0 }, f0: { value: [...Array(N)].map(() => new T.Vector4(0, 0, 0, 1)) }, f1: { value: [...Array(N)].map(() => new T.Vector3()) } };
  const VS = '#include <project_vertex>\n vec4 fq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n fq=instanceMatrix*fq;\n#endif\n vFq=(modelMatrix*fq).xyz;', HEAD = `varying vec3 vFq;uniform vec3 fA,fB,f1[${N}];uniform vec4 fW,f0[${N}];uniform float fK,fV;\n`;
  const CODE = `{ vec3 w=vFq; float k=1.;
  if(w.y>.17){ k=smoothstep(.45,1.45,distance(w,fA)); vec3 ab=fB-fA; float L=length(ab); ab/=L; vec3 q=w-fA; float t=dot(q,ab)/L;
    if(fK>0.&&t>0.&&t<.9){ vec3 r=normalize(cross(ab,vec3(0.,1.,0.))),u=cross(r,ab); k=min(k,max(smoothstep(.8,1.35,length(vec2(dot(q,r)/(.5*t+.22),dot(q,u)/(.95*t+.2)))),smoothstep(.83,.9,t))); }
    if(fV>0.&&(w.z-fW.x)*fW.y>(w.y>2.1?-1.5:0.)&&w.x>fW.z&&w.x<fW.w) k=min(k,1.-fV); }
  for(int i=0;i<${N};i++) if(all(greaterThan(w,f0[i].xyz))&&all(lessThan(w,f1[i]))) k=min(k,f0[i].w);
  if(k<.995&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))>=k) discard; }`;
  const M = new Map(), KEEP = ['color', 'emissive'], NUM = ['opacity', 'emissiveIntensity', 'envMapIntensity', 'roughness', 'metalness'];
  const twin = m => { let f = M.get(m); if (f) return f; f = m.clone(); f.userData = { of: m }; const o = m.onBeforeCompile, key = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : '';
    f.onBeforeCompile = (s, r) => { o.call(m, s, r); Object.assign(s.uniforms, U); s.vertexShader = 'varying vec3 vFq;\n' + s.vertexShader.replace('#include <project_vertex>', VS); s.fragmentShader = HEAD + s.fragmentShader.replace('void main() {', 'void main() {\n' + CODE); }; f.customProgramCacheKey = () => key + 'fade'; M.set(m, f); m.addEventListener('dispose', () => { f.dispose(); M.delete(m); }); return f; };
  const can = m => m && !m.stencilWrite && (m.isMeshStandardMaterial || m.isMeshBasicMaterial) && !Array.isArray(m) && !(m.isMeshBasicMaterial && m.transparent && !m.depthWrite), swapped = new Set(), bb = new T.Box3(), zone = new T.Box3(), cutB = new T.Box3(), v = new T.Vector3();
  const back = o => { if (o.material.userData.of) o.material = o.material.userData.of; }, live = new Map(), ray = new T.Ray(), hitP = new T.Vector3(); let tick = 0, wall = null;
  // F.list gives everything that can be in the way as a whole: [key, x0, y0, z0, x1, y1, z1]. F.builds gives [x0, z0, x1, z1, height]
  W3.fade = {
    U, N, live, swapped, list: () => [], builds: () => [],
    off() { for (const o of swapped) back(o); swapped.clear(); live.clear(); U.fV.value = 0; wall = null; tick = 0; },
    // get the see-through versions ready while the screen is dark, so nothing stutters later
    warm(root, cam, scene, R) { const L = []; root.traverse(o => { if (o.isMesh && can(o.material) && !o.material.userData.of) { L.push([o, o.material]); o.material = twin(o.material); } }); try { R.compile(scene, cam); } catch (e) {} for (const [o, m] of L) o.material = m; },
    step(dt, root, cam, me, on) {
      const A = cam.position, B = U.fB.value.set(me.x, 1, me.z); U.fA.value.copy(A); U.fK.value = on ? 1 : 0; const F = W3.fade;
      // whole things: a tree, a car, a kiosk
      for (const q of live.values()) q.w = 1; if (on) { const len = v.subVectors(B, A).length(); ray.origin.copy(A); ray.direction.copy(v).normalize(); const L0 = F.list(me), W = new Map(), G = new Set(); for (const c of L0) { if (Math.abs((c[1] + c[4]) / 2 - (A.x + B.x) / 2) > 9 || (me.x > c[1] - .05 && me.x < c[4] + .05 && me.z > c[3] - .05 && me.z < c[6] + .05)) continue; bb.min.set(c[1] - .2, c[2] - .1, c[3] - .2); bb.max.set(c[4] + .2, c[5] + .2, c[6] + .2); let w = 1; const Q = U.fW.value, zc = (c[3] + c[6]) / 2; if (bb.distanceToPoint(A) < (c[7] ? .5 : 1.1) || (wall && /^P/.test(c[7]) && (zc - Q.x) * Q.y > -1.6 && c[1] > Q.z - 1 && c[4] < Q.w + 1)) w = 0; else { const h = ray.intersectBox(bb, hitP); if (h && h.distanceTo(A) < len * .93) w = 0; } W.set(c, w); if (!w && c[7]) G.add(c[7]); } for (const [c, w0] of W) { const w = c[7] && G.has(c[7]) ? 0 : w0; let q = live.get(c[0]); if (!q) { if (w === 1) continue; live.set(c[0], q = { a: 1 }); } q.w = w; q.c = c; } }
      const L = []; for (const [k, q] of live) { q.a += (q.w > q.a ? 1 : -1) * Math.min(Math.abs(q.w - q.a), dt * 4.5); if (q.a > .99 && q.w === 1) live.delete(k); else L.push(q); } L.sort((a, b) => a.a - b.a); for (let i = 0; i < N; i++) { const q = L[i]; if (q) { U.f0.value[i].set(q.c[1], q.c[2], q.c[3], q.a); U.f1.value[i].set(q.c[4], q.c[5], q.c[6]); } else { U.f0.value[i].set(0, 0, 0, 1); U.f1.value[i].set(0, 0, 0); } }
      // a building the camera has backed into: that side of the block opens up
      const hit = on && F.builds().find(c => A.x > c[0] - .5 && A.x < c[2] + .5 && A.z > c[1] - .5 && A.z < c[3] + .5 && A.y < c[4] + .8 && !(me.z > c[1] && me.z < c[3])); if (hit) { const s = me.z < hit[1] ? 1 : -1, z = s > 0 ? hit[1] - .32 : hit[3] + .32; let x0 = hit[0], x1 = hit[2]; for (let i = 0; i < 9; i++) for (const c of F.builds()) if (Math.abs((s > 0 ? c[1] : c[3]) - (s > 0 ? hit[1] : hit[3])) < 1.2 && c[0] < x1 + 1.6 && c[2] > x0 - 1.6) { x0 = Math.min(x0, c[0]); x1 = Math.max(x1, c[2]); } wall = 1; U.fW.value.set(z, s, x0 - .5, x1 + .5); } else wall = null;
      U.fV.value += clamp((wall ? 1 : 0) - U.fV.value, -dt * 5, dt * 6);
      // only the pieces that could be affected pay for it
      if ((tick -= dt) > 0) { for (const o of swapped) { const f = o.material, m = f.userData.of; if (!m) continue; for (const k of KEEP) if (m[k]) f[k].copy(m[k]); for (const k of NUM) if (m[k] !== undefined) f[k] = m[k]; } return; } tick = .08;
      zone.makeEmpty().expandByPoint(A).expandByPoint(B).expandByScalar(1.5); for (const q of live.values()) { zone.expandByPoint(v.set(q.c[1], q.c[2], q.c[3])); zone.expandByPoint(v.set(q.c[4], q.c[5], q.c[6])); } const W = U.fW.value, cut = U.fV.value > 0; if (cut) { cutB.min.set(W.z, .3, W.y > 0 ? W.x - 1.5 : -99); cutB.max.set(W.w, 99, W.y > 0 ? 99 : W.x + 1.5); }
      const seen = new Set(); root.traverseVisible(o => { if (!o.isMesh || !can(o.material)) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); if (o.isInstancedMesh) { if (!cut) return; } else { bb.copy(g.boundingBox).applyMatrix4(o.matrixWorld); if (bb.max.y < .3 || !(bb.intersectsBox(zone) || (cut && bb.intersectsBox(cutB)))) return; } seen.add(o); if (!o.material.userData.of) { o.material = twin(o.material); swapped.add(o); } }); for (const o of swapped) if (!seen.has(o)) { back(o); swapped.delete(o); }
    },
  };
})();
