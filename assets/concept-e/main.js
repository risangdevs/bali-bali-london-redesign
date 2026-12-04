import { HOVER_RELEASE_SECONDS, sampleTempleHover } from './temple-hover.js?v=6f8ab34ca1';

const root = document.documentElement;
const entrance = document.querySelector('.entrance');
const header = document.querySelector('.nav');
const world = document.querySelector('.temple-world');
const flowerStage = document.querySelector('.flower-stage');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktop = window.matchMedia('(min-width: 768px)');
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = (a, b, value) => { const t = clamp((value - a) / (b - a)); return t * t * (3 - 2 * t); };
let temple = null, flower = null, modulePromise = null, generation = 0, graphicsFailed = false;
let raf = 0, latestProgress = 0, pointer = 0, sampledPointer = 0;
let flowerVisible = false, flowerPending = false, lastRendered = NaN;
let hoverTime = 0, hoverReleasedAt = window.scrollY > 1 ? -HOVER_RELEASE_SECONDS : null;
let lastFrameAt = null, lastAnimationRenderAt = -Infinity, lastDOMProgress = NaN, wasHovering = false;
const sceneModule = () => modulePromise ||= import('./scene.js?v=f94315187b');
const motionAllowed = () => desktop.matches && !reduce.matches && !graphicsFailed && !navigator.connection?.saveData;
const renderRequested = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(update); };

function update(timestamp) {
  raf = 0;
  const delta = lastFrameAt === null ? 0 : Math.min(Math.max(0, (timestamp - lastFrameAt) / 1000), 0.05);
  lastFrameAt = timestamp;
  const rect = entrance.getBoundingClientRect();
  const distance = Math.max(1, entrance.offsetHeight - window.innerHeight);
  const progress = motionAllowed() ? clamp(-rect.top / distance) : 0;
  latestProgress = progress;
  if (progress !== lastDOMProgress) {
    entrance.style.setProperty('--journey', progress.toFixed(4));
    entrance.style.setProperty('--intro-opacity', (1 - smooth(0.1, 0.48, progress)).toFixed(4));
    entrance.style.setProperty('--temple-opacity', (1 - smooth(0.52, 0.88, progress)).toFixed(4));
    entrance.style.setProperty('--arrival-opacity', smooth(0.5, 0.88, progress).toFixed(4));
    entrance.style.setProperty('--poster-scale', (1 + progress * 0.15).toFixed(4));
    const introHidden = progress > 0.48;
    document.querySelector('.entrance-copy').inert = introHidden;
    document.querySelector('.entrance-bottom').inert = introHidden;
    lastDOMProgress = progress;
  }
  header.classList.toggle('is-solid', rect.bottom < 110);
  const templeVisible = rect.bottom > 0 && rect.top < window.innerHeight && progress < 0.92;
  if (temple && templeVisible && motionAllowed()) hoverTime += delta;
  if (!templeVisible && hoverReleasedAt !== null) hoverTime = Math.max(hoverTime, hoverReleasedAt + HOVER_RELEASE_SECONDS);
  const hovering = !!temple && templeVisible && motionAllowed() && (hoverReleasedAt === null || hoverTime - hoverReleasedAt < HOVER_RELEASE_SECONDS);
  sampledPointer += (pointer - sampledPointer) * 0.12;
  if (temple && templeVisible && (progress !== lastRendered || Math.abs(pointer - sampledPointer) > 0.002 || (hovering && timestamp - lastAnimationRenderAt >= 1000 / 30) || (wasHovering && !hovering))) {
    temple.render(progress, sampledPointer, sampleTempleHover(hoverTime, hoverReleasedAt));
    lastRendered = progress;
    lastAnimationRenderAt = timestamp;
  }
  wasHovering = hovering;
  if (flower && flowerVisible) {
    const bounds = flowerStage.getBoundingClientRect();
    flower.render(clamp((window.innerHeight - bounds.top) / (window.innerHeight + bounds.height)));
  }
  if (hovering || (temple && templeVisible && Math.abs(pointer - sampledPointer) > 0.002)) renderRequested();
  else lastFrameAt = null;
}

