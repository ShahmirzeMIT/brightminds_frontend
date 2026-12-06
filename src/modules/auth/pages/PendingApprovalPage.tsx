import { ClockCircleOutlined, StopOutlined } from '@ant-design/icons';
import { Alert, Button, Result } from 'antd';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/app/providers/AuthProvider';
import { useAuthStore } from '@/stores/auth.store';
import { AuthLayout } from '../components/AuthLayout';
import { authApi } from '../services/auth.service';

/**
 * Shown instead of the app while a self-registered account waits for an admin (or was refused).
 * The API rejects such an account everywhere except /auth/me, so nothing else is reachable anyway.
 */
export const PendingApprovalPage = () => {
  const { t } = useTranslation();
  const { profile, setSession } = useAuthStore();
  const { logout, logoutLoading } = useAuth();
  const [checking, setChecking] = useState(false);
  const [still, setStill] = useState(false);
  const rejected = profile?.status === 'rejected';

  // "Check again": an admin may have approved meanwhile; the email says so too.
  const check = async () => {
    setChecking(true); setStill(false);
    try {
      const fresh = await authApi.me();
      if (fresh.status === profile?.status) setStill(true);
      setSession({ signedIn: true, profile: fresh });
    } finally { setChecking(false); }
  };

  return (
    <AuthLayout title={t(rejected ? 'access.rejectedTitle' : 'access.pendingTitle')}>
      <Result status={rejected ? 'error' : 'info'} icon={rejected ? <StopOutlined /> : <ClockCircleOutlined />} style={{ padding: '8px 0' }}
        subTitle={t(rejected ? 'access.rejectedText' : 'access.pendingText', { email: profile?.email ?? '' })}
        extra={[
          !rejected && <Button key="check" type="primary" loading={checking} onClick={check}>{t('access.checkAgain')}</Button>,
          <Button key="out" loading={logoutLoading} onClick={logout}>{t('nav.logout')}</Button>,
        ]} />
      {!rejected && profile?.signupAs && (
        <p className="bm-muted" style={{ textAlign: 'center', margin: '0 0 12px' }}>{t('access.yourChoice', { role: t(`auth.as.${profile.signupAs}`) })}</p>
      )}
      {still && <Alert type="info" showIcon message={t('access.stillPending')} />}
    </AuthLayout>
  );
};
