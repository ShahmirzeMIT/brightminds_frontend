import { CheckCircleFilled, EnvironmentOutlined, MailOutlined, PhoneOutlined, WhatsAppOutlined } from '@ant-design/icons';
import { Alert, Button, Form, Input, InputNumber, Select } from 'antd';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { enquirySchema, ENQUIRY_PROGRAMS, TEACHER_PROGRAMS, type EnquiryProgram } from '@brightminds/shared';
import { api } from '@/services/api/client';
import { AppError } from '@/services/api/error-handler';
import { useLanguageStore } from '@/stores/language.store';
import { PageIntro } from '../SiteLayout';
import { hasContactDetails, SITE } from '../site.config';

const ContactDetails = () => {
  const { t } = useTranslation();
  return (
    <div className="site-card">
      <h3 style={{ marginTop: 0 }}>{t('site.contact.detailsTitle')}</h3>
      <p>{t('site.contact.detailsLead')}</p>
      <div className="site-contact-list">
        {SITE.phone && <a href={`tel:${SITE.phone.replace(/\s/g, '')}`}><span className="site-icon"><PhoneOutlined /></span><span><small>{t('site.contact.phone')}</small>{SITE.phone}</span></a>}
        {SITE.whatsapp && <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer"><span className="site-icon" style={{ ['--tone' as string]: '#16a34a' }}><WhatsAppOutlined /></span><span><small>WhatsApp</small>{t('site.contact.whatsappWrite')}</span></a>}
        {SITE.email && <a href={`mailto:${SITE.email}`}><span className="site-icon" style={{ ['--tone' as string]: '#0891b2' }}><MailOutlined /></span><span><small>{t('site.contact.email')}</small>{SITE.email}</span></a>}
        {SITE.address && <div><span className="site-icon" style={{ ['--tone' as string]: '#db2777' }}><EnvironmentOutlined /></span><span><small>{t('site.contact.address')}</small>{SITE.address}</span></div>}
      </div>
    </div>
  );
};

export const ContactPage = () => {
  const { t } = useTranslation();
  const locale = useLanguageStore((s) => s.locale);
  const [form] = Form.useForm();
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  // a programme page links here as /contact?program=logic
  const [params] = useSearchParams();
  const fromUrl = params.get('program') as EnquiryProgram | null;
  const initialProgram: EnquiryProgram = fromUrl && ENQUIRY_PROGRAMS.includes(fromUrl) ? fromUrl : 'unsure';
  const program = (Form.useWatch('program', form) ?? initialProgram) as EnquiryProgram;
  const adult = TEACHER_PROGRAMS.includes(program); // teacher training: no child, no age
  const option = (p: EnquiryProgram) => ({ value: p, label: t(`site.contact.programs.${p}`) });
  const programOptions = [
    { label: t('site.contact.groupKids'), options: ENQUIRY_PROGRAMS.filter((p) => p !== 'unsure' && !TEACHER_PROGRAMS.includes(p)).map(option) },
    { label: t('site.contact.groupTeachers'), options: TEACHER_PROGRAMS.map(option) },
    option('unsure'),
  ];

  const submit = async (values: Record<string, unknown>) => {
    setError(null);
    const parsed = enquirySchema.safeParse({ ...values, locale });
    if (!parsed.success) {
      return form.setFields(parsed.error.issues.map((i) => ({ name: i.path as string[], errors: [t(i.path[0] === 'phone' ? 'site.contact.phoneInvalid' : 'site.contact.required')] })));
    }
    setState('sending');
    try { await api.post('/enquiries', parsed.data); setState('done'); form.resetFields(); }
    catch (e) { setState('idle'); setError(t(e instanceof AppError && e.code === 'RATE_LIMITED' ? 'site.contact.rateLimited' : 'site.contact.error')); }
  };

  return (
    <>
      <PageIntro eyebrow={t('site.nav.contact')} title={t('site.contact.title')} lead={t('site.contact.lead')} />
      <section className="site-wrap" style={{ paddingBottom: 80 }}>
        <div className={`site-contact ${hasContactDetails() ? '' : 'site-contact--solo'}`}>
          {hasContactDetails() && <ContactDetails />}
          <div className="site-card site-form">
            {state === 'done' ? (
              <div className="site-success" role="status">
                <CheckCircleFilled />
                <h3>{t('site.contact.successTitle')}</h3>
                <p>{t('site.contact.successText')}</p>
                <Button style={{ marginTop: 20 }} onClick={() => setState('idle')}>{t('site.contact.again')}</Button>
              </div>
            ) : (
              <>
                <h3 style={{ marginTop: 0 }}>{t(adult ? 'site.contact.formTitleTeacher' : 'site.contact.formTitle')}</h3>
                <p style={{ marginBottom: 20 }}>{t(adult ? 'site.contact.formLeadTeacher' : 'site.contact.formLead')}</p>
                {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 16 }} />}
                <Form form={form} layout="vertical" size="large" onFinish={submit} initialValues={{ program: initialProgram }} requiredMark={false}>
                  <div className="site-grid site-grid--2" style={{ gap: '0 16px' }}>
                    <Form.Item name="program" label={t('site.contact.program')} className="site-grid-full">
                      <Select options={programOptions} />
                    </Form.Item>
                    <Form.Item name="parentName" label={t(adult ? 'site.contact.yourName' : 'site.contact.parentName')} rules={[{ required: true, message: t('site.contact.required') }]}><Input autoComplete="name" /></Form.Item>
                    <Form.Item name="phone" label={t('site.contact.phone')} rules={[{ required: true, message: t('site.contact.required') }]}><Input type="tel" autoComplete="tel" placeholder="+994" /></Form.Item>
                    {!adult && <Form.Item name="childAge" label={t('site.contact.childAge')} rules={[{ required: true, message: t('site.contact.required') }]}><InputNumber min={4} max={16} className="w-full" /></Form.Item>}
                  </div>
                  <Form.Item name="message" label={t('site.contact.message')}><Input.TextArea rows={3} maxLength={1000} placeholder={t('site.contact.messagePh')} /></Form.Item>
                  {/* honeypot: hidden from people, bots tend to fill it in */}
                  <Form.Item name="website" className="site-honeypot" aria-hidden="true"><Input tabIndex={-1} autoComplete="off" /></Form.Item>
                  <Button type="primary" htmlType="submit" block loading={state === 'sending'} className="site-btn-grad" style={{ height: 52 }}>{t('site.contact.submit')}</Button>
                  <p style={{ fontSize: 13, marginTop: 12, textAlign: 'center' }}>{t('site.contact.consent')}</p>
                </Form>
              </>
            )}
          </div>
        </div>
      </section>
    </>
  );
};
