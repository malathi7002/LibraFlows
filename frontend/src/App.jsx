
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import AppHome from './AppHome'

import Login from './pages/Login'
import Register from './pages/Register'

import StudentDashboard from './pages/StudentDashboard'
import Books from './pages/Books'
import MyBooks from './pages/MyBooks'
import Reservations from './pages/Reservations'
import Notifications from './pages/Notifications'
import Assistant from './pages/Assistant'

import LibrarianDashboard from './pages/LibrarianDashboard'
import ManageBooks from './pages/ManageBooks'
import ManageReservations from './pages/ManageReservations'
import ManageStudents from './pages/ManageStudents'
import ManageIssues from './pages/ManageIssues'
import ManageFines from './pages/ManageFines'

function App() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<AppHome />} />

        {/* AUTHENTICATION */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* STUDENT PAGES */}
        <Route path="/student-dashboard" element={<StudentDashboard />} />
        <Route path="/books" element={<Books />} />
        <Route path="/my-books" element={<MyBooks />} />
        <Route path="/reservations" element={<Reservations />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/assistant" element={<Assistant />} />

        {/* LIBRARIAN PAGES */}
        <Route path="/librarian-dashboard" element={<LibrarianDashboard />} />
        <Route path="/manage-books" element={<ManageBooks />} />
        <Route path="/manage-reservations" element={<ManageReservations />} />
        <Route path="/manage-students" element={<ManageStudents />} />
        <Route path="/manage-issues" element={<ManageIssues />} />
        <Route path="/manage-fines" element={<ManageFines />} />

      </Routes>
    </BrowserRouter>
  )
}

export default App
