// Roda o JavaScript Three.js do modo "3D em código" num Worker isolado. Vira public/vendor/cena3d.js (veja LEIAME.md).
// O código vem de uma IA ou foi colado: aqui não há página, armazenamento nem rede (o servidor manda um CSP só para este arquivo).
import * as BASE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as clonarModelo } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { montarMundo, MUNDOS, peca, grupo, bloco, mat, caixa, cil, esf, cone, aro, sorte, tela } from '../desenho/mundo.js';
import { criarObjeto, OBJETOS } from '../desenho/objetos.js';
import { desenhar, PAPEIS, NOMES, POSES, ROSTOS } from '../desenho/elenco.js';
import { ACABA } from '../desenho/motor.js';
import { ferramentas } from './ricks.js';

// o código da cena recebe o Three.js com os extras juntos (também valem como nomes soltos)
const EXTRAS = { RoundedBoxGeometry, mergeGeometries, RoomEnvironment, EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass };
const THREE = { ...BASE, ...EXTRAS };
Object.assign(self, EXTRAS);
const enviar = self.postMessage.bind(self);
// a única "rede" que sobra: ler data: e blob:, que é como o carregador de modelos abre as texturas
const buscarReal = self.fetch.bind(self);
const buscarLocal = (a, b) => (/^(data|blob):/i.test(typeof a === 'string' ? a : (a && a.url) || '') ? buscarReal(a, b) : Promise.reject(new Error('sem rede')));
for (const nome of ['indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker', 'importScripts', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'postMessage', 'close']) {
  for (let o = self; o; o = Object.getPrototypeOf(o)) if (Object.getOwnPropertyDescriptor(o, nome)) { try { Object.defineProperty(o, nome, { value: nome === 'fetch' ? buscarLocal : undefined, configurable: false, writable: false }); } catch { /* o CSP já barra a rede */ } }
}
// os cenários pintam texturas em <canvas>: no Worker, é um OffscreenCanvas
self.document = { createElement: () => new OffscreenCanvas(1, 1) };

const U = .00225;
let ren = null, cena = null, camera = null, quadro = null, atores = [], alvoRT = null, fim = null, camFim = null, cenaFim = null, foco = 0;
let saida = null, lona2d = null, base = {}, acab = {};
const PADRAO = { contorno: 1, desfoque: 1.4, filtro: '' };
const lim = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const suave = p => { p = lim(p); return p * p * (3 - 2 * p); };

