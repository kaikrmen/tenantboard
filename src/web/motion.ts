/** True for people who asked their system for less movement. Everything then just appears. */
export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Springs past the target a little and settles, like a key dropped on a table. */
export const settle =
  'linear(0, 0.26 8%, 0.62 18%, 0.9 28%, 1.02 38%, 1.04 46%, 1.015 62%, 0.998 78%, 1)';

/** Plays keyframes and resolves when they are over, at once if movement is not wanted. */
export async function play(
  element: Element | null,
  keyframes: Keyframe[],
  options: KeyframeAnimationOptions,
): Promise<void> {
  if (!element || prefersStill()) return;
  // A cancelled animation rejects. The next state is already on screen then.
  await element.animate(keyframes, { fill: 'both', ...options }).finished.catch(() => {});
}
