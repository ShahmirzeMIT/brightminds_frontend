import { CheckOutlined, CloseOutlined, GoogleOutlined, MailOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import { App, Button, Empty, Popconfirm, Segmented, Select, Space, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SIGNUP_ROLES, type AccessRequest, type SignupRole } from '@brightminds/shared';
import { keys, schoolApi, useAccessRequests, useSchoolMutation } from '@/services/school/api';
import { PageHeader } from '../components/PageHeader';

/**
 * Admins approve people who registered themselves (Google or email/password). Until then the account can
 * only see a "waiting for approval" screen; on approval the person gets an email saying they can sign in.
 */
export const AccessPage = () => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [tab, setTab] = useState<AccessRequest['status']>('pending');
  // The person's own choice, unless the admin changed it in the row before approving.
  const [roleOf, setRoleOf] = useState<Record<string, SignupRole>>({});
  const chosen = (r: AccessRequest) => roleOf[r.id] ?? r.signupAs;
  const list = useAccessRequests();
  const approve = useSchoolMutation(schoolApi.approveAccess, [keys.access, keys.dashboard]);
  const reject = useSchoolMutation(schoolApi.rejectAccess, [keys.access, keys.dashboard]);
  const rows = (list.data ?? []).filter((r) => r.status === tab);
  const pending = (list.data ?? []).filter((r) => r.status === 'pending').length;
  const rejected = (list.data ?? []).length - pending;

  const onApprove = async (r: AccessRequest) => {
    try {
      const { emailSent } = await approve.mutateAsync({ id: r.id, signupAs: chosen(r) });
      // The account is active either way; tell the admin when the email did not go out so they can tell the person.
      if (emailSent) message.success(t('access.approved', { email: r.email }));
      else message.warning(t('access.approvedNoEmail', { name: r.displayName }));
    } catch (e) { message.error((e as Error).message); }
  };
  const onReject = async (r: AccessRequest) => {
    try { await reject.mutateAsync(r.id); message.success(t('access.rejected', { name: r.displayName })); }
    catch (e) { message.error((e as Error).message); }
  };

  return (
    <div className="bm-page">
      <PageHeader icon={<SafetyCertificateOutlined />} title={t('access.title')} subtitle={t('access.subtitle')} />
      <div className="bm-card">
        <Segmented<AccessRequest['status']> value={tab} onChange={setTab} style={{ marginBottom: 16 }} options={[
          { value: 'pending', label: `${t('access.tabPending')} (${pending})` },
          { value: 'rejected', label: `${t('access.tabRejected')} (${rejected})` },
        ]} />
        <Table<AccessRequest> rowKey="id" loading={list.isLoading} dataSource={rows} pagination={false} scroll={{ x: true }}
          locale={{ emptyText: <Empty description={t(tab === 'pending' ? 'access.emptyPending' : 'access.emptyRejected')} /> }}
          columns={[
            { title: t('school.name'), dataIndex: 'displayName', render: (n) => <b>{n}</b> },
            { title: t('auth.email'), dataIndex: 'email', render: (e) => e ?? '—' },
            { title: t('access.as'), key: 'as', render: (_, r) => (
              <Space direction="vertical" size={2}>
                <Select<SignupRole> size="small" value={chosen(r)} style={{ minWidth: 190 }} aria-label={t('access.as')}
                  onChange={(v) => setRoleOf((m) => ({ ...m, [r.id]: v }))}
                  options={SIGNUP_ROLES.map((x) => ({ value: x, label: t(`auth.as.${x}`) }))} />
                {chosen(r) !== r.signupAs && <small className="bm-muted">{t('access.theyChose', { role: t(`auth.as.${r.signupAs}`) })}</small>}
                {chosen(r) === 'student' && r.age != null && <small className="bm-muted">{t('access.ageValue', { age: r.age })}</small>}
              </Space>) },
            { title: t('access.method'), dataIndex: 'provider', render: (p: AccessRequest['provider']) => (
              p === 'google' ? <Tag icon={<GoogleOutlined />} color="blue">Google</Tag>
                : <Tag icon={<MailOutlined />}>{t(p === 'password' ? 'access.password' : 'access.other')}</Tag>) },
            { title: t('access.requested'), dataIndex: 'createdAt', render: (d: string | null) => (d ? dayjs(d).format('DD.MM.YYYY HH:mm') : '—') },
            { title: '', key: 'actions', align: 'right', render: (_, r) => (
              <Space>
                <Popconfirm title={t('access.approveConfirm', { name: r.displayName })}
                  description={<>{t('access.approveAs', { role: t(`auth.as.${chosen(r)}`) })}{r.email && <><br />{t('access.approveHint', { email: r.email })}</>}</>}
                  okText={t('common.yes')} cancelText={t('common.cancel')} onConfirm={() => onApprove(r)}>
                  <Button type="primary" size="small" icon={<CheckOutlined />} loading={approve.isPending && approve.variables?.id === r.id}>{t('access.approve')}</Button>
                </Popconfirm>
                {r.status === 'pending' && (
                  <Popconfirm title={t('access.rejectConfirm', { name: r.displayName })} okText={t('common.yes')} cancelText={t('common.cancel')} okButtonProps={{ danger: true }} onConfirm={() => onReject(r)}>
                    <Button danger size="small" icon={<CloseOutlined />} loading={reject.isPending && reject.variables === r.id}>{t('access.reject')}</Button>
                  </Popconfirm>
                )}
              </Space>) },
          ]} />
      </div>
    </div>
  );
};
