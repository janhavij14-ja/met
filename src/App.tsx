import { AppProvider, useApp } from './context/AppContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { BookingReviewPage } from './pages/BookingReviewPage';
import { DoctorDashboardPage } from './pages/DoctorDashboardPage';
import { DoctorDiscoveryPage } from './pages/DoctorDiscoveryPage';
import { DoctorProfilePage } from './pages/DoctorProfilePage';
import { DoctorSchedulePage } from './pages/DoctorSchedulePage';
import { PatientAppointmentsPage } from './pages/PatientAppointmentsPage';

function RouterView() {
  const { route, authReady } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface-variant dark:text-dark-on-surface-variant font-body text-body-md">
        Loading MediSlot...
      </div>
    );
  }

  const cleanPath = route.split('?')[0].replace(/\/+$/, '') || '/';

  if (cleanPath === '/auth') {
    return <AuthPage />;
  }
  if (cleanPath === '/appointments') {
    return <PatientAppointmentsPage />;
  }
  if (cleanPath === '/booking-review') {
    return <BookingReviewPage />;
  }
  if (cleanPath.startsWith('/doctor/schedule')) {
    return <DoctorSchedulePage />;
  }
  if (cleanPath === '/doctor') {
    return <DoctorDashboardPage />;
  }
  if (cleanPath.startsWith('/doctor/')) {
    const doctorId = cleanPath.replace('/doctor/', '');
    return <DoctorProfilePage doctorId={doctorId} />;
  }
  if (cleanPath === '/admin') {
    return <AdminDashboardPage />;
  }

  return <DoctorDiscoveryPage />;
}

export default function App() {
  return (
    <AppProvider>
      <RouterView />
    </AppProvider>
  );
}
