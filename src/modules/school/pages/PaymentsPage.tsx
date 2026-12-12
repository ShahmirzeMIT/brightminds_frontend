import { CheckOutlined, DeleteOutlined, DownOutlined, EditOutlined, FileProtectOutlined, PlusOutlined, SearchOutlined, ThunderboltOutlined, UndoOutlined, WalletOutlined } from '@ant-design/icons';
import { App, Button, DatePicker, Dropdown, Empty, Form, Input, InputNumber, Modal, Popconfirm, Progress, Segmented, Select, Skeleton, Table, Tag } from 'antd';
import dayjs from 'dayjs';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { PAYMENT_METHODS, type Payment, type PaymentMethod } from '@brightminds/shared';
import { useStudents } from '@/modules/students/hooks/useStudents';
import { schoolApi, usePayments, useSchoolMutation } from '@/services/school/api';
import { PageHeader } from '../components/PageHeader';
import { useKids, useRole } from '../components/Pickers';
import { money } from './DashboardPage';

const monthLabel = (m: string) => dayjs(`${m}-01`).format('MMMM YYYY');

const AdminPayments = () => {
  const { t } = useTranslation(); const { message } = App.useApp();
  const nav = useNavigate();
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const [filter, setFilter] = useState<'all' | 'unpaid' | 'paid'>('all');
  const [q, setQ] = useState('');
  const [genOpen, setGenOpen] = useState(false);
  const [editing, setEditing] = useState<Payment | 'new' | null>(null);
  const [genForm] = Form.useForm(); const [form] = Form.useForm();
  const data = usePayments(month);
  const students = useStudents(1, 100);
  const inv = [['payments'], ['dashboard']] as const;
  const generate = useSchoolMutation(schoolApi.generatePayments, inv);
  const update = useSchoolMutation((a: { id: string; patch: Parameters<typeof schoolApi.updatePayment>[1] }) => schoolApi.updatePayment(a.id, a.patch), inv);
  const create = useSchoolMutation(schoolApi.createPayment, inv);
  const remove = useSchoolMutation(schoolApi.deletePayment, inv);
  const tot = data.data?.totals;
  const rows = useMemo(() => (data.data?.items ?? []).filter((p) => (filter === 'all' || p.status === filter) && (!q || p.studentName.toLowerCase().includes(q.toLowerCase()))), [data.data, filter, q]);
  const run = async (fn: () => Promise<unknown>, ok = t('school.saved')) => { try { await fn(); message.success(ok); return true; } catch (e) { message.error((e as Error).message); return false; } };

  const markPaid = (p: Payment, method: PaymentMethod) => run(() => update.mutateAsync({ id: p.id, patch: { status: 'paid', method } }), t('pay.markedPaid'));
  const openEdit = (p: Payment | 'new') => {
    setEditing(p); form.resetFields();
    form.setFieldsValue(p === 'new' ? { month: dayjs(`${month}-01`), status: 'unpaid' } : { ...p, month: dayjs(`${p.month}-01`) });
  };
  const saveForm = async (v: any) => {
    const done = editing === 'new'
      ? await run(() => create.mutateAsync({ studentId: v.studentId, month: v.month.format('YYYY-MM'), amount: v.amount, status: v.status, method: v.status === 'paid' ? v.method : undefined, note: v.note }))
      : await run(() => update.mutateAsync({ id: (editing as Payment).id, patch: { amount: v.amount, status: v.status, method: v.status === 'paid' ? v.method : undefined, note: v.note } }));
    if (done) setEditing(null);
  };
  const status = Form.useWatch('status', form);

  return (
    <>
      <div className="bm-toolbar">
        <div className="bm-week-nav">
          <DatePicker picker="month" value={dayjs(`${month}-01`)} onChange={(d) => d && setMonth(d.format('YYYY-MM'))} allowClear={false} format="MMMM YYYY" />
          <Button type="primary" icon={<ThunderboltOutlined />} onClick={() => { genForm.resetFields(); setGenOpen(true); }}>{t('pay.generate')}</Button>
          <Button icon={<PlusOutlined />} onClick={() => openEdit('new')}>{t('pay.add')}</Button>
        </div>
        <Input allowClear prefix={<SearchOutlined />} placeholder={t('pay.search')} value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 260 }} />
      </div>

      {tot && tot.count > 0 && (
        <div className="bm-pay-cards">
          <div className="bm-card bm-pay-total"><span>{t('pay.expected')}</span><b>{money(tot.expected)}</b><small>{tot.count} {t('pay.bills')}</small></div>
          <div className="bm-card bm-pay-total ok"><span>{t('pay.collected')}</span><b>{money(tot.paid)}</b><small>{tot.paidCount} {t('pay.bills')}</small></div>
          <div className="bm-card bm-pay-total due"><span>{t('pay.due')}</span><b>{money(tot.due)}</b><small>{tot.count - tot.paidCount} {t('pay.bills')}</small></div>
          <div className="bm-card bm-pay-total"><Progress type="circle" size={64} strokeColor="#16a34a" percent={tot.expected ? Math.round((tot.paid / tot.expected) * 100) : 0} /></div>
        </div>
      )}

      <section className="bm-card">
        <Segmented className="bm-filter" value={filter} onChange={(v) => setFilter(v as typeof filter)}
          options={[{ value: 'all', label: t('tour.all') }, { value: 'unpaid', label: t('pay.unpaid') }, { value: 'paid', label: t('pay.paid') }]} />
        <Table<Payment> rowKey="id" loading={data.isLoading} dataSource={rows} scroll={{ x: 720 }} pagination={{ pageSize: 25, hideOnSinglePage: true }}
          locale={{ emptyText: <Empty description={<>{t('pay.noneMonth')}<br /><span className="bm-muted">{t('pay.noneMonthHint')}</span></>} /> }}
          columns={[
            { title: t('report.student'), dataIndex: 'studentName', sorter: (a, b) => a.studentName.localeCompare(b.studentName) },
            { title: t('pay.amount'), dataIndex: 'amount', render: (a: number) => <b>{money(a)}</b>, sorter: (a, b) => a.amount - b.amount },
            { title: t('pay.status'), dataIndex: 'status', render: (s: Payment['status'], p) => s === 'paid'
              ? <Tag color="green">✓ {t('pay.paid')}{p.method ? ` · ${t(`pay.methods.${p.method}`)}` : ''}</Tag> : <Tag color="red">{t('pay.unpaid')}</Tag> },
            { title: t('pay.paidAt'), dataIndex: 'paidAt', responsive: ['md'], render: (d: string | null) => (d ? dayjs(d).format('DD.MM.YYYY') : '—') },
            { title: t('pay.note'), dataIndex: 'note', responsive: ['lg'], ellipsis: true },
            { title: '', key: 'act', width: 230, align: 'right', render: (_: unknown, p) => (
              <span className="bm-row-actions">
                {p.status === 'unpaid' ? (
                  <Dropdown.Button size="small" type="primary" icon={<DownOutlined />} onClick={() => markPaid(p, 'cash')}
                    menu={{ items: PAYMENT_METHODS.map((m) => ({ key: m, label: t(`pay.methods.${m}`) })), onClick: ({ key }) => markPaid(p, key as PaymentMethod) }}>
                    <CheckOutlined /> {t('pay.markPaid')}
                  </Dropdown.Button>
                ) : <Button size="small" icon={<UndoOutlined />} onClick={() => run(() => update.mutateAsync({ id: p.id, patch: { status: 'unpaid' } }))}>{t('pay.markUnpaid')}</Button>}
                <Button size="small" type="text" icon={<FileProtectOutlined />} onClick={() => nav(`/app/contracts?new=${p.studentId}`)} aria-label={t('pay.sendContract')} title={t('pay.sendContract')} />
                <Button size="small" type="text" icon={<EditOutlined />} onClick={() => openEdit(p)} aria-label={t('school.edit')} />
                <Popconfirm title={t('pay.deleteConfirm')} okButtonProps={{ danger: true }} onConfirm={() => run(() => remove.mutateAsync(p.id), t('school.deleted'))}>
                  <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={t('school.delete')} />
                </Popconfirm>
              </span>
            ) },
          ]} />
      </section>

      <Modal title={t('pay.generateTitle', { month: monthLabel(month) })} open={genOpen} okText={t('pay.generate')} onCancel={() => setGenOpen(false)} confirmLoading={generate.isPending}
        onOk={() => genForm.validateFields().then(async (v) => {
          try { const r = await generate.mutateAsync({ month, defaultAmount: v.defaultAmount ?? undefined }); message.success(t('pay.generated', { created: r.created, skipped: r.skipped })); setGenOpen(false); }
          catch (e) { message.error((e as Error).message); }
        })}>
        <p>{t('pay.generateText')}</p>
        <Form form={genForm} layout="vertical">
          <Form.Item name="defaultAmount" label={`${t('pay.defaultAmount')} (₼)`} extra={t('pay.defaultAmountHint')}><InputNumber min={0} max={100000} className="w-full" /></Form.Item>
        </Form>
      </Modal>

      <Modal title={editing === 'new' ? t('pay.add') : t('pay.edit')} open={!!editing} okText={t('school.save')} onCancel={() => setEditing(null)} onOk={() => form.submit()}
        confirmLoading={create.isPending || update.isPending} destroyOnHidden>
        <Form form={form} layout="vertical" onFinish={saveForm} requiredMark={false}>
          {editing === 'new' ? (
            <div className="bm-form-grid">
              <Form.Item name="studentId" label={t('report.student')} rules={[{ required: true }]}>
                <Select showSearch optionFilterProp="label" loading={students.isLoading} options={students.data?.items.map((s) => ({ value: s.id, label: `${s.firstName} ${s.lastName}` }))} />
              </Form.Item>
              <Form.Item name="month" label={t('pay.month')} rules={[{ required: true }]}><DatePicker picker="month" className="w-full" format="MM.YYYY" allowClear={false} /></Form.Item>
            </div>
          ) : editing && <p><b>{editing.studentName}</b> · {monthLabel(editing.month)}</p>}
          <div className="bm-form-grid">
            <Form.Item name="amount" label={`${t('pay.amount')} (₼)`} rules={[{ required: true }]}><InputNumber min={0} max={100000} className="w-full" /></Form.Item>
            <Form.Item name="status" label={t('pay.status')}><Segmented block options={[{ value: 'unpaid', label: t('pay.unpaid') }, { value: 'paid', label: t('pay.paid') }]} /></Form.Item>
          </div>
          {status === 'paid' && <Form.Item name="method" label={t('pay.method')} initialValue="cash"><Segmented block options={PAYMENT_METHODS.map((m) => ({ value: m, label: t(`pay.methods.${m}`) }))} /></Form.Item>}
          <Form.Item name="note" label={t('pay.note')}><Input maxLength={300} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};

