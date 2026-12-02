const express = require('express');
const asyncHandler = require('express-async-handler');
const User = require('../models/User');
const Task = require('../models/Task');
const Entity = require('../models/Entity');
const Settings = require('../models/Settings');
const seed = require('../seedData');
const { protect, supervisorOnly } = require('../middleware/auth');

const router = express.Router();

function at(date, time) {
  return new Date(date + 'T' + (time || '14:00:00'));
}

function plusDays(date, days) {
  const d = new Date(date + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d;
}

// GET /api/admin/export — نسخة احتياطية كاملة (بدون كلمات مرور)
router.get('/export', protect, supervisorOnly, asyncHandler(async (req, res) => {
  const [users, tasks, entities, settings] = await Promise.all([
    User.find({}).select('name username role specialty title active createdAt').lean(),
    Task.find({}).lean(),
    Entity.find({}).lean(),
    Settings.findOne({ key: 'main' }).lean(),
  ]);

  res.json({
    version: 1,
    exportedAt: new Date().toISOString(),
    users,
    tasks,
    entities,
    settings: settings || seed.SETTINGS,
  });
}));

// POST /api/admin/reset — إعادة المهام والجهات إلى البيانات التجريبية مع الحفاظ على الحسابات
router.post('/reset', protect, supervisorOnly, asyncHandler(async (req, res) => {
  await Promise.all([Task.deleteMany({}), Entity.deleteMany({})]);

  const users = await User.find({});
  const byUsername = {};
  users.forEach(function (user) { byUsername[user.username] = user; });

  // إنشاء الحسابات التجريبية الناقصة فقط
  for (const item of seed.USERS) {
    if (!byUsername[item.username]) {
      const created = await User.create({
        name: item.name,
        username: item.username,
        password: seed.DEMO_PASSWORD,
        role: item.role,
        specialty: item.specialty,
        title: item.title,
        active: true,
      });
      byUsername[item.username] = created;
    }
  }

  const userIds = {};
  Object.keys(byUsername).forEach(function (username) {
    userIds[username] = byUsername[username]._id;
  });

  await Entity.insertMany(seed.ENTITIES);

  const tasks = [];
  seed.TASKS.forEach(function (item, index) {
    const assigneeId = userIds[item.assignee];
    const assignedById = userIds[item.assignedBy];
    if (!assigneeId || !assignedById) return;

    const updates = [];
    let completedAt = null;
    let updatedAt = at(item.assignedAt, '09:15:00');

    if (item.status === 'done') {
      completedAt = at(item.dueDate, '14:00:00');
      updatedAt = completedAt;
      updates.push({
        id: 'up-reset-' + index,
        by: assigneeId,
        at: completedAt,
        status: 'done',
        note: 'تم إنجاز المهمة وتسليم المخرجات المطلوبة.',
        link: '',
      });
    } else if (item.status === 'inprogress') {
      updatedAt = plusDays(item.assignedAt, 2);
      updates.push({
        id: 'up-reset-' + index,
        by: assigneeId,
        at: updatedAt,
        status: 'inprogress',
        note: 'العمل جارٍ وفق الخطة.',
        link: '',
      });
    }

    tasks.push({
      title: item.title,
      entity: item.entity,
      assigneeId,
      assignedById,
      assignedAt: item.assignedAt,
      dueDate: item.dueDate,
      priority: item.priority,
      status: item.status,
      description: item.description,
      updates,
      createdAt: at(item.assignedAt, '09:15:00'),
      updatedAt,
      completedAt,
    });
  });

  await Task.insertMany(tasks);

  await Settings.findOneAndUpdate(
    { key: 'main' },
    { $set: { centerName: seed.SETTINGS.centerName, logoData: null } },
    { upsert: true }
  );

  res.json({
    message: 'تمت إعادة تعيين البيانات التجريبية.',
    tasks: tasks.length,
    entities: seed.ENTITIES.length,
  });
}));

// POST /api/admin/clear-tasks — حذف كل المهام للبدء من الصفر (مشرف التقنية فقط)
router.post('/clear-tasks', protect, supervisorOnly, asyncHandler(async (req, res) => {
  const removed = await Task.countDocuments();
  await Task.deleteMany({});
  res.json({ message: 'تم حذف جميع المهام.', removed });
}));

module.exports = router;

