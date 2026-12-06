import { BookOutlined, GoogleOutlined, ReadOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, Button, Checkbox, Divider, Form, Input, InputNumber } from 'antd';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { useAuth } from '@/app/providers/AuthProvider';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { registerParentSchema, SIGNUP_ROLES, type SignupRole } from '@brightminds/shared';
import { authErrorText } from '../authErrors';
import { AuthLayout } from '../components/AuthLayout';
import { authApi } from '../services/auth.service';
import { firebaseAuth, signInWithGoogle } from '@/services/firebase';
import { AppError } from '@/services/api/error-handler';
import { useAuthStore } from '@/stores/auth.store';
import { useLanguageStore } from '@/stores/language.store';

const ROLE_ICON: Record<SignupRole, ReactNode> = {
  parent: <TeamOutlined />, student: <UserOutlined />, trainee: <ReadOutlined />, teacher: <BookOutlined />,
};
const CHOICE_KEY = 'bm-signup-as';
const isRole = (v: unknown): v is SignupRole => SIGNUP_ROLES.includes(v as SignupRole);

/**
 * Self-registration. The person first says who they are; that choice decides the role the account gets
 * when an admin approves it (the admin sees it and can correct it). ?as=teacher etc. preselects a choice.
 */
export const RegisterPage = () => {
  const { t } = useTranslation(); const nav = useNavigate();
  const [params] = useSearchParams();
  // Kept in sessionStorage so the choice survives the Google popup and a page reload.
  const [as, setAsState] = useState<SignupRole>(() => {
    const q = params.get('as'); const saved = sessionStorage.getItem(CHOICE_KEY);
    return isRole(q) ? q : isRole(saved) ? saved : 'parent';
  });
  const setAs = (v: SignupRole) => { setAsState(v); sessionStorage.setItem(CHOICE_KEY, v); };
  const locale = useLanguageStore((s) => s.locale);
  const { setSession, signedIn, profile } = useAuthStore();
  const { logout, logoutLoading } = useAuth();
  const [err, setErr] = useState<string | null>(null); const [busy, setBusy] = useState(false);
  const fbUser = signedIn ? firebaseAuth.currentUser : null; // e.g. just back from Google, profile not created yet
  if (signedIn && profile) return <Navigate to="/app" replace />;

  const onFinish = async (v: any) => {
    setBusy(true); setErr(null);
    try {
      const body = registerParentSchema.parse({ displayName: v.name, locale, signupAs: as, age: as === 'student' ? v.age : undefined,
        acceptedTerms: v.terms === true, acceptedPrivacy: v.privacy === true });
      // Reuse an existing Firebase session (user created the account but profile creation failed earlier).
      if (!firebaseAuth.currentUser) await createUserWithEmailAndPassword(firebaseAuth, v.email.trim(), v.password);
      const profile = await authApi.registerParent(body);
      sessionStorage.removeItem(CHOICE_KEY);
      setSession({ signedIn: true, profile }); nav('/app');
    } catch (e: any) { setErr(e instanceof AppError ? e.message : authErrorText(t, e.code ?? e.message)); } finally { setBusy(false); }
  };
  const onGoogle = async () => {
    setBusy(true); setErr(null);
    try { await signInWithGoogle(); } catch (e: any) { setErr(authErrorText(t, e.code ?? e.message)); } finally { setBusy(false); }
  };
  const mustCheck = { validator: (_: unknown, v: boolean) => (v ? Promise.resolve() : Promise.reject(new Error(t('auth.mustAccept')))) };
  return (
    <AuthLayout title={t('auth.register')} subtitle={t('auth.registerSubtitle')}
      footer={<>{t('auth.haveAccountQ')} <Link to="/login">{t('auth.login')}</Link></>}>
      {err && <Alert type="error" message={err} showIcon className="bm-auth-alert" />}
      <fieldset className="bm-signup-as">
        <legend>{t('auth.whoAreYou')}</legend>
        <div role="radiogroup" aria-label={t('auth.whoAreYou')}>
          {SIGNUP_ROLES.map((r) => (
            <button key={r} type="button" role="radio" aria-checked={as === r} className={as === r ? 'is-on' : undefined} onClick={() => setAs(r)}>
              <span className="bm-signup-as-icon">{ROLE_ICON[r]}</span>
              <b>{t(`auth.as.${r}`)}</b>
              <small>{t(`auth.as.${r}Hint`)}</small>
            </button>
          ))}
        </div>
      </fieldset>
      {fbUser ? (
        <Alert type="info" showIcon className="bm-auth-alert" message={t('auth.finishProfile', { email: fbUser.email ?? '' })}
          action={<Button size="small" type="text" loading={logoutLoading} onClick={logout}>{t('auth.otherAccount')}</Button>} />
      ) : (
        <>
          <Button block size="large" icon={<GoogleOutlined />} onClick={onGoogle} loading={busy} className="bm-auth-google">{t('auth.googleRegister')}</Button>
          <Divider plain className="bm-auth-divider">{t('auth.or')}</Divider>
        </>
      )}
      <Form layout="vertical" onFinish={onFinish} initialValues={{ name: fbUser?.displayName ?? '' }} key={fbUser?.uid ?? 'new'} requiredMark={false} size="large">
        <Form.Item name="name" label={t(as === 'parent' ? 'auth.name' : 'auth.fullName')} rules={[{ required: true, min: 2 }]}><Input autoComplete="name" /></Form.Item>
        {as === 'student' && (
          <Form.Item name="age" label={t('auth.age')} rules={[{ required: true }]}><InputNumber min={5} max={18} style={{ width: '100%' }} /></Form.Item>
        )}
        {!fbUser && <>
          <Form.Item name="email" label={t('auth.email')} rules={[{ required: true, type: 'email' }]}><Input autoComplete="email" placeholder="name@example.com" /></Form.Item>
          <Form.Item name="password" label={t('auth.password')} extra={t('auth.passwordHint')} rules={[{ required: true, min: 6 }]}><Input.Password autoComplete="new-password" /></Form.Item>
        </>}
        <div className="bm-auth-checks">
          <Form.Item name="terms" valuePropName="checked" rules={[mustCheck]}><Checkbox>{t('auth.terms')}</Checkbox></Form.Item>
          <Form.Item name="privacy" valuePropName="checked" rules={[mustCheck]}><Checkbox>{t('auth.privacy')}</Checkbox></Form.Item>
        </div>
        <Button type="primary" htmlType="submit" block size="large" loading={busy} className="bm-auth-submit">{t('auth.register')}</Button>
      </Form>
    </AuthLayout>
  );
};
