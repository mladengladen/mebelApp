import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Seo } from '../../../../components/seo/Seo'
import { ButtonLink } from '../../../../components/ui/ButtonLink'
import { AuthLayout } from '../components/AuthLayout'
import { LoginForm } from '../components/LoginForm'

export function LoginPage() {
  const { t } = useTranslation('auth')
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  return (
    <AuthLayout
      title={t('loginTitle')}
      lead={t('loginLead')}
      footer={
        // Sign in is the one account entry in the header, so creating an account starts here.
        <section aria-labelledby="new-customer-title" className="space-y-4">
          <div className="space-y-1">
            <h2 id="new-customer-title" className="eyebrow text-[var(--color-text)]">
              {t('noAccount')}
            </h2>
            <p>{t('registerPitch')}</p>
          </div>
          <ButtonLink to="/register" variant="secondary" className="w-full">
            {t('goRegister')}
          </ButtonLink>
        </section>
      }
    >
      <Seo title={`${t('loginTitle')} — Mebel`} />
      <LoginForm onSuccess={() => navigate(from, { replace: true })} />
    </AuthLayout>
  )
}
