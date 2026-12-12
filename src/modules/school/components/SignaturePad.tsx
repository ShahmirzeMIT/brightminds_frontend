import { ClearOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

const PAD = 12; // px of empty space kept around the drawn strokes
const MAX_W = 600; // exported width cap: keeps the PNG a few KB

/**
 * Draw-your-signature box (finger, mouse or stylus). Reports a cropped PNG data URL of the strokes,
 * or null while it is empty, so the parent can require a signature before sending.
 */
export const SignaturePad = ({ onChange, height = 180 }: { onChange: (png: string | null) => void; height?: number }) => {
  const { t } = useTranslation();
  const canvas = useRef<HTMLCanvasElement>(null);
  const box = useRef({ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);
  const exportRef = useRef<() => void>(() => undefined);

  // Size the bitmap to the element (and the screen's pixel ratio) so lines stay sharp.
  useEffect(() => {
    const c = canvas.current!;
    let cssW = 0; let cssH = 0;
    const fit = () => {
      const r = c.getBoundingClientRect(); const dpr = window.devicePixelRatio || 1;
      const w = Math.round(r.width * dpr); const h = Math.round(r.height * dpr);
      // Phones report "resizes" for many reasons (keyboard closing, address bar hiding): only act on a real change.
      if (!w || !h || (w === c.width && h === c.height)) return;
      const drawn = Number.isFinite(box.current.minX);
      let snapshot: HTMLCanvasElement | null = null;
      if (drawn && c.width && c.height) {
        snapshot = document.createElement('canvas'); snapshot.width = c.width; snapshot.height = c.height;
        snapshot.getContext('2d')!.drawImage(c, 0, 0);
      }
      const sx = cssW ? r.width / cssW : 1; const sy = cssH ? r.height / cssH : 1;
      c.width = w; c.height = h; cssW = r.width; cssH = r.height; // setting the size clears the bitmap
      const g = c.getContext('2d')!;
      if (snapshot) g.drawImage(snapshot, 0, 0, w, h); // keep what was drawn, stretched to the new size
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineWidth = 2.4; g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#0f1f73';
      if (drawn && snapshot) {
        const b = box.current; box.current = { minX: b.minX * sx, maxX: b.maxX * sx, minY: b.minY * sy, maxY: b.maxY * sy };
        exportRef.current();
      }
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(c);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const point = (e: React.PointerEvent) => { const r = canvas.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const grow = (p: { x: number; y: number }) => {
    const b = box.current;
    b.minX = Math.min(b.minX, p.x); b.minY = Math.min(b.minY, p.y); b.maxX = Math.max(b.maxX, p.x); b.maxY = Math.max(b.maxY, p.y);
  };
  const exportPng = () => {
    const b = box.current; const c = canvas.current!;
    if (!Number.isFinite(b.minX) || b.maxX - b.minX < 8) return onChange(null); // a dot or a tap is not a signature
    const dpr = c.width / c.getBoundingClientRect().width;
    const sx = Math.max(0, b.minX - PAD) * dpr, sy = Math.max(0, b.minY - PAD) * dpr;
    const sw = Math.min(c.width - sx, (b.maxX - b.minX + PAD * 2) * dpr), sh = Math.min(c.height - sy, (b.maxY - b.minY + PAD * 2) * dpr);
    const scale = Math.min(1, MAX_W / sw);
    const out = document.createElement('canvas');
    out.width = Math.max(1, Math.round(sw * scale)); out.height = Math.max(1, Math.round(sh * scale));
    out.getContext('2d')!.drawImage(c, sx, sy, sw, sh, 0, 0, out.width, out.height);
    onChange(out.toDataURL('image/png'));
  };

  const down = (e: React.PointerEvent) => {
    e.preventDefault(); canvas.current!.setPointerCapture(e.pointerId);
    drawing.current = true; const p = point(e); last.current = p; grow(p);
    const g = canvas.current!.getContext('2d')!; g.beginPath(); g.arc(p.x, p.y, 1.1, 0, Math.PI * 2); g.fillStyle = '#0f1f73'; g.fill();
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current || !last.current) return;
    const p = point(e); const g = canvas.current!.getContext('2d')!;
    g.beginPath(); g.moveTo(last.current.x, last.current.y); g.lineTo(p.x, p.y); g.stroke();
    last.current = p; grow(p);
  };
  exportRef.current = exportPng;
  const up = () => { if (!drawing.current) return; drawing.current = false; last.current = null; exportPng(); };
  const clear = () => {
    const c = canvas.current!; c.getContext('2d')!.clearRect(0, 0, c.width, c.height);
    box.current = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity }; onChange(null);
  };

  return (
    <div className="bm-sign-pad">
      <canvas ref={canvas} style={{ height }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}
        aria-label={t('contract.signHere')} role="img" />
      <span className="bm-sign-hint">{t('contract.signHere')}</span>
      <Button size="small" type="text" icon={<ClearOutlined />} onClick={clear} className="bm-sign-clear">{t('contract.signClear')}</Button>
    </div>
  );
};
