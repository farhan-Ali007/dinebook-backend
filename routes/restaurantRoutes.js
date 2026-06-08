const express = require('express');
const router = express.Router();
const restaurantController = require('../controllers/restaurantController');
const bookingController = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', restaurantController.getRestaurants);
router.get('/:restaurantId/availability', bookingController.getAvailability);

router.get(
  '/:restaurantId/bookings',
  protect,
  authorize('admin'),
  bookingController.getRestaurantBookings
);

router.get('/:id', restaurantController.getRestaurant);

module.exports = router;
