const jwt = require('jsonwebtoken');

function jwtSecret() {
  const s = process.env.JWT_SECRET;
  if (!s || String(s).length < 16) {
    throw new Error('JWT_SECRET غير مضبوط أو قصير جداً. استخدم قيمة عشوائية 32+ حرفاً.');
  }
  return s;
}

/**
 * @param {object|string} idOrUser كائن مستخدم أو معرّف
 * @param {number} [version] نسخة الجلسة (يُستخرج من المستخدم إن كان كائناً)
 */
const generateToken = (idOrUser, version) => {
  const id = (idOrUser && idOrUser._id) ? idOrUser._id : idOrUser;
  const tv = (idOrUser && typeof idOrUser === 'object' && idOrUser.tokenVersion !== undefined)
    ? (idOrUser.tokenVersion || 0)
    : (version || 0);
  return jwt.sign({ id, tv }, jwtSecret(), { expiresIn: '30d' });
};

module.exports = { generateToken };