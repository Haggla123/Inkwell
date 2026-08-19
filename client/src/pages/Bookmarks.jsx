import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { postsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import PostCard from '../components/PostCard';
import { PostSkeleton } from '../components/Skeletons';
import { toast } from 'sonner';
import { Bookmark } from 'lucide-react';

export default function Bookmarks() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    postsApi.bookmarks()
      .then(res => setPosts(res.data.map(p => ({ ...p, isBookmarked: true }))))
      .catch(() => toast.error('Failed to load bookmarks'))
      .finally(() => setLoading(false));
  }, []);

  const handleBookmark = async (id) => {
    try {
      const res = await postsApi.bookmark(id);
      if (!res.data.bookmarked) {
        setPosts(prev => prev.filter(p => p._id !== id));
        toast.success('Bookmark removed');
      }
    } catch { toast.error('Failed'); }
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

  return (
    <div className="max-w-2xl mx-auto py-12 px-4 animate-fade-in">
      <div className="flex items-center gap-3 mb-8">
        <Bookmark size={22} style={{ color: 'var(--accent)' }} />
        <h1 className="font-serif text-3xl font-bold">Bookmarks</h1>
      </div>

      {loading ? (
        Array.from({ length: 3 }).map((_, i) => <PostSkeleton key={i} />)
      ) : posts.length === 0 ? (
        <div className="text-center py-24">
          <Bookmark size={40} className="mx-auto mb-4" style={{ color: 'var(--border)' }} />
          <h3 className="font-serif text-xl font-bold mb-2">No bookmarks yet</h3>
          <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
            Bookmark stories to read them later.
          </p>
        </div>
      ) : (
        <>
          <p className="text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
            {posts.length} saved {posts.length === 1 ? 'story' : 'stories'}
          </p>
          {posts.map(post => (
            <PostCard key={post._id} post={post} onLike={handleLike} onBookmark={handleBookmark} />
          ))}
        </>
      )}
    </div>
  );
}
