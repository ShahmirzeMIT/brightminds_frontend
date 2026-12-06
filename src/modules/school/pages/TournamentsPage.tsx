import { CalendarOutlined, DeleteOutlined, PlusOutlined, TeamOutlined, ThunderboltOutlined, TrophyOutlined, UserOutlined } from '@ant-design/icons';
import { App, Button, DatePicker, Drawer, Empty, Form, Input, InputNumber, Modal, Popconfirm, Segmented, Select, Skeleton, Table, Tag } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { trainingConfigSchema, type Tournament, type TournamentStanding, type TournamentStatus } from '@brightminds/shared';
import { keys, schoolApi, useGroups, useSchoolMutation, useTournament, useTournaments } from '@/services/school/api';
import { useAuthStore } from '@/stores/auth.store';
import { useTrainingStore } from '@/stores/training.store';
import { configSummary } from '../components/GroupPanels';
import { PageHeader } from '../components/PageHeader';
import { useKids, useRole } from '../components/Pickers';

const STATUS_COLOR: Record<TournamentStatus, string> = { active: 'green', upcoming: 'blue', finished: 'default' };
const MEDAL = ['🥇', '🥈', '🥉'];

const Standings = ({ id, onClose }: { id: string | null; onClose: () => void }) => {
  const { t } = useTranslation(); const nav = useNavigate();
  const { isFamily } = useRole();
  const { kids } = useKids();
  const tour = useTournament(id);
  const d = tour.data;
  return (
    <Drawer open={!!id} onClose={onClose} width={Math.min(640, window.innerWidth)} title={d ? <span>🏆 {d.title}</span> : t('tour.standings')}>
      {tour.isLoading || !d ? <Skeleton active /> : (
        <>
          <div className="bm-tour-meta">
            <Tag color={STATUS_COLOR[d.status]}>{t(`tour.status.${d.status}`)}</Tag>
            <span><CalendarOutlined /> {dayjs(d.startDate).format('DD.MM')} – {dayjs(d.endDate).format('DD.MM.YYYY')}</span>
            <span><TeamOutlined /> {d.groupNames.join(', ')}</span>
          </div>
          {d.description && <p className="bm-muted">{d.description}</p>}
          <p className="bm-muted">{configSummary(t, d.config)} · {t('tour.attemptsLimit', { n: d.attemptsLimit })}</p>
          {isFamily && d.status === 'active' && kids.length > 0 && (
            <div className="bm-tour-play">
              {kids.map((k) => {
                const used = d.myAttempts[k.id] ?? 0; const left = Math.max(0, d.attemptsLimit - used);
                return (
                  <div key={k.id} className="bm-tour-kid">
                    <span><b>{k.firstName}</b> · {t('tour.attemptsLeft', { n: left })}</span>
                    <Button type="primary" icon={<ThunderboltOutlined />} disabled={!left} onClick={() => nav(`/app/training?tournament=${d.id}&student=${k.id}`)}>{t('tour.play')}</Button>
                  </div>
                );
              })}
            </div>
          )}
          <h3 className="bm-section-title" style={{ marginTop: 16 }}>{t('tour.standings')}</h3>
          <Table<TournamentStanding> size="middle" rowKey="studentId" dataSource={d.standings} pagination={false}
            rowClassName={(r) => (r.isMine ? 'bm-row-mine' : '')} locale={{ emptyText: <Empty description={t('tour.noResults')} /> }}
            columns={[
              { title: '#', dataIndex: 'rank', width: 56, render: (r: number) => <span className="bm-place">{MEDAL[r - 1] ?? r}</span> },
              { title: t('report.student'), dataIndex: 'name', render: (n: string, r) => <span>{n || <span className="bm-muted">{t('tour.participant')}</span>}{r.isMine && <Tag color="purple" style={{ marginLeft: 6 }}>{t('tour.mine')}</Tag>}</span> },
              { title: t('results.score'), dataIndex: 'bestCorrect', render: (c: number) => <b>{c}/{d.config.examples}</b> },
              { title: t('training.accuracy'), dataIndex: 'bestAccuracy', render: (a: number) => `${a}%` },
              { title: t('tour.attempts'), dataIndex: 'attempts', responsive: ['sm'] },
            ]} />
        </>
      )}
    </Drawer>
  );
};

type CreateValues = { title: string; description?: string; range: [Dayjs, Dayjs]; groupIds: string[]; attemptsLimit: number;
  operation: 'addsub' | 'multiply' | 'divide'; digits: number; count: number; examples: number; interval: number };

