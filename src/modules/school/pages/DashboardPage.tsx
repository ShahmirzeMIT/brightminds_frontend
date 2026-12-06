import {
  AppstoreOutlined, BookOutlined, CalendarOutlined, DashboardOutlined, FileTextOutlined, IdcardOutlined, NotificationOutlined, PercentageOutlined,
  PlusOutlined, SafetyCertificateOutlined, TeamOutlined, TrophyOutlined, UserOutlined, VideoCameraOutlined, WalletOutlined,
} from '@ant-design/icons';
import { Alert, Button, Empty, Progress, Rate, Skeleton, Tag } from 'antd';
import dayjs from 'dayjs';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDashboard } from '@/services/school/api';
import { useAuthStore } from '@/stores/auth.store';
import { LessonRow } from '../components/LessonRow';
import { PageHeader } from '../components/PageHeader';
import { useRole } from '../components/Pickers';

const Kpi = ({ icon, label, value, tone, to }: { icon: ReactNode; label: string; value: ReactNode; tone: string; to?: string }) => {
  const body = (
    <>
      <span className="bm-kpi-icon">{icon}</span>
      <div><div className="bm-kpi-value">{value}</div><div className="bm-kpi-label">{label}</div></div>
    </>
  );
  return to ? <Link to={to} className="bm-kpi is-link" style={{ ['--tone' as string]: tone }}>{body}</Link>
    : <div className="bm-kpi" style={{ ['--tone' as string]: tone }}>{body}</div>;
};

export const money = (n: number) => `${n.toLocaleString(undefined, { maximumFractionDigits: 2 })} ₼`;

