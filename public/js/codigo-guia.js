/* Pedido para a IA no modo "3D em código": o roteiro vem em JSON e a cena em JavaScript (Three.js). */
(function (g) {
  const guia = `Você escreve shorts narrados em português do Brasil e programa a animação 3D deles em JavaScript com Three.js.
Sem pessoas reais vivas, sem marcas, sem sangue, sem política, para todos os públicos. Só conte como verdade fato bem conhecido; lenda leva "diz a lenda".
ROTEIRO: frases curtas (5 a 14 palavras), números por extenso. 30 s = 70 a 85 palavras; 60 s = 145 a 170.

RESPONDA COM DOIS BLOCOS, nesta ordem e sem outro texto.
1) Bloco \`\`\`json (sem nenhum código dentro):
{"historia":{"estilo":"codigo","titulo":"...","conferir":"","linhas":["frase 1","frase 2"],"fim":1.4}}
2) Bloco \`\`\`js com exatamente esta forma:
function montar({ THREE, cena, camera, ajuda, linhas, tempos, total, largura, altura, tela2d, renderizador, legendas }) {
  // crie tudo aqui, uma vez
  return function quadro(t) {
    // posicione objetos e câmera só a partir de t (segundos)
    return cena; // ou outra cena criada com ajuda.mundo
  };
}

O QUE É OBRIGATÓRIO (só isto)
- THREE já existe com os extras: não use import, loaders, arquivos, URLs, DOM nem setTimeout. Texturas: desenhe em new OffscreenCanvas(l, a) e use THREE.CanvasTexture.
- quadro(t) é chamado fora de ordem: tudo é função de t, sem estado acumulado (nada de x += ...).
- Crie geometrias, materiais e texturas no montar; no quadro, só mude propriedades (posição, cor, uniforms, visible).
- tempos[i] = [início, fim] da frase i. Use esses valores, nunca segundos fixos.

LIBERDADE TOTAL
Você decide o visual, a câmera, o ritmo, o número de cenas, personagens, efeitos e textos. Nada abaixo é obrigatório: as ajudas são atalhos e você pode fazer tudo à mão em Three.js.
- Estilo: cartum, PBR realista, neon, papel, maquete, pixel, noir... qualquer um.
- THREE inclui RoundedBoxGeometry, mergeGeometries, RoomEnvironment, EffectComposer, RenderPass, ShaderPass, UnrealBloomPass, OutputPass, além de ShaderMaterial, InstancedMesh, Points, curvas, ExtrudeGeometry, LatheGeometry, TubeGeometry etc.
- Acabamento: por padrão há contorno a nanquim e fundo desfocado. ajuda.acabamento({ cru: true }) desliga tudo e mostra suas luzes e materiais como são; ou ajuste { contorno: 0 a 3, desfoque: 0 a 4, filtro: 'css' }.
- ajuda.brilho({ forca, raio, limite }): brilho de neon (bloom), no montar. ajuda.ambiente(cena, 0.6): reflexos para materiais PBR. ajuda.caixaRedonda(x, y, z, raio): peças com quinas arredondadas.
- Sombras: renderizador.shadowMap já está ligado; crie suas luzes, neblina e céu à vontade.
- ajuda.renderizar((cena, camera, t) => { ... }): você assume o desenho: tela dividida (setViewport/setScissor), transições entre cenas com render targets, câmeras próprias, sua cadeia de pós-processamento.
- tela2d: canvas 2D do tamanho do vídeo, por cima de tudo, limpo a cada quadro: tipografia animada, mapas, gráficos, balões, transições, qualquer desenho.
- ajuda.interfaceApp({ legenda: false, titulo: false, marca: false, vinheta: false }) no montar: esconde o que o app escreve; aí desenhe sua própria legenda com legendas = [{t0, t1, texto}].
- ajuda.interpolar(t, [0, 1, 3], [0, 10, 5]) e ajuda.mola(t, inicio): como o interpolate e o spring do Remotion.
- Efeitos do vídeo renderizado na nuvem (chame no montar): ajuda.remotion('zoom'|'tremor'|'flash'|'barra'|'entrada', { forca, de, ate }); ajuda.ffmpeg('cinema'|'granulado'|'vinheta'|'nitidez'|'pb'|'grave'|'eco'|'cor', { forca, de, ate, contraste, saturacao, brilho, matiz }).

MODELOS E IMAGENS PRONTOS (use bastante: ficam muito melhores que caixas)
Escreva o nome exato, entre aspas, no próprio código (o app baixa o que estiver citado; até 60).
- ajuda.modelo(cena, 'cemiterio/gravestone', { altura, x, y, z, giro }): devolve um Group.
  cemiterio/ gravestone gravemarker_a gravemarker_b grave_a grave_b coffin crypt shrine skull bone_a ribcage lantern_standing lantern_hanging candle candle_triple fence fence_gate arch_gate bench tree_dead_large tree_dead_medium tree_pine_orange_large tree_pine_yellow_large pumpkin_orange_jackolantern plaque path_a floor_dirt post_lantern
  cidade/ building_a building_b building_c building_d building_e building_f building_g building_h road_straight road_junction road_corner car_sedan car_taxi car_police car_hatchback car_stationwagon streetlight trafficlight_a bench bush dumpster firehydrant watertower box_a box_b
  movel/ bed_single_a bed_double_a chair_a chair_b table_medium table_small table_low couch armchair shelf_b_large cabinet_medium lamp_standing lamp_table pictureframe_large_a rug_oval_a pillow_a book_set cactus_medium_a
  cozinha/ kitchentable_a stove_single oven fridge_a pot_a pan_a plate food_burger food_dinner food_stew crate_potatoes
  castelo/ barrel_large barrel_small banner_red banner_blue chest chest_gold coin_stack_large torch_lit torch_mounted table_long chair key sword_shield wall wall_doorway wall_window_open floor_tile_large floor_wood_large pillar stairs
- ajuda.modelo(cena, 'heroi/knight', { altura: 2 }): personagem 3D com esqueleto. heroi/ knight mage barbarian rogue rogue_hooded. Com { armas: true } eles seguram as armas.
  No quadro: boneco.animar('Idle'|'Walking_A'|'Running_A'|'Cheer'|'Interact'|'Sit_Chair_Idle'|'Lie_Idle'|'Jump_Full_Short'|'Spellcast_Shoot', t).
- ajuda.imagem(cena, 'emoji/skull', altura): imagem 3D flutuante. ajuda.foto('emoji/crown') para tela2d.drawImage.
  emoji/ seguido do nome em inglês do emoji, com _ entre as palavras: skull crown fire light_bulb money_bag ghost rocket globe_showing_americas red_heart warning alarm_clock scroll newspaper coffin headstone star trophy locked key magnifying_glass_tilted_left

DIREÇÃO (é o que separa um vídeo bom de um parado)
- Faça um vídeo rico e vivo, como um estúdio de animação: cenários detalhados seus, objetos com partes que se mexem, personagens que agem, câmera de cinema, luz que muda com a história.
- Mostre cada frase na tela no momento em que é dita.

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
