import { Router } from 'express';
import Vehicle from '../models/Vehicle.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const vehicle = await Vehicle.findOne().sort({ createdAt: -1 });
    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load vehicle details.' });
  }
});

export default router;
