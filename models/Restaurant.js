const mongoose = require('mongoose');

const openingHoursSchema = new mongoose.Schema(
  {
    day: {
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],
      required: true,
    },
    open: { type: String, required: true },
    close: { type: String, required: true },
    closed: { type: Boolean, default: false },
  },
  { _id: false }
);

const restaurantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    cuisine: { type: String, trim: true },
    address: { type: String, required: true, trim: true },
    city: { type: String, trim: true },
    phone: { type: String, trim: true },
    imageUrl: { type: String, trim: true },
    capacityPerSlot: {
      type: Number,
      required: true,
      min: 1,
      default: 40,
    },
    slotDurationMinutes: { type: Number, default: 90, min: 30 },
    openingHours: [openingHoursSchema],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

restaurantSchema.index({ name: 'text', cuisine: 'text', city: 'text' });

module.exports = mongoose.model('Restaurant', restaurantSchema);
