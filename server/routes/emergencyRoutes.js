import { Router } from 'express';
import EmergencyContact from '../models/EmergencyContact.js';

const router = Router();

// Publicly accessible even without login for participant safety
router.get('/', async (req, res) => {
  try {
    const contacts = await EmergencyContact.find().sort({ priority: 1, name: 1 });
    res.json(contacts);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load emergency contacts.' });
  }
});

export default router;
