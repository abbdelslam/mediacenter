const express = require('express');
const asyncHandler = require('express-async-handler');
const Entity = require('../models/Entity');
const Task = require('../models/Task');
const { protect, leader } = require('../middleware/auth');

const router = express.Router();

// GET /api/entities — كل مستخدم مسجل
router.get('/', protect, asyncHandler(async (req, res) => {
  const entities = await Entity.find({}).sort({ name: 1 });
  res.json(entities);
}));

// POST /api/entities — القيادة فقط
router.post('/', protect, leader, asyncHandler(async (req, res) => {
  const { id, name, short, icon, tone } = req.body || {};
  if (!id || !name || !short) {
    res.status(400);
    throw new Error('معرف الكيان واسمه واسمه المختصر مطلوبة.');
  }

  const exists = await Entity.findOne({ id });
  if (exists) {
    res.status(400);
    throw new Error('معرف الكيان مستخدم بالفعل.');
  }

  const entity = await Entity.create({
    id,
    name,
    short,
    icon: icon || 'folder',
    tone: tone || 'emerald',
  });
  res.status(201).json(entity);
}));

// PUT /api/entities/:id — القيادة فقط
router.put('/:id', protect, leader, asyncHandler(async (req, res) => {
  const entity = await Entity.findOne({ id: req.params.id });
  if (!entity) {
    res.status(404);
    throw new Error('الكيان غير موجود.');
  }

  if (req.body.name !== undefined) entity.name = req.body.name;
  if (req.body.short !== undefined) entity.short = req.body.short;
  if (req.body.icon !== undefined) entity.icon = req.body.icon;
  if (req.body.tone !== undefined) entity.tone = req.body.tone;

  res.json(await entity.save());
}));

// DELETE /api/entities/:id — القيادة فقط
router.delete('/:id', protect, leader, asyncHandler(async (req, res) => {
  const entity = await Entity.findOne({ id: req.params.id });
  if (!entity) {
    res.status(404);
    throw new Error('الكيان غير موجود.');
  }

  const linked = await Task.countDocuments({ entity: entity.id });
  if (linked > 0) {
    res.status(400);
    throw new Error('لا يمكن حذف جهة مرتبطة بـ ' + linked + ' مهمة. انقل المهام أولاً.');
  }

  await entity.deleteOne();
  res.json({ message: 'تم حذف الكيان.' });
}));

module.exports = router;
