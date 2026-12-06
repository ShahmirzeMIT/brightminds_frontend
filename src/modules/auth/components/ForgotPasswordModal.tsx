import { Alert, Button, Form, Input, Modal } from 'antd';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { firebaseAuth } from '@/services/firebase';
import { useLanguageStore } from '@/stores/language.store';

/**
 * Sends a Firebase password-reset link. The success message is the same whether or not the address
 * has an account, so the form cannot be used to find out who is registered.
 */
export const ForgotPasswordModal = ({ open, email, onClose }: { open: boolean; email?: string; onClose: () => void }) => {
  const { t } = useTranslation();
  const locale = useLanguageStore((s) => s.locale);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const close = () => { setSent(false); setErr(null); onClose(); };
  const onFinish = async (v: { email: string }) => {
    setBusy(true); setErr(null);
    try {
      firebaseAuth.languageCode = locale; // the reset email is sent in the UI language
      await sendPasswordResetEmail(firebaseAuth, v.email.trim());
      setSent(true);
    } catch (e: any) {
      if (e?.code === 'auth/user-not-found') setSent(true); // same answer as for a real account
      else setErr(e?.code === 'auth/too-many-requests' ? t('auth.tooManyRequests') : e?.code === 'auth/invalid-email' ? t('auth.invalidEmail') : (e?.code ?? 'error'));
    } finally { setBusy(false); }
  };

  return (
    <Modal open={open} title={t('auth.resetTitle')} onCancel={close} footer={null} destroyOnHidden>
      {sent ? (
        <>
          <Alert type="success" showIcon message={t('auth.resetSent')} style={{ marginBottom: 16 }} />
          <Button type="primary" block onClick={close}>{t('auth.backToLogin')}</Button>
        </>
      ) : (
        <Form layout="vertical" onFinish={onFinish} initialValues={{ email }}>
          <p style={{ marginTop: 0 }}>{t('auth.resetHint')}</p>
          {err && <Alert type="error" showIcon message={err} style={{ marginBottom: 12 }} />}
          <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}><Input autoComplete="email" autoFocus /></Form.Item>
          <Button type="primary" htmlType="submit" block loading={busy}>{t('auth.resetSend')}</Button>
        </Form>
      )}
    </Modal>
  );
};
