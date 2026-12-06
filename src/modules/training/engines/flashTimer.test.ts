import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { framesFor, runFlash } from './flashTimer';

describe('flash timer', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows frame i at i×interval and hides it before the next', async () => {
    const shown: [number, number][] = []; const hidden: [number, number][] = [];
    const t0 = performance.now();
    const p = runFlash(['1', '2', '3'], 1000, { onShow: (i, _f, t) => shown.push([i, Math.round(t - t0)]), onHide: (i, t) => hidden.push([i, Math.round(t - t0)]) });
    await vi.advanceTimersByTimeAsync(3000); await p;
    expect(shown).toEqual([[0, 0], [1, 1000], [2, 2000]]);
    expect(hidden.map(([, t]) => t)).toEqual([880, 1880, 2880]); // 120 ms blank gap each
  });
  it('can be aborted mid-sequence', async () => {
    const ac = new AbortController(); const shown: number[] = [];
    const p = runFlash(['1', '2', '3'], 500, { onShow: (i) => shown.push(i), onHide: () => {} }, ac.signal);
    const caught = p.catch((e) => e.name);
    await vi.advanceTimersByTimeAsync(600); ac.abort();
    expect(await caught).toBe('AbortError'); expect(shown).toEqual([0, 1]);
  });
  it('builds frames per operation', () => {
    expect(framesFor({ numbers: [5, -2], operation: 'addsub' }).frames).toEqual(['5', '-2']);
    expect(framesFor({ numbers: [12, 3], operation: 'multiply' }).frames).toEqual(['12 × 3']);
  });
});
