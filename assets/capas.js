const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
const cartoes = [...document.querySelectorAll('.cartao')];
const limite = (n, min, max) => Math.max(min, Math.min(n, max));

// A moldura fica parada para a inclinação não alterar a leitura do cursor.
for (const cartao of cartoes) {
  const capa = cartao.querySelector('.miniatura');
  const video = cartao.querySelector('video');
  let sobre = false;

  function atualizar() {
    const ativo = !reduzir.matches && (sobre || !!cartao.querySelector(':focus-visible'));
    cartao.classList.toggle('ativo', ativo);
    if (ativo) {
      video.muted = true;
      video.play().catch(() => {}); // A capa permanece visível se a reprodução for bloqueada.
    } else {
      video.pause();
      cartao.classList.remove('reproduzindo');
      capa.removeAttribute('style');
    }
  }

  video.addEventListener('playing', () => {
    if (!video.paused) cartao.classList.add('reproduzindo');
  });
  video.addEventListener('error', () => cartao.classList.remove('reproduzindo'));
  cartao.addEventListener('pointerenter', e => {
    if (e.pointerType === 'touch') return;
    sobre = true;
    if (video.paused && video.readyState) video.currentTime = 0;
    atualizar();
  });
  function sair() {
    sobre = false;
    atualizar();
  }
  cartao.addEventListener('pointerleave', sair);
  cartao.addEventListener('pointercancel', sair);
  cartao.addEventListener('focusin', atualizar);
  cartao.addEventListener('focusout', () => setTimeout(atualizar));
  reduzir.addEventListener('change', atualizar);

  cartao.addEventListener('pointermove', e => {
    if (reduzir.matches || e.pointerType === 'touch') return;
    const r = cartao.getBoundingClientRect();
    const x = limite((e.clientX - r.left) / r.width, 0, 1);
    const y = limite((e.clientY - r.top) / capa.offsetHeight, 0, 1);
    capa.style.setProperty('--rx', (0.5 - y) * 12 + 'deg');
    capa.style.setProperty('--ry', -3 + (x - 0.5) * 10 + 'deg');
    capa.style.setProperty('--gx', x * 100 + '%');
    capa.style.setProperty('--gy', y * 100 + '%');
  });
}

// A aba acompanha a seção que está na tela.
const abas = [...document.querySelectorAll('.abas a[href^="#"]')];
const codigo = document.querySelector('#codigo');
function marcar() {
  const fim = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const n = fim || codigo.getBoundingClientRect().top < innerHeight * .45 ? 1 : 0;
  abas.forEach((a, i) => (i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}
addEventListener('scroll', marcar, { passive: true });
marcar();

// Os quadrados acendem por onde o ponteiro passa.
document.querySelector('#graf').addEventListener('pointerover', e => {
  if (reduzir.matches || e.target.tagName !== 'rect') return;
  e.target.classList.add('aceso');
  setTimeout(() => e.target.classList.remove('aceso'), 120);
});

// Datas, estrelas e seguidores vêm do GitHub. Sem resposta, ficam os valores da página.
const relativo = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
function ha(data) {
  const s = (new Date(data) - Date.now()) / 1000;
  for (const [u, n] of [['year', 31536e3], ['month', 2592e3], ['day', 86400], ['hour', 3600], ['minute', 60]])
    if (-s >= n) return 'atualizado ' + relativo.format(Math.trunc(s / n), u);
  return 'atualizado agora';
}
function datas() {
  document.querySelectorAll('time').forEach(t => {
    t.textContent = ha(t.dateTime);
    t.title = new Date(t.dateTime).toLocaleString('pt-BR');
  });
}
datas();
const milhar = n => (n < 1000 ? String(n) : (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil');
function aplicar({ repos, seguidores }) {
  for (const el of document.querySelectorAll('[data-repo]')) {
    const r = repos[el.dataset.repo];
    if (!r) continue;
    const est = el.querySelector('.est'), fk = el.querySelector('.fk'), t = el.querySelector('time'), l = el.querySelector('.lang');
    est.hidden = !r.e;
    est.querySelector('span').textContent = milhar(r.e);
    est.title = 'estrelas';
    if (fk) fk.querySelector('span').textContent = milhar(r.f);
    if (t) t.dateTime = r.d;
    if (r.l) { l.dataset.l = r.l; l.querySelector('span').textContent = r.l; }
  }
  if (seguidores) document.querySelector('#seg').textContent = milhar(seguidores);
  datas();
}
(async () => {
  const chave = 'ej-github';
  try {
    const g = JSON.parse(localStorage.getItem(chave));
    if (g && Date.now() - g.em < 36e5) return aplicar(g);
  } catch {}
  try {
    const pega = u => fetch('https://api.github.com/users/ElemarJR' + u).then(r => (r.ok ? r.json() : Promise.reject(r.status)));
    const [lista, eu] = await Promise.all([pega('/repos?per_page=100&sort=pushed'), pega('')]);
    const g = { em: Date.now(), seguidores: eu.followers, repos: {} };
    for (const r of lista) g.repos[r.name] = { e: r.stargazers_count, f: r.forks_count, d: r.pushed_at, l: r.language };
    aplicar(g);
    try { localStorage.setItem(chave, JSON.stringify(g)); } catch {}
  } catch {}
})();
