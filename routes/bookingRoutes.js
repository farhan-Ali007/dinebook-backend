const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const { protect, optionalProtect, authorize } = require('../middleware/authMiddleware');
const { bookingCreateLimiter } = require('../middleware/rateLimiter');

router.post('/', bookingCreateLimiter, optionalProtect, bookingController.createBooking);

router.get('/me', protect, authorize('user', 'admin'), bookingController.getMyBookings);
router.get('/', protect, bookingController.getGuestBookings);
router.get('/:id', protect, bookingController.getBooking);
router.delete('/:id', protect, bookingController.cancelBooking);

module.exports = router;
