import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import enCommon from '../locales/en/common.json'
import mkCommon from '../locales/mk/common.json'
import enAuth from '../locales/en/auth.json'
import mkAuth from '../locales/mk/auth.json'
import enCatalog from '../locales/en/catalog.json'
import mkCatalog from '../locales/mk/catalog.json'

const supported = (import.meta.env.VITE_SUPPORTED_LANGUAGES ?? 'en,mk').split(',')
const fallback = import.meta.env.VITE_DEFAULT_LANGUAGE ?? 'en'

void i18n.use(initReactI18next).init({
  resources: {
    en: { common: enCommon, auth: enAuth, catalog: enCatalog },
    mk: { common: mkCommon, auth: mkAuth, catalog: mkCatalog },
  },
  lng: localStorage.getItem('mebel_lang') ?? fallback,
  fallbackLng: fallback,
  supportedLngs: supported,
  ns: ['common', 'auth', 'catalog'],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (lng) => {
  localStorage.setItem('mebel_lang', lng)
  document.documentElement.lang = lng
})

document.documentElement.lang = i18n.language

export default i18n
