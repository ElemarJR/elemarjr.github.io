const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
const cartoes = [...document.querySelectorAll('.cartao')];
const limite = (n, min, max) => Math.max(min, Math.min(n, max));

// A moldura fica parada para a inclinação não alterar a leitura do cursor.
for (const cartao of cartoes) {
  const capa = cartao.querySelector('.miniatura');
  const video = cartao.querySelector('video');
  let sobre = false;

  function atualizar() {
    const ativo = !reduzir.matches && (sobre || cartao.matches(':focus-visible'));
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
  cartao.addEventListener('focus', atualizar);
  cartao.addEventListener('blur', atualizar);
  reduzir.addEventListener('change', atualizar);

  cartao.addEventListener('pointermove', e => {
    if (reduzir.matches || e.pointerType === 'touch') return;
    const r = cartao.getBoundingClientRect();
    const x = limite((e.clientX - r.left) / r.width, 0, 1);
    const y = limite((e.clientY - r.top) / capa.offsetHeight, 0, 1);
    capa.style.setProperty('--rx', (0.5 - y) * 18 + 'deg');
    capa.style.setProperty('--ry', -7 + (x - 0.5) * 12 + 'deg');
    capa.style.setProperty('--gx', x * 100 + '%');
    capa.style.setProperty('--gy', y * 100 + '%');
  });
}
