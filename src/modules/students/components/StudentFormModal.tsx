import { MailOutlined } from '@ant-design/icons';
import { App, Form, Input, InputNumber, Modal, Switch } from 'antd';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { createStudentSchema, updateStudentSchema, type CreateStudentInput, type Student } from '@brightminds/shared';
import { AppError } from '@/services/api/error-handler';
import { useCreateStudent, useUpdateStudent } from '../hooks/useStudents';

/** Add a child, or edit one (incl. the login email that lets the child sign in on their own). */
export const StudentFormModal = ({ open, student, onClose }: { open: boolean; student?: Student | null; onClose: () => void }) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [form] = Form.useForm();
  const create = useCreateStudent(); const update = useUpdateStudent();
  useEffect(() => {
    if (open) form.setFieldsValue(student ? { ...student, email: student.email ?? '' } : { firstName: '', lastName: '', age: undefined, email: '', leaderboardOptIn: false });
  }, [open, student, form]);

  // A teacher-trainee (an adult who registered for teacher training) has no age on their record.
  const trainee = student?.kind === 'trainee';
  const submit = async (values: unknown) => {
    // Zod on the client, authoritative validation on the server
    const parsed = (trainee ? updateStudentSchema.omit({ age: true }) : createStudentSchema).safeParse(values);
    if (!parsed.success) return form.setFields(parsed.error.issues.map((i) => ({ name: i.path as string[], errors: [i.message] })));
    try {
      if (student) await update.mutateAsync({ id: student.id, patch: parsed.data });
      else await create.mutateAsync(parsed.data as CreateStudentInput); // a new child is never a trainee: full schema above
      message.success(student ? t('school.saved') : t('students.created')); onClose();
    } catch (e) {
      if (e instanceof AppError && e.code === 'EMAIL_IN_USE') form.setFields([{ name: 'email', errors: [t('students.emailInUse')] }]);
      else if (e instanceof AppError && e.details.length) form.setFields(e.details.map((d) => ({ name: d.path.split('.'), errors: [d.message] })));
      else message.error((e as Error).message);
    }
  };
  return (
    <Modal title={student ? t('students.edit') : t('students.add')} open={open} onCancel={onClose} onOk={() => form.submit()}
      confirmLoading={create.isPending || update.isPending} destroyOnHidden forceRender>
      <Form form={form} layout="vertical" onFinish={submit}>
        <div className="bm-form-grid">
          <Form.Item name="firstName" label={t('students.firstName')} rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="lastName" label={t('students.lastName')} rules={[{ required: true }]}><Input /></Form.Item>
        </div>
        {!trainee && <Form.Item name="age" label={t('students.age')} rules={[{ required: true }]}><InputNumber min={5} max={18} style={{ width: '100%' }} /></Form.Item>}
        <Form.Item name="email" label={t('students.loginEmail')} extra={student?.hasLogin ? t('students.hasLoginHint') : t('students.loginEmailHint')}>
          <Input prefix={<MailOutlined />} type="email" placeholder="aylin@gmail.com" autoComplete="off" disabled={!!student?.hasLogin} />
        </Form.Item>
        <Form.Item name="leaderboardOptIn" label={t('students.leaderboard')} valuePropName="checked"><Switch /></Form.Item>
      </Form>
    </Modal>
  );
};
