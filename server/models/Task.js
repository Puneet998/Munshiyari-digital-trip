import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema(
  {
    coordinator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Coordinator',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Completed'],
      default: 'Pending',
      index: true,
    },
    dueDate: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Task', taskSchema);
