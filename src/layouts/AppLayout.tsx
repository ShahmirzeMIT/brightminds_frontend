import {
  BellOutlined, BookOutlined, CalendarOutlined, CheckSquareOutlined, DashboardOutlined, FileProtectOutlined, FileTextOutlined, FolderOpenOutlined, FormOutlined, HomeOutlined,
  IdcardOutlined, KeyOutlined, SafetyCertificateOutlined, LineChartOutlined, LogoutOutlined, MenuOutlined, TeamOutlined, ThunderboltOutlined, TrophyOutlined, UserOutlined, WalletOutlined,
} from '@ant-design/icons';
import { Badge, Button, Drawer, Layout, Menu, Select, Space, Spin, Tooltip, Typography } from 'antd';
import { CONTRACT_PENDING, type Role } from '@brightminds/shared';
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ChangePasswordModal } from '@/modules/auth/components/ChangePasswordModal';
import { ContractGate } from '@/modules/school/pages/ContractsPage';
import { NotificationBell } from '@/modules/school/pages/NotificationsPage';
import { firebaseAuth } from '@/services/firebase';
import { useAccessRequests, useContracts } from '@/services/school/api';
import { useAuthStore } from '@/stores/auth.store';
import { useLanguageStore, type Locale } from '@/stores/language.store';
import { useUiStore } from '@/stores/ui.store';

type Leaf = { key: string; icon: ReactNode; label: ReactNode };
type Section = { type: 'group'; key: string; label: string; children: Leaf[] };
/**
 * Navigation per role, in labelled sections. This is UX only; the API enforces access on every request.
 * `pendingAccess`: accounts waiting for approval, shown as a badge on "Access requests" (admins).
 * `pendingContracts`: signed contracts waiting for the admin's review, shown as a badge on "Contracts".
 */
export function menuFor(role: Role | undefined, t: (k: string) => string, pendingAccess = 0, pendingContracts = 0): Section[] {
  const L = (key: string, icon: ReactNode, label: ReactNode): Leaf => ({ key, icon, label });
  const sec = (key: string, children: Leaf[]): Section => ({ type: 'group', key: `s-${key}`, label: t(`nav.sections.${key}`), children });
  const lessons = L('lessons', <CalendarOutlined />, t('nav.lessons'));
  const attendance = L('attendance', <CheckSquareOutlined />, t('att.title'));
  const assignments = L('assignments', <FormOutlined />, t('assign.titlePlural'));
  const tournaments = L('tournaments', <TrophyOutlined />, t('tour.title'));
  const materials = L('materials', <FolderOpenOutlined />, t('materials.title'));
  const results = L('results', <LineChartOutlined />, t('results.title'));
  const reports = L('reports', <FileTextOutlined />, t('report.titlePlural'));
  const notifications = L('notifications', <BellOutlined />, t('notif.title'));
  const training = L('training', <ThunderboltOutlined />, t('nav.training'));
  const contracts = L('contracts', <FileProtectOutlined />, pendingContracts
    ? <span className="bm-menu-badge">{t('contract.title')}<Badge count={pendingContracts} size="small" /></span> : t('contract.title'));
  switch (role) {
    case 'SUPER_ADMIN': case 'ADMIN':
      return [
        sec('main', [L('overview', <DashboardOutlined />, t('nav.overview')), notifications]),
        sec('teaching', [L('courses', <BookOutlined />, t('courses.title')), L('groups', <TeamOutlined />, t('school.groups')), lessons, attendance, assignments, tournaments, materials]),
        sec('people', [
          L('access', <SafetyCertificateOutlined />, <span className="bm-menu-badge">{t('access.title')}<Badge count={pendingAccess} size="small" /></span>),
          L('teachers', <IdcardOutlined />, t('school.teachers')), L('students', <UserOutlined />, t('school.students')),
        ]),
        sec('results', [results, reports, L('payments', <WalletOutlined />, t('pay.title')), contracts]),
        sec('practice', [training]),
      ];
    case 'TEACHER':
      return [
        sec('main', [L('overview', <DashboardOutlined />, t('nav.overview')), notifications]),
        sec('teaching', [L('groups', <TeamOutlined />, t('school.myGroups')), lessons, attendance, assignments, tournaments, materials]),
        sec('results', [L('students', <UserOutlined />, t('school.students')), results, reports]),
        sec('practice', [training]),
      ];
    case 'PARENT':
      return [
        sec('main', [L('dashboard', <HomeOutlined />, t('nav.students')), notifications]),
        sec('study', [lessons, assignments, attendance, tournaments, materials]),
        sec('results', [results, reports, L('payments', <WalletOutlined />, t('pay.title')), contracts]),
        sec('practice', [training]),
      ];
    default: // STUDENT signs in on their own
      return [
        sec('main', [L('dashboard', <HomeOutlined />, t('nav.myResults')), notifications]),
        sec('study', [lessons, assignments, tournaments, materials, attendance]),
        sec('results', [results, reports, contracts]),
        sec('practice', [training]),
      ];
  }
}
export const homeFor = (role: Role | undefined) => (role === 'ADMIN' || role === 'SUPER_ADMIN' || role === 'TEACHER' ? 'overview' : 'dashboard');

