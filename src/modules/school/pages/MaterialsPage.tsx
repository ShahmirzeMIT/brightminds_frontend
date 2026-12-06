import {
  DeleteOutlined, ExportOutlined, FileImageOutlined, FilePdfOutlined, FolderOpenOutlined, LinkOutlined, PlayCircleOutlined, PlusOutlined, RocketOutlined, SearchOutlined,
} from '@ant-design/icons';
import { App, Button, Form, Input, Modal, Popconfirm, Segmented, Select, Skeleton, Tag } from 'antd';
import dayjs from 'dayjs';
import { useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { MATERIAL_TYPES, type Material, type MaterialType, type UploadResult } from '@brightminds/shared';
import { keys, schoolApi, useCourses, useGroups, useMaterials, useSchoolMutation } from '@/services/school/api';
import { useAuthStore } from '@/stores/auth.store';
import { MediaUploader, formatSize } from '../components/Media';
import { PageHeader } from '../components/PageHeader';
import { useRole } from '../components/Pickers';

export const TYPE_ICON: Record<MaterialType, ReactNode> = {
  video: <PlayCircleOutlined />, pdf: <FilePdfOutlined />, image: <FileImageOutlined />, link: <LinkOutlined />, interactive: <RocketOutlined />,
};
const TYPE_TONE: Record<MaterialType, string> = { video: '#dc2626', pdf: '#ea580c', image: '#0891b2', link: '#5b4bdb', interactive: '#16a34a' };
const ACCEPT: Partial<Record<MaterialType, string>> = { video: 'video/mp4,video/webm,video/quicktime', pdf: 'application/pdf', image: 'image/*' };

/** YouTube / Vimeo page links → embeddable player URL; anything else stays a plain link. */
function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
}

const Viewer = ({ m, onClose }: { m: Material | null; onClose: () => void }) => {
  const { t } = useTranslation();
  if (!m) return null;
  const embed = !m.file ? embedUrl(m.url) : null;
  const body = m.file?.contentType.startsWith('video/') ? <video src={m.url} controls autoPlay className="bm-viewer-media" />
    : m.file?.contentType.startsWith('image/') ? <img src={m.url} alt={m.title} className="bm-viewer-media" />
    : m.file?.contentType === 'application/pdf' ? <iframe src={m.url} title={m.title} className="bm-viewer-frame" />
    : embed ? <iframe src={embed} title={m.title} className="bm-viewer-frame is-video" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
    : null;
  return (
    <Modal open title={m.title} onCancel={onClose} width={body ? 900 : 520} centered destroyOnHidden
      footer={<Button type="primary" icon={<ExportOutlined />} href={m.url} target="_blank" rel="noopener noreferrer">{t('materials.openNew')}</Button>}>
      {m.description && <p className="bm-muted">{m.description}</p>}
      {body ?? <p>{t('materials.externalHint')}</p>}
    </Modal>
  );
};

type FormValues = { title: string; description?: string; type: MaterialType; source: 'link' | 'file'; url?: string; courseId?: string; groupIds?: string[] };

