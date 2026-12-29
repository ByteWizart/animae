/* Ajustes da versão estática: baixa o vídeo pronto (não há o Android para salvá-lo). */
(() => {
  const app = window.AnimaeApp, save = app.video;
  app.video = async (blob, ext, info) => {
    try { blob = await app.fixVideo(blob, ext); } catch (e) { console.error(e); }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = (String(info.name || 'video').replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'video') + '.' + ext;
    document.body.appendChild(a); a.click(); a.remove();
    return save(blob, ext, info);
  };
  const n = document.getElementById('libnote'); if (n) n.textContent = 'Fica salva neste navegador. Exporte um backup para não perder.';
  const t = document.getElementById('ttsbox'); if (t) t.hidden = true; // velocidade e tom não se aplicam à voz do Gemini
})();
