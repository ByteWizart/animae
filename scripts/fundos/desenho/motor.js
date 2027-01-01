// Modo "Desenho 3D": personagens 2D de cabeça redonda dentro de um mundo 3D com contorno a nanquim e foco de lente.
// Tudo depende só do instante t, para o vídeo sair igual quadro a quadro.
import { THREE, montarMundo, MUNDOS, HORAS, FECHADOS, sorte, tela, lim } from './mundo.js';
import { criarObjeto, OBJETOS } from './objetos.js';
import { desenhar, PAPEIS, NOMES, POSES, ROSTOS } from './elenco.js';

export const CAMERAS = ['perto', 'medio', 'dois', 'aberto', 'detalhe', 'baixo', 'alto', 'aproximar', 'afastar', 'passeio', 'girar', 'revelar'];
export const EFEITOS = ['zzz', 'exclamacao', 'interrogacao', 'coracoes', 'confete', 'moedas', 'chuva', 'neve', 'poeira', 'brilho', 'explosao', 'tremor'];
const lst = v => (Array.isArray(v) ? v : []);
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);
const mist = (a, b, p) => a + (b - a) * p;
const suave = p => { p = lim(p); return p * p * p * (p * (p * 6 - 15) + 10); };
const rad = d => d * Math.PI / 180;
const salta = p => { p = lim(p); const c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };
const U = .00225; // metros por unidade do desenho (o cartão tem 600 x 1000 unidades)

