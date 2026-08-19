import express from 'express';
import slugify from 'slugify';
import Post from '../models/Post.js';
import { Like, Bookmark, Follow } from '../models/Social.js';
import Report from '../models/Report.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

const makeSlug = async (title) => {
  let slug = slugify(title, { lower: true, strict: true });
  const exists = await Post.findOne({ slug });
  if (exists) slug = `${slug}-${Date.now()}`;
  return slug;
};

// GET /api/posts  — public feed
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { page = 1, limit = 10, category, tag, search, following } = req.query;
    const skip = (page - 1) * limit;
    const now = new Date();

    const baseFilter = {
      $or: [
        { status: 'published' },
        { status: 'scheduled', scheduledAt: { $lte: now } },
      ],
    };

    if (category) baseFilter.category = category;
    if (tag) baseFilter.tags = { $in: [tag] };

    // Regex search — no text index needed
    if (search && search.trim()) {
      const re = { $regex: search.trim(), $options: 'i' };
      baseFilter.$and = [
        { $or: baseFilter.$or },
        { $or: [{ title: re }, { authorName: re }, { tags: re }, { category: re }] },
      ];
      delete baseFilter.$or;
    }

    // Following feed
    if (following === 'true' && req.user) {
      const follows = await Follow.find({ follower: req.user._id }).lean();
      const ids = follows.map(f => f.following);
      baseFilter.author = { $in: ids };
    }

    const [posts, total] = await Promise.all([
      Post.find(baseFilter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)).lean(),
      Post.countDocuments(baseFilter),
    ]);

    if (req.user) {
      const postIds = posts.map(p => p._id);
      const [likes, bookmarks] = await Promise.all([
        Like.find({ user: req.user._id, post: { $in: postIds } }).lean(),
        Bookmark.find({ user: req.user._id, post: { $in: postIds } }).lean(),
      ]);
      const likedSet = new Set(likes.map(l => l.post.toString()));
      const bookmarkedSet = new Set(bookmarks.map(b => b.post.toString()));
      posts.forEach(p => {
        p.isLiked = likedSet.has(p._id.toString());
        p.isBookmarked = bookmarkedSet.has(p._id.toString());
      });
    }

    res.json({ posts, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/trending', async (req, res) => {
  try {
    const posts = await Post.find({ status: 'published' }).sort({ views: -1, likesCount: -1 }).limit(5).lean();
    res.json(posts);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/my', protect, async (req, res) => {
  try {
    const posts = await Post.find({ author: req.user._id }).sort({ createdAt: -1 }).lean();
    res.json(posts);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/bookmarks', protect, async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    const postIds = bookmarks.map(b => b.post);
    const posts = await Post.find({ _id: { $in: postIds } }).lean();
    res.json(posts);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id).lean();
    if (!post) return res.status(404).json({ message: 'Post not found' });
    await Post.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
    if (req.user) {
      const [like, bookmark] = await Promise.all([
        Like.findOne({ post: post._id, user: req.user._id }),
        Bookmark.findOne({ post: post._id, user: req.user._id }),
      ]);
      post.isLiked = !!like;
      post.isBookmarked = !!bookmark;
    }
    const related = await Post.find({ category: post.category, status: 'published', _id: { $ne: post._id } }).limit(3).lean();
    res.json({ post, related });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', protect, async (req, res) => {
  try {
    const { title, content, coverImage, category, tags, status, scheduledAt, isPremium } = req.body;
    if (!title || !content) return res.status(400).json({ message: 'Title and content are required' });
    const slug = await makeSlug(title);
    const excerpt = content.replace(/[#*`>\-\[\]!]/g, '').substring(0, 160) + '...';
    const readingTime = Math.max(1, Math.ceil(content.split(/\s+/).length / 225));
    const post = await Post.create({
      title, slug, content, excerpt, coverImage, category, tags,
      status: status || 'draft', scheduledAt: scheduledAt || null,
      isPremium: isPremium || false, readingTime,
      author: req.user._id, authorName: req.user.displayName, authorPhoto: req.user.photoURL,
    });
    res.status(201).json(post);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Unauthorized' });
    const { title, content, coverImage, category, tags, status, scheduledAt, isPremium } = req.body;
    if (title && title !== post.title) post.slug = await makeSlug(title);
    if (title) post.title = title;
    if (content) {
      post.content = content;
      post.excerpt = content.replace(/[#*`>\-\[\]!]/g, '').substring(0, 160) + '...';
      post.readingTime = Math.max(1, Math.ceil(content.split(/\s+/).length / 225));
    }
    if (coverImage !== undefined) post.coverImage = coverImage;
    if (category) post.category = category;
    if (tags) post.tags = tags;
    if (status) post.status = status;
    if (scheduledAt !== undefined) post.scheduledAt = scheduledAt;
    if (isPremium !== undefined) post.isPremium = isPremium;
    await post.save();
    res.json(post);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin')
      return res.status(403).json({ message: 'Unauthorized' });
    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Like — NO auth required. client tracks in localStorage for anonymous users.
router.post('/:id/like', optionalAuth, async (req, res) => {
  try {
    const { action } = req.body; // 'like' | 'unlike'
    const delta = action === 'unlike' ? -1 : 1;
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { likesCount: delta } },
      { new: true }
    );
    if (!post) return res.status(404).json({ message: 'Not found' });
    // Persist for logged-in users
    if (req.user) {
      if (action === 'unlike') {
        await Like.findOneAndDelete({ post: req.params.id, user: req.user._id });
      } else {
        await Like.findOneAndUpdate(
          { post: req.params.id, user: req.user._id },
          { post: req.params.id, user: req.user._id },
          { upsert: true }
        );
      }
    }
    res.json({ likesCount: Math.max(0, post.likesCount), liked: action !== 'unlike' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/:id/bookmark', protect, async (req, res) => {
  try {
    const existing = await Bookmark.findOne({ post: req.params.id, user: req.user._id });
    if (existing) { await existing.deleteOne(); return res.json({ bookmarked: false }); }
    await Bookmark.create({ post: req.params.id, user: req.user._id });
    res.json({ bookmarked: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Report post
router.post('/:id/report', protect, async (req, res) => {
  try {
    const { reason } = req.body;
    if (!reason?.trim()) return res.status(400).json({ message: 'Reason is required' });
    
    // Prevent duplicate reports from same user
    const existing = await Report.findOne({ post: req.params.id, reporter: req.user._id });
    if (existing) return res.status(400).json({ message: 'You have already reported this post' });

    await Report.create({
      post: req.params.id,
      reporter: req.user._id,
      reason: reason.trim()
    });
    res.json({ message: 'Post reported' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
