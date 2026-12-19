import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { PERMISSIONS } from './utils/constants.js';
import { RequireAuth, RequirePermission } from './components/ui/ProtectedRoute.jsx';
import LoadingState from './components/ui/LoadingState.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import Login from './pages/Login.jsx';
import Members from './pages/Members.jsx';
import MemberForm from './pages/MemberForm.jsx';
import Attendance from './pages/Attendance.jsx';
import NotFound from './pages/NotFound.jsx';

const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Fines = lazy(() => import('./pages/Fines.jsx'));
const MemberDetails = lazy(() => import('./pages/MemberDetails.jsx'));
const SessionDetails = lazy(() => import('./pages/SessionDetails.jsx'));
const AnnualReports = lazy(() => import('./pages/AnnualReports.jsx'));
const MemberReport = lazy(() => import('./pages/MemberReport.jsx'));
const UserManagement = lazy(() => import('./pages/UserManagement.jsx'));
const AuditLogs = lazy(() => import('./pages/AuditLogs.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));

function LoginRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();
  if (!loading && isAuthenticated) {
    return <Navigate to={location.state?.from || '/'} replace />;
  }
  return <Login />;
}

export function App() {
  return (
    <Suspense fallback={<LoadingState className="py-24" />}>
      <Routes>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginRoute />} />
        </Route>

        <Route
          element={
            <RequireAuth>
              <DashboardLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Dashboard />} />
          <Route
            path="members"
            element={
              <RequirePermission permission={PERMISSIONS.membersView}>
                <Members />
              </RequirePermission>
            }
          />
          <Route
            path="members/new"
            element={
              <RequirePermission permission={PERMISSIONS.membersCreate}>
                <MemberForm />
              </RequirePermission>
            }
          />
          <Route
            path="members/:id"
            element={
              <RequirePermission permission={PERMISSIONS.membersView}>
                <MemberDetails />
              </RequirePermission>
            }
          />
          <Route
            path="members/:id/edit"
            element={
              <RequirePermission permission={PERMISSIONS.membersUpdate}>
                <MemberForm />
              </RequirePermission>
            }
          />
          <Route
            path="attendance"
            element={
              <RequirePermission permission={PERMISSIONS.attendanceView}>
                <Attendance />
              </RequirePermission>
            }
          />
          <Route
            path="attendance/:id"
            element={
              <RequirePermission permission={PERMISSIONS.attendanceView}>
                <SessionDetails />
              </RequirePermission>
            }
          />
          <Route
            path="fines"
            element={
              <RequirePermission permission={PERMISSIONS.finesView}>
                <Fines />
              </RequirePermission>
            }
          />
          <Route
            path="reports"
            element={
              <RequirePermission permission={PERMISSIONS.reportsView}>
                <AnnualReports />
              </RequirePermission>
            }
          />
          <Route
            path="reports/member"
            element={
              <RequirePermission permission={PERMISSIONS.reportsView}>
                <MemberReport />
              </RequirePermission>
            }
          />
          <Route
            path="reports/member/:memberId"
            element={
              <RequirePermission permission={PERMISSIONS.reportsView}>
                <MemberReport />
              </RequirePermission>
            }
          />
          <Route
            path="users"
            element={
              <RequirePermission permission={PERMISSIONS.usersManage}>
                <UserManagement />
              </RequirePermission>
            }
          />
          <Route
            path="audit-logs"
            element={
              <RequirePermission permission={PERMISSIONS.auditView}>
                <AuditLogs />
              </RequirePermission>
            }
          />
          <Route
            path="settings"
            element={
              <RequirePermission permission={PERMISSIONS.settingsView}>
                <Settings />
              </RequirePermission>
            }
          />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}

export default App;
