import { Link } from 'react-router-dom';
import { Heart, MessageCircle, Bookmark, Clock, Eye } from 'lucide-react';
import { timeAgo, avatar } from '../lib/utils';

// localStorage helpers for anonymous likes
const LIKES_KEY = 'inkwell_liked_posts';
export const getLocalLikes = () => { try { return JSON.parse(localStorage.getItem(LIKES_KEY)) || []; } catch { return []; } };
export const addLocalLike   = id => { const l = new Set(getLocalLikes()); l.add(id); localStorage.setItem(LIKES_KEY, JSON.stringify([...l])); };
export const removeLocalLike = id => { const l = new Set(getLocalLikes()); l.delete(id); localStorage.setItem(LIKES_KEY, JSON.stringify([...l])); };
export const hasLocalLike   = id => getLocalLikes().includes(id);

export default function PostCard({ post, onLike, onBookmark, compact = false }) {
  const liked = post.isLiked || hasLocalLike(post._id);

  return (
    <article className="group py-5 animate-fade-in" style={{ borderBottom: '1px solid var(--border)' }}>
      {/* Author row */}
      <div className="flex items-center gap-2 mb-3">
        <Link to={`/profile/${post.author?._id || post.author}`}
          className="flex items-center gap-2 hover:opacity-80 transition-opacity">
          <div className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold text-white shrink-0 overflow-hidden"
            style={{ background: 'var(--accent)' }}>
            {post.authorPhoto
              ? <img src={post.authorPhoto} alt="" className="w-6 h-6 object-cover" />
              : avatar(post.authorName || 'A')}
          </div>
          <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            {post.authorName || 'Anonymous'}
          </span>
        </Link>
        <span style={{ color: 'var(--text-dim)' }} className="text-xs">·</span>
        <span className="text-xs" style={{ color: 'var(--text-dim)' }}>{timeAgo(post.createdAt)}</span>
      </div>

      <div className="flex gap-5 items-start">
        <div className="flex-1 min-w-0">
          <Link to={`/post/${post._id}`}>
            <h2 className={`font-display font-bold group-hover:opacity-80 transition-opacity mb-1.5 ${compact ? 'text-base' : 'text-lg md:text-xl'}`}
              style={{ color: 'var(--text)', lineHeight: '1.3' }}>
              {post.title}
            </h2>
          </Link>
          {!compact && post.excerpt && (
            <p className="text-sm leading-relaxed line-clamp-2 mb-3" style={{ color: 'var(--text-muted)' }}>
              {post.excerpt}
            </p>
          )}

          <div className="flex items-center gap-3 flex-wrap">
            {post.category && (
              <span className="badge">{post.category}</span>
            )}
            <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-dim)' }}>
              <Clock size={11} /> {post.readingTime || 1}m
            </span>
            <div className="flex items-center gap-2.5 ml-auto">
              {onLike && (
                <button onClick={() => onLike(post._id, liked)}
                  className="flex items-center gap-1 text-xs transition-all hover:scale-110"
                  style={{ color: liked ? 'var(--red)' : 'var(--text-dim)' }}>
                  <Heart size={13} fill={liked ? 'currentColor' : 'none'} />
                  {post.likesCount || 0}
                </button>
              )}
              <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-dim)' }}>
                <MessageCircle size={13} /> {post.commentsCount || 0}
              </span>
              <span className="flex items-center gap-1 text-xs" style={{ color: 'var(--text-dim)' }}>
                <Eye size={13} /> {post.views || 0}
              </span>
              {onBookmark && (
                <button onClick={() => onBookmark(post._id, post.isBookmarked)}
                  className="flex items-center gap-1 text-xs transition-all hover:scale-110"
                  style={{ color: post.isBookmarked ? 'var(--accent)' : 'var(--text-dim)' }}>
                  <Bookmark size={13} fill={post.isBookmarked ? 'currentColor' : 'none'} />
                </button>
              )}
            </div>
          </div>
        </div>

        {!compact && post.coverImage && (
          <Link to={`/post/${post._id}`} className="shrink-0 hidden sm:block overflow-hidden rounded-lg">
            <img src={post.coverImage} alt={post.title}
              className="w-24 h-16 object-cover transition-transform group-hover:scale-105" />
          </Link>
        )}
      </div>
    </article>
  );
}