export const DashboardPage = () => {
  const { t } = useTranslation(); const nav = useNavigate();
  const name = useAuthStore((s) => s.profile?.displayName);
  const { isAdmin } = useRole();
  const dash = useDashboard();
  const d = dash.data;

  const actions = [
    { icon: <VideoCameraOutlined />, label: t('lessons.new'), to: '/app/lessons?new=1' },
    { icon: <CalendarOutlined />, label: t('att.take'), to: '/app/attendance' },
    { icon: <FileTextOutlined />, label: t('report.new'), to: '/app/reports' },
    { icon: <TrophyOutlined />, label: t('tour.new'), to: '/app/tournaments?new=1' },
    ...(isAdmin ? [
      { icon: <BookOutlined />, label: t('courses.new'), to: '/app/courses?new=1' },
      { icon: <WalletOutlined />, label: t('pay.generate'), to: '/app/payments' },
      { icon: <NotificationOutlined />, label: t('notif.broadcast'), to: '/app/notifications?new=1' },
    ] : []),
  ];

  return (
    <div className="bm-page">
      <PageHeader icon={<DashboardOutlined />} title={t('dash.hello', { name })} subtitle={t(isAdmin ? 'overview.subtitleAdmin' : 'overview.subtitleTeacher')} />
      {dash.isLoading || !d ? <Skeleton active paragraph={{ rows: 8 }} /> : (
        <>
          {!!d.pendingAccess && (
            <Alert type="warning" showIcon icon={<SafetyCertificateOutlined />} style={{ marginBottom: 16 }}
              message={t('access.pendingBanner', { count: d.pendingAccess })}
              action={<Button size="small" type="primary" onClick={() => nav('/app/access')}>{t('access.review')}</Button>} />
          )}
          <div className="bm-kpis">
            <Kpi tone="#5b4bdb" icon={<UserOutlined />} label={t('school.students')} value={d.counts.students} to="/app/students" />
            <Kpi tone="#0891b2" icon={<TeamOutlined />} label={t('school.groups')} value={d.counts.groups} to="/app/groups" />
            {isAdmin ? <Kpi tone="#db2777" icon={<IdcardOutlined />} label={t('school.teachers')} value={d.counts.teachers} to="/app/teachers" />
              : <Kpi tone="#db2777" icon={<CalendarOutlined />} label={t('overview.next7')} value={d.upcomingLessons} to="/app/lessons" />}
            <Kpi tone="#16a34a" icon={<PercentageOutlined />} label={t('overview.attendance30')} value={d.attendanceRate30 === null ? '—' : `${d.attendanceRate30}%`} to="/app/attendance" />
          </div>

          <div className="bm-quick">
            {actions.map((a) => <Button key={a.to} icon={a.icon} onClick={() => nav(a.to)}>{a.label}</Button>)}
          </div>

          <div className="bm-dash-grid">
            <div className="bm-dash-col">
              <section className="bm-card">
                <div className="bm-card-row">
                  <h3 className="bm-card-title"><span className="bm-card-icon"><VideoCameraOutlined /></span>{t('overview.today')}<Tag>{dayjs().format('DD.MM')}</Tag></h3>
                  <Button type="link" onClick={() => nav('/app/lessons')}>{t('overview.allLessons')}</Button>
                </div>
                {!d.todayLessons.length ? (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('overview.noLessonsToday')}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => nav('/app/lessons?new=1')}>{t('lessons.new')}</Button>
                  </Empty>
                ) : <div className="bm-lesson-list">{d.todayLessons.map((l) => <LessonRow key={l.id} lesson={l} compact />)}</div>}
              </section>

              <section className="bm-card">
                <h3 className="bm-card-title"><span className="bm-card-icon"><AppstoreOutlined /></span>{t('overview.activity')}</h3>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={d.sessions30.map((x) => ({ ...x, label: dayjs(x.key).format('DD.MM') }))} margin={{ top: 8, right: 4, bottom: 0, left: -22 }}>
                    <CartesianGrid vertical={false} stroke="#eef0f6" />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={14} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                    <Tooltip formatter={(v: number) => [v, t('dash.sessions')]} cursor={{ fill: '#f5f3ff' }}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e9ecf5', boxShadow: '0 8px 24px -12px #0f172a40' }} />
                    <Bar dataKey="sessions" fill="#8b7cf6" radius={[5, 5, 0, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </section>
            </div>

            <div className="bm-dash-col">
              {d.payments && (
                <section className="bm-card">
                  <div className="bm-card-row">
                    <h3 className="bm-card-title"><span className="bm-card-icon"><WalletOutlined /></span>{t('pay.thisMonth')}</h3>
                    <Button type="link" onClick={() => nav('/app/payments')}>{t('overview.open')}</Button>
                  </div>
                  {!d.payments.count ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('pay.noneMonth')} /> : (
                    <div className="bm-pay-summary">
                      <Progress type="circle" size={92} strokeColor="#16a34a" percent={d.payments.expected ? Math.round((d.payments.paid / d.payments.expected) * 100) : 0} />
                      <dl>
                        <div><dt>{t('pay.collected')}</dt><dd className="ok">{money(d.payments.paid)}</dd></div>
                        <div><dt>{t('pay.due')}</dt><dd className="due">{money(d.payments.due)}</dd></div>
                        <div><dt>{t('pay.paidOf')}</dt><dd>{d.payments.paidCount}/{d.payments.count}</dd></div>
                      </dl>
                    </div>
                  )}
                </section>
              )}

              <section className="bm-card">
                <div className="bm-card-row">
                  <h3 className="bm-card-title"><span className="bm-card-icon"><TrophyOutlined /></span>{t('tour.active')}</h3>
                  <Button type="link" onClick={() => nav('/app/tournaments')}>{t('overview.open')}</Button>
                </div>
                {!d.activeTournaments.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('tour.noneActive')} /> : (
                  <ul className="bm-simple-list">
                    {d.activeTournaments.map((x) => (
                      <li key={x.id}><Link to={`/app/tournaments?open=${x.id}`}>🏆 {x.title}</Link>
                        <span className="bm-muted">{t('tour.until', { date: dayjs(x.endDate).format('DD.MM') })} · {x.participants} {t('tour.players')}</span></li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="bm-card">
                <div className="bm-card-row">
                  <h3 className="bm-card-title"><span className="bm-card-icon"><FileTextOutlined /></span>{t('report.recent')}</h3>
                  <Button type="link" onClick={() => nav('/app/reports')}>{t('overview.open')}</Button>
                </div>
                {!d.recentReports.length ? <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('report.none')} /> : (
                  <div className="bm-report-list">
                    {d.recentReports.slice(0, 4).map((r) => (
                      <div key={r.id} className="bm-report">
                        <div className="bm-report-head"><b>{r.groupName}</b><span>{dayjs(r.date).format('DD.MM.YYYY')}</span></div>
                        <Rate disabled value={r.rating} style={{ fontSize: 12 }} />
                        <p className="bm-clamp-2">{r.note}</p>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
