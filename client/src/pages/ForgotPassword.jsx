import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../api';
import { toast } from 'sonner';
import { Mail, ArrowLeft, CheckCircle } from 'lucide-react';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.forgotPassword(email);
      setSent(true);
      toast.success('Reset link sent to your email');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send email');
    } finally { setLoading(false); }
  };

  if (sent) return (
    <div className="min-h-[80vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center animate-scale-in">
        <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="text-green-500" size={32} />
        </div>
        <h2 className="text-2xl font-display font-bold mb-4">Check your email</h2>
        <p className="text-sm leading-relaxed mb-8" style={{ color: 'var(--text-muted)' }}>
          We've sent a password reset link to <span className="font-semibold text-[var(--text)]">{email}</span>. 
          Please check your inbox (and spam folder) to continue.
        </p>
        <Link to="/auth" className="btn btn-primary w-full py-2.5">Back to Sign In</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6">
      <div className="max-w-sm w-full animate-slide-up">
        <Link to="/auth" className="inline-flex items-center gap-2 text-xs font-medium hover:opacity-70 transition-opacity mb-8" style={{ color: 'var(--text-muted)' }}>
          <ArrowLeft size={14} /> Back to Sign In
        </Link>
        
        <h2 className="font-display text-2xl font-bold mb-2">Forgot password?</h2>
        <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
          Enter your email and we'll send you a link to reset your password.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-dim)]" size={15} />
              <input type="email" className="input pl-10" placeholder="you@example.com"
                value={email} onChange={e => setEmail(e.target.value)} required />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary w-full py-2.5 mt-2">
            {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Send Reset Link'}
          </button>
        </form>
      </div>
    </div>
  );
}
