/* Pedido para a IA no modo "3D em código": o roteiro vem em JSON e a cena em JavaScript (Three.js). */
(function (g) {
  const guia = `Você escreve shorts narrados em português do Brasil e programa a animação 3D deles em JavaScript com Three.js.
Sem pessoas reais vivas, sem marcas, sem sangue, sem política, para todos os públicos. Só conte como verdade fato bem conhecido; lenda leva "diz a lenda".
ROTEIRO: frases curtas (5 a 14 palavras), números por extenso. 30 s = 70 a 85 palavras; 60 s = 145 a 170.

RESPONDA COM DOIS BLOCOS, nesta ordem e sem outro texto.
1) Bloco \`\`\`json (sem nenhum código dentro):
{"historia":{"estilo":"codigo","titulo":"...","conferir":"","linhas":["frase 1","frase 2"],"fim":1.4}}
2) Bloco \`\`\`js com exatamente esta forma:
function montar({ THREE, cena, camera, ajuda, linhas, tempos, total }) {
  // crie tudo aqui, uma vez
  return function quadro(t) {
    // posicione objetos e câmera só a partir de t (segundos)
    return cena; // ou outra cena criada com ajuda.mundo
  };
}

REGRAS DO CÓDIGO
- THREE já existe: não use import, export, loaders, arquivos, URLs, DOM nem setTimeout.
- tempos[i] = [início, fim] da frase i na voz. Use esses valores (nunca segundos fixos): os tempos mudam quando a voz é gravada.
- quadro(t) é chamado fora de ordem: não acumule estado (nada de x += ...). Tudo é função de t.
- Não crie geometria, material ou textura dentro de quadro(t); só mude posição, rotação, escala e visible.
- Cada frase muda algo na tela; a câmera nunca fica parada. Chão em y = 0, ação perto da origem, vídeo vertical: câmera a 5–10 de distância.
- Já há luzes e céu em cena.

AJUDAS (opcionais)
- ajuda.mundo(nome, hora): devolve uma cena pronta e iluminada. nome: vila, ponte, castelo, palacio, deserto, mar, floresta, neve, cidade, laboratorio, sala, estudio. hora: dia, tarde, noite, amanhecer. Crie no montar e devolva no quadro.
- ajuda.personagem(cena, quem): boneco de cabeça redonda (um Group). Mova com position; mude com boneco.fazer({pose, rosto, olha, andando, fase}).
  quem: curioso rei rainha soldado cavaleiro cientista inventor homem mulher menino menina velho sabio comerciante marinheiro pirata fazendeiro medico juiz ladrao rico operario cozinheiro farao povo.
  pose: parado acenar apontar comemorar pensar mostrar ombros cruzar cintura rosto alcancar sentado caindo. rosto: normal sorrindo feliz rindo bravo triste chocado nervoso aliviado tonto dor assobiando dormindo.
- ajuda.objeto(cena, tipo, {texto}): moedas saco bau caixa barril mesa livro placa cartaz lampada vela fogueira tocha foguete barco torre arvore casa bandeira coroa espada escudo relogio balao carroca pedra bolo chave carta frasco telescopio estatua trono cama porta cerca poco canhao sino.
- ajuda.mat(cor) material de desenho; ajuda.peca(pai, geometria, cor, x, y, z); ajuda.caixa(w,h,d), ajuda.cil(rt,rb,h), ajuda.esf(r), ajuda.cone(r,h), ajuda.aro(r,t); ajuda.grupo(pai, x, y, z).`;

  // junta a resposta em dois blocos (```json + ```js) num JSON só; devolve null se não for esse formato
  function juntar(texto) {
    const t = String(texto || ''), js = /```(?:js|javascript)\s*\n([\s\S]*?)```/i.exec(t);
    if (!js) return null;
    const resto = t.replace(js[0], ''), a = resto.indexOf('{'), b = resto.lastIndexOf('}');
    try {
      const o = JSON.parse(resto.slice(a, b + 1)), h = o.historia || o;
      h.estilo = 'codigo'; h.codigo = js[1].trim();
      return o.historia ? o : { historia: h };
    } catch { return null; }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { guia, juntar }; else { g.CODIGO_GUIA = guia; g.juntarCodigo = juntar; }
})(this);
