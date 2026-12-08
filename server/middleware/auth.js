const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * التحقق من توكن JWT وإرفاق المستخدم بالطلب.
 * يجب أن يعيد الاستجابة وينهي التنفيذ فوراً عند الفشل.
 */
const protect = async (req, res, next) => {
  const header = req.headers.authorization || '';

  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'غير مصرح، لا يوجد توكن دخول.' });
  }

  const token = header.slice(7).trim();

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'الحساب غير موجود.' });
    }
    if (user.active === false) {
      return res.status(403).json({ message: 'هذا الحساب موقوف. تواصل مع إدارة المركز.' });
    }

    // انتهاء صلاحية الجلسات: إن زادت نسخة الجلسة بعد تغيير الباسورد تُرفض الطلبات القديمة
    const tokenVersion = typeof decoded.tv === 'number' ? decoded.tv : (decoded.tv || 0);
    if (tokenVersion !== (user.tokenVersion || 0)) {
      return res.status(401).json({ message: 'الجلسة منتهية. سجّل الدخول مجدداً.', code: 'SESSION_REVOKED' });
    }

    req.user = user;

    // إجباري: عند mustChangePassword لا يُسمح بأي شيء إلا عرض الذات ومسار تغيير الباسورد الإجباري
    if (user.mustChangePassword) {
      const p = String(req.originalUrl || req.url || '').split('?')[0];
      const allowed =
        (req.method === 'GET' && p === '/api/auth/me') ||
        p === '/api/auth/force-password-change';
      if (!allowed) {
        return res.status(403).json({ message: 'يجب تغيير كلمة المرور أولاً قبل المتابعة.', code: 'MUST_CHANGE_PASSWORD' });
      }
    }

    touchLastSeen(user);
    return next();
  } catch (error) {
    return res.status(401).json({ message: 'الجلسة منتهية أو التوكن غير صالح. سجّل الدخول مجدداً.' });
  }
};

const leader = (req, res, next) => {
  if (req.user && ['secretary', 'director', 'supervisor'].includes(req.user.role)) {
    return next();
  }
  return res.status(403).json({ message: 'غير مصرح، هذا الإجراء للقيادة فقط.' });
};

// مشرف التقنية: صلاحيات التعديل والتحكم الكاملة
const supervisorOnly = (req, res, next) => {
  if (req.user && req.user.role === 'supervisor') {
    return next();
  }
  return res.status(403).json({ message: 'غير مصرح، هذا الإجراء لمشرف التقنية فقط.' });
};

module.exports = { protect, leader, supervisorOnly, LEADER_ROLES: ['secretary', 'director', 'supervisor'] };


const lastSeenThrottle = {};
function touchLastSeen(user) {
  try {
    const key = String(user._id);
    const now = Date.now();
    if (lastSeenThrottle[key] && now - lastSeenThrottle[key] < 30000) return;
    lastSeenThrottle[key] = now;
    User.updateOne({ _id: user._id }, { $set: { lastSeenAt: new Date() } }).catch(function () {});
  } catch (e) {}
}
