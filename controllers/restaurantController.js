const Restaurant = require('../models/Restaurant');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

exports.getRestaurants = asyncHandler(async (req, res) => {
  const { city, cuisine, search } = req.query;
  const filter = { isActive: true };

  if (city) filter.city = new RegExp(city, 'i');
  if (cuisine) filter.cuisine = new RegExp(cuisine, 'i');
  if (search) filter.$text = { $search: search };

  const restaurants = await Restaurant.find(filter).sort({ name: 1 });

  res.json({ success: true, count: restaurants.length, data: restaurants });
});

exports.getRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant || !restaurant.isActive) {
    throw new AppError('Restaurant not found', 404);
  }
  res.json({ success: true, data: restaurant });
});

exports.createRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.create(req.body);
  res.status(201).json({ success: true, data: restaurant });
});

exports.updateRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!restaurant) {
    throw new AppError('Restaurant not found', 404);
  }
  res.json({ success: true, data: restaurant });
});

exports.deleteRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );
  if (!restaurant) {
    throw new AppError('Restaurant not found', 404);
  }
  res.json({ success: true, message: 'Restaurant deactivated' });
});
