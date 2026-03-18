import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import Sidebar from './Sidebar';

const Layout = () => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex min-h-screen">
      <div className="fixed left-0 top-0 h-full z-10">
        <Sidebar />
      </div>
      <main className="flex-1 ml-64 p-6 bg-gray-50">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
