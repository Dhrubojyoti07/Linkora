const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    familyId: {
      type: String,
      required: true,
    },
    userAgent: {
      type: String,
      default: 'Unknown',
    },
    deviceSummary: {
      type: String,
      default: 'Web Browser',
    },
    ipHash: {
      type: String,
      default: null,
    },
    lastActiveAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    revokedAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'sessions',
    timestamps: true,
  }
);

sessionSchema.index({ familyId: 1 }, { unique: true });
sessionSchema.index({ userId: 1, revokedAt: 1, lastActiveAt: -1 });
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Session = mongoose.model('Session', sessionSchema);

module.exports = Session;
