/**
 * TicketTally model: how many tickets one user currently holds for one event,
 * summed over their confirmed bookings.
 *
 * It exists so the per-user ticket limit can be enforced atomically: a single
 * conditional update on this one document ("add n only if the total stays
 * within the limit") cannot be raced by simultaneous booking requests, which a
 * "count the user's bookings, then insert" check could.
 */
const mongoose = require('mongoose');

const ticketTallySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    tickets: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

// One tally per user per event; also what makes a concurrent first booking safe
ticketTallySchema.index({ user: 1, event: 1 }, { unique: true });

module.exports = mongoose.model('TicketTally', ticketTallySchema);
