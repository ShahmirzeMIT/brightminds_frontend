export const endpoints = {
  auth: { me: '/auth/me', registerParent: '/auth/register-parent', logout: '/auth/log-out' },
  students: { base: '/students', byId: (id: string) => `/students/${id}` },
  training: { sessions: '/training/sessions', answer: (id: string) => `/training/sessions/${id}/answers`, results: '/training/results' },
} as const;
