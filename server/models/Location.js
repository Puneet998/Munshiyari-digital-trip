import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema(
  {
    participant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Participant',
      required: true,
      unique: true,
      index: true,
    },
    latitude: {
      type: Number,
      required: true,
    },
    longitude: {
      type: Number,
      required: true,
    },
    accuracy: {
      type: Number,
      default: null,
    },
    isSharing: {
      type: Boolean,
      default: false,
      index: true,
    },
    connectionStatus: {
      type: String,
      enum: ['online', 'offline'],
      default: 'online',
    },
    consentGrantedAt: {
      type: Date,
      default: null,
    },
    lastUpdatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Location', locationSchema);
