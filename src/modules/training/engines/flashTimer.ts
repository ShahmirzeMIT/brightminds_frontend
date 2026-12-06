/**
 * Flash timing engine. Deliberately framework-free: timing is driven by absolute deadlines
 * (performance.now) rather than by React renders or animation callbacks, so animation cost
 * and re-renders can never shift when a number appears or disappears.
 */
export const GAP_RATIO = 0.2;   // trailing blank slice of every interval so equal consecutive numbers stay distinguishable
export const MAX_GAP_MS = 120;

export function waitUntil(deadline: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new DOMException('Aborted', 'AbortError'));
    const id = setTimeout(() => { signal?.removeEventListener('abort', onAbort); resolve(); }, Math.max(0, deadline - performance.now()));
    const onAbort = () => { clearTimeout(id); reject(new DOMException('Aborted', 'AbortError')); };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export interface FlashHooks {
  onShow: (index: number, frame: string, shownAt: number) => void;
  onHide: (index: number, hiddenAt: number) => void;
}
/** Shows each frame for (interval − gap), hides it for the gap, so frame i starts at t0 + i·interval with no cumulative drift. */
export async function runFlash(frames: string[], intervalMs: number, hooks: FlashHooks, signal?: AbortSignal) {
  const gap = Math.min(MAX_GAP_MS, Math.round(intervalMs * GAP_RATIO));
  const t0 = performance.now();
  for (let i = 0; i < frames.length; i++) {
    const start = t0 + i * intervalMs;
    await waitUntil(start, signal);
    hooks.onShow(i, frames[i], performance.now());
    await waitUntil(start + intervalMs - gap, signal);
    hooks.onHide(i, performance.now());
  }
  await waitUntil(t0 + frames.length * intervalMs, signal);
}

import type { TrainingExample } from '@brightminds/shared';
const SYMBOL = { multiply: '×', divide: '÷' } as const;
/** Visual frames for an example. Multiply/divide show the whole expression as one frame held for 2 intervals. */
export function framesFor(ex: TrainingExample): { frames: string[]; intervalFactor: number } {
  if (ex.operation === 'addsub') return { frames: ex.numbers.map((n) => String(n)), intervalFactor: 1 };
  return { frames: [`${ex.numbers[0]} ${SYMBOL[ex.operation]} ${ex.numbers[1]}`], intervalFactor: 2 };
}
