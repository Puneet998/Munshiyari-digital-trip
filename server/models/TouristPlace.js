import mongoose from 'mongoose';

const touristPlaceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, default: '', trim: true },
    category: {
      type: String,
      enum: [
        'Mountains & Viewpoints',
        'Temples',
        'Waterfalls',
        'Trekking Locations',
        'Tourist Attractions',
        'Lakes & Nature',
        'Cultural Heritage',
        'Multi-day Expeditions',
      ],
      required: true,
      index: true,
    },
    description: { type: String, required: true, trim: true },
    experience: { type: String, default: '', trim: true },
    address: { type: String, default: 'Munsiyari, Pithoragarh, Uttarakhand', trim: true },
    village: { type: String, default: 'Munsiyari', trim: true },
    coordinates: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
    },
    approximateDistanceFromMunsiyari: { type: String, default: '' },
    elevation: { type: String, default: '' },
    difficulty: {
      type: String,
      enum: ['Easy', 'Moderate', 'Challenging', 'Expedition'],
      default: 'Easy',
    },
    estimatedVisitDuration: { type: String, default: '' },
    bestSeason: { type: String, default: '' },
    preparation: { type: String, default: '' },
    safetyInstructions: { type: String, default: '' },
    guideContact: { type: String, default: '' },
    contactVerificationStatus: { type: String, default: 'Contact details awaiting verification.' },
    mapNavigationUrl: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    isExpedition: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('TouristPlace', touristPlaceSchema);
