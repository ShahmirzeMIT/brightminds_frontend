import { CalendarOutlined, CheckOutlined, DeleteOutlined, FileTextOutlined, FormOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Avatar, Button, DatePicker, Empty, Form, Input, InputNumber, Modal, Popconfirm, Progress, Rate, Segmented, Select, Skeleton, Tag } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ATTENDANCE_STATUSES, trainingConfigSchema, type AttendanceStatus, type GroupDetail, type StudentBrief, type TrainingConfig, type UploadResult,
} from '@brightminds/shared';
import { schoolApi, useAttendance, useGroupAssignments, useGroupReports, useSchoolMutation } from '@/services/school/api';
import { useTrainingStore } from '@/stores/training.store';
import { MediaGallery, MediaUploader } from './Media';

/**
 * Per-group panels for attendance, homework and lesson reports. Used both as tabs on a group's page
 * and as the body of the Attendance / Assignments / Reports pages.
 */
const fullName = (s: Pick<StudentBrief, 'firstName' | 'lastName'>) => `${s.firstName} ${s.lastName}`;
const initials = (s: StudentBrief) => `${s.firstName[0] ?? ''}${s.lastName[0] ?? ''}`.toUpperCase();
export const STATUS_COLOR: Record<AttendanceStatus, string> = { present: 'green', late: 'gold', absent: 'red', excused: 'blue' };

/* ---------------- Attendance ---------------- */
export const AttendancePanel = ({ group, initialDate }: { group: GroupDetail; initialDate?: string }) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [date, setDate] = useState(initialDate ?? dayjs().format('YYYY-MM-DD'));
  const sheet = useAttendance(group.id, date);
  const [records, setRecords] = useState<Record<string, AttendanceStatus>>({});
  useEffect(() => { if (sheet.data) setRecords(sheet.data.records); }, [sheet.data]);
  const save = useSchoolMutation(() => schoolApi.saveAttendance({ groupId: group.id, date, records }), [['attendance']]);
  const counts = ATTENDANCE_STATUSES.map((s) => [s, Object.values(records).filter((v) => v === s).length] as const);
  const saved = !!sheet.data && Object.keys(sheet.data.records).length > 0;
  return (
    <div>
      <div className="bm-tab-actions">
        <DatePicker value={dayjs(date)} onChange={(d) => d && setDate(d.format('YYYY-MM-DD'))} allowClear={false} disabledDate={(d) => d.isAfter(dayjs(), 'day')} format="DD.MM.YYYY" />
        <Button icon={<CheckOutlined />} onClick={() => setRecords(Object.fromEntries(group.students.map((s) => [s.id, 'present'])))}>{t('att.allPresent')}</Button>
        {saved && <Tag color="green">{t('att.savedSheet')}</Tag>}
        <span className="bm-att-counts">{counts.map(([s, n]) => <Tag key={s} color={STATUS_COLOR[s]}>{t(`att.${s}`)}: {n}</Tag>)}</span>
      </div>
      {sheet.isLoading ? <Skeleton active /> : !group.students.length ? <Empty description={t('group.emptyGroup')} /> : (
        <ul className="bm-member-list">
          {group.students.map((s) => (
            <li key={s.id}>
              <Avatar style={{ background: '#ede9fe', color: '#5b4bdb', fontWeight: 700 }}>{initials(s)}</Avatar>
              <span className="bm-member-name">{fullName(s)}</span>
              <Segmented size="middle" className={`bm-att-seg bm-att-${records[s.id] ?? 'none'}`} value={records[s.id] ?? ''}
                onChange={(v) => setRecords((r) => ({ ...r, [s.id]: v as AttendanceStatus }))}
                options={ATTENDANCE_STATUSES.map((st) => ({ value: st, label: t(`att.${st}`) }))} />
            </li>
          ))}
        </ul>
      )}
      <div className="bm-tab-footer">
        <span className="bm-muted">{Object.keys(records).length}/{group.students.length} {t('att.marked')}</span>
        <Button type="primary" size="large" loading={save.isPending} disabled={!Object.keys(records).length}
          onClick={async () => { try { await save.mutateAsync(undefined); message.success(t('school.saved')); } catch (e) { message.error((e as Error).message); } }}>{t('school.save')}</Button>
      </div>
    </div>
  );
};

