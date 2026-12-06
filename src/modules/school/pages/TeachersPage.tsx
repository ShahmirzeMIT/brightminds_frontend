import { IdcardOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Empty, Form, Input, Modal, Popconfirm, Select, Switch, Table, Tag } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { createTeacherSchema, type TeacherSummary } from '@brightminds/shared';
import { AppError } from '@/services/api/error-handler';
import { useAuthStore } from '@/stores/auth.store';
import { keys, schoolApi, useSchoolMutation, useTeachers } from '@/services/school/api';
import { PageHeader } from '../components/PageHeader';

export const TeachersPage = () => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [open, setOpen] = useState(false); const [form] = Form.useForm();
  const teachers = useTeachers();
  const myId = useAuthStore((s) => s.profile?.id);
  const isSuper = useAuthStore((s) => s.profile?.role === 'SUPER_ADMIN');
  const role = useSchoolMutation((a: { id: string; role: 'TEACHER' | 'ADMIN' }) => schoolApi.setTeacherRole(a.id, a.role), [keys.teachers]);
  const changeRole = async (id: string, to: 'TEACHER' | 'ADMIN') => {
    try { await role.mutateAsync({ id, role: to }); message.success(t(to === 'ADMIN' ? 'school.madeAdmin' : 'school.madeTeacher')); }
    catch (e) { message.error((e as Error).message); }
  };
  // Read-only rows (the server enforces the same): own account, super admins, and, for a regular admin, other admins.
  const locked = (r: TeacherSummary) => r.id === myId || r.role === 'SUPER_ADMIN' || (!isSuper && r.role === 'ADMIN');
  const create = useSchoolMutation(schoolApi.createTeacher, [keys.teachers]);
  const status = useSchoolMutation((a: { id: string; on: boolean }) => schoolApi.setTeacherStatus(a.id, a.on ? 'active' : 'inactive'), [keys.teachers]);

  const submit = async (values: unknown) => {
    const parsed = createTeacherSchema.safeParse(values);
    if (!parsed.success) return form.setFields(parsed.error.issues.map((i) => ({ name: i.path as string[], errors: [i.message] })));
    try {
      const r = await create.mutateAsync(parsed.data);
      message.success(t(r.status === 'invited' ? 'school.teacherInvited' : 'school.teacherCreated')); setOpen(false); form.resetFields();
    }
    catch (e) {
      if (e instanceof AppError && e.code === 'EMAIL_TAKEN') form.setFields([{ name: 'email', errors: [t('school.emailTaken')] }]);
      else message.error((e as Error).message);
    }
  };
  return (
    <div className="bm-page">
      <PageHeader icon={<IdcardOutlined />} title={t('school.teachers')} subtitle={t('school.teachersHint')}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>{t('school.addTeacher')}</Button>} />
      <div className="bm-card">
        <Table<TeacherSummary> rowKey="id" loading={teachers.isLoading} dataSource={teachers.data} pagination={false} scroll={{ x: true }}
          locale={{ emptyText: <Empty description={t('school.noTeachers')} /> }}
          columns={[
            { title: t('school.name'), dataIndex: 'displayName', render: (n) => <b>{n}</b> },
            { title: t('auth.email'), dataIndex: 'email' },
            { title: t('school.role'), dataIndex: 'role', render: (rl: TeacherSummary['role'], r) => (
              <span className="flex items-center gap-2">
                <Tag color={rl === 'TEACHER' ? 'blue' : 'gold'}>{t(`school.roles.${rl}`)}</Tag>
                {r.id === myId && <Tag>{t('school.you')}</Tag>}
                {isSuper && !locked(r) && r.status !== 'invited' && (
                  <Popconfirm title={t(rl === 'ADMIN' ? 'school.makeTeacherConfirm' : 'school.makeAdminConfirm', { name: r.displayName })}
                    okText={t('common.yes')} cancelText={t('common.cancel')} onConfirm={() => changeRole(r.id, rl === 'ADMIN' ? 'TEACHER' : 'ADMIN')}>
                    <Button size="small" type="link" danger={rl === 'ADMIN'} loading={role.isPending && role.variables?.id === r.id}>
                      {t(rl === 'ADMIN' ? 'school.makeTeacher' : 'school.makeAdmin')}
                    </Button>
                  </Popconfirm>)}
              </span>) },
            { title: t('school.status'), dataIndex: 'status', render: (s: string, r) => s === 'invited' ? (
              <span className="flex items-center gap-2">
                <Tag color="purple">{t('school.invited')}</Tag>
                <Button size="small" type="link" danger loading={status.isPending && status.variables?.id === r.id} onClick={() => status.mutate({ id: r.id, on: false })}>{t('school.withdraw')}</Button>
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Switch size="small" disabled={locked(r)} checked={s === 'active'} loading={status.isPending && status.variables?.id === r.id} onChange={(on) => status.mutate({ id: r.id, on })} />
                <Tag color={s === 'active' ? 'green' : 'default'}>{t(`school.${s}`)}</Tag>
              </span>) },
          ]} />
      </div>
      <Modal title={t('school.addTeacher')} open={open} onCancel={() => setOpen(false)} onOk={() => form.submit()} confirmLoading={create.isPending} destroyOnHidden>
        <Form form={form} layout="vertical" onFinish={submit} initialValues={{ locale: 'az' }}>
          <Form.Item name="displayName" label={t('school.name')} rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}><Input autoComplete="off" /></Form.Item>
          <Form.Item name="password" label={t('school.tempPassword')} extra={t('school.tempPasswordHint')} rules={[{ min: 8 }]}><Input.Password autoComplete="new-password" /></Form.Item>
          <Form.Item name="locale" label={t('school.language')}><Select options={['az', 'en', 'ru', 'tr'].map((l) => ({ value: l, label: l.toUpperCase() }))} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};
