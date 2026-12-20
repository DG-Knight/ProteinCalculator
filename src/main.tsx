import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/anuphan/400.css';
import '@fontsource/anuphan/500.css';
import '@fontsource/anuphan/600.css';
import '@fontsource/anuphan/700.css';
import './index.css';
import App from './App';

// ตั้งค่าธีมและเพศเริ่มต้นก่อนการ render แรกเพื่อป้องกันอาการหน้าจอกะพริบ (FOUC)
function applyInitialAppearance(): void {
  try {
    const rawV2 = localStorage.getItem('protein_calculator_app_v2');
    const rawV1 = localStorage.getItem('smart_protein_calc_v1');
    let theme: string = 'light';
    let sex: string = 'male';

    if (rawV2) {
      const parsed = JSON.parse(rawV2) as { profile?: { theme?: string; sex?: string } };
      if (parsed?.profile?.theme) theme = parsed.profile.theme;
      if (parsed?.profile?.sex) sex = parsed.profile.sex;
    } else if (rawV1) {
      const parsed = JSON.parse(rawV1) as { theme?: string; sex?: string };
      if (parsed?.theme) theme = parsed.theme;
      if (parsed?.sex) sex = parsed.sex;
    }

    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;

    const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('light', !isDark);
    root.setAttribute('data-sex', sex === 'female' ? 'female' : 'male');

    const meta = document.getElementById('themeColorMeta');
    if (meta) {
      meta.setAttribute('content', isDark ? '#0D1513' : sex === 'female' ? '#AE443D' : '#0F6B5D');
    }
  } catch {
    // ละเว้นกรณีเบราว์เซอร์จำกัดสิทธิ์ localStorage
  }
}

applyInitialAppearance();

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
