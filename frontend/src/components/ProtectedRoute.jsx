import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.jsx';

export function ProtectedRoute({ children, requireOrg = true }) {
  const { user, organizations, loading, isSupabaseConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="flex flex-col items-center gap-3 text-ink-muted">
          <Loader2 className="w-7 h-7 animate-spin text-brand" />
          <p className="text-sm font-medium">Loading Thakura workspace...</p>
        </div>
      </div>
    );
  }

  if (!isSupabaseConfigured || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireOrg && organizations.length === 0) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
}
