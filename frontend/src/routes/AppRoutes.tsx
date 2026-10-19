import { Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { HomePage } from '../features/shop/home/HomePage'
import { PlaceholderPage } from '../features/shop/PlaceholderPage'
import { LoginPage } from '../features/shop/auth/pages/LoginPage'
import { RegisterPage } from '../features/shop/auth/pages/RegisterPage'
import { VerifyEmailPage } from '../features/shop/auth/pages/VerifyEmailPage'
import { ForgotPasswordPage } from '../features/shop/auth/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '../features/shop/auth/pages/ResetPasswordPage'
import { ResendVerificationPage } from '../features/shop/auth/pages/ResendVerificationPage'
import { ProfilePage } from '../features/shop/profile/pages/ProfilePage'
import { CatalogPage } from '../features/shop/catalog/CatalogPage'
import { ArticleDetailsPage } from '../features/shop/article/ArticleDetailsPage'
import { RequireAuth } from './RequireAuth'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="articles" element={<CatalogPage />} />
        <Route path="articles/:slug" element={<ArticleDetailsPage />} />
        <Route path="orders" element={<PlaceholderPage titleKey="myOrders" />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="resend-verification" element={<ResendVerificationPage />} />
        <Route path="legal/:page" element={<PlaceholderPage titleKey="placeholderPage" />} />
        <Route element={<RequireAuth />}>
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route element={<RequireAuth roles={['Admin']} />}>
          <Route path="admin" element={<PlaceholderPage titleKey="placeholderPage" />} />
        </Route>
      </Route>
    </Routes>
  )
}
