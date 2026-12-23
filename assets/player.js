/* Melira Films: the pop-up player. Starts by itself in the best quality the connection allows; Esc or X closes it. */
(() => {
  const FILMES = [{"id": "showreel", "slug": "showreel", "nome": "Showreel", "de": "Melira Films", "v": 0}, {"id": "projecao", "slug": "projecao", "nome": "Filme institucional", "de": "Grupo Projeção", "v": 0}, {"id": "natal", "slug": "natal", "nome": "Natal em stop motion", "de": "Supermercado Royal", "v": 0}, {"id": "graus", "slug": "90-graus", "nome": "Filme institucional", "de": "90 Graus", "v": 0}, {"id": "maes", "slug": "dia-das-maes", "nome": "Dia das Mães", "de": "Supermercado Royal", "v": 1}, {"id": "inverno", "slug": "receitas-de-inverno", "nome": "Receitas de Inverno", "de": "Supermercado Royal", "v": 1}, {"id": "croissants", "slug": "croissants", "nome": "Croissants", "de": "Supermercado Royal", "v": 1}, {"id": "panetone", "slug": "panetone", "nome": "Panetone", "de": "Supermercado Royal", "v": 1}, {"id": "pizzas", "slug": "pizzas", "nome": "Pizzas", "de": "Supermercado Royal", "v": 1}, {"id": "cafes", "slug": "cafes-especiais", "nome": "Cafés Especiais", "de": "Supermercado Royal", "v": 1}, {"id": "criancas", "slug": "dia-das-criancas", "nome": "Dia das Crianças", "de": "Supermercado Royal", "v": 1, "mudo": 1}];
  const $ = id => document.getElementById(id), corpo = document.body, raiz = new URL(corpo.dataset.raiz || './', location.href).href, pop = $('pop'), quadro = $('quadro'), video = $('video');
  const som = $('som'), play = $('play'), fim = $('fim'), roda = $('roda'), aviso = $('aviso');
  let hls = null, direto = false, saindo = false, atual = null, espera = 0, tentou = 0, vez = 0, prazo = 0, calado = false, dorme = false, baixo = null, refaz = null;

  const biblioteca = (n = 2) => window.Hls ? Promise.resolve(window.Hls) : new Promise((ok, erro) => {
    const s = document.createElement('script'); s.src = raiz + 'assets/hls.min.js'; s.onload = () => ok(window.Hls); document.head.append(s);
    s.onerror = () => { s.remove(); n ? setTimeout(() => biblioteca(n - 1).then(ok, erro), 900) : erro(new Error('player')); };
  });
  const inicio = window.__inicio;          // quality of the first seconds, chosen in the head of the page: '1080', '720' or '480'
  const gira = liga => { clearTimeout(espera); if (liga) espera = setTimeout(() => roda.removeAttribute('hidden'), 350); else roda.setAttribute('hidden', ''); };          // an SVG has no .hidden
  const diz = t => { aviso.textContent = t; aviso.hidden = !t; };
  const larga = () => { if (hls) { hls.destroy(); hls = null; } };
  const solta = () => { vez++; refaz = null; dorme = false; gira(false); larga(); video.pause(); video.removeAttribute('src'); video.removeAttribute('poster'); video.load(); };

  async function toca() {          // with sound when the browser lets it; otherwise it starts silent and offers the sound
    const f = atual, desiste = () => atual !== f || saindo || dorme; fim.hidden = true; play.hidden = true; som.hidden = true; const mudo = !!(f && f.mudo); video.muted = mudo;
    try { await video.play(); return; } catch { if (desiste()) return; }          // blocked sound is a NotAllowedError in Chrome and a pause (AbortError) in Safari: only a film really closed stops here
    video.muted = true;
    try { await video.play(); if (!mudo && atual === f) { som.hidden = false; som.focus({ preventScroll: true }); } } catch { if (!desiste()) { play.hidden = false; gira(false); } }
  }
  const comSom = () => { som.hidden = true; video.muted = false; if (!video.volume) video.volume = 1; if (video.currentTime < 15) video.currentTime = 0; video.play().catch(() => {}); video.focus({ preventScroll: true }); };

  const SEM = 'O filme não abriu. Confira a internet e toque no play.';
  async function carrega(lista, chave) {
    const minha = ++vez, falha = t => { gira(false); larga(); diz(t); refaz = () => carrega(lista, chave); som.hidden = true; play.hidden = false; };
    larga(); refaz = null; play.hidden = true; diz(''); gira(true); tentou = 0; let Hls;
    try { Hls = await biblioteca(); } catch { Hls = null; }
    if (minha !== vez) return;          // closed, or another film opened, while the player was on its way
    if (Hls && Hls.isSupported()) {
      const [startLevel, mb] = { 1080: [2, 12], 720: [1, 6], 480: [0, 1] }[inicio.q], op = { startLevel, abrEwmaDefaultEstimate: mb * 1e6, startFragPrefetch: true, maxBufferLength: 40, backBufferLength: 60, capLevelToPlayerSize: false };
      if (chave) {          // locked film: the lists point to a key called "k"; it is handed over here, from memory
        const endereco = URL.createObjectURL(new Blob([chave])), Base = Hls.DefaultConfig.loader;
        op.pLoader = class extends Base { load(c, cfg, cb) { const ok = cb.onSuccess; super.load(c, cfg, { ...cb, onSuccess(r, s, x, n) { if (typeof r.data === 'string') r.data = r.data.replaceAll('URI="k"', 'URI="' + endereco + '"'); ok(r, s, x, n); } }); } };
      }
      const h = hls = new Hls(op);
      hls.on(Hls.Events.ERROR, (_, d) => {
        if (!d.fatal || h !== hls) return;
        if (tentou++ < 3) { d.type === Hls.ErrorTypes.MEDIA_ERROR ? h.recoverMediaError() : setTimeout(() => { if (h === hls) d.details.startsWith('manifest') ? h.loadSource(lista) : h.startLoad(); }, 700 * tentou); return; }
        falha(SEM);
      });
      h.loadSource(lista); h.attachMedia(video);
    } else if (!chave && video.canPlayType('application/vnd.apple.mpegurl')) { video.onerror = () => { if (minha === vez && !hls && video.getAttribute('src')) falha(SEM); }; video.src = lista; }
    else if (!Hls) return falha(SEM);
    else { gira(false); diz(/iPhone|iPod/.test(navigator.userAgent) ? 'Este iPhone não abre este filme. Atualize o iOS ou abra pelo computador.' : 'Este navegador não abre o filme. Tente pelo Chrome ou pelo Edge.'); return; }
    toca();
  }

  function mostra(f) {          // f: {nome, de, v, capa}
    atual = f; pop.classList.toggle('em-pe', !!f.v); quadro.style.backgroundImage = 'url("' + f.capa + '")'; video.poster = f.capa; $('nome').textContent = f.nome; $('de').textContent = f.de;
    document.title = (f.nome === 'Filme institucional' ? f.de : f.nome) + ' · Melira Films'; video.setAttribute('aria-label', f.nome + ', ' + f.de); if (!pop.open) pop.showModal();
  }
  function abre(f) { mostra({ ...f, capa: raiz + 'capas/' + f.id + '.jpg' }); carrega(raiz + 'filmes/' + f.id + '/master.m3u8'); }
  function fecha() {
    if (saindo) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    video.pause();
    if (direto) {          // opened by the presentation: the tab goes away and the slide is back; if it took the place of another page (a PDF in the browser), back to that page
      direto = false; saindo = true; window.close(); setTimeout(() => { if (history.length < 2) return fica(); history.back(); prazo = setTimeout(fica, 2000); }, 160); return;
    }
    fica();
    if (history.state && history.state.pop) history.back();
  }
  function fica() {          // the browser kept the tab: show the other films
    saindo = false; clearTimeout(prazo);
    if (corpo.dataset.travado !== undefined) { solta(); location.replace(raiz); return; }
    solta(); atual = null; if (pop.open) pop.close(); document.title = 'Filmes · Melira Films'; imagens();
    if (corpo.dataset.filme) { corpo.removeAttribute('data-filme'); history.replaceState(null, '', raiz); }
  }
  const imagens = () => document.querySelectorAll('img[data-src]').forEach(i => { i.src = raiz + 'capas/' + i.dataset.src; i.removeAttribute('data-src'); });

  video.addEventListener('playing', () => { if (!performance.getEntriesByName('filme').length) performance.mark('filme'); tentou = 0; gira(false); diz(''); setTimeout(imagens, 1200); });
  video.addEventListener('waiting', () => gira(true));
  video.addEventListener('pause', () => gira(false));
  video.addEventListener('ended', () => {          // out of the full screen, or nobody sees the two buttons
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (video.webkitDisplayingFullscreen) video.webkitExitFullscreen();
    calado = !som.hidden; som.hidden = true; fim.hidden = false; $('de-novo').focus({ preventScroll: true });
  });
  video.addEventListener('seeking', () => { fim.hidden = true; });
  video.addEventListener('volumechange', () => { if (!video.muted) som.hidden = true; });
  som.addEventListener('click', comSom);
  play.addEventListener('click', () => refaz ? refaz() : toca());
  addEventListener('online', () => { if (refaz) refaz(); });
  $('de-novo').addEventListener('click', () => { video.currentTime = 0; fim.hidden = true; calado ? comSom() : video.play().catch(() => {}); calado = false; });
  $('chega').addEventListener('click', fecha);
  $('fecha').addEventListener('click', fecha);
  pop.addEventListener('cancel', e => { e.preventDefault(); fecha(); });
  pop.addEventListener('close', () => { if (atual) fecha(); });
  pop.addEventListener('pointerdown', e => { baixo = e.target; });
  pop.addEventListener('click', e => { if (e.target === pop && baixo === pop) fecha(); });          // pressed and released outside the film, as in any pop-up
  document.addEventListener('visibilitychange', () => {          // back to the slides with the film still open: it waits in silence and goes on when it is seen again
    if (document.hidden) { if (!video.paused && !video.ended && !document.pictureInPictureElement) { dorme = true; video.pause(); } }
    else if (dorme) { dorme = false; video.currentTime ? video.play().catch(() => {}) : toca(); }
  });
  addEventListener('keydown', e => {
    if (!pop.open || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === 'f') { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (video.requestFullscreen) video.requestFullscreen().catch(() => {}); return; }
    if (e.target.closest('button') || e.target === video) return;
    if (e.key === ' ') { e.preventDefault(); video.paused ? video.play().catch(() => {}) : video.pause(); }
    else if (e.key === 'ArrowRight') video.currentTime += 5; else if (e.key === 'ArrowLeft') video.currentTime -= 5;
  });
  addEventListener('popstate', e => { const f = e.state && FILMES.find(x => x.id === e.state.pop); if (f) abre(f); else if (pop.open || saindo) fica(); });
  document.querySelectorAll('a[data-id]').forEach(a => {
    const f = FILMES.find(x => x.id === a.dataset.id); a.href = raiz + f.slug + '/';
    a.addEventListener('pointerenter', () => biblioteca().catch(() => {}), { once: true });
    a.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); history.pushState({ pop: f.id }, '', a.href); abre(f); });
  });

  // some browsers refuse to keep anything: then the key stays in the address, so that reloading still works
  const le = () => { try { return sessionStorage.getItem('k') || ''; } catch { return ''; } }, guarda = v => { try { sessionStorage.setItem('k', v); return true; } catch { return false; } };
  async function destrava() {          // the key comes after the # of the link (it never reaches any server) and stays only in this tab
    const so = 'Este filme só abre pelo link que está na apresentação da Melira Films.', b64 = location.hash.slice(1) || le();
    try {
      const k = Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (k.length !== 16) throw 0;
      const res = async (...p) => new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array(p.flatMap(x => [...x])))), id = [...await res(k)].slice(0, 8).map(x => x.toString(16).padStart(2, '0')).join('');
      const p = fetch(id + '/i'); inicio.pede(id + '/', false); const r = await p; if (!r.ok) throw 0;
      const d = new Uint8Array(await r.arrayBuffer()), c = await crypto.subtle.importKey('raw', await res(k, new TextEncoder().encode('info')), 'AES-CBC', false, ['decrypt']);
      const f = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-CBC', iv: d.slice(0, 16) }, c, d.slice(16))));
      if (guarda(b64)) history.replaceState(null, '', location.pathname); direto = true; mostra(f); carrega(id + '/master.m3u8', k);
    } catch { corpo.classList.add('fechado'); $('so').textContent = so; $('so').hidden = false; }
  }

  if (corpo.dataset.travado !== undefined) destrava();
  else if (corpo.dataset.filme) { direto = true; abre(FILMES.find(x => x.id === corpo.dataset.filme)); setTimeout(imagens, 6000); }
  else imagens();
})();
