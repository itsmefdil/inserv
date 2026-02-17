import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ConnectionWarning from './components/common/ConnectionWarning';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { authService } from './services/auth';
import Layout from './components/common/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import ServerList from './pages/ServerList';
import ServerDetail from './pages/ServerDetail';
import ServerForm from './pages/ServerForm';
import ServicesPage from './pages/ServicesPage';
// SSHPage is now imported in Layout for persistence
import SSHPlaceholder from './components/common/SSHPlaceholder';
import './index.css';

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  if (authService.isAuthenticated()) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}


export default function App() {
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => {
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);

    window.addEventListener('backend-offline', handleOffline);
    window.addEventListener('backend-online', handleOnline);

    return () => {
      window.removeEventListener('backend-offline', handleOffline);
      window.removeEventListener('backend-online', handleOnline);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      {isOffline && <ConnectionWarning />}
      <BrowserRouter>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />

          {/* Protected routes */}
          <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            <Route index element={<Dashboard />} />
            <Route path="servers" element={<ServerList />} />
            <Route path="servers/new" element={<ServerForm />} />
            <Route path="servers/:id" element={<ServerDetail />} />
            <Route path="servers/:id/edit" element={<ServerForm />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="ssh" element={<SSHPlaceholder />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
