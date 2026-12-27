import mongoose from 'mongoose';

const emergencyContactSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      enum: [
        'National Emergency',
        'Ambulance',
        'Police',
        'Hospital',
        'Community Health Centre',
        'Referral Hospital',
        'Pharmacy',
        'Local Administration',
        'Transport & Roadside',
        'Trip Coordinator',
      ],
      required: true,
      index: true,
    },
    facilityType: { type: String, default: '', trim: true },
    phoneNumber: { type: String, required: true, trim: true },
    alternatePhone: { type: String, default: '', trim: true },
    email: { type: String, default: '', trim: true },
    address: { type: String, default: '', trim: true },
    district: { type: String, default: 'Pithoragarh', trim: true },
    state: { type: String, default: 'Uttarakhand', trim: true },
    officerName: { type: String, default: '', trim: true },
    officerDesignation: { type: String, default: '', trim: true },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    directionsUrl: { type: String, default: '', trim: true },
    source: { type: String, default: '', trim: true },
    lastVerifiedAt: { type: Date, default: Date.now },
    instructions: { type: String, default: '', trim: true },
    isVerified: { type: Boolean, default: true },
    isActive: { type: Boolean, default: true },
    priority: { type: Number, default: 10 },
  },
  { timestamps: true }
);

export default mongoose.model('EmergencyContact', emergencyContactSchema);
