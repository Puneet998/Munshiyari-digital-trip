import { Router } from 'express';
import TouristPlace from '../models/TouristPlace.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const places = await TouristPlace.find().sort({ category: 1, name: 1 });
    res.json(places);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load tourist places.' });
  }
});

export default router;
