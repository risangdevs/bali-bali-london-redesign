export const HOVER_RELEASE_SECONDS = 1.25;
const ease = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
const cycle = (seconds, period) => Math.sin(seconds * Math.PI * 2 / period);

/** A stabilized drone drifts around the grounded temple, then rejoins the scroll path. */
export function sampleTempleHover(seconds, releasedAt = null) {
  const time = Math.max(0, seconds);
  const release = releasedAt === null ? 1 : 1 - ease((time - releasedAt) / HOVER_RELEASE_SECONDS);
  const weight = ease(time / 1.8) * release;
  return {
    orbit: weight * 0.16 * cycle(time, 26),
    elevation: weight * 0.7 * cycle(time, 13),
  };
}
