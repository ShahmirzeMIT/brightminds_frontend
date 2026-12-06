import axios from 'axios';
import { setupInterceptors } from './interceptors';
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? '/api/v1', timeout: 15_000 });
setupInterceptors(api);
