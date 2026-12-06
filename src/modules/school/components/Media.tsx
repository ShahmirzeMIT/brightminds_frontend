import { CloseOutlined, FilePdfOutlined, LoadingOutlined, PaperClipOutlined, PlayCircleOutlined, UploadOutlined } from '@ant-design/icons';
import { App, Button, Image, Progress } from 'antd';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES, type MediaFile, type UploadResult } from '@brightminds/shared';
import { schoolApi } from '@/services/school/api';

export const formatSize = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
const isImage = (type: string) => type.startsWith('image/');
const isVideo = (type: string) => type.startsWith('video/');

/**
 * Picks files and uploads them one by one, showing progress. The parent keeps the finished
 * references and sends them with its form; `onBusyChange` lets it block submit while uploading.
 */
export const MediaUploader = ({ value, onChange, max = 10, accept, onBusyChange }: {
  value: UploadResult[]; onChange: (v: UploadResult[]) => void; max?: number; accept?: string; onBusyChange?: (busy: boolean) => void;
}) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ name: string; pct: number } | null>(null);

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    const room = max - value.length;
    const list = [...files].slice(0, room);
    if (files.length > room) message.warning(t('media.tooMany', { max }));
    let acc = value;
    onBusyChange?.(true);
    try {
      for (const f of list) {
        if (!(UPLOAD_TYPES as readonly string[]).includes(f.type)) { message.error(t('media.badType', { name: f.name })); continue; }
        if (f.size > UPLOAD_MAX_BYTES) { message.error(t('media.tooBig', { name: f.name })); continue; }
        setPending({ name: f.name, pct: 0 });
        try {
          const r = await schoolApi.upload(f, (pct) => setPending({ name: f.name, pct }));
          acc = [...acc, r]; onChange(acc);
        } catch (e) { message.error(`${f.name}: ${(e as Error).message}`); }
      }
    } finally { setPending(null); onBusyChange?.(false); if (input.current) input.current.value = ''; }
  };

  return (
    <div className="bm-uploader">
      <input ref={input} type="file" multiple hidden accept={accept} onChange={(e) => pick(e.target.files)} />
      {value.map((f, i) => (
        <span key={f.path} className="bm-chip">
          {isImage(f.contentType) ? <PaperClipOutlined /> : isVideo(f.contentType) ? <PlayCircleOutlined /> : <FilePdfOutlined />}
          <span className="bm-chip-name">{f.name}</span><small>{formatSize(f.size)}</small>
          <button type="button" aria-label={t('school.delete')} onClick={() => onChange(value.filter((_, j) => j !== i))}><CloseOutlined /></button>
        </span>
      ))}
      {pending && (
        <span className="bm-chip is-pending"><LoadingOutlined /><span className="bm-chip-name">{pending.name}</span>
          <Progress percent={pending.pct} size="small" showInfo={false} style={{ width: 60, margin: 0 }} /></span>
      )}
      {value.length < max && <Button icon={<UploadOutlined />} onClick={() => input.current?.click()} disabled={!!pending}>{t('media.add')}</Button>}
    </div>
  );
};

/** Read-only display of stored files: image thumbnails with preview, inline video, links for the rest. */
export const MediaGallery = ({ files }: { files?: MediaFile[] }) => {
  if (!files?.length) return null;
  const images = files.filter((f) => isImage(f.contentType));
  const videos = files.filter((f) => isVideo(f.contentType));
  const others = files.filter((f) => !isImage(f.contentType) && !isVideo(f.contentType));
  return (
    <div className="bm-gallery">
      {images.length > 0 && (
        <Image.PreviewGroup>
          <div className="bm-gallery-images">{images.map((f, i) => <Image key={`${i}-${f.name}`} src={f.url} alt={f.name} width={88} height={88} style={{ objectFit: 'cover', borderRadius: 10 }} />)}</div>
        </Image.PreviewGroup>
      )}
      {videos.map((f, i) => <video key={`${i}-${f.name}`} src={f.url} controls preload="metadata" className="bm-gallery-video" aria-label={f.name} />)}
      {others.map((f, i) => <a key={`${i}-${f.name}`} href={f.url} target="_blank" rel="noopener noreferrer" className="bm-chip"><FilePdfOutlined /><span className="bm-chip-name">{f.name}</span><small>{formatSize(f.size)}</small></a>)}
    </div>
  );
};
