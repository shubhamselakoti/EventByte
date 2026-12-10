/**
 * User model.
 * Role defaults to 'user'; admins are never created through public registration.
 */
const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    // unique: MongoDB itself rejects a second account with the same email,
    // even if two registrations arrive at the same moment.
    // lowercase + trim: 'Asha@Example.COM ' is stored as 'asha@example.com'.
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    role: { type: String, enum: ['user', 'admin'], default: 'user' },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

module.exports = mongoose.model('User', userSchema);