import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import Contact from './pages/Contact';
import LandingPage from './pages/LandingPage';
import AdminDashboard from './pages/AdminDashboard';
import LibrarianDashboard from './pages/LibrarianDashboard';
import StudentDashboard from './pages/StudentDashboard';
import Layout from './components/Layout';

// Page transition wrapper component
const PageTransition = ({ children }) => (
  <div className="animate-fadeIn">
    {children}
  </div>
);

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<PageTransition><LandingPage /></PageTransition>} />
          <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
          <Route path="/register" element={<PageTransition><Register /></PageTransition>} />
          <Route path="/contact" element={<PageTransition><Contact /></PageTransition>} />
          <Route path="/admin" element={<Layout />}>
            <Route index element={<PageTransition><AdminDashboard /></PageTransition>} />
          </Route>
          <Route path="/librarian" element={<Layout />}>
            <Route index element={<PageTransition><LibrarianDashboard /></PageTransition>} />
          </Route>
          <Route path="/student" element={<Layout />}>
            <Route index element={<PageTransition><StudentDashboard /></PageTransition>} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
