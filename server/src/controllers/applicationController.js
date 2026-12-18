const mongoose = require('mongoose');
const Application = require('../models/Application');
const { STATUS_VALUES, JOB_TYPE_VALUES, isValidHttpUrl } = Application;

const ALLOWED_FIELDS = [
  'company',
  'position',
  'location',
  'status',
  'jobType',
  'appliedDate',
  'interviewDate',
  'jobUrl',
  'notes',
];

const STRING_FIELDS = new Set(['company', 'position', 'location', 'status', 'jobType', 'jobUrl', 'notes']);

const sanitizePayload = (body = {}, { isCreate = false } = {}) => {
  const payload = {};

  for (const field of ALLOWED_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) continue;

    const value = body[field];

    if (field === 'appliedDate' || field === 'interviewDate') {
      if (value === '' || value === null || value === undefined) {
        if (field === 'interviewDate') {
          payload.interviewDate = null;
        } else if (!isCreate) {
          return { error: 'Applied date cannot be empty' };
        }
        continue;
      }

      const parsedDate = new Date(value);
      if (Number.isNaN(parsedDate.getTime())) {
        return { error: `Invalid ${field}` };
      }
      payload[field] = parsedDate;
      continue;
    }

    if (STRING_FIELDS.has(field)) {
      if (typeof value !== 'string') {
        return { error: `${field} must be a string` };
      }
      payload[field] = value.trim();
    }
  }

  if (payload.jobUrl && !isValidHttpUrl(payload.jobUrl)) {
    return { error: 'Job URL must be a valid http or https URL' };
  }

  if (payload.status && !STATUS_VALUES.includes(payload.status)) {
    return { error: `Status must be one of: ${STATUS_VALUES.join(', ')}` };
  }

  if (payload.jobType && !JOB_TYPE_VALUES.includes(payload.jobType)) {
    return { error: `Job type must be one of: ${JOB_TYPE_VALUES.join(', ')}` };
  }

  return { payload };
};

const formatValidationError = (error, fallbackMessage) => {
  if (error?.name === 'ValidationError') {
    return Object.values(error.errors)[0]?.message || fallbackMessage;
  }
  if (error?.name === 'CastError') {
    return `Invalid value for ${error.path}`;
  }
  return fallbackMessage;
};

// @desc    Get all applications for logged-in user
// @route   GET /api/applications
const getApplications = async (req, res) => {
  try {
    const { status, jobType, search, sort = 'newest' } = req.query;

    const filter = { user: req.user._id };

    if (status && status !== 'All') {
      if (!STATUS_VALUES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: `Invalid status filter. Allowed: ${STATUS_VALUES.join(', ')}`,
        });
      }
      filter.status = status;
    }

    if (jobType && jobType !== 'All') {
      if (!JOB_TYPE_VALUES.includes(jobType)) {
        return res.status(400).json({
          success: false,
          message: `Invalid jobType filter. Allowed: ${JOB_TYPE_VALUES.join(', ')}`,
        });
      }
      filter.jobType = jobType;
    }

    if (typeof search === 'string' && search.trim()) {
      const searchRegex = new RegExp(
        search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );

      filter.$or = [
        { company: searchRegex },
        { position: searchRegex },
        { location: searchRegex },
      ];
    }

    const sortOptions = {
      newest: { appliedDate: -1, createdAt: -1 },
      oldest: { appliedDate: 1, createdAt: 1 },
      company: { company: 1, createdAt: -1 },
      updated: { updatedAt: -1 },
    };

    const applications = await Application.find(filter)
      .sort(sortOptions[sort] || sortOptions.newest);

    return res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch applications',
    });
  }
};

// @desc    Get one application
// @route   GET /api/applications/:id
const getApplication = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid application ID',
    });
  }

  try {
    const application = await Application.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found',
      });
    }

    return res.status(200).json({
      success: true,
      application,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch application',
    });
  }
};

// @desc    Create an application
// @route   POST /api/applications
const createApplication = async (req, res) => {
  try {
    const { payload, error } = sanitizePayload(req.body, { isCreate: true });
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    if (!payload.company || !payload.position) {
      return res.status(400).json({
        success: false,
        message: 'Company and position are required',
      });
    }

    const application = await Application.create({
      ...payload,
      user: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Application created successfully',
      application,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: formatValidationError(error, 'Failed to create application'),
    });
  }
};

// @desc    Update an application
// @route   PUT /api/applications/:id
const updateApplication = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid application ID',
    });
  }

  try {
    const { payload, error } = sanitizePayload(req.body, { isCreate: false });
    if (error) {
      return res.status(400).json({
        success: false,
        message: error,
      });
    }

    if (Object.keys(payload).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid update fields provided',
      });
    }

    const application = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      payload,
      { new: true, runValidators: true }
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Application updated successfully',
      application,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: formatValidationError(error, 'Failed to update application'),
    });
  }
};

// @desc    Delete an application
// @route   DELETE /api/applications/:id
const deleteApplication = async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: 'Invalid application ID',
    });
  }

  try {
    const application = await Application.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!application) {
      return res.status(404).json({
        success: false,
        message: 'Application not found',
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Application deleted successfully',
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Failed to delete application',
    });
  }
};

module.exports = {
  getApplications,
  getApplication,
  createApplication,
  updateApplication,
  deleteApplication,
  sanitizePayload,
};
