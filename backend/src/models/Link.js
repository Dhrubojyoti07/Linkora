const mongoose = require('mongoose');

const linkSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner userId is required'],
    },
    originalUrl: {
      type: String,
      required: [true, 'Destination URL is required'],
      trim: true,
      maxlength: [2048, 'Destination URL must not exceed 2048 characters'],
    },
    shortCode: {
      type: String,
      required: [true, 'Short code is required'],
      trim: true,
      minlength: [3, 'Short code must be at least 3 characters'],
      maxlength: [64, 'Short code must be at most 64 characters'],
    },
    isCustomAlias: {
      type: Boolean,
      default: false,
    },
    title: {
      type: String,
      trim: true,
      maxlength: [140, 'Title must be at most 140 characters'],
      default: '',
    },
    status: {
      type: String,
      enum: ['active', 'paused', 'disabled'],
      default: 'active',
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    passwordHash: {
      type: String,
      default: null,
      select: false,
    },
    hasPassword: {
      type: Boolean,
      default: false,
    },
    clickCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    uniqueVisitorsCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastClickedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'links',
    timestamps: true,
  }
);

linkSchema.index({ shortCode: 1 }, { unique: true });
linkSchema.index({ userId: 1, createdAt: -1 });
linkSchema.index({ userId: 1, status: 1, createdAt: -1 });
linkSchema.index({ userId: 1, clickCount: -1 });
linkSchema.index({ expiresAt: 1 });

linkSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

const Link = mongoose.model('Link', linkSchema);

module.exports = Link;
