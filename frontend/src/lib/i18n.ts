import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '../locales/en/common.json'
import mk from '../locales/mk/common.json'

const supported = (import.meta.env.VITE_SUPPORTED_LANGUAGES ?? 'en,mk').split(',')
const fallback = import.meta.env.VITE_DEFAULT_LANGUAGE ?? 'en'

void i18n.use(initReactI18next).init({
  resources: {
    en: { common: en },
    mk: { common: mk },
  },
  lng: localStorage.getItem('mebel_lang') ?? fallback,
  fallbackLng: fallback,
  supportedLngs: supported,
  ns: ['common'],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (lng) => {
  localStorage.setItem('mebel_lang', lng)
  document.documentElement.lang = lng
})

document.documentElement.lang = i18n.language

export default i18n
