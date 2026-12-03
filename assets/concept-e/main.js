const root = document.documentElement;
const entrance = document.querySelector('.entrance');
const header = document.querySelector('.nav');
const world = document.querySelector('.temple-world');
const toggle = document.querySelector('.motion-toggle');
const flowerStage = document.querySelector('.flower-stage');
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const desktop = window.matchMedia('(min-width: 768px)');
const clamp = value => Math.max(0, Math.min(1, value));
const smooth = (a, b, value) => { const t = clamp((value - a) / (b - a)); return t * t * (3 - 2 * t); };
let stillPreference = false;
try { stillPreference = sessionStorage.getItem('bali-bali-e-still') === 'true'; } catch {}
let temple = null, flower = null, modulePromise = null, generation = 0, graphicsFailed = false;
let raf = 0, latestProgress = 0, pointer = 0, sampledPointer = 0;
let flowerVisible = false, flowerPending = false, lastRendered = NaN;
const sceneModule = () => modulePromise ||= import('./scene.js');
const motionAllowed = () => desktop.matches && !reduce.matches && !stillPreference && !graphicsFailed && !navigator.connection?.saveData;
const renderRequested = () => { if (!raf && !document.hidden) raf = requestAnimationFrame(update); };

function update() {
  raf = 0;
  const rect = entrance.getBoundingClientRect();
  const distance = Math.max(1, entrance.offsetHeight - window.innerHeight);
  const progress = motionAllowed() ? clamp(-rect.top / distance) : 0;
  latestProgress = progress;
  entrance.style.setProperty('--journey', progress.toFixed(4));
  entrance.style.setProperty('--intro-opacity', (1 - smooth(0.1, 0.48, progress)).toFixed(4));
  entrance.style.setProperty('--temple-opacity', (1 - smooth(0.52, 0.88, progress)).toFixed(4));
  entrance.style.setProperty('--arrival-opacity', smooth(0.5, 0.88, progress).toFixed(4));
  entrance.style.setProperty('--poster-scale', (1 + progress * 0.15).toFixed(4));
  // The faded introduction must not leave invisible interactive controls.
  const introHidden = progress > 0.48;
  document.querySelector('.entrance-copy').inert = introHidden;
  document.querySelector('.entrance-bottom').inert = introHidden;
  header.classList.toggle('is-solid', rect.bottom < 110);
  sampledPointer += (pointer - sampledPointer) * 0.12;
  if (temple && rect.bottom > 0 && rect.top < window.innerHeight && progress < 0.92 && (progress !== lastRendered || Math.abs(pointer - sampledPointer) > 0.002)) {
    temple.render(progress, sampledPointer); lastRendered = progress;
  }
  if (flower && flowerVisible) {
    const bounds = flowerStage.getBoundingClientRect();
    flower.render(clamp((window.innerHeight - bounds.top) / (window.innerHeight + bounds.height)));
  }
  if (temple && rect.bottom > 0 && progress < 0.9 && Math.abs(pointer - sampledPointer) > 0.002) renderRequested();
}

async function configureMotion() {
  const token = ++generation;
  root.classList.toggle('still-mode', !motionAllowed());
  toggle.hidden = !desktop.matches || reduce.matches || !!navigator.connection?.saveData;
  toggle.textContent = stillPreference ? 'Enable motion' : 'Use still image';
  toggle.setAttribute('aria-pressed', String(stillPreference));
  world.classList.remove('is-live');
  temple?.dispose(); temple = null;
  flower?.dispose(); flower = null;
  flowerStage.classList.remove('is-live');
  lastRendered = NaN;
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
    toggle.hidden = true;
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

toggle.addEventListener('click', () => {
  const previousScroll = window.scrollY;
  const previousHeight = entrance.offsetHeight;
  const previousBottom = entrance.getBoundingClientRect().bottom;
  stillPreference = !stillPreference;
  try { sessionStorage.setItem('bali-bali-e-still', String(stillPreference)); } catch {}
  configureMotion();
  // Keep the restaurant reading position when changing the introduction's height.
  const newHeight = entrance.offsetHeight;
  const destination = previousBottom <= 0 ? previousScroll + newHeight - previousHeight : Math.min(previousScroll, Math.max(0, newHeight - window.innerHeight));
  window.scrollTo({ top: Math.max(0, destination), behavior: 'instant' });
});
window.addEventListener('scroll', renderRequested, { passive: true });
window.addEventListener('resize', () => { temple?.resize(); flower?.resize(); lastRendered = NaN; renderRequested(); }, { passive: true });
window.addEventListener('pointermove', event => {
  if (!motionAllowed() || event.pointerType !== 'mouse') return;
  pointer = (event.clientX / window.innerWidth - 0.5) * 2; renderRequested();
}, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else renderRequested(); });
reduce.addEventListener('change', configureMotion);
desktop.addEventListener('change', configureMotion);
document.querySelector('#temple-canvas').addEventListener('webglcontextlost', event => {
  event.preventDefault();
  ++generation; graphicsFailed = true; temple?.dispose(); temple = null;
  world.classList.remove('is-live'); root.classList.add('still-mode'); toggle.hidden = true; renderRequested();
});
document.querySelector('#flower-canvas').addEventListener('webglcontextlost', event => {
  event.preventDefault(); flower?.dispose(); flower = null; flowerStage.classList.remove('is-live');
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(entries => { flowerVisible = entries[0].isIntersecting; if (flowerVisible) { loadFlower(); renderRequested(); } }, { rootMargin: '150px' }).observe(flowerStage);
}
window.addEventListener('pagehide', event => {
  cancelAnimationFrame(raf); raf = 0;
  if (!event.persisted) { ++generation; temple?.dispose(); flower?.dispose(); }
});
window.addEventListener('pageshow', renderRequested);
configureMotion();
