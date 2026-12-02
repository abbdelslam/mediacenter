const express = require('express');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const seedDatabase = require('../seedRunner');

const router = express.Router();

// POST /api/setup — تهيئة أولية تعمل مرة واحدة فقط عندما لا يوجد أي مستخدم.
// بعد إنشاء أول حساب تصبح الاستجابة 409، فلا يمكن استخدامها لإعادة الكتابة.
router.post('/', asyncHandler(async function (req, res) {
  if (process.env.SETUP_KEY && req.headers['x-setup-key'] !== process.env.SETUP_KEY) {
    res.status(401);
    throw new Error('مفتاح التهيئة غير صحيح.');
  }

  const existing = await User.countDocuments();
  if (existing > 0) {
    res.status(409);
    throw new Error('النظام مهيأ بالفعل. سجّل الدخول بحساب قيادي.');
  }

  const result = await seedDatabase({ force: false });

  res.status(201).json({
    message: 'تمت تهيئة النظام بنجاح.',
    users: result.users,
    entities: result.entities,
    tasks: result.tasks,
    login: 'director',
  });
}));

module.exports = router;
