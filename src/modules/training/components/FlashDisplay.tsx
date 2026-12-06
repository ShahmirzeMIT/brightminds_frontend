import type { TrainingConfig } from '@brightminds/shared';

// Readable on the white stage.
const COLORS = ['#1e1b4b', '#dc2626', '#2563eb', '#16a34a', '#9333ea', '#ea580c', '#0891b2'];
const FONTS = ['Inter, system-ui, sans-serif', 'Georgia, serif', '"Courier New", monospace', '"Trebuchet MS", sans-serif'];
// deterministic per-frame randomness (keeps renders pure, avoids reshuffles on re-render)
const pick = <T,>(arr: T[], k: number, salt: number) => arr[Math.abs(Math.floor(Math.sin(k * 12.9898 + salt) * 43758.5453)) % arr.length];

/**
 * One flashed number. Every number is centred on the same spot (grid layout), and the entry animation only
 * touches opacity and the separate CSS `scale` property — so no animation can move the number off-screen.
 * Timing is owned by flashTimer; the 90 ms pop is cosmetic.
 */
export const FlashDisplay = ({ frame, config }: { frame: { text: string; key: number } | null; config: TrainingConfig }) => {
  if (!frame) return <div className="flash-stage" aria-live="off" />;
  const k = frame.key;
  return (
    <div className="flash-stage" aria-live="off">
      <div key={k} className="bm-flash-num" style={{
        fontSize: `min(${config.fontSize}px, 78vh, 38vw)`,
        color: config.randomColor ? pick(COLORS, k, 1) : undefined,
        fontFamily: config.randomFont ? pick(FONTS, k, 2) : undefined,
      }}>{frame.text}</div>
    </div>
  );
};