/* ---------------- Assignments ---------------- */
const opLabel = (t: (k: string) => string, c: TrainingConfig) => ({ addsub: t('training.addsub'), multiply: t('training.multiply'), divide: t('training.divide') }[c.operation]);
export const configSummary = (t: (k: string) => string, c: TrainingConfig) =>
  `${opLabel(t, c)} · ${c.digits} ${t('trainer.digitsShort')} · ${c.operation === 'addsub' ? `${c.count} ${t('trainer.numbersShort')} · ` : ''}${c.examples} ${t('trainer.examplesShort')} · ${+(c.intervalMs / 1000).toFixed(2)} ${t('trainer.s')}`;

export const AssignmentsPanel = ({ group }: { group: GroupDetail }) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const list = useGroupAssignments(group.id);
  const [open, setOpen] = useState(false); const [form] = Form.useForm();
  const stored = useTrainingStore((s) => s.config);
  const create = useSchoolMutation(schoolApi.createAssignment, [['assignments']]);
  const remove = useSchoolMutation(schoolApi.deleteAssignment, [['assignments']]);
  const members = new Set(group.studentIds);
  const op = Form.useWatch('operation', form);

  const submit = async (v: any) => {
    const config = trainingConfigSchema.parse({ ...stored, operation: v.operation, digits: v.digits, count: v.count, examples: v.examples, intervalMs: Math.round(v.interval * 1000) });
    try {
      await create.mutateAsync({ groupId: group.id, title: v.title, note: v.note || undefined, dueDate: v.dueDate?.format('YYYY-MM-DD'), config });
      message.success(t('assign.created')); setOpen(false); form.resetFields();
    } catch (e) { message.error((e as Error).message); }
  };
  return (
    <div>
      <div className="bm-tab-actions"><Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>{t('assign.new')}</Button></div>
      {list.isLoading ? <Skeleton active /> : !list.data?.length ? <Empty description={t('assign.none')} /> : (
        <div className="bm-assign-list">
          {list.data.map((a) => {
            const done = a.completedStudentIds.filter((id) => members.has(id));
            const overdue = a.dueDate && dayjs(a.dueDate).isBefore(dayjs(), 'day');
            return (
              <div key={a.id} className="bm-assign-item">
                <div className="bm-assign-main">
                  <div className="bm-assign-title"><FormOutlined /> <b>{a.title}</b>
                    {a.dueDate && <Tag color={overdue ? 'red' : 'purple'}><CalendarOutlined /> {dayjs(a.dueDate).format('DD.MM')}</Tag>}</div>
                  <div className="bm-muted">{configSummary(t, a.config)}</div>
                  {a.note && <div className="bm-assign-note">{a.note}</div>}
                  <div className="bm-done-names">{group.students.map((s) => <Tag key={s.id} color={done.includes(s.id) ? 'green' : undefined}>{done.includes(s.id) ? '✓ ' : ''}{s.firstName}</Tag>)}</div>
                </div>
                <div className="bm-assign-side">
                  <Progress type="circle" size={64} percent={group.studentIds.length ? Math.round((done.length / group.studentIds.length) * 100) : 0} format={() => `${done.length}/${group.studentIds.length}`} strokeColor="#5b4bdb" />
                  <Popconfirm title={t('assign.deleteConfirm')} onConfirm={() => remove.mutate(a.id)} okButtonProps={{ danger: true }}>
                    <Button type="text" danger icon={<DeleteOutlined />} aria-label={t('school.delete')} />
                  </Popconfirm>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Modal title={t('assign.new')} open={open} onCancel={() => setOpen(false)} onOk={() => form.submit()} confirmLoading={create.isPending} destroyOnHidden width={560}>
        <Form form={form} layout="vertical" onFinish={submit}
          initialValues={{ operation: stored.operation, digits: stored.digits, count: stored.count, examples: stored.examples, interval: stored.intervalMs / 1000 }}>
          <Form.Item name="title" label={t('assign.title')} rules={[{ required: true, max: 120 }]}><Input placeholder={t('assign.titlePlaceholder')} /></Form.Item>
          <Form.Item name="operation" label={t('training.operation')}>
            <Segmented block options={[{ value: 'addsub', label: `± ${t('training.addsub')}` }, { value: 'multiply', label: `× ${t('training.multiply')}` }, { value: 'divide', label: `÷ ${t('training.divide')}` }]} />
          </Form.Item>
          <div className="bm-form-grid">
            <Form.Item name="digits" label={t('trainer.digits')}><Segmented block options={[1, 2, 3]} /></Form.Item>
            {op === 'addsub' && <Form.Item name="count" label={t('trainer.numbersInExample')}><InputNumber min={2} max={20} className="w-full" /></Form.Item>}
            <Form.Item name="examples" label={t('trainer.examplesCount')}><InputNumber min={1} max={40} className="w-full" /></Form.Item>
            <Form.Item name="interval" label={`${t('trainer.pauseTitle')} (${t('trainer.s')})`}><InputNumber min={0.15} max={5} step={0.05} className="w-full" /></Form.Item>
          </div>
          <Form.Item name="dueDate" label={t('assign.due')}><DatePicker className="w-full" format="DD.MM.YYYY" disabledDate={(d) => d.isBefore(dayjs(), 'day')} /></Form.Item>
          <Form.Item name="note" label={t('assign.note')}><Input.TextArea rows={2} maxLength={500} showCount /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

/* ---------------- Lesson reports ---------------- */
export const ReportsPanel = ({ group }: { group: GroupDetail }) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const list = useGroupReports(group.id);
  const [form] = Form.useForm();
  const [media, setMedia] = useState<UploadResult[]>([]);
  const [uploading, setUploading] = useState(false);
  const create = useSchoolMutation(schoolApi.createReport, [['reports'], ['dashboard']]);
  const names = useMemo(() => new Map(group.students.map((s) => [s.id, fullName(s)])), [group.students]);
  const submit = async (v: any) => {
    try {
      await create.mutateAsync({ groupId: group.id, studentId: v.studentId, date: v.date.format('YYYY-MM-DD'), rating: v.rating, topics: v.topics || undefined, note: v.note,
        media: media.map(({ path, name }) => ({ path, name })) });
      message.success(t('report.sent')); form.resetFields(['studentId', 'note']); setMedia([]);
    } catch (e) { message.error((e as Error).message); }
  };
  return (
    <div className="bm-grid-2">
      <div className="bm-soft-box">
        <h4 className="bm-box-title"><FileTextOutlined /> {t('report.new')}</h4>
        <p className="bm-muted">{t('report.hint')}</p>
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ date: dayjs(), rating: 5 }}>
          <Form.Item name="studentId" label={t('report.student')} rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={group.students.map((s) => ({ value: s.id, label: fullName(s) }))} />
          </Form.Item>
          <div className="bm-form-grid">
            <Form.Item name="date" label={t('report.date')} rules={[{ required: true }]}><DatePicker className="w-full" format="DD.MM.YYYY" allowClear={false} disabledDate={(d) => d.isAfter(dayjs(), 'day')} /></Form.Item>
            <Form.Item name="rating" label={t('report.rating')}><Rate /></Form.Item>
          </div>
          <Form.Item name="topics" label={t('report.topics')}><Input maxLength={200} placeholder={t('report.topicsPlaceholder')} /></Form.Item>
          <Form.Item name="note" label={t('report.note')} rules={[{ required: true }]}><Input.TextArea rows={4} maxLength={2000} showCount placeholder={t('report.notePlaceholder')} /></Form.Item>
          <Form.Item label={t('media.photosVideos')} extra={t('media.hint')}>
            <MediaUploader value={media} onChange={setMedia} max={10} onBusyChange={setUploading} accept="image/*,video/mp4,video/webm,video/quicktime" />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={create.isPending} disabled={uploading} block>{t('report.send')}</Button>
        </Form>
      </div>
      <div>
        <h4 className="bm-box-title">{t('report.recent')}</h4>
        {list.isLoading ? <Skeleton active /> : !list.data?.length ? <Empty description={t('report.none')} /> : (
          <div className="bm-report-list">
            {list.data.map((r) => (
              <div key={r.id} className="bm-report">
                <div className="bm-report-head"><b>{names.get(r.studentId) ?? '—'}</b><span>{dayjs(r.date).format('DD.MM.YYYY')}</span></div>
                <Rate disabled value={r.rating} style={{ fontSize: 13 }} />
                {r.topics && <div className="bm-report-topics">{r.topics}</div>}
                <p>{r.note}</p>
                <MediaGallery files={r.media} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
