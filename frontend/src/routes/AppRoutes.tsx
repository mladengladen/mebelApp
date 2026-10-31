import { lazy } from 'react'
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
import { RequireAuth } from './RequireAuth'

// The admin is split out of the shop bundle: these load only when an admin route opens.
const AdminLayout = lazy(() =>
  import('../features/admin/components/AdminLayout').then((m) => ({ default: m.AdminLayout })),
)
const AdminHomePage = lazy(() => import('../features/admin/pages/AdminHomePage').then((m) => ({ default: m.AdminHomePage })))
const AdminSettingsPage = lazy(() => import('../features/admin/pages/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage })))
const AdminOrdersPage = lazy(() => import('../features/admin/pages/AdminOrdersPage').then((m) => ({ default: m.AdminOrdersPage })))
const AdminOrderDetailPage = lazy(() => import('../features/admin/pages/AdminOrderDetailPage').then((m) => ({ default: m.AdminOrderDetailPage })))
const AdminColorsPage = lazy(() =>
  import('../features/admin/pages/AdminOptionCatalogPage').then((m) => ({ default: m.AdminColorsPage })),
)
const AdminMaterialsPage = lazy(() =>
  import('../features/admin/pages/AdminOptionCatalogPage').then((m) => ({ default: m.AdminMaterialsPage })),
)
const AdminFabricMaterialsPage = lazy(() =>
  import('../features/admin/pages/AdminOptionCatalogPage').then((m) => ({ default: m.AdminFabricMaterialsPage })),
)
const AdminFabricsPage = lazy(() =>
  import('../features/admin/pages/AdminOptionCatalogPage').then((m) => ({ default: m.AdminFabricsPage })),
)
const AdminCategoriesPage = lazy(() => import('../features/admin/pages/AdminCategoriesPage').then((m) => ({ default: m.AdminCategoriesPage })))
const AdminCategoryEditPage = lazy(() => import('../features/admin/pages/AdminCategoryEditPage').then((m) => ({ default: m.AdminCategoryEditPage })))
const AdminArticlesPage = lazy(() => import('../features/admin/pages/AdminArticlesPage').then((m) => ({ default: m.AdminArticlesPage })))
const AdminArticleEditPage = lazy(() => import('../features/admin/pages/AdminArticleEditPage').then((m) => ({ default: m.AdminArticleEditPage })))
const AdminPromotionsPage = lazy(() => import('../features/admin/pages/AdminPromotionsPage').then((m) => ({ default: m.AdminPromotionsPage })))
const AdminPromotionEditPage = lazy(() => import('../features/admin/pages/AdminPromotionEditPage').then((m) => ({ default: m.AdminPromotionEditPage })))
const AdminReturnsPage = lazy(() => import('../features/admin/pages/AdminReturnsPage').then((m) => ({ default: m.AdminReturnsPage })))
const AdminReturnDetailPage = lazy(() => import('../features/admin/pages/AdminReturnDetailPage').then((m) => ({ default: m.AdminReturnDetailPage })))
const AdminAnalysisPage = lazy(() => import('../features/admin/pages/AdminAnalysisPage').then((m) => ({ default: m.AdminAnalysisPage })))
const AdminUsersPage = lazy(() => import('../features/admin/pages/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })))
const AdminSettlementsPage = lazy(() => import('../features/admin/pages/AdminSettlementsPage').then((m) => ({ default: m.AdminSettlementsPage })))

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<HomePage />} />
        <Route path="articles" element={<CatalogPage />} />
        <Route path="articles/:slug" element={<ArticleDetailsPage />} />
        {/* Guests follow their order through the tracking link in the confirmation email. */}
        <Route path="orders/track/:token" element={<OrderTrackingPage />} />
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
          <Route path="orders" element={<MyOrdersPage />} />
          <Route path="orders/:id" element={<OrderDetailPage />} />
        </Route>
        <Route element={<RequireAuth roles={['Admin']} />}>
          <Route element={<AdminLayout />}>
            <Route path="admin" element={<AdminHomePage />} />
            <Route path="admin/analysis" element={<AdminAnalysisPage />} />
            <Route path="admin/users" element={<AdminUsersPage />} />
            <Route path="admin/settings" element={<AdminSettingsPage />} />
            <Route path="admin/settlements" element={<AdminSettlementsPage />} />
            <Route path="admin/orders" element={<AdminOrdersPage />} />
            <Route path="admin/orders/:id" element={<AdminOrderDetailPage />} />
            <Route path="admin/colors" element={<AdminColorsPage />} />
            <Route path="admin/materials" element={<AdminMaterialsPage />} />
            <Route path="admin/fabric-materials" element={<AdminFabricMaterialsPage />} />
            <Route path="admin/fabrics" element={<AdminFabricsPage />} />
            <Route path="admin/categories" element={<AdminCategoriesPage />} />
            <Route path="admin/categories/new" element={<AdminCategoryEditPage />} />
            <Route path="admin/categories/:id" element={<AdminCategoryEditPage />} />
            <Route path="admin/articles" element={<AdminArticlesPage />} />
            <Route path="admin/articles/:id" element={<AdminArticleEditPage />} />
            <Route path="admin/promotions" element={<AdminPromotionsPage />} />
            <Route path="admin/promotions/:id" element={<AdminPromotionEditPage />} />
            <Route path="admin/returns" element={<AdminReturnsPage />} />
            <Route path="admin/returns/:id" element={<AdminReturnDetailPage />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  )
}
