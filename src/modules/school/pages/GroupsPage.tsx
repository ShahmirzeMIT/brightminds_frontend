import { DeleteOutlined, EditOutlined, PlusOutlined, TeamOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { App, Button, Empty, Form, Input, Modal, Popconfirm, Select, Skeleton, Tag } from 'antd';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { Group } from '@brightminds/shared';
import { keys, schoolApi, useCourses, useGroups, useSchoolMutation, useTeachers } from '@/services/school/api';
import { useAuthStore } from '@/stores/auth.store';
import { PageHeader } from '../components/PageHeader';

export const GroupsPage = () => {
  const { t } = useTranslation(); const { message } = App.useApp(); const nav = useNavigate();
  const role = useAuthStore((s) => s.profile?.role);
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
  const groups = useGroups();
  const teachers = useTeachers(isAdmin);
  const courses = useCourses();
  const courseOf = (id?: string) => courses.data?.find((c) => c.id === id);
  const [editing, setEditing] = useState<Group | 'new' | null>(null);
  const [form] = Form.useForm();
  const save = useSchoolMutation((v: { name: string; teacherId: string; schedule?: string; courseId?: string }) =>
    editing && editing !== 'new' ? schoolApi.updateGroup(editing.id, v) : schoolApi.createGroup(v), [keys.groups, keys.courses]);
  const remove = useSchoolMutation(schoolApi.deleteGroup, [keys.groups]);

  const openForm = (g: Group | 'new', courseId?: string) => { setEditing(g); form.setFieldsValue(g === 'new' ? { name: '', teacherId: undefined, schedule: '', courseId } : g); };
  // ?new=1&course=… (from a course page) opens the form with that course chosen
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (!params.get('new') || !isAdmin) return;
    openForm('new', params.get('course') ?? undefined);
    params.delete('new'); params.delete('course'); setParams(params, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const submit = async (v: { name: string; teacherId: string; schedule?: string; courseId?: string }) => {
    // '' (not undefined) tells the API to clear the field when editing
    try { await save.mutateAsync({ ...v, schedule: v.schedule ?? '', courseId: v.courseId ?? '' }); message.success(t('school.saved')); setEditing(null); }
    catch (e) { message.error((e as Error).message); }
  };

  return (
    <div className="bm-page">
      <PageHeader icon={<TeamOutlined />} title={isAdmin ? t('school.groups') : t('school.myGroups')} subtitle={t('school.groupsHint')}
        extra={isAdmin && <Button type="primary" icon={<PlusOutlined />} onClick={() => openForm('new')}>{t('school.addGroup')}</Button>} />
      {groups.isLoading ? <Skeleton active /> : !groups.data?.length ? (
        <div className="bm-card bm-empty"><TeamOutlined style={{ fontSize: 40 }} /><h3>{t('school.noGroups')}</h3><p className="bm-muted">{isAdmin ? t('school.noGroupsAdmin') : t('school.noGroupsTeacher')}</p></div>
      ) : (
        <div className="bm-group-grid">
          {groups.data.map((g) => (
            <div key={g.id} className="bm-card bm-group-card" onClick={() => nav(`/app/groups/${g.id}`)} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && nav(`/app/groups/${g.id}`)}>
              <div className="bm-group-top">
                <div className="bm-group-avatar">{g.name.slice(0, 2).toUpperCase()}</div>
                <div className="bm-group-meta"><h3>{g.name}</h3><span>{g.teacherName}{g.schedule ? ` · ${g.schedule}` : ''}</span></div>
              </div>
              {courseOf(g.courseId) && <Tag className="bm-course-tag" color={courseOf(g.courseId)!.color}>{courseOf(g.courseId)!.name}</Tag>}
              <div className="bm-group-stats"><b>{g.studentIds.length}</b> {t('group.studentsShort')}</div>
              <div className="bm-group-actions" onClick={(e) => e.stopPropagation()}>
                <Button type="primary" icon={<ThunderboltOutlined />} disabled={!g.studentIds.length} onClick={() => nav(`/app/training?group=${g.id}`)}>{t('group.startTraining')}</Button>
                {isAdmin && <>
                  <Button icon={<EditOutlined />} onClick={() => openForm(g)} aria-label={t('school.edit')} />
                  <Popconfirm title={t('school.deleteGroupConfirm')} onConfirm={() => remove.mutate(g.id)} okButtonProps={{ danger: true }}>
                    <Button danger icon={<DeleteOutlined />} aria-label={t('school.delete')} />
                  </Popconfirm>
                </>}
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal title={editing === 'new' ? t('school.addGroup') : t('school.editGroup')} open={!!editing} okText={t('school.save')} onCancel={() => setEditing(null)} onOk={() => form.submit()} confirmLoading={save.isPending} destroyOnHidden>
        <Form form={form} layout="vertical" onFinish={submit}>
          <Form.Item name="name" label={t('school.groupName')} rules={[{ required: true, max: 80 }]}><Input placeholder="Mental-1 (6–7 yaş)" /></Form.Item>
          <Form.Item name="teacherId" label={t('school.teacher')} rules={[{ required: true }]} extra={!teachers.data?.length ? t('school.createTeacherFirst') : undefined}>
            <Select loading={teachers.isLoading} options={teachers.data?.filter((x) => x.status !== 'inactive' && x.role !== 'SUPER_ADMIN').map((x) => ({ value: x.id, label: x.status === 'invited' ? `${x.displayName} (${t('school.invited')})` : x.displayName }))} />
          </Form.Item>
          <Form.Item name="courseId" label={t('courses.course')} extra={!courses.isLoading && !courses.data?.length ? t('courses.createFirst') : undefined}>
            <Select allowClear loading={courses.isLoading} placeholder={t('courses.noCourse')}
              options={courses.data?.filter((c) => c.status === 'active').map((c) => ({ value: c.id, label: c.name }))} />
          </Form.Item>
          <Form.Item name="schedule" label={t('school.schedule')}><Input placeholder={t('school.schedulePlaceholder')} maxLength={120} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
