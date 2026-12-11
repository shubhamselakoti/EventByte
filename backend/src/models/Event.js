/**
 * Event model.
 * availableSeats starts equal to totalSeats and goes down as tickets are booked.
 */
const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    // unique: MongoDB rejects a second event with the same code, even under concurrency.
    // uppercase + trim: ' rock-2027 ' is stored as 'ROCK-2027'.
    eventCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true },
    venue: { type: String, required: true },
    category: { type: String, required: true },
    date: { type: Date, required: true },
    ticketPrice: { type: Number, required: true },
    totalSeats: { type: Number, required: true },
    availableSeats: { type: Number, required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Event', eventSchema);