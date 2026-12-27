import { Router } from 'express';
import Participant from '../models/Participant.js';
import Location from '../models/Location.js';
import { normalizeMobile } from '../middleware/auth.js';

const router = Router();

router.post('/login', async (req, res) => {
  try {
    const mobile = normalizeMobile(req.body?.mobileNumber);
    if (!mobile || mobile.length !== 10) {
      return res.status(400).json({
        error: 'Please enter a valid 10-digit registered mobile number.',
      });
    }

    const participant = await Participant.findOne({
      mobileNumber: mobile,
      activeStatus: true,
    });

    if (!participant) {
      return res.status(403).json({
        error: 'Access denied. This mobile number is not in the registered Munsiyari Retreat 2026 participant directory.',
      });
    }

    return res.json({
      participant,
      notice: 'Convenience-access login active for closed retreat group. Mobile number alone does not prove identity.',
    });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

router.post('/logout', async (req, res) => {
  try {
    const mobile = normalizeMobile(req.body?.mobileNumber);
    if (mobile && mobile.length === 10) {
      const participant = await Participant.findOne({ mobileNumber: mobile });
      if (participant) {
        await Location.findOneAndUpdate(
          { participant: participant._id },
          { isSharing: false, lastUpdatedAt: new Date() }
        );
      }
    }
    return res.json({ message: 'Logged out and location sharing stopped.' });
  } catch (err) {
    return res.status(500).json({ error: 'Logout failed.' });
  }
});

export default router;
