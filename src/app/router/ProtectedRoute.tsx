import { Spin } from 'antd';
import { Navigate, Outlet } from 'react-router-dom';
import { PendingApprovalPage } from '@/modules/auth/pages/PendingApprovalPage';
import { useAuthStore } from '@/stores/auth.store';
export const ProtectedRoute = () => {
  const { ready, signedIn, profile } = useAuthStore();
  if (!ready) return <div className="flex h-full items-center justify-center"><Spin size="large" /></div>;
  if (!signedIn) return <Navigate to="/login" replace />;
  if (!profile) return <Navigate to="/register" replace />;
  // self-registered and not approved (yet): the API refuses everything else, so show why
  if (profile.status === 'pending' || profile.status === 'rejected') return <PendingApprovalPage />;
  return <Outlet />;
};
