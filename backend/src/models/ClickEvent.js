const mongoose = require('mongoose');

const clickEventSchema = new mongoose.Schema(
  {
    linkId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Link',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    shortCode: {
      type: String,
      required: true,
      trim: true,
    },
    clickedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    ipHash: {
      type: String,
      required: true,
    },
    visitorHash: {
      type: String,
      required: true,
    },
    country: {
      type: String,
      default: 'Unknown',
    },
    countryCode: {
      type: String,
      default: 'XX',
    },
    city: {
      type: String,
      default: 'Unknown',
    },
    deviceType: {
      type: String,
      enum: ['desktop', 'mobile', 'tablet', 'bot', 'other'],
      default: 'other',
    },
    browser: {
      type: String,
      default: 'Unknown',
    },
    os: {
      type: String,
      default: 'Unknown',
    },
    referrer: {
      type: String,
      default: 'Direct',
    },
    referrerDomain: {
      type: String,
      default: 'Direct',
    },
  },
  {
    collection: 'click_events',
    timestamps: false,
  }
);

clickEventSchema.index({ userId: 1, clickedAt: -1 });
clickEventSchema.index({ linkId: 1, clickedAt: -1 });
clickEventSchema.index({ userId: 1, linkId: 1, clickedAt: -1 });
clickEventSchema.index({ userId: 1, visitorHash: 1, clickedAt: -1 });
clickEventSchema.index({ linkId: 1, visitorHash: 1 });
clickEventSchema.index({ userId: 1, country: 1, clickedAt: -1 });
clickEventSchema.index({ userId: 1, deviceType: 1, clickedAt: -1 });
clickEventSchema.index({ userId: 1, referrerDomain: 1, clickedAt: -1 });

const ClickEvent = mongoose.model('ClickEvent', clickEventSchema);

module.exports = ClickEvent;
