import express from 'express';
import User from '../models/User.js';
import Post from '../models/Post.js';
import { Follow } from '../models/Social.js';
import Notification from '../models/Notification.js';
import WriterApplication from '../models/WriterApplication.js';
import { protect, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

// GET /api/users/application-status
router.get('/application-status', protect, async (req, res) => {
  try {
    const app = await WriterApplication.findOne({ user: req.user._id });
    res.json(app);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/users/apply-writer
router.post('/apply-writer', protect, async (req, res) => {
  try {
    if (req.user.role !== 'reader') return res.status(400).json({ message: 'You are already a writer or admin' });
    
    // Stricter check: Block if ANY application exists (even approved or rejected)
    const existing = await WriterApplication.findOne({ user: req.user._id });
    if (existing) {
      const msg = existing.status === 'pending' 
        ? 'You already have a pending application' 
        : `Your application was already ${existing.status}`;
      return res.status(400).json({ message: msg });
    }

    await WriterApplication.create({ user: req.user._id, reason: req.body.reason });
    res.json({ message: 'Application submitted successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/users/:id
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password').lean();
    if (!user) return res.status(404).json({ message: 'User not found' });

    if (req.user) {
      const isFollowing = await Follow.findOne({
        follower: req.user._id,
        following: req.params.id,
      });
      user.isFollowing = !!isFollowing;
    }

    const posts = await Post.find({ author: req.params.id, status: 'published' })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.json({ user, posts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/users/:id/follow
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString())
      return res.status(400).json({ message: "You can't follow yourself" });

    const existing = await Follow.findOne({
      follower: req.user._id,
      following: req.params.id,
    });

    if (existing) {
      await existing.deleteOne();
      await User.findByIdAndUpdate(req.user._id, { $inc: { followingCount: -1 } });
      await User.findByIdAndUpdate(req.params.id, { $inc: { followerCount: -1 } });
      return res.json({ following: false });
    }

    await Follow.create({ follower: req.user._id, following: req.params.id });
    await User.findByIdAndUpdate(req.user._id, { $inc: { followingCount: 1 } });
    await User.findByIdAndUpdate(req.params.id, { $inc: { followerCount: 1 } });
    
    // Create notification
    await Notification.create({
      recipient: req.params.id,
      sender: req.user._id,
      type: 'follow',
    });

    res.json({ following: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/:id/followers
router.get('/:id/followers', async (req, res) => {
  try {
    const follows = await Follow.find({ following: req.params.id })
      .populate('follower', 'displayName photoURL bio')
      .lean();
    res.json(follows.map((f) => f.follower));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/users/:id/following
router.get('/:id/following', async (req, res) => {
  try {
    const follows = await Follow.find({ follower: req.params.id })
      .populate('following', 'displayName photoURL bio')
      .lean();
    res.json(follows.map((f) => f.following));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

export default router;
