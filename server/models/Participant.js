import mongoose from 'mongoose';

const participantSchema = new mongoose.Schema(
  {
    srNo: {
      type: Number,
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    mobileNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      index: true,
    },
    mobileStatus: {
      type: String,
      enum: ['Verified', 'Pending Verification'],
      default: 'Pending Verification',
    },
    nameMismatchNote: {
      type: String,
      default: '',
    },
    department: {
      type: String,
      default: 'Retreat Participant',
      trim: true,
    },
    assignedResponsibility: {
      type: String,
      default: 'Participant',
      trim: true,
    },
    emergencyContacts: [
      {
        type: String,
        trim: true,
      },
    ],
    specialHealthRequirements: {
      type: String,
      default: '',
    },
    isCoordinator: {
      type: Boolean,
      default: false,
    },
    activeStatus: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Participant', participantSchema);
