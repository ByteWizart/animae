# Fundos 3D (public/bg)

Cenários renderizados com three.js. Para refazer: nesta pasta, `npm i three@0.170.0` e `python3 render.py` (precisa do Playwright).
As imagens saem em `out/` (1296x2304, 20% maiores que a tela para a câmera poder se mover).

## Fundos descritos no JSON

`motor.js` (com `itens3d.js` e `vivo.js`, o modo 3D ao vivo) vira `public/vendor/fundo3d.js`: `npm i three@0.170.0 esbuild` e
`npx esbuild motor.js --bundle --minify --format=iife --outfile=../../public/vendor/fundo3d.js`.

## 3D em código (cena3d/worker.js)

Worker que roda o JavaScript Three.js do vídeo, isolado (sem rede nem página). Gera `public/vendor/cena3d.js`:
`npx esbuild cena3d/worker.js --bundle --minify --format=iife --outfile=../../public/vendor/cena3d.js`.
