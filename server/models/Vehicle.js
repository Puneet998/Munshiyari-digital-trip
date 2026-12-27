import mongoose from 'mongoose';

const vehicleSchema = new mongoose.Schema(
  {
    vehicleType: {
      type: String,
      required: true,
      trim: true,
    },
    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    driverName: {
      type: String,
      required: true,
      trim: true,
    },
    driverMobile: {
      type: String,
      required: true,
      trim: true,
    },
    transportCoordinator: { type: String, default: 'AMMAR' },
    travelOpsCoordinator: { type: String, default: 'HARSHIT VISHWAKARMA' },
    routeCoordinator: { type: String, default: 'PAWAN PANDEY' },
  },
  { timestamps: true }
);

export default mongoose.model('Vehicle', vehicleSchema);
