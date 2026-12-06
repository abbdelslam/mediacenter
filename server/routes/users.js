const express = require('express');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Task = require('../models/Task');
const { protect, leader, supervisorOnly } = require('../middleware/auth');

const router = express.Router();

const PUBLIC_FIELDS = 'name username email role specialty title active createdAt';

// GET /api/users/directory — دليل مبسط لكل المستخدمين (متاح لكل مستخدم مسجل)
router.get('/directory', protect, asyncHandler(async (req, res) => {
  const users = await User.find({}).select(PUBLIC_FIELDS).sort({ role: 1, name: 1 });
  res.json(users);
}));

// GET /api/users — القيادة فقط
router.get('/', protect, leader, asyncHandler(async (req, res) => {
  const users = await User.find({}).select(PUBLIC_FIELDS).sort({ role: 1, name: 1 });
  res.json(users);
}));

// GET /api/users/:id
router.get('/:id', protect, leader, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select(PUBLIC_FIELDS);
  if (!user) {
    res.status(404);
    throw new Error('المستخدم غير موجود.');
  }
  res.json(user);
}));

// PUT /api/users/:id
router.put('/:id', protect, supervisorOnly, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select('+password');
  if (!user) {
    res.status(404);
    throw new Error('المستخدم غير موجود.');
  }

  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.username !== undefined) user.username = req.body.username;
  if (req.body.specialty !== undefined) user.specialty = req.body.specialty || null;
  if (req.body.title !== undefined) user.title = req.body.title;
  if (req.body.email !== undefined) user.email = normalizeEmail(req.body.email);
  if (req.body.active !== undefined) {
    if (String(user._id) === String(req.user._id) && req.body.active === false) { res.status(400); throw new Error('لا يمكنك إيقاف حسابك الحالي.'); }
    user.active = !!req.body.active;
  }

  // مشرف التقنية وحده يستطيع تغيير الصلاحيات (الدور) لأي مستخدم
  if (req.user.role === 'supervisor' && req.body.role !== undefined) {
    const ROLES = ['secretary', 'director', 'supervisor', 'member'];
    if (!ROLES.includes(req.body.role)) { res.status(400); throw new Error('الدور غير صالح.'); }
    if (String(user._id) === String(req.user._id) && req.body.role !== 'supervisor') { res.status(400); throw new Error('لا يمكنك تخفيض صلاحيتك الخاصة.'); }
    user.role = req.body.role;
  }

  // لا يُسمح لغير المشرف التقني بتغيير الدور من واجهة الأعضاء؛ حماية من رفع الصلاحيات
  if (req.body.password) {
    if (String(req.body.password).length < 6) {
      res.status(400);
      throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
    }
    user.password = req.body.password;
  }

  const updated = await user.save();
  res.json({
    _id: updated._id,
    name: updated.name,
    username: updated.username,
    role: updated.role,
    specialty: updated.specialty,
    title: updated.title,
    email: updated.email || null,
    active: updated.active,
    createdAt: updated.createdAt,
  });
}));

// PUT /api/users/:id/toggle
router.put('/:id/toggle', protect, supervisorOnly, asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    res.status(400);
    throw new Error('لا يمكنك إيقاف حسابك الحالي.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('المستخدم غير موجود.');
  }

  user.active = !user.active;
  await user.save();

  res.json({
    message: user.active ? 'تم تنشيط الحساب.' : 'تم إيقاف الحساب.',
    active: user.active,
  });
}));

// PUT /api/users/:id/password — إعادة تعيين كلمة مرور عضو
router.put('/:id/password', protect, supervisorOnly, asyncHandler(async (req, res) => {
  const password = req.body.password;
  if (!password || String(password).length < 6) {
    res.status(400);
    throw new Error('كلمة المرور يجب أن تكون 6 أحرف على الأقل.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('المستخدم غير موجود.');
  }

  user.password = password;
  await user.save();
  res.json({ message: 'تمت إعادة تعيين كلمة المرور.' });
}));

// DELETE /api/users/:id
router.delete('/:id', protect, supervisorOnly, asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    res.status(400);
    throw new Error('لا يمكنك حذف حسابك الحالي.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error('المستخدم غير موجود.');
  }

  const assignedTasks = await Task.countDocuments({ assigneeId: user._id });
  if (assignedTasks > 0) {
    res.status(400);
    throw new Error('لا يمكن حذف عضو مرتبط بـ ' + assignedTasks + ' مهمة. أوقف الحساب بدلاً من حذفه.');
  }

  await user.deleteOne();
  res.json({ message: 'تم حذف المستخدم.' });
}));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function normalizeEmail(value) {
  if (value === undefined || value === null) return null;
  const e = String(value).trim().toLowerCase();
  if (!e) return null;
  if (e.length > 254 || !EMAIL_RE.test(e)) { throw Object.assign(new Error('البريد الإلكتروني غير صالح.'), { statusCode: 400 }); }
  return e;
}

module.exports = router;



