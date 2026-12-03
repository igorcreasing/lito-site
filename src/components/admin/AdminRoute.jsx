import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import Loader from '@/components/ds/Loader';

// Bloqueia a área /admin para quem não é ADMIN. O banco também recusa escritas de não-admins (regras de acesso).
export default function AdminRoute() {
  const { user, isLoadingAuth } = useAuth();
  if (isLoadingAuth) return <Loader label="Verificando permissões..." />;
  if (user?.role !== 'admin') return <Navigate to="/" replace />;
  return <Outlet />;
}