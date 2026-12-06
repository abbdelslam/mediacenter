const express = require('express');
const asyncHandler = require('express-async-handler');
const Task = require('../models/Task');
const User = require('../models/User');
const Entity = require('../models/Entity');
const { protect, leader, supervisorOnly } = require('../middleware/auth');

const router = express.Router();

const STATUSES = ['new', 'inprogress', 'done'];
const LEADER_ROLES = ['secretary', 'director', 'supervisor'];

function isLeaderRole(user) {
  return !!user && LEADER_ROLES.indexOf(user.role) > -1;
}

function populateTask(query) {
  return query
    .populate('assigneeId', 'name username role specialty title active')
    .populate('assignedById', 'name username role specialty title')
    .populate('updates.by', 'name username role');
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function assertEntity(entityId, res) {
  const entity = await Entity.findOne({ id: entityId });
  if (!entity) {
    res.status(400);
    throw new Error('الجهة المحددة غير موجودة.');
  }
  return entity;
}

function isOverdue(task) {
  if (!task || task.status === 'done') return false;
  return new Date(task.dueDate + 'T23:59:59') < new Date();
}

// GET /api/tasks/stats/summary — يجب أن يسبق /:id
router.get('/stats/summary', protect, asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'member') filter.assigneeId = req.user._id;

  const tasks = await Task.find(filter).select('status dueDate');

  const total = tasks.length;
  const done = tasks.filter(function (t) { return t.status === 'done'; }).length;
  const inprogress = tasks.filter(function (t) { return t.status === 'inprogress'; }).length;
  const fresh = tasks.filter(function (t) { return t.status === 'new'; }).length;
  const overdue = tasks.filter(isOverdue).length;

  res.json({
    total,
    done,
    inprogress,
    new: fresh,
    overdue,
    percent: total > 0 ? Math.round((done / total) * 100) : 0,
  });
}));

// GET /api/tasks
router.get('/', protect, asyncHandler(async (req, res) => {
  const { entity, status, member, priority, q } = req.query;
  const filter = {};

  // العضو يرى مهامه فقط، ولا يمكنه تجاوز ذلك عبر معاملات الاستعلام
  if (req.user.role === 'member') {
    filter.assigneeId = req.user._id;
  } else if (member && member !== 'all') {
    filter.assigneeId = member;
  }

  if (entity && entity !== 'all') filter.entity = entity;
  if (status && status !== 'all') filter.status = status;
  if (priority && priority !== 'all') filter.priority = priority;
  if (q) {
    filter.$or = [
      { title: { $regex: escapeRegex(q), $options: 'i' } },
      { description: { $regex: escapeRegex(q), $options: 'i' } },
    ];
  }

  // الأحدث أولاً
  const tasks = await populateTask(Task.find(filter).sort({ createdAt: -1, _id: -1 }));
  res.json(tasks);
}));

// GET /api/tasks/:id
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const task = await populateTask(Task.findById(req.params.id));
  if (!task) {
    res.status(404);
    throw new Error('المهمة غير موجودة.');
  }

  if (req.user.role === 'member' && String(task.assigneeId._id) !== String(req.user._id)) {
    res.status(403);
    throw new Error('غير مصرح بالاطلاع على هذه المهمة.');
  }

  res.json(task);
}));

// POST /api/tasks — القيادة أو العضو نفسه (المهمة تُضاف له ولا يجوز حذفها إلا بمشرف التقنية)
router.post('/', protect, asyncHandler(async (req, res) => {
  const body = req.body || {};
  const { title, entity, assignedAt, dueDate, priority, description } = body;
  let { assigneeId } = body;

  const memberSelf = req.user.role === 'member';

  if (memberSelf) {
    // العضو لا يستطيع تكليف غيره؛ المهمة تُنسب له هو
    assigneeId = req.user._id;
  } else if (!isLeaderRole(req.user)) {
    res.status(403);
    throw new Error('غير مصرح بإضافة مهمة.');
  }

  if (!title || !entity || !assigneeId || !assignedAt || !dueDate) {
    res.status(400);
    throw new Error('العنوان والجهة والمسؤول وتاريخ التكليف والموعد النهائي مطلوبة.');
  }

  await assertEntity(entity, res);

  const assignee = await User.findById(assigneeId);
  if (!assignee || assignee.active === false) {
    res.status(400);
    throw new Error('المسؤول عن المهمة غير موجود أو حسابه موقوف.');
  }

  const task = await Task.create({
    title,
    entity,
    assigneeId,
    assignedById: req.user._id,
    assignedAt,
    dueDate,
    priority: priority || 'normal',
    status: 'new',
    description: description || '',
    selfCreated: memberSelf || String(assigneeId) === String(req.user._id),
  });

  const populated = await populateTask(Task.findById(task._id));
  res.status(201).json(populated);
}));

