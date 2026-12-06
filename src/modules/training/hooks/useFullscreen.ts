import { useCallback, useEffect, useState } from 'react';

/**
 * Browser full screen for the training run. Browsers only allow entering it from a click,
 * so call `enter()` inside the Start button's handler. Where the API is missing (iPhone Safari)
 * the run screen still covers the whole window through CSS.
 */
export function enterFullscreen() {
  const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
  if (document.fullscreenElement) return;
  try {
    if (el.requestFullscreen) void el.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
    else el.webkitRequestFullscreen?.();
  } catch { /* not allowed here: the CSS overlay is enough */ }
}
export function exitFullscreen() {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
}

/** Leaves full screen when the run ends; exposes the current state for a toggle button. */
export function useRunFullscreen(running: boolean) {
  const [isFull, setIsFull] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const on = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);
  useEffect(() => { if (!running) exitFullscreen(); }, [running]);
  useEffect(() => () => exitFullscreen(), []); // leaving the page
  // While running, lock page scroll behind the overlay.
  useEffect(() => {
    if (!running) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [running]);
  const toggle = useCallback(() => (document.fullscreenElement ? exitFullscreen() : enterFullscreen()), []);
  return { isFull, toggle };
}
