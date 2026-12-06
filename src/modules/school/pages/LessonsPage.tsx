import { CalendarOutlined, LeftOutlined, PlusOutlined, RightOutlined, VideoCameraOutlined } from '@ant-design/icons';
import { App, Button, Checkbox, DatePicker, Empty, Form, Input, InputNumber, Modal, Segmented, Select, Skeleton, TimePicker } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import type { Lesson, LessonMode } from '@brightminds/shared';
import { schoolApi, useGroups, useLessons, useSchoolMutation } from '@/services/school/api';
import { LessonRow } from '../components/LessonRow';
import { PageHeader } from '../components/PageHeader';
import { useRole } from '../components/Pickers';

const mondayOf = (d: Dayjs) => d.subtract((d.day() + 6) % 7, 'day').startOf('day');
const DURATIONS = [30, 45, 60, 75, 90, 120];

type FormValues = {
  groupId: string; title: string; date: Dayjs; time: Dayjs; durationMin: number; mode: LessonMode;
  meetingUrl?: string; room?: string; note?: string; repeat?: boolean; repeatWeeks?: number;
};

const LessonFormModal = ({ open, lesson, onClose, defaultDate }: { open: boolean; lesson: Lesson | null; onClose: () => void; defaultDate: string }) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [form] = Form.useForm<FormValues>();
  const groups = useGroups();
  const mode = Form.useWatch('mode', form);
  const repeat = Form.useWatch('repeat', form);
  const save = useSchoolMutation(async (v: FormValues) => {
    const body = {
      groupId: v.groupId, title: v.title, date: v.date.format('YYYY-MM-DD'), startTime: v.time.format('HH:mm'), durationMin: v.durationMin, mode: v.mode,
      meetingUrl: v.mode === 'online' ? v.meetingUrl?.trim() : undefined, room: v.mode === 'offline' ? v.room : undefined, note: v.note,
    };
    if (lesson) return schoolApi.updateLesson(lesson.id, body);
    return schoolApi.createLesson({ ...body, repeatWeeks: v.repeat ? v.repeatWeeks ?? 4 : 1 });
  }, [['lessons'], ['dashboard'], ['notifications']]);

  // Initialise only when the dialog opens: background refetches (e.g. after switching tabs to copy a
  // meeting link) must never wipe what the user typed.
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(lesson
      ? { ...lesson, date: dayjs(lesson.date), time: dayjs(`2000-01-01T${lesson.startTime}`) }
      : { date: dayjs(defaultDate), time: dayjs('2000-01-01T17:00'), durationMin: 60, mode: 'online', repeat: false, repeatWeeks: 8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lesson?.id]);
  const firstGroup = groups.data?.[0]?.id;
  useEffect(() => { if (open && !lesson && firstGroup && !form.getFieldValue('groupId')) form.setFieldValue('groupId', firstGroup); }, [open, lesson, firstGroup, form]);

  const submit = async (v: FormValues) => {
    try {
      const r = await save.mutateAsync(v);
      message.success(Array.isArray(r) && r.length > 1 ? t('lessons.createdMany', { n: r.length }) : t('school.saved'));
      onClose();
    } catch (e) { message.error((e as Error).message); }
  };

  return (
    <Modal title={lesson ? t('lessons.edit') : t('lessons.new')} open={open} okText={t('school.save')} onCancel={onClose} onOk={() => form.submit()} confirmLoading={save.isPending} width={600} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={submit} requiredMark={false}>
        <Form.Item name="groupId" label={t('school.group')} rules={[{ required: true }]} extra={!groups.isLoading && !groups.data?.length ? t('lessons.needGroup') : undefined}>
          <Select showSearch optionFilterProp="label" loading={groups.isLoading} options={groups.data?.map((g) => ({ value: g.id, label: `${g.name} · ${g.teacherName}` }))} />
        </Form.Item>
        <Form.Item name="title" label={t('lessons.title')} rules={[{ required: true, max: 120 }]}><Input placeholder={t('lessons.titlePlaceholder')} /></Form.Item>
        <div className="bm-form-grid bm-form-grid-3">
          <Form.Item name="date" label={t('lessons.date')} rules={[{ required: true }]}><DatePicker className="w-full" format="DD.MM.YYYY" allowClear={false} /></Form.Item>
          <Form.Item name="time" label={t('lessons.start')} rules={[{ required: true }]}><TimePicker className="w-full" format="HH:mm" minuteStep={5} allowClear={false} needConfirm={false} /></Form.Item>
          <Form.Item name="durationMin" label={t('lessons.duration')}><Select options={DURATIONS.map((m) => ({ value: m, label: `${m} ${t('lessons.min')}` }))} /></Form.Item>
        </div>
        <Form.Item name="mode" label={t('lessons.format')}>
          <Segmented block options={[{ value: 'online', label: <span><VideoCameraOutlined /> {t('lessons.online')}</span> }, { value: 'offline', label: <span>🏫 {t('lessons.offline')}</span> }]} />
        </Form.Item>
        {mode === 'online' ? (
          <Form.Item name="meetingUrl" label={t('lessons.link')} extra={t('lessons.linkHint')}
            rules={[{ required: true, message: t('lessons.linkRequired') }, { pattern: /^https:\/\/\S+$/i, message: t('lessons.linkHttps') }]}>
            <Input placeholder="https://meet.google.com/abc-defg-hij" inputMode="url" />
          </Form.Item>
        ) : (
          <Form.Item name="room" label={t('lessons.room')}><Input maxLength={80} placeholder={t('lessons.roomPlaceholder')} /></Form.Item>
        )}
        {!lesson && (
          <div className="bm-repeat">
            <Form.Item name="repeat" valuePropName="checked" noStyle><Checkbox>{t('lessons.repeat')}</Checkbox></Form.Item>
            {repeat && <><Form.Item name="repeatWeeks" noStyle><InputNumber min={2} max={26} style={{ width: 80 }} /></Form.Item><span className="bm-muted">{t('lessons.weeks')}</span></>}
          </div>
        )}
        <Form.Item name="note" label={t('lessons.note')}><Input.TextArea rows={2} maxLength={1000} placeholder={t('lessons.notePlaceholder')} /></Form.Item>
      </Form>
    </Modal>
  );
};