function releaseHover() {
  if (hoverReleasedAt === null) hoverReleasedAt = hoverTime;
  renderRequested();
}

async function configureMotion() {
  const token = ++generation;
  root.classList.toggle('still-mode', !motionAllowed());
  world.classList.remove('is-live');
  temple?.dispose(); temple = null;
  flower?.dispose(); flower = null;
  flowerStage.classList.remove('is-live');
  lastRendered = NaN;
  lastFrameAt = null;
  lastDOMProgress = NaN;
  renderRequested();
  if (!motionAllowed()) return;
  try {
    const api = await sceneModule();
    if (token !== generation) return;
    const instance = await api.createTemple(document.querySelector('#temple-canvas'));
    if (token !== generation) { instance.dispose(); return; }
    temple = instance;
    temple.render(latestProgress, sampledPointer);
    world.classList.add('is-live');
    renderRequested();
    if (flowerVisible) loadFlower();
  } catch (error) {
    if (token !== generation) return;
    graphicsFailed = true;
    root.classList.add('still-mode');
    world.classList.remove('is-live');
    console.warn('Concept E retained its temple poster:', error.message);
    renderRequested();
  }
}

async function loadFlower() {
  if (flower || flowerPending || !motionAllowed()) return;
  flowerPending = true;
  const token = generation;
  try {
    const api = await sceneModule();
    if (token !== generation) return;
    const instance = await api.createFlower(document.querySelector('#flower-canvas'));
    if (token !== generation) { instance.dispose(); return; }
    flower = instance; flowerStage.classList.add('is-live'); renderRequested();
  } catch { /* A flower poster remains; this detail never blocks reading. */ }
  finally { flowerPending = false; }
}

window.addEventListener('scroll', () => { if (window.scrollY > 1) releaseHover(); renderRequested(); }, { passive: true });
window.addEventListener('wheel', event => { if (event.deltaY) releaseHover(); }, { passive: true });
window.addEventListener('touchmove', releaseHover, { passive: true });
window.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.target?.closest?.('input, textarea, select, button, [contenteditable="true"]')) return;
  if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' '].includes(event.key)) releaseHover();
});
window.addEventListener('resize', () => { temple?.resize(); flower?.resize(); lastRendered = NaN; renderRequested(); }, { passive: true });
window.addEventListener('pointermove', event => {
  if (!motionAllowed() || event.pointerType !== 'mouse') return;
  pointer = (event.clientX / window.innerWidth - 0.5) * 2; renderRequested();
}, { passive: true });
document.addEventListener('visibilitychange', () => { lastFrameAt = null; if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else renderRequested(); });
reduce.addEventListener('change', configureMotion);
desktop.addEventListener('change', configureMotion);
document.querySelector('#temple-canvas').addEventListener('webglcontextlost', event => {
  event.preventDefault();
  ++generation; graphicsFailed = true; temple?.dispose(); temple = null;
  world.classList.remove('is-live'); root.classList.add('still-mode'); renderRequested();
});
document.querySelector('#flower-canvas').addEventListener('webglcontextlost', event => {
  event.preventDefault(); flower?.dispose(); flower = null; flowerStage.classList.remove('is-live');
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => { flowerVisible = entries[0].isIntersecting; if (flowerVisible) { loadFlower(); renderRequested(); } }, { rootMargin: '150px' }).observe(flowerStage);
}
window.addEventListener('pagehide', event => {
  cancelAnimationFrame(raf); raf = 0;
  lastFrameAt = null;
  if (!event.persisted) { ++generation; temple?.dispose(); flower?.dispose(); }
});
window.addEventListener('pageshow', renderRequested);
configureMotion();