/* ---------- ferramentas prontas: a IA erra menos quando não precisa reinventar ---------- */
// quanto já passou de um intervalo [início, fim], de 0 a 1, com aceleração suave
const trecho = (t, intervalo) => suave((t - intervalo[0]) / Math.max(.01, intervalo[1] - intervalo[0]));
// aparece "saltando" a partir do segundo dado
function surgir(obj, t, inicio, dura = .45, escala = 1) {
  const p = lim((t - inicio) / dura) - 1;
  obj.visible = t >= inicio; obj.scale.setScalar(Math.max(.001, escala * (1 + 2.9 * p * p * p + 1.9 * p * p)));
}
// enquadra um objeto no vídeo vertical: a distância sai do tamanho dele
const caixaAlvo = new THREE.Box3(), meio = new THREE.Vector3(), tam = new THREE.Vector3();
function enquadrar(alvo, { folga = 1.5, giro = 0, altura = 8, subir = 0 } = {}) {
  const lista = Array.isArray(alvo) ? alvo : [alvo];
  caixaAlvo.makeEmpty(); for (const o of lista) { o.updateWorldMatrix(true, true); caixaAlvo.expandByObject(o); }
  if (caixaAlvo.isEmpty()) return;
  caixaAlvo.getCenter(meio); caixaAlvo.getSize(tam);
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), d = Math.max(2.5, Math.max(tam.y / (2 * tv), tam.x / (2 * tv * camera.aspect)) * folga);
  const g = THREE.MathUtils.degToRad(giro), a = THREE.MathUtils.degToRad(altura);
  camera.position.set(meio.x + Math.sin(g) * Math.cos(a) * d, Math.max(.3, meio.y + Math.sin(a) * d), meio.z + Math.cos(g) * Math.cos(a) * d);
  meio.y += subir - tam.y * .1; camera.lookAt(meio); // um pouco abaixo do meio: sobra lugar para a legenda
  foco = camera.position.distanceTo(meio);
}
// texto que flutua na cena, sempre de frente
function texto(alvo, frase, cor = '#ffd23f', altura = .5) {
  const lona = new OffscreenCanvas(1024, 192), c = lona.getContext('2d');
  c.font = '900 110px "Arial Black",Impact,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 24; c.strokeStyle = '#140a26';
  const s = String(frase).slice(0, 24); c.strokeText(s, 512, 100, 980); c.fillStyle = cor; c.fillText(s, 512, 100, 980);
  const mapa = new THREE.CanvasTexture(lona); mapa.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, alphaTest: .4, fog: false }));
  const g = new THREE.Group(); g.add(sp); sp.scale.set(altura * 1024 / 192, altura, 1); alvo.add(g);
  return g;
}
// partículas: devolve uma função para chamar no quadro(t)
const EFEITOS = { confete: [110, ['#ff5d7a', '#ffd23f', '#37e0ff', '#7ee07a'], -1.1, .09], chuva: [320, ['#bfd8ff'], -9, .02], neve: [220, ['#ffffff'], -.8, .05], moedas: [60, ['#f4c542', '#ffd96a'], -2.6, .14], brilho: [40, ['#fff3a0'], .3, .07], fumaca: [45, ['#d9d4cf'], .9, .18] };
function efeito(alvo, tipo, { x = 0, y = 0, z = 0, largura = 7, altura = 7 } = {}) {
  const [n, cores, vel, r] = EFEITOS[tipo] || EFEITOS.confete, s = sorte('fx' + tipo), g = new THREE.Group(); g.position.set(x, y, z); alvo.add(g);
  const geo = tipo === 'chuva' ? new THREE.PlaneGeometry(r, r * 16) : new THREE.CircleGeometry(r, tipo === 'confete' ? 4 : 10);
  const mats = cores.map(c => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false }));
  const itens = Array.from({ length: n }, (_, i) => { const m = new THREE.Mesh(geo, mats[i % mats.length]); g.add(m); return [m, (s() - .5) * largura, s() * altura, (s() - .5) * largura * .6, s() * 7]; });
  return (t, inicio = 0) => {
    g.visible = t >= inicio;
    for (const [m, px, py, pz, f] of itens) {
      m.position.set(px + Math.sin(t * 2 + f) * .15, ((py + (t - inicio) * vel * (.8 + f / 18)) % altura + altura) % altura, pz);
      if (tipo === 'confete' || tipo === 'moedas') m.rotation.set(t * 3 + f, t * 2 + f, f);
    }
  };
}

function personagem(alvo, quem) {
  const papel = PAPEIS[quem] ? quem : 'povo', lona = new OffscreenCanvas(900, 1500), textura = new THREE.CanvasTexture(lona);
  textura.colorSpace = THREE.SRGBColorSpace; textura.anisotropy = 4;
  const geo = new THREE.PlaneGeometry(600 * U, 1000 * U); geo.translate(0, 475 * U, 0);
  const carta = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: textura, alphaTest: .5, side: THREE.DoubleSide, toneMapped: false }));
  carta.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: textura, alphaTest: .5 });
  carta.castShadow = true;
  const g = new THREE.Group(); g.add(carta); alvo.add(g);
  let chave = '';
  g.fazer = (o = {}) => {
    const vira = o.olha === 'esq' ? -1 : o.olha === 'dir' ? 1 : 0;
    const est = { pose: POSES.includes(o.pose) ? o.pose : 'parado', rosto: ROSTOS[o.rosto] ? o.rosto : 'normal', vira, olhar: vira * .8, lado: vira || 1,
      andando: !!o.andando, fase: o.andando ? Math.round(((+o.fase || 0) % 1) * 20) / 20 : 0, piscar: !!o.piscar, onda: Math.round((+o.onda || 0) * 4) / 4 };
    const k = JSON.stringify(est);
    if (k !== chave) { chave = k; desenhar(lona.getContext('2d'), 1.5, papel, est); textura.needsUpdate = true; }
    return g;
  };
  atores.push(g);
  return g.fazer();
}

