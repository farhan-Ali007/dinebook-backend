const AppError = require('./AppError');

const canAccessBooking = (booking, user) => {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (booking.user && String(booking.user) === String(user._id)) return true;
  if (booking.guestEmail === user.email.toLowerCase()) return true;
  return false;
};

const assertBookingAccess = (booking, user) => {
  if (!canAccessBooking(booking, user)) {
    throw new AppError('Not authorized to access this booking', 403);
  }
};

module.exports = { canAccessBooking, assertBookingAccess };
