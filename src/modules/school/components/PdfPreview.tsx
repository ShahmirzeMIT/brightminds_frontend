import { Alert, Skeleton } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Draws every page of a PDF onto canvases with pdf.js, so it shows the same on phones too
 * (Android Chrome and many in-app browsers cannot show a PDF inside a page).
 * pdf.js is loaded only when a preview is opened. The legacy build also works on older iPhones.
 */
export const PdfPreview = ({ data }: { data: Blob }) => {
  const { t } = useTranslation();
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let cancelled = false;
    let destroy: (() => void) | undefined;
    (async () => {
      try {
        const [pdfjs, worker] = await Promise.all([
          import('pdfjs-dist/legacy/build/pdf.mjs'),
          import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
        ]);
        pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
        const task = pdfjs.getDocument({ data: new Uint8Array(await data.arrayBuffer()) });
        destroy = () => { void task.destroy(); };
        const doc = await task.promise;
        const el = host.current;
        if (cancelled || !el) return;
        el.replaceChildren();
        const width = el.clientWidth || 600;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          if (cancelled) return;
          const base = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: (width / base.width) * dpr });
          const canvas = document.createElement('canvas');
          canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
          canvas.style.width = '100%';
          canvas.setAttribute('aria-label', `${t('contract.page')} ${n}`);
          el.appendChild(canvas);
          await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
        }
        if (!cancelled) setState('ready');
      } catch {
        if (!cancelled) setState('error');
      }
    })();
    return () => { cancelled = true; destroy?.(); };
  }, [data, t]);

  return (
    <>
      {state === 'loading' && <Skeleton active paragraph={{ rows: 8 }} />}
      {state === 'error' && <Alert type="warning" showIcon message={t('contract.previewFailed')} />}
      <div ref={host} className="bm-pdf-preview" />
    </>
  );
};
