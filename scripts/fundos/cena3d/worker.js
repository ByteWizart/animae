// Roda o JavaScript Three.js do modo "3D em código" num Worker isolado. Vira public/vendor/cena3d.js (veja LEIAME.md).
// O código vem de uma IA ou foi colado: aqui não há página, armazenamento nem rede (o servidor manda um CSP só para este arquivo).
import * as THREE from 'three';
import { montarMundo, MUNDOS, peca, grupo, bloco, mat, caixa, cil, esf, cone, aro, sorte, tela } from '../desenho/mundo.js';
import { criarObjeto, OBJETOS } from '../desenho/objetos.js';
import { desenhar, PAPEIS, NOMES, POSES, ROSTOS } from '../desenho/elenco.js';

const enviar = self.postMessage.bind(self);
for (const nome of ['indexedDB', 'caches', 'BroadcastChannel', 'Worker', 'SharedWorker', 'importScripts', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'postMessage', 'close']) {
  for (let o = self; o; o = Object.getPrototypeOf(o)) if (Object.getOwnPropertyDescriptor(o, nome)) { try { Object.defineProperty(o, nome, { value: undefined, configurable: false, writable: false }); } catch { /* o CSP já barra a rede */ } }
}
// os cenários pintam texturas em <canvas>: no Worker, é um OffscreenCanvas
self.document = { createElement: () => new OffscreenCanvas(1, 1) };

const U = .00225;
let ren = null, cena = null, camera = null, quadro = null, atores = [];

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

const ajuda = {
  mundo: (nome, hora) => montarMundo(MUNDOS.includes(nome) ? nome : 'vila', hora).cena,
  objeto: (alvo, tipo, opcoes) => { const item = criarObjeto(OBJETOS.includes(tipo) ? tipo : 'caixa', opcoes || {}); alvo.add(item.g); return item.g; },
  personagem, peca, grupo, bloco, mat, caixa, cil, esf, cone, aro, sorte, tela,
};

function iniciar({ codigo, W, H, linhas, tempos, total }) {
  ren = new THREE.WebGLRenderer({ canvas: new OffscreenCanvas(W, H), antialias: true });
  ren.setSize(W, H, false); ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFSoftShadowMap;
  cena = cenaVazia(); camera = new THREE.PerspectiveCamera(40, W / H, .1, 400); camera.position.set(0, 2.2, 7); camera.lookAt(0, 1.2, 0);
  const rnd = sorte(codigo.length); Math.random = rnd; // o mesmo código gera sempre o mesmo vídeo
  const limpo = String(codigo).replace(/^\s*import\s[^\n]*$/gm, '').replace(/^\s*export\s+(default\s+)?/gm, '');
  const montar = new Function(`"use strict";\n${limpo}\n;return typeof montar === 'function' ? montar : null;`)();
  if (!montar) throw new Error('o código precisa ter a função montar()');
  quadro = montar({ THREE, cena, camera, ajuda, linhas, tempos, total, largura: W, altura: H, ELENCO: NOMES, OBJETOS, MUNDOS });
  if (typeof quadro !== 'function') throw new Error('montar() precisa devolver a função quadro(t)');
}

self.onmessage = ({ data }) => {
  try {
    if (data.tipo === 'iniciar') { iniciar(data); return enviar({ id: data.id }); }
    const outra = quadro(data.t), alvo = outra && outra.isScene ? outra : cena;
    camera.updateMatrixWorld();
    for (const a of atores) a.rotation.y = Math.atan2(camera.position.x - a.position.x, camera.position.z - a.position.z);
    ren.render(alvo, camera);
    const bitmap = ren.domElement.transferToImageBitmap();
    enviar({ id: data.id, bitmap }, [bitmap]);
  } catch (e) { enviar({ id: data.id, erro: String((e && e.message) || e).slice(0, 200) }); }
};
