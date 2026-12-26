import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './contexts/AuthContext.tsx';
import { LocaleProvider } from './contexts/LocaleContext.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <LocaleProvider>
    <AuthProvider>
      <App />
    </AuthProvider>
  </LocaleProvider>,
);
