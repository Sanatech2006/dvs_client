import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CourseManagementPage from '../features/academics/CourseManagementPage';
import StudentManagementPage from '../features/academics/StudentManagementPage';
import StaffManagementPage from '../features/accounts/StaffManagementPage';
import LoginPage from '../features/auth/LoginPage';
import DashboardPage from '../features/dashboard/DashboardPage';
import ReportsPage from '../features/reports/ReportsPage';
import AssignAnswerScriptsPage from '../features/valuation/AssignAnswerScriptsPage';
import ExaminerQuestionPapersPage from '../features/valuation/ExaminerQuestionPapersPage';
import ExaminerScriptEvaluatePage from '../features/valuation/ExaminerScriptEvaluatePage';
import ExaminerScriptsPage from '../features/valuation/ExaminerScriptsPage';
import PacketManagementPage from '../features/valuation/PacketManagementPage';
import QuestionPaperManagementPage from '../features/valuation/QuestionPaperManagementPage';
import TemplateManagementPage from '../features/valuation/TemplateManagementPage';
import UploadAnswerScriptsPage from '../features/valuation/UploadAnswerScriptsPage';
import MainLayout from '../layouts/MainLayout';
import GuidelinesPage from '../features/guidelines/GuidelinesPage';

function FullScreenSpinner() {
  return (
    <div className="dvs-hero-canvas flex min-h-screen items-center justify-center text-sm font-medium text-[#3E38F5]">
      Loading Digital Valuation System...
    </div>
  );
}

function RequireAuth({ children, allowedRoles }) {
  const { isAuthenticated, loadingUser, user } = useAuth();
  if (loadingUser) return <FullScreenSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const effectiveRole = user?.is_superuser ? 'ADMIN' : user?.role;
  if (allowedRoles && !allowedRoles.includes(effectiveRole)) {
    return (
      <Navigate
        to={effectiveRole === 'ADMIN' ? '/dashboard' : '/examiner/scripts'}
        replace
      />
    );
  }
  return children;
}

function RoleHomeRedirect() {
  const { isAuthenticated, loadingUser, user } = useAuth();
  if (loadingUser) return <FullScreenSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  const isAdmin = user?.role === 'ADMIN' || user?.is_superuser;
  return <Navigate to={isAdmin ? '/dashboard' : '/examiner/scripts'} replace />;
}

export default function AppRoutes() {
  const { isAuthenticated, loadingUser } = useAuth();

  return (
    <Routes>
      <Route
        path="/login"
        element={
          loadingUser ? (
            <FullScreenSpinner />
          ) : isAuthenticated ? (
            <RoleHomeRedirect />
          ) : (
            <LoginPage />
          )
        }
      />

      <Route
        element={
          <RequireAuth>
            <MainLayout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<RoleHomeRedirect />} />

        {/* Admin Modules */}
        <Route
          path="/dashboard"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <DashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/staff"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <StaffManagementPage />
            </RequireAuth>
          }
        />
        <Route
          path="/students"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <StudentManagementPage />
            </RequireAuth>
          }
        />
        <Route
          path="/courses"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <CourseManagementPage />
            </RequireAuth>
          }
        />
        <Route
          path="/question-papers"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <QuestionPaperManagementPage />
            </RequireAuth>
          }
        />
        <Route
          path="/packets"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <PacketManagementPage />
            </RequireAuth>
          }
        />
        <Route
          path="/templates"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <TemplateManagementPage />
            </RequireAuth>
          }
        />
        <Route
          path="/upload-scripts"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <UploadAnswerScriptsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/assign-scripts"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <AssignAnswerScriptsPage />
            </RequireAuth>
          }
        />
        <Route
  path="/guidelines"
  element={
    <RequireAuth allowedRoles={['ADMIN']}>
      <GuidelinesPage />
    </RequireAuth>
  }
/>
        <Route
          path="/reports"
          element={
            <RequireAuth allowedRoles={['ADMIN']}>
              <ReportsPage />
            </RequireAuth>
          }
        />

        {/* Examiner Module */}
        <Route
          path="/examiner/scripts"
          element={
            <RequireAuth allowedRoles={['EXAMINER', 'ADMIN']}>
              <ExaminerScriptsPage />
            </RequireAuth>
          }
        />
        <Route
          path="/examiner/question-papers"
          element={
            <RequireAuth allowedRoles={['EXAMINER', 'ADMIN']}>
              <ExaminerQuestionPapersPage />
            </RequireAuth>
          }
        />
      </Route>

      <Route
        path="/examiner/scripts/:scriptId/evaluate"
        element={
          <RequireAuth allowedRoles={['EXAMINER', 'ADMIN']}>
            <ExaminerScriptEvaluatePage />
          </RequireAuth>
        }
      />

      <Route path="*" element={<RoleHomeRedirect />} />
    </Routes>
  );
}
