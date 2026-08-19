import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { authApi } from '../api';
import { toast } from 'sonner';
import { Lock, Eye, EyeOff, CheckCircle } from 'lucide-react';

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) return toast.error('Passwords do not match');
    if (password.length < 6) return toast.error('Password must be at least 6 characters');
    
    setLoading(true);
    try {
      await authApi.resetPassword(token, password);
      setSuccess(true);
      toast.success('Password reset successfully');
      setTimeout(() => navigate('/auth'), 3000);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to reset password');
    } finally { setLoading(false); }
  };

  if (success) return (
    <div className="min-h-[80vh] flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center animate-scale-in">
        <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-6">
          <CheckCircle className="text-green-500" size={32} />
        </div>
        <h2 className="text-2xl font-display font-bold mb-4">Password reset complete</h2>
        <p className="text-sm leading-relaxed mb-8" style={{ color: 'var(--text-muted)' }}>
          Your password has been changed successfully. You will be redirected to the sign in page in a few seconds.
        </p>
        <button onClick={() => navigate('/auth')} className="btn btn-primary w-full py-2.5">Sign In Now</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-[80vh] flex items-center justify-center p-6">
      <div className="max-w-sm w-full animate-slide-up">
        <h2 className="font-display text-2xl font-bold mb-2">Reset password</h2>
        <p className="text-sm mb-8" style={{ color: 'var(--text-muted)' }}>
          Please enter your new password below.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">New Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-dim)]" size={15} />
              <input type={showPw ? 'text' : 'password'} className="input pl-10 pr-10" placeholder="Minimum 6 characters"
                value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-dim)]">
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <div>
            <label className="label">Confirm New Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-dim)]" size={15} />
              <input type={showPw ? 'text' : 'password'} className="input pl-10" placeholder="Repeat new password"
                value={confirm} onChange={e => setConfirm(e.target.value)} required />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary w-full py-2.5 mt-2">
            {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Reset Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
