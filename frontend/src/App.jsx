// Page layout and the list of routes (URL -> page).
import { Route, Routes } from 'react-router'
import NavBar from './components/NavBar'
import ProtectedRoute from './components/ProtectedRoute'
import DoctorsPage from './pages/DoctorsPage'
import BookAppointmentPage from './pages/BookAppointmentPage'
import MyAppointmentsPage from './pages/MyAppointmentsPage'
import DoctorSchedulePage from './pages/DoctorSchedulePage'
import AdminDoctorsPage from './pages/AdminDoctorsPage'
import AdminServicesPage from './pages/AdminServicesPage'
import AdminWorkingHoursPage from './pages/AdminWorkingHoursPage'
import AdminAppointmentsPage from './pages/AdminAppointmentsPage'
import AdminReportPage from './pages/AdminReportPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import NotFoundPage from './pages/NotFoundPage'

function App() {
  return (
    <>
      <NavBar />
      <main className="container">
        <Routes>
          <Route path="/" element={<DoctorsPage />} />
          <Route path="/doctors/:id/book" element={<BookAppointmentPage />} />
          <Route
            path="/my-appointments"
            element={<ProtectedRoute roles={['PATIENT']}><MyAppointmentsPage /></ProtectedRoute>}
          />
          <Route
            path="/schedule"
            element={<ProtectedRoute roles={['DOCTOR']}><DoctorSchedulePage /></ProtectedRoute>}
          />
          <Route
            path="/admin/doctors"
            element={<ProtectedRoute roles={['ADMIN']}><AdminDoctorsPage /></ProtectedRoute>}
          />
          <Route
            path="/admin/services"
            element={<ProtectedRoute roles={['ADMIN']}><AdminServicesPage /></ProtectedRoute>}
          />
          <Route
            path="/admin/working-hours"
            element={<ProtectedRoute roles={['ADMIN']}><AdminWorkingHoursPage /></ProtectedRoute>}
          />
          <Route
            path="/admin/appointments"
            element={<ProtectedRoute roles={['ADMIN']}><AdminAppointmentsPage /></ProtectedRoute>}
          />
          <Route
            path="/admin/report"
            element={<ProtectedRoute roles={['ADMIN']}><AdminReportPage /></ProtectedRoute>}
          />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </>
  )
}

export default App
