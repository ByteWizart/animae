# Gera public/js/catalogo.js a partir dos repositórios clonados em REF: python3 scripts/catalogo.py REF
import json, os, subprocess, sys, glob
ref = sys.argv[1]
def git(d, *a): return subprocess.check_output(['git', '-C', d, *a], text=True)
PACOTES = [('cemiterio', 'KayKit-Halloween-Bits-1.0'), ('cidade', 'KayKit-City-Builder-Bits-1.0'), ('movel', 'KayKit-Furniture-Bits-1.0'),
           ('cozinha', 'KayKit-Restaurant-Bits-1.0'), ('castelo', 'KayKit-Dungeon-Remastered-1.0'), ('heroi', 'KayKit-Character-Pack-Adventures-1.0')]
repos, modelos = [], {}
for cat, nome in PACOTES:
    d = os.path.join(ref, nome); repos.append(['KayKit-Game-Assets/' + nome, git(d, 'rev-parse', 'HEAD').strip()])
    for f in git(d, 'ls-files').splitlines():
        if not (f.endswith('.gltf') or f.endswith('.glb')): continue
        if cat == 'heroi' and '/Characters/gltf/' not in f: continue
        base = os.path.basename(f).replace('.gltf.glb', '').replace('.gltf', '').replace('.glb', '')
        modelos.setdefault(cat + '/' + base.lower(), [len(repos) - 1, f])
fe = os.path.join(ref, 'fluentui-emoji'); repos.append(['microsoft/fluentui-emoji', git(fe, 'rev-parse', 'HEAD').strip()])
imagens = {}
for f in git(fe, 'ls-tree', '-r', '--name-only', 'HEAD').splitlines():
    if f.endswith('_3d.png'): imagens.setdefault('emoji/' + os.path.basename(f)[:-7], f)
with open('public/js/catalogo.js', 'w') as s:
    s.write('/* Gerado por scripts/catalogo.py. Modelos KayKit (CC0, kaylousberg.com) e imagens Fluent Emoji (MIT, Microsoft). */\n')
    s.write('window.CATALOGO=' + json.dumps({'repos': repos, 'modelos': modelos, 'imagens': imagens}, separators=(',', ':')) + ';\n')
print(len(modelos), 'modelos', len(imagens), 'imagens', os.path.getsize('public/js/catalogo.js') // 1024, 'KB')
