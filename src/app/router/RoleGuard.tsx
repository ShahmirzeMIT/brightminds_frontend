import { Result } from 'antd';
import type { Role } from '@brightminds/shared';
import { Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
// UX guard only; the API enforces the real rules.
export const RoleGuard = ({ allow }: { allow: Role[] }) => {
  const role = useAuthStore((s) => s.profile?.role);
  return role && allow.includes(role) ? <Outlet /> : <Result status="403" title="403" subTitle="Forbidden" />;
};
