export const HOVER_RELEASE_SECONDS = 1.25;
const ease = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
const cycle = (seconds, period) => Math.sin(seconds * Math.PI * 2 / period);

/** A bounded orbit lets the camera return to its scroll path without a long spin. */
export function sampleTempleHover(seconds, releasedAt = null) {
  const time = Math.max(0, seconds);
  const release = releasedAt === null ? 1 : 1 - ease((time - releasedAt) / HOVER_RELEASE_SECONDS);
  const weight = ease(time / 1.8) * release;
  return {
    lift: weight * (1 + 0.24 * cycle(time, 7.5)),
    orbit: weight * 0.16 * cycle(time, 26),
    elevation: weight * 0.45 * cycle(time, 13),
    tilt: weight * 0.003 * cycle(time, 11),
  };
}
