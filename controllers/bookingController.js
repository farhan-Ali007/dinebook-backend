const Booking = require('../models/Booking');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { parseDateOnly, isPastDate } = require('../utils/bookingHelpers');
const { checkAvailability, getBookedCovers } = require('../services/availabilityService');
const { assertBookingAccess } = require('../utils/bookingAccess');

exports.createBooking = asyncHandler(async (req, res) => {
  const { restaurantId, guestName, guestEmail, guestPhone, date, time, partySize, specialRequests } =
    req.body;

  if (!restaurantId || !date || !time || !partySize) {
    throw new AppError('restaurantId, date, time, and partySize are required');
  }

  const resolvedName = guestName || req.user?.name;
  const resolvedEmail = (guestEmail || req.user?.email)?.toLowerCase();

  if (!resolvedName || !resolvedEmail) {
    throw new AppError('guestName and guestEmail are required (or log in to use your account details)');
  }

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant || !restaurant.isActive) {
    throw new AppError('Restaurant not found', 404);
  }

  const bookingDate = parseDateOnly(date);
  if (isPastDate(bookingDate)) {
    throw new AppError('Cannot book a date in the past');
  }

  await checkAvailability(restaurant, bookingDate, time, Number(partySize));

  const booking = await Booking.create({
    restaurant: restaurantId,
    user: req.user?._id,
    guestName: resolvedName,
    guestEmail: resolvedEmail,
    guestPhone: guestPhone || req.user?.phone,
    date: bookingDate,
    time,
    partySize,
    specialRequests,
    status: 'pending',
  });

  await booking.populate('restaurant', 'name address city phone');

  res.status(201).json({ success: true, data: booking });
});

exports.getAvailability = asyncHandler(async (req, res) => {
  const { date, time } = req.query;
  if (!date || !time) {
    throw new AppError('date and time query parameters are required');
  }

  const restaurant = await Restaurant.findById(req.params.restaurantId);
  if (!restaurant || !restaurant.isActive) {
    throw new AppError('Restaurant not found', 404);
  }

  const bookingDate = parseDateOnly(date);
  const bookedCovers = await getBookedCovers(restaurant._id, bookingDate, time);
  const availableCovers = Math.max(restaurant.capacityPerSlot - bookedCovers, 0);

  res.json({
    success: true,
    data: {
      restaurantId: restaurant._id,
      date: bookingDate,
      time,
      capacityPerSlot: restaurant.capacityPerSlot,
      bookedCovers,
      availableCovers,
    },
  });
});

exports.getRestaurantBookings = asyncHandler(async (req, res) => {
  const { date, status } = req.query;
  const filter = { restaurant: req.params.restaurantId };

  if (date) filter.date = parseDateOnly(date);
  if (status) filter.status = status;

  const bookings = await Booking.find(filter)
    .populate('restaurant', 'name')
    .populate('user', 'name email')
    .sort({ date: 1, time: 1 });

  res.json({ success: true, count: bookings.length, data: bookings });
});

exports.getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({
    $or: [{ user: req.user._id }, { guestEmail: req.user.email }],
  })
    .populate('restaurant', 'name address city phone')
    .sort({ date: -1, time: 1 });

  res.json({ success: true, count: bookings.length, data: bookings });
});

exports.getGuestBookings = asyncHandler(async (req, res) => {
  const email = (req.query.email || req.user.email).toLowerCase();

  if (req.user.role !== 'admin' && email !== req.user.email.toLowerCase()) {
    throw new AppError('You can only view your own bookings', 403);
  }

  const bookings = await Booking.find({ guestEmail: email })
    .populate('restaurant', 'name address city phone')
    .sort({ date: -1, time: 1 });

  res.json({ success: true, count: bookings.length, data: bookings });
});

exports.getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate(
    'restaurant',
    'name address city phone'
  );
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  assertBookingAccess(booking, req.user);

  res.json({ success: true, data: booking });
});

exports.cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  assertBookingAccess(booking, req.user);

  if (booking.status === 'cancelled') {
    throw new AppError('Booking is already cancelled');
  }

  booking.status = 'cancelled';
  await booking.save();

  res.json({ success: true, data: booking });
});
