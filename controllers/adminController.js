const User = require('../models/User');
const Booking = require('../models/Booking');
const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { parseDateOnly } = require('../utils/bookingHelpers');
const { checkAvailability } = require('../services/availabilityService');

const startOfToday = () => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return d;
};

const startOfTomorrow = () => {
  const d = startOfToday();
  d.setUTCDate(d.getUTCDate() + 1);
  return d;
};

exports.getDashboardStats = asyncHandler(async (req, res) => {
  const today = startOfToday();
  const tomorrow = startOfTomorrow();

  const [
    totalRestaurants,
    activeRestaurants,
    totalUsers,
    totalBookings,
    todayBookings,
    pendingBookings,
    confirmedBookings,
    cancelledBookings,
    bookingsByStatus,
    recentBookings,
  ] = await Promise.all([
    Restaurant.countDocuments(),
    Restaurant.countDocuments({ isActive: true }),
    User.countDocuments({ role: 'user', isActive: true }),
    Booking.countDocuments(),
    Booking.countDocuments({ date: { $gte: today, $lt: tomorrow } }),
    Booking.countDocuments({ status: 'pending' }),
    Booking.countDocuments({ status: 'confirmed' }),
    Booking.countDocuments({ status: 'cancelled' }),
    Booking.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Booking.find()
      .populate('restaurant', 'name city')
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(8),
  ]);

  const coversToday = await Booking.aggregate([
    {
      $match: {
        date: { $gte: today, $lt: tomorrow },
        status: { $in: ['pending', 'confirmed'] },
      },
    },
    { $group: { _id: null, totalCovers: { $sum: '$partySize' } } },
  ]);

  res.json({
    success: true,
    data: {
      restaurants: { total: totalRestaurants, active: activeRestaurants },
      users: { total: totalUsers },
      bookings: {
        total: totalBookings,
        today: todayBookings,
        pending: pendingBookings,
        confirmed: confirmedBookings,
        cancelled: cancelledBookings,
        coversToday: coversToday[0]?.totalCovers || 0,
        byStatus: bookingsByStatus.map((s) => ({ status: s._id, count: s.count })),
      },
      recentBookings,
    },
  });
});

exports.getAllBookings = asyncHandler(async (req, res) => {
  const { status, date, restaurantId, page = 1, limit = 20, search } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (restaurantId) filter.restaurant = restaurantId;
  if (date) filter.date = parseDateOnly(date);
  if (search) {
    filter.$or = [
      { guestName: new RegExp(search, 'i') },
      { guestEmail: new RegExp(search, 'i') },
    ];
  }

  const pageNum = Math.max(Number(page), 1);
  const limitNum = Math.min(Math.max(Number(limit), 1), 100);
  const skip = (pageNum - 1) * limitNum;

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('restaurant', 'name city')
      .populate('user', 'name email')
      .sort({ date: -1, time: 1 })
      .skip(skip)
      .limit(limitNum),
    Booking.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: bookings.length,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum) || 1,
    data: bookings,
  });
});

exports.getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('restaurant')
    .populate('user', 'name email phone');

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  res.json({ success: true, data: booking });
});

exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ['pending', 'confirmed', 'cancelled', 'completed'];

  if (!allowed.includes(status)) {
    throw new AppError(`status must be one of: ${allowed.join(', ')}`);
  }

  const booking = await Booking.findById(req.params.id);
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (status === 'confirmed' && booking.status === 'cancelled') {
    const restaurant = await Restaurant.findById(booking.restaurant);
    await checkAvailability(restaurant, booking.date, booking.time, booking.partySize);
  }

  booking.status = status;
  await booking.save();
  await booking.populate('restaurant', 'name city');
  await booking.populate('user', 'name email');

  res.json({ success: true, data: booking });
});

exports.deleteBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findByIdAndDelete(req.params.id);
  if (!booking) {
    throw new AppError('Booking not found', 404);
  }
  res.json({ success: true, message: 'Booking deleted permanently' });
});

exports.getAllRestaurants = asyncHandler(async (req, res) => {
  const { includeInactive } = req.query;
  const filter = includeInactive === 'true' ? {} : { isActive: true };

  const restaurants = await Restaurant.find(filter).sort({ name: 1 });
  res.json({ success: true, count: restaurants.length, data: restaurants });
});

exports.getRestaurantById = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) {
    throw new AppError('Restaurant not found', 404);
  }
  res.json({ success: true, data: restaurant });
});

exports.getAllUsers = asyncHandler(async (req, res) => {
  const { role, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;

  const pageNum = Math.max(Number(page), 1);
  const limitNum = Math.min(Math.max(Number(limit), 1), 100);
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    count: users.length,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum) || 1,
    data: users,
  });
});

exports.getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('-password');
  if (!user) {
    throw new AppError('User not found', 404);
  }
  res.json({ success: true, data: user });
});

exports.updateUser = asyncHandler(async (req, res) => {
  const { name, phone, role, isActive } = req.body;
  const updates = {};

  if (name) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (role) {
    if (!['user', 'admin'].includes(role)) {
      throw new AppError('role must be user or admin');
    }
    updates.role = role;
  }
  if (isActive !== undefined) updates.isActive = isActive;

  if (req.params.id === String(req.user._id) && isActive === false) {
    throw new AppError('You cannot deactivate your own account');
  }

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  }).select('-password');

  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({ success: true, data: user });
});

exports.deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === String(req.user._id)) {
    throw new AppError('You cannot delete your own account');
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  ).select('-password');

  if (!user) {
    throw new AppError('User not found', 404);
  }

  res.json({ success: true, message: 'User deactivated', data: user });
});
