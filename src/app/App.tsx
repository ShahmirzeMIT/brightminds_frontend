import { RouterProvider } from 'react-router-dom';
import { AntdProvider } from './providers/AntdProvider';
import { AuthProvider } from './providers/AuthProvider';
import { I18nProvider } from './providers/I18nProvider';
import { QueryProvider } from './providers/QueryProvider';
import { router } from './router';
export default function App() {
  return <I18nProvider><AntdProvider><QueryProvider><AuthProvider><RouterProvider router={router} /></AuthProvider></QueryProvider></AntdProvider></I18nProvider>;
}
