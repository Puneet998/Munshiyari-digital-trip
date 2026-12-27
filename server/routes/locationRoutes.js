import { Router } from 'express';
import Location from '../models/Location.js';
import { attachParticipant } from '../middleware/auth.js';

const router = Router();

router.get('/', attachParticipant, async (req, res) => {
  try {
    const locations = await Location.find()
      .populate('participant', 'fullName mobileNumber assignedResponsibility isCoordinator department')
      .sort({ isSharing: -1, lastUpdatedAt: -1 });
    res.json(locations);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch locations.' });
  }
});

router.get('/:participantId/latest', attachParticipant, async (req, res) => {
  try {
    const location = await Location.findOne({ participant: req.params.participantId }).populate(
      'participant',
      'fullName mobileNumber assignedResponsibility isCoordinator department'
    );
    res.json(location || null);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch participant location.' });
  }
});

router.get('/:participantId', attachParticipant, async (req, res) => {
  try {
    const location = await Location.findOne({ participant: req.params.participantId }).populate(
      'participant',
      'fullName mobileNumber assignedResponsibility isCoordinator department'
    );
    res.json(location || null);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch participant location.' });
  }
});

router.post('/update', attachParticipant, async (req, res) => {
  try {
    const { latitude, longitude, accuracy } = req.body || {};
    if (typeof latitude !== 'number' || typeof longitude !== 'number') {
      return res.status(400).json({ error: 'Valid latitude and longitude are required.' });
    }
    const updated = await Location.findOneAndUpdate(
      { participant: req.participant._id },
      {
        participant: req.participant._id,
        latitude,
        longitude,
        accuracy: typeof accuracy === 'number' ? accuracy : null,
        isSharing: true,
        consentGrantedAt: new Date(),
        lastUpdatedAt: new Date(),
      },
      { upsert: true, new: true }
    ).populate('participant', 'fullName mobileNumber assignedResponsibility isCoordinator');

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update location.' });
  }
});

router.post('/stop', attachParticipant, async (req, res) => {
  try {
    const updated = await Location.findOneAndUpdate(
      { participant: req.participant._id },
      { isSharing: false, lastUpdatedAt: new Date() },
      { new: true }
    );
    res.json(updated || { isSharing: false });
  } catch (err) {
    res.status(500).json({ error: 'Failed to stop location sharing.' });
  }
});

export default router;
