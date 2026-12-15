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

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const A = rgb(a), B = rgb(b);
    return 'rgb(' + A.map((v, i) => Math.round(v * (1 - t) + B[i] * t)).join(',') + ')';
  };
  const sobreCreme = c => c.sobreCreme || c.hex;

  // ---------- Decodificação dos traçados ----------
  // Cada polilinha é uma sequência de inteiros (deltas em zigue-zague) em base 26:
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
  const estado = { palavra: 'BRASIL', modo: 'colorido', cor: 'vermelho', cidades: true };
  let ALFABETO = null;
  const LETRAS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

  const $ = s => document.querySelector(s);
  const tela = $('#tela');
  const ctx = tela.getContext('2d');
  let alvos = [];   // retângulos das letras desenhadas, para o toque

  // ---------- Texto → itens ----------
  // Cada caractere vira: letra (com posição no texto), espaço ou quebra ("/" ou Enter).
  const semAcento = ch => ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  function itens(txt) {
    const out = [];
    [...txt].forEach((ch, pos) => {
      if (ch === '/' || ch === '\n') out.push({ tipo: 'quebra', pos });
      else if (/\s/.test(ch)) out.push({ tipo: 'espaco', pos });
      else {
        const L = semAcento(ch);
        if (ALFABETO[L]) out.push({ tipo: 'letra', L, pos });
      }
    });
    return out;
  }

  function maxPorLinha() {
    const larg = document.querySelector('.palco').clientWidth;
    return Math.max(3, Math.min(10, Math.floor(larg / 95)));
  }

  // Monta as linhas. Só as quebras escolhidas pela pessoa são obrigatórias; se uma linha
  // não couber, ela é dividida nos espaços e, em último caso, ao meio — e a pessoa ajusta.
  const ESP = 0.5; // largura de um espaço, em quadros
  function montarLinhas(txt) {
    const MAX = maxPorLinha();
    const blocos = [[]];
    for (const it of itens(txt)) {
      if (it.tipo === 'quebra') blocos.push([]);
      else blocos[blocos.length - 1].push(it);
    }
    const linhas = [];
    const largura = l => l.reduce((s, it) => s + (it.tipo === 'letra' ? 1 : ESP), 0);
    for (const bloco of blocos) {
      const palavras = [[]];
      for (const it of bloco) {
        if (it.tipo === 'espaco') { if (palavras[palavras.length - 1].length) palavras.push([]); }
        else palavras[palavras.length - 1].push(it);
      }
      let atual = [];
      for (const p of palavras.filter(p => p.length)) {
        if (p.length > MAX) {
          if (atual.length) { linhas.push(atual); atual = []; }
          const n = Math.ceil(p.length / MAX), por = Math.ceil(p.length / n);
          for (let i = 0; i < p.length; i += por) linhas.push(p.slice(i, i + por));
          continue;
        }
        const cand = atual.length ? [...atual, { tipo: 'espaco' }, ...p] : p;
        if (largura(cand) <= MAX) atual = cand;
        else { linhas.push(atual); atual = p; }
      }
      if (atual.length) linhas.push(atual);
    }
    return linhas;
  }

  // ---------- Cores de cada quadro ----------
  function estiloDoQuadro(indice, modo = estado.modo) {
    if (modo === 'colorido') {
      const c = CORES[indice % CORES.length];
      let letra = c.clara ? '#033A5F' : CREME;
      if (c.id === 'azul-marinho') letra = '#FDCB0F';
      return { fundo: c.hex, ruas: mix(c.hex, c.clara ? TINTA : CREME, 0.22), letra, moldura: null };
    }
    if (modo === 'traco') {
      const c = CORES[indice % CORES.length];
      return { fundo: CREME, ruas: mix(CREME, TINTA, 0.15), letra: sobreCreme(c), moldura: mix(CREME, TINTA, 0.28) };
    }
    const c = CORES.find(k => k.id === estado.cor);
    const base = sobreCreme(c);
    return { fundo: CREME, ruas: mix(CREME, base, 0.22), letra: base, moldura: mix(CREME, base, 0.5) };
  }

  // ---------- Desenho de um quadro ----------
  function desenharQuadro(g, dado, x0, y0, T, est) {
    const k = T / 360;                 // espessuras proporcionais ao tamanho
    const sc = T / dado.lado_m;
    const P = ([x, y]) => [x0 + x * sc, y0 + T - y * sc];
    g.fillStyle = est.fundo;
    g.fillRect(x0, y0, T, T);
    g.save();
    g.beginPath(); g.rect(x0, y0, T, T); g.clip();
    g.lineJoin = 'round'; g.lineCap = 'round';
    const tracar = linhas => {
      for (const l of linhas) {
        g.beginPath();
        l.forEach((p, i) => { const [x, y] = P(p); i ? g.lineTo(x, y) : g.moveTo(x, y); });
        g.stroke();
      }
    };
    g.strokeStyle = est.ruas; g.lineWidth = Math.max(0.8, 1.3 * k); tracar(dado._ruas);
    g.strokeStyle = est.fundo; g.lineWidth = 17 * k; tracar(dado._letra);
    g.strokeStyle = est.letra; g.lineWidth = 10 * k; tracar(dado._letra);
    g.restore();
    if (est.moldura) {
      g.strokeStyle = est.moldura; g.lineWidth = Math.max(1, 2 * k);
      g.strokeRect(x0 + 1, y0 + 1, T - 2, T - 2);
    }
  }

  // ---------- Palavra ----------
  const T = 360, GAP = 18, PAD = 56, LEG = 54, RODAPE = 64;

  function desenhar() {
    const linhas = montarLinhas(estado.palavra);
    const largPx = l => l.reduce((s, it) => s + (it.tipo === 'letra' ? T : T * ESP), 0) + (l.length - 1) * GAP;
    const leg = estado.cidades ? LEG : 0;
    const W = PAD * 2 + Math.max(T, ...linhas.map(largPx));
    const nL = Math.max(1, linhas.length);
    const H = PAD + nL * (T + leg) + (nL - 1) * GAP + RODAPE;
    tela.width = W; tela.height = H;
    alvos = [];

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
      let x = (W - largPx(linha)) / 2;
      const y0 = PAD + r * (T + leg + GAP);
      for (const it of linha) {
        if (it.tipo !== 'letra') { x += T * ESP + GAP; continue; }
        const dado = ALFABETO[it.L];
        desenharQuadro(ctx, dado, x, y0, T, estiloDoQuadro(indice++));
        if (estado.cidades) {
          ctx.fillStyle = TINTA;
          ctx.font = '600 20px Inter, system-ui, sans-serif';
          ctx.fillText(dado.cidade.toUpperCase(), x, y0 + T + 32);
        }
        alvos.push({ x, y: y0, w: T, h: T, pos: it.pos });
        x += T + GAP;
      }
    });

    ctx.fillStyle = mix(TINTA, CREME, 0.35);
    ctx.font = '400 18px Inter, system-ui, sans-serif';
    ctx.fillText('Seu Nome Cartográfico', PAD, H - 28);
    const cred = 'Ruas © colaboradores do OpenStreetMap';
    ctx.fillText(cred, W - PAD - ctx.measureText(cred).width, H - 28);

    atualizarLista(linhas.flat().filter(it => it.tipo === 'letra').map(it => it.L));
  }

  // Toque numa letra: põe ou tira uma quebra logo depois dela.
  function alternarQuebra(pos) {
    const chars = [...estado.palavra];
    const prox = chars[pos + 1];
    if (prox === '/' || prox === '\n') chars.splice(pos + 1, 1);
    else if (pos === chars.length - 1) return;           // depois da última letra não há o que quebrar
    else if (prox && /\s/.test(prox)) chars.splice(pos + 1, 1, '/');
    else chars.splice(pos + 1, 0, '/');
    estado.palavra = chars.join('');
    $('#palavra').value = estado.palavra;
    desenhar();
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
      li.innerHTML = `<b>${L}</b>`;
      const a = document.createElement('a');
      a.href = '#'; a.textContent = d.cidade;
      a.addEventListener('click', e => { e.preventDefault(); abrirFicha(L); });
      const span = document.createElement('span');
      span.textContent = d.rotacao ? `mapa girado ${Math.abs(d.rotacao)}°` : 'norte para cima';
      li.append(a, span);
      ul.appendChild(li);
    }
  }

  // ---------- Alfabeto ----------
  function montarGrade() {
    const grade = $('#grade');
    grade.innerHTML = '';
    LETRAS.forEach((L, i) => {
      const d = ALFABETO[L];
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'carta';
      b.setAttribute('aria-label', `Letra ${L}, ${d.cidade}`);
      const c = document.createElement('canvas');
      c.width = 300; c.height = 300;
      desenharQuadro(c.getContext('2d'), d, 0, 0, 300, estiloDoQuadro(i));
      const leg = document.createElement('div');
      leg.className = 'legenda';
      leg.innerHTML = `<b>${L}</b><span>${d.cidade}</span>`;
      b.append(c, leg);
      b.addEventListener('click', () => abrirFicha(L));
      grade.appendChild(b);
    });
  }

  const fmtCoord = (v, pos, neg) => `${Math.abs(v).toFixed(4).replace('.', ',')}° ${v >= 0 ? pos : neg}`;
  const fmtKm = m => (m / 1000).toFixed(2).replace('.', ',');

  function abrirFicha(L) {
    const d = ALFABETO[L];
    const i = LETRAS.indexOf(L);
    const c = $('#ficha-tela');
    desenharQuadro(c.getContext('2d'), d, 0, 0, c.width, estiloDoQuadro(i));
    c.setAttribute('aria-label', `Letra ${L} desenhada pelas ruas de ${d.cidade}`);
    $('#ficha-titulo').textContent = L;
    $('#ficha-cidade').textContent = d.cidade;
    const dados = [
      ['Latitude', fmtCoord(d.lat, 'N', 'S')],
      ['Longitude', fmtCoord(d.lon, 'L', 'O')],
      ['Coordenadas', `${d.lat.toFixed(4)}, ${d.lon.toFixed(4)}`],
      ['Recorte', `${fmtKm(d.lado_m)} km × ${fmtKm(d.lado_m)} km`],
      ['Rotação', d.rotacao ? `mapa girado ${Math.abs(d.rotacao)}° (${d.rotacao > 0 ? 'sentido horário' : 'sentido anti-horário'})` : 'nenhuma — norte para cima'],
    ];
    $('#ficha-dados').innerHTML = dados.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
    const gpxUrl = new URL(`dados/gpx/${L}.gpx`, location.href).href;
    const geoUrl = new URL(`dados/geojson/${L}.geojson`, location.href).href;
    $('#ficha-umap').href = `https://umap.openstreetmap.fr/pt-br/map/new/?dataUrl=${encodeURIComponent(geoUrl)}&dataFormat=geojson#16/${d.lat}/${d.lon}`;
    $('#ficha-editor').href = `https://www.openstreetmap.org/edit#map=16/${d.lat}/${d.lon}&gpx=${encodeURIComponent(gpxUrl)}`;
    const baixar = $('#ficha-baixar-gpx');
    baixar.href = gpxUrl;
    baixar.setAttribute('download', `letra-${L.toLowerCase()}-${semAcento(d.cidade).toLowerCase().replace(/[^a-z]+/g, '-')}.gpx`);
    const caixa = $('#ficha-xml'), botaoXml = $('#ficha-xml-botao'), pre = $('#ficha-xml-texto');
    caixa.hidden = true; botaoXml.setAttribute('aria-expanded', 'false'); botaoXml.textContent = 'Ver XML (GPX)';
    pre.textContent = '';
    botaoXml.onclick = async () => {
      const abrir = caixa.hidden;
      caixa.hidden = !abrir;
      botaoXml.setAttribute('aria-expanded', String(abrir));
      botaoXml.textContent = abrir ? 'Esconder XML' : 'Ver XML (GPX)';
      if (abrir && !pre.textContent) {
        pre.textContent = 'Carregando…';
        try { pre.textContent = await (await fetch(gpxUrl)).text(); }
        catch (e) { pre.textContent = 'Não foi possível carregar o arquivo.'; }
      }
    };
    $('#ficha-copiar').onclick = async () => {
      try {
        const txt = pre.textContent && pre.textContent !== 'Carregando…' ? pre.textContent : await (await fetch(gpxUrl)).text();
        await navigator.clipboard.writeText(txt);
        $('#ficha-copiar').textContent = 'Copiado!';
        setTimeout(() => { $('#ficha-copiar').textContent = 'Copiar'; }, 1500);
      } catch (e) { $('#ficha-copiar').textContent = 'Não deu para copiar'; }
    };
    $('#ficha-usar').onclick = () => {
      $('#ficha').close();
      estado.palavra = (estado.palavra || '') + L;
      $('#palavra').value = estado.palavra;
      mostrarAba('criar');
    };
    const dlg = $('#ficha');
    if (!dlg.open) dlg.showModal();
  }

  function mostrarAba(qual) {
    const criar = qual === 'criar';
    $('#aba-criar').setAttribute('aria-selected', String(criar));
    $('#aba-alfabeto').setAttribute('aria-selected', String(!criar));
    $('#painel-criar').hidden = !criar;
    $('#painel-alfabeto').hidden = criar;
    if (!criar) montarGrade();
    else desenhar();
  }

  // ---------- Controles ----------
  function montarControles() {
    const input = $('#palavra');
    input.value = estado.palavra;
    input.addEventListener('input', () => { estado.palavra = input.value; desenhar(); });
    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      const a = input.selectionStart, b = input.selectionEnd;
      input.value = input.value.slice(0, a) + '/' + input.value.slice(b);
      input.setSelectionRange(a + 1, a + 1);
      estado.palavra = input.value; desenhar();
    });

    tela.addEventListener('click', e => {
      const r = tela.getBoundingClientRect();
      const x = (e.clientX - r.left) * tela.width / r.width;
      const y = (e.clientY - r.top) * tela.height / r.height;
      const alvo = alvos.find(a => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h);
      if (alvo) alternarQuebra(alvo.pos);
    });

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
      const nome = semAcento(estado.palavra).replace(/[^A-Z]+/g, '-').replace(/^-|-$/g, '') || 'palavra';
      tela.toBlob(blob => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `seu-nome-cartografico-${nome.toLowerCase()}.png`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }, 'image/png');
    });

    $('#aba-criar').addEventListener('click', () => mostrarAba('criar'));
    $('#aba-alfabeto').addEventListener('click', () => mostrarAba('alfabeto'));
    $('#ficha-fechar').addEventListener('click', () => $('#ficha').close());
    $('#ficha').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });

    atualizarModos();
  }

  function atualizarModos() {
    document.querySelectorAll('.modo').forEach(b => b.setAttribute('aria-checked', String(b.dataset.modo === estado.modo)));
    document.querySelectorAll('.cor').forEach(b => b.setAttribute('aria-checked', String(b.dataset.cor === estado.cor)));
    $('#campo-cores').classList.toggle('oculto', estado.modo !== 'monocromo');
  }

  // ---------- Início ----------
  async function iniciar() {
    const resp = await fetch('dados/alfabeto.json');
    ALFABETO = await resp.json();
    for (const L in ALFABETO) {
      ALFABETO[L]._ruas = decodificar(ALFABETO[L].ruas, 10);
      ALFABETO[L]._letra = decodificar(ALFABETO[L].letra, 2);
    }
    const q = new URLSearchParams(location.search);
    if (q.get('palavra')) estado.palavra = q.get('palavra');
    if (['colorido', 'traco', 'monocromo'].includes(q.get('estilo'))) estado.modo = q.get('estilo');
    montarControles();
    try { await Promise.all([document.fonts.load('40px Ultra'), document.fonts.load('600 20px Inter')]); } catch (e) {}
    if (location.hash === '#alfabeto') mostrarAba('alfabeto'); else desenhar();
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (!$('#painel-criar').hidden) desenhar(); }, 150); });
  }

  iniciar();
})();
