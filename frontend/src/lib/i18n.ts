import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import enCommon from '../locales/en/common.json'
import mkCommon from '../locales/mk/common.json'
import enAuth from '../locales/en/auth.json'
import mkAuth from '../locales/mk/auth.json'
import enCatalog from '../locales/en/catalog.json'
import mkCatalog from '../locales/mk/catalog.json'
import enCheckout from '../locales/en/checkout.json'
import mkCheckout from '../locales/mk/checkout.json'
import enLegal from '../locales/en/legal.json'
import mkLegal from '../locales/mk/legal.json'
import enOrders from '../locales/en/orders.json'
import mkOrders from '../locales/mk/orders.json'
import enAdmin from '../locales/en/admin.json'
import mkAdmin from '../locales/mk/admin.json'
import enHome from '../locales/en/home.json'
import mkHome from '../locales/mk/home.json'

const supported = (import.meta.env.VITE_SUPPORTED_LANGUAGES ?? 'en,mk').split(',')
const fallback = import.meta.env.VITE_DEFAULT_LANGUAGE ?? 'en'

void i18n.use(initReactI18next).init({
  resources: {
    en: {
      common: enCommon,
      auth: enAuth,
      catalog: enCatalog,
      checkout: enCheckout,
      legal: enLegal,
      orders: enOrders,
      admin: enAdmin,
      home: enHome,
    },
    mk: {
      common: mkCommon,
      auth: mkAuth,
      catalog: mkCatalog,
      checkout: mkCheckout,
      legal: mkLegal,
      orders: mkOrders,
      admin: mkAdmin,
      home: mkHome,
    },
  },
  lng: localStorage.getItem('mebel_lang') ?? fallback,
  fallbackLng: fallback,
  supportedLngs: supported,
  ns: ['common', 'auth', 'catalog', 'checkout', 'legal', 'orders', 'admin', 'home'],
  defaultNS: 'common',
  interpolation: { escapeValue: false },
})

i18n.on('languageChanged', (lng) => {
  localStorage.setItem('mebel_lang', lng)
  document.documentElement.lang = lng
})

document.documentElement.lang = i18n.language

export default i18n
