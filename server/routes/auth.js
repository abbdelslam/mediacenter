const express = require('express');
const crypto = require('crypto');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const { generateToken } = require('../utils/token');
const { protect, supervisorOnly } = require('../middleware/auth');
const { createRateLimit } = require('../middleware/rateLimit');

const router = express.Router();

function serializeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    username: user.username,
    email: user.email || null,
    role: user.role,
    specialty: user.specialty,
    title: user.title,
    active: user.active,
    mustChangePassword: !!user.mustChangePassword,
    createdAt: user.createdAt,
  };
}

// POST /api/auth/register — إنشاء عضو جديد (مشرف التقنية فقط)
router.post(
  '/register',
  protect,
  supervisorOnly,
  asyncHandler(async (req, res) => {
    const { name, username, password, specialty, title, email } = req.body;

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
      email: normalizeEmail(email),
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
      token: generateToken(user),
    });
  })
);

// GET /api/auth/me
router.get('/me', protect, asyncHandler(async (req, res) => {
  res.json(serializeUser(req.user));
}));

// POST /api/auth/force-password-change — تغيير إجباري لكلمة المرور بعد إعادة تعيين من المشرف
router.post('/force-password-change', protect, createRateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), asyncHandler(async (req, res) => {
  if (req.user.role === 'supervisor') {
    res.status(403);
    throw new Error('حساب المشرف ليس خاضعاً لهذا التغيير. يغيّر المشرف كلمة مروره لنفسه عبر المسار العادي.');
  }
  if (!req.user.mustChangePassword) {
    res.status(400);
    throw new Error('لا يلزم تغيير كلمة المرور. استخدم مسار تغيير كلمة المرور العادي.');
  }

  const newPassword = req.body && req.body.newPassword;
  if (!newPassword) { res.status(400); throw new Error('أدخل كلمة المرور الجديدة.'); }
  if (String(newPassword).length < 6) { res.status(400); throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.'); }

  const user = await User.findById(req.user._id).select('+password');
  if (!user) { res.status(404); throw new Error('المستخدم غير موجود.'); }

  // الكلمة الجديدة يجب أن تختلف عن التي وضعها المشرف
  if (await user.matchPassword(String(newPassword))) {
    res.status(400);
    throw new Error('كلمة المرور الجديدة يجب أن تختلف عن الكلمة المؤقتة.');
  }

  user.password = newPassword;
  user.mustChangePassword = false;
  user.tokenVersion = (user.tokenVersion || 0) + 1; // إبطال كل الجلسات السابقة، ثم إصدار جلسة جديدة
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();

  const { writeAudit } = require('../utils/audit');
  await writeAudit({ action: 'user.password.force_changed', actor: req.user, target: user, req });

  res.json({
    message: 'تم تغيير كلمة المرور. يمكنك الدخول بشكل طبيعي.',
    token: generateToken(user),
    user: serializeUser(user),
  });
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function normalizeEmail(value) {
  if (value === undefined || value === null) return null;
  const e = String(value).trim().toLowerCase();
  if (!e) return null;
  if (e.length > 254 || !EMAIL_RE.test(e)) { const err = new Error('البريد الإلكتروني غير صالح.'); err.statusCode = 400; throw err; }
  return e;
}

const RESET_TTL_MS = 60 * 60 * 1000;
function hashToken(token) { return crypto.createHash('sha256').update(String(token)).digest('hex'); }

// POST /api/auth/forgot-password — طلب رابط إعادة تعيين (لا يكشف وجود الحساب)
router.post('/forgot-password', createRateLimit({ windowMs: 15 * 60 * 1000, max: 5 }), asyncHandler(async (req, res) => {
  const identifier = String((req.body && (req.body.identifier || req.body.username || req.body.email)) || '').trim();
  const generic = { message: 'إن وُجد حساب مطابق وله بريد مسجّل، فقد أُرسل رابط إعادة التعيين إليه.' };
  if (!identifier) { res.json(generic); return; }

  const emailGuess = identifier.toLowerCase();
  const user = await User.findOne({
    active: true,
    $or: [
      { username: identifier.toLowerCase() },
      { email: emailGuess },
    ],
  });

  if (user && user.email && user.role !== 'supervisor' && user.role !== 'secretary' && user.role !== 'director') {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = hashToken(token);
    user.resetPasswordExpires = new Date(Date.now() + RESET_TTL_MS);
    await user.save();

    const base = (process.env.CLIENT_URL || process.env.APP_URL || '').replace(/\/+$/, '');
    const resetUrl = base + '/index.html#/reset-password/' + token;
    try {
      const mailer = require('../utils/mailer');
      await mailer.sendPasswordResetEmail(user.email, user.name, resetUrl);
    } catch (e) { /* لا تُفشل العملية */ }
  }

  res.json(generic);
}));

// POST /api/auth/reset-password — تعيين كلمة مرور جديدة بالتوكن
router.post('/reset-password', createRateLimit({ windowMs: 15 * 60 * 1000, max: 10 }), asyncHandler(async (req, res) => {
  const token = String((req.body && req.body.token) || '').trim();
  const newPassword = req.body && req.body.newPassword;
  if (!token || !newPassword) { res.status(400); throw new Error('التوكن وكلمة المرور الجديدة مطلوبان.'); }
  if (String(newPassword).length < 6) { res.status(400); throw new Error('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.'); }

  const user = await User.findOne({
    resetPasswordToken: hashToken(token),
    resetPasswordExpires: { $gt: new Date() },
    active: true,
    role: { $nin: ['secretary', 'director', 'supervisor'] },
  }).select('+resetPasswordToken +resetPasswordExpires +password');

  if (!user) { res.status(400); throw new Error('الرابط غير صالح أو منتهي. اطلب رابطاً جديداً.'); }

  user.password = newPassword;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  await user.save();

  res.json({ message: 'تم تغيير كلمة المرور. يمكنك تسجيل الدخول الآن.' });
}));

module.exports = router;


