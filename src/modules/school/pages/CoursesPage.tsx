import { BookOutlined, DeleteOutlined, EditOutlined, InboxOutlined, PlusOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { App, Button, ColorPicker, Form, Input, InputNumber, Modal, Popconfirm, Segmented, Skeleton, Tag } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { Course } from '@brightminds/shared';
import { keys, schoolApi, useCourses, useSchoolMutation } from '@/services/school/api';
import { PageHeader } from '../components/PageHeader';
import { useRole } from '../components/Pickers';
import { money } from './DashboardPage';

/** "Mental arifmetika — Orta" → "MA": first letters of the first two words. */
const initialsOf = (name: string) => (name.match(/\p{L}+/gu) ?? [name]).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const PRESETS = ['#5b4bdb', '#0891b2', '#16a34a', '#d97706', '#db2777', '#dc2626', '#7c3aed', '#0f766e'];

export const CoursesPage = () => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const { isAdmin } = useRole();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const courses = useCourses();
  const [show, setShow] = useState<'active' | 'archived'>('active');
  const [editing, setEditing] = useState<Course | 'new' | null>(params.get('new') && isAdmin ? 'new' : null);
  const [form] = Form.useForm();
  const save = useSchoolMutation((v: any) => (editing && editing !== 'new' ? schoolApi.updateCourse(editing.id, v) : schoolApi.createCourse(v)), [keys.courses]);
  const remove = useSchoolMutation(schoolApi.deleteCourse, [keys.courses]);
  const archive = useSchoolMutation((c: Course) => schoolApi.updateCourse(c.id, { status: c.status === 'active' ? 'archived' : 'active' }), [keys.courses]);

  useEffect(() => {
    if (!editing) return;
    form.resetFields();
    form.setFieldsValue(editing === 'new' ? { color: PRESETS[0], contractTemplate: 'parent' } : editing);
  }, [editing, form]);
  const close = () => { setEditing(null); if (params.get('new') || params.get('edit')) { params.delete('new'); params.delete('edit'); setParams(params, { replace: true }); } };
  // ?edit=<id> (from a course's own page) opens that course's form
  const editId = params.get('edit');
  useEffect(() => { if (editId && isAdmin) { const c = courses.data?.find((x) => x.id === editId); if (c) setEditing(c); } }, [editId, courses.data, isAdmin]);
  const submit = async (v: any) => {
    const color = typeof v.color === 'string' ? v.color : v.color?.toHexString?.() ?? PRESETS[0];
    try { await save.mutateAsync({ ...v, color }); message.success(t('school.saved')); close(); } catch (e) { message.error((e as Error).message); }
  };
  const list = (courses.data ?? []).filter((c) => c.status === show);
  const archivedCount = (courses.data ?? []).filter((c) => c.status === 'archived').length;

  return (
    <div className="bm-page">
      <PageHeader icon={<BookOutlined />} title={t('courses.title')} subtitle={t('courses.subtitle')}
        extra={isAdmin && <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setEditing('new')}>{t('courses.new')}</Button>} />
      {archivedCount > 0 && (
        <Segmented className="bm-filter" value={show} onChange={(v) => setShow(v as typeof show)}
          options={[{ value: 'active', label: t('courses.active') }, { value: 'archived', label: `${t('courses.archived')} (${archivedCount})` }]} />
      )}
      {courses.isLoading ? <Skeleton active /> : !list.length ? (
        <div className="bm-card bm-empty"><BookOutlined style={{ fontSize: 40 }} /><h3>{t('courses.none')}</h3><p className="bm-muted">{t('courses.noneHint')}</p>
          {isAdmin && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEditing('new')}>{t('courses.new')}</Button>}</div>
      ) : (
        <div className="bm-course-grid">
          {list.map((c) => (
            <article key={c.id} className="bm-card bm-course is-link" style={{ ['--accent' as string]: c.color }} role="link" tabIndex={0}
              onClick={() => nav(`/app/courses/${c.id}`)} onKeyDown={(e) => e.key === 'Enter' && nav(`/app/courses/${c.id}`)}>
              <div className="bm-course-head">
                <span className="bm-course-badge">{initialsOf(c.name)}</span>
                <div><h3>{c.name}</h3>{c.level && <Tag color="purple">{c.level}</Tag>}{c.status === 'archived' && <Tag>{t('courses.archived')}</Tag>}</div>
              </div>
              {c.description && <p className="bm-course-desc">{c.description}</p>}
              <dl className="bm-course-facts">
                {(c.ageFrom || c.ageTo) && <div><dt>{t('courses.age')}</dt><dd>{c.ageFrom ?? '…'}–{c.ageTo ?? '…'}</dd></div>}
                {c.durationWeeks && <div><dt>{t('courses.duration')}</dt><dd>{c.durationWeeks} {t('courses.weeksShort')}</dd></div>}
                {c.lessonsPerWeek && <div><dt>{t('courses.perWeek')}</dt><dd>{c.lessonsPerWeek}×</dd></div>}
                {c.monthlyFee !== undefined && <div><dt>{t('courses.fee')}</dt><dd>{money(c.monthlyFee)}</dd></div>}
              </dl>
              <div className="bm-course-foot">
                <span><TeamOutlined /> {c.groupCount} {t('courses.groupsShort')}</span>
                <span><UserOutlined /> {c.studentCount} {t('group.studentsShort')}</span>
                {isAdmin && (
                  <span className="bm-course-actions" onClick={(e) => e.stopPropagation()}>
                    <Button type="text" icon={<EditOutlined />} onClick={() => setEditing(c)} aria-label={t('school.edit')} />
                    <Button type="text" icon={<InboxOutlined />} onClick={() => archive.mutate(c)} title={c.status === 'active' ? t('courses.archive') : t('courses.unarchive')} />
                    <Popconfirm title={t('courses.deleteConfirm')} description={c.groupCount ? t('courses.deleteHasGroups') : undefined} okButtonProps={{ danger: true }}
                      onConfirm={async () => { try { await remove.mutateAsync(c.id); message.success(t('school.deleted')); } catch (e) { message.error((e as Error).message); } }}>
                      <Button type="text" danger icon={<DeleteOutlined />} aria-label={t('school.delete')} />
                    </Popconfirm>
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal title={editing === 'new' ? t('courses.new') : t('courses.edit')} open={!!editing} okText={t('school.save')} onCancel={close} onOk={() => form.submit()} confirmLoading={save.isPending} width={600} destroyOnHidden>
        <Form form={form} layout="vertical" onFinish={submit} requiredMark={false}>
          <div className="bm-form-grid" style={{ gridTemplateColumns: '1fr auto' }}>
            <Form.Item name="name" label={t('courses.name')} rules={[{ required: true, min: 2, max: 80 }]}><Input placeholder={t('courses.namePlaceholder')} /></Form.Item>
            <Form.Item name="color" label={t('courses.color')}><ColorPicker presets={[{ label: '', colors: PRESETS }]} disabledAlpha /></Form.Item>
          </div>
          <Form.Item name="description" label={t('courses.description')}><Input.TextArea rows={3} maxLength={1000} showCount /></Form.Item>
          <div className="bm-form-grid">
            <Form.Item name="level" label={t('courses.level')}><Input maxLength={40} placeholder={t('courses.levelPlaceholder')} /></Form.Item>
            <Form.Item name="monthlyFee" label={`${t('courses.fee')} (₼)`} extra={t('courses.feeHint')}><InputNumber min={0} max={100000} className="w-full" /></Form.Item>
            <Form.Item name="ageFrom" label={t('courses.ageFrom')}><InputNumber min={3} max={18} className="w-full" /></Form.Item>
            <Form.Item name="ageTo" label={t('courses.ageTo')}><InputNumber min={3} max={18} className="w-full" /></Form.Item>
            <Form.Item name="durationWeeks" label={t('courses.durationWeeks')}><InputNumber min={1} max={104} className="w-full" /></Form.Item>
            <Form.Item name="lessonsPerWeek" label={t('courses.perWeek')}><InputNumber min={1} max={7} className="w-full" /></Form.Item>
          </div>
          <Form.Item name="contractTemplate" label={t('courses.contractTemplate')} extra={t('courses.contractTemplateHint')}>
            <Segmented block options={(['parent', 'student'] as const).map((v) => ({ value: v, label: t(`contract.templates.${v}`) }))} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
