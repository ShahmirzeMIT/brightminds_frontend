import { GoogleOutlined } from '@ant-design/icons';
import { Alert, Button, Divider, Form, Input, Spin } from 'antd';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate } from 'react-router-dom';
import { firebaseAuth, signInWithGoogle } from '@/services/firebase';
import { useAuthStore } from '@/stores/auth.store';
import { authErrorText } from '../authErrors';
import { AuthLayout } from '../components/AuthLayout';
import { ForgotPasswordModal } from '../components/ForgotPasswordModal';

export const LoginPage = () => {
  const { t } = useTranslation();
  const { ready, signedIn, profile, authError } = useAuthStore();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [form] = Form.useForm<{ email: string; password: string }>();
  if (!ready) return <div className="flex h-full items-center justify-center"><Spin size="large" /></div>;
  if (signedIn && profile) return <Navigate to="/app" replace />;
  if (signedIn && !profile) return <Navigate to="/register" replace />; // Google account without a BrightMinds profile yet

  const onFinish = async (v: { email: string; password: string }) => {
    setBusy(true); setErr(null);
    try { await signInWithEmailAndPassword(firebaseAuth, v.email.trim(), v.password); } // AuthProvider loads the profile and the guards route
    catch (e: any) { setErr(authErrorText(t, e.code)); setBusy(false); }
  };
  const onGoogle = async () => {
    setBusy(true); setErr(null);
    // On success AuthProvider loads the profile; the guards above then route to /app or /register.
    try { await signInWithGoogle(); } catch (e: any) { setErr(authErrorText(t, e.code ?? e.message)); } finally { setBusy(false); }
  };
  return (
    <AuthLayout title={t('auth.welcomeBack')} subtitle={t('auth.loginSubtitle')}
      footer={<>{t('auth.noAccountQ')} <Link to="/register">{t('auth.createAccount')}</Link></>}>
      {(err ?? authError) && <Alert type="error" message={err ?? authError} showIcon className="bm-auth-alert" />}
      <Button block size="large" icon={<GoogleOutlined />} onClick={onGoogle} loading={busy} className="bm-auth-google">{t('auth.googleLogin')}</Button>
      <Divider plain className="bm-auth-divider">{t('auth.or')}</Divider>
      <Form form={form} layout="vertical" onFinish={onFinish} requiredMark={false} size="large">
        <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email', transform: (v: string) => v?.trim() }]}><Input autoComplete="email" placeholder="name@example.com" /></Form.Item>
        <Form.Item name="password" rules={[{ required: true, min: 6 }]}
          label={<span className="bm-auth-label-row">{t('auth.password')}<Button type="link" size="small" tabIndex={-1} onClick={() => setForgot(true)}>{t('auth.forgotPassword')}</Button></span>}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block size="large" loading={busy} className="bm-auth-submit">{t('auth.login')}</Button>
      </Form>
      <ForgotPasswordModal open={forgot} email={forgot ? form.getFieldValue('email') : undefined} onClose={() => setForgot(false)} />
    </AuthLayout>
  );
};