// PUT /api/tasks/:id — مشرف التقنية فقط (المتابعة دون تعديل لبقية الأدوار)
router.put('/:id', protect, supervisorOnly, asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    res.status(404);
    throw new Error('المهمة غير موجودة.');
  }

  if (req.body.title !== undefined) task.title = req.body.title;
  if (req.body.entity !== undefined) {
    await assertEntity(req.body.entity, res);
    task.entity = req.body.entity;
  }
  if (req.body.assigneeId !== undefined) {
    const assignee = await User.findById(req.body.assigneeId);
    if (!assignee || assignee.active === false) {
      res.status(400);
      throw new Error('المسؤول عن المهمة غير موجود أو حسابه موقوف.');
    }
    task.assigneeId = req.body.assigneeId;
  }
  if (req.body.assignedAt !== undefined) task.assignedAt = req.body.assignedAt;
  if (req.body.dueDate !== undefined) task.dueDate = req.body.dueDate;
  if (req.body.priority !== undefined) task.priority = req.body.priority;
  if (req.body.description !== undefined) task.description = req.body.description;

  if (req.body.status !== undefined && req.body.status !== task.status) {
    if (!STATUSES.includes(req.body.status)) {
      res.status(400);
      throw new Error('حالة المهمة غير صالحة.');
    }
    task.status = req.body.status;
    if (task.status === 'done') {
      task.completedAt = new Date();
    } else {
      task.completedAt = null;
    }
    task.updates.push({
      id: 'up-' + Date.now(),
      by: req.user._id,
      at: new Date(),
      status: task.status,
      note: 'تحديث إداري من القيادة.',
      link: '',
    });
  }

  task.updatedAt = new Date();
  await task.save();

  const populated = await populateTask(Task.findById(task._id));
  res.json(populated);
}));

// PUT /api/tasks/:id/status — صاحب المهمة أو القيادة
router.put('/:id/status', protect, asyncHandler(async (req, res) => {
  const { status, note, link } = req.body || {};

  if (!STATUSES.includes(status)) {
    res.status(400);
    throw new Error('حالة المهمة غير صالحة.');
  }

  const task = await Task.findById(req.params.id);
  if (!task) {
    res.status(404);
    throw new Error('المهمة غير موجودة.');
  }

  const allowed = req.user.role === 'supervisor' || String(task.assigneeId) === String(req.user._id);
  if (!allowed) {
    res.status(403);
    throw new Error('غير مصرح بتعديل هذه المهمة.');
  }

  const previousStatus = task.status;
  task.status = status;
  task.updatedAt = new Date();

  if (status === 'done') {
    task.completedAt = previousStatus === 'done' && task.completedAt ? task.completedAt : new Date();
  } else {
    task.completedAt = null;
  }

  task.updates.push({
    id: 'up-' + Date.now(),
    by: req.user._id,
    at: new Date(),
    status,
    note: note || '',
    link: link || '',
  });

  await task.save();

  const populated = await populateTask(Task.findById(task._id));
  res.json(populated);
}));

// DELETE /api/tasks/:id — مشرف التقنية فقط
router.delete('/:id', protect, supervisorOnly, asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    res.status(404);
    throw new Error('المهمة غير موجودة.');
  }

  await task.deleteOne();
  res.json({ message: 'تم حذف المهمة.' });
}));

module.exports = router;
