import { Router } from 'express';
import Coordinator from '../models/Coordinator.js';
import Responsibility from '../models/Responsibility.js';
import Task from '../models/Task.js';
import { attachParticipant } from '../middleware/auth.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const [coordinators, responsibilities, tasks] = await Promise.all([
      Coordinator.find({ active: true }).sort({ name: 1 }),
      Responsibility.find(),
      Task.find().sort({ createdAt: -1 }),
    ]);
    res.json({ coordinators, responsibilities, tasks });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load responsibilities and tasks.' });
  }
});

router.patch('/tasks/:id/status', attachParticipant, async (req, res) => {
  try {
    const { status } = req.body || {};
    if (!['Pending', 'In Progress', 'Completed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid task status.' });
    }
    if (!req.participant.isCoordinator) {
      return res.status(403).json({ error: 'Only coordinators can update task status.' });
    }
    const updated = await Task.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!updated) return res.status(404).json({ error: 'Task not found.' });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update task status.' });
  }
});

export default router;
