const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');
const { isWithinOpeningHours } = require('../utils/bookingHelpers');

const ACTIVE_STATUSES = ['pending', 'confirmed'];

const getBookedCovers = async (restaurantId, date, time) => {
  const bookings = await Booking.find({
    restaurant: restaurantId,
    date,
    time,
    status: { $in: ACTIVE_STATUSES },
  }).select('partySize');

  return bookings.reduce((sum, b) => sum + b.partySize, 0);
};

const checkAvailability = async (restaurant, date, time, partySize) => {
  if (!isWithinOpeningHours(restaurant, date, time)) {
    throw new AppError('Restaurant is closed at the selected date and time');
  }

  const bookedCovers = await getBookedCovers(restaurant._id, date, time);
  const remaining = restaurant.capacityPerSlot - bookedCovers;

  if (partySize > remaining) {
    throw new AppError(
      `Not enough availability. Only ${Math.max(remaining, 0)} seats left for this time slot`
    );
  }

  return { bookedCovers, remaining: remaining - partySize };
};

module.exports = { checkAvailability, getBookedCovers };
