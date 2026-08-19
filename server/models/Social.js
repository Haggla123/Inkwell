import mongoose from 'mongoose';

// ─── Comment ───────────────────────────────────────────────────────────────
const commentSchema = new mongoose.Schema({
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  authorName: { type: String },
  authorPhoto: { type: String, default: '' },
  content: { type: String, required: true, maxlength: 2000 },
  parentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', default: null },
  likes: { type: Number, default: 0 },
}, { timestamps: true });

export const Comment = mongoose.model('Comment', commentSchema);

// ─── Like ──────────────────────────────────────────────────────────────────
const likeSchema = new mongoose.Schema({
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
likeSchema.index({ post: 1, user: 1 }, { unique: true });

export const Like = mongoose.model('Like', likeSchema);

// ─── Bookmark ──────────────────────────────────────────────────────────────
const bookmarkSchema = new mongoose.Schema({
  post: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
bookmarkSchema.index({ post: 1, user: 1 }, { unique: true });

export const Bookmark = mongoose.model('Bookmark', bookmarkSchema);

// ─── Follow ────────────────────────────────────────────────────────────────
const followSchema = new mongoose.Schema({
  follower: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  following: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
followSchema.index({ follower: 1, following: 1 }, { unique: true });

export const Follow = mongoose.model('Follow', followSchema);

// ─── Comment Like ──────────────────────────────────────────────────────────
const commentLikeSchema = new mongoose.Schema({
  comment: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });
commentLikeSchema.index({ comment: 1, user: 1 }, { unique: true });

export const CommentLike = mongoose.model('CommentLike', commentLikeSchema);
