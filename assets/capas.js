const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
const cartoes = [...document.querySelectorAll('.cartao')];
const limite = (n, min, max) => Math.max(min, Math.min(n, max));

// A moldura fica parada para a inclinação não alterar a leitura do cursor.
for (const cartao of cartoes) {
  const capa = cartao.querySelector('.miniatura');
  function repouso() {
    cartao.classList.remove('ativo');
    capa.removeAttribute('style');
  }
  cartao.addEventListener('pointermove', e => {
    if (reduzir.matches || e.pointerType === 'touch') return;
    const r = cartao.getBoundingClientRect();
    const x = limite((e.clientX - r.left) / r.width, 0, 1);
    const y = limite((e.clientY - r.top) / capa.offsetHeight, 0, 1);
    cartao.classList.add('ativo');
    capa.style.setProperty('--rx', (0.5 - y) * 18 + 'deg');
    capa.style.setProperty('--ry', -7 + (x - 0.5) * 12 + 'deg');
    capa.style.setProperty('--gx', x * 100 + '%');
    capa.style.setProperty('--gy', y * 100 + '%');
    capa.style.setProperty('--px', (0.5 - x) * r.width * .045 + 'px');
    capa.style.setProperty('--py', (0.5 - y) * capa.offsetHeight * .03 + 'px');
  });
  cartao.addEventListener('pointerleave', repouso);
  cartao.addEventListener('pointercancel', repouso);
  reduzir.addEventListener('change', repouso);
}

let quadro;
function atualizar() {
  quadro = null;
  const alturas = cartoes.map(cartao => {
    const topo = cartao.getBoundingClientRect().top;
    const altura = cartao.querySelector('.miniatura').offsetHeight;
    const progresso = limite(1 - (2 * topo + altura) / innerHeight, -1, 1);
    return limite(progresso * .10, -.04, .04) * altura;
  });
  cartoes.forEach((cartao, i) => cartao.style.setProperty('--rolagem', alturas[i] + 'px'));
}
function agendar() {
  if (!reduzir.matches && !quadro) quadro = requestAnimationFrame(atualizar);
}
addEventListener('scroll', agendar, {passive: true});
addEventListener('resize', agendar);
reduzir.addEventListener('change', agendar);
document.fonts.ready.then(agendar);
agendar();
