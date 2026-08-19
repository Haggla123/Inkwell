import express from 'express';
import User from '../models/User.js';
import Post from '../models/Post.js';
import Notification from '../models/Notification.js';
import WriterApplication from '../models/WriterApplication.js';
import Report from '../models/Report.js';
import { protect, isAdmin } from '../middleware/auth.js';

const router = express.Router();
router.use(protect, isAdmin);

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const [totalUsers, totalPosts, publishedPosts, totalViews] = await Promise.all([
      User.countDocuments(),
      Post.countDocuments(),
      Post.countDocuments({ status: 'published' }),
      Post.aggregate([{ $group: { _id: null, total: { $sum: '$views' } } }]),
    ]);
    res.json({
      totalUsers,
      totalPosts,
      publishedPosts,
      totalViews: totalViews[0]?.total || 0,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 }).lean();
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/users/:id/role
router.put('/users/:id/role', async (req, res) => {
  try {
    const { role } = req.body;
    if (!['reader', 'writer', 'admin'].includes(role))
      return res.status(400).json({ message: 'Invalid role' });
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PUT /api/admin/users/:id/ban
router.put('/users/:id/ban', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    user.isBanned = !user.isBanned;
    await user.save();
    res.json({ isBanned: user.isBanned });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/posts
router.get('/posts', async (req, res) => {
  try {
    const posts = await Post.find().sort({ createdAt: -1 }).lean();
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/admin/posts/:id
router.delete('/posts/:id', async (req, res) => {
  try {
    await Post.findByIdAndDelete(req.params.id);
    res.json({ message: 'Post deleted by admin' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/admin/applications
router.get('/applications', async (req, res) => {
  try {
    const apps = await WriterApplication.find().sort({ createdAt: -1 }).populate('user', 'displayName email photoURL role');
    res.json(apps);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/admin/applications/:id
router.put('/applications/:id', async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    const app = await WriterApplication.findById(req.params.id);
    if (!app) return res.status(404).json({ message: 'Application not found' });

    app.status = status;
    if (adminNote) app.adminNote = adminNote;
    await app.save();

    if (status === 'approved') {
      await User.findByIdAndUpdate(app.user, { role: 'writer' });
      await Notification.create({
        recipient: app.user,
        sender: req.user._id,
        type: 'comment', // Placeholder type or add 'system'
        post: null,
      });
    }

    res.json(app);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/admin/reports
router.get('/reports', async (req, res) => {
  try {
    const reports = await Report.find()
      .sort({ createdAt: -1 })
      .populate('reporter', 'displayName email photoURL')
      .populate('post', 'title slug');
    res.json(reports);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/admin/reports/:id
router.put('/reports/:id', async (req, res) => {
  try {
    const { status } = req.body;
    const report = await Report.findByIdAndUpdate(req.params.id, { status }, { new: true });
    res.json(report);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

export default router;
