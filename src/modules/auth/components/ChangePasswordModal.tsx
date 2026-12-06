import { Alert, Button, Form, Input, Modal, message } from 'antd';
import { EmailAuthProvider, reauthenticateWithCredential, updatePassword } from 'firebase/auth';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { firebaseAuth } from '@/services/firebase';

type Values = { current: string; next: string; confirm: string };

/** Signed-in users with an email/password account change their password. Firebase requires a fresh sign-in, so the current password is checked first. */
export const ChangePasswordModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { t } = useTranslation();
  const [form] = Form.useForm<Values>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const close = () => { form.resetFields(); setErr(null); onClose(); };
  const onFinish = async (v: Values) => {
    const user = firebaseAuth.currentUser;
    if (!user?.email) return;
    setBusy(true); setErr(null);
    try {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, v.current));
      await updatePassword(user, v.next);
      message.success(t('auth.passwordChanged'));
      close();
    } catch (e: any) {
      const code = e?.code as string | undefined;
      setErr(code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials' ? t('auth.wrongCurrentPassword')
        : code === 'auth/weak-password' ? t('auth.weakPassword')
        : code === 'auth/too-many-requests' ? t('auth.tooManyRequests')
        : (code ?? 'error'));
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} title={t('auth.changePassword')} onCancel={close} footer={null} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={onFinish}>
        {err && <Alert type="error" showIcon message={err} style={{ marginBottom: 12 }} />}
        <Form.Item name="current" label={t('auth.currentPassword')} rules={[{ required: true }]}><Input.Password autoComplete="current-password" autoFocus /></Form.Item>
        <Form.Item name="next" label={t('auth.newPassword')} rules={[{ required: true, min: 8 },
          ({ getFieldValue }) => ({ validator: (_, val) => (!val || val !== getFieldValue('current') ? Promise.resolve() : Promise.reject(new Error(t('auth.samePassword')))) })]}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item name="confirm" label={t('auth.confirmPassword')} dependencies={['next']} rules={[{ required: true },
          ({ getFieldValue }) => ({ validator: (_, val) => (!val || val === getFieldValue('next') ? Promise.resolve() : Promise.reject(new Error(t('auth.passwordMismatch')))) })]}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block loading={busy}>{t('auth.changePassword')}</Button>
      </Form>
    </Modal>
  );
};
