import { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { postsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import { PostSkeleton } from '../components/Skeletons';
import { toast } from 'sonner';
import { Search as SearchIcon, X, Filter } from 'lucide-react';

const CATEGORIES = ['All', 'Technology', 'Writing', 'Self Improvement', 'Programming', 'Design', 'Business', 'Science', 'Culture', 'Politics'];

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);

  const fetch = useCallback(async (pg = 1, reset = true) => {
    setLoading(true);
    try {
      const params = { page: pg, limit: 12 };
      if (query.trim()) params.search = query.trim();
      if (category && category !== 'All') params.category = category;

      const res = await postsApi.feed(params);
      if (reset) {
        setPosts(res.data.posts);
      } else {
        setPosts(prev => [...prev, ...res.data.posts]);
      }
      setTotal(res.data.total);
      setHasMore(pg < res.data.pages);
      setPage(pg);
    } catch { toast.error('Search failed'); }
    finally { setLoading(false); }
  }, [query, category]);

  useEffect(() => { fetch(1, true); }, [category]);

  useEffect(() => {
    const q = searchParams.get('q') || '';
    const cat = searchParams.get('category') || '';
    setQuery(q);
    setCategory(cat);
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = {};
    if (query.trim()) params.q = query.trim();
    if (category && category !== 'All') params.category = category;
    setSearchParams(params);
    fetch(1, true);
  };

  const clearSearch = () => {
    setQuery('');
    setSearchParams(category ? { category } : {});
    fetch(1, true);
  };

  const handleLike = async (id, isLiked) => {
    if (!user) { navigate('/auth'); return; }
    try {
      const isLiked = posts.find(p => p._id === id)?.isLiked;
      const action = isLiked ? 'unlike' : 'like';
      setPosts(prev => prev.map(p => p._id === id ? { ...p, isLiked: !isLiked, likesCount: Math.max(0, (p.likesCount||0)+(isLiked?-1:1)) } : p));
      await postsApi.like(id, { action });
    } catch { toast.error('Failed'); }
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
    <div className="max-w-4xl mx-auto py-10 px-4 animate-fade-in">
      <h1 className="font-serif text-3xl font-bold mb-6">Explore</h1>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="relative mb-6">
        <SearchIcon size={18} className="absolute left-4 top-1/2 -translate-y-1/2"
          style={{ color: 'var(--text-muted)' }} />
        <input
          className="input pl-11 pr-24 py-3 text-base"
          placeholder="Search stories…"
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
        {query && (
          <button type="button" onClick={clearSearch}
            className="absolute right-20 top-1/2 -translate-y-1/2 hover:opacity-70 transition-opacity"
            style={{ color: 'var(--text-muted)' }}>
            <X size={16} />
          </button>
        )}
        <button type="submit"
          className="absolute right-2 top-1/2 -translate-y-1/2 btn btn-primary text-sm px-4 py-1.5">
          Search
        </button>
      </form>

      {/* Category filter pills */}
      <div className="flex flex-wrap gap-2 mb-8">
        {CATEGORIES.map(cat => (
          <button key={cat}
            onClick={() => {
              const c = cat === 'All' ? '' : cat;
              setCategory(c);
              const params = {};
              if (query.trim()) params.q = query.trim();
              if (c) params.category = c;
              setSearchParams(params);
            }}
            className="badge transition-all"
            style={
              (category === cat || (cat === 'All' && !category))
                ? { background: 'var(--accent)', color: '#fff', borderColor: 'var(--accent)' }
                : {}
            }>
            {cat}
          </button>
        ))}
      </div>

      {/* Results count */}
      {!loading && (
        <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
          {total > 0
            ? `${total} result${total !== 1 ? 's' : ''}${query ? ` for "${query}"` : ''}${category && category !== 'All' ? ` in ${category}` : ''}`
            : 'No results'}
        </p>
      )}

      {/* Results */}
      {loading && page === 1 ? (
        Array.from({ length: 4 }).map((_, i) => <PostSkeleton key={i} />)
      ) : posts.length === 0 && !loading ? (
        <div className="text-center py-20">
          <SearchIcon size={40} className="mx-auto mb-4" style={{ color: 'var(--border)' }} />
          <h3 className="font-serif text-xl font-bold mb-2">Nothing found</h3>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Try a different search term or category.
          </p>
        </div>
      ) : (
        <>
          {posts.map(post => (
            <PostCard key={post._id} post={post} onLike={handleLike} onBookmark={handleBookmark} />
          ))}
          {loading && <PostSkeleton />}
          {hasMore && !loading && (
            <div className="text-center pt-8">
              <button onClick={() => fetch(page + 1, false)} className="btn btn-outline">
                Load more
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
