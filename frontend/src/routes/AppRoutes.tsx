import { Route, Routes } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import { HomePage } from '../features/shop/home/HomePage'
import { LoginPage } from '../features/shop/auth/pages/LoginPage'
import { RegisterPage } from '../features/shop/auth/pages/RegisterPage'
import { VerifyEmailPage } from '../features/shop/auth/pages/VerifyEmailPage'
import { ForgotPasswordPage } from '../features/shop/auth/pages/ForgotPasswordPage'
import { ResetPasswordPage } from '../features/shop/auth/pages/ResetPasswordPage'
import { ResendVerificationPage } from '../features/shop/auth/pages/ResendVerificationPage'
import { ProfilePage } from '../features/shop/profile/pages/ProfilePage'
import { CatalogPage } from '../features/shop/catalog/CatalogPage'
import { ArticleDetailsPage } from '../features/shop/article/ArticleDetailsPage'
import { CheckoutPage } from '../features/shop/checkout/pages/CheckoutPage'
import { CheckoutConfirmationPage } from '../features/shop/checkout/pages/CheckoutConfirmationPage'
import { MockPaymentPage } from '../features/shop/checkout/pages/MockPaymentPage'
import { LegalPage } from '../features/shop/legal/LegalPage'
import { MyOrdersPage } from '../features/shop/orders/pages/MyOrdersPage'
import { OrderDetailPage } from '../features/shop/orders/pages/OrderDetailPage'
import { OrderTrackingPage } from '../features/shop/orders/pages/OrderTrackingPage'
import { AdminHomePage } from '../features/admin/pages/AdminHomePage'
import { AdminSettingsPage } from '../features/admin/pages/AdminSettingsPage'
import { AdminOrdersPage } from '../features/admin/pages/AdminOrdersPage'
import { AdminOrderDetailPage } from '../features/admin/pages/AdminOrderDetailPage'
import { AdminColorsPage, AdminSizesPage, AdminAnglesPage } from '../features/admin/pages/AdminOptionsPage'
import { AdminCategoriesPage } from '../features/admin/pages/AdminCategoriesPage'
import { AdminArticlesPage } from '../features/admin/pages/AdminArticlesPage'
import { AdminArticleEditPage } from '../features/admin/pages/AdminArticleEditPage'
import { AdminPromotionsPage } from '../features/admin/pages/AdminPromotionsPage'
import { AdminPromotionEditPage } from '../features/admin/pages/AdminPromotionEditPage'
import { AdminReturnsPage } from '../features/admin/pages/AdminReturnsPage'
import { AdminReturnDetailPage } from '../features/admin/pages/AdminReturnDetailPage'
import { AdminAnalysisPage } from '../features/admin/pages/AdminAnalysisPage'
import { AdminUsersPage } from '../features/admin/pages/AdminUsersPage'
import { AdminSettlementsPage } from '../features/admin/pages/AdminSettlementsPage'
import { RequireAuth } from './RequireAuth'

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="articles" element={<CatalogPage />} />
        <Route path="articles/:slug" element={<ArticleDetailsPage />} />
        <Route path="orders" element={<MyOrdersPage />} />
        <Route path="orders/track/:token" element={<OrderTrackingPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="checkout/confirmation" element={<CheckoutConfirmationPage />} />
        <Route path="payments/mock" element={<MockPaymentPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="verify-email" element={<VerifyEmailPage />} />
        <Route path="forgot-password" element={<ForgotPasswordPage />} />
        <Route path="reset-password" element={<ResetPasswordPage />} />
        <Route path="resend-verification" element={<ResendVerificationPage />} />
        <Route path="legal/:page" element={<LegalPage />} />
        <Route element={<RequireAuth />}>
          <Route path="profile" element={<ProfilePage />} />
        </Route>
        <Route element={<RequireAuth roles={['Admin']} />}>
          <Route path="admin" element={<AdminHomePage />} />
          <Route path="admin/analysis" element={<AdminAnalysisPage />} />
          <Route path="admin/users" element={<AdminUsersPage />} />
          <Route path="admin/settings" element={<AdminSettingsPage />} />
          <Route path="admin/settlements" element={<AdminSettlementsPage />} />
          <Route path="admin/orders" element={<AdminOrdersPage />} />
          <Route path="admin/orders/:id" element={<AdminOrderDetailPage />} />
          <Route path="admin/colors" element={<AdminColorsPage />} />
          <Route path="admin/sizes" element={<AdminSizesPage />} />
          <Route path="admin/angles" element={<AdminAnglesPage />} />
          <Route path="admin/categories" element={<AdminCategoriesPage />} />
          <Route path="admin/articles" element={<AdminArticlesPage />} />
          <Route path="admin/articles/:id" element={<AdminArticleEditPage />} />
          <Route path="admin/promotions" element={<AdminPromotionsPage />} />
          <Route path="admin/promotions/:id" element={<AdminPromotionEditPage />} />
          <Route path="admin/returns" element={<AdminReturnsPage />} />
          <Route path="admin/returns/:id" element={<AdminReturnDetailPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
