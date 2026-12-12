import {
  BellOutlined, CalendarOutlined, CheckOutlined, FileProtectOutlined, FileTextOutlined, PhoneOutlined, FolderOpenOutlined, FormOutlined, NotificationOutlined, SafetyCertificateOutlined,
  SendOutlined, TrophyOutlined, WalletOutlined,
} from '@ant-design/icons';
import { App, Badge, Button, Empty, Form, Input, Popover, Segmented, Select, Skeleton } from 'antd';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import type { AppNotification, BroadcastInput, NotificationType } from '@brightminds/shared';
import { keys, schoolApi, useGroups, useNotifications, useSchoolMutation } from '@/services/school/api';
import { PageHeader } from '../components/PageHeader';
import { useRole } from '../components/Pickers';

dayjs.extend(relativeTime);

const ICON: Record<NotificationType, ReactNode> = {
  lesson: <CalendarOutlined />, report: <FileTextOutlined />, assignment: <FormOutlined />, payment: <WalletOutlined />,
  tournament: <TrophyOutlined />, material: <FolderOpenOutlined />, announcement: <NotificationOutlined />,
  enquiry: <PhoneOutlined />,
  access: <SafetyCertificateOutlined />,
  contract: <FileProtectOutlined />,
};

/** System events are translated for the reader; announcements show the sender's own text. */
export function useNotificationText() {
  const { t } = useTranslation();
  return (n: AppNotification) => {
    if (!n.event) return { title: n.title, body: n.body };
    // "2026-12" → "dekabr 2026" in the reader's language
    const p: Record<string, string> = { ...n.params, ...(n.params?.month && /^\d{4}-\d{2}$/.test(n.params.month) ? { month: dayjs(`${n.params.month}-01`).format('MMMM YYYY') } : {}) };
    // website enquiries carry a programme key ("logic") → its name in the reader's language
    if (n.params?.program) p.program = t(`site.contact.programs.${n.params.program}`, { defaultValue: n.params.program });
    // access requests carry the role the person chose ("teacher") → its name
    if (n.params?.as) p.as = t(`auth.as.${n.params.as}`, { defaultValue: n.params.as });
    return { title: t(`notif.ev.${n.event}.title`, { ...p, defaultValue: n.title }), body: t(`notif.ev.${n.event}.body`, { ...p, defaultValue: n.body }) };
  };
}

const Item = ({ n, onOpen }: { n: AppNotification; onOpen: (n: AppNotification) => void }) => {
  const text = useNotificationText();
  const { title, body } = text(n);
  return (
    <button type="button" className={`bm-notif ${n.read ? '' : 'is-unread'}`} onClick={() => onOpen(n)}>
      <span className={`bm-notif-icon t-${n.type}`}>{ICON[n.type]}</span>
      <span className="bm-notif-text"><b>{title}</b>{body && <span className="bm-clamp-2">{body}</span>}<small>{n.createdAt ? dayjs(n.createdAt).fromNow() : ''}</small></span>
      {!n.read && <i className="bm-notif-dot" aria-hidden />}
    </button>
  );
};

function useOpenNotification() {
  const nav = useNavigate();
  const read = useSchoolMutation(schoolApi.readNotification, [keys.notifications]);
  return (n: AppNotification) => { if (!n.read) read.mutate(n.id); if (n.link) nav(n.link); };
}

/** Header bell: unread badge and the latest few notifications. */
export const NotificationBell = () => {
  const { t } = useTranslation(); const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const list = useNotifications();
  const openOne = useOpenNotification();
  const readAll = useSchoolMutation(schoolApi.readAllNotifications, [keys.notifications]);
  const unread = list.data?.filter((n) => !n.read).length ?? 0;
  const content = (
    <div className="bm-notif-pop">
      <div className="bm-notif-pop-head"><b>{t('notif.title')}</b>{unread > 0 && <Button type="link" size="small" icon={<CheckOutlined />} onClick={() => readAll.mutate(undefined)}>{t('notif.readAll')}</Button>}</div>
      {!list.data?.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('notif.none')} />
        : <div className="bm-notif-list">{list.data.slice(0, 6).map((n) => <Item key={n.id} n={n} onOpen={(x) => { setOpen(false); openOne(x); }} />)}</div>}
      <Button block type="text" onClick={() => { setOpen(false); nav('/app/notifications'); }}>{t('notif.seeAll')}</Button>
    </div>
  );
  return (
    <Popover content={content} trigger="click" open={open} onOpenChange={setOpen} placement="bottomRight" arrow={false}>
      <Badge count={unread} size="small" offset={[-4, 4]}><Button icon={<BellOutlined />} aria-label={t('notif.title')} /></Badge>
    </Popover>
  );
};

