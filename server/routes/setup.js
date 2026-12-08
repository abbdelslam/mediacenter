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

// POST /api/setup/reset-password — استعادة محمية لمشرف التقنية عند الحجب.
// تتطلب ضبط SETUP_KEY في البيئة وترويسة x-setup-key مطابقة. لا تعمل بدون مفتاح.
router.post('/reset-password', asyncHandler(async function (req, res) {
  if (!process.env.SETUP_KEY) {
    res.status(503);
    throw new Error('ميزة الاستعادة غير مفعّلة. اضبط SETUP_KEY في بيئة النشر.');
  }
  if (req.headers['x-setup-key'] !== process.env.SETUP_KEY) {
    res.status(401);
    throw new Error('مفتاح التهيئة غير صحيح.');
  }

  const username = String((req.body && req.body.username) || 'tech').toLowerCase().trim();
  const password = req.body && req.body.password;
  const passwordHash = req.body && req.body.passwordHash;

  if (!password && !passwordHash) {
    res.status(400);
    throw new Error('أدخل password (نص جديد) أو passwordHash (bcrypt).');
  }

  const user = await User.findOne({ username }).select('+password');
  if (!user) {
    res.status(404);
    throw new Error('المستخدم غير موجود.');
  }
  if (user.role === 'supervisor') { res.status(403); throw new Error('لا يُسمح بتغيير كلمة مرور المشرف.'); }

  if (password) {
    if (String(password).length < 6) { res.status(400); throw new Error('كلمة المرور ٦ أحرف على الأقل.'); }
    user.password = password;
    await user.save(); // السكيمة تُشفّر بـ bcrypt تلقائياً
  } else {
    // تعيين hash جاهز دون إعادة تشفير
    await User.collection.updateOne({ _id: user._id }, { $set: { password: String(passwordHash) } });
  }

  // للاستعادة، تأكد أن الحساب مشرف تقني نشط
  await User.collection.updateOne({ _id: user._id }, { $set: { active: true } });

  res.json({ message: 'تمت إعادة تعيين كلمة المرور لحساب ' + username + '.', username, role: user.role });
}));
