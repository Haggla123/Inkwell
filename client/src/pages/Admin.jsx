import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import {
  Users, FileText, Eye, TrendingUp, Shield, Ban, CheckCircle,
  Trash2, ExternalLink, UserCog, Mail, Clock, XCircle, Check, Flag,
} from 'lucide-react';
import { fmtDate, avatar } from '../lib/utils';

const ROLE_COLORS = {
  admin:  { bg: '#fde8e8', color: '#c53030' },
  writer: { bg: '#e9d8fd', color: '#6b21a8' },
  reader: { bg: 'var(--surface2)', color: 'var(--text-muted)' },
};

export default function Admin() {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [apps, setApps] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requestSubTab, setRequestSubTab] = useState('applications');

  useEffect(() => {
    if (!isAdmin) return;
    Promise.all([
      adminApi.stats(),
      adminApi.users(),
      adminApi.posts(),
      adminApi.applications(),
      adminApi.reports(),
    ]).then(([s, u, p, a, r]) => {
      setStats(s.data);
      setUsers(u.data);
      setPosts(p.data);
      setApps(a.data);
      setReports(r.data);
    }).catch(() => toast.error('Failed to load admin data'))
      .finally(() => setLoading(false));
  }, [isAdmin]);

  const handleAppStatus = async (id, status) => {
    try {
      await adminApi.updateApplication(id, status);
      setApps(prev => prev.map(a => a._id === id ? { ...a, status } : a));
      if (status === 'approved') {
        const approvedApp = apps.find(a => a._id === id);
        if (approvedApp) {
          setUsers(prev => prev.map(u => u._id === approvedApp.user?._id ? { ...u, role: 'writer' } : u));
        }
      }
      toast.success(`Application ${status}`);
    } catch { toast.error('Failed to update application'); }
  };

  const handleReportStatus = async (id, status) => {
    try {
      await adminApi.updateReport(id, status);
      setReports(prev => prev.map(r => r._id === id ? { ...r, status } : r));
      toast.success(`Report ${status}`);
    } catch { toast.error('Failed to update report'); }
  };

  const handleRoleChange = async (uid, role) => {
    try {
      await adminApi.updateRole(uid, role);
      setUsers(prev => prev.map(u => u._id === uid ? { ...u, role } : u));
      toast.success(`Role updated to ${role}`);
    } catch { toast.error('Failed to update role'); }
  };

  const handleBan = async (uid) => {
    try {
      const res = await adminApi.banUser(uid);
      setUsers(prev => prev.map(u => u._id === uid ? { ...u, isBanned: res.data.isBanned } : u));
      toast.success(res.data.isBanned ? 'User banned' : 'User unbanned');
    } catch { toast.error('Failed'); }
  };

  const handleDeletePost = async (id) => {
    if (!window.confirm('Delete this post as admin?')) return;
    try {
      await adminApi.deletePost(id);
      setPosts(prev => prev.filter(p => p._id !== id));
      toast.success('Post deleted');
    } catch { toast.error('Failed'); }
  };

  if (!isAdmin) return (
    <div className="text-center py-24">
      <Shield size={40} className="mx-auto mb-3" style={{ color: 'var(--border)' }} />
      <h2 className="font-serif text-2xl font-bold">Admin access required</h2>
    </div>
  );

  const TABS = ['overview', 'users', 'posts', 'requests'];

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 animate-fade-in">
      <div className="flex items-center gap-3 mb-8">
        <Shield size={22} style={{ color: 'var(--accent)' }} />
        <h1 className="font-serif text-3xl font-bold">Admin Panel</h1>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 mb-8 p-1 rounded-xl w-fit"
        style={{ background: 'var(--surface2)' }}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className="px-5 py-2 text-sm font-medium capitalize rounded-lg transition-all"
            style={{
              background: tab === t ? 'var(--surface)' : 'transparent',
              color: tab === t ? 'var(--text)' : 'var(--text-muted)',
              boxShadow: tab === t ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
            }}>
            {t}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="space-y-8">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[1,2,3,4].map(i => <div key={i} className="skeleton h-24 rounded-xl" />)}
            </div>
          ) : stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Users',   value: stats.totalUsers,     icon: Users,     color: '#6366f1' },
                { label: 'Total Posts',   value: stats.totalPosts,     icon: FileText,  color: '#059669' },
                { label: 'Published',     value: stats.publishedPosts, icon: TrendingUp,color: '#d97706' },
                { label: 'Total Views',   value: stats.totalViews,     icon: Eye,       color: '#e53e3e' },
              ].map(s => (
                <div key={s.label} className="card flex items-center gap-4 py-5">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: s.color + '18' }}>
                    <s.icon size={18} style={{ color: s.color }} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold font-serif">{s.value?.toLocaleString()}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <div className="card">
            <h2 className="font-semibold mb-4">Recent Users</h2>
            <div className="space-y-3">
              {users.slice(0, 5).map(u => (
                <div key={u._id} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                      style={{ background: 'var(--accent)' }}>
                      {u.photoURL ? <img src={u.photoURL} alt="" className="w-8 h-8 rounded-full object-cover" /> : avatar(u.displayName)}
                    </div>
                    <div>
                      <p className="text-sm font-medium">{u.displayName}</p>
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{u.email}</p>
                    </div>
                  </div>
                  <span className="badge capitalize text-xs" style={ROLE_COLORS[u.role]}>{u.role}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setTab('users')} className="text-sm mt-4 font-medium"
              style={{ color: 'var(--accent)' }}>
              View all users →
            </button>
          </div>
        </div>
      )}

      {/* Users */}
      {tab === 'users' && (
        <div className="card p-0 overflow-hidden">
          <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="font-semibold">{users.length} Users</h2>
          </div>
          {loading ? (
            <div className="p-8 space-y-4">
              {[1,2,3,4].map(i => <div key={i} className="skeleton h-12 rounded-lg" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead style={{ background: 'var(--surface2)' }}>
                  <tr>
                    {['User', 'Role', 'Status', 'Joined', 'Actions'].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--text-muted)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map((u, i) => (
                    <tr key={u._id}
                      style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                            style={{ background: 'var(--accent)' }}>
                            {u.photoURL ? <img src={u.photoURL} alt="" className="w-8 h-8 rounded-full object-cover" /> : avatar(u.displayName)}
                          </div>
                          <div>
                            <p className="font-medium text-sm">{u.displayName}</p>
                            <p className="text-xs truncate max-w-xs" style={{ color: 'var(--text-muted)' }}>{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <select
                          value={u.role}
                          onChange={e => handleRoleChange(u._id, e.target.value)}
                          className="input text-xs py-1 px-2 w-28"
                          style={{ background: 'var(--surface)', fontSize: '0.75rem' }}>
                          <option value="reader">Reader</option>
                          <option value="writer">Writer</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="px-5 py-3">
                        <span className="badge text-xs"
                          style={u.isBanned
                            ? { background: '#fee2e2', color: '#b91c1c' }
                            : { background: '#d1fae5', color: '#065f46' }}>
                          {u.isBanned ? 'Banned' : 'Active'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                        {fmtDate(u.createdAt, 'MMM d, yyyy')}
                      </td>
                      <td className="px-5 py-3">
                        <button onClick={() => handleBan(u._id)}
                          className={`btn btn-ghost p-1.5 text-xs ${u.isBanned ? 'text-green-600' : 'text-red-500'}`}
                          title={u.isBanned ? 'Unban' : 'Ban'}>
                          {u.isBanned ? <CheckCircle size={15} /> : <Ban size={15} />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Posts */}
      {tab === 'posts' && (
        <div className="card p-0 overflow-hidden">
          <div className="px-5 py-4" style={{ borderBottom: '1px solid var(--border)' }}>
            <h2 className="font-semibold">{posts.length} Posts</h2>
          </div>
          {loading ? (
            <div className="p-8 space-y-3">
              {[1,2,3,4].map(i => <div key={i} className="skeleton h-10 rounded-xl" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead style={{ background: 'var(--surface2)' }}>
                  <tr>
                    {['Title', 'Author', 'Status', 'Views', 'Date', ''].map(h => (
                      <th key={h} className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--text-muted)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {posts.map((p, i) => (
                    <tr key={p._id}
                      style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}>
                      <td className="px-5 py-3 max-w-xs">
                        <p className="font-medium truncate">{p.title}</p>
                      </td>
                      <td className="px-5 py-3 text-sm" style={{ color: 'var(--text-muted)' }}>
                        {p.authorName}
                      </td>
                      <td className="px-5 py-3">
                        <span className="badge capitalize text-xs">{p.status}</span>
                      </td>
                      <td className="px-5 py-3" style={{ color: 'var(--text-muted)' }}>
                        {p.views || 0}
                      </td>
                      <td className="px-5 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                        {fmtDate(p.createdAt, 'MMM d, yyyy')}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <Link to={`/post/${p._id}`} className="btn btn-ghost p-1.5">
                            <ExternalLink size={13} />
                          </Link>
                          <button onClick={() => handleDeletePost(p._id)}
                            className="btn btn-ghost p-1.5 text-red-500">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

|      {/* Requests (Moderation) */}
      {tab === 'requests' && (
        <div className="card p-0 overflow-hidden">
          <div className="px-5 py-4 border-b flex items-center justify-between flex-wrap gap-4" style={{ borderColor: 'var(--border)' }}>
            <div className="flex gap-4">
              <button 
                onClick={() => setRequestSubTab('applications')}
                className={`text-sm font-semibold pb-1 transition-all border-b-2 ${requestSubTab === 'applications' ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-muted)]'}`}>
                Writer Applications ({apps.filter(a => a.status === 'pending').length})
              </button>
              <button 
                onClick={() => setRequestSubTab('reports')}
                className={`text-sm font-semibold pb-1 transition-all border-b-2 ${requestSubTab === 'reports' ? 'border-[var(--accent)] text-[var(--accent)]' : 'border-transparent text-[var(--text-muted)]'}`}>
                Content Reports ({reports.filter(r => r.status === 'pending').length})
              </button>
            </div>
          </div>
          
          {loading ? (
            <div className="p-8 space-y-4">
              {[1,2,3].map(i => <div key={i} className="skeleton h-20 rounded-xl" />)}
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
              {requestSubTab === 'applications' && (
                apps.length === 0 ? (
                  <div className="text-center py-20">
                    <Check size={40} className="mx-auto mb-3 opacity-20" />
                    <p style={{ color: 'var(--text-muted)' }}>No applications to review</p>
                  </div>
                ) : apps.map(a => (
                  <div key={a._id} className="p-5 flex flex-col md:flex-row gap-5 items-start">
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shrink-0"
                        style={{ background: 'var(--accent)' }}>
                        {a.user?.photoURL ? <img src={a.user.photoURL} alt="" className="w-10 h-10 rounded-full object-cover" /> : avatar(a.user?.displayName)}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{a.user?.displayName}</p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{a.user?.email}</p>
                      </div>
                    </div>
                    <div className="flex-1 bg-[var(--surface2)] p-4 rounded-xl">
                      <p className="text-xs font-bold uppercase tracking-wider mb-2 opacity-50">Reason for applying</p>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{a.reason}</p>
                      <p className="text-[10px] mt-3 opacity-50">Applied {fmtDate(a.createdAt)}</p>
                    </div>
                    <div className="shrink-0 space-y-2 w-full md:w-32">
                      {a.status === 'pending' ? (
                        <>
                          <button onClick={() => handleAppStatus(a._id, 'approved')}
                            className="btn btn-primary w-full text-xs py-2">
                            <Check size={14} /> Approve
                          </button>
                          <button onClick={() => handleAppStatus(a._id, 'rejected')}
                            className="btn btn-ghost w-full text-xs py-2 text-red-500">
                            <XCircle size={14} /> Reject
                          </button>
                        </>
                      ) : (
                        <div className="text-center p-2 rounded-lg text-[10px] font-bold uppercase tracking-widest"
                          style={a.status === 'approved' 
                            ? { background: '#d1fae5', color: '#065f46' }
                            : { background: '#fee2e2', color: '#b91c1c' }}>
                          {a.status}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}

              {requestSubTab === 'reports' && (
                reports.length === 0 ? (
                  <div className="text-center py-20">
                    <Flag size={40} className="mx-auto mb-3 opacity-20" />
                    <p style={{ color: 'var(--text-muted)' }}>No reports to review</p>
                  </div>
                ) : reports.map(r => (
                  <div key={r._id} className="p-5 flex flex-col md:flex-row gap-5 items-start">
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white shrink-0"
                        style={{ background: 'var(--surface2)', color: 'var(--text-muted)' }}>
                        {r.reporter?.photoURL ? <img src={r.reporter.photoURL} alt="" className="w-10 h-10 rounded-full object-cover" /> : avatar(r.reporter?.displayName)}
                      </div>
                      <div>
                        <p className="font-semibold text-sm">{r.reporter?.displayName}</p>
                        <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>Reporter</p>
                      </div>
                    </div>
                    <div className="flex-1 bg-[var(--surface2)] p-4 rounded-xl">
                      <div className="flex items-center justify-between mb-2">
                        <p className="text-xs font-bold uppercase tracking-wider opacity-50">Violation Report</p>
                        <Link to={`/post/${r.post?._id}`} className="text-xs font-bold flex items-center gap-1 hover:underline" style={{ color: 'var(--accent)' }}>
                          View Post <ExternalLink size={10} />
                        </Link>
                      </div>
                      <p className="text-sm italic mb-3 font-medium">"{r.post?.title}"</p>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{r.reason}</p>
                      <p className="text-[10px] mt-3 opacity-50">Reported {fmtDate(r.createdAt)}</p>
                    </div>
                    <div className="shrink-0 space-y-2 w-full md:w-32">
                      {r.status === 'pending' ? (
                        <>
                          <button onClick={() => handleReportStatus(r._id, 'resolved')}
                            className="btn btn-primary w-full text-xs py-2">
                            <Check size={14} /> Resolve
                          </button>
                          <button onClick={() => handleReportStatus(r._id, 'dismissed')}
                            className="btn btn-ghost w-full text-xs py-2 text-red-500">
                            <XCircle size={14} /> Dismiss
                          </button>
                        </>
                      ) : (
                        <div className="text-center p-2 rounded-lg text-[10px] font-bold uppercase tracking-widest"
                          style={r.status === 'resolved' 
                            ? { background: '#d1fae5', color: '#065f46' }
                            : { background: '#fee2e2', color: '#b91c1c' }}>
                          {r.status}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