const Broadcast = () => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const { isAdmin } = useRole();
  const groups = useGroups();
  const [form] = Form.useForm<BroadcastInput>();
  const audience = Form.useWatch('audience', form);
  const send = useSchoolMutation(schoolApi.broadcast, [keys.notifications]);
  const submit = async (v: BroadcastInput) => {
    try { const r = await send.mutateAsync(v); message.success(t('notif.sent', { n: r.sent })); form.resetFields(['title', 'body']); }
    catch (e) { message.error((e as Error).message); }
  };
  return (
    <section className="bm-card bm-soft-box">
      <h3 className="bm-card-title"><span className="bm-card-icon"><NotificationOutlined /></span>{t('notif.broadcast')}</h3>
      <Form form={form} layout="vertical" onFinish={submit} requiredMark={false} initialValues={{ audience: isAdmin ? 'parents' : 'group' }}>
        <Form.Item name="audience" label={t('notif.audience')}>
          <Segmented block options={[...(isAdmin ? (['all', 'parents', 'teachers'] as const).map((a) => ({ value: a, label: t(`notif.aud.${a}`) })) : []), { value: 'group', label: t('notif.aud.group') }]} />
        </Form.Item>
        {audience === 'group' && (
          <Form.Item name="groupId" label={t('school.group')} rules={[{ required: true }]}><Select options={groups.data?.map((g) => ({ value: g.id, label: g.name }))} /></Form.Item>
        )}
        <Form.Item name="title" label={t('notif.subject')} rules={[{ required: true, min: 2, max: 120 }]}><Input placeholder={t('notif.subjectPlaceholder')} /></Form.Item>
        <Form.Item name="body" label={t('notif.message')} rules={[{ required: true, max: 1000 }]}><Input.TextArea rows={4} maxLength={1000} showCount /></Form.Item>
        <Button type="primary" htmlType="submit" icon={<SendOutlined />} loading={send.isPending} block>{t('notif.send')}</Button>
      </Form>
    </section>
  );
};

export const NotificationsPage = () => {
  const { t } = useTranslation();
  const { isStaff } = useRole();
  const [params] = useSearchParams();
  const list = useNotifications();
  const openOne = useOpenNotification();
  const readAll = useSchoolMutation(schoolApi.readAllNotifications, [keys.notifications]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const rows = (list.data ?? []).filter((n) => filter === 'all' || !n.read);
  const unread = list.data?.filter((n) => !n.read).length ?? 0;
  const feed = (
    <section className="bm-card">
      <div className="bm-card-row">
        <Segmented value={filter} onChange={(v) => setFilter(v as typeof filter)} options={[{ value: 'all', label: t('tour.all') }, { value: 'unread', label: `${t('notif.unread')} (${unread})` }]} />
        {unread > 0 && <Button icon={<CheckOutlined />} onClick={() => readAll.mutate(undefined)}>{t('notif.readAll')}</Button>}
      </div>
      {list.isLoading ? <Skeleton active /> : !rows.length ? <Empty description={t('notif.none')} />
        : <div className="bm-notif-list is-page">{rows.map((n) => <Item key={n.id} n={n} onOpen={openOne} />)}</div>}
    </section>
  );
  return (
    <div className="bm-page">
      <PageHeader icon={<BellOutlined />} title={t('notif.title')} subtitle={t(isStaff ? 'notif.subtitleStaff' : 'notif.subtitleFamily')} />
      {isStaff ? <div className={`bm-dash-grid ${params.get('new') ? 'is-compose' : ''}`}><div className="bm-dash-col">{feed}</div><div className="bm-dash-col"><Broadcast /></div></div> : feed}
    </div>
  );
};
