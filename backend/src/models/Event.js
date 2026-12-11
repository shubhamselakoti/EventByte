/**
 * Event model.
 * availableSeats starts equal to totalSeats and goes down as tickets are booked.
 */
const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    eventCode: { type: String, required: true },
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