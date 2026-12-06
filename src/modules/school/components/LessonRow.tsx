import { CalendarOutlined, DeleteOutlined, EditOutlined, EnvironmentOutlined, MoreOutlined, StopOutlined, UndoOutlined, VideoCameraOutlined } from '@ant-design/icons';
import { Button, Dropdown, Tag } from 'antd';
import dayjs from 'dayjs';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { Lesson } from '@brightminds/shared';

/** Minutes from now until the lesson starts (negative once started), in the browser's clock. */
export const lessonTiming = (l: Lesson) => {
  const start = dayjs(`${l.date}T${l.startTime}`);
  const end = start.add(l.durationMin, 'minute');
  const now = dayjs();
  return { start, end, live: now.isAfter(start.subtract(10, 'minute')) && now.isBefore(end), over: now.isAfter(end) };
};

export interface LessonActions { onEdit?: (l: Lesson) => void; onToggleCancel?: (l: Lesson) => void; onDelete?: (l: Lesson) => void }

export const LessonRow = ({ lesson: l, compact, actions }: { lesson: Lesson; compact?: boolean; actions?: LessonActions }) => {
  const { t } = useTranslation(); const nav = useNavigate();
  const { end, live, over } = lessonTiming(l);
  const cancelled = l.status === 'cancelled';
  const menu = actions && [
    actions.onEdit && { key: 'edit', icon: <EditOutlined />, label: t('school.edit'), onClick: () => actions.onEdit!(l) },
    { key: 'att', icon: <CalendarOutlined />, label: t('att.take'), onClick: () => nav(`/app/attendance?group=${l.groupId}&date=${l.date}`) },
    actions.onToggleCancel && { key: 'cancel', icon: cancelled ? <UndoOutlined /> : <StopOutlined />, label: cancelled ? t('lessons.restore') : t('lessons.cancel'), onClick: () => actions.onToggleCancel!(l) },
    actions.onDelete && { type: 'divider' as const },
    actions.onDelete && { key: 'del', icon: <DeleteOutlined />, danger: true, label: t('school.delete'), onClick: () => actions.onDelete!(l) },
  ].filter(Boolean);

  return (
    <div className={`bm-lesson ${cancelled ? 'is-cancelled' : ''} ${live && !cancelled ? 'is-live' : ''} ${over ? 'is-over' : ''} ${compact ? 'is-compact' : ''}`}>
      <div className="bm-lesson-time">
        <b>{l.startTime}</b><span>{end.format('HH:mm')}</span>
      </div>
      <div className="bm-lesson-main">
        <div className="bm-lesson-title">
          <b>{l.title}</b>
          {cancelled ? <Tag color="red">{t('lessons.cancelled')}</Tag> : live ? <Tag color="green">● {t('lessons.live')}</Tag> : null}
          {l.seriesId && !compact && <Tag>{t('lessons.weekly')}</Tag>}
        </div>
        <div className="bm-muted">
          {l.groupName} · {l.teacherName}
          {l.mode === 'offline' ? <> · <EnvironmentOutlined /> {l.room || t('lessons.offline')}</> : <> · <VideoCameraOutlined /> {t('lessons.online')}</>}
        </div>
        {l.note && !compact && <div className="bm-assign-note">{l.note}</div>}
      </div>
      <div className="bm-lesson-side">
        {l.mode === 'online' && l.meetingUrl && !cancelled && !over && (
          <Button type={live ? 'primary' : 'default'} icon={<VideoCameraOutlined />} href={l.meetingUrl} target="_blank" rel="noopener noreferrer">{t('lessons.join')}</Button>
        )}
        {menu && menu.length > 0 && <Dropdown menu={{ items: menu as any }} trigger={['click']}><Button type="text" icon={<MoreOutlined />} aria-label={t('school.more')} /></Dropdown>}
      </div>
    </div>
  );
};
