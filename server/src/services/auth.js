const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

async function hashPassword(plain) {
  return bcrypt.hash(plain, 10);
}

async function comparePassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function signToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, email: user.email, name: user.full_name },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

/** Generates a random temporary password, e.g. "Pmt-8f2ac91b" */
function generateTempPassword() {
  return 'Pmt-' + Math.random().toString(36).slice(2, 10);
}

module.exports = { hashPassword, comparePassword, signToken, verifyToken, generateTempPassword };