function cenaVazia() {
  const c = new THREE.Scene(); c.background = new THREE.Color('#8fc4f0');
  c.add(new THREE.HemisphereLight('#cfe0ff', '#8a7a5a', 1.3));
  const sol = new THREE.DirectionalLight('#fff4dc', 2); sol.position.set(-8, 16, 12); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 }); c.add(sol);
  return c;
}

/* ---------- liberdade de animação e de acabamento ---------- */
// como o interpolate do Remotion: interpolar(t, [0, 1, 3], [0, 10, 5])
function interpolar(x, de, para) {
  let i = 1; while (i < de.length - 1 && x > de[i]) i++;
  return para[i - 1] + (para[i] - para[i - 1]) * lim((x - de[i - 1]) / ((de[i] - de[i - 1]) || 1));
}
// como o spring do Remotion: vai de 0 a 1 passando um pouco e voltando
function mola(t, inicio = 0, { forca = 12, balanco = 6 } = {}) {
  const p = t - inicio;
  return p <= 0 ? 0 : 1 - Math.exp(-balanco * p) * Math.cos(forca * p);
}
const acabamento = o => { Object.assign(acab, o || {}); };

// efeitos do vídeo feito na nuvem: o código só escolhe nomes e números; quem monta o comando é o servidor de render
let montando = false, fx = [], telaDoApp = {}, desenhista = null, brilhoCfg = null, compositor = null;
// o código pode esconder o que o app escreve por cima e desenhar o próprio em tela2d
const tela_ = o => { if (montando) Object.assign(telaDoApp, o || {}); };
// passa a cuidar do desenho: fn(cena, camera, t) usa o renderizador como quiser
const renderizar = fn => { if (montando && typeof fn === 'function') desenhista = fn; };
const brilho = (o = {}) => { if (montando) brilhoCfg = { forca: 0.7, raio: 0.5, limite: 0.8, ...o }; };
// reflexos de estúdio para materiais PBR (MeshStandardMaterial, MeshPhysicalMaterial)
function ambiente(cenaAlvo, intensidade = 0.6) {
  const g = new BASE.PMREMGenerator(ren);
  cenaAlvo.environment = g.fromScene(new RoomEnvironment(), 0.04).texture; cenaAlvo.environmentIntensity = intensidade; g.dispose();
}
const caixaRedonda = (x, y, z, r = 0.1) => new RoundedBoxGeometry(x, y, z, 3, Math.min(r, x / 2, y / 2, z / 2));
function comBrilho(alvo) {
  if (!compositor) {
    const W = ren.domElement.width, H = ren.domElement.height, c = new EffectComposer(ren), cenaP = new RenderPass(alvo, camera);
    const b = new UnrealBloomPass(new BASE.Vector2(W, H), brilhoCfg.forca, brilhoCfg.raio, brilhoCfg.limite);
    c.addPass(cenaP); c.addPass(b); c.addPass(new OutputPass()); compositor = { c, cenaP };
  }
  compositor.cenaP.scene = alvo; compositor.c.render();
}
const pedirFx = onde => (nome, o = {}) => {
  if (!montando || fx.length >= 30) return;
  const item = { onde, nome: String(nome).slice(0, 12) };
  for (const k of ['forca', 'de', 'ate', 'contraste', 'saturacao', 'brilho', 'matiz']) if (o[k] !== undefined && Number.isFinite(+o[k])) item[k] = +o[k];
  fx.push(item);
};