/* ---------- acabamento: traço a nanquim (pelas quinas de profundidade) e desfoque de lente ---------- */
export const ACABA = {
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tCor, tFundo; uniform vec2 px; uniform float perto, longe, foco, forca, raio, traco;
    varying vec2 vUv;
    float inv(vec2 uv){ float d = texture2D(tFundo, uv).x; return 1.0/perto - d*(1.0/perto - 1.0/longe); }
    float coc(float w){ return clamp(abs(w - 1.0/foco) * forca, 0.0, raio); }
    void main(){
      float c = inv(vUv);
      vec2 o = px * traco;
      float soma = inv(vUv + vec2(o.x,0.0)) + inv(vUv - vec2(o.x,0.0)) + inv(vUv + vec2(0.0,o.y)) + inv(vUv - vec2(0.0,o.y));
      float l = (4.0*c - soma) / max(c, 1e-5);
      float tinta = max(smoothstep(0.0007, 0.0028, l), 0.75*smoothstep(0.0018, 0.006, -l) * (1.0 - smoothstep(0.03, 0.08, -l)));
      tinta *= 1.0 - smoothstep(45.0, 110.0, 1.0/max(c, 1e-5));
      float r = coc(c);
      vec3 cor = texture2D(tCor, vUv).rgb;
      if (r > 0.8) {
        vec3 ac = cor; float peso = 1.0;
        for (int i = 1; i < 36; i++) {
          float f = float(i), d = sqrt(f / 36.0) * r, a = f * 2.399963;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * d * px;
          float w = inv(uv), k = smoothstep(d - 1.5, d + 0.5, w > c * 1.05 ? min(coc(w), r) : r);
          ac += texture2D(tCor, uv).rgb * k; peso += k;
        }
        cor = ac / peso;
      }
      cor = mix(cor, vec3(0.018, 0.008, 0.022), tinta * 0.92 * (1.0 - smoothstep(1.0, 6.0, r)));
      float lum = dot(cor, vec3(0.2126, 0.7152, 0.0722));
      cor = mix(vec3(lum), cor, 1.2);
      // luz quente, sombra azulada e um pouco mais de contraste
      cor *= mix(vec3(0.93, 0.95, 1.12), vec3(1.07, 1.02, 0.94), smoothstep(0.04, 0.5, lum));
      cor = mix(cor, cor * cor * (3.0 - 2.0 * min(cor, 1.0)), 0.16);
      gl_FragColor = vec4(cor, 1.0);
      #include <colorspace_fragment>
    }`,
};

export function desenho() {
  let ren = null, alvo = null, tam = '', CFG = null, cenaFim = null, camFim = null, matFim = null;
  const mundos = new Map();

  function montar(W, H) {
    if (!ren) {
      ren = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }); ren.setPixelRatio(1);
      ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap; ren.toneMapping = THREE.NoToneMapping;
      ren.domElement.addEventListener('webglcontextlost', () => { ren.dispose(); ren = null; tam = ''; mundos.clear(); });
      matFim = new THREE.ShaderMaterial({ ...ACABA, depthTest: false, depthWrite: false, uniforms: { tCor: { value: null }, tFundo: { value: null }, px: { value: new THREE.Vector2() }, perto: { value: .25 }, longe: { value: 320 }, foco: { value: 5 }, forca: { value: 0 }, raio: { value: 0 }, traco: { value: 1 } } });
      cenaFim = new THREE.Scene(); cenaFim.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matFim)); camFim = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    }
    if (tam !== W + 'x' + H) {
      tam = W + 'x' + H; ren.setSize(W, H, false);
      if (alvo) alvo.dispose();
      alvo = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
    }
  }

  function mundo(nome, hora) {
    const k = nome + '|' + hora;
    let w = mundos.get(k);
    if (w) return w;
    if (mundos.size >= 6) { const [velho] = mundos.keys(); soltar(mundos.get(velho)); mundos.delete(velho); }
    w = montarMundo(nome, hora);
    w.atores = new Map(); w.objetos = new Map(); w.fx = new Map();
    mundos.set(k, w);
    return w;
  }
  function soltar(w) {
    w.cena.traverse(e => { if (e.geometry) e.geometry.dispose(); });
    for (const a of w.atores.values()) { a.textura.dispose(); a.carta.material.dispose(); }
    if (w.cena.background && w.cena.background.dispose) w.cena.background.dispose();
  }

  /* ---------- personagens (cartões que olham para a câmera) ---------- */
  function ator(w, id, papel, escala) {
    let a = w.atores.get(id);
    if (a && a.escala === escala) return a;
    const lona = document.createElement('canvas'); lona.width = 600 * escala; lona.height = 1000 * escala;
    const textura = new THREE.CanvasTexture(lona); textura.colorSpace = THREE.SRGBColorSpace; textura.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(600 * U, 1000 * U); geo.translate(0, (500 - 25) * U, 0);
    const carta = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textura, alphaTest: .5, side: THREE.DoubleSide, color: w.hora.carta, toneMapped: false }));
    carta.material.alphaToCoverage = true;
    carta.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: textura, alphaTest: .5 });
    carta.castShadow = true;
    const sombra = new THREE.Mesh(new THREE.CircleGeometry(.42, 24), new THREE.MeshBasicMaterial({ color: '#140a20', transparent: true, opacity: .32, depthWrite: false }));
    sombra.rotation.x = -Math.PI / 2; sombra.scale.y = .55;
    const g = new THREE.Group(); g.add(carta, sombra); w.cena.add(g);
    a = { g, carta, sombra, lona, textura, chave: '', escala, papel };
    w.atores.set(id, a);
    return a;
  }

  function estadoAtor(e, i, n, k, dur, t) {
    const papel = PAPEIS[e.quem] ? e.quem : 'povo', P = PAPEIS[papel];
    let x = lim(num(e.x, n === 1 ? 0 : (i - (n - 1) / 2) * 1.15), -4, 4), z = lim(num(e.z, 0), -9, 3);
    let andando = false, fase = 0, dx = 0;
    if (Array.isArray(e.para)) {
      const px = lim(num(e.para[0], x), -4, 4), pz = lim(num(e.para[1], z), -9, 3), dist = Math.hypot(px - x, pz - z);
      if (dist > .05) { const tv = Math.min(dur * .92, dist / 1.05), u = lim(k / tv); andando = u < 1; fase = (dist * u / .85) % 1; dx = px - x; x = mist(x, px, u); z = mist(z, pz, u); }
    }
    const vira = e.olha === 'esq' ? -1 : e.olha === 'dir' ? 1 : andando ? Math.sign(dx) : 0;
    const semente = P.seed || 1;
    return {
      papel, x, z, y: num(e.y, 0), escala: lim(num(e.escala, 1), .3, 2.2),
      est: {
        pose: POSES.includes(e.pose) ? e.pose : 'parado', rosto: ROSTOS[e.rosto] ? e.rosto : 'normal', vira, olhar: vira * .8, lado: vira || (x > .05 ? -1 : 1),
        andando, fase: andando ? Math.round(fase * 20) / 20 : 0, piscar: (t + semente * .37) % 3.4 > 3.28, onda: e.pose === 'acenar' ? Math.round(Math.sin(t * 9) * 4) / 4 : 0,
      },
      semente,
    };
  }
  const alturaDe = papel => (PAPEIS[papel].o.build === 'kid' ? 1.45 : ['curioso'].includes(papel) ? 2.12 : PAPEIS[papel].o.hat === 'tophat' || PAPEIS[papel].chapeu ? 2.05 : 1.85);

  /* ---------- efeitos ---------- */
  const simbolos = new Map();
  function simbolo(ch, cor) {
    const k = ch + cor;
    let t = simbolos.get(k);
    if (!t) { t = tela(128, 128, g => { g.font = '900 100px "Arial Black",Impact,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16; g.strokeStyle = '#241726'; g.strokeText(ch, 64, 70); g.fillStyle = cor; g.fillText(ch, 64, 70); }); simbolos.set(k, t); }
    return t;
  }
  function grupoFx(w, id, criar) { let g = w.fx.get(id); if (!g) { g = criar(); w.cena.add(g); w.fx.set(id, g); } g.visible = true; return g; }
  const sprites = (w, id, ch, cor, n) => grupoFx(w, id, () => { const g = new THREE.Group(); for (let i = 0; i < n; i++) g.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: simbolo(ch, cor), alphaTest: .5, fog: false }))); return g; });
  function chuvaDe(w, id, n, geo, cores, vel, balanco, gira, t) {
    const g = grupoFx(w, id, () => {
      const s = sorte(id), grupo = new THREE.Group(), mats = cores.map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false }));
      for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo(), mats[i % mats.length]); m.userData.p = [(s() - .5) * 9, s() * 7, -4 + s() * 6, s() * 7]; grupo.add(m); }
      return grupo;
    });
    for (const m of g.children) {
      const [x, y, z, f] = m.userData.p;
      m.position.set(x + Math.sin(t * 2 + f) * balanco, ((y - t * vel * (.8 + f / 18)) % 7 + 7) % 7, z);
      if (gira) m.rotation.set(t * 3 + f, t * 2 + f * 2, f);
    }
  }
  function efeitos(w, lista, alvoFx, k, t) {
    const topo = alvoFx.y + alvoFx.h;
    for (const f of lista) {
      const tipo = f.tipo, ini = num(f.em, 0), kk = k - ini;
      if (kk < 0) continue;
      if (tipo === 'zzz') { const g = sprites(w, 'zzz', 'Z', '#ffffff', 3); g.children.forEach((s, i) => { const u = (kk * .55 + i / 3) % 1; s.position.set(alvoFx.x + .42 + u * .35 + Math.sin(u * 6) * .08, topo - .35 + u * .75, alvoFx.z + .12); s.scale.setScalar(.14 + u * .2); }); }
      else if (tipo === 'exclamacao' || tipo === 'interrogacao') { const s = sprites(w, tipo, tipo === 'exclamacao' ? '!' : '?', '#ffd23f', 1).children[0]; const e = Math.max(.01, salta(kk / .3)); s.position.set(alvoFx.x + .48, topo - .12 + Math.sin(t * 5) * .03, alvoFx.z + .1); s.scale.setScalar(.5 * e); }
      else if (tipo === 'coracoes') { const g = sprites(w, 'coracoes', '♥', '#ff5d7a', 5); g.children.forEach((s, i) => { const u = (kk * .5 + i / 5) % 1; s.position.set(alvoFx.x + Math.sin(i * 2.3 + u * 3) * .55, alvoFx.y + alvoFx.h * .55 + u * 1.1, alvoFx.z + .15); s.scale.setScalar(.12 + .14 * Math.sin(u * 3.14)); }); }
      else if (tipo === 'brilho') { const g = sprites(w, 'brilho', '✦', '#fff3a0', 7); g.children.forEach((s, i) => { const a = i * 2.39, u = (t * .8 + i * .29) % 1; s.position.set(alvoFx.x + Math.cos(a) * alvoFx.l * .55, alvoFx.y + alvoFx.h * (.25 + .75 * ((i * .37) % 1)), alvoFx.z + .25 + Math.sin(a) * .1); s.scale.setScalar(Math.sin(u * Math.PI) * .3 + .001); }); }
      else if (tipo === 'confete') chuvaDe(w, 'confete', 90, () => new THREE.PlaneGeometry(.09, .13), ['#ff5d7a', '#ffd23f', '#37e0ff', '#7ee07a', '#b48aff'], 1.1, .25, true, t);
      else if (tipo === 'moedas') chuvaDe(w, 'moedas', 50, () => new THREE.CircleGeometry(.07, 14), ['#f4c542', '#ffd96a'], 2.6, .05, true, t);
      else if (tipo === 'chuva') chuvaDe(w, 'chuva', 320, () => new THREE.PlaneGeometry(.012, .36), ['#bfd8ff'], 9, 0, false, t);
      else if (tipo === 'neve') chuvaDe(w, 'neve', 220, () => new THREE.CircleGeometry(.03, 7), ['#ffffff'], .8, .3, false, t);
      else if (tipo === 'poeira' || tipo === 'explosao') {
        const forte = tipo === 'explosao', g = grupoFx(w, tipo, () => { const s = sorte(tipo), gr = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: forte ? '#ffc46a' : '#efe2cc', toneMapped: false }); for (let i = 0; i < 16; i++) { const e = new THREE.Mesh(new THREE.SphereGeometry(.14, 10, 8), m); e.userData.v = [i / 16 * 6.283 + s(), .6 + s(), s()]; gr.add(e); } return gr; });
        g.position.set(alvoFx.x, alvoFx.y, alvoFx.z); g.visible = kk < 1;
        for (const e of g.children) { const [a, v, h] = e.userData.v, d = (1 - Math.exp(-kk * 4)) * v * (forte ? 1.9 : .9); e.position.set(Math.cos(a) * d, .12 + h * (forte ? 1.6 : .5) * kk, Math.sin(a) * d * .6 + .2); e.scale.setScalar(Math.max(.001, (forte ? 1.3 : 1.2) * (1 - kk) * (.5 + h))); }
      }
    }
  }

  /* ---------- câmera ---------- */
  function camera(P, i, atores, objetos, k, dur, aspecto) {
    const nome = CAMERAS.includes(P.camera) ? P.camera : i === 0 ? 'perto' : ['medio', 'aberto', 'perto', 'dois'][i % 4];
    const u = suave(k / dur), lin = lim(k / dur);
    const achar = f => {
      let m = /^(elenco|objeto)(\d)$/.exec(f || '');
      if (m) return (m[1] === 'elenco' ? atores : objetos)[+m[2]];
      return atores.find(a => a.nome === f) || objetos.find(a => a.nome === f);
    };
    // em "medio" e "dois" os objetos que estão junto do elenco também cabem no quadro
    const perto = atores.length ? objetos.filter(o => o.h > .5 && atores.some(a => Math.abs(a.z - o.z) < 1.4 && Math.abs(a.x - o.x) < 2.2)) : [];
    const foco = achar(P.foco), todos = atores.length ? [...atores, ...perto] : objetos;
    const vert = aspecto < 1, fov = vert ? 40 : 32, tv = Math.tan(rad(fov / 2)), th = tv * aspecto;
    let lista = foco ? [foco] : todos.length ? todos : [{ x: 0, y: 0, z: 0, h: 2, l: 2 }];
    let fH = .58, fL = .92, yaw = 0, pitch = 2, mult = 1, corte = null;
    if (nome === 'perto') { const s = foco || atores[0] || lista[0]; lista = [s]; corte = [.44, .98]; fH = .56; fL = .92; }
    else if (nome === 'detalhe') { lista = [foco || objetos[0] || lista[0]]; fH = .46; fL = .8; pitch = 12; }
    else if (nome === 'medio') { fH = .6; fL = .94; }
    else if (nome === 'dois') { lista = todos.length ? todos : lista; fH = .6; fL = .94; }
    else if (nome === 'aberto') { lista = [...atores, ...objetos, ...(atores.length + objetos.length ? [] : lista)]; fH = .3; fL = .72; pitch = 11; }
    else if (nome === 'baixo') { pitch = -10; fH = .55; }
    else if (nome === 'alto') { pitch = 30; fH = .4; }
    let x0 = Math.min(...lista.map(s => s.x - s.l / 2)), x1 = Math.max(...lista.map(s => s.x + s.l / 2));
    let base = Math.min(...lista.map(s => s.y)), topo = Math.max(...lista.map(s => s.y + s.h));
    if (corte) { const h = topo - base; topo = base + h * corte[1]; base += h * corte[0]; const cx = (x0 + x1) / 2; x0 = cx - .42; x1 = cx + .42; }
    const z = lista.reduce((a, s) => a + s.z, 0) / lista.length;
    let cx = (x0 + x1) / 2;
    let d = Math.max((topo - base) / (2 * tv * fH), (x1 - x0) / (2 * th * fL), 2.2);
    if (nome === 'aproximar') mult = mist(1.45, .9, u);
    else if (nome === 'afastar') mult = mist(.8, 1.45, u);
    else if (nome === 'revelar') { mult = mist(.6, 1.6, u); pitch = mist(2, 14, u); }
    else if (nome === 'passeio') { cx += mist(-.9, .9, u); yaw = mist(-7, 7, lin); mult = 1.1; }
    else if (nome === 'girar') yaw = mist(-24, 24, u);
    else { mult = mist(1.035, .965, lin); yaw = mist(-2.5, 2.5, lin) * (i % 2 ? -1 : 1); } // nunca fica parada
    d *= mult * lim(num(P.distancia, 1), .5, 2.5);
    // cada plano entra de um ângulo, com um "tranco" que desacelera; nos momentos fortes a câmera inclina
    const lado = i % 2 ? -1 : 1, entra = Math.exp(-k * 8);
    if (nome !== 'girar' && nome !== 'passeio') yaw += [0, -17, 13, -8, 19, -12][i % 6];
    d *= 1 + .2 * entra; yaw += 9 * entra * lado;
    const forte = nome === 'baixo' || lst(P.fx).some(f => /explosao|tremor|riscos/.test(f && f.tipo || f)) || lst(P.elenco).some(e => e && (e.rosto === 'chocado' || e.pose === 'caindo'));
    const roll = rad((forte ? 6 : nome === 'perto' || nome === 'detalhe' ? 2.2 : 0) * lado);
    const meio = [cx, (base + topo) / 2 - tv * d * .02, z], cp = Math.cos(rad(pitch));
    const pos = [meio[0] + Math.sin(rad(yaw)) * cp * d, Math.max(.25, meio[1] + Math.sin(rad(pitch)) * d), meio[2] + Math.cos(rad(yaw)) * cp * d];
    pos[0] = lim(pos[0], -5.6, 5.6);
    const foca = lista[0];
    return { pos, meio, fov, roll, nome, foco: Math.hypot(pos[0] - (nome === 'aberto' ? meio[0] : foca.x), pos[2] - (nome === 'aberto' ? meio[2] : foca.z)), desfoque: nome === 'aberto' || nome === 'revelar' ? .25 : nome === 'perto' || nome === 'detalhe' ? .85 : .38, alvoFx: foco || atores[0] || objetos[0] || { x: 0, y: 0, z: 0, h: 1.8, l: 1 } };
  }

  function quadro(cfg, t, W, H) {
    montar(W, H);
    if (CFG !== cfg) { for (const w of mundos.values()) soltar(w); mundos.clear(); CFG = cfg; }
    const planos = cfg.planos;
    let i = 0; while (i < planos.length - 1 && t >= planos[i + 1].t0) i++;
    const P = planos[i], k = Math.max(0, t - P.t0), dur = Math.max(.3, P.t1 - P.t0);
    const nome = MUNDOS.includes(P.mundo) ? P.mundo : 'vila', hora = HORAS[P.hora] ? P.hora : 'dia';
    const w = mundo(nome, hora);
    for (const a of w.atores.values()) a.g.visible = false;
    for (const o of w.objetos.values()) o.g.visible = false;
    for (const f of w.fx.values()) f.visible = false;

    const elenco = lst(P.elenco).filter(obj).slice(0, 5), atores = [], cartas = [], objetos = [];
    const escala = Math.max(W, H) >= 1600 ? 2 : 1.5, usados = {};
    elenco.forEach((e, n) => {
      const s = estadoAtor(e, n, elenco.length, k, dur, t);
      const id = s.papel + (usados[s.papel] = (usados[s.papel] || 0) + 1);
      const a = ator(w, id, s.papel, escala);
      const chave = JSON.stringify(s.est);
      if (chave !== a.chave) { desenhar(a.lona.getContext('2d'), escala, s.papel, s.est); a.textura.needsUpdate = true; a.chave = chave; }
      const respira = 1 + .012 * Math.sin(t * 2.4 + s.semente);
      // o boneco "estica e assenta" quando o plano entra, pula quando comemora ou se assusta e balança o corpo
      const mola = 1 + .11 * Math.exp(-k * 6) * Math.sin(k * 22 + n), pulo = s.est.pose === 'comemorar' ? Math.abs(Math.sin(k * 7 + n)) * .16 : s.est.rosto === 'chocado' && k < .5 ? Math.sin(k * 6.283) * .2 : 0;
      a.g.visible = true; a.g.position.set(s.x, s.y + pulo, s.z);
      a.carta.scale.set(s.escala / Math.sqrt(respira * mola), s.escala * respira * mola, 1);
      a.carta.rotation.z = Math.sin(t * 1.7 + s.semente) * .022;
      a.sombra.position.set(0, .008 - s.y - pulo, 0); a.sombra.scale.set(s.escala, .55 * s.escala, 1);
      cartas.push(a);
      atores.push({ nome: s.papel, x: s.x, y: s.y, z: s.z, h: alturaDe(s.papel) * s.escala, l: .92 * s.escala });
    });
    const vistos = {}, anims = [];
    lst(P.objetos).filter(obj).slice(0, 8).forEach((o, n) => {
      const tipo = OBJETOS.includes(o.tipo) ? o.tipo : 'caixa';
      const chave = tipo + '|' + (o.texto || ''), id = chave + '|' + (vistos[chave] = (vistos[chave] || 0) + 1);
      let item = w.objetos.get(id);
      if (!item) { item = criarObjeto(tipo, o); w.cena.add(item.g); w.objetos.set(id, item); }
      const esc = lim(num(o.escala, 1), .25, 3), lado = n % 2 ? -1 : 1;
      const x = lim(num(o.x, elenco.length ? lado * (1 + n * .25) : (n - (lst(P.objetos).length - 1) / 2) * 1.4), -5, 5), z = lim(num(o.z, elenco.length ? -.5 : 0), -10, 3);
      let y = Math.max(0, num(o.y, 0));
      if (o.cai !== undefined) { const c = k - num(o.cai_em, 0), alto = num(o.cai, 3) || 3; y += c < 0 ? alto : Math.max(0, alto - 6 * c * c); }
      item.g.visible = true; item.g.position.set(x, y, z); item.g.rotation.y = rad(num(o.giro, 0));
      item.g.scale.setScalar(esc * (o.surge !== undefined ? Math.max(.001, salta((k - num(o.surge, 0)) / .45)) : 1));
      anims.push(item.anim);
      objetos.push({ nome: tipo, x, y: num(o.y, 0), z, h: item.h * esc, l: item.l * esc });
    });
    for (const a of anims) {
      a.chamas.forEach((c, n) => c.scale.set(1 + .14 * Math.sin(t * 17 + n * 2), 1 + .25 * Math.sin(t * 13 + n * 3), 1));
      a.ponteiros.forEach(([e, v]) => { e.rotation.z = -t * v; });
      a.panos.forEach(p => { p.rotation.y = Math.sin(t * 3) * .22; });
    }

    const cam = camera(P, i, atores, objetos, k, dur, W / H);
    const fx = lst(P.fx).map(f => (typeof f === 'string' ? { tipo: f } : obj(f) ? f : {}));
    efeitos(w, fx, cam.alvoFx, k, t);
    const c = new THREE.PerspectiveCamera(cam.fov, W / H, .25, 320);
    c.position.set(...cam.pos); c.lookAt(...cam.meio); c.rotateZ(cam.roll);
    // um objeto bem perto da lente, no canto: dá profundidade (um a cada três planos abertos)
    if (w.frente) for (const f of Object.values(w.frente)) f.visible = false;
    if (i % 3 === 1 && cam.nome !== 'perto' && cam.nome !== 'detalhe') {
      const tipo = FECHADOS.has(nome) ? ['vela', 'barril', 'bau'][i % 3] : ['barril', 'caixa', 'pedra'][(i / 3 | 0) % 3];
      w.frente = w.frente || {};
      let f = w.frente[tipo]; if (!f) { f = w.frente[tipo] = criarObjeto(tipo, {}).g; w.cena.add(f); }
      const dist = Math.hypot(cam.pos[0] - cam.meio[0], cam.pos[2] - cam.meio[2]) * .7, tv = Math.tan(rad(cam.fov / 2));
      const v = new THREE.Vector3((i % 2 ? -1 : 1) * tv * (W / H) * dist * 1.02, 0, -dist).applyQuaternion(c.quaternion).add(c.position);
      f.visible = true; f.position.set(v.x, 0, v.z); f.scale.setScalar(.65);
    }
    const tremor = fx.find(f => f.tipo === 'tremor' || f.tipo === 'explosao');
    if (tremor) { const q = k - num(tremor.em, 0); if (q >= 0 && q < .6) { const a = .07 * (1 - q / .6); c.position.x += Math.sin(q * 75) * a; c.position.y += Math.cos(q * 61) * a; } }
    for (const a of cartas) a.carta.rotation.y = Math.atan2(c.position.x - a.g.position.x, c.position.z - a.g.position.z);
    // a sombra do sol acompanha a ação
    w.sol.target.position.set(cam.meio[0], 0, cam.meio[2]); w.sol.target.updateMatrixWorld();

    const min = Math.min(W, H) / 1080;
    ren.setRenderTarget(alvo); ren.render(w.cena, c); ren.setRenderTarget(null);
    const u = matFim.uniforms;
    u.tCor.value = alvo.texture; u.tFundo.value = alvo.depthTexture; u.px.value.set(1 / W, 1 / H); u.foco.value = cam.foco;
    u.forca.value = 90 * min * cam.desfoque * cam.foco / 4; u.raio.value = 13 * min * cam.desfoque; u.traco.value = Math.max(1, 1.9 * min);
    ren.render(cenaFim, camFim);
    return { canvas: ren.domElement, plano: i, golpes: [] };
  }

  return { quadro, MUNDOS, CAMERAS, EFEITOS, OBJETOS, ELENCO: NOMES, POSES, ROSTOS: Object.keys(ROSTOS) };
}
