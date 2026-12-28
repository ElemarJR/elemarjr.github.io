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
  });
  cartao.addEventListener('pointerleave', repouso);
  cartao.addEventListener('pointercancel', repouso);
  reduzir.addEventListener('change', repouso);
}

// Cada vídeo contém os 145 quadros da abertura original, a 24 fps.
// A rolagem escolhe o quadro nos dois sentidos, sem reprodução automática.
const percurso = document.querySelector('.percurso');
const grade = document.querySelector('.projetos');
const coluna = matchMedia('(max-width: 900px)');
const cenas = cartoes.map(cartao => {
  const video = cartao.querySelector('video');
  const cena = {cartao, video, trilho: cartao.parentElement, quadro: 0};
  // Durante um gesto rápido, decodifica só a posição mais recente.
  function posicionar() {
    if (video.readyState < 1 || video.seeking || video.error) return;
    const tempo = cena.quadro / 24;
    if (Math.abs(video.currentTime - tempo) > .015) video.currentTime = tempo;
  }
  cena.posicionar = posicionar;
  video.addEventListener('loadeddata', posicionar);
  video.addEventListener('seeked', posicionar);
  video.addEventListener('error', configurar);
  return cena;
});

let pedido;
function desenhar() {
  pedido = null;
  if (reduzir.matches) return;
  const telas = cenas.map(({trilho, cartao}) => {
    const bloco = coluna.matches ? trilho : percurso;
    const inicio = bloco.getBoundingClientRect().top + scrollY;
    const fixar = Math.min(240, Math.max(16, Math.round((innerHeight - bloco.firstElementChild.offsetHeight) * .48)));
    const partida = Math.max(0, inicio - fixar);
    const maximo = document.documentElement.scrollHeight - innerHeight;
    const altura = bloco.offsetHeight - (coluna.matches ? cartao : grade).offsetHeight;
    if (!bloco.classList.contains('sequencia')) return {fixar, t: 0};
    return {fixar, t: limite((scrollY - partida) / Math.max(1, Math.min(altura, maximo - partida)), 0, 1)};
  });
  cenas.forEach((cena, i) => {
    const {fixar, t} = telas[i];
    const bloco = coluna.matches ? cena.trilho : percurso;
    bloco.style.setProperty('--topo', fixar + 'px');
    const quadro = Math.round(144 * t);
    if (cena.quadro === quadro) return;
    cena.quadro = quadro;
    cena.cartao.style.setProperty('--progresso', t);
    cena.posicionar();
  });
}
function agendar() {
  if (!pedido && !reduzir.matches) pedido = requestAnimationFrame(desenhar);
}
function configurar() {
  const mover = !reduzir.matches && !navigator.connection?.saveData;
  percurso.classList.toggle('sequencia', mover && !coluna.matches &&
    cenas.some(c => !c.video.error));
  for (const cena of cenas) {
    const {video, trilho, cartao} = cena;
    trilho.classList.toggle('sequencia', mover && coluna.matches && !video.error);
    if (mover && !video.hasAttribute('src')) {
      video.preload = 'auto';
      video.src = video.dataset.src;
    } else if (!mover && video.hasAttribute('src')) {
      video.removeAttribute('src');
      video.load();
      cena.quadro = 0;
      cartao.style.removeProperty('--progresso');
    }
  }
  agendar();
}
addEventListener('scroll', agendar, {passive:true});
addEventListener('resize', configurar);
reduzir.addEventListener('change', configurar);
new ResizeObserver(agendar).observe(grade);
configurar();
