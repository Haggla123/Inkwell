import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { notificationsApi } from '../api';
import { Search, PenSquare, Menu, X, LayoutDashboard, Settings, LogOut, Shield, Bookmark, User, Moon, Sun, Bell, CheckCircle2, Sparkles } from 'lucide-react';
import { avatar, timeAgo } from '../lib/utils';

export default function Navbar() {
  const { user, logout, isAdmin, isWriter } = useAuth();
  const { dark, toggle } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const fetchNotifs = async () => {
    try {
      const [res, countRes] = await Promise.all([notificationsApi.list(), notificationsApi.unreadCount()]);
      setNotifications(res.data);
      setUnreadCount(countRes.data.unreadCount);
    } catch {}
  };

  useEffect(() => { if (user) fetchNotifs(); }, [user]);

  const markRead = async () => {
    if (unreadCount === 0) return;
    try {
      await notificationsApi.markAllRead();
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch {}
  };

  const handleLogout = () => { logout(); navigate('/'); setDropdownOpen(false); };

  const navLink = (path, label) => (
    <Link to={path}
      className="text-sm font-medium transition-colors px-1"
      style={{ color: location.pathname === path ? 'var(--text)' : 'var(--text-muted)' }}
      onMouseEnter={e => e.currentTarget.style.color = 'var(--text)'}
      onMouseLeave={e => e.currentTarget.style.color = location.pathname === path ? 'var(--text)' : 'var(--text-muted)'}>
      {label}
    </Link>
  );

  return (
    <>
      <header style={{ background: 'rgba(12,14,20,0.85)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--border)', WebkitBackdropFilter: 'blur(12px)' }}
        className="sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center gap-6">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 shrink-0 mr-2">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
              style={{ background: 'var(--accent)' }}>I</div>
            <span className="font-display font-bold text-base" style={{ color: 'var(--text)' }}>Inkwell</span>
          </Link>

          {/* Desktop center nav */}
          <nav className="hidden md:flex items-center gap-5 flex-1">
            {navLink('/search', 'Explore')}
            {isWriter || isAdmin ? navLink('/dashboard', 'Dashboard') : navLink('/apply-writer', 'Write for Inkwell')}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-1 ms-auto">
            <button onClick={toggle} className="btn btn-ghost p-2" title={dark ? 'Switch to Light' : 'Switch to Dark'}>
              {dark ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            
            <Link to="/search" className="btn btn-ghost p-2" title="Search">
              <Search size={17} />
            </Link>

            {user && (
              <button onClick={() => { setNotifOpen(!notifOpen); if (!notifOpen) fetchNotifs(); }} className="btn btn-ghost p-2 relative" title="Notifications">
                <Bell size={17} />
                {unreadCount > 0 && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-[var(--accent)] border-2 border-[var(--bg)]" />}
              </button>
            )}

            {user ? (
              <div className="hidden md:block relative ml-2">
                <button onClick={() => setDropdownOpen(o => !o)}
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold text-white transition-opacity hover:opacity-80"
                  style={{ background: 'var(--accent)' }}>
                  {user.photoURL
                    ? <img src={user.photoURL} alt="" className="w-8 h-8 rounded-lg object-cover" />
                    : avatar(user.displayName)}
                </button>
                {dropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                    <div className="absolute right-0 mt-2 w-52 rounded-xl z-50 overflow-hidden animate-scale-in"
                      style={{ background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: '0 8px 40px rgba(0,0,0,0.5)' }}>
                      <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
                        <p className="font-semibold text-sm truncate" style={{ color: 'var(--text)' }}>{user.displayName}</p>
                        <p className="text-xs truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>{user.email}</p>
                      </div>
                      <div className="p-1.5 space-y-0.5">
                        <DropItem icon={<User size={13} />} label="Profile" to={`/profile/${user._id}`} onClick={() => setDropdownOpen(false)} />
                        <DropItem icon={<LayoutDashboard size={13} />} label="Dashboard" to="/dashboard" onClick={() => setDropdownOpen(false)} />
                        <DropItem icon={<Bookmark size={13} />} label="Bookmarks" to="/bookmarks" onClick={() => setDropdownOpen(false)} />
                        <DropItem icon={<Settings size={13} />} label="Settings" to="/settings" onClick={() => setDropdownOpen(false)} />
                        {isAdmin && <DropItem icon={<Shield size={13} />} label="Admin Panel" to="/admin" onClick={() => setDropdownOpen(false)} />}
                      </div>
                      <div className="p-1.5" style={{ borderTop: '1px solid var(--border)' }}>
                        <button onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors"
                          style={{ color: 'var(--red)' }}
                          onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,87,87,0.1)'}
                          onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                          <LogOut size={13} /> Sign out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2 ml-2">
                <Link to="/auth" className="btn btn-ghost">Sign in</Link>
                <Link to="/auth?mode=register" className="btn btn-primary">Get started</Link>
              </div>
            )}

            <button className="md:hidden btn btn-ghost p-2 ml-1" onClick={() => setMenuOpen(true)}>
              <Menu size={20} />
            </button>
          </div>
        </div>

        {/* Notifications Pane */}
        {notifOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
            <div className="absolute right-4 sm:right-28 top-16 w-80 sm:w-96 max-h-[70vh] rounded-2xl z-50 flex flex-col overflow-hidden animate-scale-in"
              style={{ background: 'var(--surface)', border: '1px solid var(--border)', boxShadow: '0 20px 50px rgba(0,0,0,0.4)' }}>
              <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--border)' }}>
                <h3 className="font-bold text-sm">Notifications</h3>
                {unreadCount > 0 && <button onClick={markRead} className="text-xs font-medium text-[var(--accent)] hover:underline">Mark all read</button>}
              </div>
              <div className="flex-1 overflow-y-auto">
                {notifications.length > 0 ? (
                  <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
                    {notifications.map(n => (
                      <Link key={n._id} to={n.post ? `/post/${n.post.slug || n.post._id}` : `/profile/${n.sender._id}`} 
                        onClick={() => setNotifOpen(false)}
                        className="flex items-start gap-3 px-5 py-4 transition-colors hover:bg-[var(--surface2)]"
                        style={{ opacity: n.isRead ? 0.6 : 1 }}>
                        <div className="w-9 h-9 rounded-full shrink-0 flex items-center justify-center font-bold text-white text-xs" style={{ background: 'var(--accent)' }}>
                          {n.sender.photoURL ? <img src={n.sender.photoURL} alt="" className="w-9 h-9 rounded-full object-cover" /> : avatar(n.sender.displayName)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm">
                            <span className="font-bold">{n.sender.displayName}</span>
                            {n.type === 'comment' && ' commented on your post'}
                            {n.type === 'follow' && ' started following you'}
                            {n.type === 'like' && ' liked your post'}
                            {n.post && <span className="text-[var(--text-muted)] italic"> "{n.post.title}"</span>}
                          </p>
                          <p className="text-[10px] mt-1" style={{ color: 'var(--text-dim)' }}>{timeAgo(n.createdAt)}</p>
                        </div>
                        {!n.isRead && <div className="w-2 h-2 rounded-full bg-[var(--accent)] mt-2 shrink-0" />}
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                    <Bell size={32} className="mx-auto mb-3 opacity-20" />
                    All caught up!
                  </div>
                )}
              </div>
              <Link to="/notifications" onClick={() => setNotifOpen(false)} className="py-3 text-center text-xs font-bold transition-colors hover:bg-[var(--surface2)]" style={{ borderTop: '1px solid var(--border)', color: 'var(--text-muted)' }}>
                View all notifications
              </Link>
            </div>
          </>
        )}
      </header>

      {/* Mobile Drawer */}
      {menuOpen && (
        <>
          <div className="drawer-backdrop" style={{ zIndex: 100 }} onClick={() => setMenuOpen(false)} />
          <div className="fixed inset-y-0 right-0 w-[280px] z-[110] flex flex-col animate-slide-left shadow-2xl"
            style={{ background: 'var(--surface)', borderLeft: '1px solid var(--border)' }}>
            
            {/* Drawer Header */}
            <div className="h-16 flex items-center justify-between px-6" style={{ borderBottom: '1px solid var(--border)' }}>
              <Link to="/" onClick={() => setMenuOpen(false)} className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white"
                  style={{ background: 'var(--accent)' }}>I</div>
                <span className="font-display font-bold text-base" style={{ color: 'var(--text)' }}>Inkwell</span>
              </Link>
              <button onClick={() => setMenuOpen(false)} className="btn btn-ghost p-2">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6">
              {/* User Section */}
              {user && (
                <div className="px-2 pb-2">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white"
                      style={{ background: 'var(--accent)' }}>
                      {user.photoURL ? <img src={user.photoURL} alt="" className="w-10 h-10 rounded-xl object-cover" /> : avatar(user.displayName)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate">{user.displayName}</p>
                      <p className="text-[10px] text-[var(--text-muted)] truncate">{user.email}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <Link to="/new-post" onClick={() => setMenuOpen(false)} className="btn btn-primary py-2 px-0 text-xs">
                      <PenSquare size={12} /> New Post
                    </Link>
                    <button onClick={logout} className="btn btn-outline py-2 px-0 text-xs text-[var(--red)] border-[var(--red)]/20 hover:bg-[var(--red)]/5">
                      <LogOut size={12} /> Sign out
                    </button>
                  </div>
                </div>
              )}

              {/* Main Links */}
              <div className="space-y-1">
                <p className="text-[10px] font-bold text-[var(--text-dim)] uppercase tracking-wider px-3 mb-2">Explore</p>
                <DrawerLink to="/" icon={<Sparkles size={16} />} label="Home" onClick={() => setMenuOpen(false)} active={location.pathname === '/'} />
                <DrawerLink to="/search" icon={<Search size={16} />} label="Explore Stories" onClick={() => setMenuOpen(false)} active={location.pathname === '/search'} />
                {isWriter || isAdmin ? (
                  <DrawerLink to="/dashboard" icon={<LayoutDashboard size={16} />} label="My Dashboard" onClick={() => setMenuOpen(false)} active={location.pathname === '/dashboard'} />
                ) : (
                  <DrawerLink to="/apply-writer" icon={<PenSquare size={16} />} label="Write for Inkwell" onClick={() => setMenuOpen(false)} active={location.pathname === '/apply-writer'} />
                )}
              </div>

              {/* Account Links */}
              {user && (
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-[var(--text-dim)] uppercase tracking-wider px-3 mb-2">My Account</p>
                  <DrawerLink to={`/profile/${user._id}`} icon={<User size={16} />} label="My Profile" onClick={() => setMenuOpen(false)} active={location.pathname === `/profile/${user._id}`} />
                  <DrawerLink to="/bookmarks" icon={<Bookmark size={16} />} label="Reading List" onClick={() => setMenuOpen(false)} active={location.pathname === '/bookmarks'} />
                  <DrawerLink to="/settings" icon={<Settings size={16} />} label="Settings" onClick={() => setMenuOpen(false)} active={location.pathname === '/settings'} />
                  {isAdmin && <DrawerLink to="/admin" icon={<Shield size={16} />} label="Admin Dashboard" onClick={() => setMenuOpen(false)} active={location.pathname === '/admin'} />}
                </div>
              )}

              {/* Guest Actions */}
              {!user && (
                <div className="space-y-3 pt-4 px-2">
                  <Link to="/auth" onClick={() => setMenuOpen(false)} className="btn btn-outline w-full py-2.5">Sign in</Link>
                  <Link to="/auth?mode=register" onClick={() => setMenuOpen(false)} className="btn btn-primary w-full py-2.5">Create Account</Link>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </>
  );
}

function DrawerLink({ icon, label, to, onClick, active }) {
  return (
    <Link to={to} onClick={onClick} className={`sidebar-item ${active ? 'active' : ''}`}>
      {icon} {label}
    </Link>
  );
}

function DropItem({ icon, label, to, onClick }) {
  return (
    <Link to={to} onClick={onClick}
      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors"
      style={{ color: 'var(--text-muted)' }}
      onMouseEnter={e => { e.currentTarget.style.background = 'var(--surface2)'; e.currentTarget.style.color = 'var(--text)'; }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-muted)'; }}>
      {icon} {label}
    </Link>
  );
}
