import {
  CheckOutlined, ClockCircleOutlined, CloseOutlined, CloudUploadOutlined, DeleteOutlined, DownloadOutlined,
  EditOutlined, ExclamationCircleFilled, EyeOutlined, FileImageOutlined, FilePdfOutlined, FileProtectOutlined, PlusOutlined, SearchOutlined, SendOutlined,
} from '@ant-design/icons';
import { Alert, App, Button, Checkbox, Empty, Form, Input, InputNumber, Modal, Popconfirm, Progress, Segmented, Select, Skeleton, Table, Tag, Upload } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  CONTRACT_FILE_MAX_BYTES, CONTRACT_FORMATS, CONTRACT_LANGUAGES, CONTRACT_MAX_FILES, CONTRACT_PENDING, CONTRACT_PROGRAMS, CONTRACT_SIGN_FIELDS,
  type Contract, type ContractSignField, type ContractStatus, type ContractTemplate, type MediaFile,
} from '@brightminds/shared';
import { useStudents } from '@/modules/students/hooks/useStudents';
import { schoolApi, useContracts, useCourses, useSchoolMutation } from '@/services/school/api';
import { PageHeader } from '../components/PageHeader';
import { PdfPreview } from '../components/PdfPreview';
import { SignaturePad } from '../components/SignaturePad';
import { useRole } from '../components/Pickers';
import { money } from './DashboardPage';

const reference = (id: string) => `BM-${id.slice(0, 6).toUpperCase()}`;
const STATUS_COLOR: Record<ContractStatus, string> = { sent: 'blue', submitted: 'orange', approved: 'green', rejected: 'red' };
const inv = [['contracts']] as const;

export const ContractStatusTag = ({ status }: { status: ContractStatus }) => {
  const { t } = useTranslation();
  return <Tag color={STATUS_COLOR[status]}>{t(`contract.status.${status}`)}</Tag>;
};

/** Saves the fillable PDF; on phones the browser hands it to the PDF app / Files. */
function useDownload() {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [busy, setBusy] = useState<string | null>(null);
  const download = async (c: Pick<Contract, 'id'>) => {
    setBusy(c.id);
    try {
      const blob = await schoolApi.contractPdf(c.id);
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url; a.download = `muqavile-${reference(c.id)}.pdf`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) { message.error((e as Error).message || t('contract.downloadFailed')); } finally { setBusy(null); }
  };
  return { download, busy };
}

const FileLinks = ({ files }: { files: MediaFile[] }) => {
  const { t } = useTranslation();
  if (!files.length) return <span className="bm-muted">{t('contract.noFiles')}</span>;
  return (
    <span className="bm-contract-files">
      {files.map((f, i) => (
        <a key={f.url} href={f.url} target="_blank" rel="noreferrer">
          {f.contentType === 'application/pdf' ? <FilePdfOutlined /> : <FileImageOutlined />} {files.length > 1 ? `${i + 1}. ` : ''}{f.name}
        </a>
      ))}
    </span>
  );
};

/** "Signed on the site · date" — the admin sees how the family signed. */
const SignedOnlineTag = ({ c }: { c: Contract }) => {
  const { t } = useTranslation();
  if (!c.signedOnline) return null;
  return <Tag color="geekblue" icon={<EditOutlined />} className="bm-signed-online">{t('contract.signedOnline')}{c.signedOnline.at ? ` · ${dayjs(c.signedOnline.at).format('DD.MM.YYYY HH:mm')}` : ''}</Tag>;
};

/** What the admin decided, in words (the same terms are printed on the PDF). */
const Terms = ({ c }: { c: Contract }) => {
  const { t } = useTranslation();
  return (
    <dl className="bm-contract-terms">
      <div><dt>{t('contract.course')}</dt><dd>{c.courseName}</dd></div>
      <div><dt>{t(c.template === 'student' ? 'contract.priceTotal' : 'contract.price')}</dt><dd>{money(c.price)}</dd></div>
      <div><dt>{t('contract.duration')}</dt><dd>{c.durationMonths} {t('contract.months')}</dd></div>
      <div><dt>{t('contract.format')}</dt><dd>{t(`contract.formats.${c.format}`)}</dd></div>
      <div className="wide"><dt>{t('contract.programs')}</dt><dd>{c.programs.map((p) => t(`contract.programList.${p}`)).join(', ')}</dd></div>
    </dl>
  );
};

/* ---------------------------------------------------------------- family ---------------------------------------------------------------- */

