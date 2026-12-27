import { Router } from 'express';
import Announcement from '../models/Announcement.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const items = await Announcement.find({ active: true }).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load announcements.' });
  }
});

export default router;
