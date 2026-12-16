// Business logic for accounts: registration (and login, added in CLIN-5).
const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const HttpError = require('../utils/httpError');

const SALT_ROUNDS = 10;

// The user object we send to the client: never include the password hash.
function toPublicUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

// BR-09: anyone can register, but only as a PATIENT.
async function register({ fullName, email, phone, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  // BR-11: email is unique.
  const existing = await userRepository.findByEmail(normalizedEmail);
  if (existing) {
    throw new HttpError(409, 'Email is already registered');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await userRepository.create({
    fullName: fullName.trim(),
    email: normalizedEmail,
    phone: phone || null,
    passwordHash,
    role: 'PATIENT',
  });
  return toPublicUser(user);
}

module.exports = { register, toPublicUser, SALT_ROUNDS };