/**
 * Sign on the site: type the blanks and draw the signature, look at the finished PDF,
 * then agree and send. The server writes the values onto the PDF.
 */
const OnlineSign = ({ c }: { c: Contract }) => {
  const { t } = useTranslation(); const { message, modal } = App.useApp();
  const [form] = Form.useForm<Record<string, string>>();
  const [signature, setSignature] = useState<string | null>(null);
  const [agree, setAgree] = useState(false);
  const [preview, setPreview] = useState<{ blob: Blob; url: string; values: Record<string, string>; signature: string } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const sign = useSchoolMutation(schoolApi.signContract, inv);
  const navigate = useNavigate();
  const fields = CONTRACT_SIGN_FIELDS[c.template];
  const initial: Partial<Record<ContractSignField, string>> = { parentName: c.parentName, childName: c.studentName, studentName: c.studentName };

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview.url); }, [preview]);

  // Step 1: render the PDF with their values and signature (nothing is saved yet).
  const showPreview = async (values: Record<string, string>) => {
    if (!signature) { message.warning(t('contract.signRequired')); return; }
    setPreviewing(true);
    try {
      const data = await schoolApi.previewContract({ id: c.id, fields: values, signature });
      const blob = new Blob([data], { type: 'application/pdf' });
      setAgree(false);
      setPreview({ blob, url: URL.createObjectURL(blob), values, signature });
    } catch (e) { message.error((e as Error).message || t('contract.previewFailed')); } finally { setPreviewing(false); }
  };

  // Step 2: from the preview, agree and send exactly what they looked at.
  const send = async () => {
    if (!preview) return;
    if (!agree) { message.warning(t('contract.agreeRequired')); return; }
    try {
      const signed = await sign.mutateAsync({ id: c.id, fields: preview.values, signature: preview.signature, agree: true });
      setPreview(null);
      // The panel unlocks now. Go to the contracts page so they see the status and the signed PDF.
      navigate('/app/contracts');
      const pdf = signed.files[0];
      modal.success({
        title: t('contract.signedTitle'), content: t('contract.signedText'),
        okText: pdf ? t('contract.viewSigned') : 'OK',
        onOk: () => { if (pdf) window.open(pdf.url, '_blank', 'noopener'); },
        closable: true,
      });
    } catch (e) { message.error((e as Error).message); }
  };

  return (
    <Form form={form} layout="vertical" requiredMark={false} onFinish={showPreview} className="bm-contract-sign" initialValues={initial}>
      <b>{t('contract.fillTitle')}</b>
      <div className="bm-contract-sign-grid">
        {fields.map((f) => (
          <Form.Item key={f} name={f} label={t(`contract.field.${f}`)} className={f === 'parentAddress' ? 'wide' : undefined}
            rules={[{ required: true, whitespace: true, message: t('contract.fieldRequired') }, { max: 150 }]}>
            <Input size="large" inputMode={f === 'parentPhone' ? 'tel' : undefined} autoComplete={f === 'parentPhone' ? 'tel' : 'off'}
              placeholder={t(`contract.fieldHint.${f}`, { defaultValue: '' })} />
          </Form.Item>
        ))}
      </div>
      <b>{t('contract.signTitle')}</b>
      <p className="bm-muted">{t('contract.signText')}</p>
      <SignaturePad onChange={setSignature} />
      <Button type="primary" size="large" htmlType="submit" block icon={<EyeOutlined />} loading={previewing} disabled={!signature} className="bm-contract-preview-btn">
        {t('contract.previewButton')}
      </Button>
      {!signature && <p className="bm-muted bm-center">{t('contract.signRequired')}</p>}

      <Modal open={!!preview} onCancel={() => setPreview(null)} width={860} centered destroyOnClose className="bm-preview-modal"
        title={t('contract.previewTitle')}
        footer={(
          <div className="bm-preview-footer">
            <Checkbox checked={agree} onChange={(e) => setAgree(e.target.checked)} className="bm-contract-agree">{t('contract.agree')}</Checkbox>
            <div className="bm-preview-actions">
              <Button size="large" icon={<EditOutlined />} onClick={() => setPreview(null)}>{t('contract.previewEdit')}</Button>
              <Button type="primary" size="large" icon={<SendOutlined />} disabled={!agree} loading={sign.isPending} onClick={send}>{t('contract.signSubmit')}</Button>
            </div>
          </div>
        )}>
        <Alert type="info" showIcon className="bm-preview-note" message={t('contract.previewNote')}
          action={preview && <a href={preview.url} target="_blank" rel="noreferrer">{t('contract.previewOpen')}</a>} />
        {preview && <PdfPreview data={preview.blob} />}
      </Modal>
    </Form>
  );
};

