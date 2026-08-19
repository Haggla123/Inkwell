import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { usersApi } from '../api';
import { toast } from 'sonner';
import { Feather, ArrowLeft, Send, CheckCircle, Clock, XCircle } from 'lucide-react';

export default function ApplyWriter() {
  const navigate = useNavigate();
  const [existingApp, setExistingApp] = useState(null);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    usersApi.getApplicationStatus()
      .then(res => setExistingApp(res.data))
      .catch(() => toast.error('Could not verify application status'))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (reason.length < 50) return toast.error('Please provide a bit more detail (min 50 chars)');
    
    setSubmitting(true);
    try {
      await usersApi.applyWriter(reason);
      setSuccess(true);
      toast.success('Application submitted!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to submit application');
    } finally { setSubmitting(false); }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-8 h-8 border-4 border-[var(--accent)]/20 border-t-[var(--accent)] rounded-full animate-spin" />
    </div>
  );

  if (success || existingApp) {
    const status = success ? 'pending' : existingApp?.status;
    const isPending = status === 'pending';
    const isApproved = status === 'approved';
    const isRejected = status === 'rejected';

    return (
      <div className="max-w-2xl mx-auto py-20 px-6 text-center animate-scale-in">
        <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-8 ${
          isApproved ? 'bg-green-500/10 text-green-500' :
          isRejected ? 'bg-red-500/10 text-red-500' :
          'bg-orange-500/10 text-orange-500'
        }`}>
          {isApproved ? <CheckCircle size={40} /> :
           isRejected ? <XCircle size={40} /> :
           <Clock size={40} />}
        </div>

        <h1 className="font-display text-4xl font-bold mb-4">
          {isApproved ? 'You are a Writer!' :
           isRejected ? 'Application Not Approved' :
           'Application Under Review'}
        </h1>

        <p className="text-lg leading-relaxed mb-10" style={{ color: 'var(--text-muted)' }}>
          {isApproved ? 'Your application was successful. You can now start writing and publishing stories from your dashboard.' :
           isRejected ? 'Thank you for your interest. Unfortunately, your application was not approved at this time. Our decision is final to ensure the highest quality of content on Inkwell.' :
           'Thank you for your interest in writing for Inkwell. Our team is currently reviewing your application. You\'ll receive a notification once a decision is made.'}
        </p>

        <Link to="/" className="btn btn-primary px-8">Return to Home</Link>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-12 px-6 animate-fade-in">
      <Link to="/" className="inline-flex items-center gap-2 text-xs font-medium hover:opacity-70 transition-opacity mb-10" style={{ color: 'var(--text-muted)' }}>
        <ArrowLeft size={14} /> Back to Home
      </Link>

      <div className="flex items-center gap-4 mb-8">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'var(--accent)' }}>
          <Feather size={24} className="text-white" />
        </div>
        <div>
          <h1 className="font-display text-3xl font-bold">Become a Writer</h1>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>Share your expertise with our global community.</p>
        </div>
      </div>

      <div className="card space-y-8 p-8">
        <div className="prose-ink text-sm">
          <p>Writers at Inkwell have the ability to publish stories, build a following, and potentially earn from their content. We're looking for passionate individuals who can contribute high-quality, engaging, and original work.</p>
          <ul className="list-disc list-inside space-y-2 mt-4 opacity-80">
            <li>Access to our powerful Markdown editor</li>
            <li>Detailed analytics for your stories</li>
            <li>Build and manage your subscriber base</li>
            <li>Early access to new features</li>
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="label text-base font-bold mb-3">Why do you want to write for Inkwell?</label>
            <textarea
              className="input min-h-[160px] py-4 text-base"
              placeholder="Tell us about your background, the topics you want to cover, and why you'd be a great addition to our writing community..."
              value={reason}
              onChange={e => setReason(e.target.value)}
              required
            />
            <div className="flex justify-between mt-2">
              <span className="text-xs" style={{ color: reason.length < 50 ? 'var(--red)' : 'var(--text-dim)' }}>
                {reason.length} / 50 characters min
              </span>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3.5 text-base font-bold">
            {submitting ? <span className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" /> : <><Send size={18} /> Submit Application</>}
          </button>
        </form>
      </div>
    </div>
  );
}
