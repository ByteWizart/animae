(async () => {
  const $ = i => document.getElementById(i), PROV = __mod('providers');
  let c = await AnimaeCfg.get();
  const esc = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  $('provider').innerHTML = PROV.IDS.map(i => `<option value="${i}">${PROV.PROVIDERS[i].label}</option>`).join('');
  $('provs').innerHTML = PROV.IDS.map(i => { const P = PROV.PROVIDERS[i]; return `<fieldset><legend>${P.label}</legend><label>Chave${P.signup ? ` (<a href="${P.signup}" target="_blank" rel="noopener">criar</a>)` : ''}<input type="password" id="k-${i}" autocomplete="off"></label><label>Modelo<input type="text" id="m-${i}" placeholder="${esc(P.model)}"></label></fieldset>`; }).join('');
  const ks = [...PROV.IDS, 'pexels', 'pixabay'];
  const show = () => { for (const k of ['provider', 'customUrl', 'extra', 'ttsModel', 'res', 'fps']) $(k).value = c[k]; ks.forEach(k => { $('k-' + k).value = c.keys[k] || ''; }); PROV.IDS.forEach(i => { $('m-' + i).value = c.models[i] || ''; }); };
  show();
  $('save').onclick = async () => {
    for (const k of ['provider', 'customUrl', 'extra', 'ttsModel', 'res', 'fps']) c[k] = $(k).value.trim();
    ks.forEach(k => { c.keys[k] = $('k-' + k).value.trim(); }); PROV.IDS.forEach(i => { c.models[i] = $('m-' + i).value.trim(); });
    await AnimaeCfg.set(c); $('st').textContent = 'Salvo.';
  };
  const b64 = blob => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
  $('exp').onclick = async () => {
    const media = [];
    for (const k of await DB.keys('media:')) { const m = await DB.get(k); media.push({ item: m.item, data: await b64(m.blob) }); }
    let library = []; try { library = JSON.parse(localStorage.getItem('shorts.library.v1')) || []; } catch {}
    const out = { app: 'animae-estatico', cfg: { ...c, keys: $('withkeys').checked ? c.keys : {} }, videos: await DB.get('videos') || [], media, library };
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: 'application/json' })); a.download = 'animae-backup.json'; a.click();
  };
  $('imp').onchange = async () => {
    try {
      const j = JSON.parse(await $('imp').files[0].text());
      if (j.app !== 'animae-estatico') throw new Error('Este arquivo não é um backup desta versão.');
      c = { ...c, ...j.cfg, keys: { ...c.keys, ...(j.cfg || {}).keys } }; await AnimaeCfg.set(c);
      const old = await DB.get('videos') || [], ids = new Set((j.videos || []).map(v => v.id));
      await DB.set('videos', [...(j.videos || []), ...old.filter(v => !ids.has(v.id))]);
      for (const m of j.media || []) if (/^[a-f0-9]{40}\.(png|jpg|webp)$/.test(m.item.name)) await DB.set('media:' + m.item.name, { item: m.item, blob: await (await fetch(m.data)).blob(), at: Date.now() });
      if (j.library && j.library.length) { let l = []; try { l = JSON.parse(localStorage.getItem('shorts.library.v1')) || []; } catch {} const has = new Set(l.map(x => x.id)); localStorage.setItem('shorts.library.v1', JSON.stringify([...l, ...j.library.filter(x => !has.has(x.id))])); }
      show(); $('st').textContent = 'Importado.';
    } catch (e) { $('st').textContent = e.message; }
  };
})();
