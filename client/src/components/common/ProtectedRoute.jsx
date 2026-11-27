import React, { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import AuthContext from '../../context/AuthContext';
import BrandedLoader from '../feedback/BrandedLoader';

const ProtectedRoute = ({ children, adminOnly = false }) => {
  const { user, loading, sessionExpired } = useContext(AuthContext);

  if (loading) {
    return <BrandedLoader message="Checking authorization..." />;
  }

  if (!user) {
    if (sessionExpired) {
      return null;
    }
    return <Navigate to="/login" replace />;
  }

  if (adminOnly && !user.isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
