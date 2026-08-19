import { useState } from 'react';
import { authApi, uploadImage } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { Camera, Save, Lock, User } from 'lucide-react';
import { avatar } from '../lib/utils';

export default function Settings() {
  const { user, updateUser } = useAuth();
  const [tab, setTab] = useState('profile');

  const [form, setForm] = useState({
    displayName: user?.displayName || '',
    bio: user?.bio || '',
    photoURL: user?.photoURL || '',
    twitter: user?.socialLinks?.twitter || '',
    website: user?.socialLinks?.website || '',
  });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  const setPw = (k) => (e) => setPwForm(f => ({ ...f, [k]: e.target.value }));

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast.error('Max 2MB'); return; }
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setForm(f => ({ ...f, photoURL: url }));
      toast.success('Photo uploaded');
    } catch { toast.error('Upload failed'); }
    finally { setUploading(false); }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authApi.updateProfile({
        displayName: form.displayName,
        bio: form.bio,
        photoURL: form.photoURL,
        socialLinks: { twitter: form.twitter, website: form.website },
      });
      updateUser(res.data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally { setSaving(false); }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirm) { toast.error('Passwords do not match'); return; }
    if (pwForm.newPassword.length < 6) { toast.error('Min 6 characters'); return; }
    setSaving(true);
    try {
      await authApi.changePassword({ currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword });
      toast.success('Password changed!');
      setPwForm({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setSaving(false); }
  };

  return (
    <div className="max-w-xl mx-auto py-12 px-4 animate-fade-in">
      <h1 className="font-serif text-3xl font-bold mb-8">Settings</h1>

      {/* Tabs */}
      <div className="flex gap-1 mb-8 p-1 rounded-xl w-fit" style={{ background: 'var(--surface2)' }}>
        {[{ id: 'profile', icon: <User size={14} />, label: 'Profile' },
          { id: 'password', icon: <Lock size={14} />, label: 'Password' }
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className="flex items-center gap-1.5 px-5 py-2 text-sm font-medium rounded-lg transition-all"
            style={{
              background: tab === t.id ? 'var(--surface)' : 'transparent',
              color: tab === t.id ? 'var(--text)' : 'var(--text-muted)',
              boxShadow: tab === t.id ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            }}>
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {tab === 'profile' && (
        <form onSubmit={saveProfile} className="card space-y-5">
          {/* Avatar upload */}
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="w-20 h-20 rounded-full flex items-center justify-center font-bold text-2xl text-white"
                style={{ background: 'var(--accent)' }}>
                {form.photoURL
                  ? <img src={form.photoURL} alt="" className="w-20 h-20 rounded-full object-cover" />
                  : avatar(form.displayName || 'U')}
              </div>
              <label className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center cursor-pointer"
                style={{ background: 'var(--accent)' }}>
                <Camera size={13} className="text-white" />
                <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} disabled={uploading} />
              </label>
            </div>
            <div>
              <p className="font-medium text-sm">{user?.displayName}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{user?.email}</p>
              <p className="text-xs mt-0.5 capitalize" style={{ color: 'var(--accent)' }}>{user?.role}</p>
            </div>
          </div>

          <hr className="divider" />

          <div>
            <label className="label">Display Name</label>
            <input className="input" value={form.displayName} onChange={set('displayName')} required />
          </div>
          <div>
            <label className="label">Bio <span style={{ color: 'var(--text-muted)' }}>(max 300 chars)</span></label>
            <textarea className="input resize-none" rows={3} maxLength={300}
              placeholder="Tell readers about yourself…"
              value={form.bio} onChange={set('bio')} />
            <p className="text-xs mt-1 text-right" style={{ color: 'var(--text-muted)' }}>
              {form.bio.length}/300
            </p>
          </div>

          <hr className="divider" />

          <div>
            <label className="label">Twitter username</label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm" style={{ color: 'var(--text-muted)' }}>@</span>
              <input className="input pl-7" placeholder="username" value={form.twitter} onChange={set('twitter')} />
            </div>
          </div>
          <div>
            <label className="label">Website</label>
            <input className="input" placeholder="https://yoursite.com" value={form.website} onChange={set('website')} />
          </div>

          <button type="submit" disabled={saving} className="btn btn-primary w-full mt-2">
            {saving
              ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              : <><Save size={15} /> Save changes</>}
          </button>
        </form>
      )}

      {tab === 'password' && (
        <form onSubmit={changePassword} className="card space-y-5">
          <div>
            <label className="label">Current password</label>
            <input type="password" className="input" required
              value={pwForm.currentPassword} onChange={setPw('currentPassword')} />
          </div>
          <div>
            <label className="label">New password</label>
            <input type="password" className="input" required minLength={6}
              value={pwForm.newPassword} onChange={setPw('newPassword')} />
          </div>
          <div>
            <label className="label">Confirm new password</label>
            <input type="password" className="input" required
              value={pwForm.confirm} onChange={setPw('confirm')} />
          </div>
          <button type="submit" disabled={saving} className="btn btn-primary w-full">
            {saving
              ? <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
              : <><Lock size={15} /> Change password</>}
          </button>
        </form>
      )}
    </div>
  );
}