/* ---------- modelos e imagens prontos (chegam já baixados) ---------- */
let modelos = new Map(), imagens = new Map();
async function abrirRecursos(recursos) {
  modelos = new Map(); imagens = new Map();
  const leitor = new GLTFLoader();
  for (const [nome, r] of Object.entries(recursos || {})) {
    if (r.imagem) imagens.set(nome, await createImageBitmap(r.imagem));
    else modelos.set(nome, await leitor.parseAsync(r.modelo, ''));
  }
}
// põe um modelo em pai; devolve um Group. Com { altura } ele é redimensionado; os pés ficam em y = 0
function modelo(pai, nome, { altura, x = 0, y = 0, z = 0, giro = 0, armas = false } = {}) {
  const g = new BASE.Group(); g.position.set(x, y, z); g.rotation.y = giro; pai.add(g);
  const m = modelos.get(nome);
  if (!m) { const c = new BASE.Mesh(new BASE.BoxGeometry(1, 1, 1), new BASE.MeshStandardMaterial({ color: '#8d8a96' })); c.position.y = .5; g.add(c); g.animacoes = []; g.animar = () => g; return g; }
  const obj = clonarModelo(m.scene);
  obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  // os heróis vêm com todas as armas na mão ao mesmo tempo: só aparecem se pedirem
  if (!armas && nome.startsWith('heroi/')) obj.traverse(o => { if (/sword|shield|axe|knife|crossbow|wand|staff|mug|spellbook|throwable|quiver|dagger/i.test(o.name)) o.visible = false; });
  if (altura) { const cx = new BASE.Box3().setFromObject(obj), h = cx.max.y - cx.min.y || 1, k = altura / h; obj.scale.setScalar(k); obj.position.y = -cx.min.y * k; }
  g.add(obj);
  const mixer = m.animations.length ? new BASE.AnimationMixer(obj) : null;
  let acao = null, atual = '';
  g.animacoes = m.animations.map(a => a.name);
  // põe a animação no instante t (chamar no quadro)
  g.animar = (qual, t) => {
    if (!mixer) return g;
    const clipe = m.animations.find(a => a.name === qual) || m.animations.find(a => a.name === 'Idle') || m.animations[0];
    if (clipe.name !== atual) { if (acao) acao.stop(); acao = mixer.clipAction(clipe); acao.play(); atual = clipe.name; }
    mixer.setTime(((t % clipe.duration) + clipe.duration) % clipe.duration);
    return g;
  };
  return g.animar('Idle', 0);
}
// imagem pronta como plaquinha 3D, sempre de frente
function imagem(pai, nome, altura = 1) {
  const bm = imagens.get(nome), lona = new OffscreenCanvas(256, 256), c = lona.getContext('2d');
  if (bm) c.drawImage(bm, 0, 0, 256, 256);
  const mapa = new BASE.CanvasTexture(lona); mapa.colorSpace = BASE.SRGBColorSpace;
  const sp = new BASE.Sprite(new BASE.SpriteMaterial({ map: mapa, alphaTest: .35, fog: false })), g = new BASE.Group();
  sp.scale.set(altura, altura, 1); g.add(sp); pai.add(g);
  return g;
}
const foto = nome => imagens.get(nome) || new OffscreenCanvas(1, 1); // para tela2d.drawImage

const ajuda = {
  modelo, imagem, foto,
  interpolar, mola, acabamento, remotion: pedirFx('remotion'), ffmpeg: pedirFx('ffmpeg'),
  interfaceApp: tela_, renderizar, brilho, ambiente, caixaRedonda,
  mundo: (nome, hora) => montarMundo(MUNDOS.includes(nome) ? nome : 'vila', hora).cena,
  objeto: (alvo, tipo, opcoes) => { const item = criarObjeto(OBJETOS.includes(tipo) ? tipo : 'caixa', opcoes || {}); alvo.add(item.g); return item.g; },
  personagem, peca, grupo, bloco, mat, caixa, cil, esf, cone, aro, sorte, tela,
  suave, trecho, surgir, enquadrar, texto, efeito,
};

