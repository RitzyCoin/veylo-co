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
const lightboxContent = document.querySelector('.lightbox-content');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxCaption = document.getElementById('lightbox-caption');
const loader = document.getElementById('loader');
const header = document.querySelector('.header');
const menuBtn = document.querySelector('.header-menu');
const nav = document.getElementById('nav');

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const ZOOM_MS = 900;
const ZOOM_EASE = 'cubic-bezier(0.33, 1, 0.68, 1)';

let allPhotos = [...PREVIEW];
let lightboxIndex = 0;
let isZooming = false;
let hiddenThumb = null;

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

/** Ten sam układ co #lightbox-img (max-height: 80vh) */
function getPreviewRect(sourceRect) {
  const aspect = sourceRect.width / sourceRect.height;
  const maxW = Math.min(window.innerWidth * 0.92, 1100);
  const maxH = window.innerHeight * 0.8;
  let height = maxH;
  let width = height * aspect;

  if (width > maxW) {
    width = maxW;
    height = width / aspect;
  }

  return {
    left: (window.innerWidth - width) / 2,
    top: (window.innerHeight - height) / 2,
    width,
    height,
  };
}

function resetLightboxLayout() {
  lightboxImg.style.cssText = '';
  if (lightboxContent) lightboxContent.style.cssText = '';
  lightboxCaption.style.cssText = '';
  lightbox.classList.remove('is-zooming');
  lightboxCaption.classList.remove('is-visible', 'is-fixed');
}

/** Po zoomie: wróć do normalnego układu zanim rodzic dostanie transform (inaczej fixed „ucieka” w róg). */
function settleZoomLayout() {
  lightboxImg.style.cssText = '';
  if (lightboxContent) {
    lightboxContent.style.transform = 'none';
    lightboxContent.style.transition = 'none';
  }
  lightbox.classList.remove('is-zooming');
}

/** Płynne powiększenie z miniatury do podglądu — jeden element, bez podmiany */
function zoomImage(img, from, to) {
  Object.assign(img.style, {
    position: 'fixed',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    margin: '0',
    maxWidth: 'none',
    maxHeight: 'none',
    objectFit: 'cover',
    zIndex: '360',
    opacity: '1',
    visibility: 'visible',
    transform: 'none',
    transition: 'none',
  });

  img.getBoundingClientRect();

  return new Promise((resolve) => {
    requestAnimationFrame(() => {
      img.style.transition = [
        `left ${ZOOM_MS}ms ${ZOOM_EASE}`,
        `top ${ZOOM_MS}ms ${ZOOM_EASE}`,
        `width ${ZOOM_MS}ms ${ZOOM_EASE}`,
        `height ${ZOOM_MS}ms ${ZOOM_EASE}`,
      ].join(', ');

      Object.assign(img.style, {
        left: `${to.left}px`,
        top: `${to.top}px`,
        width: `${to.width}px`,
        height: `${to.height}px`,
        objectFit: 'contain',
      });

      waitTransition(img, ZOOM_MS, 'width').then(resolve);
    });
  });
}

function placeCaptionBelow(rect) {
  lightboxCaption.classList.add('is-fixed');
  lightboxCaption.style.position = 'fixed';
  lightboxCaption.style.left = '50%';
  lightboxCaption.style.top = `${rect.top + rect.height + 28}px`;
  lightboxCaption.style.width = 'min(32rem, 92vw)';
  lightboxCaption.style.maxWidth = '92vw';
  lightboxCaption.style.zIndex = '360';
  lightboxCaption.style.margin = '0';
}

function showCaption() {
  lightboxCaption.classList.remove('is-visible');
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      lightboxCaption.classList.add('is-visible');
    });
  });
}

function waitTransition(el, ms, prop = 'transform') {
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    el.addEventListener(
      'transitionend',
      (e) => {
        if (e.target === el && e.propertyName === prop) finish();
      },
      { once: true },
    );
    setTimeout(finish, ms + 60);
  });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function applyLightboxPhoto(photo) {
  lightboxImg.onerror = () => {
    lightboxImg.onerror = null;
    lightboxImg.src = FALLBACK;
  };
  lightboxImg.src = photo.src;
  lightboxImg.alt = photo.title;
  lightboxCaption.innerHTML = `<strong>${photo.title}</strong><span>${photo.caption}</span>`;
}

function openLightbox(index) {
  lightboxIndex = index;
  resetLightboxLayout();
  applyLightboxPhoto(allPhotos[index]);
  lightbox.hidden = false;
  lightbox.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => {
    lightbox.classList.add('is-open');
    showCaption();
  });
  document.body.classList.add('no-scroll');
}

async function openLightboxWithZoom(thumb, index, photos) {
  if (isZooming) return;

  allPhotos = photos;
  lightboxIndex = index;
  const photo = allPhotos[index];

  if (prefersReducedMotion.matches) {
    openLightbox(index);
    return;
  }

  isZooming = true;
  hiddenThumb = thumb;

  const from = thumb.getBoundingClientRect();
  const to = getPreviewRect(from);

  resetLightboxLayout();
  applyLightboxPhoto(photo);

  lightbox.hidden = false;
  lightbox.setAttribute('aria-hidden', 'false');
  lightbox.classList.add('is-open', 'is-zooming');
  document.body.classList.add('no-scroll');

  thumb.style.visibility = 'hidden';

  try {
    await zoomImage(lightboxImg, from, to);
    settleZoomLayout();
    placeCaptionBelow(lightboxImg.getBoundingClientRect());
    showCaption();
  } catch (err) {
    console.error('Zoom error:', err);
    lightbox.classList.remove('is-zooming');
    openLightbox(index);
  } finally {
    thumb.style.visibility = '';
    hiddenThumb = null;
    isZooming = false;
  }
}

function bindCards(container, photos) {
  container.querySelectorAll('.card').forEach((btn) => {
    btn.addEventListener('click', () => {
      const thumb = btn.querySelector('img');
      const index = Number(btn.dataset.index);
      if (thumb) {
        openLightboxWithZoom(thumb, index, photos);
      } else {
        allPhotos = photos;
        openLightbox(index);
      }
    });
  });
}

function closeLightbox() {
  if (hiddenThumb) {
    hiddenThumb.style.visibility = '';
    hiddenThumb = null;
  }

  resetLightboxLayout();
  lightbox.classList.remove('is-open');
  document.body.classList.remove('no-scroll');
  isZooming = false;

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

const SPLASH_KEY = 'veylo-splash-seen';
const SPLASH_MS = 2500;

function finishSplash() {
  loader.classList.remove('is-playing');
  loader.classList.add('is-done');
  loader.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('splash-active');
  document.body.classList.add('is-loaded');
  try {
    sessionStorage.setItem(SPLASH_KEY, '1');
  } catch {
    /* private mode */
  }
}

function skipSplash() {
  loader.classList.add('is-done', 'is-skipped');
  loader.setAttribute('aria-hidden', 'true');
  document.body.classList.add('is-loaded');
}

function initSplash() {
  let seen = document.documentElement.classList.contains('splash-skipped');
  if (!seen) {
    try {
      seen = !!sessionStorage.getItem(SPLASH_KEY);
    } catch {
      seen = false;
    }
  }

  if (seen) {
    skipSplash();
    return;
  }

  if (prefersReducedMotion.matches) {
    finishSplash();
    return;
  }

  document.body.classList.add('splash-active');
  loader.classList.add('is-playing');
  loader.setAttribute('aria-hidden', 'false');

  window.setTimeout(finishSplash, SPLASH_MS);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initSplash);
} else {
  initSplash();
}

renderPreview();
