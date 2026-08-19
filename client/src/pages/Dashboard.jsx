import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { postsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import {
  Plus, Edit2, Trash2, Eye, BarChart3, Users, Heart,
  FileText, ExternalLink, LayoutDashboard, BookOpen,
  Settings, Bookmark, TrendingUp, PenSquare, Clock,
} from 'lucide-react';
import { fmtDate, timeAgo } from '../lib/utils';

const STATUS_BADGE = {
  published: 'badge-green',
  draft:     'badge-yellow',
  scheduled: 'badge-accent',
};

export default function Dashboard() {
  const { user, isWriter, isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('all');
  const [deleting, setDeleting] = useState(null);
  const [sidebarSection, setSidebarSection] = useState('posts');

  useEffect(() => {
    if (user && user.role === 'reader') {
      navigate('/apply-writer');
    }
  }, [user, navigate]);

  useEffect(() => {
    postsApi.myPosts()
      .then(res => setPosts(res.data))
      .catch(() => toast.error('Failed to load posts'))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this post permanently?')) return;
    setDeleting(id);
    try {
      await postsApi.delete(id);
      setPosts(prev => prev.filter(p => p._id !== id));
      toast.success('Post deleted');
    } catch { toast.error('Failed'); }
    finally { setDeleting(null); }
  };

  const filtered = tab === 'all' ? posts : posts.filter(p => p.status === tab);

  const stats = [
    { label: 'Total Views', value: posts.reduce((a, p) => a + (p.views || 0), 0).toLocaleString(), icon: Eye, color: 'var(--accent)' },
    { label: 'Total Likes', value: posts.reduce((a, p) => a + (p.likesCount || 0), 0).toLocaleString(), icon: Heart, color: 'var(--red)' },
    { label: 'Published',   value: posts.filter(p => p.status === 'published').length, icon: FileText, color: 'var(--green)' },
    { label: 'Drafts',      value: posts.filter(p => p.status === 'draft').length,     icon: BookOpen, color: 'var(--yellow)' },
  ];

  const navItems = [
    { id: 'posts',    icon: <LayoutDashboard size={15} />, label: 'Posts' },
    { id: 'stats',    icon: <BarChart3 size={15} />,       label: 'Analytics' },
    { id: 'new',      icon: <PenSquare size={15} />,       label: 'New Post',  href: '/new-post' },
    { id: 'bookmarks',icon: <Bookmark size={15} />,        label: 'Bookmarks', href: '/bookmarks' },
    { id: 'settings', icon: <Settings size={15} />,        label: 'Settings',  href: '/settings' },
  ];

  return (
    <div className="flex min-h-screen" style={{ background: 'var(--bg)' }}>
      {/* Sidebar */}
      <aside className="w-56 shrink-0 hidden md:flex flex-col py-8 px-3"
        style={{ borderRight: '1px solid var(--border)', background: 'var(--surface)' }}>
        {/* User card */}
        <div className="px-3 mb-8">
          <Link to={`/profile/${user?._id}`} className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm text-white shrink-0"
              style={{ background: 'var(--accent)' }}>
              {user?.photoURL
                ? <img src={user.photoURL} alt="" className="w-9 h-9 rounded-xl object-cover" />
                : user?.displayName?.[0]?.toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>
                {user?.displayName}
              </p>
              <p className="text-xs capitalize" style={{ color: 'var(--accent)' }}>{user?.role}</p>
            </div>
          </Link>
        </div>

        {/* Nav */}
        <nav className="space-y-0.5 flex-1">
          {navItems.map(item => (
            item.href ? (
              <Link key={item.id} to={item.href} className="sidebar-item">
                {item.icon} {item.label}
              </Link>
            ) : (
              <button key={item.id}
                onClick={() => setSidebarSection(item.id)}
                className={`sidebar-item w-full text-left ${sidebarSection === item.id ? 'active' : ''}`}>
                {item.icon} {item.label}
              </button>
            )
          ))}
          {isAdmin && (
            <Link to="/admin" className="sidebar-item" style={{ color: 'var(--red)', marginTop: '1rem' }}>
              <BarChart3 size={15} /> Admin Panel
            </Link>
          )}
        </nav>

        {/* Bottom write CTA */}
        {isWriter && (
          <div className="px-2 mt-6">
            <Link to="/new-post" className="btn btn-primary w-full text-xs py-2.5">
              <Plus size={14} /> New Post
            </Link>
          </div>
        )}
      </aside>

      {/* Main content */}
      <main className="flex-1 min-w-0 py-8 px-6 max-w-4xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-bold">
              {sidebarSection === 'stats' ? 'Analytics' : 'My Posts'}
            </h1>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
          </div>
          {isWriter && (
            <Link to="/new-post" className="btn btn-primary text-xs md:hidden">
              <Plus size={13} /> Write
            </Link>
          )}
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {stats.map(s => (
            <div key={s.label} className="stat-card">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{s.label}</p>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background: s.color + '20' }}>
                  <s.icon size={13} style={{ color: s.color }} />
                </div>
              </div>
              <p className="font-display text-2xl font-bold" style={{ color: 'var(--text)' }}>{s.value}</p>
            </div>
          ))}
        </div>

        {/* Not a writer */}
        {!isWriter && (
          <div className="card text-center py-12">
            <TrendingUp size={36} className="mx-auto mb-4" style={{ color: 'var(--border2)' }} />
            <h3 className="font-display text-lg font-bold mb-2">Become a Writer</h3>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Ask an admin to upgrade your role to start publishing posts.
            </p>
          </div>
        )}

        {/* Posts section */}
        {isWriter && sidebarSection === 'posts' && (
          <div>
            {/* Status tabs */}
            <div className="flex gap-0.5 mb-4 p-0.5 rounded-lg w-fit"
              style={{ background: 'var(--surface)' }}>
              {['all', 'published', 'draft', 'scheduled'].map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className="px-4 py-1.5 text-xs font-semibold capitalize rounded-md transition-all"
                  style={{
                    background: tab === t ? 'var(--surface2)' : 'transparent',
                    color: tab === t ? 'var(--text)' : 'var(--text-muted)',
                  }}>
                  {t}
                  <span className="ml-1 opacity-50">
                    ({t === 'all' ? posts.length : posts.filter(p => p.status === t).length})
                  </span>
                </button>
              ))}
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1,2,3].map(i => <div key={i} className="skeleton h-16 rounded-xl" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="card text-center py-12">
                <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                  No {tab === 'all' ? '' : tab} posts yet.
                </p>
                <Link to="/new-post" className="btn btn-primary text-xs">
                  <Plus size={13} /> Write your first post
                </Link>
              </div>
            ) : (
              <div className="card p-0 overflow-hidden">
                {filtered.map((post, i) => (
                  <div key={post._id}
                    style={{ borderTop: i > 0 ? '1px solid var(--border)' : 'none' }}
                    className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-[var(--surface2)]">
                    {/* Cover */}
                    <div className="w-12 h-9 rounded-lg overflow-hidden shrink-0"
                      style={{ background: 'var(--surface2)' }}>
                      {post.coverImage && (
                        <img src={post.coverImage} alt="" className="w-full h-full object-cover" />
                      )}
                    </div>
                    {/* Title + meta */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate" style={{ color: 'var(--text)' }}>
                        {post.title}
                      </p>
                      <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                        <span className={`badge ${STATUS_BADGE[post.status] || ''}`}>{post.status}</span>
                        <span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-dim)' }}>
                          <Eye size={11} /> {post.views || 0}
                        </span>
                        <span className="text-xs flex items-center gap-1" style={{ color: 'var(--text-dim)' }}>
                          <Heart size={11} /> {post.likesCount || 0}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--text-dim)' }}>
                          {timeAgo(post.createdAt)}
                        </span>
                      </div>
                    </div>
                    {/* Actions */}
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <Link to={`/post/${post._id}`} className="btn btn-ghost p-1.5" title="View">
                        <ExternalLink size={13} />
                      </Link>
                      <Link to={`/edit/${post._id}`} className="btn btn-ghost p-1.5" title="Edit">
                        <Edit2 size={13} />
                      </Link>
                      <button onClick={() => handleDelete(post._id)}
                        disabled={deleting === post._id}
                        className="btn btn-danger p-1.5" title="Delete">
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Analytics section */}
        {sidebarSection === 'stats' && (
          <div className="card">
            <h3 className="font-display font-bold mb-6">Top Performing Posts</h3>
            {posts.length === 0 ? (
              <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>No posts yet</p>
            ) : (
              <div className="space-y-4">
                {[...posts].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5).map((post, i) => (
                  <div key={post._id} className="flex items-center gap-4">
                    <span className="font-display text-xl font-extrabold w-6 text-right shrink-0"
                      style={{ color: 'var(--border2)' }}>
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <Link to={`/post/${post._id}`}
                        className="text-sm font-semibold truncate block hover:opacity-80 transition-opacity"
                        style={{ color: 'var(--text)' }}>
                        {post.title}
                      </Link>
                      <div className="flex gap-3 mt-0.5">
                        <span className="text-xs" style={{ color: 'var(--text-dim)' }}>
                          <Eye size={10} className="inline mr-1" />{post.views || 0}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--text-dim)' }}>
                          <Heart size={10} className="inline mr-1" />{post.likesCount || 0}
                        </span>
                      </div>
                    </div>
                    <span className={`badge ${STATUS_BADGE[post.status] || ''}`}>{post.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
