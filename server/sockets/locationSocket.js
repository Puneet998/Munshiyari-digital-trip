import Location from '../models/Location.js';
import Participant from '../models/Participant.js';
import { normalizeMobile } from '../middleware/auth.js';

export function setupLocationSocket(io) {
  io.use(async (socket, next) => {
    try {
      const mobile = normalizeMobile(socket.handshake.auth?.mobileNumber);
      if (!mobile || mobile.length !== 10) {
        return next(new Error('Valid mobile number required for socket connection'));
      }
      const participant = await Participant.findOne({ mobileNumber: mobile, activeStatus: true });
      if (!participant) {
        return next(new Error('Participant not found'));
      }
      socket.participant = participant;
      next();
    } catch (err) {
      next(new Error('Socket authentication failed'));
    }
  });

  io.on('connection', (socket) => {
    const participant = socket.participant;
    socket.join('retreat-live');

    socket.on('location:update', async (payload) => {
      try {
        const { latitude, longitude, accuracy } = payload || {};
        if (
          typeof latitude !== 'number' ||
          typeof longitude !== 'number' ||
          latitude < -90 ||
          latitude > 90 ||
          longitude < -180 ||
          longitude > 180
        ) {
          return;
        }

        const updated = await Location.findOneAndUpdate(
          { participant: participant._id },
          {
            participant: participant._id,
            latitude,
            longitude,
            accuracy: typeof accuracy === 'number' ? accuracy : null,
            isSharing: true,
            connectionStatus: 'online',
            lastUpdatedAt: new Date(),
          },
          { upsert: true, new: true }
        ).populate('participant', 'fullName mobileNumber assignedResponsibility isCoordinator');

        io.to('retreat-live').emit('location:broadcast', updated);
      } catch (err) {
        console.error('Socket location:update error:', err.message);
      }
    });

    socket.on('location:stop', async () => {
      try {
        const updated = await Location.findOneAndUpdate(
          { participant: participant._id },
          { isSharing: false, connectionStatus: 'online', lastUpdatedAt: new Date() },
          { new: true }
        ).populate('participant', 'fullName mobileNumber assignedResponsibility isCoordinator');

        if (updated) {
          io.to('retreat-live').emit('location:broadcast', updated);
        }
      } catch (err) {
        console.error('Socket location:stop error:', err.message);
      }
    });

    socket.on('disconnect', async () => {
      try {
        const existing = await Location.findOne({ participant: participant._id });
        if (existing && existing.isSharing) {
          existing.connectionStatus = 'offline';
          await existing.save();
          const populated = await existing.populate(
            'participant',
            'fullName mobileNumber assignedResponsibility isCoordinator'
          );
          io.to('retreat-live').emit('location:broadcast', populated);
        }
      } catch (err) {
        console.error('Socket disconnect error:', err.message);
      }
    });
  });
}
