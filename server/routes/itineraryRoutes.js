import { Router } from 'express';
import Itinerary from '../models/Itinerary.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const days = await Itinerary.find().sort({ dayNumber: 1 });
    res.json(days);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load itinerary.' });
  }
});

export default router;
