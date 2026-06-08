require('dotenv').config();
const mongoose = require('mongoose');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');

const defaultHours = [
  { day: 'monday', open: '11:00', close: '22:00' },
  { day: 'tuesday', open: '11:00', close: '22:00' },
  { day: 'wednesday', open: '11:00', close: '22:00' },
  { day: 'thursday', open: '11:00', close: '22:00' },
  { day: 'friday', open: '11:00', close: '23:00' },
  { day: 'saturday', open: '10:00', close: '23:00' },
  { day: 'sunday', open: '10:00', close: '21:00' },
];

const sampleRestaurants = [
  {
    name: 'The Spice Garden',
    description: 'Modern Pakistani and continental dining with a rooftop view.',
    cuisine: 'Pakistani',
    address: '12 Mall Road',
    city: 'Lahore',
    phone: '+92-300-1234567',
    capacityPerSlot: 30,
    openingHours: defaultHours,
  },
  {
    name: 'Harbor Bistro',
    description: 'Fresh seafood and grilled steaks in a cozy setting.',
    cuisine: 'Seafood',
    address: '45 Sea View Blvd',
    city: 'Karachi',
    phone: '+92-321-9876543',
    capacityPerSlot: 24,
    openingHours: defaultHours,
  },
  {
    name: 'Olive & Basil',
    description: 'Italian pasta, wood-fired pizza, and weekend brunch.',
    cuisine: 'Italian',
    address: '8 F-7 Markaz',
    city: 'Islamabad',
    phone: '+92-333-5551212',
    capacityPerSlot: 20,
    openingHours: defaultHours,
  },
];

const seed = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('Set MONGODB_URI in .env before seeding');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log(`Connected to: ${uri}`);

  // Only insert restaurants that don't already exist (matched by name)
  let seededCount = 0;
  for (const r of sampleRestaurants) {
    const exists = await Restaurant.findOne({ name: r.name });
    if (!exists) {
      await Restaurant.create(r);
      seededCount++;
    }
  }
  console.log(`Seeded ${seededCount} new restaurants (${sampleRestaurants.length - seededCount} already existed)`);

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@restaurant.com').toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  // Use findOne + save so the pre('save') bcrypt hook always runs
  let adminUser = await User.findOne({ email: adminEmail });
  if (adminUser) {
    adminUser.password = adminPassword;
    adminUser.role = 'admin';
    adminUser.isActive = true;
    await adminUser.save();
    console.log(`Updated existing admin user: ${adminEmail}`);
  } else {
    await User.create({
      name: 'System Admin',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      isActive: true,
    });
    console.log(`Created admin user: ${adminEmail}`);
  }

  await mongoose.disconnect();
  console.log('Done. You can now log in with:');
  console.log(`  Email:    ${adminEmail}`);
  console.log(`  Password: ${adminPassword}`);
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
