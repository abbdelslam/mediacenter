const jwt = require('jsonwebtoken');

function jwtSecret() {
  const s = process.env.JWT_SECRET;
  if (!s || String(s).length < 16) {
    throw new Error('JWT_SECRET غير مضبوط أو قصير جداً. استخدم قيمة عشوائية 32+ حرفاً.');
  }
  return s;
}

const generateToken = (id) => {
  return jwt.sign({ id }, jwtSecret(), {
    expiresIn: '30d',
  });
};

module.exports = { generateToken };
