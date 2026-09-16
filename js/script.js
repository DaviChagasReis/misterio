/* ==========================================================
   Nosso Tempo — script.js
   ========================================================== */

// ---------- Contador (cada informação em um card) ----------
const inicio = new Date(2026, 4, 4, 16, 25, 0); // 04/05/2026 16:25

const elDias  = document.getElementById('vDias');
const elHoras = document.getElementById('vHoras');
const elMin   = document.getElementById('vMin');
const elSeg   = document.getElementById('vSeg');

function pad(n) {
  return String(n).padStart(2, '0');
}

function atualizar() {
  let diff = Math.floor((Date.now() - inicio.getTime()) / 1000);
  if (diff < 0) diff = 0;

  elDias.textContent  = Math.floor(diff / 86400);
  elHoras.textContent = pad(Math.floor((diff % 86400) / 3600));
  elMin.textContent   = pad(Math.floor((diff % 3600) / 60));
  elSeg.textContent   = pad(diff % 60);
}

atualizar();
setInterval(atualizar, 1000);

// ---------- Foto (mostra se houver src no <img>) ----------
const coverImg = document.getElementById('coverImg');
const coverPlaceholder = document.getElementById('coverPlaceholder');

if (coverImg.getAttribute('src')) {
  coverImg.style.display = 'block';
  coverPlaceholder.style.display = 'none';
}

// ---------- Corações de fundo subindo ----------
const heartsBox = document.getElementById('hearts');
const emojis = ['\u2764', '\uD83D\uDC96', '\uD83D\uDC95', '\uD83D\uDC9E', '\uD83D\uDC97'];

function spawnHeart() {
  const h = document.createElement('div');
  h.className = 'fheart';
  h.textContent = emojis[Math.floor(Math.random() * emojis.length)];
  h.style.left = Math.random() * 100 + 'vw';
  h.style.fontSize = (16 + Math.random() * 26) + 'px';

  const dur = 6 + Math.random() * 6;
  h.style.animationDuration = dur + 's';
  h.style.opacity = 0.4 + Math.random() * 0.5;

  heartsBox.appendChild(h);
  setTimeout(() => h.remove(), dur * 1000);
}

setInterval(spawnHeart, 160);
for (let i = 0; i < 20; i++) setTimeout(spawnHeart, i * 120);

// ---------- Polaroid (referência antecipada para clique na tela inicial) ----------
const polaroid = document.getElementById('polaroid');

// ---------- Tela inicial: clique toca a música + burst ----------
const audio = document.getElementById('audio');
const enter = document.getElementById('enter');

audio.volume = 1;
audio.muted = false;

function tocar() {
  audio.muted = false;
  audio.volume = 1;
  const p = audio.play();
  if (p && p.catch) {
    p.catch(() => {
      // Se o navegador bloquear, tenta de novo no próximo toque
      document.addEventListener('click', () => audio.play(), { once: true });
      document.addEventListener('touchstart', () => audio.play(), { once: true });
    });
  }
}

