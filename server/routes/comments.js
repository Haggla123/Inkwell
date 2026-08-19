import express from 'express';
import { Comment, CommentLike } from '../models/Social.js';
import Post from '../models/Post.js';
import Notification from '../models/Notification.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = express.Router({ mergeParams: true }); // expects :postId from parent

// GET /api/posts/:postId/comments
router.get('/', optionalAuth, async (req, res) => {
  try {
    const comments = await Comment.find({ post: req.params.postId, parentId: null })
      .sort({ createdAt: -1 })
      .lean();

    // Attach replies
    const commentIds = comments.map((c) => c._id);
    const replies = await Comment.find({ parentId: { $in: commentIds } }).sort({ createdAt: 1 }).lean();
    const replyMap = {};
    replies.forEach((r) => {
      const key = r.parentId.toString();
      if (!replyMap[key]) replyMap[key] = [];
      replyMap[key].push(r);
    });

    if (req.user) {
      const allComments = [...comments, ...replies];
      const commentIds = allComments.map(c => c._id);
      const likes = await CommentLike.find({ comment: { $in: commentIds }, user: req.user._id }).lean();
      const likedSet = new Set(likes.map(l => l.comment.toString()));
      
      const setLiked = (c) => {
        c.isLiked = likedSet.has(c._id.toString());
        if (c.replies) c.replies.forEach(setLiked);
      };

      comments.forEach((c) => {
        c.replies = replyMap[c._id.toString()] || [];
        setLiked(c);
      });
    } else {
      comments.forEach((c) => {
        c.replies = replyMap[c._id.toString()] || [];
      });
    }

    res.json(comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/posts/:postId/comments
router.post('/', protect, async (req, res) => {
  try {
    const { content, parentId } = req.body;
    if (!content?.trim()) return res.status(400).json({ message: 'Comment cannot be empty' });

    const comment = await Comment.create({
      post: req.params.postId,
      author: req.user._id,
      authorName: req.user.displayName,
      authorPhoto: req.user.photoURL,
      content: content.trim(),
      parentId: parentId || null,
    });

    if (!parentId) {
      await Post.findByIdAndUpdate(req.params.id || req.params.postId, { $inc: { commentsCount: 1 } });
    }

    // Create notifications
    const post = await Post.findById(req.params.id || req.params.postId);
    if (post && post.author.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: post.author,
        sender: req.user._id,
        type: 'comment',
        post: post._id,
        comment: comment._id,
      });
    }

    res.status(201).json(comment);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/posts/:postId/comments/:commentId
router.delete('/:commentId', protect, async (req, res) => {
  try {
    const comment = await Comment.findById(req.params.commentId);
    if (!comment) return res.status(404).json({ message: 'Comment not found' });
    if (comment.author.toString() !== req.user._id.toString() && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Unauthorized' });

    await comment.deleteOne();
    if (!comment.parentId) {
      await Post.findByIdAndUpdate(req.params.postId, { $inc: { commentsCount: -1 } });
    }
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/posts/:postId/comments/:commentId/like
router.post('/:commentId/like', protect, async (req, res) => {
  try {
    const existing = await CommentLike.findOne({ comment: req.params.commentId, user: req.user._id });
    if (existing) {
      await existing.deleteOne();
      await Comment.findByIdAndUpdate(req.params.commentId, { $inc: { likes: -1 } });
      return res.json({ liked: false });
    }
    await CommentLike.create({ comment: req.params.commentId, user: req.user._id });
    await Comment.findByIdAndUpdate(req.params.commentId, { $inc: { likes: 1 } });
    res.json({ liked: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
