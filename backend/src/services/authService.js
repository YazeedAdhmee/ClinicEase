// Business logic for accounts: registration, login and "who am I".
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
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

// Checks the password and returns a signed JWT valid for 24 hours.
async function login({ email, password }) {
  const user = await userRepository.findByEmail(email.trim().toLowerCase());

  // Same message for "no such email" and "wrong password", so the API
  // does not reveal which emails are registered.
  const passwordMatches = user && (await bcrypt.compare(password, user.passwordHash));
  if (!passwordMatches) {
    throw new HttpError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new HttpError(403, 'This account is deactivated');
  }

  // The token stores only the user id and role (no secrets).
  const token = jwt.sign({ id: user.id, role: user.role }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
  return { token, user: toPublicUser(user) };
}

async function getCurrentUser(userId) {
  const user = await userRepository.findById(userId);
  if (!user) {
    throw new HttpError(404, 'User not found');
  }
  return toPublicUser(user);
}

module.exports = { register, login, getCurrentUser, toPublicUser, SALT_ROUNDS };