function clickOnPolaroid(e) {
  const x = e.clientX ?? (e.touches && e.touches[0]?.clientX) ?? window.innerWidth / 2;
  const y = e.clientY ?? (e.touches && e.touches[0]?.clientY) ?? window.innerHeight / 2;
  const rect = polaroid.getBoundingClientRect();
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

enter.addEventListener('click', (e) => {
  tocar();

  const openCarouselOnSameClick = clickOnPolaroid(e);

  // Burst de corações a partir do ponto do clique
  for (let i = 0; i < 14; i++) {
    const b = document.createElement('div');
    b.className = 'burst';
    b.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    b.style.left = (e.clientX || window.innerWidth / 2) + 'px';
    b.style.top = (e.clientY || window.innerHeight / 2) + 'px';

    const ang = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 140;
    b.style.setProperty('--tx', Math.cos(ang) * dist + 'px');
    b.style.setProperty('--ty', Math.sin(ang) * dist + 'px');

    document.body.appendChild(b);
    setTimeout(() => b.remove(), 900);
  }

  enter.classList.add('hide');
  setTimeout(() => { enter.style.display = 'none'; }, 700);

  if (openCarouselOnSameClick) {
    setTimeout(openCarousel, 80);
  }
});

// ---------- Carrossel de fotos (clique na polaroid) ----------
// As fotos ficam em assets/carousel/ com nomes numéricos: 1.jpg, 2.jpg, 3.jpg...
// PARA ADICIONAR UMA FOTO NOVA: basta salvar o próximo número na pasta
// (ex.: 11.jpg). Não precisa mexer no código — o carrossel detecta sozinho
// quantas fotos existem. Aceita .jpg, .jpeg, .png e .webp.
const CAROUSEL_DIR  = 'assets/carousel/';
const CAROUSEL_EXTS = ['jpg', 'jpeg', 'png', 'webp'];
const CAROUSEL_MAX  = 200; // limite de segurança
const CAROUSEL_GAP  = 3;   // para de procurar após N números seguidos sem foto

const carousel = document.getElementById('carousel');
const carouselTrack = document.getElementById('carouselTrack');
const carouselDots = document.getElementById('carouselDots');
const carouselClose = document.getElementById('carouselClose');
const carouselPrev = document.getElementById('carouselPrev');
const carouselNext = document.getElementById('carouselNext');
const carouselAudio = document.getElementById('carouselAudio');
const carouselCounter = document.getElementById('carouselCounter');

// Acima deste número de fotos, as bolinhas dão lugar ao contador "3 / 28".
const CAROUSEL_MAX_DOTS = 12;

const CAROUSEL_INTERVAL = 4000;
let carouselImages = [];
let carouselIndex = 0;
let carouselTimer = null;
let touchStartX = 0;
let bgWasPlaying = false;
let bgSavedTime = 0;

// Tenta carregar um arquivo; devolve o próprio caminho se existir, senão null.
function tryImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload  = () => resolve(src);
    img.onerror = () => resolve(null);
    img.src = encodeURI(src);
  });
}

// Procura a foto de número n testando cada extensão aceita.
async function findNumberedImage(n) {
  for (const ext of CAROUSEL_EXTS) {
    const src = await tryImage(`${CAROUSEL_DIR}${n}.${ext}`);
    if (src) return src;
  }
  return null;
}

// Varre 1.jpg, 2.jpg, 3.jpg... até encontrar CAROUSEL_GAP números seguidos sem foto.
// Testa em blocos para não ficar lento quando há muitas fotos.
async function loadCarouselImages() {
  const found = [];
  const BLOCO = 10;

  for (let inicio = 1; inicio <= CAROUSEL_MAX; inicio += BLOCO) {
    const numeros = [];
    for (let n = inicio; n < inicio + BLOCO && n <= CAROUSEL_MAX; n++) numeros.push(n);

    const resultados = await Promise.all(numeros.map(findNumberedImage));

    let faltando = 0;
    for (const src of resultados) {
      if (src) {
        found.push(src);
        faltando = 0;
      } else {
        faltando++;
      }
    }

    // Se o bloco inteiro terminou com uma sequência de buracos, acabou.
    if (faltando >= CAROUSEL_GAP) break;
  }

  // Sem fotos numeradas? Usa a foto da capa como single.
  if (!found.length) {
    const coverSrc = coverImg.getAttribute('src');
    if (coverSrc && await tryImage(coverSrc)) {
      found.push(coverSrc);
    }
  }

  return found;
}

function buildCarousel() {
  carouselTrack.innerHTML = '';
  carouselDots.innerHTML = '';

  carouselImages.forEach((src, i) => {
    const slide = document.createElement('div');
    slide.className = 'carousel__slide' + (i === 0 ? ' is-active' : '');
    slide.innerHTML = `
      <figure class="polaroid polaroid--carousel" style="--tilt:${(i % 2 === 0 ? -3 : 2)}deg">
        <div class="frame">
          <img src="${encodeURI(src)}" alt="Foto ${i + 1} de ${carouselImages.length}"
               loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async">
        </div>
        <figcaption class="caption">Ester &amp; Davi &#10084;</figcaption>
      </figure>`;
    carouselTrack.appendChild(slide);

    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'carousel__dot' + (i === 0 ? ' is-active' : '');
    dot.setAttribute('aria-label', `Ir para foto ${i + 1}`);
    dot.addEventListener('click', () => goToSlide(i, true));
    carouselDots.appendChild(dot);
  });

  // Muitas fotos: esconde as bolinhas e mostra o contador no lugar.
  const muitas = carouselImages.length > CAROUSEL_MAX_DOTS;
  carouselDots.classList.toggle('is-hidden', muitas);
  carouselCounter.classList.toggle('is-visible', muitas);
}

