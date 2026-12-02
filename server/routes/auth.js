const express = require('express');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const { generateToken } = require('../utils/token');
const { protect, supervisorOnly } = require('../middleware/auth');

const router = express.Router();

function serializeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    username: user.username,
    role: user.role,
    specialty: user.specialty,
    title: user.title,
    active: user.active,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register — إنشاء عضو جديد (مشرف التقنية فقط)
router.post(
  '/register',
  protect,
  supervisorOnly,
  asyncHandler(async (req, res) => {
    const { name, username, password, specialty, title } = req.body;

    if (!name || !username || !password) {
      res.status(400);
      throw new Error('الاسم واسم المستخدم وكلمة المرور مطلوبة.');
    }

    const exists = await User.findOne({ username: String(username).toLowerCase().trim() });
    if (exists) {
      res.status(400);
      throw new Error('اسم المستخدم مستخدم بالفعل.');
    }

    const user = await User.create({
      name,
      username,
      password,
      role: 'member', // لا يُسمح بإنشاء قيادة من هذه الواجهة
      specialty: specialty || null,
      title: title || 'عضو المركز الإعلامي',
    });

    res.status(201).json(serializeUser(user));
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { username, password } = req.body || {};

    if (!username || !password) {
      res.status(400);
      throw new Error('أدخل اسم المستخدم وكلمة المرور.');
    }

    const user = await User.findOne({ username: String(username).toLowerCase().trim() }).select('+password');

    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة.');
    }

    if (user.active === false) {
      res.status(403);
      throw new Error('هذا الحساب موقوف. تواصل مع إدارة المركز.');
    }

    res.json({
      ...serializeUser(user),
      token: generateToken(user._id),
    });
  })
);

// GET /api/auth/me
router.get('/me', protect, asyncHandler(async (req, res) => {
  res.json(serializeUser(req.user));
}));

// PUT /api/auth/password — تغيير كلمة مرور المستخدم الحالي
router.put('/password', protect, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};

  if (!currentPassword || !newPassword) {
    res.status(400);
    throw new Error('أدخل كلمة المرور الحالية والجديدة.');
  }
  if (String(newPassword).length < 6) {
    res.status(400);
    throw new Error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.');
  }

  const user = await User.findById(req.user._id).select('+password');
  if (user.role === 'secretary' || user.role === 'director') {
    res.status(403);
    throw new Error('تغيير كلمة المرور لحسابات القيادة يخضع لسيطرة مشرف التقنية.');
  }

  const matches = await user.matchPassword(currentPassword);
  if (!matches) {
    res.status(400);
    throw new Error('كلمة المرور الحالية غير صحيحة.');
  }

  user.password = newPassword;
  await user.save();

  res.json({ message: 'تم تغيير كلمة المرور بنجاح.' });
}));

module.exports = router;