/** One contract, as the family sees it: download → fill in and sign → upload → send. */
export const FamilyContractCard = ({ c }: { c: Contract }) => {
  const { t } = useTranslation(); const { message, modal } = App.useApp();
  const { download, busy } = useDownload();
  const [progress, setProgress] = useState<number | null>(null);
  const removeFile = useSchoolMutation(schoolApi.removeContractFile, inv);
  const submit = useSchoolMutation(schoolApi.submitContract, inv);
  const addFile = useSchoolMutation((a: { file: File }) => schoolApi.addContractFile(c.id, a.file, setProgress), inv);
  const editable = CONTRACT_PENDING.includes(c.status);
  const [mode, setMode] = useState<'online' | 'upload'>('online');

  const beforeUpload = (file: File) => {
    if (file.size > CONTRACT_FILE_MAX_BYTES) { message.error(t('contract.tooLarge')); return Upload.LIST_IGNORE; }
    return true;
  };
  const send = () => modal.confirm({
    title: t('contract.submitConfirmTitle'), content: t('contract.submitConfirmText'), okText: t('contract.submit'),
    onOk: async () => { try { await submit.mutateAsync(c.id); message.success(t('contract.submittedToast')); } catch (e) { message.error((e as Error).message); } },
  });

  return (
    <section className={`bm-card bm-contract-card is-${c.status}`}>
      <div className="bm-contract-head">
        <span className="bm-card-icon"><FileProtectOutlined /></span>
        <div><h3>{c.studentName}</h3><span className="bm-muted">{reference(c.id)} · {dayjs(c.contractDate).format('DD.MM.YYYY')}</span></div>
        <ContractStatusTag status={c.status} />
      </div>
      <Terms c={c} />

      {c.status === 'rejected' && <Alert type="error" showIcon className="bm-contract-alert" message={t('contract.rejectedTitle')} description={c.rejectReason} />}
      {c.status === 'submitted' && <Alert type="info" showIcon icon={<ClockCircleOutlined />} className="bm-contract-alert" message={t('contract.submittedText')} />}
      {c.status === 'approved' && <Alert type="success" showIcon className="bm-contract-alert" message={t('contract.approvedText')} />}

      {editable ? (
        <ol className="bm-contract-steps">
          <li>
            <b>{t('contract.readTitle')}</b>
            <p className="bm-muted">{t('contract.readText')}</p>
            <Button icon={<DownloadOutlined />} loading={busy === c.id} onClick={() => download(c)}>{t('contract.download')}</Button>
          </li>
          <li>
            <b>{t('contract.howTitle')}</b>
            <Segmented block value={mode} onChange={(v) => setMode(v as 'online' | 'upload')} className="bm-contract-mode"
              options={[{ value: 'online', label: <span><EditOutlined /> {t('contract.modeOnline')}</span> }, { value: 'upload', label: <span><CloudUploadOutlined /> {t('contract.modeUpload')}</span> }]} />
          </li>
          {mode === 'online' ? <li><OnlineSign c={c} /></li> : <>
            <li>
              <b>{t('contract.step2Title')}</b>
              <ul className="bm-contract-tips">
                <li>{t('contract.tipPhone')}</li>
                <li>{t('contract.tipComputer')}</li>
                <li>{t('contract.tipPaper')}</li>
              </ul>
            </li>
            <li>
              <b>{t('contract.step3Title')}</b>
              <p className="bm-muted">{t('contract.step3Text', { max: CONTRACT_MAX_FILES })}</p>
              {c.files.length > 0 && (
                <ul className="bm-contract-uploaded">
                  {c.files.map((f, i) => (
                    <li key={f.url}>
                      <a href={f.url} target="_blank" rel="noreferrer">{f.contentType === 'application/pdf' ? <FilePdfOutlined /> : <FileImageOutlined />} {f.name}</a>
                      <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={t('school.delete')} loading={removeFile.isPending}
                        onClick={() => removeFile.mutateAsync({ id: c.id, index: i }).catch((e) => message.error((e as Error).message))} />
                    </li>
                  ))}
                </ul>
              )}
              {c.files.length < CONTRACT_MAX_FILES && (
                <Upload.Dragger multiple accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*" showUploadList={false} beforeUpload={beforeUpload} disabled={progress !== null}
                  customRequest={async ({ file, onSuccess, onError }) => {
                    try { await addFile.mutateAsync({ file: file as File }); onSuccess?.({}); }
                    catch (e) { message.error((e as Error).message); onError?.(e as Error); }
                    finally { setProgress(null); }
                  }}>
                  <p className="ant-upload-drag-icon"><CloudUploadOutlined /></p>
                  <p className="ant-upload-text">{t('contract.upload')}</p>
                  <p className="ant-upload-hint">{t('contract.uploadHint')}</p>
                </Upload.Dragger>
              )}
              {progress !== null && <Progress percent={progress} size="small" />}
            </li>
            <li>
              <b>{t('contract.step4Title')}</b>
              <div><Button type="primary" size="large" icon={<SendOutlined />} disabled={!c.files.length || progress !== null} loading={submit.isPending} onClick={send}>{t('contract.submit')}</Button></div>
              {!c.files.length && <p className="bm-muted">{t('contract.submitNeedsFile')}</p>}
            </li>
          </>}
        </ol>
      ) : (
        <div className="bm-contract-done">
          {c.signedOnline && c.files[0] ? (
            <Button type="primary" size="large" icon={<FilePdfOutlined />} href={c.files[0].url} target="_blank" rel="noreferrer">{t('contract.viewSigned')}</Button>
          ) : <FileLinks files={c.files} />}
          <SignedOnlineTag c={c} />
          <Button icon={<DownloadOutlined />} loading={busy === c.id} onClick={() => download(c)}>{t('contract.downloadBlank')}</Button>
        </div>
      )}
    </section>
  );
};

