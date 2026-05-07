import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';

/**
 * ProtectedRoute Component intercepting rendering if JWT is missing.
 */
const ProtectedRoute = () => {
  const token = localStorage.getItem('token');
  
  // If token is absent completely, fallback safely mapping to Login
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Render deeply nested authenticated routes mapped continuously
  return <Outlet />;
};

export default ProtectedRoute;
