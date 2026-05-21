/** Pliki z public/images — dodaj nowe zdjęcia do folderu i wpisz je tutaj */
const GALLERY = [
  {
    title: 'Między słońcem a cieniem',
    caption: 'Drzewo na plaży. Światło za koroną, statek na horyzoncie.',
    src: '/images/IMG_2920.jpeg',
    tall: true,
  },
  {
    title: 'Po tłumie',
    caption: 'Puste niebo nad morzem. Piasek pełen śladów, bez widzów.',
    src: '/images/IMG_1564.jpeg',
  },
  {
    title: 'Nabrzeże',
    caption: 'Spichlerze w odbiciu wody. Miasto oddycha powoli.',
    src: '/images/IMG_3606.jpeg',
  },
  {
    title: 'Jedna figura',
    caption: 'Promienie za chmurą. Skały trzymają ciszę.',
    src: '/images/IMG_1607.jpeg',
    wide: true,
  },
  {
    title: 'Za białym murem',
    caption: 'Krzyże pod górą. Wioska śpi na zboczu.',
    src: '/images/IMG_2877.jpeg',
    tall: true,
  },
];

const FALLBACK = GALLERY[0].src;
const PREVIEW = GALLERY;
const FULL = GALLERY;

const galleryEl = document.getElementById('gallery');
const fullGridEl = document.getElementById('gallery-full-grid');
const fullSection = document.getElementById('gallery-full');
const viewAllBtn = document.getElementById('view-all');
const workFooter = document.querySelector('.work-footer');
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const loader = document.getElementById('loader');
const header = document.querySelector('.header');
const menuBtn = document.querySelector('.header-menu');
const nav = document.getElementById('nav');

let allPhotos = [...PREVIEW];
let lightboxIndex = 0;

function cardMarkup(photo, index) {
  return `
    <button
      class="card${photo.tall ? ' card--tall' : ''}${photo.wide ? ' card--wide' : ''} reveal"
      type="button"
      data-index="${index}"
      style="--delay: ${index * 0.07}s"
      aria-label="Otwórz: ${photo.title}. ${photo.caption}"
    >
      <img
        src="${photo.src}"
        alt="${photo.title}. ${photo.caption}"
        loading="lazy"
        decoding="async"
        onerror="this.onerror=null;this.src='${FALLBACK}'"
      />
      <span class="card-shade"></span>
      <span class="card-meta">
        <span class="card-title">${photo.title}</span>
        <span class="card-caption">${photo.caption}</span>
      </span>
    </button>
  `;
}

function renderPreview() {
  galleryEl.innerHTML = PREVIEW.map((p, i) => cardMarkup(p, i)).join('');
  bindCards(galleryEl, PREVIEW);
  observeReveals(galleryEl);
}

function renderFull() {
  fullGridEl.innerHTML = FULL.map((p, i) => cardMarkup(p, i)).join('');
  bindCards(fullGridEl, FULL);
  observeReveals(fullGridEl);
}

function bindCards(container, photos) {
  container.querySelectorAll('.card').forEach((btn) => {
    btn.addEventListener('click', () => {
      allPhotos = photos;
      openLightbox(Number(btn.dataset.index));
    });
  });
}

function openLightbox(index) {
  lightboxIndex = index;
  const photo = allPhotos[index];
  lightboxImg.onerror = () => {
    lightboxImg.onerror = null;
    lightboxImg.src = FALLBACK;
  };
  lightboxImg.src = photo.src;
  lightboxImg.alt = photo.title;
  lightboxCaption.innerHTML = `<strong>${photo.title}</strong><span>${photo.caption}</span>`;
  lightbox.hidden = false;
  lightbox.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => lightbox.classList.add('is-open'));
  document.body.classList.add('no-scroll');
}

function closeLightbox() {
  lightbox.classList.remove('is-open');
  document.body.classList.remove('no-scroll');
  setTimeout(() => {
    lightbox.hidden = true;
    lightbox.setAttribute('aria-hidden', 'true');
    lightboxImg.src = '';
    lightboxImg.onerror = null;
  }, 400);
}

if (workFooter) {
  workFooter.hidden = true;
  fullSection.hidden = true;
}

viewAllBtn?.addEventListener('click', (e) => {
  e.preventDefault();
  const open = !fullSection.hidden;
  if (open) {
    fullSection.hidden = true;
    viewAllBtn.querySelector('span').textContent = 'Pełna galeria';
    return;
  }
  fullSection.hidden = false;
  viewAllBtn.querySelector('span').textContent = 'Zwiń galerię';
  if (!fullGridEl.children.length) renderFull();
  fullSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

document.querySelector('.lightbox-close').addEventListener('click', closeLightbox);
document.querySelector('.lightbox-backdrop')?.addEventListener('click', closeLightbox);

document.addEventListener('keydown', (e) => {
  if (lightbox.hidden) return;
  if (e.key === 'Escape') closeLightbox();
});

menuBtn.addEventListener('click', () => {
  const open = menuBtn.getAttribute('aria-expanded') === 'true';
  menuBtn.setAttribute('aria-expanded', String(!open));
  nav.classList.toggle('is-open', !open);
});

nav.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuBtn.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
  });
});

document.getElementById('year').textContent = String(new Date().getFullYear());

window.addEventListener(
  'scroll',
  () => header.classList.toggle('is-scrolled', window.scrollY > 24),
  { passive: true },
);

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' },
);

function observeReveals(root = document) {
  root.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
    revealObserver.observe(el);
  });
}

document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

window.addEventListener('load', () => {
  loader.classList.add('is-done');
  document.body.classList.add('is-loaded');
});

renderPreview();
