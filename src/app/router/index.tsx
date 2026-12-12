import { Navigate, createBrowserRouter } from 'react-router-dom';
import type { Role } from '@brightminds/shared';
import { AppLayout, homeFor } from '@/layouts/AppLayout';
import { LoginPage } from '@/modules/auth/pages/LoginPage';
import { RegisterPage } from '@/modules/auth/pages/RegisterPage';
import { AccessPage } from '@/modules/school/pages/AccessPage';
import { CourseDetailPage } from '@/modules/school/pages/CourseDetailPage';
import { ContractsPage } from '@/modules/school/pages/ContractsPage';
import { CoursesPage } from '@/modules/school/pages/CoursesPage';
import { DashboardPage } from '@/modules/school/pages/DashboardPage';
import { GroupDetailPage } from '@/modules/school/pages/GroupDetailPage';
import { AssignmentsPage, AttendancePage, ReportsPage } from '@/modules/school/pages/GroupWorkPages';
import { LessonsPage } from '@/modules/school/pages/LessonsPage';
import { MaterialsPage } from '@/modules/school/pages/MaterialsPage';
import { NotificationsPage } from '@/modules/school/pages/NotificationsPage';
import { PaymentsPage } from '@/modules/school/pages/PaymentsPage';
import { ResultsPage } from '@/modules/school/pages/ResultsPage';
import { TournamentsPage } from '@/modules/school/pages/TournamentsPage';
import { GroupsPage } from '@/modules/school/pages/GroupsPage';
import { ParentDashboardPage } from '@/modules/school/pages/ParentDashboardPage';
import { TeachersPage } from '@/modules/school/pages/TeachersPage';
import { StudentsPage } from '@/modules/students/pages/StudentsPage';
import { TrainingPage } from '@/modules/training/pages/TrainingPage';
import { SiteLayout } from '@/modules/site/SiteLayout';
import { AboutPage } from '@/modules/site/pages/AboutPage';
import { ContactPage } from '@/modules/site/pages/ContactPage';
import { HomePage } from '@/modules/site/pages/HomePage';
import { ParentsPage } from '@/modules/site/pages/ParentsPage';
import { ProgramDetailPage } from '@/modules/site/pages/ProgramDetailPage';
import { ProgramsPage } from '@/modules/site/pages/ProgramsPage';
import { useAuthStore } from '@/stores/auth.store';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleGuard } from './RoleGuard';

const Home = () => <Navigate to={homeFor(useAuthStore.getState().profile?.role)} replace />;
const STAFF = ['ADMIN', 'SUPER_ADMIN'] as const;
const EVERYONE: Role[] = ['PARENT', 'STUDENT', 'TEACHER', 'ADMIN', 'SUPER_ADMIN'];

export const router = createBrowserRouter([
  // public website (no sign-in)
  {
    element: <SiteLayout />,
    children: [
      { path: '/', element: <HomePage /> }, { path: '/about', element: <AboutPage /> }, { path: '/programs', element: <ProgramsPage /> },
      { path: '/programs/:slug', element: <ProgramDetailPage /> },
      { path: '/for-parents', element: <ParentsPage /> }, { path: '/contact', element: <ContactPage /> },
    ],
  },
  { path: '/login', element: <LoginPage /> },
  { path: '/register', element: <RegisterPage /> },
  {
    element: <ProtectedRoute />,
    children: [{
      path: '/app', element: <AppLayout />,
      children: [
        { index: true, element: <Home /> },
        { element: <RoleGuard allow={['PARENT', 'STUDENT']} />, children: [{ path: 'dashboard', element: <ParentDashboardPage /> }] },
        { element: <RoleGuard allow={['PARENT', 'TEACHER', ...STAFF]} />, children: [{ path: 'students', element: <StudentsPage /> }] },
        { element: <RoleGuard allow={['PARENT', 'STUDENT', 'TEACHER', ...STAFF]} />, children: [{ path: 'training', element: <TrainingPage /> }] },
        { element: <RoleGuard allow={['TEACHER', ...STAFF]} />, children: [{ path: 'groups', element: <GroupsPage /> }, { path: 'groups/:id', element: <GroupDetailPage /> }] },
        { element: <RoleGuard allow={[...STAFF]} />, children: [{ path: 'access', element: <AccessPage /> }, { path: 'teachers', element: <TeachersPage /> }, { path: 'courses', element: <CoursesPage /> }, { path: 'courses/:id', element: <CourseDetailPage /> }] },
        { element: <RoleGuard allow={['TEACHER', ...STAFF]} />, children: [{ path: 'overview', element: <DashboardPage /> }] },
        { element: <RoleGuard allow={['PARENT', ...STAFF]} />, children: [{ path: 'payments', element: <PaymentsPage /> }] },
        { element: <RoleGuard allow={['PARENT', 'STUDENT', ...STAFF]} />, children: [{ path: 'contracts', element: <ContractsPage /> }] },
        { element: <RoleGuard allow={EVERYONE} />, children: [
          { path: 'lessons', element: <LessonsPage /> }, { path: 'attendance', element: <AttendancePage /> },
          { path: 'assignments', element: <AssignmentsPage /> }, { path: 'reports', element: <ReportsPage /> },
          { path: 'results', element: <ResultsPage /> }, { path: 'tournaments', element: <TournamentsPage /> },
          { path: 'materials', element: <MaterialsPage /> }, { path: 'notifications', element: <NotificationsPage /> },
        ] },
      ],
    }],
  },
  { path: '*', element: <Navigate to="/app" replace /> },
]);
