const mongoose = require('mongoose');

const STATUS_VALUES = ['Applied', 'Interview', 'Selected', 'Rejected'];
const JOB_TYPE_VALUES = ['Full-time', 'Part-time', 'Internship', 'Contract', 'Remote'];

const isValidHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const applicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, 'Company name is required'],
      trim: true,
      maxlength: [100, 'Company name cannot exceed 100 characters'],
    },
    position: {
      type: String,
      required: [true, 'Job position is required'],
      trim: true,
      maxlength: [100, 'Job position cannot exceed 100 characters'],
    },
    location: {
      type: String,
      trim: true,
      maxlength: [100, 'Location cannot exceed 100 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: STATUS_VALUES,
      default: 'Applied',
    },
    jobType: {
      type: String,
      enum: JOB_TYPE_VALUES,
      default: 'Full-time',
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    interviewDate: {
      type: Date,
      default: null,
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Job URL cannot exceed 500 characters'],
      default: '',
      validate: {
        validator: isValidHttpUrl,
        message: 'Job URL must be a valid http or https URL',
      },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Notes cannot exceed 2000 characters'],
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUS_VALUES = STATUS_VALUES;
module.exports.JOB_TYPE_VALUES = JOB_TYPE_VALUES;
module.exports.isValidHttpUrl = isValidHttpUrl;
