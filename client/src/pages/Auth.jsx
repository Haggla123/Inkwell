import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { Eye, EyeOff, ArrowRight, Feather } from 'lucide-react';

export default function Auth() {
  const [params] = useSearchParams();
  const [mode, setMode] = useState(params.get('mode') === 'register' ? 'register' : 'login');
  const [form, setForm] = useState({ displayName: '', email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login, isAdmin, isWriter } = useAuth();
  const navigate = useNavigate();

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = mode === 'login'
        ? await authApi.login({ email: form.email, password: form.password })
        : await authApi.register(form);
      login(res.data);
      toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!');
      // Writers and admins go straight to their dashboard
      const role = res.data.user?.role;
      if (role === 'admin' || role === 'writer') {
        navigate('/dashboard');
      } else {
        navigate('/');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Something went wrong');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--bg)' }}>
      {/* Left decorative panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col items-center justify-center p-16 relative overflow-hidden"
        style={{ background: 'var(--surface)', borderRight: '1px solid var(--border)' }}>
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'radial-gradient(circle at 30% 50%, var(--accent) 0%, transparent 60%)' }} />
        <div className="relative z-10 max-w-md">
          <div className="w-14 h-14 rounded-2xl flex items-center justify-center mb-8"
            style={{ background: 'var(--accent)' }}>
            <Feather size={26} className="text-white" />
          </div>
          <h1 className="font-display text-5xl font-bold leading-tight mb-6" style={{ color: 'var(--text)' }}>
            Where ideas<br />find their<br /><span style={{ color: 'var(--accent)' }}>voice.</span>
          </h1>
          <p style={{ color: 'var(--text-muted)' }} className="text-base leading-relaxed">
            Inkwell is a place for thoughtful writing and genuine discourse. Share your expertise, read brilliant minds, connect with curious readers.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-6">
            {[['10k+', 'Stories'], ['500+', 'Writers'], ['50k+', 'Readers']].map(([n, l]) => (
              <div key={l}>
                <p className="font-display text-2xl font-bold" style={{ color: 'var(--text)' }}>{n}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{l}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm animate-slide-up">
          <Link to="/" className="flex items-center gap-2 mb-10">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white"
              style={{ background: 'var(--accent)' }}>I</div>
            <span className="font-display font-bold" style={{ color: 'var(--text)' }}>Inkwell</span>
          </Link>

          <h2 className="font-display text-2xl font-bold mb-1">
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </h2>
          <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
            {mode === 'login' ? 'Welcome back. Good to see you.' : 'Join thousands of writers and readers.'}
          </p>

          {/* Tab switch */}
          <div className="flex gap-1 mb-8 p-1 rounded-xl" style={{ background: 'var(--surface2)' }}>
            {['login', 'register'].map(m => (
              <button key={m} onClick={() => setMode(m)}
                className="flex-1 py-2 text-sm font-medium rounded-lg transition-all"
                style={{
                  background: mode === m ? 'var(--surface3)' : 'transparent',
                  color: mode === m ? 'var(--text)' : 'var(--text-muted)',
                }}>
                {m === 'login' ? 'Sign In' : 'Sign Up'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="label">Full Name</label>
                <input className="input" placeholder="Your name" value={form.displayName}
                  onChange={set('displayName')} required />
              </div>
            )}
            <div>
              <label className="label">Email</label>
              <input type="email" className="input" placeholder="you@example.com"
                value={form.email} onChange={set('email')} required />
            </div>
            <div>
              <div className="flex items-center justify-between">
                <label className="label">Password</label>
                {mode === 'login' && (
                  <Link to="/forgot-password" size="sm" className="text-xs font-medium hover:underline mb-1 px-1" style={{ color: 'var(--accent)' }}>
                    Forgot?
                  </Link>
                )}
              </div>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} className="input pr-10"
                  placeholder={mode === 'register' ? 'Min 6 characters' : 'Your password'}
                  value={form.password} onChange={set('password')} required />
                <button type="button" onClick={() => setShowPw(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 transition-opacity hover:opacity-70"
                  style={{ color: 'var(--text-muted)' }}>
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary w-full py-2.5 mt-2 text-sm">
              {loading
                ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                : <>{mode === 'login' ? 'Continue' : 'Create Account'} <ArrowRight size={14} /></>}
            </button>
          </form>

          <p className="text-center text-sm mt-6" style={{ color: 'var(--text-muted)' }}>
            {mode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
              className="font-medium hover:opacity-80 transition-opacity" style={{ color: 'var(--accent)' }}>
              {mode === 'login' ? 'Sign up' : 'Sign in'}
            </button>
          </p>

          <p className="text-center text-xs mt-8" style={{ color: 'var(--text-dim)' }}>
            By continuing you agree to our <Link to="/terms" className="hover:underline" style={{ color: 'var(--text-muted)' }}>Terms</Link> and{' '}
            <Link to="/privacy" className="hover:underline" style={{ color: 'var(--text-muted)' }}>Privacy Policy</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