const CreateTournament = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const [form] = Form.useForm<CreateValues>();
  const groups = useGroups();
  const stored = useTrainingStore((s) => s.config);
  const op = Form.useWatch('operation', form);
  const create = useSchoolMutation(schoolApi.createTournament, [keys.tournaments, ['dashboard']]);
  const submit = async (v: CreateValues) => {
    const config = trainingConfigSchema.parse({ ...stored, operation: v.operation, digits: v.digits, count: v.count, examples: v.examples, intervalMs: Math.round(v.interval * 1000), hideResult: false });
    try {
      await create.mutateAsync({ title: v.title, description: v.description, startDate: v.range[0].format('YYYY-MM-DD'), endDate: v.range[1].format('YYYY-MM-DD'),
        groupIds: v.groupIds, attemptsLimit: v.attemptsLimit, config });
      message.success(t('tour.created')); form.resetFields(); onClose();
    } catch (e) { message.error((e as Error).message); }
  };
  return (
    <Modal title={t('tour.new')} open={open} okText={t('school.save')} onCancel={onClose} onOk={() => form.submit()} confirmLoading={create.isPending} width={620} destroyOnHidden>
      <Form form={form} layout="vertical" onFinish={submit} requiredMark={false}
        initialValues={{ range: [dayjs(), dayjs().add(7, 'day')], attemptsLimit: 3, operation: 'addsub', digits: 1, count: 6, examples: 10, interval: 1 }}>
        <Form.Item name="title" label={t('tour.name')} rules={[{ required: true, min: 2, max: 120 }]}><Input placeholder={t('tour.namePlaceholder')} /></Form.Item>
        <Form.Item name="description" label={t('courses.description')}><Input.TextArea rows={2} maxLength={1000} placeholder={t('tour.descPlaceholder')} /></Form.Item>
        <div className="bm-form-grid">
          <Form.Item name="range" label={t('tour.dates')} rules={[{ required: true }]}><DatePicker.RangePicker className="w-full" format="DD.MM.YYYY" allowClear={false} /></Form.Item>
          <Form.Item name="attemptsLimit" label={t('tour.attemptsPerStudent')}><InputNumber min={1} max={10} className="w-full" /></Form.Item>
        </div>
        <Form.Item name="groupIds" label={t('tour.groups')} rules={[{ required: true, message: t('tour.groupsRequired') }]}>
          <Select mode="multiple" loading={groups.isLoading} optionFilterProp="label" maxCount={30} options={groups.data?.map((g) => ({ value: g.id, label: `${g.name} · ${g.teacherName}` }))} />
        </Form.Item>
        <h4 className="bm-box-title">{t('tour.settings')}</h4>
        <Form.Item name="operation">
          <Segmented block options={[{ value: 'addsub', label: `± ${t('training.addsub')}` }, { value: 'multiply', label: `× ${t('training.multiply')}` }, { value: 'divide', label: `÷ ${t('training.divide')}` }]} />
        </Form.Item>
        <div className="bm-form-grid">
          <Form.Item name="digits" label={t('trainer.digits')}><Segmented block options={[1, 2, 3]} /></Form.Item>
          {op === 'addsub' && <Form.Item name="count" label={t('trainer.numbersInExample')}><InputNumber min={2} max={20} className="w-full" /></Form.Item>}
          <Form.Item name="examples" label={t('trainer.examplesCount')}><InputNumber min={1} max={50} className="w-full" /></Form.Item>
          <Form.Item name="interval" label={`${t('trainer.pauseTitle')} (${t('trainer.s')})`}><InputNumber min={0.15} max={5} step={0.05} className="w-full" /></Form.Item>
        </div>
      </Form>
    </Modal>
  );
};

export const TournamentsPage = () => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const { isStaff, isAdmin } = useRole();
  const me = useAuthStore((s) => s.profile?.id);
  const [params, setParams] = useSearchParams();
  const list = useTournaments();
  const [filter, setFilter] = useState<TournamentStatus | 'all'>('all');
  const remove = useSchoolMutation(schoolApi.deleteTournament, [keys.tournaments, ['dashboard']]);
  const openId = params.get('open');
  const setParam = (k: string, v: string | null) => { if (v) params.set(k, v); else params.delete(k); setParams(params, { replace: true }); };
  const rows = (list.data ?? []).filter((x) => filter === 'all' || x.status === filter);
  const card = (x: Tournament) => (
    <article key={x.id} className={`bm-card bm-tour is-${x.status}`} onClick={() => setParam('open', x.id)} role="button" tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && setParam('open', x.id)}>
      <div className="bm-tour-top"><span className="bm-tour-cup">🏆</span><Tag color={STATUS_COLOR[x.status]}>{t(`tour.status.${x.status}`)}</Tag></div>
      <h3>{x.title}</h3>
      <div className="bm-muted"><CalendarOutlined /> {dayjs(x.startDate).format('DD.MM')} – {dayjs(x.endDate).format('DD.MM.YYYY')}</div>
      <div className="bm-muted bm-ellipsis"><TeamOutlined /> {x.groupNames.join(', ')}</div>
      <div className="bm-tour-foot">
        <span><UserOutlined /> {x.participants} {t('tour.players')}</span>
        {isStaff && (isAdmin || x.createdBy === me) && (
          <span onClick={(e) => e.stopPropagation()}>
            <Popconfirm title={t('tour.deleteConfirm')} okButtonProps={{ danger: true }}
              onConfirm={async () => { try { await remove.mutateAsync(x.id); message.success(t('school.deleted')); } catch (e) { message.error((e as Error).message); } }}>
              <Button type="text" size="small" danger icon={<DeleteOutlined />} aria-label={t('school.delete')} />
            </Popconfirm>
          </span>
        )}
      </div>
    </article>
  );
  return (
    <div className="bm-page">
      <PageHeader icon={<TrophyOutlined />} title={t('tour.title')} subtitle={t(isStaff ? 'tour.subtitleStaff' : 'tour.subtitleFamily')}
        extra={isStaff && <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setParam('new', '1')}>{t('tour.new')}</Button>} />
      <Segmented className="bm-filter" value={filter} onChange={(v) => setFilter(v as typeof filter)}
        options={(['all', 'active', 'upcoming', 'finished'] as const).map((s) => ({ value: s, label: s === 'all' ? t('tour.all') : t(`tour.status.${s}`) }))} />
      {list.isLoading ? <Skeleton active /> : !rows.length ? (
        <div className="bm-card bm-empty"><TrophyOutlined style={{ fontSize: 40 }} /><h3>{t('tour.none')}</h3><p className="bm-muted">{t(isStaff ? 'tour.noneStaff' : 'tour.noneFamily')}</p></div>
      ) : <div className="bm-tour-grid">{rows.map(card)}</div>}
      <Standings id={openId} onClose={() => setParam('open', null)} />
      {isStaff && <CreateTournament open={!!params.get('new')} onClose={() => setParam('new', null)} />}
    </div>
  );
};
