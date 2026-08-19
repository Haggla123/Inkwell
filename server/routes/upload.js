import express from 'express';
import multer from 'multer';
import { protect } from '../middleware/auth.js';
import { storage } from '../config/cloudinary.js';

const router = express.Router();

const upload = multer({
  storage,
  limits: { fileSize: (parseInt(process.env.MAX_FILE_SIZE_MB) || 5) * 1024 * 1024 },
});

// POST /api/upload/image
router.post('/image', protect, upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
  // Multer Cloudinary storage provides the secure_url in req.file.path
  res.json({ url: req.file.path });
});

export default router;