/**
 * Shown instead of the whole panel while the family has a contract to sign (or to send again).
 * The panel opens as soon as they send it; the admin's review happens afterwards.
 */
export const ContractGate = ({ contracts }: { contracts: Contract[] }) => {
  const { t } = useTranslation();
  return (
    <div className="bm-page bm-contract-gate">
      <div className="bm-card bm-gate-hero">
        <ExclamationCircleFilled />
        <div><h2>{t('contract.gateTitle')}</h2><p>{t('contract.gateText')}</p></div>
      </div>
      {contracts.map((c) => <FamilyContractCard key={c.id} c={c} />)}
    </div>
  );
};

const FamilyContracts = () => {
  const { t } = useTranslation();
  const data = useContracts();
  if (data.isLoading) return <Skeleton active />;
  const rows = data.data ?? [];
  if (!rows.length) return <div className="bm-card bm-empty"><FileProtectOutlined style={{ fontSize: 40 }} /><h3>{t('contract.noneFamily')}</h3><p className="bm-muted">{t('contract.noneFamilyHint')}</p></div>;
  return <>{rows.map((c) => <FamilyContractCard key={c.id} c={c} />)}</>;
};

/* ---------------------------------------------------------------- admin ---------------------------------------------------------------- */

const monthsFromWeeks = (w?: number) => (w ? Math.max(1, Math.round(w / 4.345)) : 10);