const ParentPayments = () => {
  const { t } = useTranslation();
  const { kids } = useKids();
  const data = usePayments(undefined, undefined);
  if (data.isLoading) return <Skeleton active />;
  const rows = data.data?.items ?? [];
  if (!rows.length) return <div className="bm-card bm-empty"><WalletOutlined style={{ fontSize: 40 }} /><h3>{t('pay.noneParent')}</h3><p className="bm-muted">{t('pay.noneParentHint')}</p></div>;
  const due = rows.filter((p) => p.status === 'unpaid');
  const dueSum = due.reduce((n, p) => n + p.amount, 0);
  return (
    <>
      <div className={`bm-card bm-pay-banner ${due.length ? 'due' : 'ok'}`}>
        <WalletOutlined />
        <div><b>{due.length ? t('pay.parentDue', { amount: money(dueSum) }) : t('pay.parentAllPaid')}</b>
          {due.length > 0 && <p className="bm-muted">{t('pay.parentDueHint')}</p>}</div>
      </div>
      {kids.map((k) => {
        const mine = rows.filter((p) => p.studentId === k.id);
        if (!mine.length) return null;
        return (
          <section key={k.id} className="bm-card" style={{ marginBottom: 16 }}>
            <h3 className="bm-card-title"><span className="bm-kid-avatar lg">{k.firstName[0]}</span>{k.firstName} {k.lastName}</h3>
            <ul className="bm-pay-list">
              {mine.map((p) => (
                <li key={p.id} className={p.status}>
                  <span className="bm-pay-month">{monthLabel(p.month)}</span>
                  <b>{money(p.amount)}</b>
                  {p.status === 'paid' ? <Tag color="green">✓ {t('pay.paid')}{p.paidAt ? ` · ${dayjs(p.paidAt).format('DD.MM')}` : ''}</Tag> : <Tag color="red">{t('pay.unpaid')}</Tag>}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
};

export const PaymentsPage = () => {
  const { t } = useTranslation();
  const { isAdmin } = useRole();
  return (
    <div className="bm-page">
      <PageHeader icon={<WalletOutlined />} title={t('pay.title')} subtitle={t(isAdmin ? 'pay.subtitleAdmin' : 'pay.subtitleParent')} />
      {isAdmin ? <AdminPayments /> : <ParentPayments />}
    </div>
  );
};
