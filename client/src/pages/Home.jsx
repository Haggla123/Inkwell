import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { postsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import PostCard, { addLocalLike, removeLocalLike, hasLocalLike } from '../components/PostCard';
import { PostSkeleton } from '../components/Skeletons';
import { toast } from 'sonner';
import { TrendingUp, Sparkles, PenSquare, Users } from 'lucide-react';
import { fmtDate } from '../lib/utils';

const CATEGORIES = ['Technology', 'Writing', 'Self Improvement', 'Programming', 'Design', 'Business', 'Science', 'Culture'];

export default function Home() {
  const { user, isWriter } = useAuth();
  const navigate = useNavigate();
  const [feedTab, setFeedTab] = useState('forYou'); // 'forYou' | 'following'
  const [posts, setPosts] = useState([]);
  const [trending, setTrending] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const observerRef = useRef(null);

  const lastPostRef = useCallback(node => {
    if (loading || loadingMore) return;
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) loadMore();
    });
    if (node) observerRef.current.observe(node);
  }, [loading, loadingMore, hasMore]);

  useEffect(() => {
    postsApi.trending().then(r => setTrending(r.data)).catch(() => {});
  }, []);

  useEffect(() => {
    fetchFeed(1, true);
  }, [feedTab]);

  const fetchFeed = async (pg, initial = false) => {
    if (initial) setLoading(true); else setLoadingMore(true);
    try {
      const params = { page: pg, limit: 10 };
      if (feedTab === 'following' && user) params.following = 'true';
      const res = await postsApi.feed(params);
      const { posts: newPosts, pages } = res.data;
      setPosts(prev => initial ? newPosts : [...prev, ...newPosts]);
      setHasMore(pg < pages);
      setPage(pg);
    } catch { toast.error('Failed to load posts'); }
    finally { initial ? setLoading(false) : setLoadingMore(false); }
  };

  const loadMore = () => fetchFeed(page + 1);

  const handleLike = async (id, isCurrentlyLiked) => {
    const action = isCurrentlyLiked ? 'unlike' : 'like';
    // Optimistic update
    setPosts(prev => prev.map(p => p._id === id
      ? { ...p, isLiked: !isCurrentlyLiked, likesCount: Math.max(0, (p.likesCount || 0) + (isCurrentlyLiked ? -1 : 1)) }
      : p));
    if (isCurrentlyLiked) removeLocalLike(id); else addLocalLike(id);
    try {
      await postsApi.like(id, { action });
    } catch {
      // Revert
      setPosts(prev => prev.map(p => p._id === id
        ? { ...p, isLiked: isCurrentlyLiked, likesCount: Math.max(0, (p.likesCount || 0) + (isCurrentlyLiked ? 1 : -1)) }
        : p));
      if (isCurrentlyLiked) addLocalLike(id); else removeLocalLike(id);
    }
  };

  const handleBookmark = async (id) => {
    if (!user) { navigate('/auth'); return; }
    try {
      const res = await postsApi.bookmark(id);
      setPosts(prev => prev.map(p => p._id === id ? { ...p, isBookmarked: res.data.bookmarked } : p));
      toast.success(res.data.bookmarked ? 'Bookmarked!' : 'Removed');
    } catch { toast.error('Failed'); }
  };

  return (
    <div>
      {/* Hero */}
      <section className="py-16 md:py-24 relative overflow-hidden">
        <div className="absolute inset-0 opacity-20"
          style={{ backgroundImage: 'radial-gradient(ellipse at 60% 50%, var(--accent) 0%, transparent 65%)' }} />
        <div className="relative max-w-2xl">
          <p className="text-xs font-bold tracking-widest uppercase mb-5"
            style={{ color: 'var(--accent)' }}>A platform for thoughtful writing</p>
          <h1 className="font-display leading-none mb-6"
            style={{ fontSize: 'clamp(3rem, 7vw, 5.5rem)', fontWeight: 800, color: 'var(--text)', letterSpacing: '-0.03em' }}>
            Stories that<br /><span style={{ color: 'var(--accent)' }}>move minds.</span>
          </h1>
          <p className="text-base mb-8 max-w-md leading-relaxed" style={{ color: 'var(--text-muted)' }}>
            Discover expert thinking, original essays, and honest perspectives from writers who care about what they publish.
          </p>
          <div className="flex items-center gap-3 flex-wrap">
            <Link to={user ? '/search' : '/auth?mode=register'} className="btn btn-primary px-6 py-2.5 text-sm">
              {user ? 'Explore posts' : 'Start reading — free'}
            </Link>
            {!user && (
              <Link to="/auth" className="btn btn-outline px-6 py-2.5 text-sm">Sign in</Link>
            )}
            {isWriter && (
              <Link to="/new-post" className="btn btn-outline px-6 py-2.5 text-sm">
                <PenSquare size={14} /> Write something
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Trending */}
      {trending.length > 0 && (
        <section className="pb-10 mb-2" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp size={14} style={{ color: 'var(--accent)' }} />
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Trending
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {trending.slice(0, 3).map((post, i) => (
              <Link to={`/post/${post._id}`} key={post._id}
                className="flex gap-4 group p-3 rounded-xl transition-colors hover:bg-[var(--surface)]">
                <span className="font-display font-extrabold text-3xl leading-none shrink-0 mt-0.5"
                  style={{ color: 'var(--border2)' }}>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    {post.authorName}
                  </p>
                  <h3 className="font-display font-bold text-sm leading-snug line-clamp-2 group-hover:opacity-80 transition-opacity"
                    style={{ color: 'var(--text)' }}>
                    {post.title}
                  </h3>
                  <p className="text-xs mt-1.5" style={{ color: 'var(--text-dim)' }}>
                    {post.readingTime}m read
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Feed + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 py-6 pb-20">
        {/* Main feed */}
        <main className="lg:col-span-8">
          {/* Feed tabs */}
          <div className="flex gap-1 mb-4 p-1 rounded-xl w-fit" style={{ background: 'var(--surface)' }}>
            {[
              { id: 'forYou', label: 'For You' },
              { id: 'following', label: 'Following', icon: <Users size={12} /> },
            ].map(t => (
              <button key={t.id} onClick={() => { if (t.id === 'following' && !user) { navigate('/auth'); return; } setFeedTab(t.id); }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{
                  background: feedTab === t.id ? 'var(--surface2)' : 'transparent',
                  color: feedTab === t.id ? 'var(--text)' : 'var(--text-muted)',
                }}>
                {t.icon} {t.label}
              </button>
            ))}
          </div>

          {loading ? (
            Array.from({ length: 5 }).map((_, i) => <PostSkeleton key={i} />)
          ) : posts.length === 0 ? (
            <div className="text-center py-20">
              <Sparkles size={36} className="mx-auto mb-4" style={{ color: 'var(--border2)' }} />
              <h3 className="font-display text-lg font-bold mb-2">
                {feedTab === 'following' ? 'Follow some writers first' : 'No posts yet'}
              </h3>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                {feedTab === 'following'
                  ? 'Browse the Explore tab to discover writers to follow.'
                  : 'Be the first to publish on Inkwell.'}
              </p>
              {feedTab === 'following' && (
                <Link to="/search" className="btn btn-primary mt-4 inline-flex">Explore writers</Link>
              )}
            </div>
          ) : (
            <>
              {posts.map((post, i) => (
                <div key={post._id} ref={i === posts.length - 1 ? lastPostRef : null}>
                  <PostCard post={post} onLike={handleLike} onBookmark={handleBookmark} />
                </div>
              ))}
              {loadingMore && <PostSkeleton />}
              {!hasMore && posts.length > 0 && (
                <p className="text-center py-10 text-xs" style={{ color: 'var(--text-dim)' }}>
                  {posts.length} stories · you're all caught up
                </p>
              )}
            </>
          )}
        </main>

        {/* Sidebar */}
        <aside className="lg:col-span-4">
          <div className="sticky top-20 space-y-6">
            {/* Topics */}
            <div className="card">
              <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: 'var(--text-muted)' }}>
                Discover topics
              </p>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map(cat => (
                  <Link key={cat} to={`/search?category=${encodeURIComponent(cat)}`} className="tag-pill">
                    {cat}
                  </Link>
                ))}
              </div>
              <Link to="/search" className="block text-xs font-semibold mt-4"
                style={{ color: 'var(--accent)' }}>
                See all topics →
              </Link>
            </div>

            {/* CTA */}
            {!user && (
              <div className="card" style={{ background: 'var(--accent-dim)', borderColor: 'rgba(108,123,255,0.25)' }}>
                <h3 className="font-display text-base font-bold mb-1.5">Write on Inkwell</h3>
                <p className="text-xs mb-4 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Share your expertise with readers who care. Free to start.
                </p>
                <Link to="/auth?mode=register" className="btn btn-primary w-full text-xs py-2">
                  Start writing
                </Link>
              </div>
            )}

            {/* Footer links */}
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-xs" style={{ color: 'var(--text-dim)' }}>
              {['Terms', 'Privacy'].map(l => (
                <Link key={l} to={`/${l.toLowerCase()}`} className="hover:underline font-medium">{l}</Link>
              ))}
              <span className="opacity-60 text-[10px]">© {new Date().getFullYear()} Inkwell</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
