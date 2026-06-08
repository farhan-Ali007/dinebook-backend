const AppError = require('./AppError');

const parseDateOnly = (dateInput) => {
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) {
    throw new AppError('Invalid date format. Use YYYY-MM-DD.');
  }
  date.setUTCHours(0, 0, 0, 0);
  return date;
};

const isPastDate = (date) => {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return date < today;
};

const DAY_NAMES = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
];

const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const isWithinOpeningHours = (restaurant, date, time) => {
  const dayName = DAY_NAMES[date.getUTCDay()];
  const schedule = restaurant.openingHours?.find((h) => h.day === dayName);

  if (!schedule || schedule.closed) {
    return false;
  }

  const slot = timeToMinutes(time);
  const open = timeToMinutes(schedule.open);
  const close = timeToMinutes(schedule.close);
  return slot >= open && slot < close;
};

module.exports = {
  parseDateOnly,
  isPastDate,
  isWithinOpeningHours,
  timeToMinutes,
};