function goToSlide(index, resetTimer) {
  const slides = carouselTrack.querySelectorAll('.carousel__slide');
  const dots = carouselDots.querySelectorAll('.carousel__dot');
  if (!slides.length) return;

  carouselIndex = (index + slides.length) % slides.length;

  slides.forEach((s, i) => s.classList.toggle('is-active', i === carouselIndex));
  dots.forEach((d, i) => d.classList.toggle('is-active', i === carouselIndex));

  carouselCounter.textContent = `${carouselIndex + 1} / ${slides.length}`;

  if (resetTimer) startCarouselTimer();
}

function nextSlide() {
  goToSlide(carouselIndex + 1, false);
}

function prevSlide() {
  goToSlide(carouselIndex - 1, false);
}

function startCarouselTimer() {
  clearInterval(carouselTimer);
  carouselTimer = setInterval(nextSlide, CAROUSEL_INTERVAL);
}

function stopCarouselTimer() {
  clearInterval(carouselTimer);
  carouselTimer = null;
}

function playCarouselMusic() {
  bgWasPlaying = !audio.paused;
  bgSavedTime = audio.currentTime;
  audio.pause();

  carouselAudio.volume = 1;
  carouselAudio.currentTime = 0;
  const p = carouselAudio.play();
  if (p && p.catch) p.catch(() => {});
}

function stopCarouselMusic() {
  carouselAudio.pause();
  carouselAudio.currentTime = 0;
}

function resumeMainMusic() {
  if (!bgWasPlaying) return;
  audio.currentTime = bgSavedTime;
  audio.play().catch(() => {});
}

// Guarda a lista já descoberta para não varrer a pasta toda vez que abrir.
let carouselReady = null;

function openCarousel() {
  if (!carouselReady) carouselReady = loadCarouselImages();

  carouselReady.then((images) => {
    if (!images.length) return;

    // Só remonta os slides se a lista mudou (primeira abertura).
    if (carouselImages !== images) {
      carouselImages = images;
      buildCarousel();
    }

    goToSlide(0, true);
    carousel.classList.add('is-open');
    carousel.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    playCarouselMusic();
  });
}

function closeCarousel() {
  carousel.classList.remove('is-open');
  carousel.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  stopCarouselTimer();
  stopCarouselMusic();
  resumeMainMusic();
}

polaroid.addEventListener('click', (e) => {
  e.stopPropagation();
  openCarousel();
});
polaroid.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    openCarousel();
  }
});

carouselClose.addEventListener('click', closeCarousel);
carousel.querySelector('.carousel__backdrop').addEventListener('click', closeCarousel);
carouselPrev.addEventListener('click', () => goToSlide(carouselIndex - 1, true));
carouselNext.addEventListener('click', () => goToSlide(carouselIndex + 1, true));

carouselTrack.addEventListener('touchstart', (e) => {
  touchStartX = e.changedTouches[0].screenX;
}, { passive: true });

carouselTrack.addEventListener('touchend', (e) => {
  const diff = e.changedTouches[0].screenX - touchStartX;
  if (Math.abs(diff) < 50) return;
  if (diff < 0) goToSlide(carouselIndex + 1, true);
  else goToSlide(carouselIndex - 1, true);
});

document.addEventListener('keydown', (e) => {
  if (!carousel.classList.contains('is-open')) return;
  if (e.key === 'Escape') closeCarousel();
  if (e.key === 'ArrowRight') goToSlide(carouselIndex + 1, true);
  if (e.key === 'ArrowLeft') goToSlide(carouselIndex - 1, true);
});
