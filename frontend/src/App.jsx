import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import CreateRide from './pages/CreateRide';
import LiveTrips from './pages/LiveTrips';
import Admin from './pages/Admin';
import { useAuth } from './context/AuthContext';

function AppRoutes() {
  const { user, loading } = useAuth();

  // Show full-screen splash while auth state is being restored from token
  if (loading) {
    return (
      <div className="splash-screen">
        <div className="splash-logo">🌿</div>
        <div className="splash-spinner" />
        <p>Loading Eco-Share...</p>
      </div>
    );
  }

  return (
    <>
      {user && <Navbar />}
      <main className={user ? 'main-with-nav' : ''}>
        <Routes>
          <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Register />} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/create-ride" element={<ProtectedRoute><CreateRide /></ProtectedRoute>} />
          <Route path="/live-trips" element={<ProtectedRoute><LiveTrips /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute adminOnly><Admin /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}

function NotFound() {
  return (
    <div className="not-found">
      <div className="nf-emoji">🛣️</div>
      <h2>404 — Road Not Found</h2>
      <p>Looks like this route doesn't exist.</p>
      <a href="/dashboard" className="btn-primary">Back to Dashboard</a>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3500,
            style: {
              background: '#1e2435',
              color: '#e2e8f0',
              border: '1px solid #2d3748',
              borderRadius: '12px',
              fontSize: '14px',
            },
            success: { iconTheme: { primary: '#48bb78', secondary: '#1e2435' } },
            error: { iconTheme: { primary: '#fc8181', secondary: '#1e2435' } },
          }}
        />
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
