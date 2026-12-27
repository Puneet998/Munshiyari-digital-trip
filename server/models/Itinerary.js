import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    time: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    location: { type: String, default: '', trim: true },
    coordinator: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Scheduled', 'To Be Confirmed', 'Completed'],
      default: 'Scheduled',
    },
    directionsUrl: { type: String, default: '', trim: true },
    category: {
      type: String,
      enum: ['meeting', 'travel', 'session', 'meal', 'activity', 'accommodation', 'navigation', 'emergency', 'return', 'other'],
      default: 'other',
    },
  },
  { _id: true }
);

const itinerarySchema = new mongoose.Schema(
  {
    dayNumber: {
      type: Number,
      required: true,
      unique: true,
      index: true,
    },
    date: {
      type: String,
      required: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    departureDetails: {
      type: String,
      default: '',
    },
    arrivalDetails: {
      type: String,
      default: '',
    },
    accommodationInfo: {
      type: String,
      default: '',
    },
    travelUpdates: {
      type: String,
      default: '',
    },
    importantAnnouncement: {
      type: String,
      default: '',
    },
    activities: [activitySchema],
  },
  { timestamps: true }
);

export default mongoose.model('Itinerary', itinerarySchema);
