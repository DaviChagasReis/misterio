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
const carouselImagesList = [
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.53.jpeg',
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.53 (1).jpeg',
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.53 (2).jpeg',
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.54.jpeg',
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.54 (1).jpeg',
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.54 (2).jpeg',
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.54 (3).jpeg',
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.55.jpeg',
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.55 (1).jpeg',
  'assets/carousel/WhatsApp Image 2026-08-31 at 14.23.55 (2).jpeg',
];

const carousel = document.getElementById('carousel');
const carouselTrack = document.getElementById('carouselTrack');
const carouselDots = document.getElementById('carouselDots');
const carouselClose = document.getElementById('carouselClose');
const carouselPrev = document.getElementById('carouselPrev');
const carouselNext = document.getElementById('carouselNext');
const carouselAudio = document.getElementById('carouselAudio');

const CAROUSEL_INTERVAL = 4000;
let carouselImages = [];
let carouselIndex = 0;
let carouselTimer = null;
let touchStartX = 0;
let bgWasPlaying = false;
let bgSavedTime = 0;

function imageExists(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(true);
    img.onerror = () => resolve(false);
    img.src = encodeURI(src);
  });
}

async function loadCarouselImages() {
  const found = [];

  for (const src of carouselImagesList) {
    if (await imageExists(src)) {
      found.push(src);
    }
  }

  if (!found.length) {
    const coverSrc = coverImg.getAttribute('src');
    if (coverSrc && await imageExists(coverSrc)) {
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
          <img src="${encodeURI(src)}" alt="Foto ${i + 1}">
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
}

function goToSlide(index, resetTimer) {
  const slides = carouselTrack.querySelectorAll('.carousel__slide');
  const dots = carouselDots.querySelectorAll('.carousel__dot');
  if (!slides.length) return;

  carouselIndex = (index + slides.length) % slides.length;

  slides.forEach((s, i) => s.classList.toggle('is-active', i === carouselIndex));
  dots.forEach((d, i) => d.classList.toggle('is-active', i === carouselIndex));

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

function openCarousel() {
  loadCarouselImages().then((images) => {
    if (!images.length) return;

    carouselImages = images;
    buildCarousel();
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
