// Modo história: monta cada plano (mundo, herói, elenco, objetos, câmera, efeitos) e desenha o quadro do instante t.
import { THREE, toon, liso, ink, peca, grp, cil, esf, cone, aro, capsula, num, lim, suave, mist, hex, sorte, tela, soltar } from './base.js';
import { montarMundo, MUNDOS, HORARIOS } from './mundos.js';
import { pessoa, vestir, objeto, arma, GENTE, FARDOS, OBJETOS } from './gente.js';
import { ACABA } from '../desenho/motor.js';
import { pose, misturar, LUTAS, NOMES_ATOS, NOMES_LUTAS, ANDANDO } from './atos.js';

export const CAMERAS = ['aproximar', 'afastar', 'orbitaE', 'orbitaD', 'deriva', 'baixo', 'heroico', 'subir', 'cair', 'cima', 'aberto', 'epico', 'acompanhar', 'perto', 'revelar', 'atras', 'lado', 'girar'];
const lst = v => (Array.isArray(v) ? v : []);
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const rad = d => d * Math.PI / 180;

export function historia({ boneco, drawFace }) {
  let ren = null, tam = '', alvoRT = null, fim = null, cenaFim = null, camFim = null;
  // acabamento de cinema: fundo desfocado, contraste e luz quente com sombra azulada
  function acabamento(W, H) {
    if (alvoRT) alvoRT.dispose();
    alvoRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    if (!fim) {
      fim = new THREE.ShaderMaterial({ ...ACABA, depthTest: false, depthWrite: false, uniforms: { tCor: { value: null }, tFundo: { value: null }, px: { value: new THREE.Vector2() }, perto: { value: .1 }, longe: { value: 160 }, foco: { value: 5 }, forca: { value: 0 }, raio: { value: 0 }, traco: { value: 1 } } });
      cenaFim = new THREE.Scene(); cenaFim.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fim)); camFim = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }
    fim.uniforms.tCor.value = alvoRT.texture; fim.uniforms.tFundo.value = alvoRT.depthTexture; fim.uniforms.px.value.set(1 / W, 1 / H);
  }
  const mundos = new Map();
  let CFG = null;

  /* o herói do canal, repintado no estilo de quadrinhos */
  function heroi(cena) {
    const b = boneco(cena, { mascote: true, cor: '#6c3ff5', pele: '#ffd9b3', cabelo: '#ff8a1f', calca: '#2b2460', sapato: '#ffffff', oculos: true });
    b.root.traverse(e => { const m = e.material; if (m && m.isMeshStandardMaterial) { e.material = toon('#' + m.color.getHexString()); e.receiveShadow = false; } });
    Object.assign(b, { waist: .66, alto: 2.3, mid: 1, esc: 1.28 });
    return b;
  }

  function mundo(nome, hora) {
    const k = nome + '|' + hora;
    let w = mundos.get(k);
    if (w) { mundos.delete(k); mundos.set(k, w); return w; }
    if (mundos.size >= 8) { const [velho] = mundos.keys(); soltar(mundos.get(velho).cena); mundos.delete(velho); }
    w = montarMundo(nome, hora);
    w.atores = new Map(); w.planos = new Map(); w.fx = new Map();
    mundos.set(k, w);
    return w;
  }

  function ator(w, id, criar) {
    let a = w.atores.get(id);
    if (!a) { a = criar(w.cena); if (!a.root.parent) w.cena.add(a.root); a.fardos = new Map(); w.atores.set(id, a); }
    a.usado = true; a.root.visible = true;
    return a;
  }

  function fardar(b, lista) {
    for (const [n, pecas] of b.fardos) for (const p of pecas) p.visible = lista.includes(n);
    for (const n of lista) if (!b.fardos.has(n) && FARDOS.includes(n)) b.fardos.set(n, vestir(b, n));
  }

  /* junta a pose ao esqueleto */
  function aplicar(b, p, o) {
    const s = o.escala * b.esc;
    b.root.position.set(o.x + p.x * s, (o.y || 0) - p.deita * ((b.mid || 1) - .42) * s, o.z); b.root.scale.setScalar(s);
    b.turn.rotation.y = rad(o.olha);
    b.roll.rotation.set(p.rot, 0, p.roll + (o.gira || 0));
    b.lifted.position.y = p.y;
    b.upper.position.y = b.waist;
    b.upper.rotation.set(p.lean, p.twist, -p.tilt);
    b.neck.rotation.set(p.hp * .5, 0, 0);
    b.head.rotation.set(p.hp * .5, p.hy, 0);
    for (const a of b.arms) { const v = a.sd < 0 ? p.aL : p.aR, e = a.sd < 0 ? p.eL : p.eR; a.sh.rotation.set(-v[0], 0, a.sd * v[1]); a.el.rotation.set(-e, 0, 0); }
    b.legs.forEach((l, i) => { const sd = i ? 1 : -1, v = i ? p.lR : p.lL, kk = i ? p.kR : p.kL; l.hip.rotation.set(-v[0], 0, sd * v[1]); l.knee.rotation.set(kk, 0, 0); });
    if (b.capa) b.capa.rotation.x = .08 + Math.sin(o.t * 2.4) * .05 + (o.andando ? .35 : 0);
    for (const c of b.arms) c.hand.userData.alvo = true;
  }

  /* onde o personagem está e o que faz no instante k do plano */
  function estado(q, k, dur, t, padraoOlha) {
    const de = [num(q.x, 0), num(q.z, 0)], para = lst(q.para);
    const ini = num(q.comeca, 0), fim = num(q.termina, dur);
    const u = para.length ? lim((k - ini) / Math.max(.1, fim - ini)) : 0;
    const x = para.length ? mist(de[0], num(para[0], de[0]), u) : de[0], z = para.length ? mist(de[1], num(para[1], de[1]), u) : de[1];
    // uma lista troca a ação dentro do plano: [["parado",0],["sorrir",0.6]]
    let faz = q.faz || 'parado', desde = 0, antes = null, desdeAntes = 0;
    if (Array.isArray(faz)) {
      const l = faz.map(a => (Array.isArray(a) ? a : [a, 0]));
      let i = 0; l.forEach((a, n) => { if (k >= num(a[1], 0)) i = n; });
      if (i) { antes = l[i - 1][0]; desdeAntes = num(l[i - 1][1], 0); }
      faz = l[i][0]; desde = num(l[i][1], 0);
    }
    const andando = para.length > 0 && u > 0 && u < 1;
    const opt = { andando, altura: num(q.altura, 1.6), ar: num(q.ar, 1) };
    let p = pose(faz, t, k - desde, opt);
    if (antes && k - desde < .22) p = misturar(pose(antes, t, k - desdeAntes, opt), p, suave((k - desde) / .22));
    let olha = q.olha;
    if (!Number.isFinite(+olha)) olha = andando && ANDANDO.has(faz) ? (num(para[0], 0) >= de[0] ? 70 : -70) : padraoOlha;
    return { x, z, y: num(q.y, 0), olha: +olha, faz, p, andando, escala: lim(num(q.escala, 1), .3, 2.2), fundo: !!q.fundo, t };
  }

  function exercito(w, ex, k) {
    if (!w.tropa) {
      const N = 48, r = sorte('tropa'), mk = (geo, cor) => { const m = new THREE.InstancedMesh(geo, toon(cor), N); m.castShadow = true; m.frustumCulled = false; w.cena.add(m); return m; };
      w.tropa = { N, r: Array.from({ length: N }, () => [r(), r(), r()]), partes: [[mk(capsula(.34, .8), '#7a2a30'), 0, 1.15, 0], [mk(esf(.27, 12, 10), '#e0a878'), 0, 2.05, 0], [mk(new THREE.SphereGeometry(.32, 12, 8, 0, Math.PI * 2, 0, 1.3), '#6a6a88'), 0, 2.1, 0], [mk(cil(.045, .045, 3, 6), '#6a4428'), .46, 1.7, .1], [mk(cone(.12, .45, 6), '#e8eefc'), .46, 3.4, .1], [mk(capsula(.15, .6), '#2a2030'), -.18, .45, 0], [mk(capsula(.15, .6), '#2a2030'), .18, .45, 0]] };
    }
    const T = w.tropa, m4 = new THREE.Matrix4(), base = new THREE.Object3D(), v = new THREE.Vector3();
    const modo = ex ? ex.modo : null;
    for (const [m] of T.partes) m.visible = !!modo;
    if (!modo) return;
    const z0 = num(ex.z, -8);
    for (let i = 0; i < T.N; i++) {
      const col = i % 8, lin = Math.floor(i / 8), [a, b, c] = T.r[i];
      base.position.set((col - 3.5) * 1.15 + (lin % 2) * .5 + (a - .5) * .3, 0, z0 - lin * 1.25); base.rotation.set(0, 0, 0); base.scale.setScalar(.92 + b * .14);
      let braco = 0;
      if (modo === 'marcha') { base.position.z += Math.min(3, k * .9) - 1.5; base.position.y = Math.abs(Math.sin(k * 6 + (lin % 2) * 1.57)) * .14; }
      else if (modo === 'ergue') braco = lim((k - a * .25) / .25) * .8;
      else if (modo === 'panico') { base.position.x += Math.sin(k * 9 + i) * .25 + (col < 4 ? -1 : 1) * k * (.7 + c); base.rotation.z = Math.sin(k * 12 + i * 2) * .25; base.position.y = Math.abs(Math.sin(k * 8 + i)) * .2; }
      else if (modo === 'queda') { const u = suave((k - a * .5) / .5); base.rotation.x = -u * 1.5; base.position.y = u * .3; }
      base.updateMatrix();
      T.partes.forEach(([m, x, y, z], n) => { v.set(x, y + (n === 3 || n === 4 ? braco : 0), z); m4.makeTranslation(v.x, v.y, v.z); m4.premultiply(base.matrix); m.setMatrixAt(i, m4); });
    }
    for (const [m] of T.partes) m.instanceMatrix.needsUpdate = true;
  }

  /* objetos de um plano */
  function objetos(w, plano, id, k, dur, t, maos, mostrar) {
    let l = w.planos.get(id);
    if (!l) {
      l = lst(plano.objetos).filter(obj).slice(0, 14).map(o => { const g = objeto(String(o.tipo || 'caixa'), o); w.cena.add(g); return { o, g }; });
      w.planos.set(id, l);
    }
    for (const { o, g } of l) {
      const mostra = num(o.mostra, 0), some = num(o.some, 1e9);
      g.visible = k >= mostra && k <= some;
      if (!g.visible) continue;
      let x = num(o.x, 0), y = num(o.y, 0), z = num(o.z, 0), s = lim(num(o.escala, 1), .1, 6);
      const rot = lst(o.rot), gira = lst(o.gira);
      if (lst(o.para).length) { const u = suave((k - num(o.comeca, 0)) / Math.max(.1, num(o.termina, dur) - num(o.comeca, 0))); x = mist(x, num(o.para[0], x), u); z = mist(z, num(o.para[1], z), u); }
      if (o.cresce !== undefined) s = mist(s, num(o.cresce, s), suave(k / dur));
      if (o.cai !== undefined) { const t0 = num(o.cai_em, .4), u = lim(1 - (t0 - k) / Math.min(.45, t0 || .01)); y += num(o.cai, 8) * (1 - u * u); }
      if (mostra > 0) s *= lim(.001 + suave((k - mostra) / .25));
      g.position.set(x, y, z); g.scale.setScalar(s);
      if (o.tipo === 'agua') g.scale.y = Math.min(s, 1.2); // água se espalha, não sobe
      g.rotation.set(rad(num(rot[0], 0) + num(gira[0], 0) * k), rad(num(rot[1], 0) + num(gira[1], 0) * k), rad(num(rot[2], 0) + num(gira[2], 0) * k));
      const mao = o.mao && maos[o.mao];
      if (mao) { g.position.copy(mao); g.position.y -= .1 * s; }
      if (o.enquadrar) mostrar.push({ x: g.position.x, z: g.position.z, y: 0, h: Math.min(6, g.position.y + 2 * s), l: 1.6 * s });
    }
  }

  /* efeitos em 3D: onda, poeira, pedrinhas, faíscas e clima */
  function particulas(w, id, criar) {
    let p = w.fx.get(id);
    if (!p) { p = criar(); w.cena.add(p); w.fx.set(id, p); }
    p.visible = true;
    return p;
  }
  function onda(w, id, k, x, z, s) {
    if (k < 0 || k > .6) return;
    const m = particulas(w, id, () => { const e = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 48), liso('#ffffff', { transparent: true, side: THREE.DoubleSide, depthWrite: false })); e.rotation.x = -Math.PI / 2; return e; });
    m.position.set(x, .06, z); m.scale.setScalar(.4 + k * 9 * s); m.material.opacity = 1 - k / .6;
  }
  function poeira(w, id, k, x, z, s, cor) {
    if (k < 0 || k > .9) return;
    const g = particulas(w, id, () => { const o = new THREE.Group(), r = sorte(id); const mat = new THREE.MeshToonMaterial({ color: cor || '#e8d0b8', transparent: true }); for (let i = 0; i < 14; i++) { const e = new THREE.Mesh(esf(.22 + r() * .2, 10, 8), mat); e.userData.v = [r() * 6.3, .6 + r(), r()]; o.add(e); } o.userData.mat = mat; return o; });
    g.position.set(x, 0, z);
    for (const e of g.children) { const [a, v, h] = e.userData.v, d = (1 - Math.exp(-k * 4)) * v * 1.9 * s; e.position.set(Math.cos(a) * d, .15 + h * k * 1.1, Math.sin(a) * d * .7); e.scale.setScalar(s * (.5 + k)); }
    g.userData.mat.opacity = lim(1.1 - k * 1.25);
  }
  function cacos(w, id, k, x, y, z, faisca) {
    if (k < 0 || k > 1) return;
    const g = particulas(w, id, () => { const o = new THREE.Group(), r = sorte(id); for (let i = 0; i < 18; i++) { const e = new THREE.Mesh(faisca ? new THREE.BoxGeometry(.05, .3, .05) : new THREE.DodecahedronGeometry(.09 + r() * .1), faisca ? liso(i % 2 ? '#ffe25a' : '#ff9a2a') : toon('#a89088')); e.userData.v = [(r() - .5) * 7, 1.5 + r() * 5, (r() - .5) * 4, r() * 9]; o.add(e); } return o; });
    g.position.set(x, y, z);
    for (const e of g.children) { const [vx, vy, vz, giro] = e.userData.v; e.position.set(vx * k, vy * k - 7 * k * k, vz * k); if (faisca) e.rotation.z = Math.atan2(-vx, vy - 14 * k); else e.rotation.set(giro * k, giro * k, 0); e.visible = e.position.y > -y; }
  }
  const CLIMA = { chuva: ['#a8c8ff', 420, 14, .03, .5], neve: ['#ffffff', 340, 1.4, .09, .09], petalas: ['#ffa8c8', 110, 1.1, .16, .1], folhas: ['#e8a03a', 90, 1.3, .18, .12], brasas: ['#ff8a2a', 130, -1.2, .08, .08], poeira: ['#f0d8b0', 130, .15, .06, .06] };
  function clima(w, tipo, t) {
    const [cor, n, vel, lx, ly] = CLIMA[tipo];
    const m = particulas(w, 'clima-' + tipo, () => { const r = sorte(tipo), e = new THREE.InstancedMesh(new THREE.PlaneGeometry(lx, ly), liso(cor, { side: THREE.DoubleSide, transparent: true, opacity: .9 }), n); e.userData.p = Array.from({ length: n }, () => [(r() - .5) * 18, r() * 10, -10 + r() * 16, r() * 6.3]); e.frustumCulled = false; return e; });
    const o = new THREE.Object3D();
    m.userData.p.forEach(([x, y, z, f], i) => { const yy = ((y - t * vel) % 10 + 10) % 10, leve = tipo !== 'chuva'; o.position.set(x + (leve ? Math.sin(t * 1.3 + f) * .45 : 0), yy, z); o.rotation.set(leve ? t * 2 + f : 0, leve ? t + f : 0, leve ? f : .1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
  }
  function passaros(w, k) {
    const g = particulas(w, 'passaros', () => { const o = new THREE.Group(), r = sorte('ave'); for (let i = 0; i < 7; i++) { const a = new THREE.Group(); for (const sd of [-1, 1]) { const asa = new THREE.Mesh(new THREE.BoxGeometry(.36, .03, .14), liso('#2a2040')); asa.position.x = sd * .17; const p = new THREE.Group(); p.add(asa); a.add(p); } a.userData.v = [r() * 3, r() * 1.6, r() * 2, r() * 6]; o.add(a); } return o; });
    for (const a of g.children) { const [x, y, z, f] = a.userData.v; a.position.set(-6 + x + k * 2.6, 5 + y + k * .4, -8 - z); a.children.forEach((p, i) => { p.rotation.z = (i ? 1 : -1) * Math.sin(k * 11 + f) * .6; }); }
  }

  /* ---------- câmera ---------- */
  function camera(plano, sujeitos, alvos, k, dur, t, aspecto, salao, n) {
    let c = plano.camera || 'aproximar';
    if (typeof c === 'string') c = { move: c };
    const u = suave(k / Math.max(.1, dur)), lin = lim(k / Math.max(.1, dur));
    if (Array.isArray(c.de) && Array.isArray(c.ate)) { const l = [c.olhar || [0, 1.5, 0], c.olharAte || c.olhar || [0, 1.5, 0]]; return { pos: c.de.map((v, i) => mist(num(v, 0), num(c.ate[i], 0), u)), alvo: l[0].map((v, i) => mist(num(v, 0), num(l[1][i], 0), u)), fov: num(c.fov, 36) }; }
    const move = CAMERAS.includes(c.move) ? c.move : 'aproximar';
    const fov = lim(num(c.fov, 38), 20, 70), tv = Math.tan(rad(fov / 2)), th = tv * aspecto;
    let lista = sujeitos;
    if (typeof c.em === 'string' && alvos[c.em]) lista = [alvos[c.em]];
    else if (c.em === 'elenco' && alvos.elenco0) lista = sujeitos.filter(s => s !== alvos.heroi);
    else if (Array.isArray(c.em)) lista = [{ x: num(c.em[0], 0), y: num(c.em[1], 0), z: num(c.em[2], 0), h: 1.5, l: 2 }];
    if (!lista.length) lista = [{ x: 0, y: 0, z: 0, h: 3, l: 2.4 }];
    const x0 = Math.min(...lista.map(s => s.x - s.l / 2)), x1 = Math.max(...lista.map(s => s.x + s.l / 2));
    let base = Math.min(...lista.map(s => s.y)), topo = Math.max(...lista.map(s => s.y + s.h));
    const z = lista.reduce((a, s) => a + s.z, 0) / lista.length;
    let cx = (x0 + x1) / 2, L = x1 - x0, H = topo - base, fH = .55, fL = .93, yaw = num(c.lado, 0), pitch = 3, zoom = lim(num(c.distancia, 1), .4, 3);
    if (move === 'perto') { const s = lista[0]; H = s.h * .46; base = s.y + s.h * .56; L = s.l * .8; cx = s.x; fH = .34; fL = .8; }
    let d = Math.max(H / (2 * tv * fH), L / (2 * th * fL), 4);
    let cy = base + H * .5;
    switch (move) {
      case 'aproximar': d *= mist(1.14, .94, u); break;
      case 'afastar': d *= mist(.9, 1.2, u); break;
      case 'orbitaE': yaw += mist(28, -8, lin); d *= 1.02; break;
      case 'orbitaD': yaw += mist(-28, 8, lin); d *= 1.02; break;
      case 'deriva': yaw += mist(-9, 9, lin); break;
      case 'baixo': pitch = -9; yaw += mist(10, -4, u); d *= mist(1.05, .95, u); break;
      case 'heroico': pitch = -12; d *= mist(1.2, .92, u); break;
      case 'subir': pitch = mist(-6, 24, u); d *= mist(.95, 1.25, u); break;
      case 'cair': pitch = mist(34, 6, u); d *= mist(1.25, 1, u); break;
      case 'cima': pitch = 42; d *= mist(1.15, 1.02, u); break;
      case 'aberto': pitch = 12; d *= mist(1.75, 1.55, u); break;
      case 'epico': pitch = mist(3, 16, u); d *= mist(1.3, 2.1, u); yaw += mist(-14, 6, u); break;
      case 'acompanhar': yaw += 24; d *= 1.08; break;
      case 'perto': yaw += mist(-7, 5, lin); d *= mist(1.08, .94, u); pitch = 3; break;
      case 'revelar': d *= mist(.85, 2.3, u); pitch = mist(2, 20, u); break;
      case 'atras': yaw += 158; pitch = 9; d *= 1.05; break;
      case 'lado': yaw += mist(58, 68, lin); d *= 1.08; break;
      case 'girar': yaw += mist(-55, 55, u); break;
    }
    d *= zoom;
    // cada plano entra de um ângulo, com um "tranco" que desacelera
    const lado = n % 2 ? -1 : 1, entra = Math.exp(-k * 8);
    if (!['orbitaE', 'orbitaD', 'lado', 'atras', 'girar', 'deriva'].includes(move)) yaw += [0, -16, 12, -8, 18, -11][n % 6];
    d *= 1 + .2 * entra; yaw += 9 * entra * lado;
    const meio = [cx, cy + tv * d * .07, z];
    const cp = Math.cos(rad(pitch));
    const pos = [meio[0] + Math.sin(rad(yaw)) * cp * d, Math.max(.3, meio[1] + Math.sin(rad(pitch)) * d), meio[2] + Math.cos(rad(yaw)) * cp * d];
    pos[0] = lim(pos[0], salao ? -4.3 : -6.2, salao ? 4.3 : 6.2); if (salao) pos[1] = Math.min(pos[1], 9);
    return { pos, alvo: meio, fov };
  }

  function preparar(cfg) {
    CFG = cfg;
    if (!ren) return;
    for (const p of cfg.planos) mundo(p.mundo, p.hora);
  }

  function quadro(cfg, t, W, H) {
    if (!ren) {
      ren = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); ren.setPixelRatio(1);
      ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.NoToneMapping;
      ren.domElement.addEventListener('webglcontextlost', () => { ren.dispose(); ren = null; tam = ''; alvoRT = fim = null; mundos.clear(); });
    }
    if (tam !== W + 'x' + H) { tam = W + 'x' + H; ren.setSize(W, H, false); acabamento(W, H); }
    if (CFG !== cfg) { for (const w of mundos.values()) soltar(w.cena); mundos.clear(); CFG = cfg; }
    const planos = cfg.planos;
    let i = 0; while (i < planos.length - 1 && t >= planos[i + 1].t0) i++;
    const P = planos[i], k = Math.max(0, t - P.t0), dur = Math.max(.2, P.t1 - P.t0);
    const w = mundo(P.mundo, P.hora);
    for (const a of w.atores.values()) { a.usado = false; a.root.visible = false; }
    for (const l of w.planos.values()) for (const e of l) e.g.visible = false;
    for (const f of w.fx.values()) f.visible = false;

    const sujeitos = [], alvos = {}, maos = {}, golpes = lst(P.golpes).map(g => num(g, 0)), pancadas = [];
    let h = P.heroi ? { ...P.heroi } : null, elenco = lst(P.elenco).filter(obj).slice(0, 5), luta = null;
    if (P.luta && LUTAS[P.luta.golpe]) {
      const L = LUTAS[P.luta.golpe], tau = t - num(P.luta.em, P.t0 + L.antes), r = L.passo(tau);
      const quem = GENTE[P.luta.inimigo] ? P.luta.inimigo : L.inimigo;
      luta = { L, tau, r, quem };
      h = { ...(h || {}), x: r.h.x, z: 0, y: r.h.y || 0, olha: r.h.olha, pronta: r.h };
      elenco = [{ quem, x: r.f.x, z: 0, y: r.f.y || 0, olha: r.f.olha, pronta: r.f }, ...elenco.slice(0, 2)];
      for (const g of L.golpes) pancadas.push({ k: tau - g, x: .2, y: 2.1, z: .3 });
    }
    const mostrarAtor = (b, st, nome) => {
      aplicar(b, st.p, st);
      // estica e assenta quando o plano entra
      const mola = 1 + .09 * Math.exp(-k * 6) * Math.sin(k * 22); b.root.scale.y *= mola; b.root.scale.x /= Math.sqrt(mola);
      if (!st.fundo) { const s = st.escala * b.esc, deitado = st.p.deita > .5 || Math.abs(st.p.rot) > 1, chapeu = b.sobre || 0; const suj = { x: st.x, z: st.z, y: st.y + Math.max(0, st.p.y) * s, h: (deitado ? 1.4 : b.alto + chapeu + Math.min(0, st.p.y)) * s, l: (deitado ? 2.8 : 1.7) * s }; sujeitos.push(suj); alvos[nome] = suj; }
    };
    const resolver = (q, padrao) => {
      if (!q.pronta) return estado(q, k, dur, t, padrao);
      const r = q.pronta;
      return { x: r.x, z: num(q.z, 0), y: r.y || 0, olha: r.olha, p: pose(r.faz, t, Math.max(0, r.k), {}), gira: r.gira || 0, escala: 1, t };
    };

    let hb = null;
    if (h) {
      hb = ator(w, 'heroi', heroi);
      const st = resolver(h, 0);
      const fardo = lst(h.fardo !== undefined ? h.fardo : cfg.fardo).map(String);
      fardar(hb, fardo);
      hb.sobre = fardo.some(f => f === 'balde' || f === 'chapeu') ? .42 : 0;
      mostrarAtor(hb, st, 'heroi');
      const piscar = (t % 3.3) > 3.18, boca = Math.abs(Math.sin(t * 11));
      drawFace(hb, { mood: h.humor || st.p.humor, falando: st.p.fala, boca: st.p.fala ? .5 + boca * .5 : 0, piscar, olhar: 0, choro: st.p.humor === 'cry', tempo: t, fechado: fardo.includes('venda'), pele: '#ffd9b3' }, true);
    }
    const nomes = {};
    elenco.forEach((q, n) => {
      const quem = GENTE[q.quem] ? q.quem : 'aldeao', id = quem + '|' + JSON.stringify(q.visual || 0) + '|' + (nomes[quem] = (nomes[quem] || 0) + 1);
      const b = ator(w, id, () => { const x = pessoa(quem, q.visual); x.arma && (x.armaPosta = x.arma); return x; });
      const st = resolver(q, num(q.x, 0) > .6 ? -18 : num(q.x, 0) < -.6 ? 18 : 0);
      if (q.olha === 'heroi' && h) st.olha = num(h.x, 0) < st.x ? -68 : 68;
      if (b.arma) b.arma.visible = q.arma !== false;
      mostrarAtor(b, st, 'elenco' + n);
      b.cara(st.p.humor === 'happy' ? 'smile' : st.p.humor, st.p.fala && Math.sin(t * 16) > -.2, (t + n * 1.3) % 3.7 > 3.58);
      if (luta && n === 0 && luta.L.escudo) { if (!b.escudo) { b.escudo = arma('escudo'); b.arms[0].hand.add(b.escudo); } b.escudo.visible = true; } else if (b.escudo) b.escudo.visible = false;
    });
    w.cena.updateMatrixWorld();
    if (hb && h) { maos.heroiD = hb.arms[1].hand.getWorldPosition(new THREE.Vector3()); maos.heroiE = hb.arms[0].hand.getWorldPosition(new THREE.Vector3()); maos.heroiDuas = maos.heroiD.clone().add(maos.heroiE).multiplyScalar(.5); maos.heroiCabeca = hb.head.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, .7, 0)); }
    objetos(w, P, 'p' + i, k, dur, t, maos, sujeitos);
    if (luta && luta.r.flecha) { const f = particulas(w, 'flecha', () => { const g = new THREE.Group(), a = arma('flecha'); a.rotation.z = Math.PI / 2; g.add(a); return g; }); f.position.set(luta.r.flecha.x + .9, luta.r.flecha.y, .3); }
    exercito(w, obj(P.exercito) ? P.exercito : P.exercito ? { modo: String(P.exercito) } : null, k);

    // efeitos
    const tremores = [];
    lst(P.fx).forEach((f, n) => {
      const o = typeof f === 'string' ? { tipo: f } : f || {}, kk = k - num(o.em, 0), id = 'f' + i + '-' + n, s = num(o.tamanho, 1), x = num(o.x, 0), z = num(o.z, 0);
      if (CLIMA[o.tipo]) clima(w, o.tipo, t);
      else if (o.tipo === 'poeira-chao') poeira(w, id, kk, x, z, s);
      else if (o.tipo === 'onda') { onda(w, id, kk, x, z, s); poeira(w, id + 'p', kk, x, z, s * .8); tremores.push(kk); }
      else if (o.tipo === 'pedras') cacos(w, id, kk, x, .3, z, false);
      else if (o.tipo === 'faiscas') cacos(w, id, kk, x, num(o.y, 2), z, true);
      else if (o.tipo === 'passaros') passaros(w, k);
      else if (o.tipo === 'tremor') tremores.push(kk);
    });
    golpes.forEach(g => pancadas.push({ k: k - g, x: (h ? num(h.x, 0) : 0) + .9, y: 1.9, z: .4 }));
    lst(P.objetos).forEach((o, n) => { if (obj(o) && o.cai !== undefined) { const kk = k - num(o.cai_em, .4); poeira(w, 'q' + i + n, kk, num(o.x, 0), num(o.z, 0), num(o.escala, 1) * 1.2); tremores.push(kk); } });
    pancadas.forEach((g, n) => { onda(w, 'g' + i + n, g.k, g.x, g.z, .7); cacos(w, 's' + i + n, g.k, g.x, g.y, g.z, true); poeira(w, 'd' + i + n, g.k, g.x, g.z, .8); tremores.push(g.k); });

    const cam = camera(P, sujeitos, alvos, k, dur, t, W / H, P.mundo === 'salao', i);
    if (luta && !P.camera) { cam.pos[2] += 0; }
    let tremor = 0;
    for (const x of tremores) if (x >= 0 && x < .4) tremor = Math.max(tremor, 1 - x / .4);
    const C = new THREE.PerspectiveCamera(cam.fov, W / H, .1, 160);
    C.position.set(cam.pos[0] + Math.sin(t * 71) * tremor * .2, cam.pos[1] + Math.cos(t * 59) * tremor * .2, cam.pos[2]);
    C.lookAt(...cam.alvo);
    const forte = luta || golpes.length || lst(P.fx).some(f => /tremor|onda|riscos|foco/.test((f && f.tipo) || f));
    C.rotateZ(rad((forte ? 5 : 0) * (i % 2 ? -1 : 1))); C.rotation.z += Math.sin(t * 47) * tremor * .02;
    const min = Math.min(W, H) / 1080, foco = Math.hypot(C.position.x - cam.alvo[0], C.position.y - cam.alvo[1], C.position.z - cam.alvo[2]);
    fim.uniforms.foco.value = foco; fim.uniforms.forca.value = 90 * min * .45 * foco / 4; fim.uniforms.raio.value = 12 * min * .45; fim.uniforms.traco.value = Math.max(1, 1.2 * min);
    ren.setRenderTarget(alvoRT); ren.render(w.cena, C); ren.setRenderTarget(null); ren.render(cenaFim, camFim);
    C.updateMatrixWorld();
    const v = new THREE.Vector3(), proj = (x, y, z) => { v.set(x, y, z).project(C); return [(v.x + 1) / 2, (1 - v.y) / 2]; };
    return { canvas: ren.domElement, plano: i, golpes: pancadas.filter(g => g.k >= 0 && g.k < .3).map(g => ({ k: g.k, p: proj(g.x, g.y, g.z) })) };
  }

  return { quadro, preparar, MUNDOS, HORARIOS, CAMERAS, ATOS: NOMES_ATOS, LUTAS: Object.fromEntries(NOMES_LUTAS.map(n => [n, { antes: LUTAS[n].antes, depois: LUTAS[n].depois }])), PERSONAGENS: Object.keys(GENTE), FARDOS, OBJETOS };
}
