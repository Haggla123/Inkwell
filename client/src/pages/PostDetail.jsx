import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { postsApi, commentsApi } from '../api';
import { useAuth } from '../context/AuthContext';
import PostCard, { addLocalLike, removeLocalLike, hasLocalLike } from '../components/PostCard';
import FollowButton from '../components/FollowButton';
import { PostSkeleton } from '../components/Skeletons';
import { toast } from 'sonner';
import {
  ChevronLeft, Edit2, Trash2, Send, CornerDownRight, ThumbsUp, Flag, Clock, Eye, Heart, Bookmark, MessageCircle, Share2
} from 'lucide-react';
import { timeAgo, fmtDate, avatar } from '../lib/utils';

export default function PostDetail() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    setLoading(true);
    postsApi.get(id)
      .then(res => { setPost(res.data.post); setRelated(res.data.related); })
      .catch(() => toast.error('Post not found'))
      .finally(() => setLoading(false));

    commentsApi.list(id)
      .then(res => setComments(res.data))
      .catch(() => {});
  }, [id]);

  const handleLike = async () => {
    const isLiked = post.isLiked || hasLocalLike(id);
    const action = isLiked ? 'unlike' : 'like';
    // Optimistic
    setPost(p => ({ ...p, isLiked: !isLiked, likesCount: Math.max(0, (p.likesCount || 0) + (isLiked ? -1 : 1)) }));
    if (isLiked) removeLocalLike(id); else addLocalLike(id);
    try {
      await postsApi.like(id, { action });
    } catch {
      setPost(p => ({ ...p, isLiked: isLiked, likesCount: Math.max(0, (p.likesCount || 0) + (isLiked ? 1 : -1)) }));
      if (isLiked) addLocalLike(id); else removeLocalLike(id);
    }
  };

  const handleBookmark = async () => {
    if (!user) { navigate('/auth'); return; }
    try {
      const res = await postsApi.bookmark(id);
      setPost(p => ({ ...p, isBookmarked: res.data.bookmarked }));
      toast.success(res.data.bookmarked ? 'Bookmarked!' : 'Removed');
    } catch { toast.error('Failed'); }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this post?')) return;
    try {
      await postsApi.delete(id);
      toast.success('Post deleted');
      navigate('/dashboard');
    } catch { toast.error('Failed to delete'); }
  };

  const submitComment = async (e, parentId = null) => {
    e.preventDefault();
    const content = parentId ? replyText : newComment;
    if (!content.trim()) return;
    if (!user) { navigate('/auth'); return; }
    setSubmitting(true);
    try {
      const res = await commentsApi.create(id, { content, parentId });
      if (parentId) {
        setComments(prev => prev.map(c =>
          c._id === parentId ? { ...c, replies: [...(c.replies || []), res.data] } : c
        ));
        setReplyingTo(null);
        setReplyText('');
      } else {
        setComments(prev => [res.data, ...prev]);
        setNewComment('');
        setPost(p => ({ ...p, commentsCount: p.commentsCount + 1 }));
      }
      toast.success('Comment posted!');
    } catch { toast.error('Failed to post comment'); }
    finally { setSubmitting(false); }
  };

  const deleteComment = async (commentId, parentId = null) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await commentsApi.delete(id, commentId);
      if (parentId) {
        setComments(prev => prev.map(c =>
          c._id === parentId ? { ...c, replies: c.replies.filter(r => r._id !== commentId) } : c
        ));
      } else {
        setComments(prev => prev.filter(c => c._id !== commentId));
        setPost(p => ({ ...p, commentsCount: Math.max(0, p.commentsCount - 1) }));
      }
    } catch { toast.error('Failed to delete comment'); }
  };

  const likeComment = async (commentId, parentId = null) => {
    if (!user) { navigate('/auth'); return; }
    
    // Helper to toggle like status in state
    const toggleLike = (list) => list.map(c => {
      if (c._id === commentId) {
        return {
          ...c,
          isLiked: !c.isLiked,
          likes: (c.likes || 0) + (c.isLiked ? -1 : 1)
        };
      }
      if (c.replies) return { ...c, replies: toggleLike(c.replies) };
      return c;
    });

    setComments(prev => toggleLike(prev));
    try {
      await commentsApi.like(id, commentId);
    } catch {
      // Revert on error
      setComments(prev => toggleLike(prev));
      toast.error('Failed to like comment');
    }
  };

  const share = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success('Link copied!');
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!user) { navigate('/auth'); return; }
    if (!reportReason.trim()) return;
    setSubmitting(true);
    try {
      await postsApi.report(id, reportReason);
      setReporting(false);
      setReportReason('');
      toast.success('Post reported to administrators');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to report post');
    } finally { setSubmitting(false); }
  };

  if (loading) return (
    <div className="max-w-3xl mx-auto py-12">
      <PostSkeleton />
      <PostSkeleton />
    </div>
  );

  if (!post) return (
    <div className="text-center py-24">
      <h2 className="font-serif text-2xl font-bold mb-2">Post not found</h2>
      <Link to="/" className="btn btn-primary mt-4 inline-flex">Go home</Link>
    </div>
  );

  const isAuthor = user?._id === (post.author?._id || post.author);

  return (
    <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 py-8 animate-fade-in">
      <div className={`flex flex-col lg:flex-row gap-8 lg:gap-16 items-start ${related.length > 0 ? 'justify-between' : 'justify-center'}`}>
        {/* Article */}
        <article className={`w-full flex-1 min-w-0 ${related.length > 0 ? 'max-w-4xl' : 'max-w-5xl mx-auto'}`}>
          <Link to="/" className="inline-flex items-center gap-1 text-sm mb-8 hover:opacity-70 transition-opacity"
            style={{ color: 'var(--text-muted)' }}>
            <ChevronLeft size={16} /> Back to feed
          </Link>

          {post.coverImage && (
            <img src={post.coverImage} alt={post.title}
              className="w-full max-h-96 object-cover rounded-xl mb-8" />
          )}

          {/* Meta */}
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            {post.category && <span className="badge">{post.category}</span>}
            {post.tags?.map(t => <span key={t} className="badge">#{t}</span>)}
          </div>

          <h1 className="font-serif font-black leading-tight mb-6"
            style={{ fontSize: 'clamp(1.8rem, 4vw, 2.8rem)', color: 'var(--text)' }}>
            {post.title}
          </h1>

          {/* Author strip */}
          <div className="flex items-center justify-between gap-4 mb-8 pb-8"
            style={{ borderBottom: '1px solid var(--border)' }}>
            <Link to={`/profile/${post.author?._id || post.author}`}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <div className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-white shrink-0"
                style={{ background: 'var(--accent)' }}>
                {post.authorPhoto
                  ? <img src={post.authorPhoto} alt="" className="w-11 h-11 rounded-full object-cover" />
                  : avatar(post.authorName)}
              </div>
              <div>
                <p className="font-semibold text-sm">{post.authorName}</p>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  {fmtDate(post.createdAt)} · <Clock size={11} className="inline" /> {post.readingTime} min read
                  · <Eye size={11} className="inline" /> {post.views || 0} views
                </p>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              {!isAuthor && <FollowButton userId={post.author?._id || post.author} />}
              {(isAuthor || isAdmin) && (
                <div className="flex gap-1">
                  {isAuthor && (
                    <Link to={`/edit/${post._id}`} className="btn btn-ghost p-2">
                      <Edit2 size={15} />
                    </Link>
                  )}
                  <button onClick={handleDelete} className="btn btn-ghost p-2 text-red-500 hover:text-red-700">
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="prose-ink mb-12">
            <ReactMarkdown>{post.content}</ReactMarkdown>
          </div>

          {/* Action bar */}
          <div className="flex items-center gap-4 py-6" style={{ borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
            <button onClick={handleLike}
              className="flex items-center gap-2 btn btn-ghost px-3 py-2"
              style={{ color: post.isLiked ? '#e53e3e' : 'var(--text-muted)' }}>
              <Heart size={18} fill={post.isLiked ? 'currentColor' : 'none'} />
              <span className="text-sm">{post.likesCount}</span>
            </button>
            <button onClick={handleBookmark}
              className="flex items-center gap-2 btn btn-ghost px-3 py-2"
              style={{ color: post.isBookmarked ? 'var(--accent)' : 'var(--text-muted)' }}>
              <Bookmark size={18} fill={post.isBookmarked ? 'currentColor' : 'none'} />
            </button>
            <a href="#comments"
              className="flex items-center gap-2 btn btn-ghost px-3 py-2"
              style={{ color: 'var(--text-muted)' }}>
              <MessageCircle size={18} />
              <span className="text-sm">{post.commentsCount}</span>
            </a>
            <button onClick={share}
              className="flex items-center gap-2 btn btn-ghost px-3 py-2 ml-auto"
              style={{ color: 'var(--text-muted)' }}>
              <Share2 size={18} /> Share
            </button>
            <button onClick={() => setReporting(true)}
              className="flex items-center gap-2 btn btn-ghost px-3 py-2"
              style={{ color: 'var(--text-muted)' }} title="Report post">
              <Flag size={18} />
            </button>
          </div>

          {/* Report Modal */}
          {reporting && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/60 backdrop-blur-sm animate-fade-in">
              <div className="card w-full max-w-md p-8 animate-scale-in">
                <h3 className="text-xl font-bold mb-2">Report Post</h3>
                <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>Help us understand what's wrong with this post. Your report will be reviewed by our moderation team.</p>
                <form onSubmit={handleReport} className="space-y-4">
                  <textarea 
                    className="input min-h-[120px]" 
                    placeholder="Is it spam, harassment, inappropriate imagery?"
                    value={reportReason}
                    onChange={e => setReportReason(e.target.value)}
                    required
                  />
                  <div className="flex gap-3 pt-2">
                    <button type="button" onClick={() => setReporting(false)} className="btn btn-ghost flex-1">Cancel</button>
                    <button type="submit" disabled={submitting} className="btn btn-primary flex-1">
                      {submitting ? 'Reporting...' : 'Submit Report'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Comments */}
          <section id="comments" className="mt-10">
            <h2 className="font-serif text-xl font-bold mb-6">
              {post.commentsCount || 0} Response{post.commentsCount !== 1 ? 's' : ''}
            </h2>

            {/* New comment */}
            {user ? (
              <form onSubmit={(e) => submitComment(e)} className="mb-8">
                <div className="flex gap-3">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-white text-sm shrink-0"
                    style={{ background: 'var(--accent)' }}>
                    {avatar(user.displayName)}
                  </div>
                  <div className="flex-1">
                    <textarea className="input resize-none" rows={3}
                      placeholder="What do you think?"
                      value={newComment} onChange={e => setNewComment(e.target.value)} />
                    <div className="flex justify-end mt-2">
                      <button type="submit" disabled={submitting || !newComment.trim()}
                        className="btn btn-primary text-sm">
                        <Send size={14} /> Respond
                      </button>
                    </div>
                  </div>
                </div>
              </form>
            ) : (
              <div className="card text-center mb-8">
                <p className="text-sm mb-3" style={{ color: 'var(--text-muted)' }}>Sign in to leave a response</p>
                <Link to="/auth" className="btn btn-primary text-sm">Sign in</Link>
              </div>
            )}

            {/* Comment list */}
            <div className="space-y-6">
              {comments.map(comment => (
                <div key={comment._id}>
                  <CommentBlock comment={comment} user={user} postId={id}
                    onDelete={deleteComment}
                    onLike={likeComment}
                    onReply={() => setReplyingTo(r => r === comment._id ? null : comment._id)} />

                  {/* Replies */}
                  {comment.replies?.map(reply => (
                    <div key={reply._id} className="ml-10 mt-4">
                      <CommentBlock comment={reply} user={user} postId={id}
                        isReply
                        onDelete={(cid) => deleteComment(cid, comment._id)}
                        onLike={(cid) => likeComment(cid, comment._id)} />
                    </div>
                  ))}

                  {/* Reply form */}
                  {replyingTo === comment._id && user && (
                    <form onSubmit={(e) => submitComment(e, comment._id)} className="ml-10 mt-4">
                      <div className="flex gap-2">
                        <textarea className="input resize-none text-sm" rows={2}
                          placeholder={`Reply to ${comment.authorName}…`}
                          value={replyText} onChange={e => setReplyText(e.target.value)} />
                        <button type="submit" disabled={submitting || !replyText.trim()}
                          className="btn btn-primary text-sm px-3 self-start">
                          <Send size={13} />
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ))}

              {comments.length === 0 && (
                <p className="text-sm text-center py-8" style={{ color: 'var(--text-muted)' }}>
                  No responses yet. Be the first!
                </p>
              )}
            </div>
          </section>
        </article>

        {/* Sidebar */}
        {related.length > 0 && (
          <aside className="lg:w-80 shrink-0 w-full">
            <div className="sticky top-20 space-y-8">
              <div>
                <h3 className="font-semibold text-sm mb-4" style={{ color: 'var(--text-muted)' }}>
                  More in {post.category}
                </h3>
                <div className="space-y-0">
                  {related.map(r => (
                    <PostCard key={r._id} post={r} compact />
                  ))}
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}

function CommentBlock({ comment, user, onDelete, onReply, onLike, isReply = false }) {
  const canDelete = user?._id === (comment.author?._id || comment.author) || user?.role === 'admin';
  return (
    <div className="flex gap-3">
      <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0"
        style={{ background: 'var(--surface2)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
        {comment.authorPhoto
          ? <img src={comment.authorPhoto} alt="" className="w-8 h-8 rounded-full object-cover" />
          : avatar(comment.authorName)}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-1 flex-wrap">
          <span className="font-semibold text-sm">{comment.authorName}</span>
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{timeAgo(comment.createdAt)}</span>
        </div>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>{comment.content}</p>
        <div className="flex items-center gap-4 mt-2">
          <button onClick={() => onLike(comment._id)}
            className="flex items-center gap-1.5 text-xs transition-opacity hover:opacity-70"
            style={{ color: comment.isLiked ? 'var(--accent)' : 'var(--text-muted)' }}>
            <ThumbsUp size={12} fill={comment.isLiked ? 'currentColor' : 'none'} />
            {comment.likes || 0}
          </button>
          {!isReply && onReply && (
            <button onClick={onReply}
              className="flex items-center gap-1 text-xs hover:opacity-70 transition-opacity"
              style={{ color: 'var(--text-muted)' }}>
              <CornerDownRight size={12} /> Reply
            </button>
          )}
          {canDelete && (
            <button onClick={() => onDelete(comment._id)}
              className="text-xs text-red-500 hover:opacity-70 transition-opacity">
              Delete
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