const MOBILE = '(max-width: 767px)';
/** Tracks the phone breakpoint without an extra render on load. */
function useIsMobile() {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(MOBILE); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); },
    () => window.matchMedia(MOBILE).matches,
  );
}

export const AppLayout = () => {
  const { t } = useTranslation();
  const nav = useNavigate(); const loc = useLocation();
  const collapsed = useUiStore((s) => s.siderCollapsed); const setCollapsed = useUiStore((s) => s.setSiderCollapsed);
  const mobile = useIsMobile();
  const [drawer, setDrawer] = useState(false);
  useEffect(() => setDrawer(false), [loc.pathname]); // close the phone menu after navigating
  const { locale, setLocale } = useLanguageStore();
  const profile = useAuthStore((s) => s.profile);
  const { logout, logoutLoading } = useAuth();
  const isAdmin = profile?.role === 'ADMIN' || profile?.role === 'SUPER_ADMIN';
  const access = useAccessRequests(isAdmin);
  const isFamily = profile?.role === 'PARENT' || profile?.role === 'STUDENT';
  const contracts = useContracts(isAdmin || isFamily);
  // A family with a contract to sign (or to send again) sees only that until they send it.
  const toSign = isFamily ? (contracts.data ?? []).filter((c) => CONTRACT_PENDING.includes(c.status)) : [];
  const locked = toSign.length > 0;
  const checking = isFamily && contracts.isLoading;
  const items = locked ? [] : menuFor(profile?.role, t, access.data?.filter((r) => r.status === 'pending').length ?? 0,
    isAdmin ? (contracts.data ?? []).filter((c) => c.status === 'submitted').length : 0);
  const [changePw, setChangePw] = useState(false);
  // Google-only accounts have no password to change.
  const hasPassword = !!firebaseAuth.currentUser?.providerData.some((p) => p.providerId === 'password');
  const leaves = items.flatMap((s) => s.children);
  const selected = leaves.find((i) => loc.pathname.startsWith(`/app/${i.key}`))?.key ?? leaves[0]?.key;
  const menu = <Menu mode="inline" selectedKeys={selected ? [selected] : []} onClick={(i) => nav(`/app/${i.key}`)} items={items} />;
  return (
    <Layout style={{ minHeight: '100%' }}>
      {locked || checking ? null : mobile ? (
        // Phones: the menu slides in from the left instead of taking a third of the screen.
        <Drawer open={drawer} onClose={() => setDrawer(false)} placement="left" width={280} closable={false} className="bm-sider bm-sider-drawer" styles={{ body: { padding: 0 } }}>
          <div className="bm-sider-brand"><span className="bm-sider-logo">B</span><span>BrightMinds</span></div>
          {menu}
        </Drawer>
      ) : (
        <Layout.Sider collapsible collapsed={collapsed} onCollapse={(c) => setCollapsed(c)} breakpoint="lg" collapsedWidth={64} theme="light" className="bm-sider">
          <div className="bm-sider-brand"><span className="bm-sider-logo">B</span>{!collapsed && <span>BrightMinds</span>}</div>
          {menu}
        </Layout.Sider>
      )}
      <Layout>
        <Layout.Header className="bm-header">
          {mobile && !locked && !checking && <Button className="bm-burger" icon={<MenuOutlined />} onClick={() => setDrawer(true)} aria-label={t('nav.menu')} />}
          <Space>
            <Typography.Text strong>{profile?.displayName}</Typography.Text>
            <Typography.Text type="secondary" className="bm-role">{t(`roles.${profile?.role ?? 'PARENT'}`)}</Typography.Text>
            <NotificationBell />
            <Select<Locale> value={locale} onChange={setLocale} style={{ width: 76 }} options={['az', 'en', 'ru', 'tr'].map((l) => ({ value: l as Locale, label: l.toUpperCase() }))} />
            {hasPassword && <Tooltip title={t('auth.changePassword')}><Button icon={<KeyOutlined />} onClick={() => setChangePw(true)} aria-label={t('auth.changePassword')} /></Tooltip>}
            <Button icon={<LogoutOutlined />} loading={logoutLoading} onClick={logout} aria-label={t('nav.logout')} />
          </Space>
        </Layout.Header>
        <Layout.Content style={{ padding: 16 }}>
          {checking ? <div className="flex h-full items-center justify-center"><Spin size="large" /></div> : locked ? <ContractGate contracts={toSign} /> : <Outlet />}
        </Layout.Content>
        <ChangePasswordModal open={changePw} onClose={() => setChangePw(false)} />
      </Layout>
    </Layout>
  );
};
