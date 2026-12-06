import type { AxiosInstance } from 'axios';
import { firebaseAuth } from '../firebase';
import { normalizeError } from './error-handler';

export function setupInterceptors(api: AxiosInstance) {
  api.interceptors.request.use(async (config) => {
    // Fresh ID token per request (SDK refreshes automatically). Never persisted by us.
    const token = await firebaseAuth.currentUser?.getIdToken();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  });
  api.interceptors.response.use(
    (r) => r.data, // unwrap {success,data,message} envelope → callers read .data
    (err) => Promise.reject(normalizeError(err)),
  );
}
