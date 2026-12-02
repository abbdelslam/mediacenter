const express = require('express');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

const ONLINE_WINDOW_MS = 5 * 60 * 1000; // يُعتبر نشطاً إن كان نشاطه خلال ٥ دقائق

const PUBLIC_FIELDS = 'name username role specialty title active createdAt lastSeenAt';

function serialize(u, now) {
  const lastSeenAt = u.lastSeenAt ? new Date(u.lastSeenAt).getTime() : 0;
  const online = u.active !== false && (now - lastSeenAt) <= ONLINE_WINDOW_MS;
  return {
    _id: u._id,
    id: u._id,
    name: u.name,
    username: u.username,
    role: u.role,
    specialty: u.specialty,
    title: u.title,
    active: u.active !== false,
    lastSeenAt: u.lastSeenAt || null,
    online,
  };
}

// GET /api/presence — الأشخاص النشطون الآن + كل الحسابات مع حالة الحضور (في الوقت الحى)
router.get('/', protect, asyncHandler(async (req, res) => {
  const users = await User.find({}).select(PUBLIC_FIELDS).lean();
  const now = Date.now();
  const list = users.map(function (u) { return serialize(u, now); })
    .sort(function (a, b) { return (b.online - a.online) || String(a.name).localeCompare(String(b.name), 'ar'); });
  const active = list.filter(function (u) { return u.online; });
  res.json({
    now: new Date(now).toISOString(),
    windowMinutes: ONLINE_WINDOW_MS / 60000,
    onlineCount: active.length,
    active: active,
    users: list,
  });
}));

// GET /api/presence/active — قائمة مختصرة بالأشخاص النشطون فقط
router.get('/active', protect, asyncHandler(async (req, res) => {
  const users = await User.find({}).select(PUBLIC_FIELDS).lean();
  const now = Date.now();
  const active = users.map(function (u) { return serialize(u, now); }).filter(function (u) { return u.online; });
  res.json(active);
}));

module.exports = router;
