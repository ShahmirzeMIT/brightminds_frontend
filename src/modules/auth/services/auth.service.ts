import type { RegisterParentInput, UserProfile } from '@brightminds/shared';
import { api } from '@/services/api/client';
import { endpoints } from '@/services/api/endpoints';

export const authApi = {
  me: () => api.get<unknown, { data: UserProfile }>(endpoints.auth.me).then((r) => r.data),
  logout: () => api.post(endpoints.auth.logout),
  registerParent: (body: RegisterParentInput) => api.post<unknown, { data: UserProfile }>(endpoints.auth.registerParent, body).then((r) => r.data),
};