const CreateMaterial = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const { isAdmin } = useRole();
  const [form] = Form.useForm<FormValues>();
  const [files, setFiles] = useState<UploadResult[]>([]);
  const [busy, setBusy] = useState(false);
  const groups = useGroups(); const courses = useCourses();
  const type = Form.useWatch('type', form); const source = Form.useWatch('source', form);
  const create = useSchoolMutation(schoolApi.createMaterial, [keys.materials]);
  const canUpload = type !== 'link' && type !== 'interactive';
  const submit = async (v: FormValues) => {
    const useFile = canUpload && v.source === 'file';
    if (useFile && !files[0]) return message.error(t('materials.fileRequired'));
    try {
      await create.mutateAsync({ title: v.title, description: v.description, type: v.type, courseId: v.courseId, groupIds: v.groupIds ?? [],
        ...(useFile ? { file: { path: files[0].path, name: files[0].name } } : { url: v.url?.trim() }) });
      message.success(t('materials.created')); form.resetFields(); setFiles([]); onClose();
    } catch (e) { message.error((e as Error).message); }
  };
  return (
    <Modal title={t('materials.new')} open={open} okText={t('school.save')} onCancel={onClose} onOk={() => form.submit()} confirmLoading={create.isPending} okButtonProps={{ disabled: busy }} width={600} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={submit} requiredMark={false} initialValues={{ type: 'video', source: 'link', groupIds: [] }}>
        <Form.Item name="type" label={t('materials.type')}>
          <Segmented block options={MATERIAL_TYPES.map((x) => ({ value: x, label: <span>{TYPE_ICON[x]} {t(`materials.types.${x}`)}</span> }))} />
        </Form.Item>
        <Form.Item name="title" label={t('materials.name')} rules={[{ required: true, min: 2, max: 120 }]}><Input placeholder={t('materials.namePlaceholder')} /></Form.Item>
        <Form.Item name="description" label={t('courses.description')}><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
        {canUpload && (
          <Form.Item name="source" label={t('materials.source')}>
            <Segmented options={[{ value: 'link', label: t('materials.byLink') }, { value: 'file', label: t('materials.byFile') }]} />
          </Form.Item>
        )}
        {canUpload && source === 'file' ? (
          <Form.Item label={t('materials.file')} extra={t('materials.fileHint')}>
            <MediaUploader value={files} onChange={setFiles} max={1} accept={ACCEPT[type]} onBusyChange={setBusy} />
          </Form.Item>
        ) : (
          <Form.Item name="url" label={t('materials.link')} extra={type === 'video' ? t('materials.videoLinkHint') : undefined}
            rules={[{ required: true, message: t('lessons.linkRequired') }, { pattern: /^https:\/\/\S+$/i, message: t('lessons.linkHttps') }]}>
            <Input placeholder="https://" inputMode="url" />
          </Form.Item>
        )}
        <div className="bm-form-grid">
          <Form.Item name="courseId" label={t('courses.course')}>
            <Select allowClear placeholder={t('courses.noCourse')} options={courses.data?.map((c) => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="groupIds" label={t('materials.whoSees')} extra={isAdmin ? t('materials.whoSeesHint') : undefined}
            rules={isAdmin ? [] : [{ required: true, type: 'array', min: 1, message: t('materials.groupRequired') }]}>
            <Select mode="multiple" allowClear placeholder={isAdmin ? t('materials.everyone') : t('school.chooseGroup')} optionFilterProp="label"
              options={groups.data?.map((g) => ({ value: g.id, label: g.name }))} />
          </Form.Item>
        </div>
      </Form>
    </Modal>
  );
};

export const MaterialsPage = () => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const { isStaff, isAdmin } = useRole();
  const me = useAuthStore((s) => s.profile?.id);
  const [params, setParams] = useSearchParams();
  const list = useMaterials();
  const courses = useCourses(isStaff);
  const groups = useGroups(isStaff);
  const [type, setType] = useState<MaterialType | 'all'>('all');
  const [q, setQ] = useState('');
  const [viewing, setViewing] = useState<Material | null>(null);
  const remove = useSchoolMutation(schoolApi.deleteMaterial, [keys.materials]);
  const rows = useMemo(() => (list.data ?? []).filter((m) => (type === 'all' || m.type === type)
    && (!q || `${m.title} ${m.description ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [list.data, type, q]);
  const courseName = (id?: string) => courses.data?.find((c) => c.id === id)?.name;
  const groupNames = (ids: string[]) => ids.map((id) => groups.data?.find((g) => g.id === id)?.name).filter(Boolean).join(', ');
  const setNew = (v: boolean) => { if (v) params.set('new', '1'); else params.delete('new'); setParams(params, { replace: true }); };

  return (
    <div className="bm-page">
      <PageHeader icon={<FolderOpenOutlined />} title={t('materials.title')} subtitle={t(isStaff ? 'materials.subtitleStaff' : 'materials.subtitleFamily')}
        extra={isStaff && <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setNew(true)}>{t('materials.new')}</Button>} />
      <div className="bm-toolbar">
        <Segmented value={type} onChange={(v) => setType(v as typeof type)}
          options={[{ value: 'all', label: t('tour.all') }, ...MATERIAL_TYPES.map((x) => ({ value: x, label: <span>{TYPE_ICON[x]} <span className="bm-hide-sm">{t(`materials.types.${x}`)}</span></span> }))]} />
        <Input allowClear prefix={<SearchOutlined />} placeholder={t('materials.search')} value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 280 }} />
      </div>
      {list.isLoading ? <Skeleton active /> : !rows.length ? (
        <div className="bm-card bm-empty"><FolderOpenOutlined style={{ fontSize: 40 }} /><h3>{t('materials.none')}</h3><p className="bm-muted">{t(isStaff ? 'materials.noneStaff' : 'materials.noneFamily')}</p></div>
      ) : (
        <div className="bm-material-grid">
          {rows.map((m) => (
            <article key={m.id} className="bm-card bm-material" style={{ ['--tone' as string]: TYPE_TONE[m.type] }}
              onClick={() => setViewing(m)} role="button" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setViewing(m)}>
              <div className="bm-material-thumb">
                {m.file?.contentType.startsWith('image/') ? <img src={m.url} alt="" loading="lazy" /> : <span className="bm-material-icon">{TYPE_ICON[m.type]}</span>}
              </div>
              <div className="bm-material-body">
                <Tag color={TYPE_TONE[m.type]}>{t(`materials.types.${m.type}`)}</Tag>
                <h3>{m.title}</h3>
                {m.description && <p className="bm-clamp-2">{m.description}</p>}
                <div className="bm-muted bm-material-meta">
                  {courseName(m.courseId) && <span>{courseName(m.courseId)}</span>}
                  {isStaff && <span>{m.groupIds.length ? groupNames(m.groupIds) : t('materials.everyone')}</span>}
                  {m.file && <span>{formatSize(m.file.size)}</span>}
                  <span>{dayjs(m.createdAt).format('DD.MM.YYYY')}</span>
                </div>
              </div>
              {isStaff && (isAdmin || m.createdBy === me) && (
                <span className="bm-material-del" onClick={(e) => e.stopPropagation()}>
                  <Popconfirm title={t('materials.deleteConfirm')} okButtonProps={{ danger: true }}
                    onConfirm={async () => { try { await remove.mutateAsync(m.id); message.success(t('school.deleted')); } catch (e) { message.error((e as Error).message); } }}>
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={t('school.delete')} />
                  </Popconfirm>
                </span>
              )}
            </article>
          ))}
        </div>
      )}
      <Viewer m={viewing} onClose={() => setViewing(null)} />
      {isStaff && <CreateMaterial open={!!params.get('new')} onClose={() => setNew(false)} />}
    </div>
  );
};