const NewContractModal = ({ open, studentId, onClose }: { open: boolean; studentId?: string; onClose: () => void }) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [form] = Form.useForm();
  const students = useStudents(1, 100);
  const courses = useCourses(open);
  const create = useSchoolMutation(schoolApi.createContract, inv);
  const courseId = Form.useWatch('courseId', form);
  const course = courses.data?.find((c) => c.id === courseId);
  const template: ContractTemplate = course?.contractTemplate ?? 'parent';

  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue({ studentId, format: 'inPerson', groupLanguage: 'az', programs: [] }); } }, [open, studentId, form]);
  // Picking a course fills in its fee and length, and drops programmes that are not on its contract.
  useEffect(() => {
    if (!course) return;
    const allowed: readonly string[] = CONTRACT_PROGRAMS[template];
    const months = monthsFromWeeks(course.durationWeeks);
    // The parent contract states the monthly fee; the student contract states the course's total cost.
    const price = course.monthlyFee === undefined ? form.getFieldValue('price') : template === 'student' ? course.monthlyFee * months : course.monthlyFee;
    form.setFieldsValue({
      price, durationMonths: months,
      programs: ((form.getFieldValue('programs') as string[] | undefined) ?? []).filter((p) => allowed.includes(p)),
    });
  }, [course, template, form]);

  const save = async (v: any) => {
    try {
      await create.mutateAsync({ studentId: v.studentId, courseId: v.courseId, price: v.price, durationMonths: v.durationMonths, programs: v.programs, format: v.format,
        groupLanguage: template === 'parent' ? v.groupLanguage : 'az' });
      message.success(t('contract.sentOk')); onClose();
    } catch (e) { message.error((e as Error).message); }
  };

  return (
    <Modal title={t('contract.new')} open={open} onCancel={onClose} onOk={() => form.submit()} okText={t('contract.send')} okButtonProps={{ icon: <SendOutlined /> }}
      confirmLoading={create.isPending} destroyOnHidden width={620}>
      <p className="bm-muted">{t('contract.newHint')}</p>
      <Form form={form} layout="vertical" onFinish={save} requiredMark={false}>
        <div className="bm-form-grid">
          <Form.Item name="studentId" label={t('contract.student')} rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" loading={students.isLoading} options={students.data?.items.map((s) => ({ value: s.id, label: `${s.firstName} ${s.lastName}` }))} />
          </Form.Item>
          <Form.Item name="courseId" label={t('contract.course')} rules={[{ required: true }]}
            extra={course && <>{t('contract.template')}: <b>{t(`contract.templates.${template}`)}</b></>}>
            <Select showSearch optionFilterProp="label" loading={courses.isLoading}
              options={courses.data?.filter((c) => c.status === 'active').map((c) => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="price" label={`${t(template === 'student' ? 'contract.priceTotal' : 'contract.price')} (₼)`} rules={[{ required: true }]}
            extra={t(template === 'student' ? 'contract.priceTotalHint' : 'contract.priceHint')}><InputNumber min={0} max={100000} className="w-full" /></Form.Item>
          <Form.Item name="durationMonths" label={`${t('contract.duration')} (${t('contract.months')})`} rules={[{ required: true }]}><InputNumber min={1} max={36} className="w-full" /></Form.Item>
        </div>
        <Form.Item name="programs" label={t('contract.programs')} rules={[{ required: true, type: 'array', min: 1, message: t('contract.programsRequired') }]}>
          <Checkbox.Group className="bm-contract-programs" options={CONTRACT_PROGRAMS[template].map((p) => ({ value: p, label: t(`contract.programList.${p}`) }))} />
        </Form.Item>
        <Form.Item name="format" label={t('contract.format')}>
          <Segmented block options={CONTRACT_FORMATS.map((f) => ({ value: f, label: t(`contract.formats.${f}`) }))} />
        </Form.Item>
        {template === 'parent' && (
          <Form.Item name="groupLanguage" label={t('contract.language')}>
            <Segmented block options={CONTRACT_LANGUAGES.map((l) => ({ value: l, label: t(`contract.languages.${l}`) }))} />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
};

const AdminContracts = () => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [params, setParams] = useSearchParams();
  const data = useContracts();
  const { download, busy } = useDownload();
  const [filter, setFilter] = useState<'all' | ContractStatus>('all');
  const [q, setQ] = useState('');
  const [rejecting, setRejecting] = useState<Contract | null>(null);
  const [reason, setReason] = useState('');
  const approve = useSchoolMutation(schoolApi.approveContract, inv);
  const reject = useSchoolMutation(schoolApi.rejectContract, inv);
  const remove = useSchoolMutation(schoolApi.deleteContract, inv);
  // ?new=<studentId> (from the payments page) opens the form for that student.
  const newFor = params.get('new');
  const [creating, setCreating] = useState(newFor !== null);
  const closeNew = () => { setCreating(false); if (newFor !== null) { params.delete('new'); setParams(params, { replace: true }); } };

  const rows = useMemo(() => (data.data ?? []).filter((c) => (filter === 'all' || c.status === filter)
    && (!q || `${c.studentName} ${c.parentName} ${c.courseName} ${reference(c.id)}`.toLowerCase().includes(q.toLowerCase()))), [data.data, filter, q]);
  const count = (s: ContractStatus) => (data.data ?? []).filter((c) => c.status === s).length;
  const run = async (fn: () => Promise<unknown>, ok: string) => { try { await fn(); message.success(ok); return true; } catch (e) { message.error((e as Error).message); return false; } };

  return (
    <>
      <div className="bm-toolbar">
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>{t('contract.new')}</Button>
        <Input allowClear prefix={<SearchOutlined />} placeholder={t('contract.search')} value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} />
      </div>
      <section className="bm-card">
        <Segmented className="bm-filter" value={filter} onChange={(v) => setFilter(v as typeof filter)}
          options={[{ value: 'all', label: t('tour.all') }, ...(['submitted', 'sent', 'rejected', 'approved'] as const).map((s) => ({ value: s, label: `${t(`contract.status.${s}`)} (${count(s)})` }))]} />
        <Table<Contract> rowKey="id" loading={data.isLoading} dataSource={rows} scroll={{ x: 900 }} pagination={{ pageSize: 25, hideOnSinglePage: true }}
          locale={{ emptyText: <Empty description={<>{t('contract.none')}<br /><span className="bm-muted">{t('contract.noneAdminHint')}</span></>} /> }}
          columns={[
            { title: t('contract.student'), dataIndex: 'studentName', render: (n: string, c) => <><b>{n}</b><div className="bm-muted bm-tight">{reference(c.id)}</div></> },
            { title: t('contract.parent'), dataIndex: 'parentName', responsive: ['md'] },
            { title: t('contract.course'), dataIndex: 'courseName', render: (n: string, c) => <>{n}<div className="bm-muted bm-tight">{money(c.price)} · {c.durationMonths} {t('contract.months')}</div></> },
            { title: t('contract.statusLabel'), dataIndex: 'status', render: (s: ContractStatus, c) => <><ContractStatusTag status={s} />
              {s === 'rejected' && c.rejectReason && <div className="bm-muted bm-tight">{c.rejectReason}</div>}</> },
            { title: t('contract.date'), dataIndex: 'contractDate', responsive: ['lg'], render: (d: string, c) => <>{dayjs(d).format('DD.MM.YYYY')}
              {c.submittedAt && <div className="bm-muted bm-tight">{t('contract.submittedOn')} {dayjs(c.submittedAt).format('DD.MM')}</div>}</> },
            { title: t('contract.files'), dataIndex: 'files', render: (f: MediaFile[], r: Contract) => <><FileLinks files={f} /><SignedOnlineTag c={r} /></> },
            { title: '', key: 'act', width: 230, align: 'right', render: (_: unknown, c) => (
              <span className="bm-row-actions">
                {c.status === 'submitted' && <>
                  <Button size="small" type="primary" icon={<CheckOutlined />} loading={approve.isPending} onClick={() => run(() => approve.mutateAsync(c.id), t('contract.approvedToast'))}>{t('contract.approve')}</Button>
                  <Button size="small" danger icon={<CloseOutlined />} onClick={() => { setRejecting(c); setReason(''); }}>{t('contract.reject')}</Button>
                </>}
                <Button size="small" type="text" icon={<DownloadOutlined />} loading={busy === c.id} onClick={() => download(c)} aria-label={t('contract.downloadBlank')} title={t('contract.downloadBlank')} />
                <Popconfirm title={t('contract.deleteConfirm')} okButtonProps={{ danger: true }} onConfirm={() => run(() => remove.mutateAsync(c.id), t('school.deleted'))}>
                  <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={t('school.delete')} />
                </Popconfirm>
              </span>
            ) },
          ]} />
      </section>

      <NewContractModal open={creating} studentId={newFor || undefined} onClose={closeNew} />
      <Modal title={t('contract.rejectTitle', { name: rejecting?.studentName ?? '' })} open={!!rejecting} onCancel={() => setRejecting(null)} okText={t('contract.reject')}
        okButtonProps={{ danger: true, disabled: reason.trim().length < 3 }} confirmLoading={reject.isPending}
        onOk={async () => { if (rejecting && await run(() => reject.mutateAsync({ id: rejecting.id, reason: reason.trim() }), t('contract.rejectedToast'))) setRejecting(null); }}>
        <p className="bm-muted">{t('contract.rejectHint')}</p>
        <Input.TextArea rows={3} maxLength={500} showCount value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('contract.rejectPlaceholder')} />
      </Modal>
    </>
  );
};

export const ContractsPage = () => {
  const { t } = useTranslation();
  const { isAdmin } = useRole();
  return (
    <div className="bm-page">
      <PageHeader icon={<FileProtectOutlined />} title={t('contract.title')} subtitle={t(isAdmin ? 'contract.subtitleAdmin' : 'contract.subtitleFamily')} />
      {isAdmin ? <AdminContracts /> : <FamilyContracts />}
    </div>
  );
};

