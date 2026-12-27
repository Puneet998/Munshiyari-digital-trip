import { Router } from 'express';
import Participant from '../models/Participant.js';
import { normalizeMobile } from '../middleware/auth.js';

const router = Router();

const WELFARE_SAFETY_COORDINATORS = ['SONA PANDEY', 'YASHAVANT YADAV'];

router.get('/', async (req, res) => {
  try {
    const requesterMobile = normalizeMobile(req.headers['x-participant-mobile']);
    const requester = requesterMobile
      ? await Participant.findOne({ mobileNumber: requesterMobile, activeStatus: true })
      : null;

    const isWelfareOrSafety =
      requester && WELFARE_SAFETY_COORDINATORS.includes(requester.fullName);

    const participants = await Participant.find().sort({ srNo: 1 });

    const sanitized = participants.map((p) => {
      const obj = p.toObject();
      const isSelf = requester && String(requester._id) === String(p._id);
      if (!isSelf && !isWelfareOrSafety) {
        delete obj.specialHealthRequirements;
      }
      return obj;
    });

    res.json(sanitized);
  } catch (err) {
    res.status(500).json({ error: 'Failed to load participants.' });
  }
});

export default router;
