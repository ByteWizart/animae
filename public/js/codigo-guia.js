/* Pedido para a IA no modo "3D em código": o roteiro vem em JSON e a cena em JavaScript (Three.js). */
(function (g) {
  const guia = `Você escreve shorts narrados em português do Brasil e programa a animação 3D deles em JavaScript com Three.js.
Sem pessoas reais vivas, sem marcas, sem sangue, sem política, para todos os públicos. Só conte como verdade fato bem conhecido; lenda leva "diz a lenda".
ROTEIRO: frases curtas (5 a 14 palavras), números por extenso. 30 s = 70 a 85 palavras; 60 s = 145 a 170.

RESPONDA COM DOIS BLOCOS, nesta ordem e sem outro texto.
1) Bloco \`\`\`json (sem nenhum código dentro):
{"historia":{"estilo":"codigo","titulo":"...","conferir":"","linhas":["frase 1","frase 2"],"fim":1.4}}
2) Bloco \`\`\`js com exatamente esta forma:
function montar({ THREE, cena, camera, ajuda, linhas, tempos, total, largura, altura, tela2d, renderizador }) {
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

LIBERDADE TOTAL
- Você pode usar qualquer recurso do Three.js que não precise de arquivo: geometrias próprias, ShaderMaterial, partículas, luzes, neblina, várias cenas. As AJUDAS e o EXEMPLO são atalhos, não limites: invente cenários, criaturas, transições e câmeras.
- tela2d é um contexto 2D (canvas) do tamanho do vídeo, desenhado por cima do 3D e limpo a cada quadro: títulos animados, gráficos, balões de fala, molduras, cortinas de transição. Deixe o terço de baixo livre para a legenda.
- ajuda.acabamento({ contorno: 0 a 3, desfoque: 0 a 2, filtro: 'sepia(0.5) saturate(1.4)' }): muda o visual, no montar (vale sempre) ou no quadro (vale naquele quadro).
- ajuda.interpolar(t, [0, 1, 3], [0, 10, 5]) e ajuda.mola(t, inicio) funcionam como o interpolate e o spring do Remotion.
- Efeitos do vídeo final (só aparecem no vídeo renderizado na nuvem). Chame dentro do montar, não no quadro; de/ate são segundos (use tempos) e forca vai de 0 a 3 (1 = normal):
  ajuda.remotion(nome, { forca, de, ate }): zoom, tremor, flash (os três acontecem no começo de cada frase), barra (de progresso), entrada (surgir no começo e sumir no fim).
  ajuda.ffmpeg(nome, { forca, de, ate }): cinema, granulado, vinheta, nitidez, pb, grave, eco (o eco vale o vídeo todo).
  ajuda.ffmpeg('cor', { contraste: 1.2, saturacao: 1.4, brilho: 0.02, matiz: 0, de, ate }).
  Use com intenção: tremor num susto, pb numa lembrança do passado, flash numa virada.
  Exemplo: ajuda.remotion('tremor', { de: tempos[2][0], ate: tempos[2][1] });

DIREÇÃO (é o que separa um vídeo bom de um parado)
- MENOS É MAIS: a tela já tem a legenda. Cada plano mostra UMA coisa principal, grande e no centro, com no máximo 2 personagens e 2 objetos seus. Não encha o cenário de enfeites.
- Nada de texto na tela (ajuda.texto ou tela2d) que repita a narração; no máximo um texto curto, na última frase.
- No máximo 2 ou 3 efeitos no vídeo inteiro, cada um num momento com motivo.
- Um plano por frase: mude o enquadramento a cada tempos[i]. Comece perto, no rosto ou no objeto principal.
- Mostre cada frase ao pé da letra: o que é dito aparece, se mexe ou reage.
- Personagens reagem: troquem rosto e pose quando algo acontece.
- Feche com um efeito ou um texto, não os dois.

EXEMPLO DE quadro(t)
  return function quadro(t) {
    const i = Math.max(0, tempos.findIndex((x, k) => t < (tempos[k + 1] ? tempos[k + 1][0] : Infinity)));
    heroi.fazer({ pose: i > 1 ? 'comemorar' : 'apontar', rosto: i > 1 ? 'feliz' : 'normal' });
    ajuda.surgir(bola, t, tempos[1][0]);
    const p = ajuda.trecho(t, tempos[i]);
    if (i === 0) ajuda.enquadrar(heroi, { folga: 1.2, giro: -8 + p * 8 });
    else ajuda.enquadrar([heroi, bola], { folga: 1.5, giro: 10 - p * 16 });
    festa(t, tempos[tempos.length - 1][0]);
    return cena;
  };

AJUDAS (use, em vez de fazer na mão)
- ajuda.enquadrar(objetoOuLista, {folga, giro, altura, subir}): põe a câmera mostrando o alvo inteiro no vídeo vertical. folga 1.2 = perto, 2.5 = longe; giro e altura em graus. Enquadre personagens e objetos seus, nunca a cena inteira.
- ajuda.trecho(t, [a, b]): de 0 a 1, suave. ajuda.suave(p).
- ajuda.surgir(objeto, t, segundo): faz o objeto aparecer saltando.
- ajuda.efeito(cena, tipo, {x,y,z}): crie no montar (confete, chuva, neve, moedas, brilho, fumaca); devolve fx(t, segundoEmQueComeça) para chamar no quadro.
- ajuda.texto(cena, "ATÉ 24 LETRAS", cor, altura): texto flutuante (um Group; posicione-o).
- ajuda.mundo(nome, hora): devolve uma cena pronta e iluminada. nome: vila, ponte, castelo, palacio, deserto, mar, floresta, neve, cidade, laboratorio, sala, estudio. hora: dia, tarde, noite, amanhecer. Crie no montar e devolva no quadro.
- ajuda.personagem(cena, quem): boneco de cabeça redonda (um Group). Mova com position; mude com boneco.fazer({pose, rosto, olha, andando, fase}).
  quem: curioso rei rainha soldado cavaleiro cientista inventor homem mulher menino menina velho sabio comerciante marinheiro pirata fazendeiro medico juiz ladrao rico operario cozinheiro farao povo.
  pose: parado acenar apontar comemorar pensar mostrar ombros cruzar cintura rosto alcancar sentado caindo. rosto: normal sorrindo feliz rindo bravo triste chocado nervoso aliviado tonto dor assobiando dormindo.
- ajuda.objeto(cena, tipo, {texto}): moedas saco bau caixa barril mesa livro placa cartaz lampada vela fogueira tocha foguete barco torre arvore casa bandeira coroa espada escudo relogio balao carroca pedra bolo chave carta frasco telescopio estatua trono cama porta cerca poco canhao sino.
- ajuda.mat(cor) material de desenho; ajuda.peca(pai, geometria, cor, x, y, z); ajuda.caixa(w,h,d), ajuda.cil(rt,rb,h), ajuda.esf(r), ajuda.cone(r,h), ajuda.aro(r,t); ajuda.grupo(pai, x, y, z).`;

  // estilo de história rápida com vários cenários: o mesmo formato de resposta, com direção própria
  const inicio = guia.indexOf('DIREÇÃO (é o que');
  const guiaRapida = guia.slice(0, inicio).replace('30 s = 70 a 85 palavras; 60 s = 145 a 170.', 'A história dura de 45 a 60 segundos: 140 a 180 palavras, ditas depressa.') + `HISTÓRIA RÁPIDA COM VÁRIOS CENÁRIOS
Escreva uma história real e estranha: gancho, reviravolta e um final que compensa. Pense em três ganchos e use o mais forte. Termine sem despedida.
No JSON, além de linhas, inclua:
- "legendaCor":"branca"
- "sons":[{"frase":0,"tipo":"whoosh"}] (frase começa em 0; tipos: whoosh, boom, pop, coin, ding, explosion, success). Use nos cortes e nos impactos.

DIREÇÃO
- De 10 a 14 lugares ou ângulos bem diferentes (ajuda.mundo, cenas suas, interior, rua, trilho, mesa), trocando a cada uma ou duas frases. Crie todos no montar.
- O herói aparece de perto nos primeiros dois segundos e meio.
- A câmera sempre em movimento, de um enquadramento a outro; chicote na troca de lugar.
- Poses firmes: o personagem muda de pose e rosto na palavra importante e segura. Não fique balançando sem motivo.
- Durante a narração a boca fica parada; a emoção vai no rosto.
- Iluminação muda com a história (hora: dia, noite, tarde; salas para interior).
- Um objeto 3D animado em cada lugar (veículo, telefone, xícara, confete...). Nada solto flutuando na frente de quem deveria segurar: use ajuda.segurar.
- Nada cortado: chapéus e placas inteiros dentro da tela, e o terço de baixo livre para a legenda.

FERRAMENTAS DESTE ESTILO (além das AJUDAS)
- ajuda.viagem([alvoA, {folga, giro, altura}], [alvoB, {...}], p): câmera anda de um enquadramento ao outro (p de 0 a 1).
- ajuda.chicote(t, segundoDoCorte): giro rápido com riscos; chame depois de enquadrar.
- ajuda.pulo(boneco, t, inicio, {de:[x,z], para:[x,z], altura}): agacha, salta em arco e amortece.
- ajuda.correr(boneco, t, [a,b], [x,z], [x,z]): devolve {andando, fase, olha}; passe para boneco.fazer.
- ajuda.impacto(objeto, t, inicio): estica e volta. Use em sustos e batidas.
- ajuda.piscar(t, numero): true na hora de piscar; passe em boneco.fazer({ piscar: ajuda.piscar(t, 1) }).
- ajuda.segurar(boneco, tipo, 'dir'|'esq'): objeto na mão.
- ajuda.veiculo(cena, 'trem'|'carro', cor): devolve {g, andar(x)}; as rodas giram. ajuda.trilhos(cena, comprimento).
- ajuda.telefone(cena): devolve {g, tocar(t, inicio, fim)}. ajuda.xicara(cena): devolve {g, vapor(t)}.
- ajuda.gibi(tipo, boneco, t, inicio): desenho por cima, acima da cabeça: brilho, estouro, ideia, toque, vapor. Chame no quadro, depois da câmera.`;

  // aceita o que a pessoa colar: com ou sem as três crases (o botão "copiar" não as leva), JSON + JavaScript ou só o JavaScript.
  // Devolve a história num JSON só, ou null se não houver JavaScript solto no texto.
  function fimDoObjeto(t, a) {
    let n = 0, aspas = false;
    for (let i = a; i < t.length; i++) {
      const c = t[i];
      if (aspas) { if (c === '\\') i++; else if (c === '"') aspas = false; }
      else if (c === '"') aspas = true;
      else if (c === '{') n++;
      else if (c === '}' && !--n) return i + 1;
    }
    return -1;
  }
  function juntar(texto, linhas) {
    const t = String(texto || '').replace(/^[ \t]*(```[a-z]*|json|js|javascript)[ \t]*$/gim, '');
    if (!/function\s+montar\s*\(/.test(t)) return null;
    let o = null, codigo = t;
    // o JSON da história é o primeiro objeto que se deixa ler e tem "linhas"
    for (let a = t.indexOf('{'); a >= 0 && !o; a = t.indexOf('{', a + 1)) {
      const b = fimDoObjeto(t, a);
      if (b < 0) continue;
      try { const j = JSON.parse(t.slice(a, b)), h = j.historia || j; if (Array.isArray(h.linhas)) { o = j.historia ? j : { historia: h }; codigo = t.slice(0, a) + t.slice(b); } } catch { /* era código */ }
    }
    if (!o) {
      if (t.trim().startsWith('{') || !linhas || !linhas.length) return null;
      o = { historia: { titulo: '', linhas } };
    }
    o.historia.estilo = 'codigo';
    o.historia.codigo = codigo.trim();
    return o;
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = { guia, guiaRapida, juntar }; else { g.CODIGO_GUIA = guia; g.CODIGO_RAPIDA = guiaRapida; g.juntarCodigo = juntar; }
})(this);
