// Seu Nome Cartográfico — cada letra é um percurso por ruas reais de uma capital brasileira.
(() => {
  'use strict';

  // ---------- Paleta Folclore Brasileiro ----------
  const CREME = '#FAF3EA';
  const TINTA = '#1E1A16';
  const CORES = [
    { id: 'vermelho',     nome: 'Vermelho',     hex: '#B71616', clara: false },
    { id: 'laranja',      nome: 'Laranja',      hex: '#E46418', clara: false },
    { id: 'amarelo',      nome: 'Amarelo',      hex: '#FDCB0F', clara: true,  sobreCreme: '#E0A800' },
    { id: 'verde-folha',  nome: 'Verde-folha',  hex: '#6AB93C', clara: true,  sobreCreme: '#4E9A26' },
    { id: 'verde-mata',   nome: 'Verde-mata',   hex: '#154D2B', clara: false },
    { id: 'azul-ceu',     nome: 'Azul-céu',     hex: '#1C95D8', clara: true },
    { id: 'azul-marinho', nome: 'Azul-marinho', hex: '#033A5F', clara: false },
    { id: 'rosa',         nome: 'Rosa',         hex: '#F03F76', clara: false },
    { id: 'mostarda',     nome: 'Mostarda',     hex: '#C98E03', clara: true },
  ];

  // ---------- Utilidades de cor ----------
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const A = rgb(a), B = rgb(b);
    return 'rgb(' + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t)).join(',') + ')';
  };
  const sobreCreme = c => c.sobreCreme || c.hex;

  // ---------- Decodificação dos traçados ----------
  // Cada polilinha é uma sequência de inteiros (deltas, zigue-zague) codificados em base 26:
  // minúsculas encerram o número, maiúsculas indicam que ele continua.
  const AL = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  function decodificar(str, escala) {
    const linhas = [];
    for (const s of str.split('-')) {
      const nums = [];
      let i = 0;
      while (i < s.length) {
        let n = 0, m = 1;
        for (;;) {
          const c = AL.indexOf(s[i++]);
          n += (c % 26) * m; m *= 26;
          if (c < 26) break;
        }
        nums.push(n % 2 ? -(n + 1) / 2 : n / 2);
      }
      const pts = [];
      let x = 0, y = 0;
      for (let k = 0; k < nums.length; k += 2) { x += nums[k]; y += nums[k + 1]; pts.push([x * escala, y * escala]); }
      if (pts.length > 1) linhas.push(pts);
    }
    return linhas;
  }

  // ---------- Estado ----------
  const estado = { palavra: 'HENRIQUE', modo: 'chita', cor: 'vermelho', cidades: true };
  let ALFABETO = null;

  const $ = s => document.querySelector(s);
  const tela = $('#tela');
  const ctx = tela.getContext('2d');

  // ---------- Texto → linhas de letras ----------
  function normalizar(txt) {
    return txt.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  }
  function maxPorLinha() {
    const larg = document.querySelector('.palco').clientWidth;
    return Math.max(3, Math.min(10, Math.floor(larg / 95)));
  }
  function linhasDaPalavra(txt) {
    const MAX = maxPorLinha();
    const linhas = [];
    for (const parte of normalizar(txt).split(/\s+/)) {
      const letras = [...parte].filter(c => ALFABETO[c]);
      if (!letras.length) continue;
      const nLin = Math.ceil(letras.length / MAX);
      const porLinha = Math.ceil(letras.length / nLin);
      for (let i = 0; i < letras.length; i += porLinha) linhas.push(letras.slice(i, i + porLinha));
    }
    return linhas.filter(l => l.length);
  }

  // ---------- Cores de cada quadro ----------
  function estiloDoQuadro(indice) {
    if (estado.modo === 'chita') {
      const c = CORES[indice % CORES.length];
      let letra = c.clara ? '#033A5F' : CREME;
      if (c.id === 'azul-marinho') letra = '#FDCB0F';
      return { fundo: c.hex, ruas: mix(c.hex, c.clara ? TINTA : CREME, 0.22), letra, moldura: null };
    }
    if (estado.modo === 'bandeirinhas') {
      const c = CORES[indice % CORES.length];
      return { fundo: CREME, ruas: mix(CREME, TINTA, 0.15), letra: sobreCreme(c), moldura: mix(CREME, TINTA, 0.28) };
    }
    const c = CORES.find(k => k.id === estado.cor);
    const base = sobreCreme(c);
    return { fundo: CREME, ruas: mix(CREME, base, 0.22), letra: base, moldura: mix(CREME, base, 0.5) };
  }

  // ---------- Desenho ----------
  const T = 360, GAP = 18, PAD = 56, LEG = 54, RODAPE = 64;

  function desenharQuadro(dado, x0, y0, est) {
    const sc = T / dado.lado_m;
    const P = ([x, y]) => [x0 + x * sc, y0 + T - y * sc];
    ctx.fillStyle = est.fundo;
    ctx.fillRect(x0, y0, T, T);
    ctx.save();
    ctx.beginPath(); ctx.rect(x0, y0, T, T); ctx.clip();
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const tracar = linhas => {
      for (const l of linhas) {
        ctx.beginPath();
        l.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.stroke();
      }
    };
    ctx.strokeStyle = est.ruas; ctx.lineWidth = 1.3; tracar(dado._ruas);
    ctx.strokeStyle = est.fundo; ctx.lineWidth = 17; tracar(dado._letra);
    ctx.strokeStyle = est.letra; ctx.lineWidth = 10; tracar(dado._letra);
    ctx.restore();
    if (est.moldura) {
      ctx.strokeStyle = est.moldura; ctx.lineWidth = 2;
      ctx.strokeRect(x0 + 1, y0 + 1, T - 2, T - 2);
    }
  }

  function desenhar() {
    const linhas = linhasDaPalavra(estado.palavra);
    const maxL = Math.max(1, ...linhas.map(l => l.length));
    const leg = estado.cidades ? LEG : 0;
    const W = PAD * 2 + maxL * T + (maxL - 1) * GAP;
    const nL = Math.max(1, linhas.length);
    const H = PAD + nL * (T + leg) + (nL - 1) * GAP + RODAPE;
    tela.width = W; tela.height = H;

    ctx.fillStyle = CREME; ctx.fillRect(0, 0, W, H);

    if (!linhas.length) {
      ctx.fillStyle = TINTA; ctx.font = '40px Ultra, Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('Digite uma palavra', W / 2, H / 2);
      ctx.textAlign = 'left';
      atualizarLista([]);
      return;
    }

    let indice = 0;
    linhas.forEach((linha, r) => {
      const larg = linha.length * T + (linha.length - 1) * GAP;
      const xi = (W - larg) / 2;
      const y0 = PAD + r * (T + leg + GAP);
      linha.forEach((L, k) => {
        const x0 = xi + k * (T + GAP);
        const est = estiloDoQuadro(indice++);
        desenharQuadro(ALFABETO[L], x0, y0, est);
        if (estado.cidades) {
          ctx.fillStyle = TINTA;
          ctx.font = '600 20px Inter, system-ui, sans-serif';
          ctx.fillText(ALFABETO[L].cidade.toUpperCase(), x0, y0 + T + 32);
        }
      });
    });

    ctx.fillStyle = mix(TINTA, CREME, 0.35);
    ctx.font = '400 18px Inter, system-ui, sans-serif';
    ctx.fillText('Seu Nome Cartográfico', PAD, H - 28);
    const cred = 'Ruas © colaboradores do OpenStreetMap';
    ctx.fillText(cred, W - PAD - ctx.measureText(cred).width, H - 28);

    atualizarLista(linhas.flat());
  }

  function atualizarLista(letras) {
    const ul = $('#lista');
    ul.innerHTML = '';
    const vistas = new Set();
    for (const L of letras) {
      if (vistas.has(L)) continue;
      vistas.add(L);
      const d = ALFABETO[L];
      const li = document.createElement('li');
      const url = `https://www.openstreetmap.org/?mlat=${d.lat}&mlon=${d.lon}#map=15/${d.lat}/${d.lon}`;
      li.innerHTML = `<b>${L}</b><a href="${url}" target="_blank" rel="noopener">${d.cidade}</a>`;
      const span = document.createElement('span');
      span.textContent = d.rotacao ? `mapa girado ${Math.abs(d.rotacao)}°` : 'norte para cima';
      li.appendChild(span);
      ul.appendChild(li);
    }
  }

  // ---------- Controles ----------
  function montarControles() {
    const input = $('#palavra');
    input.value = estado.palavra;
    input.addEventListener('input', () => { estado.palavra = input.value; desenhar(); });

    document.querySelectorAll('.modo').forEach(b => {
      b.addEventListener('click', () => { estado.modo = b.dataset.modo; atualizarModos(); desenhar(); });
    });

    const box = $('#cores');
    for (const c of CORES) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cor'; b.dataset.cor = c.id;
      b.style.background = c.hex; b.title = c.nome;
      b.setAttribute('role', 'radio'); b.setAttribute('aria-label', c.nome);
      b.addEventListener('click', () => { estado.cor = c.id; atualizarModos(); desenhar(); });
      box.appendChild(b);
    }

    $('#cidades').addEventListener('change', e => { estado.cidades = e.target.checked; desenhar(); });

    $('#baixar').addEventListener('click', () => {
      const nome = normalizar(estado.palavra).replace(/[^A-Z]+/g, '-').replace(/^-|-$/g, '') || 'palavra';
      tela.toBlob(blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `seu-nome-cartografico-${nome.toLowerCase()}.png`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, 'image/png');
    });

    atualizarModos();
  }

  function atualizarModos() {
    document.querySelectorAll('.modo').forEach(b => b.setAttribute('aria-checked', String(b.dataset.modo === estado.modo)));
    document.querySelectorAll('.cor').forEach(b => b.setAttribute('aria-checked', String(b.dataset.cor === estado.cor)));
    $('#campo-cores').classList.toggle('oculto', estado.modo !== 'umacor');
  }

  // ---------- Início ----------
  async function iniciar() {
    const resp = await fetch('dados/alfabeto.json');
    ALFABETO = await resp.json();
    for (const L in ALFABETO) {
      ALFABETO[L]._ruas = decodificar(ALFABETO[L].ruas, 10);
      ALFABETO[L]._letra = decodificar(ALFABETO[L].letra, 2);
    }
    const q = new URLSearchParams(location.search).get('palavra');
    if (q) estado.palavra = q;
    montarControles();
    try { await Promise.all([document.fonts.load('40px Ultra'), document.fonts.load('600 20px Inter')]); } catch (e) {}
    desenhar();
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(desenhar, 150); });
  }

  iniciar();
})();
