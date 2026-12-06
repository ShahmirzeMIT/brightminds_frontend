import { create } from 'zustand';
import { persist } from 'zustand/middleware';
export type Locale = 'az' | 'en' | 'ru' | 'tr';
interface LanguageState { locale: Locale; setLocale: (l: Locale) => void }
export const useLanguageStore = create<LanguageState>()(persist((set) => ({ locale: 'az', setLocale: (locale) => set({ locale }) }), { name: 'bm-language' }));