export const LessonsPage = () => {
  const { t } = useTranslation(); const { modal, message } = App.useApp();
  const { isStaff } = useRole();
  const [params, setParams] = useSearchParams();
  const [week, setWeek] = useState(() => mondayOf(dayjs()));
  const [groupFilter, setGroupFilter] = useState<string | undefined>();
  // null = closed; { lesson: null } = new lesson (optionally on a given day); { lesson } = edit
  const [editing, setEditing] = useState<{ lesson: Lesson | null; date?: string } | null>(params.get('new') && isStaff ? { lesson: null } : null);
  const from = week.format('YYYY-MM-DD'); const to = week.add(6, 'day').format('YYYY-MM-DD');
  const lessons = useLessons(from, to, groupFilter);
  const groups = useGroups(isStaff);
  const update = useSchoolMutation((a: { id: string; status: Lesson['status'] }) => schoolApi.updateLesson(a.id, { status: a.status }), [['lessons'], ['dashboard']]);
  const remove = useSchoolMutation((a: { id: string; series: boolean }) => schoolApi.deleteLesson(a.id, a.series), [['lessons'], ['dashboard']]);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => week.add(i, 'day')), [week]);
  const byDay = useMemo(() => {
    const m = new Map<string, Lesson[]>();
    for (const l of lessons.data ?? []) m.set(l.date, [...(m.get(l.date) ?? []), l]);
    return m;
  }, [lessons.data]);

  const closeForm = () => { setEditing(null); if (params.get('new')) { params.delete('new'); setParams(params, { replace: true }); } };
  const [deleting, setDeleting] = useState<Lesson | null>(null);
  const runDelete = async (series: boolean) => {
    if (!deleting) return;
    try { const r = await remove.mutateAsync({ id: deleting.id, series }); message.success(t('school.deleted')); setDeleting(null); return r; }
    catch (e) { message.error((e as Error).message); }
  };
  const askDelete = (l: Lesson) => (l.seriesId ? setDeleting(l)
    : modal.confirm({ title: t('lessons.deleteConfirm'), okButtonProps: { danger: true }, okText: t('school.delete'), onOk: async () => { await remove.mutateAsync({ id: l.id, series: false }); } }));
  const actions = isStaff ? {
    onEdit: (l: Lesson) => setEditing({ lesson: l }),
    onToggleCancel: (l: Lesson) => update.mutate({ id: l.id, status: l.status === 'cancelled' ? 'scheduled' : 'cancelled' }),
    onDelete: askDelete,
  } : undefined;
  const today = dayjs().format('YYYY-MM-DD');
  const total = lessons.data?.filter((l) => l.status === 'scheduled').length ?? 0;

  return (
    <div className="bm-page">
      <PageHeader icon={<CalendarOutlined />} title={t('lessons.titlePlural')} subtitle={t(isStaff ? 'lessons.subtitleStaff' : 'lessons.subtitleFamily')}
        extra={isStaff && <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setEditing({ lesson: null })}>{t('lessons.new')}</Button>} />

      <div className="bm-toolbar">
        <div className="bm-week-nav">
          <Button icon={<LeftOutlined />} onClick={() => setWeek(week.subtract(7, 'day'))} aria-label={t('lessons.prevWeek')} />
          <Button onClick={() => setWeek(mondayOf(dayjs()))}>{t('lessons.thisWeek')}</Button>
          <Button icon={<RightOutlined />} onClick={() => setWeek(week.add(7, 'day'))} aria-label={t('lessons.nextWeek')} />
          <b className="bm-week-label">{week.format('DD.MM')} – {week.add(6, 'day').format('DD.MM.YYYY')}</b>
          <span className="bm-muted">{t('lessons.count', { n: total })}</span>
        </div>
        {isStaff && (
          <Select allowClear placeholder={t('lessons.allGroups')} value={groupFilter} onChange={setGroupFilter} style={{ minWidth: 220 }}
            options={groups.data?.map((g) => ({ value: g.id, label: g.name }))} />
        )}
      </div>

      {lessons.isLoading ? <Skeleton active paragraph={{ rows: 6 }} /> : (
        <div className="bm-week">
          {days.map((d) => {
            const key = d.format('YYYY-MM-DD');
            const list = byDay.get(key) ?? [];
            return (
              <section key={key} className={`bm-day ${key === today ? 'is-today' : ''} ${list.length ? '' : 'is-empty'}`}>
                <header>
                  <span className="bm-day-name">{d.format('dddd')}</span>
                  <span className="bm-day-date">{d.format('DD.MM')}</span>
                  {isStaff && <Button type="text" size="small" icon={<PlusOutlined />} aria-label={t('lessons.new')} onClick={() => setEditing({ lesson: null, date: key })} />}
                </header>
                {list.length ? <div className="bm-lesson-list">{list.map((l) => <LessonRow key={l.id} lesson={l} actions={actions} />)}</div>
                  : <p className="bm-day-empty">{t('lessons.free')}</p>}
              </section>
            );
          })}
        </div>
      )}
      {!lessons.isLoading && !lessons.data?.length && !isStaff && <Empty description={t('lessons.noneFamily')} />}

      <Modal open={!!deleting} title={t('lessons.deleteSeriesTitle')} onCancel={() => setDeleting(null)}
        footer={[
          <Button key="c" onClick={() => setDeleting(null)}>{t('common.cancel')}</Button>,
          <Button key="one" danger loading={remove.isPending} onClick={() => runDelete(false)}>{t('lessons.deleteOnlyThis')}</Button>,
          <Button key="all" danger type="primary" loading={remove.isPending} onClick={() => runDelete(true)}>{t('lessons.deleteFollowing')}</Button>,
        ]}>
        <p>{t('lessons.deleteSeriesText')}</p>
      </Modal>

      <LessonFormModal open={!!editing} onClose={closeForm} lesson={editing?.lesson ?? null}
        defaultDate={editing?.date ?? (dayjs().isBefore(week) || dayjs().isAfter(week.add(6, 'day')) ? week : dayjs()).format('YYYY-MM-DD')} />
    </div>
  );
};
