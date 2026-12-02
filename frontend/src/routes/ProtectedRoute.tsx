import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDashboardPathForRoles, RoleName } from '../types';
import { Skeleton } from '../components/ui';

export function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: RoleName[];
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8">
        <Skeleton className="h-32 w-full max-w-md" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const authorized = user.roles.some((r) => allowedRoles.includes(r));
  if (!authorized) {
    return <Navigate to={getDashboardPathForRoles(user.roles)} replace />;
  }

  return <>{children}</>;
}
