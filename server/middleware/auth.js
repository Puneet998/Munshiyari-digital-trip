import Participant from '../models/Participant.js';

export function normalizeMobile(mobile) {
  if (!mobile) return '';
  return String(mobile).replace(/\D/g, '').slice(-10);
}

export async function attachParticipant(req, res, next) {
  const mobile = normalizeMobile(req.headers['x-participant-mobile']);
  if (!mobile || mobile.length !== 10) {
    return res.status(401).json({ error: 'Valid registered mobile number header required.' });
  }

  const participant = await Participant.findOne({ mobileNumber: mobile, activeStatus: true });
  if (!participant) {
    return res.status(401).json({ error: 'Participant not found or inactive.' });
  }

  req.participant = participant;
  next();
}
