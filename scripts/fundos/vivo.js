// Modo 3D ao vivo: o cenário fica montado e o personagem, os objetos e a câmera se mexem a cada quadro.
export function vivo({ THREE, RoomEnvironment, build, free, M, tex, W, H, F, HZ, CH, OX, OY }) {
  const INK = '#181622', R = .44;
  let ren = null, env = null, size = '';
  const worlds = new Map();
  const num = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const back = p => { const k = 1.9; p = clamp(p) - 1; return 1 + (k + 1) * p * p * p + k * p * p; };

  // contorno de desenho: a mesma forma, um pouco maior, vista por dentro
  const inkMat = th => {
    const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n transformed += normalize(normal) * ${th.toFixed(4)};`); };
    m.customProgramCacheKey = () => 'ink' + th.toFixed(4);
    return m;
  };
  function part(to, geo, mat, x = 0, y = 0, z = 0, ink = .022) {
    const e = new THREE.Mesh(geo, mat); e.position.set(x, y, z); e.castShadow = true; e.receiveShadow = false; to.add(e);
    if (ink) { const o = new THREE.Mesh(geo, inkMat(ink)); e.add(o); }
    return e;
  }
  const skinMat = c => M(c, { roughness: .75, envMapIntensity: .15, emissive: c, emissiveIntensity: .07 });
  const cloth = c => M(c, { roughness: .7, envMapIntensity: .12, emissive: c, emissiveIntensity: .03 });
  const grp = (to, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); to.add(g); return g; };
  // membro que começa na junta e desce
  const limb = (to, len, r, mat, ink) => part(to, new THREE.CapsuleGeometry(r, len, 6, 14), mat, 0, -len / 2, 0, ink);

  function boneco(scene, L) {
    const root = grp(scene), turn = grp(root), roll = grp(turn, 0, 1, 0), inner = grp(roll, 0, -1, 0), lifted = grp(inner);
    const cor = cloth(L.cor), pele = skinMat(L.pele), calca = cloth(L.calca), sapato = M(L.sapato, { roughness: .4 }), preto = M('#1d1a26', { roughness: .35 });
    const legs = [-1, 1].map(sd => {
      const hip = grp(lifted, sd * .135, .66, 0); limb(hip, .29, .058, calca, .022);
      const knee = grp(hip, 0, -.3, 0); limb(knee, .27, .052, calca, .022);
      const shoe = part(knee, new THREE.SphereGeometry(.1, 24, 16), sapato, sd * .02, -.29, .06, .022); shoe.scale.set(1.05, .68, 1.5);
      return { hip, knee };
    });
    const upper = grp(lifted, 0, .66, 0), at = y => y - .66;
    const body = part(upper, new THREE.CapsuleGeometry(.285, .3, 10, 32), cor, 0, at(.95), 0, .026); body.scale.set(1.06, 1, .9);
    if (L.mascote) {
      part(upper, new THREE.TorusGeometry(.19, .062, 14, 40), cloth('#4c25c4'), 0, at(1.31), 0, .018).rotation.x = Math.PI / 2;
      const badge = tex(256, 256, x => { x.fillStyle = INK; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(128, 128, 108, 0, 7); x.fill(); x.fillStyle = '#2b1670'; x.font = '900 170px "Arial Black",Impact,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 128, 138); });
      const b = new THREE.Mesh(new THREE.CircleGeometry(.14, 40), new THREE.MeshBasicMaterial({ map: badge, transparent: true, toneMapped: false })); b.position.set(0, at(.93), .262); upper.add(b);
    } else part(upper, new THREE.TorusGeometry(.17, .045, 12, 36), cloth(L.gola), 0, at(1.32), 0, .016).rotation.x = Math.PI / 2;
    const arms = [-1, 1].map(sd => {
      const sh = grp(upper, sd * .29, at(1.19), .03); sh.rotation.order = 'XZY'; limb(sh, .28, .05, cor, .022);
      const el = grp(sh, 0, -.3, 0); limb(el, .27, .043, cor, .022);
      const hand = part(el, new THREE.SphereGeometry(.092, 24, 16), preto, 0, -.31, 0, .014);
      return { sh, el, hand, sd };
    });
    const neck = grp(upper, 0, at(1.34), 0), head = grp(neck, 0, .42, 0);
    part(head, new THREE.SphereGeometry(R, 48, 36), pele, 0, 0, 0, .027);
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const ft = new THREE.CanvasTexture(cv); ft.colorSpace = THREE.SRGBColorSpace; ft.anisotropy = 8;
    const face = new THREE.Mesh(new THREE.SphereGeometry(R * 1.006, 48, 36, Math.PI / 2 - 1.1, 2.2, Math.PI / 2 - 1, 2), new THREE.MeshBasicMaterial({ map: ft, transparent: true, toneMapped: false, depthWrite: false }));
    face.renderOrder = 2; head.add(face);
    const hairM = cloth(L.cabelo);
    const capGeo = a => new THREE.SphereGeometry(R * 1.035, 40, 24, 0, Math.PI * 2, 0, a);
    const rim = (a, m, tube) => { part(head, new THREE.TorusGeometry(R * 1.035 * Math.sin(a), tube, 10, 48), m, 0, R * 1.035 * Math.cos(a), 0, .016).rotation.x = Math.PI / 2; };
    if (L.mascote) {
      part(head, capGeo(.82), hairM, 0, 0, 0, .022); rim(.82, hairM, .035);
      const pts = [[.1, -2.1], [0, -2.7], [.55, -3.2], [1.15, -3.7], [1, -4.5], [.3, -4.85], [-.4, -4.7], [-.85, -4.2], [-.65, -3.75]].map(([x, y]) => new THREE.Vector3(x * .2, -y * .2, 0));
      const curve = new THREE.CatmullRomCurve3(pts);
      part(head, new THREE.TubeGeometry(curve, 80, .072, 16), hairM, 0, 0, 0, .024);
      part(head, new THREE.SphereGeometry(.072, 20, 14), hairM, pts[pts.length - 1].x, pts[pts.length - 1].y, 0, .024);
    } else if (L.tipo !== 'none') {
      const cap = part(head, capGeo(.95), hairM, 0, .012, -.012, .02); cap.rotation.x = -.18;
      if (['long', 'bob', 'curly', 'braids', 'pigtails', 'afro'].includes(L.tipo)) for (const sd of [-1, 1]) { const b = part(head, new THREE.SphereGeometry(.15, 20, 14), hairM, sd * .39, -.04, -.06, .02); b.scale.set(.8, L.tipo === 'long' || L.tipo === 'braids' ? 2 : 1.3, 1); }
      if (['bun', 'topknot', 'ponytail', 'spiky', 'mohawk'].includes(L.tipo)) part(head, new THREE.SphereGeometry(.16, 20, 14), hairM, 0, L.tipo === 'ponytail' ? .2 : .5, L.tipo === 'ponytail' ? -.42 : -.04, .02);
    }
    if (L.chapeu === 'headphones' && !L.mascote) {
      const hm = M('#22232c', { roughness: .4 });
      part(head, new THREE.TorusGeometry(R * 1.08, .035, 10, 40, Math.PI), hm, 0, .02, 0, .014);
      for (const sd of [-1, 1]) part(head, new THREE.SphereGeometry(.13, 20, 14), hm, sd * R * 1.04, -.02, 0, .016).scale.set(.6, 1.15, 1);
      part(head, new THREE.CapsuleGeometry(.018, .3, 4, 8), hm, -.33, -.22, .3, .008).rotation.set(0, .7, 1.15);
    } else if (L.chapeu && !L.mascote) { const hm = cloth(L.chapeuCor); part(head, capGeo(.86), hm, 0, .03, 0, .022); if (L.chapeu === 'top') part(head, new THREE.CylinderGeometry(.24, .24, .36, 32), hm, 0, .6, 0, .02); part(head, new THREE.CylinderGeometry(.34, .34, .04, 32), hm, 0, .3, L.chapeu === 'cap' ? .2 : 0, .018); }
    return { root, turn, roll, inner, lifted, upper, neck, head, legs, arms, cv, ft, faceKey: '' };
  }

  // ---------- rosto ----------
  function drawFace(b, f, glasses) {
    const blink = f.fechado || f.mood === 'sleepy' || f.piscar;
    const mouth = f.falando ? Math.round(f.boca * 12) / 12 : -1;
    const key = [f.mood, blink, mouth, f.olhar.toFixed(1), f.choro, glasses].join('|');
    if (key === b.faceKey) return; b.faceKey = key;
    const x = b.cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 512, 512); x.setTransform(232.7, 0, 0, 256, 256, 256); x.lineCap = x.lineJoin = 'round'; x.strokeStyle = INK;
    const el = (cx, cy, rx, ry, fill, lw) => { x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, 7); if (fill) { x.fillStyle = fill; x.fill(); } if (lw) { x.lineWidth = lw; x.stroke(); } };
    const line = (pts, lw) => { x.beginPath(); x.moveTo(...pts[0]); if (pts.length === 3) x.quadraticCurveTo(...pts[1], ...pts[2]); else x.lineTo(...pts[1]); x.lineWidth = lw; x.stroke(); };
    const m = f.mood, big = m === 'shock' || m === 'scared';
    for (const sd of [-1, 1]) {
      const ex = sd * .4, ey = -.04;
      el(ex, ey, .31, .31, '#ffffff', .055);
      if (blink) { el(ex, ey, .29, .29, f.pele); line([[ex - .2, ey + .02], [ex, ey + .14], [ex + .2, ey + .02]], .06); }
      else if (m === 'happy' || m === 'laugh') line([[ex - .17, ey + .06], [ex, ey - .17], [ex + .17, ey + .06]], .085);
      else { el(ex + f.olhar * .1, ey + .01, big ? .065 : .125, big ? .065 : .125, INK); if (!big) el(ex + f.olhar * .1 + .045, ey - .035, .038, .038, '#ffffff'); }
      if (glasses) el(ex, ey, .375, .375, null, .045);
      const tl = m === 'angry' ? -.1 : (m === 'worry' || m === 'scared' || m === 'cry') ? .09 : 0, by = ey - .47 - (big ? .07 : 0);
      line([[ex - .2, by - tl * sd], [ex + .2, by + tl * sd]], .075);
    }
    if (glasses) line([[-.03, -.06], [.03, -.06]], .045);
    const my = .5;
    x.fillStyle = '#3a1020';
    if (mouth >= 0) { el(0, my, .2, .04 + mouth * .19, '#3a1020', .045); if (mouth > .3) el(0, my + mouth * .11, .11, .045, '#e0607a'); }
    else if (big) el(0, my + .03, .14, .2, '#3a1020', .045);
    else if (m === 'laugh' || m === 'grin') { x.beginPath(); x.ellipse(0, my - .09, .31, .27, 0, 0, Math.PI); x.closePath(); x.fillStyle = m === 'grin' ? '#ffffff' : '#3a1020'; x.fill(); x.lineWidth = .055; x.stroke(); if (m === 'laugh') el(0, my + .1, .14, .06, '#e0607a'); }
    else if (m === 'worry' || m === 'sad' || m === 'cry') line([[-.2, my + .08], [0, my - .1], [.2, my + .08]], .06);
    else if (m === 'angry' || m === 'deadpan') line([[-.2, my], [.2, my]], .06);
    else if (m === 'smirk') line([[-.18, my + .02], [.05, my + .09], [.22, my - .08]], .06);
    else if (m === 'silly') { line([[-.22, my - .03], [0, my + .14], [.22, my - .03]], .06); el(.08, my + .1, .08, .09, '#e0607a', .035); }
    else line([[-.22, my - .05], [0, my + .15], [.22, my - .05]], .06);
    if (f.choro) for (const sd of [-1, 1]) el(sd * .58, .28 + (f.tempo * .7 % 1) * .3, .06, .09, '#5cc8ff', .02);
    b.ft.needsUpdate = true;
  }

  // ---------- pose ----------
  function pose(b, a) {
    const p = a.pose, v = (x, d = 0) => (Number.isFinite(x) ? x : d);
    b.root.position.set(a.x + v(p.sx), 0, a.z); b.root.scale.setScalar(a.s);
    b.turn.rotation.y = a.rotY + Math.acos(clamp(v(p.fxs, 1), -1, 1));
    b.roll.rotation.z = -v(p.rot); b.lifted.position.y = Math.max(-.6, v(p.lift));
    const sq = clamp(v(p.sq, 1), .5, 1.6); b.inner.scale.set(1 / sq, sq, 1 / sq);
    b.upper.position.y = .66 + Math.max(-.25, v(p.bob)) - v(p.hun) * .2;
    b.upper.rotation.set(v(p.hun) * 1.4, 0, -v(p.lean));
    b.neck.rotation.set(v(p.hun) * -.6, 0, -v(p.tilt));
    b.head.rotation.y = v(a.face.olhar) * .3 + Math.sin(a.face.tempo * 1.1) * .04;
    b.head.rotation.x = a.face.falando ? Math.sin(a.face.tempo * 7) * .035 : 0;
    b.legs.forEach((l, i) => {
      const sd = i ? 1 : -1, ang = v(i ? p.R : p.L), kk = v(p.kb) + v(i ? p.kR : p.kL);
      if (a.andando) { l.hip.rotation.set(-ang * .9, 0, 0); l.knee.rotation.set(Math.max(0, ang) * .9, 0, 0); }
      else { l.hip.rotation.set(0, 0, ang + sd * .02); l.knee.rotation.set(0, 0, -kk); }
    });
    b.arms.forEach(arm => {
      const a2 = v(arm.sd < 0 ? p.AL : p.AR, .3), eb = v(arm.sd < 0 ? p.eL : p.eR, .35);
      if (a.andando) { arm.sh.rotation.set(-a2 * .9, 0, arm.sd * .22); arm.el.rotation.set(-.35, 0, 0); }
      else {
        const front = a2 < 0 ? -.75 : a2 > 1.9 ? -.12 : -.2 - Math.max(0, .5 - a2) * .1;
        arm.sh.rotation.set(front, 0, arm.sd * a2); arm.el.rotation.set(a2 < 1 ? -.25 : 0, 0, arm.sd * eb);
      }
    });
  }

  function itens(anim, t) {
    for (const e of anim) {
      const it = e.it, at = num(it.at, 0), fim = num(it.fim ?? it.end, Infinity), g = e.g;
      g.visible = t >= at && t <= fim;
      if (!g.visible) continue;
      const k = t - at, sc = e.k * (at > 0 ? Math.max(.001, back(k / .35)) : 1);
      g.position.copy(e.base); g.rotation.set(0, 0, e.rz); g.scale.setScalar(sc);
      if (it.para && typeof it.para === 'object') {
        const u = clamp((t - num(it.move, at)) / Math.max(.1, num(it.dur, 2))), q = u * u * (3 - 2 * u);
        g.position.x += num(it.para.x !== undefined ? it.para.x - num(it.x, 540) : 0, 0) * e.d / F * q;
        if (it.para.y !== undefined && it.y !== undefined) g.position.y -= (it.para.y - it.y) * e.d / F * q;
      }
      switch (it.anim) {
        case 'girar': g.rotation.y = t * 1.6; break;
        case 'rodar': g.rotation.y = t * .12; break;
        case 'flutuar': g.position.y += Math.sin(t * 2.2) * .13; g.rotation.z += Math.sin(t * 1.3) * .06; break;
        case 'pular': g.position.y += Math.abs(Math.sin(k * 4.5)) * .4; break;
        case 'tremer': g.position.x += Math.sin(t * 45) * .03; break;
        case 'balancar': g.rotation.z += Math.sin(t * 3) * .22; break;
        case 'pulsar': g.scale.setScalar(sc * (1 + Math.sin(t * 6) * .07)); break;
        case 'cair': { const u = clamp(k / .6); g.position.y += (1 - u * u) * 4.5; break; }
        case 'voar': g.position.x += k * num(it.vel, .5); g.position.y += Math.sin(t * 1.7) * .08; break;
      }
    }
  }

  function world(o) {
    let w = worlds.get(o.key);
    if (w) return w;
    if (worlds.size >= 14) { const k = worlds.keys().next().value; free(worlds.get(k).scene); worlds.delete(k); }
    w = build(o.spec, env, 1024);
    w.sun.position.set(-3.5, 7, -3); w.sun.target.position.set(0, 0, -9);
    Object.assign(w.sun.shadow.camera, { left: -5, right: 5, top: 6, bottom: -6, near: 1, far: 20 }); w.sun.shadow.camera.updateProjectionMatrix();
    // luz de recorte, para o personagem descolar do fundo
    const rim = new THREE.DirectionalLight('#9fc4ff', .8); rim.position.set(3, 4, -12); rim.target.position.set(0, 1, -8); w.scene.add(rim, rim.target);
    w.chars = new Map();
    worlds.set(o.key, w);
    return w;
  }

  function frame(o) {
    if (!ren) {
      ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); ren.setPixelRatio(1);
      ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.NeutralToneMapping; ren.toneMappingExposure = .92;
      env = new THREE.PMREMGenerator(ren).fromScene(new RoomEnvironment(), .04).texture;
      ren.domElement.addEventListener('webglcontextlost', () => { ren.dispose(); ren = null; size = ''; worlds.clear(); });
    }
    if (size !== o.w + 'x' + o.h) { size = o.w + 'x' + o.h; ren.setSize(o.w, o.h, false); }
    const w = world(o);
    itens(w.anim, o.t);
    const used = new Set();
    const chars = o.actors.map(a => {
      const k = a.id + '|' + JSON.stringify(a.look);
      let b = w.chars.get(k); if (!b) { b = boneco(w.scene, a.look); w.chars.set(k, b); }
      used.add(k); b.root.visible = true; drawFace(b, { ...a.face, pele: a.look.pele }, a.look.oculos); pose(b, a);
      return b;
    });
    for (const [k, b] of w.chars) if (!used.has(k)) b.root.visible = false;
    const cam = new THREE.PerspectiveCamera(o.cam.fov, o.w / o.h, .1, 120);
    cam.position.set(...o.cam.pos); cam.lookAt(...o.cam.alvo); cam.rotation.z += o.cam.tombo || 0;
    ren.render(w.scene, cam);
    const v = new THREE.Vector3(), proj = p => { p.project(cam); return [(p.x + 1) / 2, (1 - p.y) / 2]; };
    const pts = o.actors.map((a, i) => ({
      pes: proj(v.set(a.x, 0, a.z).clone()), topo: proj(v.set(a.x, 2.25 * a.s, a.z).clone()),
      maoE: proj(chars[i].arms[0].hand.getWorldPosition(new THREE.Vector3())), maoD: proj(chars[i].arms[1].hand.getWorldPosition(new THREE.Vector3())),
    }));
    return { canvas: ren.domElement, pts };
  }
  return { frame, boneco, drawFace, part, inkMat };
}
