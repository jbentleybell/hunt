'use strict';

const menu = document.querySelector('#navigation');
const toggle = document.querySelector('.menu-toggle');
const navLinks = [...menu.querySelectorAll('a')];

function showMenu(open) {
  menu.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}

toggle.addEventListener('click', () => {
  const open = !menu.classList.contains('open');
  showMenu(open);
  if (open) navLinks[0].focus({preventScroll: true});
});
document.addEventListener('focusin', event => {
  if (!menu.contains(event.target) && event.target !== toggle) showMenu(false);
});
matchMedia('(max-width:824px)').addEventListener('change', () => showMenu(false));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) showMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    showMenu(false);
    toggle.focus();
  }
});
window.addEventListener('hashchange', markLink);
function markLink() {
  const hash = location.hash === '#top' ? '#game' : location.hash || '#game';
  for (const link of navLinks) {
    if (link.hash === hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
}
markLink();

// Keep the native download link working even without JavaScript. Show the
// first-open instructions while the ZIP downloads, without a second click.
const firstLaunch = document.querySelector('#first-launch');
if (firstLaunch) {
  for (const link of document.querySelectorAll('a[download], a[href="#get"]')) {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
      for (const item of firstLaunch.querySelectorAll('[data-setup]')) item.open = true;
      if (link.hasAttribute('download')) {
        firstLaunch.querySelector('summary').focus({preventScroll: true});
        firstLaunch.scrollIntoView();
      }
    });
  }
}

const deviceButtons = document.querySelectorAll('button[data-device]');
const bindings = document.querySelector('.bindings');
for (const button of deviceButtons) {
  button.addEventListener('click', () => {
    bindings.dataset.device = button.dataset.device;
    for (const item of deviceButtons) item.setAttribute('aria-pressed', String(button === item));
  });
}

const strip = document.querySelector('#captures');
const captures = [...strip.querySelectorAll('.capture')];
const viewer = document.querySelector('#viewer');
const stage = viewer.querySelector('.stage');
let current = 0;

function shiftStrip(step) {
  // Keep fractional card widths. Rounding a stride and multiplying it can
  // land on the current card again near the end of a narrow gallery.
  const first = captures[0].getBoundingClientRect().left;
  const end = strip.scrollWidth - strip.clientWidth;
  const stops = captures.map(item => Math.min(end, item.getBoundingClientRect().left - first));
  const position = step < 0
    ? stops.reverse().find(left => left < strip.scrollLeft - 2) ?? end
    : stops.find(left => left > strip.scrollLeft + 2) ?? 0;
  strip.scrollTo({left: position, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
}
for (const button of document.querySelectorAll('.gallery [data-step]')) {
  button.addEventListener('click', () => shiftStrip(Number(button.dataset.step)));
}

function clearStage() {
  const video = stage.querySelector('video');
  if (video) video.pause();
  stage.replaceChildren();
}
function showMedia(index) {
  current = (index + captures.length) % captures.length;
  const item = captures[current];
  clearStage();
  const title = item.lastElementChild.textContent;
  const desc = item.dataset.description;
  viewer.querySelector('h2').textContent = title;
  viewer.querySelector('p').textContent = desc;
  if (!viewer.open) viewer.showModal();
  if (item.hasAttribute('data-video')) {
    const video = document.createElement('video');
    video.controls = true;
    video.playsInline = true;
    video.poster = item.querySelector('img').src;
    video.src = item.href;
    video.setAttribute('aria-label', title);
    video.addEventListener('error', () => {
      const fallback = document.createElement('a');
      fallback.textContent = 'Open video file';
      fallback.href = item.href;
      viewer.querySelector('p').append(' ', fallback);
    });
    stage.append(video);
    video.play().catch(() => { /* The native play button remains available. */ });
  } else {
    const image = new Image();
    image.src = item.href;
    image.alt = item.querySelector('img').alt;
    stage.append(image);
  }
}

if (typeof viewer.showModal === 'function') {
  for (const link of [...captures, ...document.querySelectorAll('[data-watch], [data-scroll]')]) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const index = captures.findIndex(item => item.href === link.href);
      if (index < 0) return;
      event.preventDefault();
      showMedia(index);
    });
  }
}
viewer.querySelector('[data-close]').addEventListener('click', () => viewer.close());
viewer.addEventListener('close', clearStage);
viewer.addEventListener('click', event => {
  if (event.target !== viewer) return;
  const box = viewer.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) viewer.close();
});
for (const button of viewer.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => showMedia(current + Number(button.dataset.step)));
}
viewer.addEventListener('keydown', event => {
  if (event.target.tagName === 'VIDEO') return;
  if (event.key === 'ArrowLeft') showMedia(current - 1);
  if (event.key === 'ArrowRight') showMedia(current + 1);
});
