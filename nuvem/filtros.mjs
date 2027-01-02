// Monta os filtros do ffmpeg. Só entram nomes desta lista e números dentro de limites:
// nada que venha do pedido ou do código da cena é copiado como texto para o comando.
const num = (v, min, max, padrao) => (Number.isFinite(+v) && v !== undefined && v !== null ? Math.min(max, Math.max(min, +v)) : padrao);
const n = v => +v.toFixed(3);

const IMAGEM = {
  cor: (f, e) => [`eq=contrast=${num(e.contraste, .5, 2, 1)}:saturation=${num(e.saturacao, 0, 3, 1)}:brightness=${num(e.brilho, -.3, .3, 0)}`, `hue=h=${num(e.matiz, -180, 180, 0)}`],
  pb: f => [`hue=s=${n(1 - Math.min(1, f))}`],
  cinema: f => [`eq=contrast=${n(1 + .1 * f)}:saturation=${n(1 + .2 * f)}`, `colorbalance=rs=${n(-.05 * f)}:bs=${n(.07 * f)}:rh=${n(.07 * f)}:bh=${n(-.06 * f)}`],
  nitidez: f => [`unsharp=5:5:${n(.9 * f)}`],
  vinheta: f => [`vignette=${n(Math.min(1.4, Math.PI / 4.5 * f))}`],
  granulado: f => [`noise=alls=${Math.round(10 * f)}:allf=t+u`],
};
const SOM = {
  grave: f => [`bass=g=${n(6 * f)}`],
  eco: f => [`aecho=0.8:0.7:70:${n(Math.min(.8, .25 * f))}`],
};

export function filtros(lista, total) {
  const vf = [], af = [];
  for (const e of Array.isArray(lista) ? lista : []) {
    const nome = String((e && e.nome) || ''), imagem = Object.hasOwn(IMAGEM, nome);
    if (!imagem && !Object.hasOwn(SOM, nome)) continue;
    const f = num(e.forca, 0, 3, 1), de = num(e.de, 0, total, 0), ate = num(e.ate, 0, total, total);
    if (!f || ate <= de) continue;
    const quando = (de > 0 || ate < total) && nome !== 'eco' ? `:enable='between(t,${n(de)},${n(ate)})'` : ''; // o aecho não aceita intervalo
    (imagem ? vf : af).push(...(imagem ? IMAGEM : SOM)[nome](f, e).map(x => x + quando));
  }
  af.push('loudnorm=I=-14:TP=-1.5:LRA=7');
  return { vf, af };
}
