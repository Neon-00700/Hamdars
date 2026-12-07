import type { ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from '@/store/AppContext';
import { AppShell } from '@/components/layout/AppShell';
import { LandingPage } from '@/app/public/LandingPage';
import { LoginPage } from '@/app/auth/LoginPage';
import { RegisterPage } from '@/app/auth/RegisterPage';
import { DashboardPage } from '@/app/dashboard/DashboardPage';
import { CurriculumPage } from '@/app/curriculum/CurriculumPage';
import { SelectCoursesPage } from '@/app/courses/SelectCoursesPage';
import { ReviewPage } from '@/app/courses/ReviewPage';
import { CatalogPage } from '@/app/catalog/CatalogPage';
import { PlansPage } from '@/app/plans/PlansPage';
import { SchedulePage } from '@/app/schedule/SchedulePage';
import { SettingsPage } from '@/app/settings/SettingsPage';
import { SupportPage } from '@/app/support/SupportPage';
import { SupportDetailPage } from '@/app/support/SupportDetailPage';
import { AdminHome } from '@/app/admin/AdminHome';
import { MajorsPage } from '@/app/admin/MajorsPage';
import { CurriculaPage } from '@/app/admin/CurriculaPage';
import { CoursesAdminPage } from '@/app/admin/CoursesAdminPage';
import { OfferingsAdminPage } from '@/app/admin/OfferingsAdminPage';
import { UsersAdminPage } from '@/app/admin/UsersAdminPage';
import { DesignPage } from '@/app/design/DesignPage';
import { EmptyState, Button } from '@/components/ui';
import { Compass } from 'lucide-react';
import type { Role } from '@/lib/types';

function RequireAuth({ children, roles }: { children: ReactNode; roles?: Role[] }) {
  const { user } = useApp();
  const location = useLocation();
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'student' ? '/dashboard' : '/admin'} replace />;
  }
  return <>{children}</>;
}

function NotFoundPage() {
  const { user } = useApp();
  return (
    <div className="center-screen">
      <EmptyState
        icon={<Compass size={26} />}
        title="صفحه موردنظر پیدا نشد"
        description="نشانی وارد شده معتبر نیست یا این بخش جابه‌جا شده است."
        action={
          <Button variant="primary" onClick={() => window.location.assign(user ? '/dashboard' : '/')}>
            بازگشت به صفحه اصلی
          </Button>
        }
      />
    </div>
  );
}

export function App() {
  const { user } = useApp();
  const studentOnly: Role[] = ['student'];
  const staffRoles: Role[] = ['admin', 'edu_manager', 'operator', 'supporter'];

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={user ? <Navigate to={user.role === 'student' ? '/dashboard' : '/admin'} replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to={user.role === 'student' ? '/dashboard' : '/admin'} replace /> : <RegisterPage />} />
      <Route path="/design" element={<DesignPage />} />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route
          path="/dashboard"
          element={
            <RequireAuth roles={studentOnly}>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/curriculum"
          element={
            <RequireAuth roles={studentOnly}>
              <CurriculumPage />
            </RequireAuth>
          }
        />
        <Route
          path="/courses/select"
          element={
            <RequireAuth roles={studentOnly}>
              <SelectCoursesPage />
            </RequireAuth>
          }
        />
        <Route
          path="/courses/review"
          element={
            <RequireAuth roles={studentOnly}>
              <ReviewPage />
            </RequireAuth>
          }
        />
        <Route
          path="/catalog"
          element={
            <RequireAuth roles={studentOnly}>
              <CatalogPage />
            </RequireAuth>
          }
        />
        <Route
          path="/plans"
          element={
            <RequireAuth roles={studentOnly}>
              <PlansPage />
            </RequireAuth>
          }
        />
        <Route
          path="/schedule"
          element={
            <RequireAuth roles={studentOnly}>
              <SchedulePage />
            </RequireAuth>
          }
        />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/support/:ticketId" element={<SupportDetailPage />} />

        <Route
          path="/admin"
          element={
            <RequireAuth roles={staffRoles}>
              <AdminHome />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/majors"
          element={
            <RequireAuth roles={staffRoles}>
              <MajorsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/curricula"
          element={
            <RequireAuth roles={staffRoles}>
              <CurriculaPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/courses"
          element={
            <RequireAuth roles={staffRoles}>
              <CoursesAdminPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/offerings"
          element={
            <RequireAuth roles={staffRoles}>
              <OfferingsAdminPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RequireAuth roles={['admin', 'edu_manager']}>
              <UsersAdminPage />
            </RequireAuth>
          }
        />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