function iniciar({ codigo, W, H, linhas, tempos, total, legendas }) {
  ren = new THREE.WebGLRenderer({ canvas: new OffscreenCanvas(W, H), antialias: false });
  // mesmo acabamento do "Desenho 3D": contorno a nanquim e fundo desfocado
  alvoRT = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
  fim = new THREE.ShaderMaterial({ ...ACABA, depthTest: false, depthWrite: false, uniforms: { tCor: { value: alvoRT.texture }, tFundo: { value: alvoRT.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, perto: { value: .25 }, longe: { value: 320 }, foco: { value: 5 }, forca: { value: 0 }, raio: { value: 0 }, traco: { value: Math.max(1, 1.9 * Math.min(W, H) / 1080) } } });
  cenaFim = new THREE.Scene(); cenaFim.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fim)); camFim = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  ren.setSize(W, H, false); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  cena = cenaVazia(); camera = new THREE.PerspectiveCamera(40, W / H, .1, 400); camera.position.set(0, 2.2, 7); camera.lookAt(0, 1.2, 0);
  const rnd = sorte(codigo.length); Math.random = rnd; // o mesmo código gera sempre o mesmo vídeo
  const limpo = String(codigo).replace(/^\s*import\s[^\n]*$/gm, '').replace(/^\s*export\s+(default\s+)?/gm, '');
  saida = new OffscreenCanvas(W, H); lona2d = new OffscreenCanvas(W, H).getContext('2d'); acab = { ...PADRAO };
  const montar = new Function(`"use strict";\n${limpo}\n;return typeof montar === 'function' ? montar : null;`)();
  if (!montar) throw new Error('o código precisa ter a função montar()');
  fx = []; montando = true; telaDoApp = {}; desenhista = null; brilhoCfg = null; compositor = null;
  Object.assign(ajuda, ferramentas({ camera, lona: lona2d, objeto: ajuda.objeto, enquadrar, olhando: () => meio }));
  quadro = montar({ THREE, cena, camera, ajuda, linhas, tempos, total, largura: W, altura: H, tela2d: lona2d, renderizador: ren, legendas: legendas || [], ELENCO: NOMES, OBJETOS, MUNDOS });
  if (typeof quadro !== 'function') throw new Error('montar() precisa devolver a função quadro(t)');
  montando = false;
  base = { ...acab };
}

self.onmessage = async ({ data }) => {
  try {
    if (data.tipo === 'iniciar') { await abrirRecursos(data.recursos); iniciar(data); return enviar({ id: data.id, efeitos: fx, tela: telaDoApp }); }
    foco = 0; acab = { ...base };
    lona2d.reset(); // a camada 2D começa limpa em cada quadro
    const outra = quadro(data.t), alvo = outra && outra.isScene ? outra : cena;
    camera.updateMatrixWorld();
    for (const a of atores) { a.getWorldPosition(meio); a.rotation.y = Math.atan2(camera.position.x - meio.x, camera.position.z - meio.z); }
    if (!foco) { const a = atores.find(x => x.visible && x.parent === alvo); if (a) a.getWorldPosition(meio).y += 1; else meio.set(0, 1, 0); foco = camera.position.distanceTo(meio); }
    Math.random = sorte('q' + Math.round(data.t * 600)); // sorteio no quadro: igual sempre que o mesmo instante for pedido
    ren.setRenderTarget(null); ren.setScissorTest(false); ren.setViewport(0, 0, ren.domElement.width, ren.domElement.height); ren.autoClear = true;
    if (desenhista) desenhista(alvo, camera, data.t);
    else if (brilhoCfg) comBrilho(alvo);
    else if (acab.cru) ren.render(alvo, camera); // sem nanquim nem desfoque: materiais e luzes saem como o código fez
    else {
      camera.near = .25; camera.far = 320; camera.updateProjectionMatrix();
      const min = Math.min(ren.domElement.width, ren.domElement.height) / 1080;
      fim.uniforms.foco.value = foco; fim.uniforms.forca.value = 90 * min * .4 * foco / 4 * lim(+acab.desfoque || 0, 0, 4); fim.uniforms.raio.value = 13 * min * .4 * lim(+acab.desfoque || 0, 0, 2.5);
      fim.uniforms.traco.value = Math.max(1, 1.9 * min) * lim(+acab.contorno || 0, 0, 3);
      ren.setRenderTarget(alvoRT); ren.render(alvo, camera); ren.setRenderTarget(null); ren.render(cenaFim, camFim);
    }
    const c = saida.getContext('2d');
    c.filter = String(acab.filtro || 'none'); c.drawImage(ren.domElement, 0, 0); c.filter = 'none';
    c.drawImage(lona2d.canvas, 0, 0);
    const bitmap = saida.transferToImageBitmap();
    enviar({ id: data.id, bitmap }, [bitmap]);
  } catch (e) { enviar({ id: data.id, erro: String((e && e.message) || e).slice(0, 200) }); }
};
