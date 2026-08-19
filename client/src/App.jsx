import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import Navbar from './components/Navbar';

import Home from './pages/Home';
import Auth from './pages/Auth';
import PostDetail from './pages/PostDetail';
import EditorPage from './pages/EditorPage';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Search from './pages/Search';
import Admin from './pages/Admin';
import Settings from './pages/Settings';
import ApplyWriter from './pages/ApplyWriter';
import Bookmarks from './pages/Bookmarks';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import { Terms, Privacy } from './pages/Legal';

function Layout() {
  const location = useLocation();
  // Editor gets a full-bleed layout without max-width
  const isEditor = location.pathname.startsWith('/new-post') || location.pathname.startsWith('/edit/');
  const isDashboard = location.pathname === '/dashboard';
  const isAuth = location.pathname === '/auth';
  const isPost = location.pathname.startsWith('/post/');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      {!isAuth && <Navbar />}
      <main className={isEditor || isDashboard || isAuth || isPost ? '' : 'max-w-6xl mx-auto px-4 sm:px-6'}>
        <Routes>
          {/* Public */}
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/post/:id" element={<PostDetail />} />
          <Route path="/profile/:id" element={<Profile />} />
          <Route path="/search" element={<Search />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />

          {/* Auth required */}
          <Route path="/dashboard" element={
            <ProtectedRoute><Dashboard /></ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute><Settings /></ProtectedRoute>
          } />
          <Route path="/apply-writer" element={
            <ProtectedRoute><ApplyWriter /></ProtectedRoute>
          } />
          <Route path="/bookmarks" element={
            <ProtectedRoute><Bookmarks /></ProtectedRoute>
          } />

          {/* Writer required */}
          <Route path="/new-post" element={
            <ProtectedRoute requireWriter><EditorPage /></ProtectedRoute>
          } />
          <Route path="/edit/:id" element={
            <ProtectedRoute><EditorPage /></ProtectedRoute>
          } />

          {/* Admin required */}
          <Route path="/admin" element={
            <ProtectedRoute requireAdmin><Admin /></ProtectedRoute>
          } />

          {/* 404 */}
          <Route path="*" element={
            <div className="text-center py-32">
              <h1 className="font-serif text-6xl font-black mb-4"
                style={{ color: 'var(--border)' }}>404</h1>
              <p className="text-lg mb-6" style={{ color: 'var(--text-muted)' }}>Page not found</p>
              <a href="/" className="btn btn-primary inline-flex">Go home</a>
            </div>
          } />
        </Routes>
      </main>

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            color: 'var(--text)',
            fontFamily: 'DM Sans, sans-serif',
            fontSize: '14px',
          },
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeProvider>
        <BrowserRouter>
          <Layout />
        </BrowserRouter>
      </ThemeProvider>
    </AuthProvider>
  );
}
